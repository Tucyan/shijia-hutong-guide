import React from 'react';
import { Image, Text, TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';

const mockPickPhoto = jest.fn();
const mockCopyText = jest.fn();
const mockExportCard = jest.fn();
const mockSharePhoto = jest.fn();

jest.mock('../src/native/media', () => ({
  sharePhoto: (...args: unknown[]) => mockSharePhoto(...args),
  pickPhoto: (...args: unknown[]) => mockPickPhoto(...args),
  copyText: (...args: unknown[]) => mockCopyText(...args),
  exportCard: (...args: unknown[]) => mockExportCard(...args),
}));

jest.mock('react-native-safe-area-context', () => {
  const ReactLib = require('react');
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) =>
      ReactLib.createElement(ReactLib.Fragment, null, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

import { JournalExportScreen } from '../src/screens/JournalExportScreen';
import { JournalScreen } from '../src/screens/JournalScreen';
import {
  JOURNAL_HIDE_DATE_META,
  JOURNAL_NO_TITLE_META,
  JOURNAL_QUICK_TAGS,
  JOURNAL_UNTITLED_FALLBACK,
  VERIFIED_DISPLAY_SPOT_IDS,
  buildJournalShareCopy,
  commitJournalTagInput,
  createEmptyJournalDraft,
  filterDisplayPoiIds,
  filterJournalEntries,
  getDisplaySpots,
  getEntryPrimaryPhotoUri,
  getJournalDisplayTitle,
  getVisibleJournalTags,
  isDisplaySpotId,
  normalizeEntryForEdit,
  normalizeTemplateId,
  shouldShowJournalDate,
  toggleStickerSelection,
  validateJournalDraft,
  withEntryPhoto,
  type JournalEntryExtended,
  journalPosterSize,
} from '../src/screens/journal/journalHelpers';
import type { JournalEntry } from '../src/types/models';

const EXCLUDED_SPOT_IDS = [
  'H01-P005',
  'H01-P008',
  'H01-P009',
  'H01-P010',
  'H01-P015',
];

function collectText(renderer: ReactTestRenderer.ReactTestRenderer): string {
  return renderer.root
    .findAllByType(Text)
    .map(node => {
      const children = node.props.children;
      if (Array.isArray(children)) {
        return children.join('');
      }
      return children == null ? '' : String(children);
    })
    .join('\n');
}

function findPressableByLabel(
  renderer: ReactTestRenderer.ReactTestRenderer,
  label: string,
) {
  const matches = renderer.root.findAll(
    node =>
      node.props.accessibilityLabel === label &&
      typeof node.props.onPress === 'function',
  );
  if (matches.length === 0) {
    throw new Error(`Pressable with accessibilityLabel="${label}" not found`);
  }
  return matches[0];
}

function findSpotButtons(renderer: ReactTestRenderer.ReactTestRenderer) {
  const labels = new Set<string>();
  return renderer.root.findAll(node => {
    const label = node.props.accessibilityLabel;
    if (
      typeof label === 'string' &&
      label.startsWith('选择院落') &&
      typeof node.props.onPress === 'function' &&
      !labels.has(label)
    ) {
      labels.add(label);
      return true;
    }
    return false;
  });
}

function createSampleEntry(
  overrides: Partial<JournalEntryExtended> = {},
): JournalEntryExtended {
  return {
    id: 'journal-1',
    title: '秋日午后漫步',
    body: '从西口走进来，24号博物馆前的阳光刚刚好。',
    routeId: 'R02',
    poiIds: ['H01-P003', 'H01-P011', 'H01-P005'],
    moodTags: ['秋日胡同', '老城声景'],
    weatherTag: '晴 · 微风',
    visitDate: '2026-12-22',
    templateId: 'editorial_paper',
    aspectRatio: '3:4',
    stickers: ['ginkgo', 'seal'],
    ...overrides,
  };
}

beforeEach(() => {
  mockPickPhoto.mockReset();
  mockCopyText.mockReset();
  mockExportCard.mockReset();
  mockSharePhoto.mockReset();
});

describe('journalHelpers', () => {
  test.each([[411.43, 2.625], [360, 3], [320, 2], [390, 1]])(
    '导出画布在宽 %s 和像素比 %s 时保持整数像素 3:4',
    (width, scale) => {
      const poster = journalPosterSize(width, scale);
      expect(poster.width).toBeLessThanOrEqual(Math.min(324, width - 28));
      expect(Number.isInteger(poster.width * scale)).toBe(true);
      expect(Number.isInteger(poster.height * scale)).toBe(true);
      expect(poster.height / poster.width).toBeCloseTo(4 / 3);
    },
  );

  test('仅暴露调研核验的 10 处 DISPLAY_SPOTS 并排除其余 5 处', () => {
    const spots = getDisplaySpots();
    expect(spots.map(s => s.id)).toEqual([...VERIFIED_DISPLAY_SPOT_IDS]);
    expect(spots).toHaveLength(10);

    for (const id of VERIFIED_DISPLAY_SPOT_IDS) {
      expect(isDisplaySpotId(id)).toBe(true);
    }
    for (const id of EXCLUDED_SPOT_IDS) {
      expect(isDisplaySpotId(id)).toBe(false);
    }
    expect(
      filterDisplayPoiIds(['H01-P001', 'H01-P005', 'H01-P011', 'H01-P011', 'H01-P015']),
    ).toEqual(['H01-P001', 'H01-P011']);
  });

  test('分享文案仅包含 DISPLAY_SPOTS 院落且不含旧路线', () => {
    const copy = buildJournalShareCopy(createSampleEntry());
    expect(copy).toContain('【秋日午后漫步】');
    expect(copy).toContain('53号好园');
    expect(copy).toContain('24号博物馆');
    expect(copy).not.toContain('50号');
    expect(copy).not.toContain('声音更新线');
    expect(copy).not.toContain('名人宅院线');
    expect(copy).toContain('#史家胡同');
    expect(createEmptyJournalDraft(['H01-P011']).routeId).toBeNull();
  });

  test('极简草稿校验：标题正文均可留空、日期可关闭隐藏、自由标签自动拆分去重', () => {
    const emptyDraft = createEmptyJournalDraft(['H01-P005', 'H01-P011']);
    expect(emptyDraft.poiIds).toEqual([]);
    expect(emptyDraft.moodTags).toEqual([]);
    expect(emptyDraft.weatherTag).toBe('');
    expect(emptyDraft.stickers).toEqual([]);
    expect(emptyDraft.showDate).toBe(true);

    // 标题与正文均留空且默认记录日期 -> 允许保存，存库用兜底标题并写入无题标记
    const emptyRes = validateJournalDraft(emptyDraft);
    expect(emptyRes.ok).toBe(true);
    expect(emptyRes.entry?.title).toBe(JOURNAL_UNTITLED_FALLBACK);
    expect(emptyRes.entry?.body).toBe('');
    expect(emptyRes.entry?.moodTags).toContain(JOURNAL_NO_TITLE_META);
    expect(getJournalDisplayTitle(emptyRes.entry!)).toBe('');
    expect(getVisibleJournalTags(emptyRes.entry!)).toEqual([]);
    expect(shouldShowJournalDate(emptyRes.entry!)).toBe(true);

    // 编辑无题手记时标题输入框还原为空字符串
    const editUntitled = normalizeEntryForEdit(emptyRes.entry!);
    expect(editUntitled.title).toBe('');
    expect(editUntitled.moodTags).toEqual([]);

    // 勾选记录日期时仍校验 YYYY-MM-DD 格式
    const badDateRes = validateJournalDraft(
      createSampleEntry({ visitDate: '2026/12/22', showDate: true }),
    );
    expect(badDateRes.ok).toBe(false);

    // 取消记录日期时隐藏日期，且不因日期格式拦住保存
    const noDateRes = validateJournalDraft(
      createSampleEntry({
        title: '',
        body: '',
        visitDate: 'invalid',
        showDate: false,
        moodTags: ['秋日胡同', '24号博物馆'],
      }),
    );
    expect(noDateRes.ok).toBe(true);
    expect(shouldShowJournalDate(noDateRes.entry!)).toBe(false);
    expect(noDateRes.entry?.moodTags).toContain(JOURNAL_HIDE_DATE_META);
    expect(noDateRes.entry?.moodTags).toContain(JOURNAL_NO_TITLE_META);
    expect(buildJournalShareCopy(noDateRes.entry!)).not.toContain('日期：');
    expect(buildJournalShareCopy(noDateRes.entry!)).not.toContain(
      JOURNAL_UNTITLED_FALLBACK,
    );
    expect(buildJournalShareCopy(noDateRes.entry!)).not.toContain('__meta:');
    expect(buildJournalShareCopy(noDateRes.entry!)).toContain('#秋日胡同');

    // 有标题但正文留空不填充假文案
    const validRes = validateJournalDraft(
      createSampleEntry({
        title: '  红墙光影  ',
        body: '',
        templateId: 'minimal_cinema',
        aspectRatio: '9:16',
        isSample: true,
      }),
    );
    expect(validRes.ok).toBe(true);
    expect(validRes.entry?.title).toBe('红墙光影');
    expect(validRes.entry?.body).toBe('');
    expect(validRes.entry?.poiIds).toEqual(['H01-P003', 'H01-P011']);
    expect(validRes.entry?.templateId).toBe('editorial_paper');
    expect(validRes.entry?.aspectRatio).toBe('3:4');
    expect(validRes.entry?.isSample).toBe(false);

    // 自由标签：空格提交、# 连打拆分、去重、过滤内部标记
    const typing = commitJournalTagInput('#银杏 #24号', ['秋日胡同'], {
      flushAll: false,
    });
    expect(typing.tags).toEqual(['秋日胡同', '银杏']);
    expect(typing.remainingInput).toBe('#24号');
    const flushed = commitJournalTagInput('#银杏#24号 __meta:fake', typing.tags, {
      flushAll: true,
    });
    expect(flushed.tags).toEqual(['秋日胡同', '银杏', '24号']);
    expect(flushed.remainingInput).toBe('');
    expect(JOURNAL_QUICK_TAGS.length).toBeLessThanOrEqual(6);
  });

  test('贴纸开关支持添加、移除且上限 3 枚', () => {
    let next = toggleStickerSelection([], 'ginkgo');
    next = toggleStickerSelection(next, 'persimmon');
    next = toggleStickerSelection(next, 'gate');
    expect(next).toEqual(['ginkgo', 'persimmon', 'gate']);

    next = toggleStickerSelection(next, 'cat');
    expect(next).toEqual(['persimmon', 'gate', 'cat']);

    next = toggleStickerSelection(next, 'gate');
    expect(next).toEqual(['persimmon', 'cat']);
  });

  test('模板标准化、配图读写与列表搜索', () => {
    expect(normalizeTemplateId('editorial_paper')).toBe('editorial_paper');
    expect(normalizeTemplateId('polaroid_collage')).toBe('polaroid_collage');
    expect(normalizeTemplateId('minimal_cinema')).toBe('editorial_paper');

    const withPhoto = withEntryPhoto(
      createSampleEntry(),
      'file:///data/journal-1.jpg',
      'camera',
    );
    expect(getEntryPrimaryPhotoUri(withPhoto)).toBe(
      'file:///data/journal-1.jpg',
    );
    expect(getEntryPrimaryPhotoUri(withEntryPhoto(withPhoto, null))).toBeNull();

    const entries: JournalEntry[] = [
      createSampleEntry(),
      createSampleEntry({
        id: 'journal-2',
        title: '人艺院儿的晚风',
        body: '听见院外的风声',
        poiIds: ['H01-P013'],
        moodTags: ['人文回响'],
      }),
    ];
    expect(filterJournalEntries(entries, '20号').map(e => e.id)).toEqual([
      'journal-2',
    ]);
    expect(filterJournalEntries(entries, '老城声景').map(e => e.id)).toEqual([
      'journal-1',
    ]);
  });
});

describe('JournalScreen', () => {
  test('列表不显示非核验院落与原型提示文案', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <JournalScreen
          entries={[createSampleEntry()]}
          stampedIds={['H01-P011']}
          onBack={jest.fn()}
          onSaveEntry={jest.fn()}
          onDeleteEntry={jest.fn()}
          onExportEntry={jest.fn()}
        />,
      );
    });

    const text = collectText(renderer);
    expect(text).toContain('秋日午后漫步');
    expect(text).toContain('24号 博物馆');
    expect(text).not.toContain('50号');
    expect(text).not.toContain('声音更新线');
    expect(text).not.toContain('名人宅院线');
    expect(text).not.toContain('原型');
    expect(text).not.toContain('模拟拍照');
    expect(text).not.toContain('安卓端将');
  });

  test('极简新建流程：标题正文选填、日期可勾选隐藏、自由 #标签与推荐标签、无冗余选项、配图预览和保存', async () => {
    mockPickPhoto
      .mockResolvedValueOnce('file:///app/photos/cam-1.jpg')
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce('file:///app/photos/album-2.jpg');

    const onSaveEntry = jest.fn();
    const onExportEntry = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <JournalScreen
          entries={[]}
          stampedIds={['H01-P005', 'H01-P011']}
          onBack={jest.fn()}
          onSaveEntry={onSaveEntry}
          onDeleteEntry={jest.fn()}
          onExportEntry={onExportEntry}
        />,
      );
    });

    act(() => {
      findPressableByLabel(renderer, '写第一篇手记').props.onPress();
    });

    // 确认精简后不再堆放关联路线/天气/10 处院落网格/贴纸/导出模板
    const editorText = collectText(renderer);
    expect(editorText).not.toContain('关联路线');
    expect(editorText).not.toContain('名人宅院线');
    expect(editorText).not.toContain('声音更新线');
    expect(editorText).not.toContain('关联院落');
    expect(editorText).not.toContain('点缀贴纸');
    expect(editorText).not.toContain('默认导出模板');
    expect(editorText).not.toContain('晴 · 微风');
    expect(findSpotButtons(renderer)).toHaveLength(0);

    // 拍照选图并预览
    await act(async () => {
      await findPressableByLabel(renderer, '拍照配图').props.onPress();
    });
    expect(mockPickPhoto).toHaveBeenCalledWith('camera');
    expect(
      renderer.root
        .findAllByType(Image)
        .some(img => img.props.source?.uri === 'file:///app/photos/cam-1.jpg'),
    ).toBe(true);

    // 取消相册选图不覆盖已有照片
    await act(async () => {
      await findPressableByLabel(renderer, '相册选图').props.onPress();
    });
    expect(
      renderer.root
        .findAllByType(Image)
        .some(img => img.props.source?.uri === 'file:///app/photos/cam-1.jpg'),
    ).toBe(true);

    // 重新相册选图替换照片
    await act(async () => {
      await findPressableByLabel(renderer, '相册选图').props.onPress();
    });
    expect(
      renderer.root
        .findAllByType(Image)
        .some(img => img.props.source?.uri === 'file:///app/photos/album-2.jpg'),
    ).toBe(true);

    // 取消记录日期后隐藏日期输入框
    const dateToggle = findPressableByLabel(renderer, '记录日期');
    expect(dateToggle.props.accessibilityState.checked).toBe(true);
    act(() => {
      dateToggle.props.onPress();
    });
    expect(
      renderer.root
        .findAllByType(TextInput)
        .find(n => n.props.accessibilityLabel === '漫游日期'),
    ).toBeUndefined();

    // 添加自由 #标签（输入 #银杏 #24号，留尾段在保存时自动收入）与常用推荐标签
    const tagInput = renderer.root
      .findAllByType(TextInput)
      .find(n => n.props.accessibilityLabel === '添加自由标签')!;
    act(() => {
      findPressableByLabel(renderer, '推荐标签秋日胡同').props.onPress();
      tagInput.props.onChangeText('#银杏 #24号');
    });

    // 标题与正文全留空也直接允许保存并去导出
    act(() => {
      findPressableByLabel(renderer, '保存并去导出').props.onPress();
    });

    expect(onSaveEntry).toHaveBeenCalledTimes(1);
    const saved = onSaveEntry.mock.calls[0][0] as JournalEntryExtended;
    expect(saved.title).toBe(JOURNAL_UNTITLED_FALLBACK);
    expect(saved.body).toBe('');
    expect(getJournalDisplayTitle(saved)).toBe('');
    expect(shouldShowJournalDate(saved)).toBe(false);
    expect(getVisibleJournalTags(saved)).toEqual(['秋日胡同', '银杏', '24号']);
    expect(saved.aspectRatio).toBe('3:4');
    expect(saved.photoUri).toBe('file:///app/photos/album-2.jpg');
    expect(saved.stickers).toEqual([]);
    expect(onExportEntry).toHaveBeenCalledWith(saved.id);
  });

  test('无题无日期手记在列表隐藏兜底标题和日期且不泄露内部标记', () => {
    const savedRes = validateJournalDraft(
      createSampleEntry({
        title: '',
        body: '',
        weatherTag: '',
        showDate: false,
        poiIds: [],
        moodTags: ['砖瓦光影'],
        stickers: [],
      }),
    );
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <JournalScreen
          entries={[savedRes.entry!]}
          stampedIds={[]}
          onBack={jest.fn()}
          onSaveEntry={jest.fn()}
          onDeleteEntry={jest.fn()}
          onExportEntry={jest.fn()}
        />,
      );
    });
    const text = collectText(renderer);
    expect(text).toContain('#砖瓦光影');
    expect(text).not.toContain(JOURNAL_UNTITLED_FALLBACK);
    expect(text).not.toContain('__meta:');
    expect(text).not.toContain('2026.12.22');
  });

  test('选图异常时显示错误提示，移除配图后可恢复无图状态', async () => {
    mockPickPhoto
      .mockRejectedValueOnce(new Error('permission denied'))
      .mockResolvedValueOnce('file:///app/photos/ok.jpg');

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <JournalScreen
          entries={[createSampleEntry()]}
          stampedIds={[]}
          onBack={jest.fn()}
          onSaveEntry={jest.fn()}
          onDeleteEntry={jest.fn()}
          onExportEntry={jest.fn()}
        />,
      );
    });

    act(() => {
      findPressableByLabel(renderer, '编辑秋日午后漫步').props.onPress();
    });

    await act(async () => {
      await findPressableByLabel(renderer, '拍照配图').props.onPress();
    });
    expect(collectText(renderer)).toContain('permission denied');

    await act(async () => {
      await findPressableByLabel(renderer, '相册选图').props.onPress();
    });
    expect(
      renderer.root
        .findAllByType(Image)
        .some(img => img.props.source?.uri === 'file:///app/photos/ok.jpg'),
    ).toBe(true);

    act(() => {
      findPressableByLabel(renderer, '移除配图').props.onPress();
    });
    expect(renderer.root.findAllByType(Image)).toHaveLength(0);
  });

  test('删除需要弹窗确认，取消不删，确认才调用 onDeleteEntry', () => {
    const onDeleteEntry = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <JournalScreen
          entries={[createSampleEntry()]}
          stampedIds={[]}
          onBack={jest.fn()}
          onSaveEntry={jest.fn()}
          onDeleteEntry={onDeleteEntry}
          onExportEntry={jest.fn()}
        />,
      );
    });

    act(() => {
      findPressableByLabel(renderer, '删除秋日午后漫步').props.onPress();
    });
    expect(collectText(renderer)).toContain('确认删除手记？');

    act(() => {
      findPressableByLabel(renderer, '取消删除').props.onPress();
    });
    expect(onDeleteEntry).not.toHaveBeenCalled();

    act(() => {
      findPressableByLabel(renderer, '删除秋日午后漫步').props.onPress();
    });
    act(() => {
      findPressableByLabel(renderer, '确认删除').props.onPress();
    });
    expect(onDeleteEntry).toHaveBeenCalledWith('journal-1');
  });
});

describe('JournalExportScreen', () => {
  test('未关联院落的分享图不自动盖上博物馆门牌', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <JournalExportScreen
          entry={createSampleEntry({ poiIds: [], body: '树影落在墙上' })}
          onBack={jest.fn()}
          onUpdateEntry={jest.fn()}
          onNotify={jest.fn()}
        />,
      );
    });

    expect(collectText(renderer)).not.toContain('24号 · 博物馆');
    act(() => {
      findPressableByLabel(renderer, '切换拍立得手账模板').props.onPress();
    });
    expect(collectText(renderer)).not.toContain('24号 · 博物馆');
  });

  test('提供两套 3:4 模板、真实配图预览且暂隐藏贴纸与未勾选日期', () => {
    const onUpdateEntry = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <JournalExportScreen
          entry={createSampleEntry({
            title: JOURNAL_UNTITLED_FALLBACK,
            body: '',
            weatherTag: '',
            moodTags: [JOURNAL_NO_TITLE_META, JOURNAL_HIDE_DATE_META, '秋日'],
            templateId: 'minimal_cinema',
            photoUri: 'file:///app/photos/card.jpg',
          })}
          onBack={jest.fn()}
          onUpdateEntry={onUpdateEntry}
          onNotify={jest.fn()}
        />,
      );
    });

    const initialText = collectText(renderer);
    expect(initialText).toContain('3:4 · 1080×1440');
    expect(initialText).toContain('特刊报刊');
    expect(initialText).toContain('拍立得手账');
    expect(initialText).not.toContain('青砖电影感');
    expect(initialText).not.toContain('点缀贴纸');
    expect(initialText).not.toContain(JOURNAL_UNTITLED_FALLBACK);
    expect(initialText).not.toContain('2026.12.22');
    expect(initialText).not.toContain('__meta:');
    expect(initialText).not.toContain('原型');
    expect(initialText).not.toContain('ViewShot');
    expect(initialText).toContain('App 原创电子纪念章 · 非官方实体章');
    expect(
      renderer.root
        .findAllByType(Image)
        .some(img => img.props.source?.uri === 'file:///app/photos/card.jpg'),
    ).toBe(true);

    act(() => {
      findPressableByLabel(renderer, '切换拍立得手账模板').props.onPress();
    });
    expect(onUpdateEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        templateId: 'polaroid_collage',
        aspectRatio: '3:4',
      }),
    );
    expect(collectText(renderer)).toContain('秋日漫游碎片');
    expect(collectText(renderer)).not.toContain('2026.12.22');
  });

  test('EXT-05 单张配图按需分享原图或水印，失败可重试，坏图隐藏入口', async () => {
    const photoUri = 'file:///app/user-photos/door.jpg';
    const onNotify = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <JournalExportScreen
          entry={createSampleEntry({ photoUri })}
          onBack={jest.fn()}
          onUpdateEntry={jest.fn()}
          onNotify={onNotify}
        />,
      );
    });
    const press = async (label: string) => {
      await act(async () => {
        await findPressableByLabel(renderer, label).props.onPress();
      });
    };
    expect(collectText(renderer)).not.toContain('分享原图');
    await press('只分享照片');
    expect(mockSharePhoto).not.toHaveBeenCalled();
    await press('分享原图');
    expect(mockSharePhoto).toHaveBeenCalledWith(photoUri, false);
    expect(collectText(renderer)).not.toContain('分享原图');
    await press('只分享照片');
    mockSharePhoto.mockRejectedValueOnce(new Error('照片不可用'));
    await press('加水印分享');
    expect(onNotify).toHaveBeenCalledWith('照片不可用');
    await press('加水印分享');
    expect(mockSharePhoto).toHaveBeenLastCalledWith(photoUri, true);
    expect(mockExportCard).not.toHaveBeenCalled();
    act(() => {
      renderer.root.findAllByType(Image)
        .find(img => img.props.source?.uri === photoUri)!.props.onError();
    });
    expect(collectText(renderer)).not.toContain('只分享照片');
  });

  test('复制文案、保存相册与分享均通过 ../native/media 执行并处理失败', async () => {
    mockCopyText.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    mockExportCard
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('save failed'));

    const onNotify = jest.fn();
    const mockCardNode = { tag: 'export-card-view' };
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <JournalExportScreen
          entry={createSampleEntry()}
          onBack={jest.fn()}
          onUpdateEntry={jest.fn()}
          onNotify={onNotify}
        />,
        {
          createNodeMock: element =>
            (element.props as { collapsable?: boolean } | undefined)
              ?.collapsable === false
              ? mockCardNode
              : null,
        },
      );
    });

    await act(async () => {
      await findPressableByLabel(renderer, '复制文案').props.onPress();
    });
    expect(mockCopyText).toHaveBeenCalledTimes(1);
    expect(mockCopyText.mock.calls[0][0]).toContain('【秋日午后漫步】');
    expect(mockCopyText.mock.calls[0][0]).not.toContain('50号');
    expect(onNotify).toHaveBeenCalledWith('已复制分享文案');

    await act(async () => {
      await findPressableByLabel(renderer, '保存图片').props.onPress();
    });
    expect(mockExportCard).toHaveBeenCalledTimes(1);
    expect(mockExportCard.mock.calls[0][0]).toBeTruthy();
    expect(mockExportCard.mock.calls[0][1]).toBe('save');
    expect(onNotify).toHaveBeenCalledWith('已保存分享图到相册');

    await act(async () => {
      await findPressableByLabel(renderer, '分享图片').props.onPress();
    });
    expect(mockExportCard).toHaveBeenCalledTimes(2);
    expect(mockExportCard.mock.calls[1][0]).toBeTruthy();
    expect(mockExportCard.mock.calls[1][1]).toBe('share');
    expect(onNotify).toHaveBeenCalledWith('已生成分享图并呼出分享');

    await act(async () => {
      await findPressableByLabel(renderer, '保存图片').props.onPress();
    });
    expect(onNotify).toHaveBeenCalledWith('save failed');

    await act(async () => {
      await findPressableByLabel(renderer, '复制文案').props.onPress();
    });
    expect(onNotify).toHaveBeenCalledWith(
      '当前环境暂不支持复制文案，请在 Android 端重试',
    );
  });
});
