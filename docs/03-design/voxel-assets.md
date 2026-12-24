# 体素资产契约 · FUNC-VOXEL-01

[ADR-004 推荐方案](../01-research/adr-004-voxel-assets.md)的工程附录。现行 13 点安卓内嵌包（`1,397,405` B，含东段街景与安卓交互桥接）、桌面预览差异与校验范围见[静态资产管理](../06-summary-defense/static-assets.md)与[会话 018](../04-process/session-logs/018-day4-web3d-restore-camera-fix-and-apk.md)。

*历史记录（2026-12-22 初期 10 点集成）*：早期 `app/` 接入原生 `ShijiaVoxelWebViewManager.kt` + `VoxelView.tsx` + `VoxelFallback2D` 自动降级（拦截外网请求、8 秒超时回退），后续已于 2026-12-23 扩至 `verified` **13 点**并合入横屏切换、实时罗盘、多指加速与拍照命中校验；**`x86_64` 安卓模拟器运行态帧率、触控与内存仍待实测验收**。现有[胡同秋色](../../experiments/voxel-hutong/index.html)为独立桌面实验页，不作安卓验收依据；原仓库根 Day 2 体素报告已归档至 [day2-voxel-delivery-report.md](archive/day2-voxel-delivery-report.md)。

## 秋景与无汽车通行要求（已确认）

- 全街、支路、院落与独立取景统一为秋季。树冠以金黄、明黄为主，少量留绿。银杏全黄，其他树种每六簇保留一簇绿色，细叶随所属叶簇配色。花箱与绿篱可保留绿色。
- 即使参考照片中有停车，也不得生成汽车模型、停车配景或汽车对应的碰撞体、隐形障碍和寻路占位。自行车、路灯等街边设施可保留。
- 重建后运行 `node scripts/preview-test.cjs`，检查展开后的实例和树冠材质，并复核主巷、丁字路口、幼儿园门前的步行与俯视画面。同步更新离线网页和取景图。

## 一次修改应落在哪里

| 需要修改 | 权威输入（规划路径相对仓库根） | 边界 |
|---|---|---|
| 建筑尺寸、构件组合 | `assets/voxel/models/<assetId>/model.json` | 局部几何与材质键，禁止写相机、经纬度或页面逻辑 |
| 来源与使用范围 | 同目录 `meta.json` | 记录参考编号、来源、使用权限状态、推断部分、版本和适用范围。未知项明示，未核准内容不进入发布清单 |
| 多处共用的瓦、墙、树 | `assets/voxel/components/<id>.json` | 首次复用再抽取，构件只含几何，不递归引用 |
| 全局配色 | `assets/voxel/palettes/<id>.json` | 材质键映射到 sRGB 色值。青灰墙、黛蓝瓦、朱门、青绿彩绘和暖金为实验风格参考 |
| 物件摆放与镜头 | `assets/voxel/scenes/shijia-hutong.json` | 维护实例、相机和调色板引用。地点数据由 RN 注入 |
| 地点身份、位置及关联 | [采集表](../01-research/poi-data-sheet.md) → `seed.sql` → `DataRepository` | 复用 [8 表契约](design-spec.md) 的 `pois.voxel_asset_id`，允许 NULL。SQLite 不存二进制模型、资源路径或场景副本 |
| 加载、交互与资源释放 | RN 工程内 `src/web3d/` 与 `VoxelBridge` | 所有建筑共享一个渲染入口。Android 包内入口为 `assets/web3d/index.html` |

## 标识与空间约定

- `assetId` 是稳定的模型键，`instanceId` 是场景内唯一的摆放键，`poiId` 是现有 `pois.id`。多个实例可以引用同一模型。点击通过实例查地点，不能用模型键反查唯一地点。
- `schemaVersion` 表示文件结构版本，`revision` 表示资产内容修订。改色或修形保留 ID，替换身份使用新 ID 并同批迁移所有引用。不得复用已退役 ID。
- 推荐右手系，+X 向东、+Y 向上、+Z 向南，模型正面朝 +Z，原点取建筑底面中心。1 单位为 1 场景米，尺寸为示意估算。方块中心与尺寸按 XYZ 排列，先统一缩放，再绕 Y 轴按右手规则旋转（度），最后平移。导入实验时先去除原街景偏移。
- 地标实例只存 `poiId`、朝向和缩放。RN 按该 POI 的 `voxel_asset_id` 解析模型，按地图同源投影生成位置，东向对应 X、北向对应负 Z。无模型用通用标记。装饰实例只用 `assetId` 和局部位姿，不可进入地点计数、路线或点击详情。
- **2026-12-23 位置基准更新（已确认）**：因本项目现阶段暂不接入实际底图或实测导航地图，展示点位的相对位置、侧别与西→东街序**统一以体素模型地图中的位置为准**；无 OSM 实测坐标的点位（`range_pending`）在数据库中仍保持 `lat/lng = NULL`，禁止补造真实经纬度。
- 依[坐标规范](../01-research/geospatial-guidelines.md)仅对有有效坐标的 `osm_node` 和 `osm_centroid` 记录真实经纬度参考。面中心不能当作入口。`range_pending` 在体素模型和示意地图中按相对位置排布，仍须标注「示意沙盘 · 非测绘复原」。

### 最小示例

以下片段只演示一块墙的复用，无真实地点含义。场景引用的示例调色板需定义 `brick`。

```json
{
  "schemaVersion": 1,
  "assetId": "demo-wall",
  "revision": 1,
  "boxes": [
    {"center": [0, 0.5, 0], "size": [2, 1, 0.3], "material": "brick"}
  ]
}
```

```json
{
  "schemaVersion": 1,
  "paletteId": "demo-autumn",
  "instances": [
    {"instanceId": "wall-west", "assetId": "demo-wall", "position": [-2, 0, 0], "yawDeg": 0, "scale": 1},
    {"instanceId": "wall-east", "assetId": "demo-wall", "position": [2, 0, 0], "yawDeg": 0, "scale": 1}
  ]
}
```

## 从源数据到离线包

1. **校验输入。** 核对结构版本、ID 唯一性、三元数组及有限数值、正尺寸和缩放、材质与模型引用。地标和装饰字段互斥。拒绝未知 POI、未批准发布的资产、外部 URL、绝对路径及越界路径。程序化生成使用固定种子，审查导出的几何与参考图差异。
2. **生成发布清单。** 从场景和可用 POI 解析依赖，仅打包可达资源。清单记录格式版本、场景、资产 ID、修订、运行格式、相对路径和内容摘要。摘要覆盖构件与调色板变化。每个资产只选一份运行表示，构建时核验文件和摘要。提交源数据及可复建配置，临时导出留在构建目录。原照片、编辑器、实验页和预览图默认不随包。
3. **保持可追溯。** 运行时按清单加载本地资源，禁止网络回源。实例化绘制保留批次内实例索引到场景实例的映射。若采用 GLB，保留可点选节点或独立拾取区域，禁止合并后丢失地标边界。按资产共享几何与材质，退出时停止渲染、解绑事件并释放不再使用的资源。
4. **原子更新。** 资产与场景改动一并复核，重新生成清单并检查差异。删除前检查场景、构件和种子引用。回退时从同一 Git 版本重建场景、清单和模型，保留用户数据。

## 运行失败时如何处理

| 情况 | 处理 |
|---|---|
| 单个模型丢失或损坏 | 该地标改用通用标记，保留地点联动。缺失装饰直接跳过，记录资产 ID |
| 清单不兼容、入口加载失败、上下文丢失或性能不达标 | RN 切到独立 Canvas/SVG 等距视图，使用同一批 POI，不能依赖故障 WebView 回传成功 |
| 无坐标、未知或失效 ID | 无坐标走列表。未知 ID 拒绝跳转并记录原因，禁止默认打开其他地点 |

WebView → RN 使用 `selectPoi(poiId)`、`fallback2D(reason)`，RN → WebView 使用 `focusPoi(poiId)`、`resetCamera()`。按方向、消息类型和当前 POI 白名单验证。详情由 RN 打开，文字讲稿始终可用。两种视图均常驻「示意沙盘 · 非测绘复原」。

### `VoxelView` 位置直入与交互上层契约（2026-12-22 晚更新）

- 首页与体素世界之间**同步东西位置**（`startProgress` / `onProgress`，`0` = 西口、`1` = 东口），按 [ADR-009](../01-research/adr-009-bidirectional-free-roam.md) 支持西↔东沿街自由前后移动（两端停住不越界、不循环），来回切换保存位置，**不吸附建筑、不固定西口、不经过 2.5D 选站页**；已移除右上角手动 `2.5D` 切换按钮，仅加载/渲染失败或 8s 超时自动降级为 2.5D 等距视图。
- 2026-12-23 交互更新：新增 `heading`（`headingDeg`）桥接消息驱动右上角实时方向罗盘（点击回正朝东）；摇杆尺寸/位置与首页同步并在「向东前行 →」上方提供「加速」开关（`#speed-pad`）；`_emitNearby` 仅在镜头面向目标建筑时触发（进入约 ±50°、保持约 ±60°）；新增横屏体验切换（进入默认弹窗「横屏体验更佳」且可勾选不再弹出，退出自动恢复竖屏），横屏下「图鉴/手记」移至与返回键同行、「拍照」居中于左栏顶部工具与摇杆之间，摇杆与右侧「加速 / 向东前行 →」放大内移，且加速按钮改为 `pointerdown` 并对镜头拖拽/摇杆/东行隔离 `pointerId`（`039f1d0..c6467dd`）。
- 现有 `VoxelView` props（均已实现并完成接线）：`spotId: string`、`onClose: () => void`、`onSelectSpot?: (spotId: string) => void`、`startProgress?: number`、`onProgress?: (progress: number) => void`、`isLandscape?: boolean`、`onToggleOrientation?: () => void`。
- **已接线交互与拍照契约 props**：
  - `onNearbyChange?: (id: string | null) => void`：当用户靠近带有体素模型的 verified 建筑时通知上层当前附近点位 ID（无则 `null`），上层据此提供简洁的「查看介绍」与「播放讲解 ↔ 停止讲解」（已按 [ADR-010](../01-research/adr-010-offline-ai-narration.md) 接入离线随包 AI 语音 M4A 播放，绝不调用系统 TTS，异常降级为文字讲解稿）。
  - `captureRequest?: number`：递增触发一次体素画布真实截图拍照。
  - `onCapture?: (result: { uri: string; poiId: string | null; reason?: string }) => void`：回传真实成片 URI、命中的 verified `poiId`（未命中为 `null`）及未命中原因 `reason`；上层预览真实成片、支持写入手记，**仅当 `poiId` 命中目标核验点位时才允许确认打卡**，未命中时显示 `reason`。
- **体素 HUD 规范**：游戏化简洁，外层使用 `pointerEvents="box-none"` 不可挡手势，**无左右彩条提示**，保持手记、图鉴、拍照/打卡入口直达；从体素内打开手记/图鉴/详情返回后保留当前位置，共享同一份 SQLite 进度；体素内图鉴/详情等所有打卡入口均不可绕过拍照验证（普通地图保留原功能）。

## 交接顺序

R3 交付独立模型、配色和来源说明，R2 汇总场景清单与桥接，按[三人分工](../02-plan/task-allocation.md)复核 POI。先以一处示例跑通离线加载、选取和降级，再扩展廊道。按[阶段检查](../04-process/quality-gates.md)和 [IT-09](../04-process/tests/integration-test-day3.md)留证。

### 20 号院北门（FUNC-VOXEL-01）

按用户提供的地图及自西向东街景校正[20 号院运行时模型](../../src/web3d/courtyard20.js)。朝南看，右为西侧灰梁红楼，左为东侧棕楼，中间留通道。沿街保留瓦房、平房与红门。原始截图仅作观察参考。红楼四层、棕楼五层为示意，遮挡部分、开间、进深及后院布局未经测绘，不由院号推定楼号。

离线 Chrome 运行 node scripts/preview-test.cjs 通过（209012 个方块，页面错误 0），复核[西段](../../qa-renders/red20.jpg)、[北门](../../qa-renders/entry20.jpg)和[飞行视角](../../qa-renders/gate-20.jpg)。安卓内置 HTML 与网页预览 SHA-256 一致，本次未做模拟器验收。

### 20 号院对街（FUNC-VOXEL-01）

依据用户提供的三张街景，在[街景模型](../../src/web3d/middle.js)中替换路北两段通用平房。面北由西向东为[单扇红门与铁窗](../../qa-renders/westRow20.jpg)、[行道树与双排灯笼杆](../../qa-renders/row20.jpg)、[双灯笼院门](../../qa-renders/north20.jpg)。沿用全街秋景，尺寸和位置为示意，不推定门牌，不新增点位。离线 Chrome 预览回归通过（209718 个方块，页面错误 0），安卓内置 HTML 与预览哈希一致，未进行安卓模拟器验收。

### 20 号向东至 27 号（FUNC-VOXEL-01）

按用户提供的街景与正面近照制作[沿街模型](../../src/web3d/eastTo27.js)。从[20 号向东](../../qa-renders/eastTo27.jpg)依次经过白框门窗、小红门、[灰色车库](../../qa-renders/garage27.jpg)、三扇高窗及[27 号门楼](../../qa-renders/gate27.jpg)。门牌仅作街景标识，不增加图鉴、打卡或历史陈述。

同站位[朝北](../../qa-renders/north27.jpg)和[朝南](../../qa-renders/south27.jpg)对应图 4、5。图 4 的[东侧衔接](../../qa-renders/corner27.jpg)按邻房向街面凸出 1.27 个场景米建模，侧墙设表箱，墙角设带顶护栏。相对位置、进深、彩画均为示意，未经测绘。

离线 Chrome 运行 [preview-test.cjs](../../scripts/preview-test.cjs) 通过，检查了相邻墙面进深差和通用房屋重复，212062 个方块，页面错误 0。安卓内置 HTML 与网页预览 SHA-256 一致，未进行模拟器验收。

### 27 号向东至 23 号（FUNC-VOXEL-01）

[两侧立面](../../src/web3d/eastTo23.js)按用户提供的十张图衔接。[从 27 号向东](../../qa-renders/eastTo23.jpg)经过绿格窗、[小门与旧铁门](../../qa-renders/oldDoor.jpg)、[社区橱窗](../../qa-renders/boards23.jpg)和灯笼杆。图 8、9 是不同年份的[同一座 23 号门楼](../../qa-renders/gate23.jpg)，门漆和墙面按图 8，砖雕、门钹和石墩参考图 9。图 10 为[对街南侧](../../qa-renders/south23.jpg)。街宽、间距与构件均为示意，省略临停车辆，不新增 POI 或人物史实。

离线 Chrome 运行 [preview-test.cjs](../../scripts/preview-test.cjs) 通过，替换区检查未发现重复通用房屋及道具，214477 个方块，页面错误 0。安卓内置页面和预览 HTML 的 SHA-256 一致，未做安卓模拟器验收。

### 23 号向东至东单大队（FUNC-VOXEL-01）

[街段模型](../../src/web3d/trafficStreet.js)依用户街景相对顺序布置。[由 23 号向东](../../qa-renders/trafficEast.jpg)经过宣传栏与[社区警务工作室](../../qa-renders/communityGate.jpg)，南侧小红门东边保留[巷口](../../qa-renders/trafficLane.jpg)。恢复宣传栏段原宽。楼层、间距和牌面为示意，不新增 POI，省略临停车辆。

[俯视关系](../../qa-renders/trafficPlan.jpg)参考用户两张地图的相对比例。项目 OSM 快照无该楼轮廓。取楼体 18 × 10 场景米，楼西墙在南侧巷口中心以东约 6.24 场景米。列数、尺寸和位置均为视觉估算。为留出东门空间，11 号示意位置由 X=548 调至 557，未写入实测坐标或改变 POI 身份。

[办公大厅](../../qa-renders/trafficHall.jpg)银色卷帘门中心比对街彩绘院门偏西 0.48 个场景米，雨棚、台阶与标牌随门西移。四层沿街窗户按九列上下对齐，列中心距 2 个场景米，首层第七列卷帘门帘面与单窗同宽（1.12 个场景米），[南侧车库](../../qa-renders/trafficGarage.jpg)紧邻彩绘院门西侧，图 7、8 为同一车库。按图 9 [向西回看](../../qa-renders/trafficWest.jpg)。按补图在北侧卷帘门与东单大队灰蓝门之间保留[两扇独立网窗](../../qa-renders/trafficWindows.jpg)、落水管及表箱，灰蓝门正对[南侧平房红门](../../qa-renders/trafficWicket.jpg)。

离线 Chrome 运行 [preview-test.cjs](../../scripts/preview-test.cjs) 通过，检查两窗数量、两组门相对位置、车库方向、巷口宽度和通用模型重叠。补图调整后复核四层窗轴，214881 个方块，页面错误 0。安卓内置 HTML 与预览 SHA-256 一致，未进行模拟器验收。
东单大队东门柱与 11 号西墙间补灰砖短墙和瓦帽。[正面](../../qa-renders/trafficJoin.jpg)和[斜侧](../../qa-renders/trafficAngle.jpg)均未见穿透空隙。离线 Chrome 复测 214926 个方块，接缝覆盖检查通过，页面错误 0。

### 东单大队以东街景（FUNC-VOXEL-01）

按用户八张参考图，前四张沿街[向东](../../qa-renders/dongdanEast.jpg)经过[灰墙小院](../../qa-renders/dongdanWalk.jpg)，后四张按同一站位环视，北侧[双灯笼门楼](../../qa-renders/dongdanGate.jpg)以东依次为[窄院口、红墙彩檐和浅色楼房](../../qa-renders/dongdanLane.jpg)，南侧为[窗罩和红门](../../qa-renders/dongdanSouth.jpg)。沿用 11 号及南侧巷口的示意位置，保留秋景，省略临停车，不据小地图增设 POI。尺寸与遮挡处为推断。

离线 Chrome 预览测试通过，213323 个方块，页面错误 0。检查南侧巷口净宽、门楼双灯笼和通用资产重叠，安卓内置 HTML 与预览 SHA-256 一致。未进行安卓模拟器验收。

补图修订（FUNC-VOXEL-01）。[正面](../../qa-renders/dongdanPair.jpg)及[东行斜视](../../qa-renders/dongdanApproach.jpg)展示外翻绿门、菱格亮窗与右扇内开的红门。该段院门、檐板及红墙沿用同一底色 #792326，灯笼保留暖红。门牌和店名仅作图中可见装饰，未新增 POI 或采信字幕史实。离线 Chrome 复测 213887 个方块，页面错误 0，安卓与预览 HTML 哈希一致，未做模拟器验收。
门楼细化（FUNC-VOXEL-01）。保持暗朱红及开间，细化同色门板压边、圆铜环、亮窗边框、门簪和金线短穗灯笼。正面与东行斜视复核完成，离线 Chrome 预览通过，214007 个方块，页面错误 0。安卓内置 HTML 与预览哈希一致，未做模拟器验收。
门楼局部对比度（FUNC-VOXEL-01）。保留暗朱红底漆，给红绿门板压边增加亮边与暗槽，压暗门洞内壁，提亮铜环和门牌。正面与东行斜视已复核，离线 Chrome 预览通过，214029 个方块，页面错误 0。安卓内置 HTML 与预览哈希一致，未做模拟器验收。
门板调色（FUNC-VOXEL-01）。将整圈亮边改成上沿和左侧的同色系细高光，减淡暗槽及门牌金色。正面、东行斜视已复核，离线 Chrome 通过，214021 个方块，页面错误 0，安卓内置 HTML 与预览哈希一致，未做模拟器验收。
