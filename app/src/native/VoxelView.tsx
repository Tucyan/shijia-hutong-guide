import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  UIManager,
  View,
  findNodeHandle,
  requireNativeComponent,
  type HostComponent,
  type NativeSyntheticEvent,
  type ViewProps,
} from 'react-native';
import { VoxelFloatingControls } from '../components/VoxelFloatingControls';
import { isVerifiedDisplayPoiId } from '../db/types';
import { saveDataUrlToLocalSandbox } from './media';
import { VoxelFallback2D } from './VoxelFallback2D';
import {
  MAX_VOXEL_BRIDGE_MESSAGE_CHARS,
  buildVoxelSourceUri,
  clampVoxelProgress,
  isAllowedVoxelOriginUrl,
  parseVoxelBridgeMessage,
  type VoxelHostCommand,
} from './voxelProgress';

export const OFFLINE_VOXEL_URI = 'file:///android_asset/web3d/index.html';
const VOXEL_DISCLAIMER = '示意沙盘 · 非测绘复原';
const LOAD_TIMEOUT_MS = 8000;
const CAPTURE_TIMEOUT_MS = 5000;

export interface VoxelCaptureResult {
  uri: string;
  poiId: string | null;
  reason?: string;
}

export interface VoxelViewProps {
  spotId: string;
  onClose: () => void;
  /** 可选：集成轮接入后用于同步当前选中的 verified 点位（不含 42 号） */
  onSelectSpot?: (spotId: string) => void;
  /** 可选：进入体素世界时的初始纵向里程（0=西口，1=东口），按世界坐标比例换算，非最近点吸附 */
  startProgress?: number;
  /** 可选：首次加载、移动与返回时回传最新纵向里程（0=西口，1=东口，支持前后自由移动） */
  onProgress?: (progress: number) => void;
  /** 可选：基于角色真实位置且具备对应体素模型的附近白名单点位（无附近点位时回传 null） */
  onNearbyChange?: (id: string | null) => void;
  /** 可选：递增触发一次无 HUD 真实 WebGL 虚拟拍照 */
  captureRequest?: number;
  /** 可选：虚拟拍照结果（Android 为 App 私有目录持久 file:// URI，不含 42 号等未核验点位） */
  onCapture?: (result: VoxelCaptureResult) => void;
  /** 可选：当前是否为横屏及切换方向回调 */
  isLandscape?: boolean;
  onToggleOrientation?: () => void;
  /** 可选：上层打开图鉴/手记/导出等全屏覆盖页时隐藏体素悬浮 HUD（避免 Android elevation 反压） */
  hideControls?: boolean;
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
 * - 支持 onNearbyChange / captureRequest / onCapture（同帧无 HUD 拍照 + 多点射线遮挡校验 + 私有文件持久化）
 * - 支持西↔东沿街自由前后移动（两端停住不越界、不循环；ADR-009）；仅接受 verified 十点白名单（不含 42 号）
 */
export function VoxelView({
  spotId,
  onClose,
  onSelectSpot,
  startProgress,
  onProgress,
  onNearbyChange,
  captureRequest,
  onCapture,
  isLandscape = false,
  onToggleOrientation,
  hideControls = false,
}: VoxelViewProps) {
  const NativeWebView = getNativeVoxelWebView();
  const webViewRef = useRef<React.ComponentRef<typeof View> | null>(null);

  const initialProgressRef = useRef<number>(clampVoxelProgress(startProgress));
  const lastStartProgressPropRef = useRef<number | undefined>(startProgress);
  const initialUriRef = useRef<string>(
    buildVoxelSourceUri(OFFLINE_VOXEL_URI, initialProgressRef.current),
  );
  const currentProgressRef = useRef<number>(initialProgressRef.current);
  const hasInitializedProgressRef = useRef<boolean>(false);
  const lastNearbyRef = useRef<string | null>(null);
  const lastCaptureReqRef = useRef<number>(
    typeof captureRequest === 'number' && Number.isFinite(captureRequest)
      ? captureRequest
      : 0,
  );
  const pendingCaptureReqRef = useRef<number | null>(null);
  const captureTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef<boolean>(true);
  const onCaptureRef = useRef(onCapture);
  const onNearbyChangeRef = useRef(onNearbyChange);

  useEffect(() => {
    onCaptureRef.current = onCapture;
  }, [onCapture]);

  useEffect(() => {
    onNearbyChangeRef.current = onNearbyChange;
  }, [onNearbyChange]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (captureTimerRef.current) {
        clearTimeout(captureTimerRef.current);
        captureTimerRef.current = null;
      }
    };
  }, []);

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
  const [headingDeg, setHeadingDeg] = useState<number>(0);

  const clearCaptureTimer = useCallback(() => {
    if (captureTimerRef.current) {
      clearTimeout(captureTimerRef.current);
      captureTimerRef.current = null;
    }
  }, []);

  const emitNearby = useCallback((nextId: string | null) => {
    const normalized =
      typeof nextId === 'string' && isVerifiedDisplayPoiId(nextId)
        ? nextId
        : null;
    if (normalized !== lastNearbyRef.current) {
      lastNearbyRef.current = normalized;
      onNearbyChangeRef.current?.(normalized);
    }
  }, []);

  const sendCommand = useCallback((payload: VoxelHostCommand) => {
    const node = findNodeHandle(webViewRef.current);
    if (node == null) {
      return;
    }
    UIManager.dispatchViewManagerCommand(node, 'postMessage', [
      JSON.stringify(payload),
    ]);
  }, []);

  const reportProgress = useCallback(
    (rawProgress: number) => {
      const next = clampVoxelProgress(rawProgress);
      if (Math.abs(next - currentProgressRef.current) < 1e-6) {
        return;
      }
      currentProgressRef.current = next;
      setFallbackProgress(next);
      onProgress?.(next);
    },
    [onProgress],
  );

  // 仅同步本地选中点位展示，严禁发送 focusPoi 重置漫游位置
  useEffect(() => {
    if (isVerifiedDisplayPoiId(spotId)) {
      setCurrentSpotId(spotId);
    }
  }, [spotId]);

  // 外部 startProgress prop 实际变化时，双向同步到体素世界（避免切换 2.5D/3D 时用旧 prop 覆盖当前位置）
  useEffect(() => {
    if (typeof startProgress !== 'number' || !Number.isFinite(startProgress)) {
      return;
    }
    if (lastStartProgressPropRef.current === startProgress) {
      return;
    }
    lastStartProgressPropRef.current = startProgress;
    const incoming = clampVoxelProgress(startProgress);
    if (Math.abs(incoming - currentProgressRef.current) > 0.002) {
      currentProgressRef.current = incoming;
      setFallbackProgress(incoming);
      if (ready && !useFallback) {
        sendCommand({ type: 'setProgress', progress: incoming });
      }
    }
  }, [startProgress, ready, useFallback, sendCommand]);

  // 切入 2.5D 降级视图时清空附近 3D 建筑状态
  useEffect(() => {
    if (useFallback || !NativeWebView) {
      emitNearby(null);
    }
  }, [useFallback, NativeWebView, emitNearby]);

  // captureRequest 递增触发一次真实 WebGL 拍照
  useEffect(() => {
    if (
      typeof captureRequest !== 'number' ||
      !Number.isFinite(captureRequest) ||
      captureRequest <= lastCaptureReqRef.current
    ) {
      return;
    }
    lastCaptureReqRef.current = captureRequest;
    if (useFallback || !NativeWebView || !ready) {
      onCaptureRef.current?.({
        uri: '',
        poiId: null,
        reason: 'webgl-unavailable',
      });
      return;
    }
    pendingCaptureReqRef.current = captureRequest;
    clearCaptureTimer();
    captureTimerRef.current = setTimeout(() => {
      if (pendingCaptureReqRef.current === captureRequest) {
        pendingCaptureReqRef.current = null;
        onCaptureRef.current?.({
          uri: '',
          poiId: null,
          reason: 'capture-timeout',
        });
      }
    }, CAPTURE_TIMEOUT_MS);
    sendCommand({ type: 'capturePhoto', requestId: captureRequest });
  }, [captureRequest, useFallback, NativeWebView, ready, sendCommand, clearCaptureTimer]);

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

  const handleLoadReady = useCallback(
    (e: NativeSyntheticEvent<NativeLoadReadyEvent>) => {
      const url = e.nativeEvent?.url;
      if (url && !isAllowedVoxelOriginUrl(url)) {
        setUseFallback(true);
        setFallbackReason('已拦截非本地离线资源');
        return;
      }
      setReady(true);
      syncInitialProgress();
    },
    [syncInitialProgress],
  );

  const handleLoadError = useCallback(
    (e: NativeSyntheticEvent<NativeLoadErrorEvent>) => {
      const reason = e.nativeEvent?.reason || 'webgl-unavailable';
      setUseFallback(true);
      setFallbackReason(`离线 3D 不可用：${reason}`);
    },
    [],
  );

  const handleCaptureMessage = useCallback(
    async (msg: {
      requestId: number;
      ok: boolean;
      dataUrl: string;
      poiId: string | null;
      reason?: string;
    }) => {
      if (
        pendingCaptureReqRef.current == null ||
        msg.requestId !== pendingCaptureReqRef.current
      ) {
        return;
      }
      pendingCaptureReqRef.current = null;
      clearCaptureTimer();

      if (!msg.ok || !msg.dataUrl) {
        onCaptureRef.current?.({
          uri: '',
          poiId: null,
          reason: msg.reason || 'capture-failed',
        });
        return;
      }

      const verifiedPoiId =
        typeof msg.poiId === 'string' && isVerifiedDisplayPoiId(msg.poiId)
          ? msg.poiId
          : null;
      const safeReason = verifiedPoiId ? undefined : msg.reason;

      try {
        const asset = await saveDataUrlToLocalSandbox(
          msg.dataUrl,
          verifiedPoiId || 'scenic',
        );
        if (!mountedRef.current) {
          return;
        }
        onCaptureRef.current?.({
          uri: asset.uri,
          poiId: verifiedPoiId,
          ...(safeReason ? { reason: safeReason } : {}),
        });
      } catch {
        if (!mountedRef.current) {
          return;
        }
        onCaptureRef.current?.({
          uri: '',
          poiId: null,
          reason: 'save-failed',
        });
      }
    },
    [clearCaptureTimer],
  );

  const handleWebMessage = useCallback(
    (e: NativeSyntheticEvent<NativeWebMessageEvent>) => {
      const raw = e.nativeEvent?.data;
      if (typeof raw === 'string' && raw.length > MAX_VOXEL_BRIDGE_MESSAGE_CHARS) {
        return;
      }
      const msg = parseVoxelBridgeMessage(raw);
      if (!msg) {
        return;
      }
      if (msg.type === 'fallback2D') {
        setUseFallback(true);
        setFallbackReason(
          msg.reason ? `WebGL 降级：${msg.reason}` : 'WebGL 不可用',
        );
        emitNearby(null);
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
        reportProgress(msg.progress);
        return;
      }
      if (msg.type === 'heading') {
        setHeadingDeg(prev =>
          Math.abs(msg.headingDeg - prev) < 0.8 ? prev : msg.headingDeg,
        );
        return;
      }
      if (msg.type === 'nearby') {
        emitNearby(msg.poiId);
        return;
      }
      if (msg.type === 'captureResult') {
        void handleCaptureMessage(msg);
        return;
      }
      if (msg.type === 'selectPoi' && isVerifiedDisplayPoiId(msg.poiId)) {
        setCurrentSpotId(msg.poiId);
        onSelectSpot?.(msg.poiId);
      }
    },
    [
      onSelectSpot,
      reportProgress,
      syncInitialProgress,
      emitNearby,
      handleCaptureMessage,
    ],
  );

  const handleAlignEast = useCallback(() => {
    setHeadingDeg(0);
    if (!useFallback && ready) {
      sendCommand({ type: 'resetCamera' });
    }
  }, [useFallback, ready, sendCommand]);

  const handleClose = useCallback(() => {
    if (!useFallback && ready) {
      sendCommand({ type: 'flushProgress' });
    }
    emitNearby(null);
    onProgress?.(currentProgressRef.current);
    onClose();
  }, [useFallback, ready, sendCommand, emitNearby, onProgress, onClose]);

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

      {!hideControls ? (
        <VoxelFloatingControls
          disclaimerText={VOXEL_DISCLAIMER}
          useFallback={useFallback}
          headingDeg={headingDeg}
          isLandscape={isLandscape}
          onToggleOrientation={onToggleOrientation}
          onClose={handleClose}
          onAlignEast={handleAlignEast}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#F4ECDC',
  },
  stage: {
    flex: 1,
    position: 'relative',
    width: '100%',
    height: '100%',
  },
  webview: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#F4ECDC',
  },
});
