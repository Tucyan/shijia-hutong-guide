import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PHOTO_PRIVACY_TIP } from '../data/hutongPreviewData';
import { COLORS, RADII, SHADOWS } from '../theme/tokens';
import { GameButton } from './GamePrimitives';
import { PaperHintGlyph } from './icons/MapArtwork';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

export interface VisitTipsModalProps {
  visible: boolean;
  spotTitle: string;
  visitTip?: string | null;
  onClose: () => void;
}

/**
 * 参观贴士弹窗（参观提示 + 拍照礼仪统一收起至此）
 */
export function VisitTipsModal({
  visible,
  spotTitle,
  visitTip,
  onClose,
}: VisitTipsModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="关闭参观贴士"
          onPress={onClose}
        />
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <PaperHintGlyph variant="tip" size={18} color={COLORS.slateRoof} />
              <Text style={styles.title}>参观贴士</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="关闭参观贴士"
              hitSlop={10}
              onPress={onClose}
              style={styles.closeBtn}
            >
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <Text style={styles.spotLabel} numberOfLines={2}>
            {spotTitle}
          </Text>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {visitTip ? (
              <View style={styles.sectionBox}>
                <View style={styles.sectionTitleRow}>
                  <PaperHintGlyph variant="tip" size={15} color={COLORS.slateRoof} />
                  <Text style={styles.sectionTitle}>参观提示</Text>
                </View>
                <Text style={styles.sectionBody}>{visitTip}</Text>
              </View>
            ) : null}

            <View style={[styles.sectionBox, styles.privacyBox]}>
              <View style={styles.sectionTitleRow}>
                <PaperHintGlyph variant="privacy" size={15} color={COLORS.walnut} />
                <Text style={[styles.sectionTitle, styles.privacyTitle]}>
                  拍照礼仪
                </Text>
              </View>
              <Text style={styles.privacyBody}>{PHOTO_PRIVACY_TIP}</Text>
            </View>
          </ScrollView>

          <GameButton
            label="知道了"
            onPress={onClose}
            variant="pine"
            style={styles.confirmBtn}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(34, 28, 22, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '78%',
    backgroundColor: COLORS.cream,
    borderRadius: RADII.card,
    borderWidth: 2,
    borderColor: COLORS.line,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    ...SHADOWS.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: SERIF_FONT,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.brick,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EFE6D3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 20,
    lineHeight: 22,
    color: COLORS.walnut,
    fontWeight: '600',
  },
  spotLabel: {
    marginTop: 6,
    marginBottom: 12,
    fontSize: 13,
    color: COLORS.slateRoof,
    fontWeight: '600',
  },
  scroll: {
    maxHeight: 320,
  },
  scrollContent: {
    gap: 10,
    paddingBottom: 4,
  },
  sectionBox: {
    backgroundColor: '#F6EFE0',
    borderRadius: RADII.panel,
    borderWidth: 1,
    borderColor: '#E3D7BE',
    padding: 12,
    gap: 6,
  },
  privacyBox: {
    backgroundColor: '#F9F3E6',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  privacyTitle: {
    color: COLORS.walnut,
  },
  sectionBody: {
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.brick,
  },
  privacyBody: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.muted,
  },
  confirmBtn: {
    marginTop: 14,
    alignSelf: 'stretch',
  },
});
