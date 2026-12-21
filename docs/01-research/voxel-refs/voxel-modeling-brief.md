# AI 体素风格《史家胡同》建模参考规范与提示词包

> 对接工程契约：[docs/03-design/voxel-assets.md](../../03-design/voxel-assets.md) · [ADR-004](../adr-004-voxel-assets.md) · 实拍资产见 [README.md](README.md) · 真实比例底图见 [osm-layout-reference.png](osm-layout-reference.png)。

## 1. 空间基准与体素比例约定（先锁结构，再生成细节）

- **坐标系**：右手系，`+X` 向东、`+Y` 向上、`+Z` 向南（北向 = `-Z`）；单体模型正面朝 `+Z`，原点在底面中心。
- **街道尺度（OSM WGS-84 与 B站 `00:37` 墙牌一致）**：
  - 全长：官方约 `726m`（OSM 中心线 `745.5m`）；宽：约 **`7.4m`**（两侧人行带/门阶 + 沥青行车道 + 蓝线停车位）。
  - 推荐体素粒度：
    - **全街沙盘 / 缩略漫游**：`1 voxel = 0.5m`（或 `0.4m`），单进四合院约 `36×44×16` 体素；全街简化 corridor 可分 3–4 段拼装或仅高精建 6–8 处地标。
    - **英雄地标近景单体（如 24 号 / 55 号 / 45 号 / 11 号 / 59 号）**：`1 voxel = 0.15m–0.20m`（与现有实验 [experiments/voxel-hutong/index.html](../../../experiments/voxel-hutong/index.html) 的门墩/砖缝粒度协调）。
- **背景天际线（源自 B站 `BV13SPKeBEvY` 实拍）**：西口外为米白新古典建筑，中段院落外可见棕橙色多层居民楼，东口外为白色高层住宅楼——生成微缩沙盘底座时建议采用**剖面底台（Cutaway Plinth）**，或仅在街端放置低饱和简化高层剪影。

## 2. 实拍采样体素色板（sRGB 区域中位数 · 直接贴进 `palettes/shijia-autumn.json`）

> 以下色值直接从已目视核验的实拍原图采样（详见 [manifest.json](manifest.json)），可与 [experiments/voxel-hutong/index.html](../../../experiments/voxel-hutong/index.html) 原实验色对比微调：

```json
{
  "paletteId": "shijia-real-sampled-v1",
  "materials": {
    "brick_grey":       "#71777F",
    "tile_slate":       "#949A8F",
    "tile_shadow":      "#394859",
    "stone_grey":       "#828887",
    "stone_warm":       "#E2D7BF",
    "gate_crimson":     "#CA4337",
    "gate_mahogany":    "#4E423B",
    "heihongjing_red":  "#3F251D",
    "heihongjing_blk":  "#232122",
    "school_yellow":    "#C39A4D",
    "west_brick":       "#684133",
    "store_red":        "#A12B2D",
    "rafter_teal":      "#16817C",
    "plaque_gold":      "#FFC45B",
    "tree_green":       "#808C58",
    "autumn_ginkgo":    "#D9A441"
  }
}
```

> **关键实拍修正**：  
> - **24 号史家胡同博物馆**正门实为**深棕红木色（`#4E423B`）**配黑底金字匾额，**并非**大红朱漆；  
> - **45 号复建垂花门**实为低调典雅的 **「黑红净」（`#3F251D` + 烟墨黑）**，切勿画成大红大绿鲜艳彩绘；  
> - **59 号史家小学二年级部**最醒目的色块是**明黄横向格栅雨棚（`#C39A4D`）+ 红橙砖校舍**，明显区别于灰砖四合院群。

## 3. 西 → 东核心地标体素建模清单与对应喂图

| 顺位 | 门牌 / 节点 | `poi_id` | 推荐喂给 AI 的核心参考图（相对 `voxel-refs/`） | 建筑原型与不可遗漏的造型特征 |
|---:|---|---|---|---|
| 1 | 西口 · 东四南大街 | 入口锚点 | `downloads/01-streetscape-and-junctions/west-junction_junction_commons_CCBYSA4_01.jpg` + B站 `00:05`/`00:56` | 不对称坡顶青砖标识墙、金色「史家胡同」字样、深棕箭头牌、宽阔主干道衔接 |
| 2 | **59 号** 史家小学二年级部 | `H01-P001` | `downloads/02-north-side/59-primary-school/59_gate_commons_CCBYSA4_01.jpg` | 弧形现代白灰砖门墙、明黄格栅横挑雨棚、深灰金属推拉门、内侧红橙砖校舍（**无学生人物**） |
| 3 | **55 号** 宅院（市保 8-1） | `H01-P002` | `downloads/02-north-side/55-guangliang-courtyard/55_archive_bjdclib_REFONLY_01.jpg`、`..._18.jpg`、`..._04.jpg` | **广亮大门**（深凹门洞+硬山清水脊+抱鼓石+铜包叶）、一字影壁、西侧 9 间倒座房、**一殿一卷式垂花门**、两进院（北第 3 进已划为内务部街 44 号） |
| 4 | **53 号** 好园宾馆（市保 8-1） | `H01-P003` | `downloads/02-north-side/53-haoyuan-hotel/53_courtyard_visitbj_REFONLY_02.png`、`..._22.jpg`、`53_facade_visitbj_REFONLY_01.png` | 朱红双扇门+白石狮+红灯笼+「好园」黑底金匾、临街第八批市保灰石碑、三进筒瓦过垄脊正房前廊 |
| 5 | **51 号** 章/乔旧居（市保 8-1） | `H01-P004` | `downloads/02-north-side/51-zhang-qiao-courtyard/51_gate_sohu_REFONLY_02.jpg`、`...bjdclib_REFONLY_01.jpg`、`..._02.jpg` | **广亮大门「厚厚的大红门」**（合瓦皮条脊）、二进院三开间前廊后厦正房、院角海棠与苹果树 |
| 6 | **47 号** 荣毅仁故居 | `H01-P006` | `downloads/02-north-side/47-rong-courtyard/47_gate_visitbj_REFONLY_01.png`、`47_facade_bjd_REFONLY_01.jpg` | 高墙灰砖院落、白石腰带线、红框菱形格窗小瓦披檐、凹进门楼（**标签中性，勿写死傅作义旧居**） |
| 7 | **45 号** 微更新垂花门院落 | `H01-P007` | `downloads/02-north-side/45-chuihuamen-restored/45_gate_bjdch_REFONLY_02.jpg`、`45_gate_cri_REFONLY_03.jpg` | **黑红净**复建垂花门（莲花垂珠+门簪+抱鼓石+条石台阶）、**可移动木质无障碍坡道** |
| 8 | **41 号** 红墙花园酒店 | `H01-P008` | `downloads/02-north-side/41-red-wall-garden-hotel/41_facade_visitbj_REFONLY_01.jpg`、`41_courtyard_visitbj_REFONLY_03.jpg` | 铁艺大门+红砖 Logo 墙；内院三面围合、暖木露台+木格栅+青砖灰瓦 |
| 9 | **24 号** 史家胡同博物馆 | `H01-P011` | `downloads/03-south-side/24-shijia-museum/24_courtyard_we123go_REFONLY_15.webp`、`...DSC00203_CCBYNC2_06.jpg`、`...wenming_REFONLY_10.jpg` | **深棕红木双门**、白大理石门墩、舒乙题黑底金匾、两进修复旧砖院落、藤架花窗、老柿子树、连廊鸟笼 |
| 10 | **22 号** 史家胡同文创社 | `H01-P012` | `downloads/03-south-side/22-cultural-store/22_facade_bjd_REFONLY_01.jpg` | 约 40㎡ 小尺度平房、双红横匾（「朝阳门文创中心」/「史家胡同文创社」）、红框玻璃门、巨型红玫瑰雕塑、红长椅、花箱 |
| 11 | **20 号** 北京人艺发祥地大院 | `H01-P013` | `downloads/03-south-side/20-bpat-haitang/20_gate_focus_REFONLY_01.jpg` + B站 `08:28` | **临街 1 层灰砖院门 + 社区信息栏 + 院后 5 层爬藤棕砖宿舍楼**（勿画成纯三进古院；非老舍故居） |
| 12 | **11 号** 历史建筑西式小楼 | `H01-P014` | `downloads/02-north-side/11-western-two-story/11_facade_sohu_REFONLY_01.jpg`、`11_facade_huitu_REFONLY_02.jpg`、`00-maps-and-sandtable/11-model_sandtable_sina_REFONLY_01.jpg` | **全街最强竖向视觉反差地标**：传统倒座房院门之后耸立 **2 层民国西洋式小楼**（红砖窗套+雕花檐口+木框窗） |
| 13 | 沿途 · 胡同微花园 | 装饰簇 | `downloads/04-micro-gardens/micro-garden_micro_garden_bjd_REFONLY_05.jpg`、`...ghzrzyw_REFONLY_01.png`、`..._03.png` | 贴灰砖墙根布置：窄条砖砌/木花箱、竹竿爬藤架、低矮木平台、旧物彩绘花盆（**不计为独立 POI**） |
| 14 | 街景与沙盘体块参考 | 全局 | `downloads/03-south-side/24-shijia-museum/24_courtyard_flickr_DSC00201_CCBYNC2_04.jpg`、`01-streetscape-and-junctions/midstreet_street_163_REFONLY_06.jpg` | 130 院落屋顶坡向肌理、灰瓦密集节奏、连绵灰墙嵌朱门/空调格栅罩/刷白树干 |

## 4. 可直接复制的 AI 体素生成 Prompt 模板

> 适用工具：多模态生图先出正交/等距概念图（Midjourney / Nano Banana / Flux），再送入图生 3D 体素化（Meshy / Tripo / Hunyuan3D / MagicaVoxel / Blender），或直接喂给 LLM 生成 `assets/voxel/models/<id>/model.json` 方块清单。

### 模板 A：全街微缩等距沙盘总图（上传 `osm-layout-reference.png` + `board_00_ai_voxel_master_sheet.png`）
```text
Isometric miniature 3D voxel diorama of Beijing's Shijia Hutong (史家胡同), cutaway architectural plinth floating on a warm parchment cream background (#F5F1E9).
Strictly follow the uploaded OSM layout proportions: a straight 7.4m-wide east-west asphalt lane flanked by dense grey-brick siheyuan courtyard houses (slate-grey tiled gabled roofs, #71777F brick walls, #949A8F tiles).
Include recognizable architectural anchors from west to east:
- West entrance: asymmetrical grey-brick gable landmark wall with gold trim
- North-west: modern primary school gate with golden-yellow slatted horizontal canopy (#C39A4D) and orange-red brick wing (no people)
- Adjacent heritage mansions: grand recessed Guangliang gates with crimson double doors (#CA4337), drum piers, red lanterns, courtyard crabapple/scholar trees
- Mid-north: understated soot-black and deep red-ochre inner festooned gate (chuihuamen, #3F251D)
- Mid-south: museum courtyard with dark mahogany double gate (#4E423B), black-and-gold plaque, adjacent compact creative shopfront with red signboards and flower planters
- East-south: one-story grey-brick courtyard gate fronting a 5-story ivy-covered brown-brick apartment dormitory
- East-north: two-story early-20th-century Western-style brick-trimmed house rising above traditional grey courtyard roofs (#684133 accents)
Scatter tiny micro-garden wooden planters and golden autumn ginkgo / green scholar trees along walls.
Clean hard-edged cubic voxel style (MagicaVoxel aesthetic), soft daylight ambient occlusion, crisp shadows, no blurry text, no identifiable people or children, no glowing neon.
```

### 模板 B：单个核心地标正交/等距资产（每次只传该院落 1–3 张参考图，严格对齐 `voxel-assets.md`）
```text
Isolated single-building 3D voxel model of [门牌号及建筑类型, e.g., Shijia Hutong No. 24 Museum courtyard gatehouse / No. 45 restored Hei-Hong-Jing chuihuamen / No. 11 two-story Western-style house behind traditional daozuo wall].
Front facade facing +Z (south), centered on a clean flat neutral cream background (#F7F4EC), isometric 3/4 view matching reference photo silhouette and proportions.
Sharp cubic voxel geometry (1 voxel ≈ 0.15m), restrained authentic Beijing material palette: grey brick #71777F, slate barrel tiles #949A8F, [门色如 deep mahogany #4E423B / crimson #CA4337 / Hei-Hong-Jing #3F251D], stone piers #828887, muted teal rafters #16817C.
No street clutter, no cars, no people, no watermark, no speculative ornate golden palace details not present in the reference photos.
```

### 模板 C：程序化 `model.json` 生成（直接对接本仓库 RN + Three.js 架构）
```text
请严格遵守 docs/03-design/voxel-assets.md 的 schemaVersion=1 规范（右手系 +X东/+Y上/+Z南，单位米，原点在底面中心，boxes 数组含 center/size/material），参考以下实拍图与色板，输出 assets/voxel/models/<assetId>/model.json。
仅使用已核验的材质键（brick_grey, tile_slate, tile_shadow, stone_grey, gate_crimson, gate_mahogany, heihongjing_red, school_yellow, west_brick, rafter_teal, plaque_gold, tree_green）。
禁止写死经纬度、相机或未知历史争议标题；所有推定尺寸标注在同目录 meta.json 的 inferred_parts 字段。
```

## 5. AI 生成常见失真避坑清单

1. **避免「宫殿化/故宫化」**：史家胡同绝大多数院落为**青砖灰瓦素面**，无黄琉璃瓦、无汉白玉栏杆、无大面积金龙彩画。
2. **避免「赛博/过度鲜艳红绿」**：尤其 `45号` 垂花门必须压暗为**黑红净**，`24号` 正门压暗为**深棕红**，只有 `53号好园`、`51号` 等部分门楼保留亮朱红。
3. **避免「整齐划一复制粘贴」**：实景中混杂了 **59号现代明黄校门、41号现代木露台、20号 5 层砖楼、11号 2 层西洋楼、墙根微花园与灰格栅空调罩**——保留这 5 种「异质节点」才能一眼认出是史家胡同而非通用古镇。
4. **注意 130 院落沙盘与真实门牌比例**：`H01-M011` 铭牌图把各院落拉成了等距，**请以 `osm-layout-reference.png` 的米制坐标摆放地标**。
