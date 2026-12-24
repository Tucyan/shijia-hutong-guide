import React, {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BackHandler,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GuideLoadingScreen } from './src/components/GuideLoadingScreen';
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
import { setScreenOrientation } from './src/native/orientation';
import {
  isAudioNativeAvailable,
  playNarrationAsset,
  stopNarration,
  subscribeAudioState,
} from './src/native/audio';
import { AtlasScreen } from './src/screens/AtlasScreen';
import {
  FormalHomeScreen,
  roamProgressToPlayerY,
  type HomeRoamSnapshot,
} from './src/screens/FormalHomeScreen';
import { JournalExportScreen } from './src/screens/JournalExportScreen';
import {
  JournalScreen,
  type JournalDraftSeed,
} from './src/screens/JournalScreen';
import {
  RoamScreen,
  type StoryOpenOptions,
  type VoxelCaptureTrigger,
} from './src/screens/RoamScreen';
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
  const roamStartProgressRef = useRef<number>(0);
  const latestRoamProgressRef = useRef<number>(0);
  const homeSnapshotGetterRef = useRef<(() => HomeRoamSnapshot) | null>(null);
  const [homeSnapshot, setHomeSnapshot] = useState<HomeRoamSnapshot | null>(
    null,
  );
  /** 体素世界内直达的叠加页（保持 RoamScreen 挂载，返回保留位置与同一份 SQLite 进度） */
  const [voxelOverlay, setVoxelOverlay] = useState<
    'none' | 'atlas' | 'journal' | 'export'
  >('none');
  const [voxelCaptureTrigger, setVoxelCaptureTrigger] =
    useState<VoxelCaptureTrigger | null>(null);
  const [voxelJournalSeed, setVoxelJournalSeed] =
    useState<JournalDraftSeed | null>(null);
  const captureTriggerSeqRef = useRef(0);
  const journalSeedSeqRef = useRef(0);
  const [focusedHomeSpotId, setFocusedHomeSpotId] = useState<string | null>(
    null,
  );
  const [focusedAtlasSpotId, setFocusedAtlasSpotId] = useState<string | null>(
    null,
  );
  const [exportEntryId, setExportEntryId] = useState<string | null>(null);
  const [pendingExportEntry, setPendingExportEntry] =
    useState<JournalEntry | null>(null);

  // 共用弹层状态
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [storySpot, setStorySpot] = useState<HutongSpot | null>(null);
  const [storyFromVoxel, setStoryFromVoxel] = useState<boolean>(false);
  const [storyShowAudioPlaceholder, setStoryShowAudioPlaceholder] =
    useState<boolean>(false);
  const [playingAudioSpotId, setPlayingAudioSpotId] = useState<string | null>(
    null,
  );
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
    (spot: HutongSpot, options?: StoryOpenOptions) => {
      const valid = resolveDisplaySpot(spot);
      if (!valid) {
        notify('该院落暂未纳入核验图鉴范围');
        return;
      }
      const inVoxel = Boolean(options?.fromVoxel || screen === 'roam');
      setStoryFromVoxel(inVoxel);
      setStoryShowAudioPlaceholder(Boolean(options?.showAudioPlaceholder));
      setStorySpot(valid);
    },
    [resolveDisplaySpot, notify, screen],
  );

  const requestVoxelCapture = useCallback((targetSpotId: string | null) => {
    setStorySpot(null);
    setCheckinSpot(null);
    setVoxelOverlay('none');
    captureTriggerSeqRef.current += 1;
    setVoxelCaptureTrigger({
      key: captureTriggerSeqRef.current,
      targetSpotId,
    });
  }, []);

  const handleRequestCheckin = useCallback(
    (spot: HutongSpot) => {
      const valid = resolveDisplaySpot(spot);
      if (!valid) {
        notify('该院落暂未纳入核验打卡范围');
        return;
      }
      // 体素世界内（含其打开的图鉴/详情）所有打卡入口不可绕过拍照验证
      if (screen === 'roam') {
        requestVoxelCapture(valid.id);
        return;
      }
      setCheckinSpot(valid);
    },
    [resolveDisplaySpot, notify, screen, requestVoxelCapture],
  );

  const handleConfirmVoxelStamp = useCallback(
    async (spot: HutongSpot, photoUri: string) => {
      const valid = resolveDisplaySpot(spot);
      if (!valid) {
        throw new Error('该院落暂未纳入核验打卡范围');
      }
      const alreadyStamped = stampedIds.includes(valid.id);
      const res = await stampSpot(valid, 'camera', { photoUri });
      if (res.status === 'cancelled') {
        throw new Error('未能完成打卡保存，请重试');
      }
      notify(
        alreadyStamped
          ? `${valid.houseNumber}已更新打卡（街景拍照）`
          : `已点亮 ${valid.houseNumber} · ${valid.stampWord}印（街景拍照）`,
      );
    },
    [resolveDisplaySpot, stampedIds, stampSpot, notify],
  );

  const handleWriteCaptureToJournal = useCallback(
    (photoUri: string, spot: HutongSpot | null) => {
      const validSpot = spot ? resolveDisplaySpot(spot) : null;
      journalSeedSeqRef.current += 1;
      setVoxelJournalSeed({
        key: journalSeedSeqRef.current,
        photoUri,
        poiId: validSpot?.id ?? null,
        title: validSpot ? `漫步 · ${validSpot.houseNumber}` : '',
        source: 'camera',
      });
      setVoxelOverlay('journal');
    },
    [resolveDisplaySpot],
  );

  useEffect(() => {
    const sub = subscribeAudioState(event => {
      if (event.status === 'playing' && event.poiId) {
        setPlayingAudioSpotId(event.poiId);
      } else if (
        event.status === 'completed' ||
        event.status === 'stopped' ||
        event.status === 'error'
      ) {
        setPlayingAudioSpotId(prev =>
          !event.poiId || prev === event.poiId ? null : prev,
        );
        if (event.status === 'error') {
          notify('播放失败，请查看文字讲解稿');
        }
      }
    });
    return () => {
      sub?.remove();
      void stopNarration();
    };
  }, [notify]);

  const handleToggleGuideAudio = useCallback(
    (spot?: HutongSpot) => {
      const target = spot ?? storySpot;
      if (!target) {
        notify('录音待提供');
        return;
      }
      if (playingAudioSpotId === target.id) {
        void stopNarration();
        setPlayingAudioSpotId(null);
        return;
      }
      if (!target.hasAudio || !target.audioPath) {
        notify('录音待提供');
        return;
      }
      if (!isAudioNativeAvailable()) {
        notify('当前环境不支持离线语音播放');
        return;
      }
      setPlayingAudioSpotId(target.id);
      void playNarrationAsset(target.audioPath, target.id).catch(() => {
        setPlayingAudioSpotId(null);
        notify('播放失败，请查看文字讲解稿');
      });
    },
    [notify, playingAudioSpotId, storySpot],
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
    (entry: JournalEntry, silent = false) => {
      setPendingExportEntry(entry);
      void saveJournalEntry(entry)
        .then(saved => {
          setPendingExportEntry(prev => (prev?.id === saved.id ? null : prev));
          setExportEntryId(prev => prev ?? saved.id);
          if (!silent) notify(`已保存手记《${saved.title}》`);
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

  const handleExportEntry = useCallback(
    (entryId: string) => {
      setExportEntryId(entryId);
      if (screen === 'roam') {
        setVoxelOverlay('export');
      } else {
        setScreen('export');
      }
    },
    [screen],
  );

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
    if (!ready || activeExportEntry) {
      return;
    }
    if (screen === 'export') {
      setScreen('journal');
    } else if (screen === 'roam' && voxelOverlay === 'export') {
      setVoxelOverlay('journal');
    }
  }, [ready, screen, voxelOverlay, activeExportEntry]);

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

  useEffect(() => {
    if (screen !== 'roam') {
      void setScreenOrientation('portrait');
    }
  }, [screen]);

  const handleFocusHandled = useCallback(() => {
    setFocusedHomeSpotId(null);
  }, []);

  const handleOpenAtlas = useCallback(
    (snapshot?: HomeRoamSnapshot, initialSpotId?: string | null) => {
      void stopNarration();
      setPlayingAudioSpotId(null);
      if (snapshot) {
        setHomeSnapshot(snapshot);
      }
      setFocusedAtlasSpotId(
        initialSpotId && isDisplaySpotId(initialSpotId) ? initialSpotId : null,
      );
      setScreen('atlas');
    },
    [],
  );

  const handleAtlasInitialSpotConsumed = useCallback(() => {
    setFocusedAtlasSpotId(null);
  }, []);

  const handleStoryOpenAtlas = useCallback(
    (spot: HutongSpot) => {
      const fromVoxel = storyFromVoxel;
      setStorySpot(null);
      setStoryFromVoxel(false);
      setStoryShowAudioPlaceholder(false);
      setFocusedAtlasSpotId(isDisplaySpotId(spot.id) ? spot.id : null);
      if (fromVoxel || screen === 'roam') {
        setVoxelOverlay('atlas');
        return;
      }
      void stopNarration();
      setPlayingAudioSpotId(null);
      if (screen === 'home') {
        const snap = homeSnapshotGetterRef.current?.();
        if (snap) {
          setHomeSnapshot(snap);
        }
      }
      setScreen('atlas');
    },
    [screen, storyFromVoxel],
  );

  const handleOpenJournal = useCallback((snapshot?: HomeRoamSnapshot) => {
    void stopNarration();
    setPlayingAudioSpotId(null);
    if (snapshot) {
      setHomeSnapshot(snapshot);
    }
    setScreen('journal');
  }, []);

  const handleOpenRoam = useCallback(
    (
      spotId: string | null,
      startProgress = 0,
      snapshot?: HomeRoamSnapshot,
    ) => {
      void stopNarration();
      setPlayingAudioSpotId(null);
      // 两边只同步东西位置，不固定西口、不吸附建筑、不经过 2.5D 选站页
      const validSpotId = spotId && isDisplaySpotId(spotId) ? spotId : null;
      const clampedProgress = Number.isFinite(startProgress)
        ? Math.max(0, Math.min(1, startProgress))
        : 0;
      setRoamSpotId(validSpotId);
      setRoamStartProgress(clampedProgress);
      roamStartProgressRef.current = clampedProgress;
      latestRoamProgressRef.current = clampedProgress;
      setVoxelOverlay('none');
      setVoxelCaptureTrigger(null);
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

  const handleRoamProgress = useCallback((nextProgress: number) => {
    if (!Number.isFinite(nextProgress)) {
      return;
    }
    const clamped = Math.max(0, Math.min(1, nextProgress));
    latestRoamProgressRef.current = clamped;
  }, []);

  const handleExitRoam = useCallback(
    (finalProgress?: number) => {
      void stopNarration();
      setPlayingAudioSpotId(null);
      void setScreenOrientation('portrait');
      const resolved =
        typeof finalProgress === 'number' && Number.isFinite(finalProgress)
          ? Math.max(0, Math.min(1, finalProgress))
          : latestRoamProgressRef.current;
      latestRoamProgressRef.current = resolved;
      // 退出时只同步东西位置回首页地图（若未移动则原样保留视野）
      const startP = roamStartProgressRef.current;
      setHomeSnapshot(prev => {
        if (!prev) {
          return prev;
        }
        if (Math.abs(resolved - startP) <= 1e-5) {
          return prev;
        }
        const nextPlayerY = roamProgressToPlayerY(resolved);
        const deltaY = nextPlayerY - prev.playerY;
        return {
          ...prev,
          playerY: nextPlayerY,
          camera: {
            ...prev.camera,
            y: prev.camera.y + deltaY,
          },
        };
      });
      setVoxelOverlay('none');
      setStorySpot(null);
      setStoryFromVoxel(false);
      setStoryShowAudioPlaceholder(false);
      setCheckinSpot(null);
      setScreen('home');
    },
    [],
  );

  // 统一系统返回处理（Android 物理返回键 + Web 浏览器 popstate 共用）
  const handleSystemBack = useCallback((): boolean => {
    if (checkinSpot !== null) {
      setCheckinSpot(null);
      return true;
    }
    if (storySpot !== null) {
      setStorySpot(null);
      setStoryFromVoxel(false);
      setStoryShowAudioPlaceholder(false);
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
    if (screen === 'roam') {
      if (voxelOverlay === 'export') {
        setVoxelOverlay('journal');
        return true;
      }
      if (voxelOverlay !== 'none') {
        setVoxelOverlay('none');
        return true;
      }
      handleExitRoam();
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
  }, [
    checkinSpot,
    storySpot,
    searchOpen,
    overviewOpen,
    screen,
    voxelOverlay,
    handleExitRoam,
  ]);

  const handleSystemBackRef = useRef(handleSystemBack);
  handleSystemBackRef.current = handleSystemBack;

  // Android 物理/手势返回键处理（Web 端跳过，避免 react-native-web 报错）
  useEffect(() => {
    if (
      Platform.OS === 'web' ||
      typeof BackHandler?.addEventListener !== 'function'
    ) {
      return undefined;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () =>
      handleSystemBackRef.current(),
    );
    return () => {
      sub?.remove?.();
    };
  }, []);

  // Web 端浏览器系统返回（history.pushState / popstate）同步，确保返回地图时同样只同步东西位置
  const navDepth = useMemo(() => {
    let depth = 0;
    if (screen === 'roam') {
      depth = 1;
      if (voxelOverlay === 'atlas' || voxelOverlay === 'journal') {
        depth = 2;
      } else if (voxelOverlay === 'export') {
        depth = 3;
      }
    } else if (screen === 'export') {
      depth = 2;
    } else if (screen !== 'home') {
      depth = 1;
    }
    if (overviewOpen) depth += 1;
    if (searchOpen) depth += 1;
    if (storySpot !== null) depth += 1;
    if (checkinSpot !== null) depth += 1;
    return depth;
  }, [
    screen,
    voxelOverlay,
    overviewOpen,
    searchOpen,
    storySpot,
    checkinSpot,
  ]);
  const navDepthRef = useRef(navDepth);
  navDepthRef.current = navDepth;
  const webHistoryDepthRef = useRef(0);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      return undefined;
    }
    const g = globalThis as {
      window?: {
        history?: {
          state?: { shijiaDepth?: number } | null;
          pushState?(data: unknown, unused: string): void;
          replaceState?(data: unknown, unused: string): void;
        };
        addEventListener?(type: string, listener: (e: unknown) => void): void;
        removeEventListener?(
          type: string,
          listener: (e: unknown) => void,
        ): void;
      };
    };
    const win = g.window;
    if (!win?.addEventListener || !win.history) {
      return undefined;
    }
    const onPopState = () => {
      if (navDepthRef.current > 0) {
        webHistoryDepthRef.current = Math.max(0, navDepthRef.current - 1);
        handleSystemBackRef.current();
      } else {
        webHistoryDepthRef.current = 0;
      }
    };
    win.addEventListener('popstate', onPopState);
    return () => {
      win.removeEventListener?.('popstate', onPopState);
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      return;
    }
    const g = globalThis as {
      window?: {
        history?: {
          pushState?(data: unknown, unused: string): void;
          replaceState?(data: unknown, unused: string): void;
        };
      };
    };
    const hist = g.window?.history;
    if (!hist?.pushState) {
      return;
    }
    if (navDepth > webHistoryDepthRef.current) {
      while (webHistoryDepthRef.current < navDepth) {
        webHistoryDepthRef.current += 1;
        hist.pushState({ shijiaDepth: webHistoryDepthRef.current }, '');
      }
    } else if (navDepth < webHistoryDepthRef.current) {
      webHistoryDepthRef.current = navDepth;
      hist.replaceState?.({ shijiaDepth: navDepth }, '');
    }
  }, [navDepth]);

  const activeStorySpot = useMemo(
    () => resolveDisplaySpot(storySpot),
    [resolveDisplaySpot, storySpot],
  );
  const activeCheckinSpot = useMemo(
    () => resolveDisplaySpot(checkinSpot),
    [resolveDisplaySpot, checkinSpot],
  );

  if (loading && !ready) {
    return <GuideLoadingScreen />;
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
          snapshotGetterRef={homeSnapshotGetterRef}
          onFocusHandled={handleFocusHandled}
          onOpenAtlas={handleOpenAtlas}
          onOpenJournal={handleOpenJournal}
          onOpenRoam={handleOpenRoam}
          onOpenOverview={() => setOverviewOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenStory={handleOpenStory}
          onRequestCheckin={handleRequestCheckin}
          playingAudioSpotId={playingAudioSpotId}
          onToggleGuideAudio={handleToggleGuideAudio}
        />
      )}

      {screen === 'atlas' && (
        <AtlasScreen
          stampedIds={stampedIds}
          favoriteIds={favoriteIds}
          initialSpotId={focusedAtlasSpotId}
          onInitialSpotConsumed={handleAtlasInitialSpotConsumed}
          onBack={() => {
            setFocusedAtlasSpotId(null);
            setScreen('home');
          }}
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
        <View style={styles.root}>
          <RoamScreen
            initialSpotId={roamSpotId ?? null}
            startProgress={roamStartProgress}
            stampedIds={stampedIds}
            onBack={handleExitRoam}
            onOpenStory={handleOpenStory}
            onRequestCheckin={handleRequestCheckin}
            onProgress={handleRoamProgress}
            onOpenAtlas={() => setVoxelOverlay('atlas')}
            onOpenJournal={() => setVoxelOverlay('journal')}
            onConfirmVoxelStamp={handleConfirmVoxelStamp}
            onWriteCaptureToJournal={handleWriteCaptureToJournal}
            onNotify={notify}
            playingAudioSpotId={playingAudioSpotId}
            onToggleGuideAudio={handleToggleGuideAudio}
            overlayOpen={voxelOverlay !== 'none'}
            captureTrigger={voxelCaptureTrigger}
            onCaptureTriggerConsumed={() => setVoxelCaptureTrigger(null)}
          />

          {voxelOverlay === 'atlas' && (
            <View style={styles.voxelOverlayLayer}>
              <AtlasScreen
                stampedIds={stampedIds}
                favoriteIds={favoriteIds}
                requireVoxelPhoto
                initialSpotId={focusedAtlasSpotId}
                onInitialSpotConsumed={handleAtlasInitialSpotConsumed}
                onBack={() => {
                  setFocusedAtlasSpotId(null);
                  setVoxelOverlay('none');
                }}
                onOpenSearch={() => setSearchOpen(true)}
                onOpenStory={spot =>
                  handleOpenStory(spot, { fromVoxel: true })
                }
                onRequestCheckin={handleRequestCheckin}
                onNotify={notify}
              />
            </View>
          )}

          {voxelOverlay === 'journal' && (
            <View style={styles.voxelOverlayLayer}>
              <JournalScreen
                entries={journalEntries}
                stampedIds={stampedIds}
                initialDraftSeed={voxelJournalSeed}
                onInitialDraftConsumed={() => setVoxelJournalSeed(null)}
                onBack={() => setVoxelOverlay('none')}
                onSaveEntry={handleSaveEntry}
                onDeleteEntry={handleDeleteEntry}
                onExportEntry={handleExportEntry}
              />
            </View>
          )}

          {voxelOverlay === 'export' && activeExportEntry ? (
            <View style={styles.voxelOverlayLayer}>
              <JournalExportScreen
                entry={activeExportEntry}
                onBack={() => setVoxelOverlay('journal')}
                onUpdateEntry={entry => handleSaveEntry(entry, true)}
                onNotify={notify}
              />
            </View>
          ) : null}
        </View>
      )}

      {screen === 'export' && activeExportEntry ? (
        <JournalExportScreen
          entry={activeExportEntry}
          onBack={() => setScreen('journal')}
          onUpdateEntry={entry => handleSaveEntry(entry, true)}
          onNotify={notify}
        />
      ) : null}

      {/* 共用轻提示 Toast（体素页置于上方天空留白区，避免遮挡底部摇杆与前行按钮） */}
      {toast ? (
        <View
          pointerEvents="none"
          style={[
            styles.toastWrap,
            screen === 'roam' && voxelOverlay === 'none' && styles.toastWrapRoam,
          ]}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      {/* 共用弹层 */}
      <HutongOverviewModal
        visible={overviewOpen}
        onOpenStory={handleOpenStory}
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
        showAudioPlaceholder={storyShowAudioPlaceholder}
        isAudioPlaying={
          Boolean(activeStorySpot && playingAudioSpotId === activeStorySpot.id)
        }
        onPlayGuidePlaceholder={handleToggleGuideAudio}
        requireVoxelPhoto={storyFromVoxel}
        onClose={() => {
          setStorySpot(null);
          setStoryFromVoxel(false);
          setStoryShowAudioPlaceholder(false);
        }}
        onToggleFavorite={handleToggleFavorite}
        onOpenAtlas={handleStoryOpenAtlas}
        onRequestCheckin={spot => {
          const fromVoxel = storyFromVoxel;
          setStorySpot(null);
          setStoryFromVoxel(false);
          setStoryShowAudioPlaceholder(false);
          if (fromVoxel) {
            requestVoxelCapture(spot.id);
          } else {
            handleRequestCheckin(spot);
          }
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
  toastWrapRoam: {
    bottom: undefined,
    top: 158,
  },
  voxelOverlayLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    elevation: 20,
    backgroundColor: COLORS.cream,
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
