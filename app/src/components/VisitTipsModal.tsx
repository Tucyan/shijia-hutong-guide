import React, { useContext } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { PHOTO_PRIVACY_TIP } from '../data/hutongPreviewData';
import { COLORS, RADII } from '../theme/tokens';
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
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isLandscape = winWidth > winHeight && winHeight <= 520;
  const safeInsets = useContext(SafeAreaInsetsContext) ?? {
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.backdrop,
          {
            paddingLeft: Math.max(safeInsets.left, 20),
            paddingRight: Math.max(safeInsets.right, 20),
            paddingTop: Math.max(safeInsets.top, isLandscape ? 10 : 20),
            paddingBottom: Math.max(safeInsets.bottom, isLandscape ? 10 : 20),
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="关闭参观贴士"
          onPress={onClose}
        />
        <View style={[styles.card, isLandscape && styles.cardLandscape]}>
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

          <Text
            style={[styles.spotLabel, isLandscape && styles.spotLabelLandscape]}
            numberOfLines={2}
          >
            {spotTitle}
          </Text>

          <ScrollView
            style={[styles.scroll, isLandscape && styles.scrollLandscape]}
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
            compact={isLandscape}
            onPress={onClose}
            variant="pine"
            style={[
              styles.confirmBtn,
              isLandscape && styles.confirmBtnLandscape,
            ]}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(34, 28, 22, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '78%',
    backgroundColor: '#FFFFFF',
    borderRadius: RADII.card,
    borderWidth: 1.5,
    borderColor: '#E6DECF',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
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
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: '#E6DECF',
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
    backgroundColor: '#FAF9F6',
    borderRadius: RADII.panel,
    borderWidth: 1,
    borderColor: '#E6DECF',
    padding: 12,
    gap: 6,
  },
  privacyBox: {
    backgroundColor: '#FAF9F6',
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
  cardLandscape: {
    maxWidth: 580,
    maxHeight: '90%',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  spotLabelLandscape: {
    marginTop: 4,
    marginBottom: 8,
  },
  scrollLandscape: {
    maxHeight: 210,
  },
  confirmBtnLandscape: {
    marginTop: 10,
  },
});
