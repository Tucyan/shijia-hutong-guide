import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import voxelHtmlAssetUrl from '../../android/app/src/main/assets/web3d/index.html?url';
import { isVerifiedDisplayPoiId } from '../db/types';
import { COLORS } from '../theme/tokens';
import { VoxelFallback2D } from './VoxelFallback2D';
import {
  buildVoxelSourceUri,
  clampVoxelProgress,
  parseVoxelBridgeMessage,
  type VoxelHostCommand,
} from './voxelProgress';

const VOXEL_DISCLAIMER = '示意沙盘 · 非测绘复原';
const LOAD_TIMEOUT_MS = 8000;

export interface VoxelViewProps {
  spotId: string;
  onClose: () => void;
  onSelectSpot?: (spotId: string) => void;
  startProgress?: number;
  onProgress?: (progress: number) => void;
}

interface MinimalFrameWindow {
  postMessage(message: string, targetOrigin: string): void;
}

interface MinimalIFrameElement {
  contentWindow?: MinimalFrameWindow | null;
}

interface MinimalMessageEvent {
  data: unknown;
  source?: unknown;
}

interface MinimalWindowLike {
  addEventListener?(type: string, listener: (e: MinimalMessageEvent) => void): void;
  removeEventListener?(type: string, listener: (e: MinimalMessageEvent) => void): void;
}

/**
 * Web 预览端体素视图：
 * - 通过 Vite 本地 `?url` 资源引用直接加载同一份 `android/app/src/main/assets/web3d/index.html`，不复制巨型文件
 * - 仅在 WebGL/加载失败或超时时自动降级到 2.5D 等距 SVG
 * - 支持 startProgress / onProgress（0=西口，1=东口），禁止 focusPoi 重置位置，仅西→东单向漫游
 */
export function VoxelView({
  spotId,
  onClose,
  onSelectSpot,
  startProgress,
  onProgress,
}: VoxelViewProps) {
  const iframeRef = useRef<MinimalIFrameElement | null>(null);
  const initialProgressRef = useRef<number>(clampVoxelProgress(startProgress));
  const initialSrcRef = useRef<string>(
    buildVoxelSourceUri(voxelHtmlAssetUrl, initialProgressRef.current),
  );
  const currentProgressRef = useRef<number>(initialProgressRef.current);
  const hasInitializedProgressRef = useRef<boolean>(false);

  const [currentSpotId, setCurrentSpotId] = useState<string>(
    isVerifiedDisplayPoiId(spotId) ? spotId : 'H01-P001',
  );
  const [fallbackProgress, setFallbackProgress] = useState<number>(
    initialProgressRef.current,
  );
  const [useFallback, setUseFallback] = useState<boolean>(false);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [ready, setReady] = useState<boolean>(false);

  const sendCommand = useCallback((payload: VoxelHostCommand) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify(payload),
        '*',
      );
    } catch {
      // ignore closed frame
    }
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

  useEffect(() => {
    if (isVerifiedDisplayPoiId(spotId)) {
      setCurrentSpotId(spotId);
    }
  }, [spotId]);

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

  const syncInitialProgress = useCallback(() => {
    if (hasInitializedProgressRef.current) {
      return;
    }
    hasInitializedProgressRef.current = true;
    const p = currentProgressRef.current;
    sendCommand({ type: 'setProgress', progress: p, resetMin: true });
    onProgress?.(p);
  }, [sendCommand, onProgress]);

  useEffect(() => {
    const win = globalThis as unknown as MinimalWindowLike;
    if (!win.addEventListener || !win.removeEventListener) {
      return;
    }
    const onMessage = (event: MinimalMessageEvent) => {
      const frameWin = iframeRef.current?.contentWindow;
      if (frameWin && event.source && event.source !== frameWin) {
        return;
      }
      const msg = parseVoxelBridgeMessage(event.data);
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
    };
    win.addEventListener('message', onMessage);
    return () => {
      win.removeEventListener?.('message', onMessage);
    };
  }, [onSelectSpot, reportProgressMonotonic, syncInitialProgress]);

  useEffect(() => {
    if (useFallback || ready) {
      return;
    }
    const timer = setTimeout(() => {
      setUseFallback(true);
      setFallbackReason('离线 3D 沙盘加载超时，已自动切换 2.5D');
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [useFallback, ready]);

  const handleIframeLoad = useCallback(() => {
    setReady(true);
    syncInitialProgress();
  }, [syncInitialProgress]);

  const handleIframeError = useCallback(() => {
    setUseFallback(true);
    setFallbackReason('体素 HTML 资源加载失败，已切换 2.5D 视图');
  }, []);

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

        <Text style={styles.badgeText}>{VOXEL_DISCLAIMER}</Text>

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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="切换 3D 与 2.5D 视图"
            onPress={() => {
              setUseFallback(prev => {
                const next = !prev;
                if (!next) {
                  hasInitializedProgressRef.current = false;
                  setReady(false);
                  initialSrcRef.current = buildVoxelSourceUri(
                    voxelHtmlAssetUrl,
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
        </View>
      </View>

      <View style={styles.stage}>
        {useFallback ? (
          <VoxelFallback2D
            spotId={currentSpotId}
            progress={fallbackProgress}
            reason={fallbackReason}
            onSelectSpot={handleFallbackSelect}
          />
        ) : (
          React.createElement('iframe', {
            ref: (el: MinimalIFrameElement | null) => {
              iframeRef.current = el;
            },
            title: '史家胡同离线体素漫游',
            src: initialSrcRef.current,
            sandbox: 'allow-scripts',
            onLoad: handleIframeLoad,
            onError: handleIframeError,
            style: {
              width: '100%',
              height: '100%',
              border: 'none',
              display: 'block',
              backgroundColor: '#F4ECDC',
            },
          })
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
});
