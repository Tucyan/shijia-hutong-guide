> **归档说明（2026-12-24）**：本文件为已完成的 Day 3（2026-12-23）跨工具接力计划（原路径 `docs/02-plan/harness-handoff.md`），对应任务与 PR #1（`7dfaad4`）均已合入 `main`。最新状态请见 [AGENTS.md](../../../AGENTS.md) 与 [文档导航](../../README.md)。

# 史家胡同 · 漫游志｜跨工具接力计划

2026-12-23 · Day 3。此文是后续工作计划，第三批尚未执行。先读 [AGENTS.md](../../../AGENTS.md)、[会话 013](../../04-process/session-logs/013-day3-harness-handoff.md)、[课程矩阵](../../00-course-requirements.md)。若后续用户调整范围，按最新指令继续。

> **进度注记（2026-12-23 下午）**：本计划中的第三批 A/B/C 及 PR #1（`7dfaad4`）已合入 `main`，后续已推进至 `c6467dd`（含 `ADR-009`、横屏体验与实机试用）；最新状态以 [AGENTS.md](../../../AGENTS.md) 及[会话 014](../../04-process/session-logs/014-day3-data-migration-qa.md)、[015](../../04-process/session-logs/015-day3-ux-polish-landscape-and-device-qa.md)、[016](../../04-process/session-logs/016-day3-landscape-ux-and-doc-audit.md) 为准。

## 可直接交给下一位助手的指令

> 在当前仓库接手《史家胡同 · 漫游志》。先核对工作树，保护已有实验页和其他人改动。根据本计划从第三批 A 开始，先跑现有数据层测试，对照证据补缺，再做 B、C、D。按步骤提交、记录真实结果与未决项。优先让 agy Gemini Helium (Medium) 写测试、分析与初审，主助手负责取舍、安卓操作和最终验证。避免重复验收已通过的四项。暂不开展体素、性能、真机、录音、新模板或云端业务。未经本轮新授权不推送或对外发送。

## 1 · 接入原工作区

- 同一电脑首选直接打开 `C:\Users\ALmerb\Desktop\MyProgram\zuoye\zhapiSE`，沿用已有依赖和 Git 历史。确保同一批文件只有一个工具在写。先执行下列只读检查。

```powershell
git status -sb
git remote get-url origin
git log -6 --oneline
git diff --stat
git diff --cached --stat
```

- 远端为 [Tucyan/shijia-hutong-guide](https://github.com/Tucyan/shijia-hutong-guide)，主线 `main`。确认历史含 `725452f`、`0e2de08` 和日志 `34c2068`。本计划之后的提交以 Git 实际历史为准。新开发建议在当前基线上创建 `codex/day3-data-qa`，已有同名分支先核对，勿覆盖。
- **已清理废案（2026-12-23）**：原 `experiments/west-walk/`（含 `index.html`、`README.md`）已按用户确认作为废案移除，不再存在本地未提交特例（会话 013 中的历史记录保留备查）。仅克隆远端仍不会带上模拟器状态、APK 或临时脚本。
- 不依赖上一工具的会话变量。Windows 下 agy 可在 `%LOCALAPPDATA%\agy\bin\agy.exe` 找到，模型名使用 `--model "Gemini Helium (Medium)"`。上一轮用 `--mode plan --print` 传入必要源码，在本地审阅候选稿后才落盘。无头模式可能拒绝命令权限，保留权限检查。仅输入必要项目片段，避免提交用户数据。长命令、下载或权限失败遵守 AGENTS 的三次限制。

## 2 · 已确认基线

| 证据 | 接手时如何使用 |
|---|---|
| [核心集成报告及 61 张截图](../../04-process/tests/integration-test-day3.md) | 725452f 的 x86_64 Release 在飞行模式完成 IT-01 至 IT-04。十点图鉴、六站推荐、两入口各 13 组搜索通过。21 项相关 Jest 与两套类型检查通过。仅在受影响时回归。 |
| [系统测试](../../04-process/tests/system-test-day4.md) | 已测相册重排、删空、拒绝相机、两套 1080×1440 模板及调起分享面板。尚未对外发送。4 GB 是临时配置，2 GB 风险仍保留。 |
| [相册规则](../../01-research/adr-007-atlas-photos-sharing.md) · [路线决定](../../01-research/adr-008-overview-walk.md) | 普通图鉴首图点亮，排序首图作封面，删空撤章且手记与原件保留。图鉴仅十点，故事无需解锁。概览内一条六站推荐。保持小游戏风、按需操作、无侧边色条。 |

## 3 · 下一批执行顺序

每一项记录输入数据、构建提交、设备、操作、预期、实际、证据和结论。区分已通过、失败、受阻、未执行。先复用已有测试。仅对确定的失败做最小修复并复测。

### A · 数据库完整性与重复初始化（IT-07、ST-03、ST-04c）

1. 从 [DataLayer.test.ts](../../../app/__tests__/DataLayer.test.ts) 和 [repository.ts](../../../app/src/db/repository.ts) 入手。先核对测试实际走的是 SQLite、内存替身还是 Web 回退。已有旧库用例不能直接作为安卓升级通过记录。
2. 验证 8 张业务表、外键开启、非法引用与删除限制、10 个展示点、7 处待核坐标为空、音频路径为空、R03 六站顺序和引用。比对 schema.sql、seed.sql 与 sqlAssets.ts。增加缺失断言，不改史实凑测试。
3. 在隔离测试库放入收藏、笔记、照片顺序、打卡和手记，连续初始化与重复导入后比对主键、内容、数量及顺序，确认无丢失或重复。失败时保留最小复现。

### B · 旧库迁移（ST-07a）

1. 查历史版本的 user_marks 和 stamp_records，确认旧版实际列结构，特别检查 migrateUserMarksPhotoColumn。准备无相册列的旧库、带照片的旧打卡、无图旧打卡、重复照片、多地点以及已有空相册六类合成数据。
2. 验证有图迁入且去重、无图不亮、地点隔离、原有排序不被重置、删空重开不复活。重复升级仍应一致，保存迁移前后对照。
3. 用临时模拟器验证同包名、兼容签名的旧版覆盖升级。先在旧版创建样本，再用 `adb -s <模拟器序列号> install -r <新APK>`，不卸载、不清数据。旧 APK 不可得时可用隔离的历史源码构建。若仅验证了测试库，安卓升级继续标待验。

### C · 持久化及异常恢复（ST-01、ST-04c）

- 离线从首页搜索进入地点，收藏并写短笔记，新建带测试图的手记，设置封面，强制停止并重启，逐字段核对。再删空该地点照片，确认撤章且收藏、笔记、手记图、其他地点及原件不变。若发现短笔记无 UI，登记差距，不能拿手记替代。
- 在隔离测试中注入一次初始化失败，检查错误信息、重试入口、再次成功进入首页及原有数据保留。选图取消、图片失效时应可返回或换图，不白屏、不误点亮。禁止破坏用户库或将故障注入开关留在发行包。

### D · 验证和留档

在仓库根目录使用 PowerShell，先检查本机 Node、JDK 17、安卓 SDK 及已有依赖。以下命令按阶段单独执行。没有更改原生或应用代码时可复用匹配提交的 APK。

```powershell
Set-Location app
node node_modules/jest/bin/jest.js --runInBand --testTimeout=30000 --runTestsByPath __tests__/DataLayer.test.ts
node node_modules/typescript/bin/tsc --noEmit
node node_modules/typescript/bin/tsc -p tsconfig.web.json --noEmit
$env:ANDROID_HOME = "$env:LOCALAPPDATA/Android/Sdk"
Set-Location android
.\gradlew.bat --offline --max-workers=2 -PreactNativeArchitectures=x86_64 :app:assembleRelease
```

使用临时只读 Pixel_9a，启动参数 `-avd Pixel_9a -read-only -memory 4096 -no-snapshot -no-audio`。确认实例序列号、系统启动完成、飞行模式和实际内存。升级前后保持同一个实例，退出只读实例会丢失临时数据。先导出测试证据再关闭。只操作自己的测试实例，禁止真机。Web 辅助预览端口 5188，服务可用性需重新确认。

- 将结果回填至[集成报告](../../04-process/tests/integration-test-day3.md)、[系统报告](../../04-process/tests/system-test-day4.md)、[问题记录](../../04-process/bugs.md)和需求矩阵。截图只用合成数据。APK、运行库、密钥及用户图片不入 Git。
- 每个有意义的步骤按路径单独提交。额度紧张时优先保存已验证改动、命令与输出摘要、未通过原因及下一步。按[会话索引](../../04-process/session-logs/README.md)追加下一编号日志并更新索引。收到推送授权后先用 gh auth status 核对 Tucyan，再用该账号的 GitHub CLI 凭证推送并比对 SHA。

## 4 · 后续队列

第三批收尾后，做非体素页面的窄屏、长文本、返回键及缺图检查。随后复核[用户手册](../../05-manual/user-manual.md)、[正式文档包](../../06-summary-defense/formal-doc-pack.html)和[答辩提纲](../../06-summary-defense/defense-outline-and-script.md)，按课程要求导出核页，正式文档合计不超过 10 页 A4。体素验收及性能分析等用户恢复后再排。分享模板调研仍为候选，不扩展功能范围。
