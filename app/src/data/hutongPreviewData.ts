import type {
  HutongRoute,
  HutongSpot,
  JournalEntry,
  RoamDirection,
  StickerId,
} from '../types/models';

export type { HutongSpot, RoamDirection };

/**
 * 正式五页面展示数据（面向最终用户的干净口径）
 * - HUTONG_SPOTS 保留 15 条完整候选供地图与参照对齐
 * - DISPLAY_SPOTS / isDisplaySpot 严格过滤为调研表 fact_status = verified 的 10 处点位（西→东顺序），
 *   含 47 号（P006）、45 号（P007）、11 号（P014），不含 42 号（P009），
 *   作为图鉴、搜索、首页互动、自由漫游与分享海报的唯一展示集合
 * - 地图锚点仅落位有 OSM 节点或地块参考点的院落，其余点位绝不伪造坐标
 * - 取消所有推荐路线、路线章与路线筛选；统一西→东单向沿街自由漫游（东段资料不全待后续，禁止换向/倒退/循环）
 * - 争议条目采用证据最充分的主流说法，详情底注保留灰色小字免责声明
 * - 当前无随包录音文件，所有条目 hasAudio = false，界面不展示音频按钮
 */
export const DISPLAY_SPOT_IDS = [
  'H01-P001',
  'H01-P002',
  'H01-P003',
  'H01-P004',
  'H01-P006',
  'H01-P007',
  'H01-P011',
  'H01-P012',
  'H01-P013',
  'H01-P014',
] as const;

const DISPLAY_SPOT_ID_SET = new Set<string>(DISPLAY_SPOT_IDS);

export function isDisplaySpot(id: string): boolean {
  return DISPLAY_SPOT_ID_SET.has(id);
}

export const MAP_WORLD = {
  width: 540,
  height: 1960,
  /** 主巷中心 X 坐标 */
  laneX: 270,
  /** 主巷宽度 */
  laneWidth: 56,
  /** 西口（底部）与东口（顶部）Y 坐标 */
  westY: 1860,
  eastY: 100,
  /** 对应的胡同长度（米，OSM 参考线约 746m） */
  lengthMeters: 746,
} as const;

export const DISCLAIMER_TEXT = '历史资料整理自公开档案，仅供参考';
export const STAMP_DISCLAIMER_TEXT = 'App 原创电子纪念章 · 非馆方官方实体印章';
export const VOXEL_DISCLAIMER_TEXT = '示意沙盘 · 非测绘复原';
export const EXPORT_FOOTER_TEXT = '史家胡同漫游志 · 电子纪念卡';
export const PHOTO_PRIVACY_TIP =
  '拍照礼仪：请勿对准住户正门私密空间、院内生活区或小学生拍摄；课程版仅作本地预览与记录。';
export const EAST_PENDING_NOTE =
  '仅西→东单向漫游 · 东段资料不全，待后续补充';
export const PHOTO_PLACEHOLDER_HINT = '实拍图待补 · 轻触纯色块可放大查看';

/** 按西→东距离（m）映射至细长纵轴世界坐标（下西→上东） */
export function metersToWorldY(distFromWestM: number): number {
  const ratio = Math.max(0, Math.min(1, distFromWestM / MAP_WORLD.lengthMeters));
  return Math.round(MAP_WORLD.westY - ratio * (MAP_WORLD.westY - MAP_WORLD.eastY));
}

// OSM 2026-12-22: selected south-side junctions, easting from the west end.
// Position is schematic. Width represents road class, not measured clearance.
export const SOUTH_JUNCTIONS = [
  { way: 59174597, east: 185.87, width: 22, label: '' },
  { way: 1068735553, east: 317.76, width: 9, label: '' },
  { way: 59174452, east: 561.03, width: 22, label: '西罗圈胡同' },
  { way: 59174438, east: 662.23, width: 22, label: '东罗圈胡同' },
].map(j => ({ ...j, y: metersToWorldY(j.east) }));

// Schematic frontage layout, west to east. See shijia-hutong.json#frontages.
// Keep the curb fixed across different plot widths. Stretch crowded sections
// along the street only; neither the OSM source nor voxel positions change.
function frontage(side: 'north' | 'south', y: number, width: number, height: number) {
  const offset = MAP_WORLD.laneWidth / 2 + 9 + width / 2;
  const x = MAP_WORLD.laneX + (side === 'north' ? -offset : offset);
  return { side, x, y, width, height };
}

const westJunction = SOUTH_JUNCTIONS.find(j => j.way === 59174597)!.y;

// Schematic frontage only. Never write these display positions to the POI source.
export const FRONTAGE_RANGES = [
  { id: 'H01-P005', ...frontage('south', 1501, 122, 56) },
  { id: 'H01-P006', ...frontage('north', 1335, 122, 56) },
  { id: 'H01-P007', ...frontage('north', 1253, 122, 56) },
  { id: 'H01-P008', ...frontage('north', 1171, 122, 56) },
  { id: 'H01-P010', ...frontage('south', 1039, 122, 56) },
];

export const HUTONG_OVERVIEW = {
  name: '史家胡同',
  district: '北京市东城区 · 朝阳门街道',
  span: '西起东四南大街，东至朝阳门南小街，全长约 726 米',
  origin: '史家胡同保留规整的东西向肌理与大量四合院门楼，串联教育史迹、近现代宅院、24 号声音博物馆与 20 号人艺发祥地。',
  transit: [
    '地铁 5 号线灯市口站 A 口（直线约 93 米）',
    '地铁 5 / 6 号线东四站 C 口（直线约 662 米）',
  ],
  museumRule:
    '24 号史家胡同博物馆公开规则（核验日 2026-12-21）：周二至周日 09:30–16:30（无午休，16:20 止入），周一闭馆，免费、个人免预约，8 人及以上团队须预约，瞬时限流 500 人。行前请复核官方公众号。',
  etiquette: [
    '多数院落为现役民居、单位或学校，请于公共道路安静参观、勿擅入。',
    '拍照打卡请勿对准住户正门私密空间、院内生活区或小学生拍摄。',
    '建议避开工作日 59 号小学与沿街幼儿园上下学高峰。',
  ],
} as const;

export const HUTONG_SPOTS: HutongSpot[] = [
  {
    id: 'H01-P001',
    houseNumber: '59号',
    shortLabel: '小学',
    name: '史家胡同小学二年级部',
    tagline: '1939 年创办，在用小学仅外观',
    visitTip: '在用小学，仅于公共道路外观；请避开工作日上下学高峰，勿拍摄小学生。',
    storyPages: [
      '史家胡同小学创办于 1939 年 9 月；市教委 2025 年 6 月确认 59 号现为史家胡同小学二年级部，多处资料记载这里曾为史可法祠堂旧址。',
      '校园至今仍是周边充满朝气的教学空间，经过时请于公共道路安静参观，避开上下学高峰并尊重学生隐私。',
    ],
    audioScript:
      '您现在看到的是史家胡同 59 号，史家胡同小学二年级部。学校创办于 1939 年，校园如今仍是教学场所，请轻声慢行。',
    hasAudio: false,
    stampColor: 'indigo',
    stampWord: '学堂',
    motif: 'school',
    mapNode: frontage('north', 1712, 161, 127),
  },
  {
    id: 'H01-P002',
    houseNumber: '55号',
    shortLabel: '55号院',
    name: '史家胡同 55 号院',
    tagline: '市级文保，广亮大门三进院',
    visitTip: '现为外交部宿舍，院内不对外开放；请于街外安静参观，勿对准门内拍摄。',
    storyPages: [
      '史家胡同 55 号院与 53、51 号院合列为第八批北京市文物保护单位（8-1），保留规整的广亮大门与三进四合院格局。',
      '院落南半部为今 55 号，北半部现为内务部街 44 号。主流资料记载李维汉曾居于此，目前为外交部宿舍，不对外开放。',
    ],
    audioScript:
      '55 号院保留了规整的广亮大门与三进四合院格局，与东侧 53、51 号院共同构成第八批市级文物保护单位。',
    hasAudio: false,
    stampColor: 'vermilion',
    stampWord: '广亮',
    motif: 'mansion',
    mapNode: frontage('north', 1604, 126, 56),
  },
  {
    id: 'H01-P003',
    houseNumber: '53号',
    shortLabel: '好园',
    name: '好园宾馆 · 53 号宅院',
    tagline: '全国妇联早期办公地',
    visitTip: '宾馆正常经营中，非住客如需入内请先在前台询问并遵守管理规定。',
    storyPages: [
      '53 号宅院同属第八批市级文物保护单位（8-1），曾为全国妇联早期办公地，帅孟奇、邓颖超、康克清等曾在此工作。',
      '1984 年改建为好园宾馆，门前匾额由邓颖超题写，朱漆大门与门楼尺幅是西段醒目的地标。',
    ],
    audioScript:
      '这里是史家胡同 53 号好园宾馆，曾是全国妇联早期办公地。1984 年改建后保留了典雅的宅院尺度与门楼题匾。',
    hasAudio: false,
    stampColor: 'pine',
    stampWord: '好园',
    motif: 'garden',
    mapNode: frontage('north', 1518, 133, 88),
  },
  {
    id: 'H01-P004',
    houseNumber: '51号',
    shortLabel: '51号院',
    name: '史家胡同 51 号院',
    tagline: '《跨过厚厚的大红门》故地',
    visitTip: '封闭管理院落，不对外开放；请在公共街巷欣赏门楼形制，勿打扰住户。',
    storyPages: [
      '51 号院同属第八批市级文物保护单位（8-1），原为李树春私邸，1960 年章士钊迁入，章含之、乔冠华、洪晃曾在此居住。',
      '散文集《跨过厚厚的大红门》记述了这座宅院的往事，现为封闭管理院落，请在街外安静外观。',
    ],
    audioScript:
      '51 号院因散文集《跨过厚厚的大红门》而被广为人知，1960 年起章士钊、章含之、乔冠华曾先后在此生活。',
    hasAudio: false,
    stampColor: 'vermilion',
    stampWord: '红门',
    motif: 'redgate',
    mapNode: frontage('north', westJunction, 117, 82),
  },
  {
    id: 'H01-P005',
    houseNumber: '50号',
    shortLabel: '50号院',
    name: '史家胡同 50 号',
    tagline: '西段南侧历史旧居',
    storyPages: [
      '史家胡同 50 号位于胡同西段路南，公开资料记载曾为晚清外务部大臣梁敦彦后人房产，后转予徐向前夫妇居住。',
      '目前为居民管理院落，不对外开放，漫步时可留意西段街墙与秋日树影。',
    ],
    audioScript:
      '史家胡同 50 号位于西段路南，安静伫立在青砖街墙之间，是一处承载近代记忆的院落。',
    hasAudio: false,
    stampColor: 'ochre',
    stampWord: '五十',
    motif: 'residence',
  },
  {
    id: 'H01-P006',
    houseNumber: '47号',
    shortLabel: '47号院',
    name: '史家胡同 47 号',
    tagline: '荣毅仁故居',
    visitTip: '现不对外开放；请在公共道路安静经过，勿拍摄院门私密区域。',
    storyPages: [
      '47 号院为荣毅仁故居，1978 年迁入居住二十余年，1988 年邓小平亲题“戒欺室”匾额。',
      '目前院落不对外开放，漫步经过时请保持安静，不打扰周边住户。',
    ],
    audioScript:
      '史家胡同 47 号为荣毅仁故居，1978 年迁入居住二十余年，院内曾悬“戒欺室”匾额。',
    hasAudio: false,
    stampColor: 'indigo',
    stampWord: '戒欺',
    motif: 'residence',
  },
  {
    id: 'H01-P007',
    houseNumber: '45号',
    shortLabel: '45号院',
    name: '史家胡同 45 号',
    tagline: '微更新试点 · 复建垂花门',
    visitTip: '居民自治院落，不列为开放景点；请于街外观看，勿擅入或拍摄住户。',
    storyPages: [
      '45 号院是一座三进四合院社区微更新试点院落，原址复建了垂花门，体现老城风貌保护与居民生活更新的结合。',
      '本院落为居民自治空间，不列为开放景点，请在公共街巷安静欣赏。',
    ],
    audioScript:
      '45 号院展示了史家胡同的社区微更新实践，原址复建的黑红净垂花门兼顾风貌保护与居民通行。',
    hasAudio: false,
    stampColor: 'pine',
    stampWord: '垂花',
    motif: 'arch',
  },
  {
    id: 'H01-P008',
    houseNumber: '41号',
    shortLabel: '41号',
    name: '北京红墙花园酒店',
    tagline: '青砖红墙庭院空间',
    storyPages: [
      '41 号北京红墙花园酒店位于 1912 年丹麦公使馆旧址大致片区，青砖灰瓦与红墙庭院营造出宁静的胡同尺度。',
    ],
    audioScript:
      '沿街往东便是 41 号北京红墙花园酒店，红墙与青砖灰瓦在胡同中形成鲜明的建筑节奏。',
    hasAudio: false,
    stampColor: 'vermilion',
    stampWord: '红墙',
    motif: 'wall',
  },
  {
    id: 'H01-P009',
    houseNumber: '42号',
    shortLabel: '42号',
    name: '基督徒会堂旧址',
    tagline: '1937 年献堂 · 今为幼儿园',
    storyPages: [
      '史家胡同 42 号一带曾为 1937 年献堂的基督徒会堂旧址，现为精诚实验幼儿园，通行时请安静并尊重儿童隐私。',
    ],
    audioScript:
      '路南 42 号一带曾为 1937 年献堂的基督徒会堂旧址，如今是幼儿园，请不要向园内拍照。',
    hasAudio: false,
    stampColor: 'ochre',
    stampWord: '会堂',
    motif: 'church',
    mapNode: frontage('south', 1166, 122, 82),
  },
  {
    id: 'H01-P010',
    houseNumber: '32号',
    shortLabel: '32号院',
    name: '史家胡同 32 号',
    tagline: '胡同南侧中段历史门牌院落',
    storyPages: [
      '史家胡同 32 号位于胡同南侧中段，现为居民院落，请在公共道路安静参观，不打扰住户日常起居。',
    ],
    audioScript:
      '史家胡同 32 号位于南侧中段，请沿着公共街巷缓步经过，留心老城院墙与秋日树色。',
    hasAudio: false,
    stampColor: 'ochre',
    stampWord: '卅二',
    motif: 'wall',
  },
  {
    id: 'H01-P011',
    houseNumber: '24号',
    shortLabel: '博物馆',
    name: '史家胡同博物馆',
    tagline: '凌叔华故居原址，老北京声音记忆',
    visitTip:
      '周二至周日 09:30–16:30（无午休，16:20 止入），周一闭馆，免费、个人免预约，8 人及以上团队须预约，瞬时限流 500 人；行前请复核官方公众号。',
    storyPages: [
      '这里原为作家凌叔华故居，2013 年 10 月开馆，2023 年底起由朝阳门街道与北京住总集团共同运营。馆内设八个展厅，陈列着依照 1957 年测绘与 1959 年航拍复原的一百三十座四合院微缩沙盘。',
      '声音展厅收录了七十多种老北京胡同声响，把旧城的一天留在了院子里。馆内参观请轻声慢行，遵守现场拍照与限流指引。',
    ],
    audioScript:
      '欢迎来到史家胡同 24 号博物馆。这里原是作家凌叔华故居，馆内陈列百余座微缩四合院沙盘，并收录七十多种老北京胡同声音。',
    hasAudio: false,
    stampColor: 'vermilion',
    stampWord: '京声',
    motif: 'museum',
    mapNode: frontage('south', 938, 139, 83),
  },
  {
    id: 'H01-P012',
    houseNumber: '22号',
    shortLabel: '文创',
    name: '史家胡同文创社',
    tagline: '废旧储物间改造的社区文创空间',
    visitTip: '公共文创空间，具体开放与营业时间请以现场公告为准。',
    storyPages: [
      '紧邻 24 号博物馆的 22 号空间由废旧储物间与水站改造而成，是承载社区文化与“史家礼物”的公共文创空间。',
    ],
    audioScript:
      '博物馆东侧紧邻的 22 号文创社，由旧储物间与水站微更新而来，是社区文化与“史家礼物”的展示窗口。',
    hasAudio: false,
    stampColor: 'vermilion',
    stampWord: '文创',
    motif: 'craft',
    mapNode: frontage('south', 854, 132, 56),
  },
  {
    id: 'H01-P013',
    houseNumber: '20号',
    shortLabel: '人艺',
    name: '北京人艺发祥地大院',
    tagline: '1952 年成立地 · “海棠院儿”',
    visitTip: '大院不对外开放；请于门外安静参观，勿擅入或对准住户拍摄。',
    storyPages: [
      '20 号院被称为“海棠院儿”，是 1952 年 6 月北京人民艺术剧院的成立地与早期宿舍，曹禺、焦菊隐、于是之、蓝天野等曾居于此。',
      '注：此处并非老舍故居（老舍故居位于丰富胡同 19 号）。现为不对外开放的大院，请在门外安静瞻仰。',
    ],
    audioScript:
      '史家胡同 20 号是被称为“海棠院儿”的北京人艺发祥地大院，1952 年北京人民艺术剧院在这里诞生。',
    hasAudio: false,
    stampColor: 'pine',
    stampWord: '海棠',
    motif: 'theater',
    mapNode: frontage('south', 768, 136, 86),
  },
  {
    id: 'H01-P014',
    houseNumber: '11号',
    shortLabel: '11号',
    name: '史家胡同 11 号住宅',
    tagline: '北京市第一批历史建筑',
    visitTip: '请于公共道路外观建筑风貌，勿擅入私人院落或打扰住户。',
    storyPages: [
      '11 号住宅入选北京市第一批历史建筑（2019 年 11 月公告，429 处第 22 处），特征为“西式楼房；倒座房”，呈现胡同东段独特的近代风貌。',
    ],
    audioScript:
      '史家胡同 11 号入选北京市第一批历史建筑，倒座房与西洋式二层小楼见证了东段的近代建筑交融。',
    hasAudio: false,
    stampColor: 'indigo',
    stampWord: '西楼',
    motif: 'villa',
  },
  {
    id: 'H01-P015',
    houseNumber: '8号',
    shortLabel: '8号',
    name: '史家胡同 8 号',
    tagline: '东段南侧历史旧居',
    storyPages: [
      '史家胡同 8 号位于东段路南，公开资料记载曾为同仁堂经理乐松生房产，于光远、黄敬曾居于此。',
    ],
    audioScript:
      '走到胡同东段路南，8 号院曾留下老城商界与学界人物的居住记忆，现请于门外安静参观。',
    hasAudio: false,
    stampColor: 'pine',
    stampWord: '东八',
    motif: 'residence',
  },
];

/** 仅包含调研表 verified 的 10 处点位（严格西→东顺序，唯一图鉴/搜索/漫游/海报集合） */
export const DISPLAY_SPOTS: HutongSpot[] = DISPLAY_SPOT_IDS.map(id =>
  HUTONG_SPOTS.find(spot => spot.id === id),
).filter((spot): spot is HutongSpot => Boolean(spot));

/** 沿街单向（西→东）自由漫游配置（替代旧主题线/选线/路线章） */
export const FREE_ROAM_MODE = 'free_street' as const;
export const FREE_ROAM_SPOT_IDS = DISPLAY_SPOT_IDS;
export const FREE_ROAM_SPOTS: HutongSpot[] = DISPLAY_SPOTS;

/** 严格按西→东返回 verified 全十点（不允许换向或倒退） */
export function getOrderedDisplaySpots(
  _direction: RoamDirection = 'west_to_east',
): HutongSpot[] {
  return [...DISPLAY_SPOTS];
}

/** 图鉴 10 点位实拍图纯色占位色板（无字纯色矩形，待替换为核验授权实拍图） */
export const SPOT_PLACEHOLDER_COLORS: Record<string, string> = {
  'H01-P001': '#7D95AB',
  'H01-P002': '#B67768',
  'H01-P003': '#7FA18C',
  'H01-P004': '#A85C50',
  'H01-P006': '#6D859B',
  'H01-P007': '#8EA68B',
  'H01-P011': '#C06E5B',
  'H01-P012': '#D4A564',
  'H01-P013': '#698D7B',
  'H01-P014': '#7E8FA5',
};

// The five approximate frontages are street context, not interactive map pins.
export const HOME_SPOTS = HUTONG_SPOTS.map(spot => {
  const layout = FRONTAGE_RANGES.find(range => range.id === spot.id);
  return layout ? { ...spot, mapNode: layout } : spot;
});
export const MAP_SPOTS = HUTONG_SPOTS.filter(spot => spot.mapNode != null);

/**
 * 历史路线定义（仅保留给尚未改造的 UI 组件与类型做兼容，以免 RoamScreen 索引越界崩溃）
 * @deprecated 暂时取消所有推荐路线、主题线、选线与成就；App 与 integration 层不再对外注入本数组
 */
export const HUTONG_ROUTES: HutongRoute[] = [
  {
    id: 'R01',
    title: '名人宅院线',
    subtitle: '西口 → 东口 · 建筑与人文',
    badgeLabel: '宅院章',
    stopIds: [
      'H01-P001',
      'H01-P002',
      'H01-P003',
      'H01-P004',
      'H01-P006',
      'H01-P013',
    ],
  },
  {
    id: 'R02',
    title: '声音更新线',
    subtitle: '西口 → 东口 · 声景与社区',
    badgeLabel: '京声章',
    stopIds: ['H01-P003', 'H01-P007', 'H01-P011', 'H01-P012', 'H01-P013'],
    alongTip: '沿途可留意居民参与共创的胡同微花园与秋日树影。',
  },
];

/**
 * @deprecated 仅保留给既有单元测试复用，运行态已移除所有演示初值
 */
export const INITIAL_STAMPED_IDS = [
  'H01-P001',
  'H01-P003',
  'H01-P011',
  'H01-P012',
  'H01-P013',
];

export const JOURNAL_MOOD_TAGS = [
  '松弛感漫步',
  '秋日胡同',
  '老城声景',
  '砖瓦光影',
  '人文回响',
] as const;

export const STICKER_OPTIONS: { id: StickerId; label: string }[] = [
  { id: 'ginkgo', label: '银杏叶' },
  { id: 'persimmon', label: '秋柿' },
  { id: 'gate', label: '红门' },
  { id: 'cat', label: '胡同猫' },
  { id: 'seal', label: '小印' },
];

/**
 * @deprecated 仅保留类型/预览参考，运行态不注入任何示例手记
 */
export const SAMPLE_JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 'sample-1',
    title: '秋日漫游史家胡同',
    body: '从西口走进来，砖瓦和黄叶把日光切得很柔和。24 号博物馆里听见久违的鸽哨声，转角 20 号院静静立在秋风里，很适合慢慢走一遍。',
    routeId: null,
    poiIds: ['H01-P003', 'H01-P011', 'H01-P012', 'H01-P013'],
    moodTags: ['秋日胡同', '老城声景', '松弛感漫步'],
    weatherTag: '晴 · 微风',
    visitDate: '2026-12-22',
    templateId: 'editorial_paper',
    aspectRatio: '3:4',
    stickers: ['ginkgo', 'gate', 'seal'],
    isSample: true,
  },
];

export function generateShareCopy(entry: JournalEntry): string {
  const stopNames = entry.poiIds
    .map(id => DISPLAY_SPOTS.find(s => s.id === id))
    .filter((s): s is HutongSpot => Boolean(s))
    .map(s => `${s.houseNumber}${s.shortLabel}`)
    .join(' · ');
  const tags = entry.moodTags.map(t => `#${t}`).join(' ');
  const parts = [
    `【${entry.title}】`,
    entry.body.trim(),
    stopNames ? `今日经过：${stopNames}` : '',
    `日期：${entry.visitDate}  ${entry.weatherTag}`,
    `#史家胡同 #北京Citywalk ${tags}`.trim(),
  ].filter(Boolean);
  return parts.join('\n\n');
}
