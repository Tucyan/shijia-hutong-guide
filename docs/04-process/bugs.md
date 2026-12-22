# Bug 与问题追踪台账

> 发现问题时记录编号、严重度、现象与复现步骤，调研阻塞可写缺失证据。原因未明时标待查，关闭前回填处理依据和复核结果。

| Bug ID | 发现日期 | 模块 / 关联需求 | 严重度 | 现象与复现步骤 | 根因 | 处理记录 / Commit / PR | 验证方式、日期与结果 | 状态 |
|---|---|---|---|---|---|---|---|---|
| `BUG-001` | 2026-12-22 | `app/src/db/seed.sql` vs `app/src/data/hutongPreviewData.ts` / `FUNC-CORE-03` | 中 | 静态预览数据与 SQLite 种子的 `R01/R02` 站点不一致：`seed.sql` 过滤 `verified` 后 `R01` 为 `P001/002/003/004/006`、`R02` 为 `P007/011/012/013/014`；`hutongPreviewData.ts` 为 `R01: P001/002/003/004/006/013`、`R02: P003/007/011/012/013` | 并行编写静态预览数据与 SQL 种子时未共用同一路线常量 | 本轮文档任务不改 `app/` 源码；已记录于初审与 `H01-shijia.md`，待开发组统一口径 | 代码静态对照发现（2026-12-22） | 待修复 |
| `BUG-002` | 2026-12-22 | `app/src/db/schema.sql` / `FUNC-AUDIO-01` | 低 | `schema.sql` 中 `pois.audio_kind` 列 `DEFAULT` 仍为 `'tts_script'`，而 `seed.sql` 均显式写入 `'recorded_audio'` 且本期不做录音 | 早期表结构未随范围调整改默认值 | `seed.sql` 已显式覆盖，`audio_path` 全部 `NULL`、UI 无音频按钮，暂不改表结构 | 静态阅读 `schema.sql` / `seed.sql` 确认 | 已知保留（低风险） |
| `BUG-003` | 2026-12-22 | 文档汇总环境 / Jest | 提示（环境） | 命令行执行 `npm --prefix app test -- --watchAll=false` 返回 `Access is denied.` | 当前受限命令行环境阻止子进程执行 Jest | 待用户在本地终端执行 `npm test` 并记录真实输出 | 2026-12-22 命令行实测报错 | 待本地终端验证 |
