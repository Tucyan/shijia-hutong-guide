# 三人分工、开发过程与 AI 使用说明

> [正式答辩 PPT](defense.pptx)按 10 分钟编排，含逐页讲稿。第 1、2、10 页由冯子轩主讲，第 4–7 页由王子熙主讲并负责现场操作，第 3、8、9 页由王瑔涛主讲。以下保留前期准备材料，页序和时间以 PPT 备注为准。横屏拍照三次超时，现场手记演示使用内置插画，见[截图记录](../04-process/tests/day5-shots/README.md)。

对应 REQ-TEAM-01、PROC-01～03、SCORE-02～04。查阅[全部文档和提交清单](evidence-index.md)或[原分工表](../02-plan/task-allocation.md)。旧版[提纲](archive/3feb58b/defense-outline-and-script.md)与[幻灯片](archive/3feb58b/defense-slides.html)保留供比较。

## 怎么向老师说明协作

“小组在同一台电脑上集中提交。我们按需求和数据、安卓实现、界面和测试分工。以博物馆为例，先确定能展示哪些资料，再把同一地点接到搜索、路线和图鉴，最后检查升级后照片和收藏能否保留。”

以下整理自 Day 1 调整后的角色表和本机《作业交付》下三人各四份个人说明。主责表示承担的工作范围，模块可以共同完成。现场任务为本次建议，个人表述请按实际参与情况核对。

| 成员 | 个人材料记录的工作 | 建议现场任务及可展示成果 |
|---|---|---|
| 冯子轩（组长） | 七条胡同比选、资料来源与门牌争议、内容和种子数据整理、五页范围与漫游规则调整、13 点核验及交付统筹 | 主讲用户需求和变更，解释 42 号为何不展示，结尾说明范围。备好[比选表](../01-research/topic-comparison.md)、[采集表](../01-research/poi-data-sheet.md)和[双向决策](../01-research/adr-009-bidirectional-free-roam.md) |
| 王子熙 | RN 工程与 SQLite 建表、数据访问、五页交互、WebView 和原生媒体接入、旧库迁移修复、离线打包 | 讲数据流和主外键，全程操作模拟器，解释升级修复。备好[建表脚本](../../app/src/db/schema.sql)、[仓储](../../app/src/db/repository.ts)和[展示适配器](../../app/src/integration/repositoryAdapter.ts) |
| 王瑔涛 | 首页原型、矢量徽章、手记模板与阅读界面、体素视图复核、异常用例、模拟器测试和材料整理 | 讲交互验收、AI 使用与测试，负责计时和应急材料。备好[集成测试](../04-process/tests/integration-test-day3.md)、[系统测试](../04-process/tests/system-test-day4.md)和[缺陷表](../04-process/bugs.md) |

协作交接举例：冯子轩整理地点名称、事实状态和来源，王子熙按地点 ID 接入查询和路线，王瑔涛用名称能否搜到、详情是否一致、未核验地点是否被排除来验收。原计划把数据库列在组长职责下，第二天开发记录明确王子熙编写建表脚本，因此区分内容维护与数据库实现。录音播放、第二条公开路线等早期计划已调整。

## 开发过程的证据

截至 `3feb58b`（历史快照，以下作者/日期/分类统计均基于该快照；开发收工时共 **223** 条提交，含空提交 `310bebb`，完整文档与提交清单见 [evidence-index.md](evidence-index.md)），`git log --all` 与 `main` 都有 201 个提交。Tucyan 200 条、ZiXuan Feng 1 条，共用邮箱。按作者日期，12 月 21、22、23 日分别为 50、90、61 条。按标题分类，功能 69、文档 69、修复 33、样式 12、测试 11、重构 3、维护 3、合并 1。提交条数不能换算为个人工时或贡献率。Day 3 和 Day 4 材料都涉及 12 月 23 日，不能据此推定五天每天均已提交或按时交日报。

| 阶段 | 文档之间如何取舍 | 代表性提交（项目级） |
|---|---|---|
| 选题与需求 | [课程原文](../00-source/course-guide-5day-pm.md)定必做项，[来源登记](../01-research/source-register.md)核事实。旧网页技术方案由安卓方案替代 | 3345f1f 比选，8445f73 来源复核，0080480 角色 |
| 设计与实现 | [早期原型](../03-design/archive/README.md)保留探索过程，现行结构查[设计说明](../03-design/design-spec.md)及实际 SQL | ba83bc2 数据层，a0088da 原生模块，34142c7 体素，d15c086 持久化 |
| 需求变更 | [六站推荐](../01-research/adr-008-overview-walk.md)解决路线要求，[双向漫游](../01-research/adr-009-bidirectional-free-roam.md)允许回看。概览与漫游分开验收 | dc220b3 六站，b2998b0 双向，039f1d0 横屏 |
| 测试与维护 | [旧版集成](../04-process/tests/integration-test-day3.md)和[升级验证](../04-process/session-logs/014-day3-data-migration-qa.md)各有版本范围。合并记录说明分支集成，不能证明某位成员做了审查 | 0e2de08 核心截图，1a8e6f6 迁移，11527d8 异常测试，7dfaad4 合并 |
| 新版交付 | [用户手册](../05-manual/user-manual.md)看操作，[会话 018](../04-process/session-logs/018-day4-web3d-restore-camera-fix-and-apk.md)核构建和用例。[日报](../04-process/daily-reports/day4.md)仍在进行，[站会](../04-process/standups/day4.md)为模板 | 37a92de 扩点，67051b3 故事与图鉴，eb70299 恢复离线包，3feb58b 材料同步 |

## AI 具体做过哪些工作

| 环节 | 可查到的辅助工作 | 答辩时能拿出的检查依据 |
|---|---|---|
| 调研 | [001](../04-process/session-logs/001-day1-research-baseline-and-review.md) 并行搜集候选胡同与技术方案，协助整理课程要求 | 比选表、公开来源和争议记录。史实引用原始出处 |
| 建模参考 | [005](../04-process/session-logs/005-day2-voxel-ref-pack-and-handoff.md) 汇总图片线索、视频分镜、色板和建模提示词 | [参考资料说明](../01-research/voxel-refs/README.md)，区分参考、授权及示意模型 |
| 编码 | [010](../04-process/session-logs/010-day2-sharing-and-offline-check.md) 明确记录代理提交连续移动测试脚本和手记单图分享代码（0687997、08b3be0） | 查看代码差异与[分享测试](../04-process/tests/system-test-day4.md)，移动脚本当时针对旧规则 |
| 审查与测试 | [014](../04-process/session-logs/014-day3-data-migration-qa.md) 只读 AI 审查发现相册迁移冲突分支漏写已访问状态 | 单测复现、修复 SQLite 与 Web 两端、模拟器覆盖升级，详见下文 |
| 文案和界面 | [017](../04-process/session-logs/017-day4-poi-expand-fullscreen-and-bright-ui.md) 代理参与 13 点文案扩充、图鉴全屏与图片缩放改造、弹窗排查 | 比对来源表、界面代码和种子数据。仍需新版模拟器验收 |
| 本轮备答 | AI 整理文档与提交、归纳个人材料、绘制工程图、规划讲稿 | 对照 Git、个人日志、实际建表和查询结果，现场由成员解释设计取舍 |

**建议口述**：“我们用 AI 查找资料，也让它参与写代码、补测试和审查。比如升级时，有旧收藏又有照片的地点可能仍显示未访问。AI 提出了这个问题，随后用旧数据复现，修复冲突更新逻辑，再用模拟器覆盖安装验证。我们能说明哪些条件触发错误，也能展示修复前后的数据。”

**追问准备**：旧版 24 号有两张图，59 号仅有旧章，两个地点都收藏。升级后收藏仍为 2，章从 2 枚变 1 枚，24 号双图和手记保留。章数减少符合“无图不计章”规则。另用单测覆盖已有收藏行冲突时 is_visited 必须变成 1 的缺陷。这两个判断要分开。未记录的个人提示词、AI 代码占比或逐人使用时间无法从 Git 推算。
