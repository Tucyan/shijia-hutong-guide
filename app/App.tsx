import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  CheckinPrivacyModal,
  HutongOverviewModal,
  SpotSearchModal,
} from './src/components/HomeUtilityModals';
import { SpotStoryModal } from './src/components/SpotStoryModal';
import {
  INITIAL_STAMPED_IDS,
  SAMPLE_JOURNAL_ENTRIES,
} from './src/data/hutongPreviewData';
import { AtlasScreen } from './src/screens/AtlasScreen';
import { FormalHomeScreen } from './src/screens/FormalHomeScreen';
import { JournalExportScreen } from './src/screens/JournalExportScreen';
import { JournalScreen } from './src/screens/JournalScreen';
import { RoamScreen } from './src/screens/RoamScreen';
import type { AppScreen, HutongSpot, JournalEntry } from './src/types/models';
import { COLORS } from './src/theme/tokens';

/**
 * 《史家胡同 · 漫游志》五页面原型总入口（ADR-005）
 * 页面：主页 / 图鉴 / 手记 / 漫游中 / 手记导出页
 * 共用弹窗：院落故事（含录音文字稿降级）、胡同概览、搜索、打卡隐私提醒
 */
function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [stampedIds, setStampedIds] = useState<string[]>(INITIAL_STAMPED_IDS);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(['H01-P011']);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(
    SAMPLE_JOURNAL_ENTRIES,
  );
  const [activeRouteId, setActiveRouteId] = useState<'R01' | 'R02' | null>(
    'R02',
  );
  const [roamSpotId, setRoamSpotId] = useState<string | null>(null);
  const [focusedHomeSpotId, setFocusedHomeSpotId] = useState<string | null>(
    null,
  );
  const [exportEntryId, setExportEntryId] = useState<string>(
    SAMPLE_JOURNAL_ENTRIES[0].id,
  );

  // 共用弹层状态
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [storySpot, setStorySpot] = useState<HutongSpot | null>(null);
  const [checkinSpot, setCheckinSpot] = useState<HutongSpot | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }
    toastTimer.current = setTimeout(() => {
      setToast(prev => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  const handleToggleFavorite = useCallback(
    (spot: HutongSpot) => {
      setFavoriteIds(prev => {
        if (prev.includes(spot.id)) {
          notify(`已取消收藏 ${spot.houseNumber}`);
          return prev.filter(id => id !== spot.id);
        }
        notify(`已收藏 ${spot.houseNumber} · ${spot.shortLabel}`);
        return [...prev, spot.id];
      });
    },
    [notify],
  );

  const handleConfirmStamp = useCallback(
    (spot: HutongSpot, source: 'camera' | 'album' | 'skip') => {
      setCheckinSpot(null);
      const srcLabel =
        source === 'camera'
          ? '模拟拍照'
          : source === 'album'
          ? '相册选图'
          : '无图打卡';
      setStampedIds(prev => {
        if (prev.includes(spot.id)) {
          notify(`${spot.houseNumber}已更新打卡（${srcLabel}）`);
          return prev;
        }
        notify(`已点亮 ${spot.houseNumber} · ${spot.stampWord}印（${srcLabel}）`);
        return [...prev, spot.id];
      });
    },
    [notify],
  );

  const handleSaveEntry = useCallback(
    (entry: JournalEntry) => {
      setJournalEntries(prev => {
        const exists = prev.some(e => e.id === entry.id);
        return exists
          ? prev.map(e => (e.id === entry.id ? entry : e))
          : [entry, ...prev];
      });
      notify(`已保存手记《${entry.title}》`);
    },
    [notify],
  );

  const handleDeleteEntry = useCallback(
    (entryId: string) => {
      setJournalEntries(prev => prev.filter(e => e.id !== entryId));
      notify('已删除手记');
    },
    [notify],
  );

  const handleExportEntry = useCallback((entryId: string) => {
    setExportEntryId(entryId);
    setScreen('export');
  }, []);

  const activeExportEntry = useMemo(
    () =>
      journalEntries.find(e => e.id === exportEntryId) ??
      journalEntries[0] ??
      SAMPLE_JOURNAL_ENTRIES[0],
    [journalEntries, exportEntryId],
  );

  const handleSearchSelect = useCallback((spot: HutongSpot) => {
    if (screen === 'home' && spot.mapNode) {
      setFocusedHomeSpotId(spot.id);
    } else {
      setStorySpot(spot);
    }
  }, [screen]);

  const handleFocusHandled = useCallback(() => {
    setFocusedHomeSpotId(null);
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.mapGround} />
      <View style={styles.root}>
        {screen === 'home' && (
          <FormalHomeScreen
            stampedIds={stampedIds}
            focusedSpotId={focusedHomeSpotId}
            onFocusHandled={handleFocusHandled}
            onOpenAtlas={() => setScreen('atlas')}
            onOpenJournal={() => setScreen('journal')}
            onOpenRoam={spotId => {
              setRoamSpotId(spotId);
              setScreen('roam');
            }}
            onOpenOverview={() => setOverviewOpen(true)}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenStory={spot => setStorySpot(spot)}
            onRequestCheckin={spot => setCheckinSpot(spot)}
          />
        )}

        {screen === 'atlas' && (
          <AtlasScreen
            stampedIds={stampedIds}
            favoriteIds={favoriteIds}
            onBack={() => setScreen('home')}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenStory={spot => setStorySpot(spot)}
            onRequestCheckin={spot => setCheckinSpot(spot)}
            onNotify={notify}
          />
        )}

        {screen === 'journal' && (
          <JournalScreen
            entries={journalEntries}
            stampedIds={stampedIds}
            onBack={() => setScreen('home')}
            onSaveEntry={handleSaveEntry}
            onDeleteEntry={handleDeleteEntry}
            onExportEntry={handleExportEntry}
          />
        )}

        {screen === 'roam' && (
          <RoamScreen
            initialSpotId={roamSpotId}
            initialRouteId={activeRouteId}
            stampedIds={stampedIds}
            onBack={() => setScreen('home')}
            onOpenStory={spot => setStorySpot(spot)}
            onRequestCheckin={spot => setCheckinSpot(spot)}
            onChangeRoute={setActiveRouteId}
          />
        )}

        {screen === 'export' && (
          <JournalExportScreen
            entry={activeExportEntry}
            onBack={() => setScreen('journal')}
            onUpdateEntry={handleSaveEntry}
            onNotify={notify}
          />
        )}

        {/* 共用轻提示 Toast */}
        {toast ? (
          <View pointerEvents="none" style={styles.toastWrap}>
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        ) : null}

        {/* 共用弹层 */}
        <HutongOverviewModal
          visible={overviewOpen}
          onClose={() => setOverviewOpen(false)}
        />
        <SpotSearchModal
          visible={searchOpen}
          stampedIds={stampedIds}
          onClose={() => setSearchOpen(false)}
          onSelectSpot={handleSearchSelect}
        />
        <SpotStoryModal
          visible={storySpot !== null}
          spot={storySpot}
          isFavorite={storySpot ? favoriteIds.includes(storySpot.id) : false}
          isStamped={storySpot ? stampedIds.includes(storySpot.id) : false}
          onClose={() => setStorySpot(null)}
          onToggleFavorite={handleToggleFavorite}
          onRequestCheckin={spot => {
            setStorySpot(null);
            setCheckinSpot(spot);
          }}
        />
        <CheckinPrivacyModal
          visible={checkinSpot !== null}
          spot={checkinSpot}
          isStamped={checkinSpot ? stampedIds.includes(checkinSpot.id) : false}
          onClose={() => setCheckinSpot(null)}
          onConfirmStamp={handleConfirmStamp}
        />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.mapGround,
  },
  toastWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 78,
    alignItems: 'center',
    zIndex: 50,
  },
  toastText: {
    backgroundColor: 'rgba(36, 44, 44, 0.92)',
    color: COLORS.cream,
    fontSize: 12.5,
    fontWeight: '600',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    overflow: 'hidden',
  },
});

export default App;
