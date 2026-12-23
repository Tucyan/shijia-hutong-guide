# 会话记录 017 · Day 4 扩点至 13 处、故事扩充、全屏视图升级与通透白底提亮

## 基本元信息

- **日期与时段**：2026-12-23 `17:28–18:38`
- **阶段**：Day 4（收口与体验精修）
- **基线 Commit → 结束 Commit**：`f0e7a10` → `f8e4cc3`（含本会话后续 `017` 记录提交）
- **关联需求与决策**：`FUNC-CORE-01/02/03`、`FUNC-ATLAS-01`、`FUNC-JOURNAL-01`、`FUNC-VOXEL-01`、`ADR-007`、`ADR-009`

## 本次目标

1. 盘点当前已有明确建模的具名地点与现有 POI 口径。
2. 新增 33 号（王炳南旧居）、27 号（艾青寓所）、13 号（细活里）为对外展示点位，并更新空间位置规范为「暂以体素模型地图位置为准」。
3. 去掉首页地图上的非展示占位门牌与面向用户的单点「示意」角标/虚线区分。
4. 扩充 13 处展示 POI 的「介绍」与「故事」文字内容，将图鉴卡片去图、图鉴详情及全部大段信息/长表单弹窗升级为全屏视图，并将参观提示与拍照礼仪收起为「参观贴士」弹窗。
5. 对全 App 主要界面执行通透白底层次优化，消除灰闷感，并输出 Web 预览前后对比截图。

## 已完成工作与产出清单

1. **新增 33、27、13 号点位与空间基准规范更新（`37a92de`）**
   - 对外展示口径由 **10 展示 / 15 候选** 扩展为 **13 展示 / 18 候选**，按体素模型位置西→东顺序为：`59 → 55 → 53 → 51 → 47 → 45 → 24 → 33 → 22 → 20 → 27 → 11 → 13`。
   - 新增 `H01-P016`（33 号，王炳南旧居，对应体素 `north-mural`）、`H01-P017`（27 号，艾青寓所，对应体素 `lane27-north`）、`H01-P018`（13 号，细活里，对应体素 `dongdan-north`），各配独立 SVG 矢量徽章并加入 `VERIFIED_MODEL_POI_MAP` 白名单与 2.5D 降级图。
   - 更新 `AGENTS.md`、`docs/01-research/geospatial-guidelines.md`、`docs/03-design/voxel-assets.md`：暂不接入实际底图时，展示点位相对位置与西→东街序统一以体素模型地图位置为准；无 OSM 坐标者仍保持 `range_pending`、`lat/lng = NULL`，不伪造经纬度。
   - 史实核验把关：33 号不写入“兰畹敬庐”孤证；27 号表述为临时过渡寓所/曾居处；13 号经公开检索未见“邹雅曾居 13 号”权威交叉印证，未写入标题或正文，仅留在 `correction_note` 待核说明。
2. **首页地图移除非展示占位门牌（`e256858`）**
   - 从 `HutongVectorMap.tsx` 移除 `PLAIN_FRONTAGE_RANGES` 与 `REFERENCE_MAP_SPOTS` 渲染（去掉 `50 / 41 / 42 / 32 号` 占位门牌），仅渲染 13 处可交互核验 POI。
3. **13 处介绍与故事扩充 + 图鉴去图 + 全屏无裁切缩放 + 参观贴士弹窗（`67051b3`）**
   - 3 个并行子代理协同完成 + 1 个调研子代理全量排查 14 处 `<Modal>`：
     - 文案扩充：依据 `docs/01-research/` 已核验来源，13 处 `storyPages`（2 段）从每处约 103–132 字扩充至 **263–320 字**，`tagline` / `architecture` / `audioScript` 同步更新且 `seed.sql` / `sqlAssets.ts` 逐字一致，0 项史实红线违规。
     - 图鉴网格（`AtlasScreen.tsx`）：移除卡片内缩略图与色块矩形，仅点进地点后展示照片。
     - 图鉴详情与看图器（`AtlasScreen.tsx`、`SpotPhotoGallery.tsx`）：详情改为真全屏页面并默认同时展示「地点介绍 + 院落故事」；主图与全屏看图器统一 `resizeMode="contain"` 无裁切，新增双指捏合无级缩放（1x–4x）、单指拖拽平移、双击切换 1x/2x 及下方独立缩放工具条。
     - 参观贴士（新建 `VisitTipsModal.tsx`、`SpotStoryModal.tsx`）：将「参观提示 + 拍照礼仪」折叠至「参观贴士」按钮弹窗；故事弹窗取消隐藏第 2 页的横向分页，改为纵向一次完整呈现介绍与故事。
4. **其余 4 处大段信息/长表单弹窗升级为全屏视图（`9834796`）**
   - `HomeUtilityModals.tsx`：`HutongOverviewModal`、`SpotSearchModal` 升级为全屏页（保留 `CheckinPrivacyModal` 简洁弹窗）。
   - `SpotStoryModal.tsx`：升级为全屏阅读页。
   - `JournalScreen.tsx`：新建/编辑手记底部抽屉升级为全屏编辑页（保留删除确认弹窗）。
5. **移除面向用户的单点「示意」角标与虚线区分（`a5053be`）**
   - 移除 `MapArtwork.tsx` 单点虚线边框与右上角「示意」角标、`MapControls.tsx` 小地图空心圆环、`HomeUtilityModals.tsx` 搜索结果「相对示意」标签、`FormalHomeScreen.tsx` 气泡「相对位置示意」文案；坐标来源区分仅记录在 `geospatial-guidelines.md` 与数据库 `coord_status` 中。
6. **全局通透白底层次优化（`f8e4cc3`）**
   - 覆盖 `JournalScreen.tsx`、`JournalExportScreen.tsx`、`AtlasScreen.tsx`、`VisitTipsModal.tsx`、`SpotStoryModal.tsx`、`HomeUtilityModals.tsx`：主背景提亮至 `#FCFBF7`、`PaperTextureOverlay` 不透明度降至 `0.08`，顶栏/底栏/卡片/输入框/次级按钮统一为纯白 `#FFFFFF` + 细描边 `#E6DECF`/`#ECE5D8` + 极轻投影，嵌套小块统一 `#FAF9F6`，深色/主色按钮文字统一 `#FFFFFF`。
7. **Web 预览对比截图**
   - 基于最新 `vite build` 通过本地无头 Chrome（`390×844`、`2x`）截取首页地图、概览、搜索、图鉴网格、图鉴全屏详情、全屏故事页、参观贴士弹窗与新建手记全屏页，并在会话 Artifact 中归档前后对比。

## 关键决策 / 纠偏

- 暂不涉及实际底图时，展示点位相对位置与西→东街序统一以体素模型地图位置为准，但仍不伪造真实经纬度。
- 面向用户的 UI 不再对单点展示「示意」角标、虚线边框或空心环，仅保留全局免责声明与文档/数据库记录。
- 经核查无权威交叉印证的自媒体说法（如 33 号“兰畹敬庐”、13 号“邹雅曾居”）严禁进入展示标题或正文。

## 关联 Commit

- `37a92de`：`feat(poi): 新增 33/27/13 号展示点位并以体素模型位置为基准`
- `e256858`：`refactor(map): 移除首页地图非展示占位门牌`
- `67051b3`：`feat(ui,poi): 扩充 13 点介绍与故事，图鉴去图并改全屏无裁切缩放与参观贴士弹窗`
- `9834796`：`feat(ui): 概览/搜索/故事/手记编辑四处长内容弹窗升级为全屏视图`
- `a5053be`：`style(map): 移除面向用户的单点「示意」角标与虚线区分，仅保留文档记录`
- `f8e4cc3`：`style(ui): 全局页面提亮为通透白底层次，消除灰闷感`

## 验证结果

- `npx tsc --noEmit`：0 报错。
- `npm run build:web`：构建成功（`1.81s`）。
- Jest 回归（`FreeRoamMap`、`SpotStoryModal`、`Journal`、`GuideDisplayAndUI`、`AppIntegration`、`HomeSnapshotPersistence`、`DataLayer`、`VoxelPhoto`、`Souvenir`、`VoxelRoamInteraction`）：对应改动轮次全部通过。
- Web 预览截图：无头 Chrome `390×844` `2x` 真实渲染复核通过。

## 遗留问题与下个会话入口

1. `app/android/app/src/main/assets/web3d/index.html` 与 Android APK 尚未按本批改动（13 处白名单、新 UI）重新打包，需在课程正式模拟器/真机验收前统一重建并复核。
2. 首页地图初始视角左下角摇杆仍略微遮挡「59 史家小学」部分文字；53 号 `audioScript` 结尾仍含一句准入提醒，可在后续体验精修中处理。
3. `VoxelView.test.tsx` 中既有一条 `body.embedded header,...` CSS 字符串断言在本次改动前即已失败，待体素 HTML 重新打包时同步核对。
4. 全部 `.workbuddy/` 未追踪目录按规范保持未提交。
