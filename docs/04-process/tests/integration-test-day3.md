# Day 3 集成测试报告 · Android 模拟器（历史 10 点基线 `725452f`）

> **版本与归档说明（2026-12-24）**：本报告记录 **Day 3 旧版 10 点提交 `725452f`** 在 4 GB `Pixel_9a` 飞行模式下的实测结果，61 张证据截图已归档至 [`archive/core-android-10pt-725452f/`](archive/core-android-10pt-725452f/)。当前代码已扩至 **13 处展示点位**、概览 `R03` 全屏化并合入 [ADR-009](../../01-research/adr-009-bidirectional-free-roam.md) 西↔东自由前后漫游，新版 `x86_64` 模拟器全量回归待执行。

- 2026-12-23，应用提交 `725452f`，Release x86_64，Pixel_9a，Android 17（API 37），4096 MB，1080×2424。全程飞行模式，使用测试数据，不含个人照片。
- APK SHA-256 为 `FCDC3C1F0E46C22EA5D7976D1A08FBA69F862E9C5E63FFE2392B5BB2C6E8AA13`。APK 不入库。
- 按[课程指南第 4.1 节](../../00-source/course-guide-5day-pm.md)独立检查四项核心功能。使用临时 Android Instrumentation 操作真实界面，核对可访问性节点、界面截图与 SQLite 种子。截图为等比缩略图。
- 四项核心自测通过。未执行的扩展功能保留原状态。体素世界和性能专项暂停，未以 Web 结果替代安卓验收。

## 核心功能集成用例

| 用例 ID | 关联需求 | 操作步骤 | 预期结果 | 实际结果 | 状态 |
|---|---|---|---|---|---|
| `IT-01` | `FUNC-CORE-01` | 飞行模式从首页打开概览，滚动阅读并关闭 | 区位、官方长度、沿革、交通、入馆提示及礼仪可读 | 东城区朝阳门街道，东四南大街至朝阳门南小街约 726 米。看到了地名沿革、两处地铁接驳、馆方公告提醒和社区礼仪 | 通过 |
| `IT-02` | `FUNC-CORE-02` | 依次点开图鉴十处未打卡地点，展开和收起故事。首页按门牌搜索定位，点介绍并返回 | 仅十处，独立图标、纯色照片占位、地点信息及故事。无状态筛选和路线章 | 两入口各 10/10，门牌匹配，未打卡也能读故事，进度保持 0/10 | 通过 |
| `IT-03` | `FUNC-CORE-03` | 概览展开推荐走法，按顺序打开每站并返回 | 一条完整西向东路线，六站均关联图鉴地点 | 59 → 55 → 53 → 51 → 24 → 20 号，6/6 对应正确，返回可继续浏览 | 通过 |
| `IT-04` | `FUNC-CORE-04` | 首页与图鉴分别搜索名称、门牌、人物、非展示点、无匹配词和特殊字符，再清空 | 结果限于十点，零结果有提示，清空恢复十处 | 13 组 × 2 入口均符合预期，清空均恢复十处 | 通过 |
| `IT-05a` | `FUNC-UX-02` | 点击图鉴与详情中的 **纯色矩形实拍占位**，测试放大弹窗 `1× / 1.5× / 2×` 切换与关闭 | 矩形内部无文字/图标/徽章，放大缩放与关闭正常 | 待测 | 待执行 |
| `IT-05b` | `FUNC-UX-02` / `UX-04` | 检查 `SpotStoryModal` 与 `AtlasScreen` 无音频按钮、无破图或异常白屏 | 不渲染音频播放按钮，文字讲解稿完整可读 | 待测 | 待执行 |
| `IT-06` | `FUNC-UX-01` | 在 **主页 / 图鉴 / 手记 / 漫游中 / 手记导出页** 5 页面与弹层间往返切换并按 Android 返回键 | 优先关闭弹层，再返回主页，主页交还系统退出；无效 ID 友好提示不崩溃 | 待测 | 待执行 |
| `IT-07` | `FUNC-UX-04` | 在 `DataRepository` 校验 8 表建表、`PRAGMA foreign_keys = ON`、重复 `init()` 非破坏导入与 `ON DELETE RESTRICT` | 严格 8 张物理表；重复导入不清空 `user_marks` / `stamp_records` / `journal_entries`；非法坐标或枚举被拒 | 2026-12-23 `node:sqlite`（SQLite 3.50.4，`1a8e6f6`）：`DataLayer.test.ts` 14/14 通过；`PRAGMA foreign_keys=1`、6 类非法外键与 12 类 `CHECK` 被拒、`RESTRICT`/`CASCADE`/`SET NULL` 隔离验证、连续重开 `init()`/`reseedNonDestructive()` 主键/数量/照片顺序一致；回归套件 40/40 与 `Souvenir.test.tsx` 5/5 通过 | 通过（数据层实测） |
| `IT-08` | `FUNC-AUDIO-01` | 在普通页面确认无音频按钮；在体素内靠近有模型建筑点击「播放讲解」 | 当时（`725452f`）仅预留「录音待提供」提示；**2026-12-24 注：`fec659e` 已按 [ADR-010](../../01-research/adr-010-offline-ai-narration.md) 接入 13 处离线 AI 语音 M4A 播放，须另行实测播放/停止/焦点/退出释放** | 当时未测 | 历史裁剪（现已按 ADR-010 接入，待新包实测） |
| `IT-09` | `FUNC-VOXEL-01` | 在主页移动角色到任意东西位置后点「进入漫游」，在体素内前后移动与开关「加速」、旋转视角测试实时罗盘、仅面向有模型建筑时点「介绍」/「播放讲解」、直达「手记」/「图鉴」/「打卡」并返回，再退出回首页 | **两边同步东西位置，来回切换保存，不吸附建筑、不固定西口、不经过 2.5D 选站页**；已移除右上角手动 `2.5D` 按钮，常驻「示意沙盘 · 非测绘复原」；外网请求被拦截；右上角罗盘实时指示方位且点击回正朝东；摇杆与首页同步；「加速」开关对摇杆和前行按钮生效；体素 HUD 不挡手势、无左右彩条提示；打开手记/图鉴返回保留当前位置且共享同一份 SQLite 进度；仅面向附近建筑时出现介绍与「播放讲解」（当时仅预留提示；`fec659e` 起已按 [ADR-010](../../01-research/adr-010-offline-ai-narration.md) 接入离线 AI 语音播停）；13 点白名单与 `ADR-009` 西↔东自由前后移动 | 待新版 `x86_64` 模拟器执行 | 待执行 |
| `IT-09a` | `FUNC-VOXEL-01` / `EXT-03` | 飞行模式冷启动，在不同东西位置反复进出漫游页并测试体素「拍照」：命中目标 / 未命中目标 / 写入手记 / 从体素内图鉴和详情点打卡 | 零外网请求，来回同步东西位置且不吸附；拍照预览**真实成片**并支持写入手记；**仅命中目标方可确认打卡**，未命中显示 `reason` 原因并禁止打卡；**体素内图鉴/详情等所有打卡入口均不可绕过拍照验证**；普通地图保留原功能 | 待测 | 待执行 |
| `IT-09b` | `FUNC-VOXEL-01` / `FUNC-UX-04` | 模拟 WebView 加载失败 / WebGL 错误 / 8s 超时 | **仅在失败/超时时**自动降级 `VoxelFallback2D` 等距 SVG 视图，仍可点击查看文字讲解稿与打卡，无白屏 | 待测 | 待执行 |

## Bug 汇总与结论
- 概览移除内部来源编号并补齐起止街名。726 米为官方记载，745.5 米为地图估算值，不把两者并列作为界面必显条件。博物馆不承诺未经确认的午间开放和预约政策。
- 首次启动截屏遇到 Android System UI 无响应，等待并重启应用后正常。验收版测试期间应用自身无 LOW_MEMORY、ANR 或崩溃退出记录。本轮不判断性能。
- 三套相关 Jest 共 21 项通过，安卓和 Web 的 TypeScript 检查均通过。位置切换与三维交互归入 IT-09 系列，未在四项核心中计为通过。
- 第三批补测（`codex/day3-data-qa` 分支 `1a8e6f6`/`11527d8`，未重跑 IT-01~04）：`DataLayer.test.ts` 14/14（真实 `node:sqlite` SQLite 3.50.4）、`AppIntegration`/`Journal`/`Souvenir`/`GuideDisplayAndUI` 40/40（另 `Souvenir` 补 `ST-04c` 后 5/5）、两套 `tsc --noEmit` 通过；安卓覆盖升级与 `ST-01`/`ST-07a` 见[系统测试报告](system-test-day4.md)。

## 核心验收证据

[启动加载](archive/core-android-10pt-725452f/loading.png) · [概览上部](archive/core-android-10pt-725452f/overview.png) · [参观提示与礼仪](archive/core-android-10pt-725452f/scroll2.png) · [图鉴上部](archive/core-android-10pt-725452f/grid59.png) · [图鉴下部](archive/core-android-10pt-725452f/grid20.png) · [路线起点](archive/core-android-10pt-725452f/route.png) · [路线终点](archive/core-android-10pt-725452f/more.png)

### 地点逐项记录

| 地点 | 首页介绍 | 图鉴故事 | 推荐站次 |
|---|---|---|---|
| 59号 · 史家胡同小学二年级部 | [打开并返回](archive/core-android-10pt-725452f/homePOI59.png) | [展开并收起](archive/core-android-10pt-725452f/story59.png) | [第1站](archive/core-android-10pt-725452f/stop1.png) |
| 55号 · 史家胡同 55 号院 | [打开并返回](archive/core-android-10pt-725452f/homePOI55.png) | [展开并收起](archive/core-android-10pt-725452f/story55.png) | [第2站](archive/core-android-10pt-725452f/stop2.png) |
| 53号 · 好园宾馆 / 53 号宅院 | [打开并返回](archive/core-android-10pt-725452f/homePOI53.png) | [展开并收起](archive/core-android-10pt-725452f/story53.png) | [第3站](archive/core-android-10pt-725452f/stop3.png) |
| 51号 · 史家胡同 51 号院 | [打开并返回](archive/core-android-10pt-725452f/homePOI51.png) | [展开并收起](archive/core-android-10pt-725452f/story51.png) | [第4站](archive/core-android-10pt-725452f/stop4.png) |
| 47号 · 史家胡同 47 号（荣毅仁故居） | [打开并返回](archive/core-android-10pt-725452f/homePOI47.png) | [展开并收起](archive/core-android-10pt-725452f/story47.png) | — |
| 45号 · 史家胡同 45 号 | [打开并返回](archive/core-android-10pt-725452f/homePOI45.png) | [展开并收起](archive/core-android-10pt-725452f/story45.png) | — |
| 24号 · 史家胡同博物馆 | [打开并返回](archive/core-android-10pt-725452f/homePOI24.png) | [展开并收起](archive/core-android-10pt-725452f/story24.png) | [第5站](archive/core-android-10pt-725452f/stop5.png) |
| 22号 · 史家胡同文创社 / 文创馆 | [打开并返回](archive/core-android-10pt-725452f/homePOI22.png) | [展开并收起](archive/core-android-10pt-725452f/story22.png) | — |
| 20号 · 北京人艺发祥地大院 | [打开并返回](archive/core-android-10pt-725452f/homePOI20.png) | [展开并收起](archive/core-android-10pt-725452f/story20.png) | [第6站](archive/core-android-10pt-725452f/stop6.png) |
| 11号 · 史家胡同 11 号住宅 | [打开并返回](archive/core-android-10pt-725452f/homePOI11.png) | [展开并收起](archive/core-android-10pt-725452f/story11.png) | — |

### 双入口搜索

| 输入 | 两入口实际结果 | 示例 |
|---|---|---|
| `史家胡同博物馆` | 24 号 | [首页](archive/core-android-10pt-725452f/home_01.png) · [图鉴](archive/core-android-10pt-725452f/atlas_01.png) |
| `博物馆` | 24、22 号 | [首页](archive/core-android-10pt-725452f/home_02.png) · [图鉴](archive/core-android-10pt-725452f/atlas_02.png) |
| `荣毅仁` | 47 号 | [首页](archive/core-android-10pt-725452f/home_03.png) · [图鉴](archive/core-android-10pt-725452f/atlas_03.png) |
| `47号` | 47 号 | [首页](archive/core-android-10pt-725452f/home_04.png) · [图鉴](archive/core-android-10pt-725452f/atlas_04.png) |
| `42号` | 0 处，有空态提示 | [首页](archive/core-android-10pt-725452f/home_05.png) · [图鉴](archive/core-android-10pt-725452f/atlas_05.png) |
| `32号` | 0 处，有空态提示 | [首页](archive/core-android-10pt-725452f/home_06.png) · [图鉴](archive/core-android-10pt-725452f/atlas_06.png) |
| `不存在的点位` | 0 处，有空态提示 | [首页](archive/core-android-10pt-725452f/home_07.png) · [图鉴](archive/core-android-10pt-725452f/atlas_07.png) |
| `'` | 0 处，有空态提示 | [首页](archive/core-android-10pt-725452f/home_08.png) · [图鉴](archive/core-android-10pt-725452f/atlas_08.png) |
| `%` | 0 处，有空态提示 | [首页](archive/core-android-10pt-725452f/home_09.png) · [图鉴](archive/core-android-10pt-725452f/atlas_09.png) |
| `_` | 0 处，有空态提示 | [首页](archive/core-android-10pt-725452f/home_10.png) · [图鉴](archive/core-android-10pt-725452f/atlas_10.png) |
| 50号 | 0 处，有空态提示 | [首页](archive/core-android-10pt-725452f/exclude0_50.png) · [图鉴](archive/core-android-10pt-725452f/exclude1_50.png) |
| 41号 | 0 处，有空态提示 | [首页](archive/core-android-10pt-725452f/exclude0_41.png) · [图鉴](archive/core-android-10pt-725452f/exclude1_41.png) |
| 8号 | 0 处，有空态提示 | [首页](archive/core-android-10pt-725452f/exclude0_8.png) · [图鉴](archive/core-android-10pt-725452f/exclude1_8.png) |
| 清空 | 恢复 10 处 | [首页](archive/core-android-10pt-725452f/home_clear.png) · [图鉴](archive/core-android-10pt-725452f/atlas_clear.png) |

完整名称仅命中 24 号。模糊词“博物馆”也匹配 22 号文创社介绍中的文字，已对照离线数据库核实。地图上的非展示参照点未作为图鉴地点或搜索结果返回。
