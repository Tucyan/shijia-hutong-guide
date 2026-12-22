# 系统设计说明书（`DOC-02` · 预算 4 页 A4 · Day 1 交付物 3 & 4）

> **状态**：设计基线稿（对应已确认的 **史家胡同 + 可部署上线的安卓移动 App：`React Native + TypeScript`（Offline-First）**，详见 [ADR-003](../01-research/adr-003-react-native-android.md)）。  
> **提交规范**：对应指导书 `5.1` 第 2 项（2–4 页 A4：系统架构简图、数据库/数据结构、核心界面原型）。

---

## 1. 系统架构简图（RN Android · Offline-First + 上线期云端同步预留）

```mermaid
flowchart TB
    subgraph App["React Native + TypeScript（Android 优先 · Offline-First）"]
        NAV["底部 5-Tab 导航 + 栈页（详情 / 概览 / 编辑器 / 拍照 / 灯箱）"]
        T1["1. 俯视简约地图与路线"]
        T2["2. 景点讲解与历史考据"]
        T3["3. 体素胡同 3D 沙盘"]
        T4["4. 漫游手记与模板导出"]
        T5["5. 拍照打卡盖章册"]
        SVC["能力层：TTS语音 · WebView Three.js · 相机/相册 · ViewShot海报导出 · 系统分享"]
        REPO["DataRepository（抽象数据仓库：MVP 本地直读 / 上线期可切增量同步）"]
        DB["本地 SQLite（4 核心表 + 4 扩展表 = 8 张物理表）"]
        FS["App 沙盒文件（打卡照 / 手记图 / 导图海报缓存 / 本地 SVG 素材）"]
    end

    subgraph Cloud["V1.x 正式上线期预留（MVP 不启用，零断网风险）"]
        API["只读内容同步 API + 音频/模型 CDN 对象存储"]
    end

    NAV --> T1 & T2 & T3 & T4 & T5
    T1 & T2 & T3 & T4 & T5 --> REPO
    T2 & T3 & T4 & T5 --> SVC
    REPO --> DB
    SVC --> FS
    REPO -. "V1.x 版本化增量拉取" .-> API
```

- **MVP 部署与运行（Day 5）**：全部核心数据（`schema.sql` + `seed.sql`）、矢量地图、SVG 门楼插画/电子印章与离线体素 WebView 资源随包打入 Android APK，飞行模式下完整可用；**无外部 CDN 或地图 API Key 依赖**。
- **规划工程目录（Day 2 获授权后创建）**：`app/`（或根 RN 工程 `src/screens/`、`src/components/`、`src/db/`、`src/services/`、`src/assets/`、`src/web3d/`），`docs/` 与 `scripts/` 保持分离。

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

-- 核心表 2：景点 POI（pois，Day 3 ≥8，Day 4 ≥10，规划录入 15 条）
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

-- 核心表 3：推荐路线（routes，2 条；逐段距离未实测前可存 NULL）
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

### 核心 DataRepository 与服务契约（MVP 本地执行 · V1.x 可对接远程同步）

| 服务 / 方法 | 职责与关联需求 | 参数化 / 容错规则 |
|---|---|---|
| `getHutongOverview()` | 读取胡同主信息、交通与礼仪（`FUNC-CORE-01`） | 失败时给出可读重试页 |
| `listPois({ q, category, access, factStatus })` | 筛选与关键词搜索（`FUNC-CORE-02/04`） | 参数化 SQL `LIKE`，转义通配符防异常 |
| `getPoiDetail(id)` | 详情 + 关联路线上下站 + 打卡/收藏状态 | 无效 ID 返回友好空态 |
| `listRoutes()` | 返回 R01/R02 及严格西→东有序站点（`FUNC-CORE-03`） | 包含微花园 `tip` 解说 |
| `AudioGuideService.play(poi, rate)` | 额外功能（非 P0 阻塞）：优先授权音频，否则走系统 TTS（`FUNC-AUDIO-01`） | 过往存在模拟器可播、真机不可播风险，须真机实测；不可用时降级高亮文字讲稿 |
| `StampService.recordPhotoStamp(...)` | 复制照片至沙盒、写 `stamp_records`、触发动效（`FUNC-STAMP-01`） | 集章格默认显示最新枚，保留历史 |
| `JournalService.saveAndExport(...)` | 读写 `journal_entries/media` + `ViewShot` 导出 PNG（`FUNC-JOURNAL-01`） | 保存相册 + 调用 Android Share Sheet |
| `VoxelBridge`（`postMessage`） | RN ↔ 离线 WebView Three.js 双向通信（`FUNC-VOXEL-01`） | `selectPoi` / `focusPoi` / `resetCamera` / `fallback2D` |

---

## 3. 正式移动端界面原型（Day 2 定稿 · 竖屏小游戏风）

> 现行产品首页已由 Day 1 五屏 5-Tab 线框升级为**竖屏轻治愈小游戏风全屏俯视地图首页**（去常驻底部 5-Tab 栏，仅保留轻 HUD 与底部主按钮）：

- **正式首页草图**：[formal-home-sketch.jpg](formal-home-sketch.jpg) · [说明](formal-home-sketch.md)
- **正式首页高保真（定稿）**：[极简 2.5D 建筑矢量地图版（上东下西、左北右南）](formal-home-hifi-map.jpg) · [点选院落三段式卡片弹窗态](formal-home-hifi-popup.jpg)
- **正式采用 SVG 资产（6 项）**：[formal-home-assets.md](formal-home-assets.md)（源码入库 `app/src/assets/svg/` 与 `app/src/components/icons/FormalHomeAssets.tsx`）
- **次级交互界面参考（小游戏风）**：[故事卡](prototypes-game/02-game-story.jpg) · [体素 3D 沙盘](prototypes-game/03-game-voxel.jpg) · [漫游手账](prototypes-game/04-game-journal.jpg) · [胡同图鉴](prototypes-game/05-game-stamps.jpg)
- **历史草图归档**：[archive/README.md](archive/README.md)（含 Day 1 低保真线框 [day1-prototype.html](archive/day1-prototype.html) 与 [PNG](archive/day1-prototype-wireframe.png)）

### 面向最终用户的展示规则（2026-12-22 确认）

- **争议史实**：界面正文采用证据最充分的主流说法，故事卡底部以灰色小字免责声明标注「历史资料整理自公开档案，仅供参考」，不在用户界面展示红色考据警示框或开发术语。
- **信息不全字段**：底层 SQLite 保持 `NULL`/原始 Enum 不伪造；**前端直接隐藏未收集齐的字段**，不向用户展示「待核」「部分核验」「信息不全」「`range_pending`」「`unknown`」等内部标签。

统一视觉语言：**宣纸米白 `#FAF7ED` / 暖米白 `#FFF9EE` + 瓦青 `#3B5B5B` / 青灰 `#243C3C` + 朱漆门红 `#C74532` + 胡同秋金 `#EBB24A` + 胡桃描边 `#332820`**（详见 `app/src/theme/tokens.ts`）。

```text
+-----------------------+  +-----------------------+  +-----------------------+
| 1. 导览地图（首页）    |  | 2. 景点与语音讲解      |  | 3. 体素胡同 3D 沙盘    |
+-----------------------+  +-----------------------+  +-----------------------+
| [史家胡同·漫游志][概览]|  | ← 返回 [☆收藏][✓打卡] |  | [体素示意沙盘·非复原]  |
| [🔍 搜门牌/人物/院落] |  | [实拍/SVG示意图+灯箱] |  |   +---+   +---+       |
| [路线A:名人] [路线B:声]|  | 24号·史家胡同博物馆   |  |  / 53/   / 24/  [北↑] |
| [俯视极简矢量平面图]   |  | [已核][免费][门牌点]  |  | +---+   +---+  [2.5D] |
|  59 55 53 51  东→     |  | ▷ 语音(额外)·文字讲稿|  | 拖转·缩放·点院落跳转  |
|  42   24 22 20        |  | 历史沿革 · 考据隔离区 |  | [区间条:7处待测门牌]  |
| [区间条:7处待测门牌]   |  | [底栏迷你播放条 ⏸]   |  | [24号博物馆·听讲解 →] |
| [卡片:24号博物馆 →]   |  | [上一站] [下一站 →]  |  | [重置视角] [进入详情] |
+-----------------------+  +-----------------------+  +-----------------------+
| 地图 讲解  3D  手记 印 |  | 地图 讲解  3D  手记 印 |  | 地图 讲解  3D  手记 印 |
+-----------------------+  +-----------------------+  +-----------------------+

+-----------------------+  +-----------------------+
| 4. 漫游手记与模板导出  |  | 5. 电子打卡盖章册      |
+-----------------------+  +-----------------------+
| [新建手记]  [我的 2 篇]|  | 史家胡同漫游护照 3/15 |
| 模板:[报刊][拍立得][影]|  | [路线章:名人宅院(待集)]|
| 画幅:[3:4][1:1][9:16] |  | ┌─────┐┌─────┐┌─────┐ |
| ┌───────────────────┐ |  | │[24印]││[20印]││ 59  │ |
| │ ISSUE 01 · 东城卷 │ |  | │ 缩图 ││ 缩图 ││待打 │ |
| │  [本地照片拼贴框]  │ |  | └─────┘└─────┘└─────┘ |
| │  “海棠风吹旧砖瓦”  │ |  | [📷 拍照打卡盖章]     |
| │  ━━ 迷你路线轨迹 ━ │ |  | (提醒:勿拍住户与学生) |
| └───────────────────┘ |  | [🖼 导出集章海报长图] |
| [复制文案] [保存/分享]|  | 注:App原创非官方实体章|
+-----------------------+  +-----------------------+
| 地图 讲解  3D  手记 印 |  | 地图 讲解  3D  手记 印 |
+-----------------------+  +-----------------------+
```

---

## 4. 关键视觉与交互规范

1. **俯视简约地图投影与避让**：在 `lat0 = 39.917°N` 处按 `1°经度 ≈ 85,200 m`、`1°纬度 ≈ 111,030 m` 投影仅 **8 个有坐标点位**（`osm_node`/`osm_centroid`）；`55/53/51` 与 `24/22/20` 密集簇错层引线避让；7 个 `range_pending` 点位落入底部「区间索引条」，**绝不伪造坐标**。
2. **体素 3D 沙盘协议与降级**：WebView 加载本地 `assets/web3d/index.html`；使用 `InstancedMesh` 控制渲染批次；`onError` 或 WebGL 不可用时发送 `fallback2D` 切换 **2.5D 等距矢量切片**。按 8 个 OSM 节点或面中心相对布设，3D 与降级视图常驻「示意沙盘 · 非测绘复原」。模型绑定、清单、桥接方向与 RN 独立兜底见[体素资产契约](voxel-assets.md)。
3. **社交媒体传播模板规格**：输出宽度统一 `1080 px`（`3:4` = `1080×1440`、`1:1` = `1080×1080`、`9:16` = `1080×1920`），采用安全边距留白避免小红书/朋友圈裁切，预留底栏署名但不伪造网址/二维码。
4. **电子印章与拍照合规**：印章以 `react-native-svg` 绘制（朱红/靛青/赭石/松墨四色），附时间戳与缩略图预览；点击拍照前弹窗提醒「勿对准住户正门与小学生拍摄」，所有照片仅存本地沙盒。
