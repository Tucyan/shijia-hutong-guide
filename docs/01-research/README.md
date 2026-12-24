# 调研工作流程

当前按 [ADR-001](adr-001-topic-and-stack.md) 聚焦 [H01 史家胡同](candidates/H01-shijia.md)（现行 **18 候选 / 13 对外展示 `verified`**，见 [POI 采集表](poi-data-sheet.md) 与 [来源登记 `S001`–`S056`](source-register.md)）。核验时查[证据与冲突](research-guidelines.md)，整理数据时查[计数与入库](data-quality.md)、[坐标与路线](geospatial-guidelines.md)和[图片](asset-guidelines.md)（13 处展示点本地参考图集中归档与进度见 [poi-photos-13/README.md](poi-photos-13/README.md)，调研参考图登记见 [assets/README.md](assets/README.md)，分享模板小红书胡同视觉调研见 [share-template-xhs-research.md](share-template-xhs-research.md)，现行产品决策见 [ADR-007](adr-007-atlas-photos-sharing.md) / [ADR-008](adr-008-overview-walk.md) / [ADR-009](adr-009-bidirectional-free-roam.md)）。

## 候选阶段流程

现有[首轮对比](topic-comparison.md)和[推荐记录](adr-001-topic-and-stack.md)供参考。后续按[七项复核表](scoring-rubric.md)独立评分，保留首轮六项原分。

1. **界定范围。** 复制[候选模板](candidate-template.md)到 `candidates/候选编号-胡同名.md`。在[对比表](topic-comparison.md)分配唯一编号，如 `H01`。明确胡同起止点及周边 POI 纳入规则，片区和单条胡同分开统计。
2. **采集证据。** 按[核验规范](research-guidelines.md)填写候选模板中的空表。已有独立[来源登记表](source-register.md)和 [POI 表](poi-data-sheet.md)的候选直接引用编号，避免覆盖其他候选的数据或双份维护。
3. **判断可行性。** 核验地点数量、路线连通性、图片使用条件与时间成本。候选记录包括半页调研摘要、关键证据、风险和各维度评分理由。
4. **复核再比较。** 按统一尺度检查计数和得分。资料不足时列出待补证据。汇总后只提出建议，确认决策另记 ADR。

[技术方案对比](tech-comparison.md)应统一考察五天工期、团队熟悉度、数据维护、演示环境、外部依赖和降级成本。对所有候选胡同使用同一技术假设，避免将某种实现偏好计入选题优势。
