# 测试记录与旧截图归档说明（Archive）

本目录保留旧版（10 点 / 2026-12-22 单向规则 / 浏览器专项）测试报告与安卓实测截图，仅供版本演进追溯与答辩对照，**不代表当前 13 点版本的回归验收结论**。

| 归档文件 / 目录 | 对应版本 / 环境 | 归档原因与现行替代 |
|---|---|---|
| [core-android-10pt-725452f/](core-android-10pt-725452f/)（61 张 PNG） | `725452f` · 旧版 10 点 · `Pixel_9a` 4 GB 飞行模式 | Day 3 四项核心集成测试截图（引用见 [Day 3 集成测试](../integration-test-day3.md) 及 [PPT 逐页稿](../../../06-summary-defense/ppt-content.md)）；新版 13 点模拟器全量回归待执行 |
| [data-qa-android-10pt-1a8e6f6/](data-qa-android-10pt-1a8e6f6/)（7 张 PNG） | `91b950b`→`1a8e6f6` · 旧版 10 点 · `Pixel_9a` 4 GB 飞行模式 | 旧库原地覆盖升级、相册排序与删空撤章验证截图（引用见 [Day 4 系统测试](../system-test-day4.md)、[答辩提纲](../../../06-summary-defense/defense-outline-and-script.md) 及 [PPT 逐页稿](../../../06-summary-defense/ppt-content.md)）；新版 13 点回归待执行 |
| [atlas-photos-web.md](atlas-photos-web.md) | 2026-12-22 · Edge `390×844` · 旧版 10 点 | 浏览器端相册初验记录；安卓端覆盖升级记录已归并至 [Day 4 系统测试](../system-test-day4.md) |
| [voxel-photo-verification.md](voxel-photo-verification.md) | 2026-12-22 · 无头 Edge · 旧版 10 点 | 旧版体素拍照命中核验；现已扩至 13 点并合入 `eb70299`，详见 [会话 018](../../session-logs/018-day4-web3d-restore-camera-fix-and-apk.md) |
| [voxel-walk.md](voxel-walk.md) | 2026-12-22 · 无头 Edge · 旧版单向 10 点 | 旧版「仅西向东单向」输入回归；单向限制已由 [ADR-009](../../../01-research/adr-009-bidirectional-free-roam.md) 替代为西↔东自由前后移动 |
| [web-integration-check-2026-12-22.md](web-integration-check-2026-12-22.md) | 2026-12-22 · Edge Web 预览 · 旧版 10 点 | 早期 Web 端 HUD 联调快照；后续交互打磨、13 点扩容与白底提亮见 [会话 015–018](../../session-logs/README.md) |
