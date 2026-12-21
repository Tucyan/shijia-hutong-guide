# 系统设计说明书（`DOC-02` · 预算 4 页 A4 · Day 1 交付物 3 & 4）

> **状态**：设计基线稿（对应已确认的 **史家胡同 + 方案 B：`React + TypeScript + Vite + Node.js API + SQLite`**，详见 [ADR-002](../01-research/adr-002-react-ts-node-sqlite.md)）。  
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
        ASSETS["本地 SVG 门楼插画兜底 & 核验图片"]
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

- **部署与运行**：
  - 开发态（Day 2–3）：Vite dev server（代理 `/api` 至 Node 后端）+ Node API 服务；
  - 交付态（Day 4）：`client/` 执行 `vite build` 生成静态产物，由 Node 后端同源托管 `client/dist` 与 `/api/*`（单一端口 `127.0.0.1:3000`），通过 `start.bat` / `start.ps1` 一键启动；
  - **容错降级**：若演示时 API 临时中断，前端读取最近一次成功拉取的只读快照缓存并显示警示条（`EXT-03`）。
- **规划工程目录（Day 2 获授权后创建）**：
  - `client/`（`src/pages/`、`src/components/`、`src/api/`、`src/types/`、`public/assets/`）
  - `server/`（`src/routes/`、`src/services/`、`src/db/`、`db/schema.sql`、`db/seed.sql`）
  - `shared/`（可选：共享 TypeScript DTO 类型）
  - `scripts/`（启动与打包脚本：`start.bat`、`start.ps1`、`package.json`）

---

## 2. 数据库设计（SQLite 4 张核心表 + 1 张扩展表）

对应指导书要求“3–4 张核心数据表”与 `7.3`「完整方案：SQLite 数据库」。以纯文本 `schema.sql` + `seed.sql` 维护，确保 Git diff 可读。

```sql
-- 表 1：胡同主信息（hutongs）
CREATE TABLE IF NOT EXISTS hutongs (
  id TEXT PRIMARY KEY,                 -- 'H01'
  name TEXT NOT NULL,                  -- '史家胡同'
  english_name TEXT NOT NULL,
  district TEXT NOT NULL,
  subdistrict TEXT NOT NULL,
  length_official_m REAL NOT NULL,     -- 726
  length_osm_m REAL NOT NULL,          -- 745.5
  numbering_rule TEXT NOT NULL,        -- '东起西止、路北单号、路南双号'
  origin_note TEXT NOT NULL,
  bounds_json TEXT NOT NULL,           -- 西/东口 WGS-84 坐标
  transit_json TEXT NOT NULL,          -- 地铁出口与步行估算距离
  etiquette_json TEXT NOT NULL,        -- 文明游览礼仪列表
  sound_themes_json TEXT NOT NULL,     -- 声音博物馆主题标签
  last_verified_date TEXT NOT NULL     -- '2026-12-21'
);

-- 表 2：景点 POI（pois，Day 3 ≥8，Day 4 ≥10，规划录入 15 条）
CREATE TABLE IF NOT EXISTS pois (
  id TEXT PRIMARY KEY,                 -- 'H01-P001' .. 'H01-P015'
  hutong_id TEXT NOT NULL REFERENCES hutongs(id),
  name TEXT NOT NULL,
  aliases_json TEXT NOT NULL,          -- 支持别名/旧门牌/人物检索
  house_number TEXT NOT NULL,
  old_house_number TEXT,
  side TEXT NOT NULL CHECK (side IN ('north','south')),
  category TEXT NOT NULL,              -- museum/heritage/residence/education/theatre/renewal/hotel
  lat REAL,                            -- WGS-84，未知为 NULL（禁止编造）
  lng REAL,
  x_from_west_m REAL,
  y_from_west_m REAL,
  coord_precision TEXT NOT NULL,       -- 'osm_exact' / 'range_pending'
  protection_tier TEXT,
  access_type TEXT NOT NULL CHECK (access_type IN ('open_free','open_commercial','exterior_only','conflict_pending')),
  opening_note TEXT NOT NULL,
  summary TEXT NOT NULL,
  story TEXT NOT NULL,
  architecture TEXT,
  sound_tag TEXT,
  correction_note TEXT,                -- 门牌/史实纠偏或冲突透明说明
  verified_status TEXT NOT NULL CHECK (verified_status IN ('verified','partial','conflict')),
  source_ids_json TEXT NOT NULL,
  image_path TEXT,
  fallback_svg_id TEXT NOT NULL,
  image_credit TEXT,
  license_status TEXT NOT NULL
);

-- 表 3：推荐路线（routes）
CREATE TABLE IF NOT EXISTS routes (
  id TEXT PRIMARY KEY,                 -- 'R01' / 'R02'
  hutong_id TEXT NOT NULL REFERENCES hutongs(id),
  title TEXT NOT NULL,
  theme TEXT NOT NULL,
  distance_m REAL NOT NULL,
  estimated_walk_min INTEGER NOT NULL,
  estimated_visit_min INTEGER NOT NULL,
  highlight_note TEXT NOT NULL
);

-- 表 4：路线站点关联（route_stops）
CREATE TABLE IF NOT EXISTS route_stops (
  route_id TEXT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  stop_order INTEGER NOT NULL,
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
  updated_at TEXT NOT NULL
);
```

### 极简 REST API 契约（参数化 SQL，防注入）

| 方法与路径 | 说明 | 核心参数 / 返回 |
|---|---|---|
| `GET /api/health` | 健康检查与数据库连通状态 | `{ ok, dbReady, poiCount }` |
| `GET /api/hutong` | 获取史家胡同概览主信息 | `HutongDTO` |
| `GET /api/pois` | 列表、筛选与关键词搜索（`FUNC-CORE-02/04`） | `?q=&category=&access=&status=` → `PoiSummaryDTO[]` |
| `GET /api/pois/:id` | 获取单个 POI 详情及关联路线上下站 | `PoiDetailDTO`（不存在返回 `404`） |
| `GET /api/routes` | 获取全部推荐路线及有序站点 | `RouteDTO[]` |
| `GET /api/marks` | 获取全部收藏/已探访/笔记 | `UserMarkDTO[]` |
| `PUT /api/marks/:poiId` | 新增/更新收藏、打卡或短笔记（`EXT-01`） | `{ isFavorite, isVisited, note }` → `UserMarkDTO` |

---

## 3. 五个核心界面原型草图（Day 1 交付物 4 · 线框图）

统一视觉语言：**京味青灰砖瓦 + 朱漆门红 + 宣纸米白**；桌面端顶部导航 / 移动端 390px 底部 Tab，右上角显示 API 在线或离线快照状态及探索进度。

### 界面 1：胡同概览页（`/`）
```text
+---------------------------------------------------------------+
| 史家胡同 · 数字文化导览     [概览] [景点] [路线] [搜索] [收藏] [● DB已连接] |
+---------------------------------------------------------------+
| [Hero 矢量门楼长卷背景]                                         |
|  一条史家胡同 · 半部中国近代史          东城区 · 726m(OSM 745.5m) |
|  [开始路线导览]   [浏览 15 处院落]        [探索进度: 0 / 15]      |
+---------------------------------------------------------------+
| [KPI: 15处院落] [2条主题路线] [8处OSM点位] [1座免费博物馆]    |
+---------------------------------------------------------------+
| 【历史脉络】1560 记载 · 东四南历史文化街区 · 秦思源声音博物馆      |
| 【交通接驳】灯市口A口~108m | C口无障碍~250m | 东四C口~662m        |
| 【活态礼仪】⚠ 周一闭馆(24号) · 静音游览 · 避开59号小学高峰       |
+---------------------------------------------------------------+
```

### 界面 2：POI 列表页（`/pois`）
```text
+---------------------------------------------------------------+
| 景点列表 (共 15 处)   [全部] [可入内] [仅外观] [市保/历史建筑] [待核] |
+---------------------------------------------------------------+
| +----------------------+  +----------------------+  +-------+ |
| | [SVG门楼插画/核验图] |  | [SVG门楼插画/核验图] |  |  ...  | |
| | 24号 · 史家胡同博物馆|  | 20号(旧56) · 人艺大院|  |       | |
| | [免费开放] [☆收藏]   |  | [仅外观] [已核验]    |  |       | |
| +----------------------+  +----------------------+  +-------+ |
+---------------------------------------------------------------+
```

### 界面 3：POI 详情与灯箱页（`/pois/:id`）
```text
+---------------------------------------------------------------+
| ← 返回列表                                    [☆ 收藏] [✓ 已探访] |
+---------------------------------------------------------------+
| [ 大图 / SVG 门楼插画（点击弹出 <dialog> 放大灯箱 + 署名）      ] |
| 史家胡同博物馆（24号 · 旧甲54号 · 路南）                          |
| 标签: [博物馆] [免费开放] [已核验] [核验日: 2026-12-21]          |
| ------------------------------------------------------------- |
| 历史沿革 · 建筑特点 · 展厅亮点(8展厅 / 130院落沙盘 / 70+声音)    |
| 声景线索: [叫卖吆喝] [鸽哨] [竹竿打枣]                           |
| ⚠ 提示/考据: 午休时段与预约以「史家胡同博物馆」官方公众号为准     |
| ------------------------------------------------------------- |
| [我的随手笔记输入框 → PUT /api/marks/:poiId 写入 SQLite]         |
| [← 上一站]                 [在路线图中定位]               [下一站 →] |
+---------------------------------------------------------------+
```

### 界面 4：推荐路线与内联 SVG 比例导览图（`/routes`）
```text
+---------------------------------------------------------------+
| [路线 A: 半部近代史·名人宅院]  [路线 B: 文学戏剧·声音与更新]     |
| 估算: 8 站 · 步行约 15 分钟 / 含研学 60–90 分钟                  |
+---------------------------------------------------------------+
| [ 交互式内联 SVG 比例导览图（39.917°N 等距投影 · 北↑ · 比例尺）] |
|   西口(灯市口→)  [59] [55] [53] [51]  路北(单号)        东口   |
|  ===============●====●====●====●====================●======== |
|  (东四南大街)        ●[42]    ●[24] ●[22] ●[20]  (朝阳门南小街) |
|                    ↓支巷        路南(双号)    ↓西/东罗圈         |
|   * 无 OSM 精确坐标门牌放入底部「区间待拾取索引条」，绝不伪造位置 |
+---------------------------------------------------------------+
| 站点列表: ① 59号 → ② 55号 → ③ 53号 → ...（点击联动高亮并跳转）  |
+---------------------------------------------------------------+
```

### 界面 5：搜索与我的收藏页（`/search`）
```text
+---------------------------------------------------------------+
| [ 🔍 输入名称 / 门牌 / 人物（如 人艺、章士钊、24号）     ] [清空] |
| 筛选: [全部结果]  [☆ 我的收藏 (2)]  [✓ 已探访 (1)]              |
+---------------------------------------------------------------+
| 找到 2 条匹配结果（来自 SQLite 查询）:                          |
|  - 20号（旧56号）北京人艺发祥地大院   [仅外观]  [查看详情 →]    |
|  - 24号 史家胡同博物馆（含人艺展厅）  [免费开放] [查看详情 →]   |
| (空态示例: 未找到匹配院落 → 提供“清空条件”与热门关键词推荐按钮)   |
+---------------------------------------------------------------+
```

## 4. 关键 SVG 比例投影公式

在 `lat0 = 39.917°N` 处，1° 经度约 `85,200 m`，1° 纬度约 `111,030 m`。  
对已获取 WGS-84 精确坐标的 8 个院落按 `(x, y)` 线性映射至 SVG `viewBox="0 0 1000 320"`，并保留北向标与 `100m` 比例尺；**无精确坐标的 7 个门牌不硬塞假坐标**，在导览图下方提供「区间索引条」（注明东-西夹逼范围与北单南双方位侧）。
