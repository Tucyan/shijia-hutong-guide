/**
 * 史家胡同体素 3D 虚拟拍照核心与附近建筑检测（纯 JS，零依赖）
 * - 严格限定 10 处已核验且具备真实体素模型的白名单点位（含 47/45/11，不含 42）
 * - 附近检测仅基于真实角色世界坐标，不做全街吸附或伪造映射
 * - 拍照打卡采用同帧相机快照 + 多点射线命中（含遮挡、距离、中心区域及最低占比）
 * - 无目标时仍保存真实无 HUD 的 WebGL 成片，仅返回 poiId: null 及具体原因
 * - 桥接数据大小与来源校验防止过大载荷或非法来源注入
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ShijiaVoxelPhoto = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  /**
   * 13 个已核验且在 assets/web3d/index.html 中具备独立 InstancedMesh 模型的点位映射
   * 严格排除 H01-P005(50号)、H01-P008(41号)、H01-P009(42号)、H01-P010(32号)、H01-P015(8号)
   */
  var VERIFIED_MODEL_POI_MAP = Object.freeze({
    'yard-59': 'H01-P001',
    'yard-55': 'H01-P002',
    'yard-53': 'H01-P003',
    'yard-51': 'H01-P004',
    'yard-47': 'H01-P006',
    'yard-45': 'H01-P007',
    'yard-24': 'H01-P011',
    'north-mural': 'H01-P016',
    'yard-22': 'H01-P012',
    'yard-20': 'H01-P013',
    'lane27-north': 'H01-P017',
    'yard-11': 'H01-P014',
    'dongdan-north': 'H01-P018',
  });

  var VERIFIED_POI_TO_INSTANCE = Object.freeze({
    'H01-P001': 'yard-59',
    'H01-P002': 'yard-55',
    'H01-P003': 'yard-53',
    'H01-P004': 'yard-51',
    'H01-P006': 'yard-47',
    'H01-P007': 'yard-45',
    'H01-P011': 'yard-24',
    'H01-P016': 'north-mural',
    'H01-P012': 'yard-22',
    'H01-P013': 'yard-20',
    'H01-P017': 'lane27-north',
    'H01-P014': 'yard-11',
    'H01-P018': 'dongdan-north',
  });

  var PHOTO_CONFIG = Object.freeze({
    nearbyRadiusM: 14,
    nearbyHysteresisM: 0.8,
    maxCaptureDistanceM: 30,
    minCoverageRatio: 0.18,
    minCenterHits: 2,
    minVisibleShare: 0.35,
    facingAwayDotThreshold: 0.15,
    gridCols: 9,
    gridRows: 7,
    ndcMarginX: 0.82,
    ndcMarginY: 0.82,
    centerLimit: 0.45,
    maxImageEdgePx: 960,
    fallbackImageEdgePx: 720,
    jpegQuality: 0.82,
    fallbackJpegQuality: 0.68,
    maxDataUrlChars: 1500000,
    maxBridgeMessageChars: 1600000,
    maxCommandChars: 16384,
  });

  var DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/;

  function hasOwn(obj, key) {
    return Boolean(obj) && Object.prototype.hasOwnProperty.call(obj, key);
  }

  function isFiniteNum(v) {
    return typeof v === 'number' && Number.isFinite(v);
  }

  function isVerifiedModelPoiId(poiId) {
    return typeof poiId === 'string' && hasOwn(VERIFIED_POI_TO_INSTANCE, poiId);
  }

  function resolveInstancePoiId(instanceName) {
    if (typeof instanceName !== 'string') {
      return null;
    }
    return hasOwn(VERIFIED_MODEL_POI_MAP, instanceName)
      ? VERIFIED_MODEL_POI_MAP[instanceName]
      : null;
  }

  function mergeConfig(overrides) {
    if (!overrides || typeof overrides !== 'object') {
      return PHOTO_CONFIG;
    }
    return Object.assign({}, PHOTO_CONFIG, overrides);
  }

  /**
   * 基于真实角色位置（x, z）检测附近白名单且有对应模型的建筑。
   * - 仅使用水平距离 hypot(dx, dz) <= nearbyRadiusM
   * - 对上一帧已激活点位提供微小滞回（nearbyHysteresisM），避免相邻点（24号/22号）边界闪烁
   */
  function detectNearbyPoi(playerPos, frontages, prevPoiId, overrides) {
    if (!playerPos || !isFiniteNum(playerPos.x) || !isFiniteNum(playerPos.z) || !frontages) {
      return { poiId: null, instanceId: null, distance: null };
    }
    var cfg = mergeConfig(overrides);
    var enterR = cfg.nearbyRadiusM;
    var exitR = cfg.nearbyRadiusM + cfg.nearbyHysteresisM;

    var best = null;
    var prevCandidate = null;
    var instanceIds = Object.keys(VERIFIED_MODEL_POI_MAP);
    for (var i = 0; i < instanceIds.length; i += 1) {
      var instId = instanceIds[i];
      var poiId = VERIFIED_MODEL_POI_MAP[instId];
      var anchor = frontages[instId];
      if (!anchor || !isFiniteNum(anchor[0]) || !isFiniteNum(anchor[2])) {
        continue;
      }
      var dist = Math.hypot(playerPos.x - anchor[0], playerPos.z - anchor[2]);
      if (poiId === prevPoiId && dist <= exitR) {
        prevCandidate = { poiId: poiId, instanceId: instId, distance: dist };
      }
      if (dist <= enterR) {
        if (!best || dist < best.distance) {
          best = { poiId: poiId, instanceId: instId, distance: dist };
        }
      }
    }

    if (prevCandidate && (!best || best.poiId === prevCandidate.poiId)) {
      return prevCandidate;
    }
    if (prevCandidate && best && prevCandidate.distance - best.distance <= cfg.nearbyHysteresisM) {
      return prevCandidate;
    }
    return best || { poiId: null, instanceId: null, distance: null };
  }

  /**
   * 构造均匀分布在成像区域内（避开极边缘边框）的多点射线网格
   */
  function buildSampleGrid(overrides) {
    var cfg = mergeConfig(overrides);
    var cols = Math.max(3, Math.floor(cfg.gridCols));
    var rows = Math.max(3, Math.floor(cfg.gridRows));
    var mx = cfg.ndcMarginX;
    var my = cfg.ndcMarginY;
    var centerLim = cfg.centerLimit;
    var grid = [];

    for (var r = 0; r < rows; r += 1) {
      var ny = rows === 1 ? 0 : my - (2 * my * r) / (rows - 1);
      for (var c = 0; c < cols; c += 1) {
        var nx = cols === 1 ? 0 : -mx + (2 * mx * c) / (cols - 1);
        grid.push({
          nx: nx,
          ny: ny,
          inCenter: Math.abs(nx) <= centerLim && Math.abs(ny) <= centerLim,
        });
      }
    }
    return grid;
  }

  function dot3(ax, ay, az, bx, by, bz) {
    return ax * bx + ay * by + az * bz;
  }

  function hasNearbyFrontageInFront(cameraPos, cameraForward, frontages, maxDist, dotThreshold) {
    if (!cameraPos || !cameraForward || !frontages) {
      return { anyWithinRange: false, anyFacingAway: false, anyInFront: false };
    }
    var flen = Math.hypot(cameraForward.x, cameraForward.y || 0, cameraForward.z);
    if (!isFiniteNum(flen) || flen < 1e-6) {
      return { anyWithinRange: false, anyFacingAway: false, anyInFront: false };
    }
    var fx = cameraForward.x / flen;
    var fy = (cameraForward.y || 0) / flen;
    var fz = cameraForward.z / flen;

    var anyWithinRange = false;
    var anyFacingAway = false;
    var anyInFront = false;

    var instanceIds = Object.keys(VERIFIED_MODEL_POI_MAP);
    for (var i = 0; i < instanceIds.length; i += 1) {
      var instId = instanceIds[i];
      var anchor = frontages[instId];
      if (!anchor || !isFiniteNum(anchor[0]) || !isFiniteNum(anchor[2])) {
        continue;
      }
      var tx = anchor[0] - cameraPos.x;
      var ty = (isFiniteNum(anchor[1]) ? anchor[1] : 2) - (isFiniteNum(cameraPos.y) ? cameraPos.y : 1.68);
      var tz = anchor[2] - cameraPos.z;
      var d = Math.hypot(tx, ty, tz);
      if (d <= maxDist) {
        anyWithinRange = true;
        var cos = d < 1e-6 ? 1 : dot3(fx, fy, fz, tx / d, ty / d, tz / d);
        if (cos > dotThreshold) {
          anyInFront = true;
        } else {
          anyFacingAway = true;
        }
      }
    }
    return { anyWithinRange: anyWithinRange, anyFacingAway: anyFacingAway, anyInFront: anyInFront };
  }

  /**
   * 评估同帧多点射线采样结果，判定是否真正拍到某个已核验且有模型的目标建筑。
   * samples[i] = {
   *   inCenter: boolean,
   *   nearestInstanceName: string | null,
   *   nearestDistance: number,
   *   targetHits?: Array<{ instanceName: string, distance: number }> // 含被遮挡的更远命中
   * }
   */
  function evaluatePhotoFrame(samples, meta, overrides) {
    var cfg = mergeConfig(overrides);
    var mode = meta && meta.mode ? meta.mode : 'walk';
    if (mode === 'map') {
      return {
        poiId: null,
        instanceId: null,
        reason: 'webgl-unavailable',
        stats: { totalRays: 0, bestCoverage: 0, bestCenterHits: 0, bestVisibleShare: 0, bestDistance: null, candidates: [] },
      };
    }
    if (mode === 'all') {
      return {
        poiId: null,
        instanceId: null,
        reason: 'overview-mode',
        stats: { totalRays: 0, bestCoverage: 0, bestCenterHits: 0, bestVisibleShare: 0, bestDistance: null, candidates: [] },
      };
    }

    var totalRays = Array.isArray(samples) ? samples.length : 0;
    if (totalRays === 0) {
      return {
        poiId: null,
        instanceId: null,
        reason: 'no_target',
        stats: { totalRays: 0, bestCoverage: 0, bestCenterHits: 0, bestVisibleShare: 0, bestDistance: null, candidates: [] },
      };
    }

    var buckets = {};
    function ensureBucket(poiId, instId) {
      if (!buckets[poiId]) {
        buckets[poiId] = {
          poiId: poiId,
          instanceId: instId,
          visibleCount: 0,
          inRangeCount: 0,
          centerHitCount: 0,
          centerInRangeCount: 0,
          occludedCount: 0,
          occludedInRangeCount: 0,
          minVisibleDistance: Infinity,
          minAnyDistance: Infinity,
        };
      }
      return buckets[poiId];
    }

    for (var i = 0; i < totalRays; i += 1) {
      var s = samples[i];
      if (!s) continue;

      var nearestName = s.nearestInstanceName;
      var nearestDist = isFiniteNum(s.nearestDistance) ? s.nearestDistance : Infinity;
      var nearestPoi = resolveInstancePoiId(nearestName);

      if (nearestPoi) {
        var b = ensureBucket(nearestPoi, nearestName);
        b.visibleCount += 1;
        if (nearestDist < b.minVisibleDistance) {
          b.minVisibleDistance = nearestDist;
        }
        if (nearestDist < b.minAnyDistance) {
          b.minAnyDistance = nearestDist;
        }
        if (s.inCenter) {
          b.centerHitCount += 1;
        }
        if (nearestDist <= cfg.maxCaptureDistanceM) {
          b.inRangeCount += 1;
          if (s.inCenter) {
            b.centerInRangeCount += 1;
          }
        }
      }

      if (Array.isArray(s.targetHits)) {
        var seenOccluded = {};
        for (var j = 0; j < s.targetHits.length; j += 1) {
          var th = s.targetHits[j];
          if (!th) continue;
          var tPoi = resolveInstancePoiId(th.instanceName);
          if (!tPoi || tPoi === nearestPoi) continue;
          if (seenOccluded[tPoi]) continue;
          var tDist = isFiniteNum(th.distance) ? th.distance : Infinity;
          // 仅统计明显位于最近命中的遮挡物之后的目标命中
          if (tDist > nearestDist + 0.05) {
            seenOccluded[tPoi] = true;
            var ob = ensureBucket(tPoi, th.instanceName);
            ob.occludedCount += 1;
            if (tDist < ob.minAnyDistance) {
              ob.minAnyDistance = tDist;
            }
            if (tDist <= cfg.maxCaptureDistanceM) {
              ob.occludedInRangeCount += 1;
            }
          }
        }
      }
    }

    var candidateList = [];
    var passing = [];
    var anyOccluded = false;
    var anyTooFar = false;
    var anyEdgeOnly = false;

    var poiIds = Object.keys(buckets);
    for (var k = 0; k < poiIds.length; k += 1) {
      var item = buckets[poiIds[k]];
      var totalSeen = item.visibleCount + item.occludedCount;
      var visibleShare = totalSeen > 0 ? item.visibleCount / totalSeen : 0;
      var coverageRatio = item.visibleCount / totalRays;
      var inRangeRatio = item.inRangeCount / totalRays;

      var entry = {
        poiId: item.poiId,
        instanceId: item.instanceId,
        visibleCount: item.visibleCount,
        inRangeCount: item.inRangeCount,
        centerHitCount: item.centerInRangeCount,
        occludedCount: item.occludedCount,
        coverageRatio: Number(coverageRatio.toFixed(4)),
        inRangeRatio: Number(inRangeRatio.toFixed(4)),
        visibleShare: Number(visibleShare.toFixed(4)),
        minDistance: Number.isFinite(item.minVisibleDistance)
          ? Number(item.minVisibleDistance.toFixed(2))
          : null,
        passed: false,
        failReason: null,
      };

      if (item.visibleCount === 0 && item.occludedInRangeCount > 0) {
        entry.failReason = 'occluded';
        anyOccluded = true;
      } else if (item.inRangeCount === 0 && item.visibleCount > 0) {
        entry.failReason = 'too_far';
        anyTooFar = true;
      } else if (
        item.occludedInRangeCount > 0 &&
        visibleShare < cfg.minVisibleShare
      ) {
        entry.failReason = 'occluded';
        anyOccluded = true;
      } else if (
        inRangeRatio < cfg.minCoverageRatio ||
        item.centerInRangeCount < cfg.minCenterHits
      ) {
        entry.failReason = 'edge_only';
        anyEdgeOnly = true;
      } else {
        entry.passed = true;
        var score =
          inRangeRatio * 100 +
          (item.centerInRangeCount / Math.max(1, totalRays)) * 40 +
          visibleShare * 20 -
          (entry.minDistance || 0) * 0.4;
        passing.push({ entry: entry, score: score });
      }
      candidateList.push(entry);
    }

    candidateList.sort(function (a, b) {
      return b.inRangeRatio - a.inRangeRatio || b.visibleShare - a.visibleShare;
    });

    if (passing.length > 0) {
      passing.sort(function (a, b) {
        return b.score - a.score;
      });
      var winner = passing[0].entry;
      return {
        poiId: winner.poiId,
        instanceId: winner.instanceId,
        stats: {
          totalRays: totalRays,
          bestCoverage: winner.inRangeRatio,
          bestCenterHits: winner.centerHitCount,
          bestVisibleShare: winner.visibleShare,
          bestDistance: winner.minDistance,
          candidates: candidateList,
        },
      };
    }

    var reason = 'no_target';
    if (anyOccluded) {
      reason = 'occluded';
    } else if (anyEdgeOnly) {
      reason = 'edge_only';
    } else if (anyTooFar) {
      reason = 'too_far';
    } else {
      var facingInfo = hasNearbyFrontageInFront(
        meta && meta.cameraPos,
        meta && meta.cameraForward,
        meta && meta.frontages,
        cfg.maxCaptureDistanceM,
        cfg.facingAwayDotThreshold
      );
      if (facingInfo.anyFacingAway && !facingInfo.anyInFront) {
        reason = 'facing_away';
      }
    }

    var top = candidateList[0] || null;
    return {
      poiId: null,
      instanceId: null,
      reason: reason,
      stats: {
        totalRays: totalRays,
        bestCoverage: top ? top.inRangeRatio : 0,
        bestCenterHits: top ? top.centerHitCount : 0,
        bestVisibleShare: top ? top.visibleShare : 0,
        bestDistance: top ? top.minDistance : null,
        candidates: candidateList,
      },
    };
  }

  function validatePhotoDataUrl(dataUrl, maxChars) {
    var limit = isFiniteNum(maxChars) ? maxChars : PHOTO_CONFIG.maxDataUrlChars;
    if (typeof dataUrl !== 'string' || !dataUrl) {
      return { ok: false, reason: 'empty-image' };
    }
    if (dataUrl.length > limit) {
      return { ok: false, reason: 'payload-too-large' };
    }
    var match = DATA_URL_RE.exec(dataUrl);
    if (!match) {
      return { ok: false, reason: 'invalid-image-format' };
    }
    var mime = 'image/' + (match[1] === 'jpg' ? 'jpeg' : match[1]);
    var b64 = match[2].replace(/\s+/g, '');
    if (b64.length === 0) {
      return { ok: false, reason: 'empty-image' };
    }
    var pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
    var approxBytes = Math.max(0, Math.floor((b64.length * 3) / 4) - pad);
    if (approxBytes <= 0) {
      return { ok: false, reason: 'empty-image' };
    }
    return { ok: true, mime: mime, approxBytes: approxBytes };
  }

  function isValidBridgeMessageSize(raw, maxChars) {
    var limit = isFiniteNum(maxChars) ? maxChars : PHOTO_CONFIG.maxBridgeMessageChars;
    if (typeof raw === 'string') {
      return raw.length > 0 && raw.length <= limit;
    }
    try {
      var serialized = JSON.stringify(raw);
      return Boolean(serialized) && serialized.length <= limit;
    } catch (_err) {
      return false;
    }
  }

  function isAllowedBridgeSource(originOrUrl, allowList) {
    if (typeof originOrUrl !== 'string' || !originOrUrl) {
      return false;
    }
    var allowed = Array.isArray(allowList) && allowList.length > 0
      ? allowList
      : ['file:///android_asset/', 'about:blank'];
    for (var i = 0; i < allowed.length; i += 1) {
      if (originOrUrl.indexOf(allowed[i]) === 0) {
        return true;
      }
    }
    return false;
  }

  /**
   * 同步将 WebGL 画布缩放并导出为 JPEG data URL（严格避开 HUD，受最大尺寸与字节数控制）
   * 必须在 renderer.render(scene, camera) 之后同一 JS 帧内调用
   */
  function captureCanvasDataUrl(sourceCanvas, doc, overrides) {
    var cfg = mergeConfig(overrides);
    if (!sourceCanvas || !sourceCanvas.width || !sourceCanvas.height) {
      return { ok: false, reason: 'canvas-unavailable' };
    }
    var sw = sourceCanvas.width;
    var sh = sourceCanvas.height;

    function encodeAttempt(maxEdge, quality) {
      var scale = Math.min(1, maxEdge / Math.max(sw, sh));
      var tw = Math.max(1, Math.round(sw * scale));
      var th = Math.max(1, Math.round(sh * scale));

      if (doc && typeof doc.createElement === 'function') {
        var off = doc.createElement('canvas');
        off.width = tw;
        off.height = th;
        var ctx = off.getContext && off.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#F4ECDC';
          ctx.fillRect(0, 0, tw, th);
          ctx.drawImage(sourceCanvas, 0, 0, tw, th);
          var url = off.toDataURL('image/jpeg', quality);
          return { dataUrl: url, width: tw, height: th, mime: 'image/jpeg' };
        }
      }
      var rawUrl = sourceCanvas.toDataURL('image/jpeg', quality);
      return { dataUrl: rawUrl, width: sw, height: sh, mime: 'image/jpeg' };
    }

    try {
      var first = encodeAttempt(cfg.maxImageEdgePx, cfg.jpegQuality);
      var v1 = validatePhotoDataUrl(first.dataUrl, cfg.maxDataUrlChars);
      if (v1.ok) {
        return {
          ok: true,
          dataUrl: first.dataUrl,
          width: first.width,
          height: first.height,
          mime: v1.mime,
          approxBytes: v1.approxBytes,
        };
      }
      if (v1.reason === 'payload-too-large') {
        var second = encodeAttempt(cfg.fallbackImageEdgePx, cfg.fallbackJpegQuality);
        var v2 = validatePhotoDataUrl(second.dataUrl, cfg.maxDataUrlChars);
        if (v2.ok) {
          return {
            ok: true,
            dataUrl: second.dataUrl,
            width: second.width,
            height: second.height,
            mime: v2.mime,
            approxBytes: v2.approxBytes,
          };
        }
        return { ok: false, reason: v2.reason || 'payload-too-large' };
      }
      return { ok: false, reason: v1.reason || 'encode-failed' };
    } catch (_err) {
      return { ok: false, reason: 'capture-failed' };
    }
  }

  /**
   * 完整的同帧渲染 + 抓帧 + 多点射线遮挡校验流程（供 Three.js 场景直接调用）
   */
  function evaluateScenePhoto(opts) {
    var cfg = mergeConfig(opts && opts.config);
    var mode = opts && opts.mode ? opts.mode : 'walk';
    if (mode === 'map' || !opts || !opts.renderer || !opts.scene || !opts.camera || !opts.canvas) {
      return {
        ok: false,
        dataUrl: '',
        poiId: null,
        instanceId: null,
        reason: 'webgl-unavailable',
      };
    }

    var camera = opts.camera;
    var scene = opts.scene;
    var renderer = opts.renderer;
    var canvas = opts.canvas;
    var raycaster = opts.raycaster;
    var Vector3Ctor = opts.Vector3;
    var doc = opts.document || (typeof document !== 'undefined' ? document : null);

    // 1. 同帧冻结相机矩阵并同步渲染无 HUD 的 WebGL 画面
    camera.updateMatrixWorld(true);
    renderer.render(scene, camera);

    // 2. 立即同步读取帧缓冲，防止 preserveDrawingBuffer=false 导致空白图
    var captured = captureCanvasDataUrl(canvas, doc, cfg);
    if (!captured.ok) {
      return {
        ok: false,
        dataUrl: '',
        poiId: null,
        instanceId: null,
        reason: captured.reason || 'capture-failed',
      };
    }

    // 3. 使用完全相同的相机矩阵进行多点射线采样（包含所有可见建筑/墙体/树木遮挡物）
    var forward = { x: 0, y: 0, z: -1 };
    if (typeof camera.getWorldDirection === 'function' && Vector3Ctor) {
      var dirVec = camera.getWorldDirection(new Vector3Ctor());
      forward = { x: dirVec.x, y: dirVec.y, z: dirVec.z };
    }
    var camPos = {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
    };

    var visibleMeshes = [];
    var children = scene.children || [];
    for (var m = 0; m < children.length; m += 1) {
      var obj = children[m];
      if (obj && obj.isMesh && obj.visible) {
        visibleMeshes.push(obj);
      }
    }

    var grid = buildSampleGrid(cfg);
    var samples = [];
    for (var g = 0; g < grid.length; g += 1) {
      var pt = grid[g];
      raycaster.setFromCamera({ x: pt.nx, y: pt.ny }, camera);
      var hits = raycaster.intersectObjects(visibleMeshes, false) || [];
      var nearest = hits.length > 0 ? hits[0] : null;
      var targetHits = [];
      for (var h = 0; h < hits.length; h += 1) {
        var hit = hits[h];
        var hitName = hit && hit.object ? hit.object.name : '';
        if (resolveInstancePoiId(hitName)) {
          targetHits.push({ instanceName: hitName, distance: hit.distance });
        }
      }
      samples.push({
        inCenter: pt.inCenter,
        nearestInstanceName: nearest && nearest.object ? nearest.object.name : null,
        nearestDistance: nearest ? nearest.distance : Infinity,
        targetHits: targetHits,
      });
    }

    var evalResult = evaluatePhotoFrame(
      samples,
      {
        mode: mode,
        cameraPos: camPos,
        cameraForward: forward,
        frontages: opts.frontages || null,
      },
      cfg
    );

    return {
      ok: true,
      dataUrl: captured.dataUrl,
      width: captured.width,
      height: captured.height,
      mime: captured.mime,
      approxBytes: captured.approxBytes,
      poiId: evalResult.poiId,
      instanceId: evalResult.instanceId,
      reason: evalResult.reason,
      stats: evalResult.stats,
    };
  }

  return {
    VERIFIED_MODEL_POI_MAP: VERIFIED_MODEL_POI_MAP,
    VERIFIED_POI_TO_INSTANCE: VERIFIED_POI_TO_INSTANCE,
    PHOTO_CONFIG: PHOTO_CONFIG,
    isVerifiedModelPoiId: isVerifiedModelPoiId,
    resolveInstancePoiId: resolveInstancePoiId,
    detectNearbyPoi: detectNearbyPoi,
    buildSampleGrid: buildSampleGrid,
    evaluatePhotoFrame: evaluatePhotoFrame,
    validatePhotoDataUrl: validatePhotoDataUrl,
    isValidBridgeMessageSize: isValidBridgeMessageSize,
    isAllowedBridgeSource: isAllowedBridgeSource,
    captureCanvasDataUrl: captureCanvasDataUrl,
    evaluateScenePhoto: evaluateScenePhoto,
  };
});
