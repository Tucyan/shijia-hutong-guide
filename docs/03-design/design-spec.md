# 系统设计说明书（`DOC-02` · 预算 4 页 A4 · Day 1 交付物 3 & 4）

> **状态**：设计基线稿（对应已确认的 **史家胡同 + 方案 B：`React + TypeScript + Vite + Node.js API + SQLite`**，详见 [ADR-002](../01-research/adr-002-react-ts-node-sqlite.md)）。已吸纳首轮只读 Review（`b88259b`）全部 P0/P1 与主要 P2 建议。  
> **提交规范**：对应指导书 `5.1` 第 2 项（2–4 页 A4：系统架构简图、数据库/数据结构、核心界面原型）。

---

## 1. 系统架构简图（前后端分离 · 真实 SQLite）

```mermaid
flowchart TB
    subgraph Client["前端层（client/ · React + TypeScript + Vite）"]
        V1["1. 胡同概览视图"]
        V2["2. POI 列表视图"]
        V3["3. POI 详情与灯箱视图"]
        V4["4. 推荐路线与 SVG 导览图视图"]
        V5["5. 搜索与我的收藏视图"]
        API_C["apiClient（类型化 fetch + 只读快照降级）"]
        ASSETS["本地 SVG 门楼示意图 & CC/PD 核验图片"]
    end

    subgraph Server["后端层（server/ · Node.js + TypeScript REST API）"]
        RT["极简路由层（/api/hutong · /pois · /routes · /marks · /health）"]
        SVC["业务服务层（查询/校验/错误处理）"]
        REPO["数据访问层（Repository · 参数化 SQL）"]
    end

    subgraph DB["数据层（server/db/ · SQLite）"]
        SQL["schema.sql + seed.sql（Git 单一事实源）"]
        SQLITE["shijia.db（本地 SQLite 文件）"]
    end

    V1 & V2 & V3 & V4 & V5 --> API_C
    V2 & V3 --> ASSETS
    API_C -- "HTTP JSON (127.0.0.1)" --> RT
    RT --> SVC --> REPO --> SQLITE
    SQL -- "npm run db:seed（幂等初始化）" --> SQLITE
```

- **部署与运行**：开发态 Vite 代理 `/api` 至 Node 后端；交付态 `vite build` 静态产物由 Node 同源托管（`127.0.0.1:3000`），通过 `start.bat` / `start.ps1` 一键启动；API 临时中断时降级为只读快照（`EXT-03`，范围紧张可裁剪）。
- **规划工程目录（Day 2 获授权后创建）**：`client/`、`server/`（含 `db/schema.sql`、`db/seed.sql`）、`scripts/`。

---

## 2. 数据库设计（SQLite：**4 张核心表 + 1 张扩展表 = 共 5 张物理表**）

> 回应 Review P1：统一口径为「**4 张核心业务表**（`hutongs`、`pois`、`routes`、`route_stops`）+ **1 张扩展表**（`user_marks`，支撑 `EXT-01`），共 **5 张物理表**」。  
> 回应 Review P1：将 `verified_status` 拆分为 `fact_status` / `access_status` / `coord_status` 三维度，并新增 `last_verified_date`；明确区分 `osm_node` / `osm_centroid` / `range_pending`。

```sql
-- 核心表 1：胡同主信息（hutongs）
CREATE TABLE IF NOT EXISTS hutongs (
  id TEXT PRIMARY KEY,                 -- 'H01'
  name TEXT NOT NULL,                  -- '史家胡同'
  english_name TEXT NOT NULL,
  district TEXT NOT NULL,
  subdistrict TEXT NOT NULL,
  length_official_m REAL NOT NULL CHECK (length_official_m > 0),
  length_osm_m REAL NOT NULL CHECK (length_osm_m > 0),
  numbering_rule TEXT NOT NULL,        -- '东起西止、路北单号、路南双号'
  origin_note TEXT NOT NULL,
  bounds_json TEXT NOT NULL CHECK (json_valid(bounds_json) = 1),
  transit_json TEXT NOT NULL CHECK (json_valid(transit_json) = 1),
  etiquette_json TEXT NOT NULL CHECK (json_valid(etiquette_json) = 1),
  sound_themes_json TEXT NOT NULL CHECK (json_valid(sound_themes_json) = 1),
  last_verified_date TEXT NOT NULL CHECK (last_verified_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]')
);

-- 核心表 2：景点 POI（pois，Day 3 ≥8，Day 4 ≥10，规划录入 15 条）
CREATE TABLE IF NOT EXISTS pois (
  id TEXT PRIMARY KEY,                 -- 'H01-P001' .. 'H01-P015'
  hutong_id TEXT NOT NULL REFERENCES hutongs(id),
  name TEXT NOT NULL,
  aliases_json TEXT NOT NULL CHECK (json_valid(aliases_json) = 1),
  house_number TEXT NOT NULL,
  old_house_number TEXT,
  side TEXT NOT NULL CHECK (side IN ('north','south')),
  category TEXT NOT NULL,              -- museum/heritage/residence/education/theatre/renewal/hotel
  lat REAL,                            -- WGS-84；range_pending 时强制 NULL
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
  correction_note TEXT,                -- 非必要历史争议/纠偏隔离区
  fact_status TEXT NOT NULL CHECK (fact_status IN ('verified','partial','conflict')),
  source_ids_json TEXT NOT NULL CHECK (json_valid(source_ids_json) = 1),
  image_path TEXT,
  image_kind TEXT NOT NULL CHECK (image_kind IN ('photo','schematic_svg')),
  fallback_svg_id TEXT NOT NULL,
  image_credit TEXT,
  license_status TEXT NOT NULL,
  last_verified_date TEXT NOT NULL CHECK (last_verified_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  CHECK (
    (coord_status = 'range_pending' AND lat IS NULL AND lng IS NULL AND x_from_west_m IS NULL AND y_from_west_m IS NULL)
    OR
    (coord_status IN ('osm_node','osm_centroid') AND lat IS NOT NULL AND lng IS NOT NULL AND lat BETWEEN -90 AND 90 AND lng BETWEEN -180 AND 180)
  )
);

-- 核心表 3：推荐路线（routes，2 条；逐段距离未实测前可存 NULL）
CREATE TABLE IF NOT EXISTS routes (
  id TEXT PRIMARY KEY,                 -- 'R01' / 'R02'
  hutong_id TEXT NOT NULL REFERENCES hutongs(id),
  title TEXT NOT NULL,
  theme TEXT NOT NULL,
  distance_m REAL CHECK (distance_m IS NULL OR distance_m >= 0),
  estimated_walk_min INTEGER CHECK (estimated_walk_min IS NULL OR estimated_walk_min >= 0),
  estimated_visit_min INTEGER CHECK (estimated_visit_min IS NULL OR estimated_visit_min >= 0),
  highlight_note TEXT NOT NULL
);

-- 核心表 4：路线站点关联（route_stops；沿途微花园解说写入 tip 字段，不建伪 POI）
CREATE TABLE IF NOT EXISTS route_stops (
  route_id TEXT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  stop_order INTEGER NOT NULL CHECK (stop_order > 0),
  poi_id TEXT NOT NULL REFERENCES pois(id),
  tip TEXT,
  PRIMARY KEY (route_id, stop_order)
);

-- 扩展表 5：用户收藏、打卡与随手笔记（user_marks · EXT-01）
CREATE TABLE IF NOT EXISTS user_marks (
  poi_id TEXT PRIMARY KEY REFERENCES pois(id) ON DELETE CASCADE,
  is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0,1)),
  is_visited INTEGER NOT NULL DEFAULT 0 CHECK (is_visited IN (0,1)),
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL CHECK (updated_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*')
);
```

### 极简 REST API 契约（参数化 SQL，防注入）

| 方法与路径 | 说明 | 核心参数 / 返回 |
|---|---|---|
| `GET /api/health` | 健康检查与数据库连通状态 | `{ ok, dbReady, poiCount }` |
| `GET /api/hutong` | 获取史家胡同概览主信息 | `HutongDTO` |
| `GET /api/pois` | 列表、筛选与关键词搜索（`FUNC-CORE-02/04`） | `?q=&category=&access=&factStatus=` → `PoiSummaryDTO[]` |
| `GET /api/pois/:id` | 获取单个 POI 详情及关联路线上下站 | `PoiDetailDTO`（不存在返回 `404`） |
| `GET /api/routes` | 获取全部推荐路线及有序站点 | `RouteDTO[]`（路线 B 严格西→东：`45→41→24→22→20→11`） |
| `GET /api/marks` | 获取全部收藏/已探访/笔记 | `UserMarkDTO[]` |
| `PUT /api/marks/:poiId` | 新增/更新收藏、打卡或短笔记（`EXT-01`） | `{ isFavorite, isVisited, note }` → `UserMarkDTO` |

---

## 3. 五个核心界面原型草图（Day 1 交付物 4 · 线框图）

[打开五屏 HTML 交互草图](day1-prototype.html)（`FUNC-CORE-01` 至 `04`、`FUNC-UX-01/02`）。下载单个 HTML 文件，用浏览器离线打开。通过导航切换五个界面，页脚可打印五张 A4 横向草图。打印版仅选取部分列表项，供课堂展示，不并入正式说明书页数。

草图使用 Day 1 [采集表](../01-research/poi-data-sheet.md)快照与通用门楼示意图，收藏、探访和笔记只在当前页面会话中保留。尚未连接 API 或 SQLite，示意图不计入完整 POI 图片验收。

统一视觉语言：**京味青灰砖瓦 + 朱漆门红 + 宣纸米白**；桌面端顶部导航 / 移动端 390px 底部 Tab，右上角显示 API 在线或离线快照状态及探索进度。

### 界面 1：胡同概览页（`/`）
```text
+---------------------------------------------------------------+
| 史家胡同 · 数字文化导览     [概览] [景点] [路线] [搜索] [收藏] [● DB已连接] |
+---------------------------------------------------------------+
| [Hero 矢量门楼长卷 / 核验实拍西口图 + CC BY-SA 4.0 署名]         |
|  一条史家胡同 · 半部中国近代史          东城区 · 726m(OSM 745.5m) |
|  [开始路线导览]   [浏览 15 处院落]        [探索进度: 0 / 15]      |
+---------------------------------------------------------------+
| [KPI: 15处院落] [2条主题路线] [2门牌点+6面中心] [1座免费博物馆]   |
+---------------------------------------------------------------+
| 【历史脉络】2022名录元代2处之一 · 1560记载 · 2017人居奖           |
| 【交通接驳】灯市口A口约93–180m(口径注明) · 东四C口~662m           |
| 【活态礼仪】⚠ 24号无午休/16:20止入/周一闭馆 · 静音 · 避小学高峰   |
+---------------------------------------------------------------+
```

### 界面 2：POI 列表页（`/pois`）
```text
+---------------------------------------------------------------+
| 景点列表 (共 15 处)   [全部] [可入内] [仅外观] [市保/历史建筑] [冲突待考] |
+---------------------------------------------------------------+
| +----------------------+  +----------------------+  +-------+ |
| | [SVG示意图·非实拍]   |  | [SVG示意图·非实拍]   |  |  ...  | |
| | 24号 · 史家胡同博物馆|  | 20号(旧56) · 人艺大院|  |       | |
| | [免费开放] [☆收藏]   |  | [仅外观] [事实已核]  |  |       | |
| +----------------------+  +----------------------+  +-------+ |
+---------------------------------------------------------------+
```

### 界面 3：POI 详情与灯箱页（`/pois/:id`）
```text
+---------------------------------------------------------------+
| ← 返回列表                                    [☆ 收藏] [✓ 已探访] |
+---------------------------------------------------------------+
| [ 实拍图或原创 SVG 门楼示意图（角标标明：示意图/CC BY-SA 署名）  ] |
| 史家胡同博物馆（24号 · 旧甲54号 · 路南）                          |
| 维度标签: [事实:已核] [规则:已核(2025-26)] [坐标:门牌点] [2026-12-21] |
| ------------------------------------------------------------- |
| 历史沿革 · 建筑特点 · 展厅亮点(8展厅 / 130院落沙盘 / 70+声音)    |
| 现运营方: 朝阳门街道 + 北京住总集团（2023年底起）                  |
| ------------------------------------------------------------- |
| [我的随手笔记输入框 → PUT /api/marks/:poiId 写入 SQLite]         |
| [← 上一站]                 [在路线图中定位]               [下一站 →] |
+---------------------------------------------------------------+
```

### 界面 4：推荐路线与内联 SVG 比例导览图（`/routes`）
```text
+---------------------------------------------------------------+
| [路线 A: 近代史·名人宅院(西→东)]  [路线 B: 文学戏剧·声音更新(西→东)] |
| 路线 B: 45号 → 41号 → 24号(微花园tip) → 22号 → 20号 → 11号        |
+---------------------------------------------------------------+
| [ 交互式内联 SVG 比例导览图（39.917°N 等距投影 · 北↑ · 比例尺）] |
|   西口    [59] [55] [53] [51]  路北(单号)            东口       |
|  ==========●====●====●====●=========================●========= |
|  (引线避让)      ●[42]    ●[24] ●[22] ●[20]          (朝阳门南) |
|   * 邻近点(55/53/51、24/22/20)使用错层引线避让，移动端支持点击列表联动 |
|   * 7 个 range_pending 门牌放入底部「区间索引条」，绝不伪造坐标     |
+---------------------------------------------------------------+
| 站点列表: ① 45号 → ② 41号 → ③ 24号（含微花园沿途解说）→ ...        |
+---------------------------------------------------------------+
```

### 界面 5：搜索与我的收藏页（`/search`）
```text
+---------------------------------------------------------------+
| [ 🔍 输入名称 / 门牌 / 人物（如 人艺、荣毅仁、24号）     ] [清空] |
| 筛选: [全部结果]  [☆ 我的收藏 (2)]  [✓ 已探访 (1)]              |
+---------------------------------------------------------------+
| 找到 2 条匹配结果（来自 SQLite 参数化查询）:                     |
|  - 20号（旧56号）北京人艺发祥地大院   [仅外观]  [查看详情 →]    |
|  - 24号 史家胡同博物馆（含人艺展厅）  [免费开放] [查看详情 →]   |
| (空态示例: 未找到匹配院落 → 提供“清空条件”与热门关键词推荐按钮)   |
+---------------------------------------------------------------+
```

## 4. 关键 SVG 比例投影与标签避让规范（回应 Review P2）

- 在 `lat0 = 39.917°N` 处，1° 经度约 `85,200 m`，1° 纬度约 `111,030 m`。
- 仅对 `coord_status IN ('osm_node','osm_centroid')` 的 **8 个点位**投影至 `viewBox="0 0 1000 320"`，保留北向标与 `100m` 比例尺。
- **标签碰撞避让**：`55/53/51`（横距 `21–29m`）和 `24/22/20`（横距 `13–35m`）两处密集簇采用**上下错层 + 斜引线标注**，避免文字重叠；移动端（`390px`）默认展示简短数字圆标（如 `24`），点击后在下方详情卡片同步高亮。
- **7 个 `range_pending` 门牌**在图下方以「东-西夹逼区间索引条」展示，不硬塞估算坐标。
