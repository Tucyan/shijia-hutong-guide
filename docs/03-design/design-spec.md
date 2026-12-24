# 系统设计说明书（`DOC-02` · 预算 4 页 A4 · Day 1 交付物 3 & 4）

依照 [ADR-007](../01-research/adr-007-atlas-photos-sharing.md)，图鉴按地点管理个人照片，首图作封面，无图显示原创胡同画册取景框（已收集参考图的 10 处嵌入 AI 水彩建筑插画，其余 3 处保留矢量剪影占位，均标「原创插画 · 非实拍」）；故事卡与手记导出留空图另已接入 10 处专属主图插画与 1 张待补充底图（标「风格化插画 · AI生成」/「待补充」）。手记承担照片创作与分享。照片顺序由 `user_marks.photo_uris_json` 保存。普通图鉴添加首图点亮印章，体素打卡还须命中目标。相册删空时在同一事务中撤销该地点打卡，保留收藏和手记。

> **状态**：现行设计说明书（2026-12-24 同步。对应 **史家胡同 + 可部署上线的安卓移动 App：`React Native 0.81.6 + TypeScript`（Offline-First）**；五页面架构、全局小游戏风 `#FCFBF7` / `#FFFFFF` 通透白底 UI、**13 处已核验展示 / 18 条候选**、概览提供 `R03` 西向东六站推荐走法、不设路线章与筛选，并按 [ADR-009](../01-research/adr-009-bidirectional-free-roam.md) 开放西↔东沿街自由前后移动、按 [ADR-010](../01-research/adr-010-offline-ai-narration.md) 接入 13 处离线随包 AI 语音讲解；其余决策见 [ADR-005](../01-research/adr-005-five-pages-persona-recorded-audio.md)、[ADR-006](../01-research/adr-006-free-roam-cancel-routes-filters.md)、[ADR-007](../01-research/adr-007-atlas-photos-sharing.md) 与 [ADR-008](../01-research/adr-008-overview-walk.md)）。详尽工程图（8 张 SVG 与数据字典）见 [工程图集](../06-summary-defense/engineering.md)。
> **提交规范**：对应课程设计说明书要求（2–4 页 A4：系统架构简图、数据库/数据结构、核心界面原型）。

---

## 1. 系统架构简图（RN Android · 五页面 + Offline-First + 云端同步预留）

```mermaid
flowchart TB
    subgraph App["React Native + TypeScript（Android 优先 · Offline-First）"]
        NAV["5 页面导航 + 真全屏视图（概览 / 搜索 / 故事 / 详情 / 手记编辑）+ 简洁弹窗（参观贴士 / 隐私 / 删除确认 / 横屏提示）"]
        P1["1. 主页（13 点俯视 2.5D 地图 + 轻 HUD）"]
        P2["2. 图鉴（13 点去图网格 + 全屏详情直读）"]
        P3["3. 手记（全屏极简图文 CRUD）"]
        P4["4. 漫游中（体素 3D + 西↔东自由前后移动 + 横屏）"]
        P5["5. 手记导出页（2 套 3:4 模板 + 一键导出分享）"]
        SVC["原生能力层 ShijiaNativePackage（5 个 Kotlin 模块）：SQLite · 媒体/导出/分享 · 离线体素 WebView · 屏幕方向 · 离线语音讲解"]
        REPO["DataRepository（抽象数据仓库：MVP 本地直读 / 上线期可切增量同步）"]
        DB["本地 SQLite（4 核心表 + 4 扩展表 = 8 张物理表）"]
        FS["App 沙盒与随包资源（打卡照 / 手记图 / 导图缓存 / 离线 web3d / 本地 SVG）"]
    end

    subgraph Cloud["V1.x 正式上线期预留（MVP 不启用，零断网风险）"]
        API["只读内容同步 API + 音频/模型 CDN 对象存储"]
    end

    NAV --> P1 & P2 & P3 & P4 & P5
    P1 -->|"图鉴"| P2
    P1 -->|"手记"| P3
    P1 -->|"进入漫游"| P4
    P3 -->|"导出"| P5
    P1 & P2 & P3 & P4 & P5 --> REPO
    P2 & P3 & P4 & P5 --> SVC
    REPO --> DB
    SVC --> FS
    REPO -. "V1.x 版本化增量拉取" .-> API
```

- **MVP 部署与运行（Day 5）**：全部核心数据（`schema.sql` + `seed.sql`）、矢量地图、**29 个离线 AI 水彩 WebP（`2,211.8 KB`：10/13 建筑徽章插画 + 10 处故事主图 + 1 张待补充底图 + 5 款贴纸 + 启动/朱文方印，及 1 个已取消引用的 `gate_autumn.webp` 残留；`20/27/13` 徽章留 SVG）**、**院门与橘猫 Android 自适应桌面图标（`H01-M012`）**、**13 个离线 AI 语音 M4A（`3,176,829` B ≈ `3.03 MB` / `505.8s`，`noCompress 'm4a'`，[ADR-010](../01-research/adr-010-offline-ai-narration.md)）**、电子印章及离线体素 WebView 网页（`app/android/app/src/main/assets/web3d/index.html`，`1,397,405` B，13 点白名单 + 最新东段街景；**45 号垂花门体素临街版已单独备注艺术加工示意**）随包打入 Android APK，飞行模式下完整可用，**绝不调用系统 TTS，无外部 CDN 或地图 API Key 依赖**。`2026-12-24 15:41` 本地已构建最新 `arm64-v8a` Release APK（**`24,648,163` B**，SHA-256 `81BD25335CDB7983F80F37F9F2F3D49B4A6023F781C53C12976FEDE2F783BE41`，**尚未记录实机或模拟器运行验收**）；此前 `298f683`（`19,776,788` B）已在真机 `Xiaomi 23117RK66C` 完成截图验收，`x86_64` 模拟器全量回归待执行。
- **现行工程目录**：`app/`（Bare RN `0.81.6`：`src/screens/`、`src/components/`、`src/db/`、`src/services/`、`src/assets/`、`src/theme/`；Web 预览独立 `vite.config.ts`），`docs/` 与 `scripts/` 保持分离。

---

## 2. 数据库设计（SQLite：**4 张核心表 + 4 张扩展表 = 共 8 张物理表**）

> 回应数据安全规范：用户表外键使用 `ON DELETE RESTRICT`（防止种子数据重导误删用户收藏/打卡/手记）；核心地点延续 `fact_status` / `access_status` / `coord_status` 三维度单一枚举及联合 `CHECK` 约束；`schema.sql` + `seed.sql` 为 Git 单一事实源，运行 `.db` 不入库。

```sql
-- 核心表 1：胡同主信息（hutongs）
CREATE TABLE IF NOT EXISTS hutongs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  english_name TEXT NOT NULL,
  district TEXT NOT NULL,
  subdistrict TEXT NOT NULL,
  length_official_m REAL NOT NULL CHECK (length_official_m > 0),
  length_osm_m REAL NOT NULL CHECK (length_osm_m > 0),
  numbering_rule TEXT NOT NULL,
  origin_note TEXT NOT NULL,
  bounds_json TEXT NOT NULL CHECK (json_valid(bounds_json) = 1),
  transit_json TEXT NOT NULL CHECK (json_valid(transit_json) = 1),
  etiquette_json TEXT NOT NULL CHECK (json_valid(etiquette_json) = 1),
  sound_themes_json TEXT NOT NULL CHECK (json_valid(sound_themes_json) = 1),
  last_verified_date TEXT NOT NULL CHECK (last_verified_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]')
);

-- 核心表 2：景点 POI（pois，Day 3 ≥8，Day 4 ≥10，现行录入 18 条候选 / 13 条 verified 展示）
CREATE TABLE IF NOT EXISTS pois (
  id TEXT PRIMARY KEY,
  hutong_id TEXT NOT NULL REFERENCES hutongs(id),
  name TEXT NOT NULL,
  aliases_json TEXT NOT NULL CHECK (json_valid(aliases_json) = 1),
  house_number TEXT NOT NULL,
  old_house_number TEXT,
  side TEXT NOT NULL CHECK (side IN ('north','south')),
  category TEXT NOT NULL,
  lat REAL,
  lng REAL,
  x_from_west_m REAL,
  y_from_west_m REAL,
  coord_status TEXT NOT NULL CHECK (coord_status IN ('osm_node','osm_centroid','range_pending')),
  protection_tier TEXT,
  access_type TEXT NOT NULL CHECK (access_type IN ('open_free','open_commercial','exterior_only','conflict_pending')),
  access_status TEXT NOT NULL CHECK (access_status IN ('verified','partial','conflict','unknown')),
  opening_note TEXT NOT NULL,
  summary TEXT NOT NULL,
  story TEXT NOT NULL,
  architecture TEXT,
  sound_tag TEXT,
  correction_note TEXT,
  fact_status TEXT NOT NULL CHECK (fact_status IN ('verified','partial','conflict')),
  source_ids_json TEXT NOT NULL CHECK (json_valid(source_ids_json) = 1),
  image_path TEXT,
  image_kind TEXT NOT NULL CHECK (image_kind IN ('photo','schematic_svg')),
  fallback_svg_id TEXT NOT NULL,
  image_credit TEXT,
  license_status TEXT NOT NULL,
  audio_script TEXT,
  audio_path TEXT,
  audio_kind TEXT NOT NULL DEFAULT 'tts_script' CHECK (audio_kind IN ('tts_script','recorded_audio','soundscape_clip','none')),
  audio_credit TEXT,
  audio_duration_sec INTEGER CHECK (audio_duration_sec IS NULL OR audio_duration_sec >= 0),
  voxel_asset_id TEXT, -- 可空的稳定模型键，多个 POI 可共用
  stamp_design_id TEXT NOT NULL,
  stamp_tagline TEXT,
  last_verified_date TEXT NOT NULL CHECK (last_verified_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  CHECK (
    (coord_status = 'range_pending' AND lat IS NULL AND lng IS NULL AND x_from_west_m IS NULL AND y_from_west_m IS NULL)
    OR
    (coord_status IN ('osm_node','osm_centroid') AND lat IS NOT NULL AND lng IS NOT NULL AND lat BETWEEN -90 AND 90 AND lng BETWEEN -180 AND 180)
  )
);

-- 核心表 3：推荐路线（routes，R03 展示，R01/R02 保留；逐段距离未实测前可存 NULL）
CREATE TABLE IF NOT EXISTS routes (
  id TEXT PRIMARY KEY,
  hutong_id TEXT NOT NULL REFERENCES hutongs(id),
  title TEXT NOT NULL,
  theme TEXT NOT NULL,
  distance_m REAL CHECK (distance_m IS NULL OR distance_m >= 0),
  estimated_walk_min INTEGER CHECK (estimated_walk_min IS NULL OR estimated_walk_min >= 0),
  estimated_visit_min INTEGER CHECK (estimated_visit_min IS NULL OR estimated_visit_min >= 0),
  highlight_note TEXT NOT NULL,
  route_badge_stamp_id TEXT
);

-- 核心表 4：路线站点关联（route_stops；微花园沿途解说写入 tip，不建伪 POI）
CREATE TABLE IF NOT EXISTS route_stops (
  route_id TEXT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  stop_order INTEGER NOT NULL CHECK (stop_order > 0),
  poi_id TEXT NOT NULL REFERENCES pois(id),
  tip TEXT,
  PRIMARY KEY (route_id, stop_order)
);

-- 扩展表 5：收藏与院落短笔记（user_marks · EXT-01）
CREATE TABLE IF NOT EXISTS user_marks (
  poi_id TEXT PRIMARY KEY REFERENCES pois(id) ON DELETE RESTRICT,
  is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0,1)),
  is_visited INTEGER NOT NULL DEFAULT 0 CHECK (is_visited IN (0,1)),
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL CHECK (updated_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*')
);

-- 扩展表 6：拍照打卡盖章记录（stamp_records · FUNC-STAMP-01）
CREATE TABLE IF NOT EXISTS stamp_records (
  id TEXT PRIMARY KEY,
  poi_id TEXT NOT NULL REFERENCES pois(id) ON DELETE RESTRICT,
  photo_uri TEXT CHECK (photo_uri IS NULL OR length(trim(photo_uri)) > 0),
  caption TEXT NOT NULL DEFAULT '',
  stamp_color TEXT NOT NULL CHECK (stamp_color IN ('vermilion','indigo','ochre','pine')),
  stamped_at TEXT NOT NULL CHECK (stamped_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*'),
  lat REAL,
  lng REAL,
  geo_source TEXT NOT NULL DEFAULT 'none' CHECK (geo_source IN ('none','device_gps','manual_poi')),
  CHECK (
    (geo_source = 'none' AND lat IS NULL AND lng IS NULL)
    OR
    (geo_source IN ('device_gps','manual_poi') AND lat IS NOT NULL AND lng IS NOT NULL AND lat BETWEEN -90 AND 90 AND lng BETWEEN -180 AND 180)
  )
);
CREATE INDEX IF NOT EXISTS idx_stamp_poi ON stamp_records(poi_id);

-- 扩展表 7：漫游手记主表（journal_entries · FUNC-JOURNAL-01）
CREATE TABLE IF NOT EXISTS journal_entries (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  body TEXT NOT NULL,
  route_id TEXT REFERENCES routes(id) ON DELETE SET NULL,
  mood_tags_json TEXT NOT NULL CHECK (json_valid(mood_tags_json) = 1),
  weather_tag TEXT,
  template_id TEXT NOT NULL CHECK (template_id IN ('editorial_paper','polaroid_collage','minimal_cinema')),
  aspect_ratio TEXT NOT NULL CHECK (aspect_ratio IN ('3:4','1:1','9:16')),
  visit_date TEXT NOT NULL CHECK (visit_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  created_at TEXT NOT NULL CHECK (created_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*'),
  updated_at TEXT NOT NULL CHECK (updated_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*')
);

-- 扩展表 8：手记图文与关联点位（journal_media · FUNC-JOURNAL-01）
CREATE TABLE IF NOT EXISTS journal_media (
  id TEXT PRIMARY KEY,
  entry_id TEXT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
  poi_id TEXT REFERENCES pois(id) ON DELETE SET NULL,
  photo_uri TEXT NOT NULL CHECK (length(trim(photo_uri)) > 0),
  caption TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL CHECK (sort_order > 0)
);
CREATE INDEX IF NOT EXISTS idx_journal_media_entry ON journal_media(entry_id);
```

> **音频与相册字段对齐提示（2026-12-24）**：上方 DDL 展示原始核心列；实际 `app/src/db/schema.sql` 另含 `user_marks.photo_uris_json`（及迁移逻辑，详见 [工程图集与数据字典](../06-summary-defense/engineering.md)）。**已按 [ADR-010](../01-research/adr-010-offline-ai-narration.md) 接入 13 处离线随包 AI 合成语音讲解**：`seed.sql` 为 13 处核验点位写入 `audio_kind = 'recorded_audio'`、`audio_path = 'audio/h01-pXXX.m4a'`、`audio_duration_sec` 与 `audio_credit = 'AI 语音合成（Edge TTS · zh-CN-XiaoxiaoNeural）'`（5 条未核验候选保持 `NULL`）；`schema.sql` 的 `DEFAULT 'tts_script'` 暂留档（见 `BUG-002`），仍保留可读文字讲解稿 `audio_script`，绝不调用系统 TTS。

### 核心 DataRepository 与服务契约（已编码 · 待安卓模拟器实测）

| 服务 / 方法 | 职责与关联需求 | 参数化 / 容错规则 |
|---|---|---|
| `getHutongOverview()` | 读取胡同主信息、交通与礼仪（`FUNC-CORE-01`） | 失败时给出可读重试页 |
| `listPois({ q, category, access, includeUnverified })` | 筛选与关键词搜索（`FUNC-CORE-02/04`），默认仅返回 `verified` **13 点** | 参数化 SQL `LIKE`，转义通配符防异常 |
| `getPoiDetail(id)` | 详情 + 关联路线上下站 + 打卡/收藏状态 | 无效 ID 返回友好空态 |
| `listRoutes({ includeUnverified })` | 概览仅展示 R03，六站关联已核验 POI，R01/R02 保留历史引用 | 未实测距离和耗时留空 |
| `ShijiaAudio`（`playNarrationAsset` / `stopNarration` / `subscribeAudioState`） | 通过 Android 原生 `MediaPlayer` + `AudioFocusRequest` 零解压播放随包 `audio/h01-pXXX.m4a`（`FUNC-AUDIO-01`，[ADR-010](../01-research/adr-010-offline-ai-narration.md)） | 单实例播放，退出漫游自动释放，失败提示查看文字讲解稿，绝不调用系统 TTS |
| `ShijiaMedia`（`capturePhoto` / `pickFromAlbum` / `exportCard`） | 复制照片至沙盒、写 `stamp_records`、卡片保存相册与系统分享（`FUNC-STAMP-01` / `FUNC-JOURNAL-01`） | 拒绝权限/取消返回空或提示不崩溃 |
| `ShijiaVoxelWebView`（`postMessage`） | 两边**只同步东西位置**（`startProgress` / `onProgress`，`0` 西口、`1` 东口），来回切换保存，**不吸附建筑、不固定西口、不经过 2.5D 选站页**，直入离线 `file:///android_asset/web3d/index.html`（拦截外网返回 403）；新增 `onNearbyChange` / `captureRequest` / `onCapture` 支撑附近建筑交互与拍照打卡命中校验 | 仅加载失败/WebGL 异常/8s 超时自动降级 `VoxelFallback2D`；体素内直达手记/图鉴/打卡且共享 SQLite 进度；体素内所有打卡入口不可绕过拍照验证；HUD 不挡手势、无左右彩条提示 |

---

## 3. 正式五页面信息架构与界面原型（Day 2 更新 · [ADR-005](../01-research/adr-005-five-pages-persona-recorded-audio.md) + [ADR-006](../01-research/adr-006-free-roam-cancel-routes-filters.md)）

> 现行产品为**默认竖屏、轻治愈小游戏风 · 5 个核心页面**（仅体素 3D「漫游中」页支持横屏体验切换并默认弹窗提示，退出/切回其余页面自动恢复竖屏；去常驻底部 5-Tab 栏、概览提供一条推荐走法，不设路线章与筛选）：**主页 / 图鉴 / 手记 / 漫游中 / 手记导出页**。旧版底部 5-Tab ASCII 线框已归档至 [day1-5tab-persona-tts-baseline.md](archive/day1-5tab-persona-tts-baseline.md)。

- **正式首页草图（Day 2 初期参考）**：[formal-home-sketch.jpg](formal-home-sketch.jpg) · [说明](formal-home-sketch.md)
- **正式首页高保真（Day 2 视觉定稿参考，含旧 `5/15` 与国赫宫占位）**：[极简 2.5D 建筑矢量地图版](formal-home-hifi-map.jpg) · [点选院落三段式卡片弹窗态](formal-home-hifi-popup.jpg)
- **正式采用 SVG 资产（6 项）**：[formal-home-assets.md](formal-home-assets.md)（源码入库 `app/src/assets/svg/` 与 `app/src/components/icons/FormalHomeAssets.tsx`）
- **历史草图、早期原型、旧截图与 Day 2 体素报告归档**：[archive/README.md](archive/README.md)（含 Day 1 线框 [day1-prototype.html](archive/day1-prototype.html)、[PNG](archive/day1-prototype-wireframe.png)、Day 2 次级小游戏概念图 [prototypes-game/](archive/prototypes-game/)、旧 Web 首页截图 [day2-web-home/](archive/day2-web-home/)、[Day 2 体素报告](archive/day2-voxel-delivery-report.md) 及 [5-Tab/画像/TTS 归档基线](archive/day1-5tab-persona-tts-baseline.md)）

### 面向最终用户的展示规则（2026-12-22 确认）

- **争议史实**：界面正文采用证据最充分的主流说法，故事卡底部以灰色小字免责声明标注「历史资料整理自公开档案，仅供参考」，不在用户界面展示红色考据警示框或开发术语。
- **信息不全字段**：底层 SQLite 保持 `NULL`/原始 Enum 不伪造；**前端直接隐藏未收集齐的字段**，不向用户展示「待核」「部分核验」「信息不全」「`range_pending`」「`unknown`」等内部标签。

统一视觉语言：**宣纸亮白 `#FCFBF7` / 纯白卡片 `#FFFFFF`（`PaperTextureOverlay` 不透明度 `0.08`）+ 瓦青 `#3B5B5B` / 青灰 `#243C3C` + 朱漆门红 `#C74532` + 胡同秋金 `#EBB24A` + 细描边 `#E6DECF`**（详见 `app/src/theme/tokens.ts`）。

```text
+-----------------------+  +-----------------------+  +-----------------------+
| 1. 主页（13 点地图）   |  | 2. 图鉴（13 点去图）   |  | 3. 手记（全屏编辑）    |
+-----------------------+  +-----------------------+  +-----------------------+
| [图鉴] 史家胡同 [记忆] |  | ← 主页   胡同图鉴 13点 |  | ← 主页   漫游手记      |
| [手记]          [小图] |  | (无路线章 / 无筛选条)  |  | [+ 新建图文手记]       |
| [罗盘]┌──────────┐    |  | ┌─────┐┌─────┐┌─────┐ |  | ┌───────────────────┐ |
|       │2.5D俯视地图│   |  | │[59] ││[55] ││[33] │ |  | │ 全屏自由编辑页     │ |
|       │上东 下西  │    |  | │独立icon│去缩略图│... │ |  | │ 标题/正文非必填    │ |
|       └──────────┘    |  | └─────┘└─────┘└─────┘ |  | │ 日期勾选 / #标签   │ |
| [概览/搜]      [缩放]  |  | [点进全屏详情:介绍+故事]|  | │      [去导出 →]   │ |
|     [ 进入漫游 ]       |  | [contain缩放 · 参观贴士]|  | └───────────────────┘ |
+-----------------------+  +-----------------------+  +-----------------------+

+-----------------------+  +-----------------------+
| 4. 漫游中（西↔东自由） |  | 5. 手记导出页          |
+-----------------------+  +-----------------------+
| ← [图鉴][手记] [示意] [罗盘][竖屏] | ← 手记   导出分享图    |
| (横屏: 顶行同行) [东段待续]       | 模板:[报刊][拍立得]    |
| [拍照]    +---+   +---+           | 画幅:[3:4] 1080×1440  |
|        / 53/   / 24/            | ┌───────────────────┐ |
|       +---+   +---+             | │ ISSUE 01 · 东城卷 │ |
|       [面向时弹出:介绍/播放讲解]| │  [本地照片拼贴框]  │ |
| [摇杆]              [加速]      | │  只分享照片/水印副本 │ |
| (无手动2.5D)    [向东前行→]     | └───────────────────┘ |
+-----------------------+  | [复制文案] [一键导出] |
                           +-----------------------+
```

> **课程 4 项必做** · `FUNC-CORE-01` 主页全屏概览，`FUNC-CORE-02` 图鉴 13 点与全屏详情，`FUNC-CORE-03` [概览六站推荐走法 `R03`](../01-research/adr-008-overview-walk.md)，`FUNC-CORE-04` 主页和图鉴全屏搜索。

---

## 4. 关键视觉与交互规范

1. **俯视简约地图投影与体素位置基准**：8 个有 OSM 坐标点位保留参考（`osm_node`/`osm_centroid`），**10 个 `range_pending` 点位在数据库中强制 `NULL`，不伪造坐标**。2026-12-23 起暂不涉及实际底图期间，展示点位相对位置与西→东街序统一以体素模型位置为准（`59→55→53→51→47→45→24→33→22→20→27→11→13`）；首页已移除非展示占位门牌（`50/41/42/32`）与面向用户的单点「示意」角标/虚线，初始相机上移避让摇杆（不动摇杆）完整露出「59 史家小学」。
2. **图鉴 13 个独立图标、网格去图与无裁切看图**：`10/13` 点位已接入 AI 水彩建筑徽章与空相册取景框插画（`poiArt.ts`），`20/27/13` 暂留 `SpotEmblemIcon` 独立矢量图标与待补充底图（**含 `47/45/33/27/11/13` 号，不含 `42` 号**）；取消路线章与筛选条，网格去缩略图清爽排布；点进**真全屏详情页**无需打卡即可同时阅读「介绍 + 故事」（**263–320 字/处**），「参观贴士」弹窗收起提示与拍照礼仪；主图与全屏看图器统一 **`contain` 无裁切**并支持双指捏合 **1×–4×**、单指拖拽平移、双击切换 1×/2× 与独立缩放工具条。
3. **体素 3D 沙盘入口、协议与降级**：首页与体素世界之间**同步东西位置**（`startProgress` / `onProgress`，`0` = 西口、`1` = 东口），支持西↔东沿街自由前后移动（两端停住不越界、不循环），来回切换保存，**不吸附建筑、不固定西口、不经过 2.5D 选站页**。进入体素默认弹出「横屏体验更佳」提示（可勾选「不再弹出此提示」，确认直入横屏；右上角提供「横屏/竖屏」切换，退出或切换至其他页面自动恢复竖屏）。体素世界内可**直达手记、图鉴、打卡**（返回保留位置，共享同一份 SQLite 进度；横屏时「图鉴/手记」移至顶部与返回键同行、「拍照」居中于左栏顶部工具与摇杆之间）；右上角**实时方向罗盘**通过 `heading` 消息同步镜头方位（点击回正朝东）；摇杆尺寸/位置与首页同步并在横屏放大内移（`118×118`、`left:max(64px, env+32px)`、`bottom:22px`）；右侧「加速 / 向东前行 →」在横屏同步放大内移（`min-width:128px/150px`、`right:max(56px, env+32px)`、`bottom:96px/26px`），加速按钮采用 `pointerdown` 并对镜头拖拽/摇杆/东行隔离 `pointerId`，支持滑摇杆同时切换加速；**仅在靠近且镜头面向有模型建筑**时（`onNearbyChange`）弹出「介绍」与**「播放讲解 ↔ 停止讲解」（按 [ADR-010](../01-research/adr-010-offline-ai-narration.md) 播放随包离线 AI 语音 M4A，绝不调用系统 TTS，异常提示查看文字讲解稿）**；体素内点击**拍照**（递增 `captureRequest`）通过 `onCapture` 预览真实成片、支持写入手记，**仅命中目标核验 POI 方可确认打卡，未命中显示 `reason` 原因**；**体素内图鉴/详情等所有打卡入口均不可绕过拍照验证（普通地图保留原功能）**。体素 HUD 游戏化简洁、使用 `pointerEvents="box-none"` 不挡手势、**无左右彩条提示**。已移除右上角手动 `2.5D` 切换按钮，仅在加载错误、WebGL 异常、渲染进程崩溃或 8 秒超时时自动降级 **`VoxelFallback2D` 等距 SVG 视图**。两种视图均常驻「示意沙盘 · 非测绘复原」，45 号垂花门临街版仅在体素世界内备注艺术加工。
4. **首页交互与极简手记（2026-12-23 更新）**：进图鉴或手记返回保留首页地图位置、视野与选中院落；罗盘独立悬浮于左上「图鉴 / 手记」下方（不延长上方底板）；首页右侧定位与缩放控件组上移至与摇杆同一水平中线（容器高 `152` 保障点击区不裁切）；首页已打卡卡与故事弹层提供「查看图鉴」直达对应地点；故事弹层改用原生水平分页 `ScrollView` 支持左右滑动翻页；地图双指捏合使用固定尺寸 SVG + GPU `transform` 与帧合并避免卡顿。手记编辑器标题/正文均改为非必填，保留「记录日期」勾选框（默认勾选、取消即隐藏日期），标签合并为统一自由 `#` 标签栏（少量推荐 + `#` 确认/拆分去重，不做猜词匹配），贴纸功能暂隐延后至导出预览页自由贴。
5. **社交媒体传播模板规格**：输出宽度基于 RN 视图与 `react-native-svg` 绘制（含 `3:4` 京城报刊特刊 / 拍立得手账碎片 2 套模板），由原生 `ShijiaMedia.captureAndExportView` 保存相册或调用系统分享，预留底栏署名但不伪造网址/二维码。后续胡同风版式优化参考见[小红书北京胡同视觉调研](../01-research/share-template-xhs-research.md)（待确认建议）。
6. **电子印章与拍照合规**：印章以 `react-native-svg` 绘制（朱红/靛青/赭石/松墨四色），标注「App 原创电子纪念章 · 非馆方官方实体印章」；点击拍照前弹窗提醒「勿对准住户正门与小学生拍摄」，所有照片仅存本地沙盒。
