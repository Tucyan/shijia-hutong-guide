# UI 组接线说明（`app/src/integration`）

`App.tsx` 已通过 `AppDataProvider` 完成真实离线 SQLite（Web 回退 `WebFallbackDataStore`）初始化、去掉所有演示初值、过滤非核验点位、接入 `useAppData()` 与 Android `BackHandler`。

因本轮开发不修改并行 UI 组文件，各页面与弹窗可按以下说明直接消费 `useAppData()`，完成端到端 SQLite 数据替换：

## 1. 可直接消费的 Hook

```ts
import { useAppData } from '../integration';

const {
  overview,        // HutongOverviewRecord | null（来自 hutongs 表）
  spots,           // HutongSpot[]（SQLite verified 十点，保留原 mapNode/motif）
  routes,          // HutongRoute[]（SQLite R01/R02，仅含 verified 站点与 stopTips）
  stats,           // RepoStats | null
  stampedIds,      // string[]（SQLite 持久化）
  stamps,          // StampRecord[]（含真实 photoUri 或 null）
  latestStampByPoi,// Record<string, StampRecord>
  favoriteIds,     // string[]（SQLite 持久化）
  marks,           // UserMarkRecord[]
  journalEntries,  // JournalEntry[]（含 photos/photoUri/stickers）
  searchSpots,     // (query, routeId?) => Promise<HutongSpot[]>（SQL LIKE + 转义）
  getSpotDetail,   // (poiId) => Promise<PoiDetailResult | null>
  savePoiNote,     // (poiId, note) => Promise<UserMarkRecord>
  deleteStamp,     // (stampId) => Promise<boolean>
} = useAppData();
```

## 2. 待 UI 组对齐项

1. **`SpotSearchModal`（`app/src/components/HomeUtilityModals.tsx`）**
   - 改为调用 `searchSpots(query, routeFilter)` 驱动真实 SQLite 搜索（当前仍读静态 `DISPLAY_SPOTS`）。
2. **`HutongOverviewModal`（`app/src/components/HomeUtilityModals.tsx`）**
   - 可直接读取 `overview`、`routes`、`stats` 替代静态 `HUTONG_OVERVIEW` / `HUTONG_ROUTES`。
3. **`CheckinPrivacyModal`（`app/src/components/HomeUtilityModals.tsx`）**
   - 将“模拟拍照并落章 / 原型预览模式”文案更新为真实“拍照并落章 / 相册选图 / 无图先打卡”；`App.tsx` 已通过 `mediaAdapter` 真实调用 `ShijiaMedia.capturePhoto()` / `pickFromAlbum()` 并处理取消与权限拒绝。
4. **`JournalScreen`（`app/src/screens/JournalScreen.tsx`）**
   - **重要签名不一致**：当前第 26 行 `import { pickPhoto } from '../native/media'`，但原生组实际导出为 `capturePhoto()` 与 `pickFromAlbum()`（均返回 `Promise<LocalMediaAsset | null>`）。请改为调用这两个真实导出，或复用 `createDefaultMediaAdapter()`。
5. **`FormalHomeScreen` / `AtlasScreen` / `RoamScreen`**
   - 可优先消费 `spots` / `routes` 替代静态 `DISPLAY_SPOTS` / `HUTONG_ROUTES`，并在打卡卡片/图鉴详情中展示 `latestStampByPoi[spot.id]?.photoUri`。
   - **路线站点核对**：`seed.sql` 中 R01 verified 站点为 `P001/P002/P003/P004/P006`，R02 verified 站点为 `P007/P011/P012/P013/P014`；`hutongPreviewData.ts` 中 `HUTONG_ROUTES` 为 R01 含 `P013`、R02 含 `P003`。请数据组与 UI 组对齐单一事实源。
6. **测试与并行文件提示**
   - `app/__tests__/DataLayer.test.ts`：检索 `'博物馆'` 断言仅命中 `H01-P011`，因 `H01-P012` 正文含“紧邻 24 号博物馆”，SQLite 实际正确返回 `['H01-P011', 'H01-P012']`。
   - `app/__tests__/GuideDisplayAndUI.test.tsx`：`jest.mock` 工厂内引用了外部变量 `React`，触发 Babel 校验错误，请改用 `require('react')`。
