import React, {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  CheckinPrivacyModal,
  HutongOverviewModal,
  SpotSearchModal,
} from './src/components/HomeUtilityModals';
import { SpotStoryModal } from './src/components/SpotStoryModal';
import { getMapPlacementForSpot } from './src/components/icons/MapArtwork';
import {
  AppDataProvider,
  isDisplaySpotId,
  resolveStampSourceLabel,
  useAppData,
  type AppDataRepository,
  type MediaAdapter,
} from './src/integration';
import { AtlasScreen } from './src/screens/AtlasScreen';
import {
  FormalHomeScreen,
  type HomeRoamSnapshot,
} from './src/screens/FormalHomeScreen';
import { JournalExportScreen } from './src/screens/JournalExportScreen';
import { JournalScreen } from './src/screens/JournalScreen';
import { RoamScreen } from './src/screens/RoamScreen';
import { COLORS } from './src/theme/tokens';
import type {
  AppScreen,
  HutongSpot,
  JournalEntry,
  StampSource,
} from './src/types/models';

export interface AppProps {
  /** 可选注入，供独立集成测试传入 node:sqlite DataRepository */
  repository?: AppDataRepository;
  /** 可选注入，供独立集成测试传入受控媒体适配器 */
  media?: MediaAdapter;
}

interface BoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  BoundaryState
> {
  state: BoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return {
      hasError: true,
      message: error?.message?.trim() || '页面渲染出现异常，请重试恢复。',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.stateScreen}>
          <Text style={styles.stateTitle}>页面暂时遇到异常</Text>
          <Text style={styles.stateBody}>{this.state.message}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="重新加载页面"
            style={styles.retryBtn}
            onPress={this.handleReset}>
            <Text style={styles.retryBtnText}>重新加载</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

/**
 * 《史家胡同 · 漫游志》五页面主外壳（数据全部由 AppDataProvider / SQLite 驱动）
 * 页面：主页 / 图鉴 / 手记 / 漫游中 / 手记导出页
 * 共用弹窗：院落故事、胡同概览、搜索、打卡隐私提醒
 */
function AppShell() {
  const {
    loading,
    ready,
    error,
    spots,
    roamState,
    stampedIds,
    favoriteIds,
    journalEntries,
    retryInit,
    selectRoamSpot,
    toggleFavorite,
    stampSpot,
    saveJournalEntry,
    deleteJournalEntry,
  } = useAppData();

  const [screen, setScreen] = useState<AppScreen>('home');
  const [roamSpotId, setRoamSpotId] = useState<string | null>(null);
  const [roamStartProgress, setRoamStartProgress] = useState<number>(0);
  const [homeSnapshot, setHomeSnapshot] = useState<HomeRoamSnapshot | null>(
    null,
  );
  const [focusedHomeSpotId, setFocusedHomeSpotId] = useState<string | null>(
    null,
  );
  const [exportEntryId, setExportEntryId] = useState<string | null>(null);
  const [pendingExportEntry, setPendingExportEntry] =
    useState<JournalEntry | null>(null);

  // 共用弹层状态
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [storySpot, setStorySpot] = useState<HutongSpot | null>(null);
  const [checkinSpot, setCheckinSpot] = useState<HutongSpot | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
        toastTimer.current = null;
      }
    };
  }, []);

  const notify = useCallback((msg: string) => {
    if (!mountedRef.current) {
      return;
    }
    setToast(msg);
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }
    toastTimer.current = setTimeout(() => {
      if (mountedRef.current) {
        setToast(prev => (prev === msg ? null : prev));
      }
    }, 2400);
  }, []);

  const spotById = useMemo(
    () => new Map<string, HutongSpot>(spots.map(s => [s.id, s])),
    [spots],
  );

  // 严格过滤为调研表 verified 10 点，并使用 SQLite 映射的权威字段
  const resolveDisplaySpot = useCallback(
    (spot: HutongSpot | null): HutongSpot | null => {
      if (!spot || !isDisplaySpotId(spot.id)) {
        return null;
      }
      return spotById.get(spot.id) ?? spot;
    },
    [spotById],
  );

  const handleOpenStory = useCallback(
    (spot: HutongSpot) => {
      const valid = resolveDisplaySpot(spot);
      if (!valid) {
        notify('该院落暂未纳入核验图鉴范围');
        return;
      }
      setStorySpot(valid);
    },
    [resolveDisplaySpot, notify],
  );

  const handleRequestCheckin = useCallback(
    (spot: HutongSpot) => {
      const valid = resolveDisplaySpot(spot);
      if (!valid) {
        notify('该院落暂未纳入核验打卡范围');
        return;
      }
      setCheckinSpot(valid);
    },
    [resolveDisplaySpot, notify],
  );

  const handleToggleFavorite = useCallback(
    (spot: HutongSpot) => {
      const valid = resolveDisplaySpot(spot);
      if (!valid) {
        notify('该院落暂未纳入可收藏范围');
        return;
      }
      void toggleFavorite(valid.id)
        .then(nextFav => {
          notify(
            nextFav
              ? `已收藏 ${valid.houseNumber} · ${valid.shortLabel}`
              : `已取消收藏 ${valid.houseNumber}`,
          );
        })
        .catch(err => {
          const msg =
            err instanceof Error && err.message.trim()
              ? err.message.trim()
              : '收藏状态保存失败，请重试';
          notify(msg);
        });
    },
    [resolveDisplaySpot, toggleFavorite, notify],
  );

  const handleConfirmStamp = useCallback(
    (spot: HutongSpot, source: StampSource) => {
      setCheckinSpot(null);
      const valid = resolveDisplaySpot(spot);
      if (!valid) {
        notify('该院落暂未纳入核验打卡范围');
        return;
      }
      const alreadyStamped = stampedIds.includes(valid.id);
      const srcLabel = resolveStampSourceLabel(source);

      void stampSpot(valid, source)
        .then(res => {
          if (res.status === 'cancelled') {
            if (res.reason === 'busy') {
              return;
            }
            notify('已取消选图，未新增打卡');
            return;
          }
          notify(
            alreadyStamped
              ? `${valid.houseNumber}已更新打卡（${srcLabel}）`
              : `已点亮 ${valid.houseNumber} · ${valid.stampWord}印（${srcLabel}）`,
          );
        })
        .catch(err => {
          const msg =
            err instanceof Error && err.message.trim()
              ? err.message.trim()
              : '打卡保存失败，请稍后重试';
          notify(msg);
        });
    },
    [resolveDisplaySpot, stampedIds, stampSpot, notify],
  );

  const handleSaveEntry = useCallback(
    (entry: JournalEntry) => {
      setPendingExportEntry(entry);
      void saveJournalEntry(entry)
        .then(saved => {
          setPendingExportEntry(prev => (prev?.id === saved.id ? null : prev));
          setExportEntryId(prev => prev ?? saved.id);
          notify(`已保存手记《${saved.title}》`);
        })
        .catch(err => {
          setPendingExportEntry(prev => (prev?.id === entry.id ? null : prev));
          const msg =
            err instanceof Error && err.message.trim()
              ? err.message.trim()
              : '手记保存失败，请重试';
          notify(msg);
        });
    },
    [saveJournalEntry, notify],
  );

  const handleDeleteEntry = useCallback(
    (entryId: string) => {
      void deleteJournalEntry(entryId)
        .then(deleted => {
          if (!deleted) {
            return;
          }
          setPendingExportEntry(prev => (prev?.id === entryId ? null : prev));
          setExportEntryId(prev => (prev === entryId ? null : prev));
          notify('已删除手记');
        })
        .catch(err => {
          const msg =
            err instanceof Error && err.message.trim()
              ? err.message.trim()
              : '手记删除失败，请重试';
          notify(msg);
        });
    },
    [deleteJournalEntry, notify],
  );

  const handleExportEntry = useCallback((entryId: string) => {
    setExportEntryId(entryId);
    setScreen('export');
  }, []);

  const activeExportEntry = useMemo(() => {
    if (exportEntryId) {
      const persisted = journalEntries.find(e => e.id === exportEntryId);
      if (persisted) {
        return persisted;
      }
      if (pendingExportEntry && pendingExportEntry.id === exportEntryId) {
        return pendingExportEntry;
      }
    }
    return journalEntries[0] ?? null;
  }, [journalEntries, exportEntryId, pendingExportEntry]);

  // 若导出页关联的手记已被删除且无其他手记，自动回退至手记列表
  useEffect(() => {
    if (ready && screen === 'export' && !activeExportEntry) {
      setScreen('journal');
    }
  }, [ready, screen, activeExportEntry]);

  const handleSearchSelect = useCallback(
    (spot: HutongSpot) => {
      const valid = resolveDisplaySpot(spot);
      if (!valid) {
        notify('该院落暂未纳入核验图鉴范围');
        return;
      }
      if (screen === 'home' && getMapPlacementForSpot(valid)) {
        setFocusedHomeSpotId(valid.id);
      } else {
        setStorySpot(valid);
      }
    },
    [resolveDisplaySpot, screen, notify],
  );

  const handleFocusHandled = useCallback(() => {
    setFocusedHomeSpotId(null);
  }, []);

  const handleOpenRoam = useCallback(
    (
      spotId: string | null,
      startProgress = 0,
      snapshot?: HomeRoamSnapshot,
    ) => {
      // 直接根据首页角色当前世界纵向位置进入体素 3D 世界（不固定西口、不吸附最近点）
      const validSpotId = spotId && isDisplaySpotId(spotId) ? spotId : null;
      const clampedProgress = Number.isFinite(startProgress)
        ? Math.max(0, Math.min(1, startProgress))
        : 0;
      setRoamSpotId(validSpotId);
      setRoamStartProgress(clampedProgress);
      if (snapshot) {
        setHomeSnapshot(snapshot);
      }
      if (validSpotId) {
        selectRoamSpot(validSpotId);
      }
      setScreen('roam');
    },
    [selectRoamSpot],
  );

  // Android 物理/手势返回键处理：先关弹层，再退子页，首页交给系统默认行为
  useEffect(() => {
    if (typeof BackHandler?.addEventListener !== 'function') {
      return undefined;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (checkinSpot !== null) {
        setCheckinSpot(null);
        return true;
      }
      if (storySpot !== null) {
        setStorySpot(null);
        return true;
      }
      if (searchOpen) {
        setSearchOpen(false);
        return true;
      }
      if (overviewOpen) {
        setOverviewOpen(false);
        return true;
      }
      if (screen === 'export') {
        setScreen('journal');
        return true;
      }
      if (screen !== 'home') {
        setScreen('home');
        return true;
      }
      return false;
    });
    return () => {
      sub?.remove?.();
    };
  }, [checkinSpot, storySpot, searchOpen, overviewOpen, screen]);

  const activeStorySpot = useMemo(
    () => resolveDisplaySpot(storySpot),
    [resolveDisplaySpot, storySpot],
  );
  const activeCheckinSpot = useMemo(
    () => resolveDisplaySpot(checkinSpot),
    [resolveDisplaySpot, checkinSpot],
  );

  if (loading && !ready) {
    return (
      <View style={styles.stateScreen}>
        <ActivityIndicator size="small" color={COLORS.vermilion} />
        <Text style={styles.stateTitle}>史家胡同 · 漫游志</Text>
        <Text style={styles.stateBody}>正在加载本地离线资料…</Text>
      </View>
    );
  }

  if (error && !ready) {
    return (
      <View style={styles.stateScreen}>
        <Text style={styles.stateTitle}>离线数据初始化失败</Text>
        <Text style={styles.stateBody}>{error}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="重试初始化数据库"
          style={styles.retryBtn}
          onPress={() => {
            void retryInit();
          }}>
          <Text style={styles.retryBtnText}>重试初始化</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {screen === 'home' && (
        <FormalHomeScreen
          stampedIds={stampedIds}
          focusedSpotId={focusedHomeSpotId}
          initialPlayerY={homeSnapshot?.playerY}
          initialCamera={homeSnapshot?.camera ?? null}
          initialSelectedSpotId={homeSnapshot?.selectedSpotId ?? null}
          onFocusHandled={handleFocusHandled}
          onOpenAtlas={() => setScreen('atlas')}
          onOpenJournal={() => setScreen('journal')}
          onOpenRoam={handleOpenRoam}
          onOpenOverview={() => setOverviewOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenStory={handleOpenStory}
          onRequestCheckin={handleRequestCheckin}
        />
      )}

      {screen === 'atlas' && (
        <AtlasScreen
          stampedIds={stampedIds}
          favoriteIds={favoriteIds}
          onBack={() => setScreen('home')}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenStory={handleOpenStory}
          onRequestCheckin={handleRequestCheckin}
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
          initialSpotId={roamSpotId ?? null}
          startProgress={roamStartProgress}
          stampedIds={stampedIds}
          onBack={() => setScreen('home')}
          onOpenStory={handleOpenStory}
          onRequestCheckin={handleRequestCheckin}
        />
      )}

      {screen === 'export' && activeExportEntry ? (
        <JournalExportScreen
          entry={activeExportEntry}
          onBack={() => setScreen('journal')}
          onUpdateEntry={handleSaveEntry}
          onNotify={notify}
        />
      ) : null}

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
        visible={activeStorySpot !== null}
        spot={activeStorySpot}
        isFavorite={
          activeStorySpot ? favoriteIds.includes(activeStorySpot.id) : false
        }
        isStamped={
          activeStorySpot ? stampedIds.includes(activeStorySpot.id) : false
        }
        onClose={() => setStorySpot(null)}
        onToggleFavorite={handleToggleFavorite}
        onRequestCheckin={spot => {
          setStorySpot(null);
          handleRequestCheckin(spot);
        }}
      />
      <CheckinPrivacyModal
        visible={activeCheckinSpot !== null}
        spot={activeCheckinSpot}
        isStamped={
          activeCheckinSpot ? stampedIds.includes(activeCheckinSpot.id) : false
        }
        onClose={() => setCheckinSpot(null)}
        onConfirmStamp={handleConfirmStamp}
      />
    </View>
  );
}

export function App({ repository, media }: AppProps = {}) {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.mapGround} />
      <AppErrorBoundary>
        <AppDataProvider repository={repository} media={media}>
          <AppShell />
        </AppDataProvider>
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.mapGround,
  },
  stateScreen: {
    flex: 1,
    backgroundColor: COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  stateTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.brick,
    textAlign: 'center',
  },
  stateBody: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.muted,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 6,
    backgroundColor: COLORS.vermilion,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 20,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
  retryBtnText: {
    color: COLORS.cream,
    fontSize: 13.5,
    fontWeight: '700',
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
