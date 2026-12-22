# Bug 与问题追踪台账

> 发现问题时记录编号、严重度、现象与复现步骤，调研阻塞可写缺失证据。原因未明时标待查，关闭前回填处理依据和复核结果。

| Bug ID | 发现日期 | 模块 / 关联需求 | 严重度 | 现象与复现步骤 | 根因 | 处理记录 / Commit / PR | 验证方式、日期与结果 | 状态 |
|---|---|---|---|---|---|---|---|---|
| `BUG-001` | 2026-12-22 | `app/src/db/seed.sql` vs `app/src/data/hutongPreviewData.ts` / `FUNC-CORE-03` | 低（已降级） | 静态预览数据与 SQLite 种子保留的 `R01/R02` 历史站点不一致：`seed.sql` 过滤 `verified` 后 `R01` 为 `P001/002/003/004/006`、`R02` 为 `P007/011/012/013/014`；`hutongPreviewData.ts` 为 `R01: P001/002/003/004/006/013`、`R02: P003/007/011/012/013` | 并行编写静态预览数据与 SQL 种子时未共用同一路线常量 | 2026-12-22 晚 [ADR-006](../01-research/adr-006-free-roam-cancel-routes-filters.md) 已取消 App 推荐路线 UI 并改为仅西向东单向沿街漫游（东段资料不全待后续，不允许换向倒退或循环）；历史路线数据仅作兼容留档 | 代码静态对照发现（2026-12-22） | 已知留档（不进入 UI） |
| `BUG-002` | 2026-12-22 | `app/src/db/schema.sql` / `FUNC-AUDIO-01` | 低 | `schema.sql` 中 `pois.audio_kind` 列 `DEFAULT` 仍为 `'tts_script'`，而 `seed.sql` 均显式写入 `'recorded_audio'` 且本期不做录音 | 早期表结构未随范围调整改默认值 | `seed.sql` 已显式覆盖，`audio_path` 全部 `NULL`、UI 无音频按钮，暂不改表结构 | 静态阅读 `schema.sql` / `seed.sql` 确认 | 已知保留（低风险） |
| `BUG-003` | 2026-12-22 | 文档汇总环境 / Jest | 提示（环境） | 命令行执行 `npm --prefix app test -- --watchAll=false` 曾返回 `Access is denied.` | 当时受限命令行环境阻止子进程执行 Jest | 待在可运行终端使用 `--runInBand` 串行执行 Jest 并记录真实输出（避免并行耗内存） | 2026-12-22 命令行实测报错 | 待本地终端验证 |
| `BUG-004` | 2026-12-22 | `app/src/screens/` & `app/src/integration/freeRoam.ts` / [ADR-006](../01-research/adr-006-free-roam-cancel-routes-filters.md) | 中 | 底层 `34142c7` 已支持 `startProgress`/`onProgress` 与单向体素 3D；最新要求「两边只同步东西位置、体素内直达手记/图鉴/打卡且拍照校验不可绕过、附近建筑预留『播放讲解』提示录音待提供、HUD 无左右彩条且不挡手势」待底层补充 `onNearbyChange`/`captureRequest`/`onCapture` 后由上层收口并在模拟器复测最新版（重启前仅验证旧 UI Release 飞行模式首页） | 分批推进；底层组维护 `native/db/android`，上层维护 `App/screens/integration` | 文档与契约已同步；待地图位置直入组提交 `App`/`RoamScreen` 及底层交付新 props 后完成上层接线与测试 | 2026-12-22 静态核查与提交历史 `ba83bc2`/`a0088da`/`34142c7` | 待底层 props 与上层收口 |
