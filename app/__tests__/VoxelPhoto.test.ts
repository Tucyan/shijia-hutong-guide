const voxelPhoto = require('../src/native/voxelPhoto.js') as {
  VERIFIED_MODEL_POI_MAP: Readonly<Record<string, string>>;
  VERIFIED_POI_TO_INSTANCE: Readonly<Record<string, string>>;
  PHOTO_CONFIG: {
    nearbyRadiusM: number;
    maxCaptureDistanceM: number;
    minCoverageRatio: number;
    minCenterHits: number;
    minVisibleShare: number;
    maxDataUrlChars: number;
    maxBridgeMessageChars: number;
    gridCols: number;
    gridRows: number;
  };
  isVerifiedModelPoiId(poiId: unknown): boolean;
  resolveInstancePoiId(instanceName: unknown): string | null;
  detectNearbyPoi(
    playerPos: { x: number; y?: number; z: number } | null,
    frontages: Record<string, number[]> | null,
    prevPoiId?: string | null,
  ): { poiId: string | null; instanceId: string | null; distance: number | null };
  buildSampleGrid(): Array<{ nx: number; ny: number; inCenter: boolean }>;
  evaluatePhotoFrame(
    samples: Array<{
      inCenter: boolean;
      nearestInstanceName: string | null;
      nearestDistance: number;
      targetHits?: Array<{ instanceName: string; distance: number }>;
    }>,
    meta: {
      mode?: string;
      cameraPos?: { x: number; y?: number; z: number };
      cameraForward?: { x: number; y?: number; z: number };
      frontages?: Record<string, number[]> | null;
    },
  ): {
    poiId: string | null;
    instanceId: string | null;
    reason?: string;
    stats: {
      totalRays: number;
      bestCoverage: number;
      bestCenterHits: number;
      bestVisibleShare: number;
      bestDistance: number | null;
    };
  };
  validatePhotoDataUrl(
    dataUrl: unknown,
    maxChars?: number,
  ): { ok: boolean; mime?: string; approxBytes?: number; reason?: string };
  isValidBridgeMessageSize(raw: unknown, maxChars?: number): boolean;
  isAllowedBridgeSource(originOrUrl: unknown, allowList?: string[]): boolean;
  captureCanvasDataUrl(
    sourceCanvas: { width: number; height: number; toDataURL(type: string, q: number): string } | null,
    doc?: { createElement(tag: string): unknown } | null,
    overrides?: Record<string, unknown>,
  ): { ok: boolean; dataUrl?: string; width?: number; height?: number; mime?: string; reason?: string };
  evaluateScenePhoto(opts: Record<string, unknown>): {
    ok: boolean;
    dataUrl: string;
    poiId: string | null;
    instanceId: string | null;
    reason?: string;
  };
};

// 真实场景 frontages 坐标（源自 app/android/app/src/main/assets/web3d/index.html）
const REAL_FRONTAGES: Record<string, number[]> = {
  'yard-59': [76.14, 0, -8.234],
  'yard-55': [121.28, 0, -9.5405],
  'yard-53': [150.03, 0, -10.3727],
  'yard-51': [171.49, 0, -10.9938],
  'yard-50': [156, 0, 1.6145],
  'yard-47': [214, 0, -11.7235],
  'yard-45': [251, 0, -12.1359],
  'yard-41': [285, 0, -12.5149],
  'yard-42': [302.03, 0, -0.5447],
  'yard-32': [354, 0, -0.4049],
  'yard-24': [407.03, 0, 2.1074],
  'yard-22': [421.99, 0, 2.6767],
  'yard-20': [456.76, 0, 2.7267],
  'yard-11': [548, 0, -11.5918],
  'yard-8': [626, 0, -1.2744],
};

const VALID_JPEG_URL = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA==';

function makeGridSamples(
  builder: (pt: { nx: number; ny: number; inCenter: boolean }, idx: number) => {
    nearestInstanceName: string | null;
    nearestDistance: number;
    targetHits?: Array<{ instanceName: string; distance: number }>;
  },
) {
  return voxelPhoto.buildSampleGrid().map((pt, idx) => ({
    inCenter: pt.inCenter,
    ...builder(pt, idx),
  }));
}

describe('voxelPhoto 10 点真实模型白名单', () => {
  test('严格包含 47/45/11，严格排除 50/41/42/32/8', () => {
    const ids = Object.values(voxelPhoto.VERIFIED_MODEL_POI_MAP).sort();
    expect(ids).toEqual([
      'H01-P001',
      'H01-P002',
      'H01-P003',
      'H01-P004',
      'H01-P006',
      'H01-P007',
      'H01-P011',
      'H01-P012',
      'H01-P013',
      'H01-P014',
      'H01-P016',
      'H01-P017',
      'H01-P018',
    ]);
    expect(voxelPhoto.isVerifiedModelPoiId('H01-P006')).toBe(true);
    expect(voxelPhoto.isVerifiedModelPoiId('H01-P007')).toBe(true);
    expect(voxelPhoto.isVerifiedModelPoiId('H01-P014')).toBe(true);
    expect(voxelPhoto.resolveInstancePoiId('yard-42')).toBeNull();
    expect(voxelPhoto.resolveInstancePoiId('yard-50')).toBeNull();
    expect(voxelPhoto.resolveInstancePoiId('yard-41')).toBeNull();
    expect(voxelPhoto.resolveInstancePoiId('yard-32')).toBeNull();
    expect(voxelPhoto.resolveInstancePoiId('yard-8')).toBeNull();
    expect(voxelPhoto.isVerifiedModelPoiId('H01-P009')).toBe(false);
    expect(voxelPhoto.isVerifiedModelPoiId('H01-P008')).toBe(false);
  });
});

describe('detectNearbyPoi 基于真实位置与白名单', () => {
  test('正例：靠近 59/47/45/24/22/11 返回对应白名单 ID', () => {
    expect(voxelPhoto.detectNearbyPoi({ x: 76, z: -2 }, REAL_FRONTAGES).poiId).toBe('H01-P001');
    expect(voxelPhoto.detectNearbyPoi({ x: 214, z: -5.5 }, REAL_FRONTAGES).poiId).toBe('H01-P006');
    expect(voxelPhoto.detectNearbyPoi({ x: 251, z: -6 }, REAL_FRONTAGES).poiId).toBe('H01-P007');
    expect(voxelPhoto.detectNearbyPoi({ x: 407, z: -4 }, REAL_FRONTAGES).poiId).toBe('H01-P011');
    expect(voxelPhoto.detectNearbyPoi({ x: 422, z: -3.5 }, REAL_FRONTAGES).poiId).toBe('H01-P012');
    expect(voxelPhoto.detectNearbyPoi({ x: 548, z: -5.5 }, REAL_FRONTAGES).poiId).toBe('H01-P014');
  });

  test('反例：西口、东段空白、42号/8号/41号门口均返回 null', () => {
    expect(voxelPhoto.detectNearbyPoi({ x: 0, z: 0 }, REAL_FRONTAGES).poiId).toBeNull();
    expect(voxelPhoto.detectNearbyPoi({ x: 302, z: -6.5 }, REAL_FRONTAGES).poiId).toBeNull(); // 42号
    expect(voxelPhoto.detectNearbyPoi({ x: 285, z: -6.5 }, REAL_FRONTAGES).poiId).toBeNull(); // 41号
    expect(voxelPhoto.detectNearbyPoi({ x: 626, z: -7.2 }, REAL_FRONTAGES).poiId).toBeNull(); // 8号
    expect(voxelPhoto.detectNearbyPoi({ x: 730, z: -7.2 }, REAL_FRONTAGES).poiId).toBeNull();
    expect(voxelPhoto.detectNearbyPoi({ x: Number.NaN, z: 0 }, REAL_FRONTAGES).poiId).toBeNull();
  });

  test('滞回防抖：24号与22号交界避免抖动', () => {
    const mid = { x: 414.8, z: -3.8 }; // 距 22 号略近 ~0.6m
    const resKeep24 = voxelPhoto.detectNearbyPoi(mid, REAL_FRONTAGES, 'H01-P011');
    expect(resKeep24.poiId).toBe('H01-P011');
    // 明显走到 22 号门口后正常切换
    const at22 = voxelPhoto.detectNearbyPoi({ x: 420, z: -3.8 }, REAL_FRONTAGES, 'H01-P011');
    expect(at22.poiId).toBe('H01-P012');
  });
});

describe('evaluatePhotoFrame 多点射线命中（含遮挡、距离、朝向、边缘）', () => {
  test('正例：清晰近景正对 24号/47号/45号/11号 通过打卡判定', () => {
    const samples24 = makeGridSamples(pt =>
      Math.abs(pt.nx) <= 0.6 && Math.abs(pt.ny) <= 0.6
        ? { nearestInstanceName: 'yard-24', nearestDistance: 8.5 }
        : { nearestInstanceName: null, nearestDistance: Infinity },
    );
    const res24 = voxelPhoto.evaluatePhotoFrame(samples24, {
      mode: 'walk',
      cameraPos: { x: 407, y: 1.68, z: -5 },
      cameraForward: { x: 0, y: 0, z: 1 },
      frontages: REAL_FRONTAGES,
    });
    expect(res24.poiId).toBe('H01-P011');
    expect(res24.instanceId).toBe('yard-24');
    expect(res24.reason).toBeUndefined();
    expect(res24.stats.bestCoverage).toBeGreaterThanOrEqual(voxelPhoto.PHOTO_CONFIG.minCoverageRatio);
    expect(res24.stats.bestCenterHits).toBeGreaterThanOrEqual(voxelPhoto.PHOTO_CONFIG.minCenterHits);

    for (const [inst, id] of [
      ['yard-47', 'H01-P006'],
      ['yard-45', 'H01-P007'],
      ['yard-11', 'H01-P014'],
    ] as const) {
      const samples = makeGridSamples(pt =>
        pt.inCenter || Math.abs(pt.nx) <= 0.55
          ? { nearestInstanceName: inst, nearestDistance: 10 }
          : { nearestInstanceName: 'ground-0/0', nearestDistance: 6 },
      );
      const r = voxelPhoto.evaluatePhotoFrame(samples, { mode: 'walk', frontages: REAL_FRONTAGES });
      expect(r.poiId).toBe(id);
    }
  });

  test('反例：拍到未核验 42 号不可打卡，返回 no_target', () => {
    const samples = makeGridSamples(() => ({
      nearestInstanceName: 'yard-42',
      nearestDistance: 7.5,
    }));
    const res = voxelPhoto.evaluatePhotoFrame(samples, {
      mode: 'walk',
      cameraPos: { x: 302, y: 1.68, z: -6.5 },
      cameraForward: { x: 0, y: 0, z: 1 },
      frontages: REAL_FRONTAGES,
    });
    expect(res.poiId).toBeNull();
    expect(res.reason).toBe('no_target');
  });

  test('反例：背对 24 号不可打卡，返回 facing_away', () => {
    const samples = makeGridSamples(() => ({
      nearestInstanceName: 'ground-11/-1',
      nearestDistance: 12,
    }));
    const res = voxelPhoto.evaluatePhotoFrame(samples, {
      mode: 'walk',
      cameraPos: { x: 407, y: 1.68, z: -4 },
      cameraForward: { x: 0, y: 0, z: -1 }, // 背对北/南侧 24 号 (z=+2.1)
      frontages: REAL_FRONTAGES,
    });
    expect(res.poiId).toBeNull();
    expect(res.reason).toBe('facing_away');
  });

  test('反例：远距（45m > 30m）不可打卡，返回 too_far', () => {
    const samples = makeGridSamples(() => ({
      nearestInstanceName: 'yard-24',
      nearestDistance: 45,
    }));
    const res = voxelPhoto.evaluatePhotoFrame(samples, {
      mode: 'walk',
      cameraPos: { x: 365, y: 1.68, z: -4 },
      cameraForward: { x: 1, y: 0, z: 0 },
      frontages: REAL_FRONTAGES,
    });
    expect(res.poiId).toBeNull();
    expect(res.reason).toBe('too_far');
  });

  test('反例：被树/墙遮挡（完全挡住或可见占比过低）不可打卡，返回 occluded', () => {
    // 场景 A：完全被 porch-tree 遮挡
    const fullyBlocked = makeGridSamples(pt => ({
      nearestInstanceName: 'porch-tree',
      nearestDistance: 4,
      targetHits: pt.inCenter ? [{ instanceName: 'yard-24', distance: 9 }] : [],
    }));
    const resBlocked = voxelPhoto.evaluatePhotoFrame(fullyBlocked, {
      mode: 'walk',
      cameraPos: { x: 407, y: 1.68, z: -4 },
      cameraForward: { x: 0, y: 0, z: 1 },
      frontages: REAL_FRONTAGES,
    });
    expect(resBlocked.poiId).toBeNull();
    expect(resBlocked.reason).toBe('occluded');

    // 场景 B：大部分被墙遮挡，仅缝隙露出一小块（visibleShare < 0.35）
    const mostlyBlocked = makeGridSamples((_pt, idx) =>
      idx < 5
        ? { nearestInstanceName: 'yard-24', nearestDistance: 9 }
        : idx < 45
          ? {
              nearestInstanceName: 'near-22/-1',
              nearestDistance: 4.5,
              targetHits: [{ instanceName: 'yard-24', distance: 9 }],
            }
          : { nearestInstanceName: null, nearestDistance: Infinity },
    );
    const resMostly = voxelPhoto.evaluatePhotoFrame(mostlyBlocked, {
      mode: 'walk',
      frontages: REAL_FRONTAGES,
    });
    expect(resMostly.poiId).toBeNull();
    expect(resMostly.reason).toBe('occluded');
  });

  test('反例：仅擦边（极边缘命中或占比不足）不可打卡，返回 edge_only', () => {
    // 只在最右侧边缘命中（inCenter 全 false）
    const edgeHits = makeGridSamples(pt =>
      pt.nx > 0.6
        ? { nearestInstanceName: 'yard-24', nearestDistance: 8 }
        : { nearestInstanceName: null, nearestDistance: Infinity },
    );
    const resEdge = voxelPhoto.evaluatePhotoFrame(edgeHits, {
      mode: 'walk',
      frontages: REAL_FRONTAGES,
    });
    expect(resEdge.poiId).toBeNull();
    expect(resEdge.reason).toBe('edge_only');

    // 中心有 2 点但总占比 < 18%（例如 63 点里仅 5 点）
    let count = 0;
    const tiny = makeGridSamples(pt => {
      if (pt.inCenter && count < 5) {
        count += 1;
        return { nearestInstanceName: 'yard-24', nearestDistance: 12 };
      }
      return { nearestInstanceName: null, nearestDistance: Infinity };
    });
    const resTiny = voxelPhoto.evaluatePhotoFrame(tiny, {
      mode: 'walk',
      frontages: REAL_FRONTAGES,
    });
    expect(resTiny.poiId).toBeNull();
    expect(resTiny.reason).toBe('edge_only');
  });

  test('反例：全景俯视或 2.5D 降级模式不可打卡', () => {
    const samples = makeGridSamples(() => ({
      nearestInstanceName: 'yard-24',
      nearestDistance: 10,
    }));
    expect(voxelPhoto.evaluatePhotoFrame(samples, { mode: 'all' }).reason).toBe('overview-mode');
    expect(voxelPhoto.evaluatePhotoFrame(samples, { mode: 'map' }).reason).toBe('webgl-unavailable');
  });

  test('多建筑同框时选择占比更高且更近的目标', () => {
    const both = makeGridSamples(pt =>
      pt.nx <= 0.25 && Math.abs(pt.ny) <= 0.6
        ? { nearestInstanceName: 'yard-24', nearestDistance: 8 }
        : pt.nx > 0.25 && pt.ny > -0.2 && pt.ny < 0.4
          ? { nearestInstanceName: 'yard-22', nearestDistance: 16 }
          : { nearestInstanceName: null, nearestDistance: Infinity },
    );
    const res = voxelPhoto.evaluatePhotoFrame(both, { mode: 'walk', frontages: REAL_FRONTAGES });
    expect(res.poiId).toBe('H01-P011');
  });
});

describe('同帧渲染抓帧与桥接安全校验', () => {
  test('evaluateScenePhoto 严格按 updateMatrixWorld -> render -> toDataURL -> raycast 顺序同帧执行', () => {
    const events: string[] = [];
    const camera = {
      position: { x: 407, y: 1.68, z: -4 },
      updateMatrixWorld: (force: boolean) => events.push(`updateMatrix:${force}`),
      getWorldDirection: () => ({ x: 0, y: 0, z: 1 }),
    };
    const renderer = {
      render: () => events.push('render'),
    };
    const canvas = {
      width: 1280,
      height: 720,
      toDataURL: () => {
        events.push('toDataURL');
        return VALID_JPEG_URL;
      },
    };
    const scene = {
      children: [{ isMesh: true, visible: true, name: 'yard-24' }],
    };
    const raycaster = {
      setFromCamera: () => {
        if (!events.includes('raycast')) events.push('raycast');
      },
      intersectObjects: () => [{ object: { name: 'yard-24' }, distance: 8.2 }],
    };
    const doc = {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({
          fillStyle: '',
          fillRect: () => {},
          drawImage: () => events.push('drawImage'),
        }),
        toDataURL: () => {
          events.push('toDataURL');
          return VALID_JPEG_URL;
        },
      }),
    };

    const res = voxelPhoto.evaluateScenePhoto({
      mode: 'walk',
      camera,
      scene,
      renderer,
      canvas,
      raycaster,
      Vector3: function () {
        return { x: 0, y: 0, z: 1 };
      },
      document: doc,
      frontages: REAL_FRONTAGES,
    });

    expect(res.ok).toBe(true);
    expect(res.poiId).toBe('H01-P011');
    expect(res.dataUrl).toBe(VALID_JPEG_URL);
    expect(events).toEqual([
      'updateMatrix:true',
      'render',
      'drawImage',
      'toDataURL',
      'raycast',
    ]);
  });

  test('captureCanvasDataUrl 自动缩放并拦截超大载荷', () => {
    const bigCanvas = {
      width: 2400,
      height: 1200,
      toDataURL: () => VALID_JPEG_URL,
    };
    let capturedW = 0;
    let capturedH = 0;
    const doc = {
      createElement: () => ({
        set width(w: number) {
          capturedW = w;
        },
        get width() {
          return capturedW;
        },
        set height(h: number) {
          capturedH = h;
        },
        get height() {
          return capturedH;
        },
        getContext: () => ({
          fillStyle: '',
          fillRect: () => {},
          drawImage: () => {},
        }),
        toDataURL: () => VALID_JPEG_URL,
      }),
    };

    const okRes = voxelPhoto.captureCanvasDataUrl(bigCanvas, doc);
    expect(okRes.ok).toBe(true);
    expect(okRes.width).toBe(960);
    expect(okRes.height).toBe(480);

    // 即使降级后仍超过上限 -> 拒绝
    const hugeRes = voxelPhoto.captureCanvasDataUrl(
      bigCanvas,
      {
        createElement: () => ({
          width: 0,
          height: 0,
          getContext: () => ({ fillStyle: '', fillRect: () => {}, drawImage: () => {} }),
          toDataURL: () => 'data:image/jpeg;base64,' + 'A'.repeat(200),
        }),
      },
      { maxDataUrlChars: 100 },
    );
    expect(hugeRes.ok).toBe(false);
    expect(hugeRes.reason).toBe('payload-too-large');
  });

  test('validatePhotoDataUrl / 大小与来源安全检查', () => {
    expect(voxelPhoto.validatePhotoDataUrl(VALID_JPEG_URL).ok).toBe(true);
    expect(voxelPhoto.validatePhotoDataUrl('data:image/svg+xml;base64,PHN2Zz4=').ok).toBe(false);
    expect(voxelPhoto.validatePhotoDataUrl('https://evil.example/a.jpg').ok).toBe(false);
    expect(voxelPhoto.validatePhotoDataUrl('').ok).toBe(false);
    expect(voxelPhoto.validatePhotoDataUrl(VALID_JPEG_URL, 20).reason).toBe('payload-too-large');

    expect(voxelPhoto.isValidBridgeMessageSize('{"type":"ready"}')).toBe(true);
    expect(voxelPhoto.isValidBridgeMessageSize('')).toBe(false);
    expect(voxelPhoto.isValidBridgeMessageSize('x'.repeat(50), 10)).toBe(false);

    expect(voxelPhoto.isAllowedBridgeSource('file:///android_asset/web3d/index.html#embedded=1')).toBe(true);
    expect(voxelPhoto.isAllowedBridgeSource('https://attacker.example/page.html')).toBe(false);
    expect(voxelPhoto.isAllowedBridgeSource('javascript:alert(1)')).toBe(false);
  });
});
