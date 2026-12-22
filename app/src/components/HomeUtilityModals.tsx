import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CameraIcon, SearchIcon } from './icons/HutongIcons';
import {
  HUTONG_OVERVIEW,
  HUTONG_SPOTS,
  STAMP_DISCLAIMER_TEXT,
} from '../data/hutongPreviewData';
import type { HutongSpot } from '../types/models';
import { COLORS, STAMP_COLOR_MAP } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

/** 胡同概览弹窗（覆盖课程 FUNC-CORE-01） */
export function HutongOverviewModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.headRow}>
            <Text style={styles.title}>{HUTONG_OVERVIEW.name} · 概览</Text>
            <Pressable hitSlop={10} onPress={onClose}>
              <Text style={styles.close}>×</Text>
            </Pressable>
          </View>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollInner}>
            <Text style={styles.meta}>{HUTONG_OVERVIEW.district}</Text>
            <Text style={styles.para}>{HUTONG_OVERVIEW.span}</Text>
            <Text style={styles.para}>{HUTONG_OVERVIEW.origin}</Text>

            <Text style={styles.subHead}>交通接驳</Text>
            {HUTONG_OVERVIEW.transit.map(line => (
              <Text key={line} style={styles.bullet}>
                · {line}
              </Text>
            ))}

            <Text style={styles.subHead}>24 号博物馆开放提示</Text>
            <View style={styles.noteBox}>
              <Text style={styles.noteText}>{HUTONG_OVERVIEW.museumRule}</Text>
            </View>

            <Text style={styles.subHead}>活态社区礼仪</Text>
            {HUTONG_OVERVIEW.etiquette.map(line => (
              <Text key={line} style={styles.bullet}>
                · {line}
              </Text>
            ))}
          </ScrollView>
          <Pressable style={styles.fullBtn} onPress={onClose}>
            <Text style={styles.fullBtnText}>知道了</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** 名称/门牌/简介搜索弹窗（覆盖课程 FUNC-CORE-04） */
export function SpotSearchModal({
  visible,
  stampedIds,
  onClose,
  onSelectSpot,
}: {
  visible: boolean;
  stampedIds: string[];
  onClose: () => void;
  onSelectSpot: (spot: HutongSpot) => void;
}) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return HUTONG_SPOTS;
    }
    return HUTONG_SPOTS.filter(s =>
      `${s.houseNumber} ${s.name} ${s.shortLabel} ${s.tagline}`
        .toLowerCase()
        .includes(q),
    );
  }, [query]);

  const hotWords = ['24号', '博物馆', '人艺', '好园', '小学'];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.headRow}>
            <Text style={styles.title}>搜索院落</Text>
            <Pressable hitSlop={10} onPress={onClose}>
              <Text style={styles.close}>×</Text>
            </Pressable>
          </View>

          <View style={styles.searchBar}>
            <SearchIcon size={15} color={COLORS.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="输入门牌、名称或关键词"
              placeholderTextColor="#9C9182"
              style={styles.searchInput}
            />
            {query ? (
              <Pressable hitSlop={8} onPress={() => setQuery('')}>
                <Text style={styles.clearText}>清空</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.hotRow}>
            {hotWords.map(w => (
              <Pressable
                key={w}
                onPress={() => setQuery(w)}
                style={styles.hotChip}>
                <Text style={styles.hotChipText}>{w}</Text>
              </Pressable>
            ))}
          </View>

          <ScrollView
            style={styles.searchList}
            contentContainerStyle={[styles.scrollInner, styles.searchListInner]}>
            {results.length === 0 ? (
              <Text style={styles.emptyText}>
                未找到匹配“{query}”的院落，试试门牌号或“博物馆”。
              </Text>
            ) : (
              results.map(spot => {
                const done = stampedIds.includes(spot.id);
                return (
                  <Pressable
                    key={spot.id}
                    onPress={() => {
                      onSelectSpot(spot);
                      onClose();
                    }}
                    style={styles.resultRow}>
                    <View style={styles.resultMain}>
                      <Text style={styles.resultTitle}>
                        {spot.houseNumber} · {spot.name}
                      </Text>
                      <Text style={styles.resultSub} numberOfLines={1}>
                        {spot.tagline}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.resultBadge,
                        done && { color: COLORS.pine },
                      ]}>
                      {done ? '已打卡' : '查看 ›'}
                    </Text>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** 拍照打卡隐私礼仪确认弹窗（原型示意，不伪装真实相机权限调用） */
export function CheckinPrivacyModal({
  visible,
  spot,
  isStamped,
  onClose,
  onConfirmStamp,
}: {
  visible: boolean;
  spot: HutongSpot | null;
  isStamped: boolean;
  onClose: () => void;
  onConfirmStamp: (spot: HutongSpot, source: 'camera' | 'album' | 'skip') => void;
}) {
  if (!spot) {
    return null;
  }
  const accent = STAMP_COLOR_MAP[spot.stampColor];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.headRow}>
            <Text style={styles.title}>
              {isStamped ? '更新打卡印记' : '打卡点亮印章'}
            </Text>
            <Pressable hitSlop={10} onPress={onClose}>
              <Text style={styles.close}>×</Text>
            </Pressable>
          </View>

          <View style={[styles.stampPreview, { borderColor: accent }]}>
            <Text style={[styles.stampPreviewWord, { color: accent }]}>
              {spot.stampWord}
            </Text>
            <Text style={styles.stampPreviewName}>
              {spot.houseNumber} · {spot.name}
            </Text>
          </View>

          <View style={styles.noteBox}>
            <Text style={styles.noteText}>
              拍照礼仪提醒：请勿对准住户正门私密空间或小学生拍摄；课程版照片仅存手机本地沙盒，不会自动上传云端。
            </Text>
          </View>

          <Text style={styles.protoHint}>
            原型预览模式：安卓端将调用系统相机 / 相册选择真实照片。
          </Text>

          <Pressable
            style={[styles.fullBtn, { flexDirection: 'row', gap: 6 }]}
            onPress={() => onConfirmStamp(spot, 'camera')}>
            <CameraIcon size={16} color={COLORS.cream} />
            <Text style={styles.fullBtnText}>模拟拍照并落章</Text>
          </Pressable>

          <View style={styles.secondaryRow}>
            <Pressable
              style={styles.ghostBtn}
              onPress={() => onConfirmStamp(spot, 'album')}>
              <Text style={styles.ghostBtnText}>从相册选图</Text>
            </Pressable>
            <Pressable
              style={styles.ghostBtn}
              onPress={() => onConfirmStamp(spot, 'skip')}>
              <Text style={styles.ghostBtnText}>无图先打卡</Text>
            </Pressable>
          </View>

          <Text style={styles.disclaimer}>{STAMP_DISCLAIMER_TEXT}</Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 30, 24, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    maxHeight: '84%',
    backgroundColor: COLORS.cream,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    padding: 16,
    gap: 10,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  close: {
    fontSize: 22,
    lineHeight: 22,
    color: COLORS.muted,
    paddingHorizontal: 4,
  },
  scroll: {
    maxHeight: 380,
  },
  scrollInner: {
    gap: 8,
    paddingBottom: 4,
  },
  meta: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.slateRoof,
  },
  subHead: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.brick,
  },
  para: {
    fontSize: 13.5,
    lineHeight: 21,
    color: COLORS.walnut,
  },
  bullet: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.walnut,
  },
  noteBox: {
    backgroundColor: '#F3ECE0',
    borderLeftWidth: 3,
    borderLeftColor: COLORS.slateRoof,
    borderRadius: 6,
    padding: 10,
  },
  noteText: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.brick,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.walnut,
    padding: 0,
  },
  clearText: {
    fontSize: 12,
    color: COLORS.vermilion,
    fontWeight: '600',
  },
  hotRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  hotChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#F1E9D8',
  },
  hotChipText: {
    fontSize: 11.5,
    color: COLORS.slateRoof,
    fontWeight: '600',
  },
  searchList: {
    maxHeight: 300,
  },
  searchListInner: {
    paddingRight: 10,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  resultMain: {
    flex: 1,
    gap: 2,
  },
  resultTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  resultSub: {
    fontSize: 12,
    color: COLORS.muted,
  },
  resultBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.vermilion,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
    paddingVertical: 20,
  },
  stampPreview: {
    borderWidth: 1.5,
    borderRadius: 12,
    backgroundColor: COLORS.paper,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 4,
  },
  stampPreviewWord: {
    fontSize: 22,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
  },
  stampPreviewName: {
    fontSize: 13,
    color: COLORS.walnut,
    fontWeight: '600',
  },
  protoHint: {
    fontSize: 11,
    color: COLORS.muted,
    textAlign: 'center',
  },
  fullBtn: {
    backgroundColor: COLORS.vermilion,
    borderRadius: 20,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
  fullBtnText: {
    color: COLORS.cream,
    fontSize: 13.5,
    fontWeight: '700',
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  ghostBtn: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.paper,
    paddingVertical: 8,
    alignItems: 'center',
  },
  ghostBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.brick,
  },
  disclaimer: {
    fontSize: 10.5,
    color: '#8D8377',
    textAlign: 'center',
  },
});
