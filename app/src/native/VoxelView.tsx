import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  UIManager,
  View,
  findNodeHandle,
  requireNativeComponent,
  type HostComponent,
  type NativeSyntheticEvent,
  type ViewProps,
} from 'react-native';
import { isVerifiedDisplayPoiId } from '../db/types';
import { COLORS } from '../theme/tokens';
import { VoxelFallback2D } from './VoxelFallback2D';
import {
  buildVoxelSourceUri,
  clampVoxelProgress,
  parseVoxelBridgeMessage,
  type VoxelHostCommand,
} from './voxelProgress';

export const OFFLINE_VOXEL_URI = 'file:///android_asset/web3d/index.html';
const VOXEL_DISCLAIMER = '示意沙盘 · 非测绘复原';
const LOAD_TIMEOUT_MS = 8000;

export interface VoxelViewProps {
  spotId: string;
  onClose: () => void;
  /** 可选：集成轮接入后用于同步当前选中的 verified 点位（不含 42 号） */
  onSelectSpot?: (spotId: string) => void;
  /** 可选：进入体素世界时的初始纵向里程（0=西口，1=东口），按世界坐标比例换算，非最近点吸附 */
  startProgress?: number;
  /** 可选：首次加载、移动与返回时回传最新纵向里程（0=西口，1=东口，西→东单调不倒退） */
  onProgress?: (progress: number) => void;
}

interface NativeWebMessageEvent {
  data: string;
}
interface NativeLoadReadyEvent {
  url: string;
}
interface NativeLoadErrorEvent {
  reason: string;
}

interface NativeVoxelWebViewProps extends ViewProps {
  sourceUri: string;
  onWebMessage?: (e: NativeSyntheticEvent<NativeWebMessageEvent>) => void;
  onLoadReady?: (e: NativeSyntheticEvent<NativeLoadReadyEvent>) => void;
  onLoadError?: (e: NativeSyntheticEvent<NativeLoadErrorEvent>) => void;
}

const VIEW_NAME = 'ShijiaVoxelWebView';

let cachedNativeView: HostComponent<NativeVoxelWebViewProps> | null | undefined;
function getNativeVoxelWebView(): HostComponent<NativeVoxelWebViewProps> | null {
  if (Platform.OS !== 'android') {
    return null;
  }
  if (cachedNativeView !== undefined) {
    return cachedNativeView;
  }
  try {
    const config = UIManager.getViewManagerConfig?.(VIEW_NAME);
    cachedNativeView = config
      ? requireNativeComponent<NativeVoxelWebViewProps>(VIEW_NAME)
      : null;
  } catch {
    cachedNativeView = null;
  }
  return cachedNativeView;
}

/**
 * 全街离线体素 3D 视图（Android 原生 WebView + 失败时自动 2.5D 等距 SVG 降级）
 * - 严格加载包内 file:///android_asset/web3d/index.html，禁止联网回源
 * - 支持 startProgress / onProgress（0=西口，1=东口），严禁用 focusPoi 重置位置
 * - 仅西向东单向漫游，禁止倒退或循环；仅接受 verified 十点白名单（不含 42 号）
 */
export function VoxelView({
  spotId,
  onClose,
  onSelectSpot,
  startProgress,
  onProgress,
}: VoxelViewProps) {
  const NativeWebView = getNativeVoxelWebView();
  const webViewRef = useRef<React.ComponentRef<typeof View> | null>(null);

  const initialProgressRef = useRef<number>(clampVoxelProgress(startProgress));
  const initialUriRef = useRef<string>(
    buildVoxelSourceUri(OFFLINE_VOXEL_URI, initialProgressRef.current),
  );
  const currentProgressRef = useRef<number>(initialProgressRef.current);
  const hasInitializedProgressRef = useRef<boolean>(false);

  const [currentSpotId, setCurrentSpotId] = useState<string>(
    isVerifiedDisplayPoiId(spotId) ? spotId : 'H01-P001',
  );
  const [fallbackProgress, setFallbackProgress] = useState<number>(
    initialProgressRef.current,
  );
  const [useFallback, setUseFallback] = useState<boolean>(!NativeWebView);
  const [fallbackReason, setFallbackReason] = useState<string | null>(
    NativeWebView ? null : '当前环境无离线 WebView，已切换降级视图',
  );
  const [ready, setReady] = useState<boolean>(false);

  const sendCommand = useCallback((payload: VoxelHostCommand) => {
    const node = findNodeHandle(webViewRef.current);
    if (node == null) {
      return;
    }
    UIManager.dispatchViewManagerCommand(node, 'postMessage', [
      JSON.stringify(payload),
    ]);
  }, []);

  const reportProgressMonotonic = useCallback(
    (rawProgress: number) => {
      const next = clampVoxelProgress(rawProgress);
      if (next < currentProgressRef.current - 1e-6) {
        return;
      }
      const monotonic = Math.max(currentProgressRef.current, next);
      currentProgressRef.current = monotonic;
      setFallbackProgress(monotonic);
      onProgress?.(monotonic);
    },
    [onProgress],
  );

  // 仅同步本地选中点位展示，严禁发送 focusPoi 重置漫游位置
  useEffect(() => {
    if (isVerifiedDisplayPoiId(spotId)) {
      setCurrentSpotId(spotId);
    }
  }, [spotId]);

  // 外部 startProgress 若显著向东推进（非回声、非倒退），则同步到体素世界
  useEffect(() => {
    if (typeof startProgress !== 'number' || !Number.isFinite(startProgress)) {
      return;
    }
    const incoming = clampVoxelProgress(startProgress);
    if (incoming > currentProgressRef.current + 0.002) {
      currentProgressRef.current = incoming;
      setFallbackProgress(incoming);
      if (ready && !useFallback) {
        sendCommand({ type: 'setProgress', progress: incoming });
      }
    }
  }, [startProgress, ready, useFallback, sendCommand]);

  // 加载超时保护：避免 WebView 白屏卡死
  useEffect(() => {
    if (useFallback || ready || !NativeWebView) {
      return;
    }
    const timer = setTimeout(() => {
      setUseFallback(true);
      setFallbackReason('离线 3D 沙盘加载超时，已自动切换 2.5D');
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [useFallback, ready, NativeWebView]);

  const syncInitialProgress = useCallback(() => {
    if (hasInitializedProgressRef.current) {
      return;
    }
    hasInitializedProgressRef.current = true;
    const p = currentProgressRef.current;
    sendCommand({ type: 'setProgress', progress: p, resetMin: true });
    onProgress?.(p);
  }, [sendCommand, onProgress]);

  const handleLoadReady = useCallback(() => {
    setReady(true);
    syncInitialProgress();
  }, [syncInitialProgress]);

  const handleLoadError = useCallback(
    (e: NativeSyntheticEvent<NativeLoadErrorEvent>) => {
      const reason = e.nativeEvent?.reason || 'webgl-unavailable';
      setUseFallback(true);
      setFallbackReason(`离线 3D 不可用：${reason}`);
    },
    [],
  );

  const handleWebMessage = useCallback(
    (e: NativeSyntheticEvent<NativeWebMessageEvent>) => {
      const msg = parseVoxelBridgeMessage(e.nativeEvent?.data);
      if (!msg) {
        return;
      }
      if (msg.type === 'fallback2D') {
        setUseFallback(true);
        setFallbackReason(
          msg.reason ? `WebGL 降级：${msg.reason}` : 'WebGL 不可用',
        );
        return;
      }
      if (msg.type === 'ready') {
        setReady(true);
        if (!hasInitializedProgressRef.current) {
          syncInitialProgress();
        }
        return;
      }
      if (msg.type === 'progress') {
        reportProgressMonotonic(msg.progress);
        return;
      }
      if (msg.type === 'selectPoi' && isVerifiedDisplayPoiId(msg.poiId)) {
        setCurrentSpotId(msg.poiId);
        onSelectSpot?.(msg.poiId);
      }
    },
    [onSelectSpot, reportProgressMonotonic, syncInitialProgress],
  );

  const handleAlignEast = useCallback(() => {
    if (!useFallback && ready) {
      sendCommand({ type: 'resetCamera' });
    }
  }, [useFallback, ready, sendCommand]);

  const handleClose = useCallback(() => {
    if (!useFallback && ready) {
      sendCommand({ type: 'flushProgress' });
    }
    onProgress?.(currentProgressRef.current);
    onClose();
  }, [useFallback, ready, sendCommand, onProgress, onClose]);

  const handleFallbackSelect = useCallback(
    (nextId: string) => {
      if (isVerifiedDisplayPoiId(nextId)) {
        setCurrentSpotId(nextId);
        onSelectSpot?.(nextId);
      }
    },
    [onSelectSpot],
  );

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="关闭体素沙盘"
          onPress={handleClose}
          style={styles.btn}>
          <Text style={styles.btnText}>关闭</Text>
        </Pressable>

        <View style={styles.badge}>
          <Text style={styles.badgeText}>{VOXEL_DISCLAIMER}</Text>
        </View>

        <View style={styles.rightActions}>
          {!useFallback && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="朝向正东"
              onPress={handleAlignEast}
              style={styles.btn}>
              <Text style={styles.btnText}>正东</Text>
            </Pressable>
          )}
          {NativeWebView ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="切换 3D 与 2.5D 视图"
              onPress={() => {
                setUseFallback(prev => {
                  const next = !prev;
                  if (!next) {
                    hasInitializedProgressRef.current = false;
                    setReady(false);
                    initialUriRef.current = buildVoxelSourceUri(
                      OFFLINE_VOXEL_URI,
                      currentProgressRef.current,
                    );
                  }
                  return next;
                });
                setFallbackReason(null);
              }}
              style={[styles.btn, styles.modeBtn]}>
              <Text style={styles.modeBtnText}>
                {useFallback ? '3D' : '2.5D'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.stage}>
        {useFallback || !NativeWebView ? (
          <VoxelFallback2D
            spotId={currentSpotId}
            progress={fallbackProgress}
            reason={fallbackReason}
            onSelectSpot={handleFallbackSelect}
          />
        ) : (
          <NativeWebView
            ref={webViewRef as never}
            style={styles.webview}
            sourceUri={initialUriRef.current}
            onLoadReady={handleLoadReady}
            onLoadError={handleLoadError}
            onWebMessage={handleWebMessage}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F4ECDC',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.cream,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  rightActions: {
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  badgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  btn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  btnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.brick,
  },
  modeBtn: {
    backgroundColor: COLORS.slateRoof,
    borderColor: COLORS.slateRoof,
  },
  modeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.cream,
  },
  stage: {
    flex: 1,
  },
  webview: {
    flex: 1,
    backgroundColor: '#F4ECDC',
  },
});
