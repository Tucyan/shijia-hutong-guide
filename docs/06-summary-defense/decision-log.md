# 项目决策更迭记录（收尾汇总）

> 整理日期：`2026-12-24`（收尾阶段，基线同步至 `fec659e`）。只记录影响产品、架构、数据、分工与交付边界的正式决定与调整，过程流水见各来源文档。

## 一、整体总结

项目在五天内完成了从「纯静态网页导览」到「离线优先安卓 App《史家胡同 · 漫游志》」的收敛定型，最终基线如下：

- **选题与团队（不变）**：史家胡同（`H01`）；软件2401B 三人小组，Day 1 傍晚互换 R2/R3，定为冯子轩（R1 统筹/数据）、王子熙（R2 安卓主程）、王瑔涛（R3 设计/测试/文档）。
- **定位与技术栈（三次跃迁）**：纯静态 Web + `localStorage` → 前后端分离 React + Node + SQLite → **`React Native 0.81.6 + TypeScript`（Android 优先、Offline-First、8 表本地 SQLite + 5 个项目内 Kotlin 模块）**；体素模型与场景分离管理，桌面实验页不作安卓验收。
- **信息架构与用户画像（一次重构）**：由底部 5-Tab + 四类细分画像（U1–U4）改为**五页面（主页 / 图鉴 / 手记 / 漫游中 / 手记导出页）+ 轻治愈小游戏风**，服务「对胡同感兴趣或可能感兴趣的人」（辅助游览 + 情绪/社交价值）。
- **路线与漫游（四次反复后收敛）**：双路线 `R01/R02` → 取消路线并暂定双向 → 收紧为仅西向东单向 → 概览恢复**一条西向东六站推荐 `R03`**（无路线章与筛选）→ **重新开放西↔东沿街自由前后移动**（两端停住不越界不循环、直入体素且双向同步东西位置、东段待续）。
- **点位、故事与空间基准（一次扩点 + 去噪）**：`15` 候选 / `10` 展示 → **`18` 候选 / `13` 展示**（新增 `33/27/13`，不含 `42`；`10` 处 `range_pending` 库内置 `NULL`），相对位置与街序**暂以体素模型为准**；移除首页非展示占位门牌与单点「示意」角标/虚线；故事扩充至 263–320 字/处，严守史实红线与孤证隔离。
- **语音与实拍（从减到补）**：TTS → 录音文件 → 曾收紧为不做录音 → **Day 5 按 [ADR-010](../01-research/adr-010-offline-ai-narration.md) 接入 13 处离线随包 AI 语音讲解**（`Edge TTS · zh-CN-XiaoxiaoNeural`，M4A 共 `3.03 MB` / `505.8s`，`ShijiaAudioModule` 零解压播放，保留文字稿与 AI 署名，绝不调用系统 TTS）；实拍授权照片未齐前，10/13 处接入 AI 水彩徽章/空相册取景框与故事主图（`20/27/13` 留 SVG 与待补充底图），实拍图 `contain` 无裁切缩放。
- **打卡相册与手记分享（定型规则）**：多图相册首图作封面、普通图鉴首图打卡、删空撤章（保留收藏/手记/原件）；**体素内打卡必须命中目标建筑且不可绕过**；手记改为**极简自由流全屏编辑**（标题正文非必填、日期可勾选、自由 `#` 标签、贴纸暂隐），导出保留 2 套 `3:4` 模板及单图原图/水印分享，否决实景体素对照与九宫格。
- **视觉、横屏与交互（收尾精修）**：新增体素横屏切换与默认提示、实时罗盘、多指隔离加速、首页返回保留视角、右控与摇杆中线对齐、初始相机避让摇杆；长内容视图升级**真全屏**，「参观贴士」收起至弹窗，全局提亮为 **`#FCFBF7` / `#FFFFFF` 通透白底**。
- **验证与答辩口径**：课程正式验收仅以**安卓模拟器 `Pixel_9a`** 为准（`Xiaomi 23117RK66C` 仅作试用不替代）；旧 10 点基线已验四项核心与旧库升级，新版 13 点 `298f683` 已过实机截图验收与全量单测，`2026-12-24 15:41` 本地已生成 `fec659e` 音频新包 `24,648,163` B（尚未记录实机/模拟器验收）；**`x86_64` 模拟器全量回归、最终 PPT 与 ≤10 页 A4 导出核页待完成**；旧原型、旧截图、旧体素报告与旧版答辩材料均已归档。

## 二、决策更迭明细

| 日期 | 领域 | 更迭摘要（极短） | 状态 | 来源 |
|---|---|---|---|---|
| 12-21 | 选题 | 七条胡同比选（93 分居首）选定史家胡同（`H01`） | 现行 | [ADR-001](../01-research/adr-001-topic-and-stack.md) · [比选表](../01-research/topic-comparison.md) |
| 12-21 | 技术栈 | 原纯静态 Web + `localStorage` → React + TS + Node + SQLite（方案 B） | 已替代 | [ADR-001](../01-research/adr-001-topic-and-stack.md) → [ADR-002](../01-research/adr-002-react-ts-node-sqlite.md) |
| 12-21 | 定位/架构 | 升级为上线导向安卓 App，`RN + TS` 离线优先 + 8 表 SQLite（替代方案 B） | 现行 | [ADR-003](../01-research/adr-003-react-native-android.md) |
| 12-21 | 体素资产 | 模型、构件、配色与场景 JSON 分离管理，派生产物可重建 | 现行 | [ADR-004](../01-research/adr-004-voxel-assets.md) · [体素契约](../03-design/voxel-assets.md) |
| 12-21 | 分工 | 确认 3 人小组；18:12 互换 R2/R3（王子熙主程，王瑔涛设计/测试/文档） | 现行 | [任务分配](../02-plan/task-allocation.md) · [分工与 AI](team-and-ai.md) |
| 12-21 | 建模约束 | 体素全街统一秋景，禁用汽车模型与相关碰撞占位 | 现行 | [体素契约](../03-design/voxel-assets.md) · [Day 2 报告归档](../03-design/archive/day2-voxel-delivery-report.md) |
| 12-22 | 首页/资产 | 取消常驻底栏，采用竖屏小游戏风俯视地图定稿与 6 项 SVG 资产 | 现行（UI 已升级） | [首页草图](../03-design/formal-home-sketch.md) · [SVG 清单](../03-design/formal-home-assets.md) · [会话 007](../04-process/session-logs/007-day2-formal-home-rnweb-and-archive.md) |
| 12-22 | 页面/画像 | 替代 5-Tab 与 U1–U4，定五页面架构与单一兴趣人群画像 | 现行 | [ADR-005](../01-research/adr-005-five-pages-persona-recorded-audio.md) · [旧基线归档](../03-design/archive/day1-5tab-persona-tts-baseline.md) |
| 12-22 | 语音 | Android 系统 TTS → 改用录音文件 `recorded_audio` | 部分替代（见 ADR-010） | [ADR-005](../01-research/adr-005-five-pages-persona-recorded-audio.md) |
| 12-22 | 范围收敛 | 限 `verified` 10 点、纯色占位、不做录音、仅模拟器、不扩云端 | 部分演进（扩至 13 点、补 AI 语音与插画） | [ADR-005 §5](../01-research/adr-005-five-pages-persona-recorded-audio.md) |
| 12-22 | 路线/筛选 | 取消路线/路线章/筛选、图鉴免打卡原地读故事，初版暂记双向漫游 | 部分替代 | [ADR-006](../01-research/adr-006-free-roam-cancel-routes-filters.md) |
| 12-22 | 漫游方向 | 收紧为**仅西向东单向沿街漫游**，禁换向倒退循环 | 已替代 | [ADR-006](../01-research/adr-006-free-roam-cancel-routes-filters.md) |
| 12-22 | 体素入口 | 首页按当前东西位置直入体素 3D，不吸附、不经 2.5D 选站页 | 现行 | [ADR-006](../01-research/adr-006-free-roam-cancel-routes-filters.md) · [体素契约](../03-design/voxel-assets.md) |
| 12-22 | 体素交互 | 体素直达图鉴/手记/拍照，命中才可打卡不可绕过；讲解曾仅提示「录音待提供」 | 部分替代（讲解见 ADR-010） | [ADR-006](../01-research/adr-006-free-roam-cancel-routes-filters.md) · [ADR-010](../01-research/adr-010-offline-ai-narration.md) · [设计说明](../03-design/design-spec.md) |
| 12-22 | 相册/分享 | 多图首图封面、首图打卡、删空撤章；单图分享归手记；否决拼图与九宫格 | 现行 | [ADR-007](../01-research/adr-007-atlas-photos-sharing.md) · [小红书调研](../01-research/share-template-xhs-research.md) |
| 12-22 | 推荐路线 | 概览恢复一条西向东六站推荐 `R03`（不设路线章与筛选） | 现行 | [ADR-008](../01-research/adr-008-overview-walk.md) |
| 12-23 | 漫游方向 | 重新开放**西↔东沿街自由前后移动**，两端停住不越界不循环 | 现行 | [ADR-009](../01-research/adr-009-bidirectional-free-roam.md) |
| 12-23 | 缺陷修复 | 修复旧库已有收藏行迁移漏置 `is_visited=1`（`BUG-006`） | 已修复验证 | [问题台账](../04-process/bugs.md) · [会话 014](../04-process/session-logs/014-day3-data-migration-qa.md) · [系统测试](../04-process/tests/system-test-day4.md) |
| 12-23 | 手记/首页 | 极简自由流手记（非必填/日期勾选/自由 `#` 标签/暂隐贴纸）；首页返程保视角、故事原生横滑、独立罗盘 | 现行（故事后改全屏） | [会话 015](../04-process/session-logs/015-day3-ux-polish-landscape-and-device-qa.md) |
| 12-23 | 体素/横屏 | 去手动 `2.5D` 按钮、实时罗盘、仅面向建筑弹提示、横屏切换及弹窗提示、多指隔离加速、首页中线对齐 | 现行 | [会话 015](../04-process/session-logs/015-day3-ux-polish-landscape-and-device-qa.md) · [会话 016](../04-process/session-logs/016-day3-landscape-ux-and-doc-audit.md) |
| 12-23 | 扩点/基准 | 展示 `10→13`（新增 `33/27/13`，不含 `42`；18 候选），相对位置与街序**以体素模型为准**，`range_pending` 置 `NULL` | 现行 | [采集表](../01-research/poi-data-sheet.md) · [坐标规范](../01-research/geospatial-guidelines.md) · [会话 017](../04-process/session-logs/017-day4-poi-expand-fullscreen-and-bright-ui.md) |
| 12-23 | 展示去噪 | 移除地图非展示占位门牌（`50/41/42/32`）及单点「示意」角标/虚线，保留全局声明 | 现行 | [会话 017](../04-process/session-logs/017-day4-poi-expand-fullscreen-and-bright-ui.md) · [坐标规范](../01-research/geospatial-guidelines.md) |
| 12-23 | 阅读/UI | 故事扩至 263–320 字/处；图鉴去图；概览/搜索/故事/详情/手记编辑改**真全屏**；`contain` 缩放；贴士进弹窗；`#FCFBF7` 通透白底 | 现行 | [会话 017](../04-process/session-logs/017-day4-poi-expand-fullscreen-and-bright-ui.md) · [设计说明](../03-design/design-spec.md) |
| 12-23 | 离线包/首页 | 首页初始相机上移避让摇杆；清理 53 号讲稿尾句；合并恢复 13 点安卓内嵌体素包，禁以 `dist-web3d` 直覆 | 现行 | [会话 018](../04-process/session-logs/018-day4-web3d-restore-camera-fix-and-apk.md) · [静态资产](static-assets.md) |
| 12-23/24 | 答辩材料 | 归档旧提纲与旧 HTML 幻灯，按工程评分重排 10 分钟提纲、补 8 张 SVG 图集及 10 页 PPT 文案稿 | 现行 | [答辩提纲](defense-outline-and-script.md) · [PPT 内容稿](ppt-content.md) · [工程图集](engineering.md) |
| 12-24 | 文档归档 | 归档 Day 2 体素报告、Day 3 接力、旧概念图、旧 Web 与 10 点安卓截图，统一全仓 13 点时效口径 | 现行 | [设计归档](../03-design/archive/README.md) · [计划归档](../02-plan/archive/README.md) · [测试归档](../04-process/tests/archive/README.md) |
| 12-24 | 视觉资产 | 首批接入 18 个离线 AI 水彩 WebP（`908.8 KB`：10/13 建筑徽章/空相册框、5 贴纸、启动/门楼/朱文方印），集中归档 21 张本地参考图 | 后续扩至 29 个文件 | [参考图台账](../01-research/poi-photos-13/README.md) · [会话 019](../04-process/session-logs/019-day5-ai-assets-and-device-qa.md) |
| 12-24 | 体素备注 | 确认 45 号垂花门实位于私宅院内（参考图亦系院内拍摄）；保留体素临街版作艺术加工，**仅在体素世界内**添加说明备注 | 现行 | [会话 019](../04-process/session-logs/019-day5-ai-assets-and-device-qa.md) · [POI 表](../01-research/poi-data-sheet.md) |
| 12-24 | 主图插画 | 接入 11 张 `heroes/*.webp`（10 处故事主图 + 1 张待补充底图），目录共 **29 个 WebP（`2,211.8 KB`）**，`gate_autumn.webp` 取消引用待清理 | 现行 | `0b67177` · [会话 020](../04-process/session-logs/020-day5-heroes-icon-audio-and-doc-audit.md) |
| 12-24 | 桌面图标 | 接入院门与橘猫 Android 自适应桌面图标（`H01-M012`，18 个 `hutong*` 资源文件），胡同意象不对应具体院落 | 现行 | `6fd9441` · [参考资产登记](../01-research/assets/README.md) |
| 12-24 | 离线语音 | 按 [ADR-010](../01-research/adr-010-offline-ai-narration.md) 接入 13 处 `Edge TTS · zh-CN-XiaoxiaoNeural` 合成 M4A（`3.03 MB` / `505.8s`）及第 5 个原生模块 `ShijiaAudioModule`；绝不调系统 TTS | 现行（待新包实测） | `fec659e` · [ADR-010](../01-research/adr-010-offline-ai-narration.md) · [会话 020](../04-process/session-logs/020-day5-heroes-icon-audio-and-doc-audit.md) |

## 三、关联文档与待闭环项

- **待闭环（不计作已完成）**：`x86_64` 安卓模拟器 13 点全量回归（[集成测试](../04-process/tests/integration-test-day3.md) · [系统测试](../04-process/tests/system-test-day4.md)）、短笔记 UI 缺口（`BUG-005`）与 `BUG-007`（[问题台账](../04-process/bugs.md)）、`formal-doc-pack.html` 实测导出核页（≤10 页 A4）、最终 PPT 制作与备份录屏。
- **完整索引**：[文档导航](../README.md) · [全部提交与文档索引](evidence-index.md)
