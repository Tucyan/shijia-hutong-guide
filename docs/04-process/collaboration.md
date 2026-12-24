# 协作与变更追溯

对应 `PROC-01/02/03`、`RISK-01`。按[分工表](../02-plan/task-allocation.md)查负责范围，按[矩阵](../00-course-requirements.md)查需求和验收。每日站会与报告只写实际发生的活动。

## 信息从哪里更新

| 内容 | 先核对 | 变更后同步 |
|---|---|---|
| 课程要求与评分 | [指导书](../00-source/course-guide-5day-pm.md)、[评分标准](../00-source/grading-criteria.md) | 矩阵、排期、交付清单。两套评分分别核算 |
| 定位与架构 | [ADR-001](../01-research/adr-001-topic-and-stack.md)、[ADR-002（已替代）](../01-research/adr-002-react-ts-node-sqlite.md)、[ADR-003（技术栈现行）](../01-research/adr-003-react-native-android.md)、[ADR-005（五页/画像/录音历史）](../01-research/adr-005-five-pages-persona-recorded-audio.md)、[ADR-006（原单向/取消筛选）](../01-research/adr-006-free-roam-cancel-routes-filters.md)、[ADR-007（相册与分享）](../01-research/adr-007-atlas-photos-sharing.md)、[ADR-008（概览六站推荐）](../01-research/adr-008-overview-walk.md)、[ADR-009（自由前后移动）](../01-research/adr-009-bidirectional-free-roam.md)、[ADR-010（离线 AI 语音讲解）](../01-research/adr-010-offline-ai-narration.md) | 变更用新 ADR 说明替代范围与偏离风险，更新入口、计划与设计 |
| 地点、讲稿、录音与印章 | [来源登记](../01-research/source-register.md) → [采集表](../01-research/poi-data-sheet.md) | 候选档案、摘要、路线、种子、`audio_script`、`audio_path` 录音资产与授权、印章铭文、手册与演示 |
| 体素资产 | [ADR-004（推荐）](../01-research/adr-004-voxel-assets.md)、[资产契约](../03-design/voxel-assets.md)、采集表 | R3 按模型独立维护，R2 汇总场景与构建清单。变更模型键时同查种子、场景和 `IT-09` |
| 设计与实现 | [设计契约](../03-design/design-spec.md)，工程建立后核对 RN 模块、`schema.sql` 和 `seed.sql` | 同步受影响的 DTO、界面、权限声明与测试 |
| 进展与验证 | Git 历史、[审查](reviews/README.md)、实际测试记录 | [问题台账](bugs.md)、[风险预案](risk-and-contingency.md)、日报与矩阵 |

## 并行与交接

1. 开始前查 `git status --short` 和相关差异。并行时按候选、POI、UI 模板或模块划分写入范围，约定汇总负责人。每个候选独立成文，共享表由一人合并。
2. 交接写清需求号、改动文件、证据或验证命令、结果、未决问题及影响。其他智能体的总结只能作为线索。汇总时核对原文、来源去重、ID 唯一性和下游引用。
3. 遇到并发变更保留已有工作，先核对差异。只暂存自己的文件或片段，检查 `git diff --cached`。禁止覆盖、回滚或顺带提交其他工作。
4. 每日按剩余工时和[风险预案](risk-and-contingency.md)调整。先确保核心导览、概览 `R03` 六站推荐、**西↔东沿街自由前后移动**（东段资料不全待后续，两端停住不越界、不循环）、核验 **13 点**图鉴全屏直读故事与可运行离线 APK，再推进可选拍照打卡导出、手记工具与导出页模板及轻量化体素 3D / 离线 AI 语音讲解。未解决的局部考据、新版 `x86_64` 模拟器回归、`fec659e` 音频新包运行验证、待补实拍或上线期能力隔离标注，不得包装成已完成或已验收结论。
