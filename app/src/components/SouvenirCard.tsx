import React, { useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { DISPLAY_SPOTS } from '../data/hutongPreviewData';
import type { StampRecord } from '../db/types';
import { exportCard } from '../native/media';
import { COLORS, SERIF_FONT } from '../theme/tokens';
import type { HutongSpot } from '../types/models';
import { GameButton } from './GamePrimitives';
import { SpotEmblemIcon } from './icons/HutongIcons';

interface Souvenir {
  spot: HutongSpot;
  uri: string;
  date: string;
}

// EXT-05. Only camera and picker imports carry these Android sandbox prefixes.
// An album can also contain screenshots, so never certify the image's origin.
export function getSouvenir(
  spotId: string,
  stamp: StampRecord | undefined,
  uri: string,
): Souvenir | null {
  if (!stamp || stamp.poiId !== spotId || !stamp.stampedAt) return null;
  if (!/^file:\/\/\/.*\/user-photos\/(camera|album)_[^/]+$/.test(uri))
    return null;
  const spot = DISPLAY_SPOTS.find(item => item.id === spotId);
  const time = new Date(stamp.stampedAt);
  if (!spot || !Number.isFinite(time.getTime())) return null;
  const date = [time.getFullYear(), time.getMonth() + 1, time.getDate()]
    .map(n => String(n).padStart(2, '0'))
    .join('.');
  return { spot, uri, date };
}

export function SouvenirCard({
  spot,
  uri,
  date,
  onBack,
}: Souvenir & { onBack: () => void }) {
  const card = useRef<View>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<'save' | 'share' | null>(null);
  const [message, setMessage] = useState('');

  async function output(action: 'save' | 'share') {
    if (busy || !loaded) return;
    setBusy(action);
    setMessage('');
    try {
      await exportCard(card.current, action);
      if (action === 'save') setMessage('纪念照已保存到相册');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '导出失败，请重试');
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <View ref={card} collapsable={false} style={styles.paper}>
        <Text style={styles.brand}>史家胡同 · 漫游志</Text>
        <Image
          testID="souvenir-photo"
          source={{ uri }}
          resizeMode="contain"
          fadeDuration={0}
          style={styles.image}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setMessage('照片读取失败，请返回选择其他照片');
          }}
        />
        <View style={styles.row}>
          <View style={styles.fill}>
            <Text style={styles.title}>{spot.name}</Text>
            <Text style={styles.date}>打卡于 {date}</Text>
          </View>
          <SpotEmblemIcon
            spotId={spot.id}
            motif={spot.motif}
            color={spot.stampColor}
            size={60}
            lit
          />
        </View>
        <Text style={styles.note}>App 原创 · 非官方实体章</Text>
      </View>
      {!!message && (
        <Text accessibilityLiveRegion="polite" style={styles.note}>
          {message}
        </Text>
      )}
      <View style={styles.row}>
        <GameButton
          label="返回"
          compact
          variant="paper"
          disabled={!!busy}
          style={styles.fill}
          onPress={onBack}
        />
        <GameButton
          label={busy === 'save' ? '保存中' : '保存'}
          compact
          variant="paper"
          disabled={!loaded || !!busy}
          style={styles.fill}
          onPress={() => output('save')}
        />
        <GameButton
          label={busy === 'share' ? '分享中' : '分享'}
          compact
          disabled={!loaded || !!busy}
          style={styles.fill}
          onPress={() => output('share')}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: COLORS.cream,
    borderColor: COLORS.woodLight,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  brand: {
    fontFamily: SERIF_FONT,
    color: COLORS.brick,
    letterSpacing: 3,
    textAlign: 'center',
  },
  image: { width: '100%', aspectRatio: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fill: { flex: 1 },
  title: {
    fontFamily: SERIF_FONT,
    fontWeight: '700',
    color: COLORS.brick,
    fontSize: 17,
  },
  date: { fontSize: 13, marginTop: 5, color: COLORS.inkSoft },
  note: { fontSize: 12, color: COLORS.muted, textAlign: 'center' },
});
