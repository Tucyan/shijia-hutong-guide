# 协作与变更追溯

对应 `PROC-01/02/03`、`RISK-01`。按[分工表](../02-plan/task-allocation.md)查负责范围，按[矩阵](../00-course-requirements.md)查需求和验收。每日站会与报告只写实际发生的活动。

## 信息从哪里更新

| 内容 | 先核对 | 变更后同步 |
|---|---|---|
| 课程要求与评分 | [指导书](../00-source/course-guide-5day-pm.md)、[评分标准](../00-source/grading-criteria.md) | 矩阵、排期、交付清单。两套评分分别核算 |
| 选题与架构 | [ADR-001](../01-research/adr-001-topic-and-stack.md)、[ADR-002](../01-research/adr-002-react-ts-node-sqlite.md) 及后续有效决策 | 变更用新 ADR 说明替代范围，更新入口、计划与设计 |
| 地点与图片 | [来源登记](../01-research/source-register.md) → [采集表](../01-research/poi-data-sheet.md) | 候选档案、摘要、路线、种子、搜索、手册和演示中的相关说法 |
| 设计与实现 | [设计契约](../03-design/design-spec.md)，工程建立后核对实际 API、`schema.sql` 和 `seed.sql` | 同步受影响的接口、界面和测试。先查明差异再更改 |
| 进展与验证 | Git 历史、[审查](reviews/README.md)、实际测试记录 | [问题台账](bugs.md)、[风险预案](risk-and-contingency.md)、日报与矩阵 |

## 并行与交接

1. 开始前查 `git status --short` 和相关差异。并行时按候选、POI、证据主题或模块划分写入范围，约定汇总负责人。每个候选独立成文，共享表由一人合并。
2. 交接写清需求号、改动文件、证据或验证命令、结果、未决问题及影响。其他智能体的总结只能作为线索。汇总时核对原文、来源去重、ID 唯一性和下游引用。
3. 遇到并发变更保留已有工作，先核对差异。只暂存自己的文件或片段，检查 `git diff --cached`。禁止覆盖、回滚或顺带提交其他工作。
4. 每日按剩余工时和[风险预案](risk-and-contingency.md)调整。先确保四项核心功能、至少一条完整路线和足量完整 POI，再完善第二条路线与扩展。未解决的局部考据可隔离，不能包装成已确认结论。
