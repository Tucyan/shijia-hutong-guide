# UI 组接线说明（`app/src/integration` · 历史交接快照）

> **时效与归档说明（2026-12-24）**：本文为 Day 2/3 十点自由漫游阶段接线交接快照（当时 `routes` 暂返回空数组、`10` 点口径、`hasOsmCoords` 区分等）。**现行代码**已演进为 **13 处对外展示 / 18 条候选**（`P001/002/003/004/006/007/011/016/012/013/017/014/018`）、概览提供 `R03` 六站推荐（[ADR-008](../../../docs/01-research/adr-008-overview-walk.md)）、西↔东自由前后移动（[ADR-009](../../../docs/01-research/adr-009-bidirectional-free-roam.md)），并已接入 `ShijiaOrientationModule`、`ShijiaAudioModule`（[ADR-010](../../../docs/01-research/adr-010-offline-ai-narration.md) 离线 AI 语音讲解，共 5 个 Kotlin 模块）与全屏视图。以下原文仅供接口演进追溯。

本轮已按最新需求完成数据层适配与 `App.tsx` 调整：**暂时取消所有推荐路线、主题线、选线与成就，统一改为东西双向沿街自由漫游**；保留 SQLite 8 表结构与历史记录兼容，对外不再注入任何旧路线；仅以调研表 `verified` 十点（`P001/002/003/004/006/007/011/012/013/014`，含 47/45/11 号，不含 42 号）作为唯一图鉴及交互集合，不伪造 `range_pending` 坐标。

## 1. 数据与接口兼容约定

- `app/src/data/hutongPreviewData.ts`
  - `HUTONG_SPOTS`：保留 15 条参照点位（未改写坐标）。
  - `DISPLAY_SPOTS` / `FREE_ROAM_SPOTS` / `FREE_ROAM_SPOT_IDS`：严格西→东顺序的 verified 全十点。
  - `getOrderedDisplaySpots(direction)`: 按 `'west_to_east' | 'east_to_west'` 返回全十点。
  - `HUTONG_ROUTES` / `INITIAL_STAMPED_IDS` / `SAMPLE_JOURNAL_ENTRIES`：标记 `@deprecated`，仅因未改动的 `RoamScreen.tsx` 直接读取 `HUTONG_ROUTES[1].stopIds` 而保留外形防崩溃；**`App.tsx` 与 `integration/` 不再对外注入它们**。
- `useAppData()`（`app/src/integration`）保留全部既有字段，并新增双向自由漫游接口：
  - `spots`：西→东 verified 十点，附带 `streetOrder`（1–10）与 `hasOsmCoords`（`P006/P007/P014` 为 `false` 且 `mapNode = undefined`）。
  - `routes`：**恒为空数组 `[]`**；`getSpotDetail(id).routes` 亦恒为 `[]`。
  - `roamMode`: `'free_street'`。
  - `roamDirection`: `'west_to_east' | 'east_to_west'`。
  - `freeRoamSpots`: 按当前 `roamDirection` 排列的全十点。
  - `roamState`: `{ mode, direction, orderedSpotIds, currentSpotId, currentIndex, canStepPrev, canStepNext }`。
  - `setRoamDirection(dir)` / `toggleRoamDirection()`：切换方向时保留当前 `currentSpotId`。
  - `selectRoamSpot(id)` / `stepRoamSpot('east' | 'west' | 'forward' | 'backward')`：仅允许 verified 十点，到东西口边界停住不回环。
  - `searchSpots(query, _routeId?, { direction? })`：保留可选 `routeId` 签名兼容，但**忽略旧路线过滤**。
  - `saveJournalEntry(entry)`：**新建手记强制写 `route_id = NULL`**（即使旧 UI 草稿带 `'R02'` 也不会注入）；**编辑已有历史手记时保留库内原 `route_id`**，并暴露只读计数 `legacyRouteHistoryCount`。

## 2. UI 组接手待改项

1. **`RoamScreen` / `FormalHomeScreen` / `AtlasScreen` / `HomeUtilityModals`**
   - 移除路线切换、主题线高亮、选线弹窗与路线成就章，改为消费 `freeRoamSpots` / `roamState` / `toggleRoamDirection` / `stepRoamSpot` 实现东西双向自由走。
   - `47号(P006)` / `45号(P007)` / `11号(P014)` 按 `hasOsmCoords === false` 以列表/门牌区间呈现，勿写入虚假坐标。
   - `SpotSearchModal` 改为调用 `searchSpots(query)`。
   - `JournalScreen` 新建草稿可将 `routeId` 设为 `null`（`app/src/integration` 已做防注入兜底）。

## 3. 持久化、Web 接入与原生签名核查结论

- **持久化 / 8 表兼容**：`DataRepository` 保持 8 张物理表与 `PRAGMA foreign_keys = ON`，非破坏 upsert；`WebFallbackDataStore` 解析同一份 `seed.sql`，用户状态落 `localStorage`。
- **原生签名一致性**：
  - `ShijiaMediaModule.kt` ↔ `app/src/native/media.ts` ↔ `mediaAdapter.ts`：`capturePhoto` / `pickFromAlbum` / `saveToSandbox` / `deleteFromSandbox` / `copyText` / `captureAndExportView` 签名全部匹配；`media.ts` 与 `media.web.ts` 均已导出 `pickPhoto`。
  - `ShijiaVoxelWebViewManager.kt` ↔ `VoxelView.tsx`：视图名 `ShijiaVoxelWebView`、`sourceUri`、`onWebMessage` / `onLoadReady` / `onLoadError` 与 `postMessage` / `reload` 命令全部匹配。
  - `ShijiaSqliteModule.kt` ↔ `app/src/native/sqlite.ts`：方法签名全部匹配。**待原生组留意**：`ShijiaSqliteModule.toSelectionArgs` 将 `ReadableType.Null` 转成 `""`（当前现有查询未传 `null` 参数故未触发）。
- **既有非本轮测试提示**：`app/__tests__/Journal.test.tsx:515` 存在 1 处 TS 类型报错（`element.props` 为 `unknown`）；`GuideDisplayAndUI.test.tsx` 结束后有 `Animated` 定时器未清理提示。
