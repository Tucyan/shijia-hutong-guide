# 014 · Day 3 · 第三批数据完整性、旧库升级与持久化验收

2026-12-23 13:41 起，基线 `174b23a`，新建分支 `codex/day3-data-qa`。关联 `IT-07`、`ST-01`、`ST-03`、`ST-04c`、`ST-07a`、`FUNC-UX-04`、`FUNC-STAMP-01`、`EXT-01`。原有 `experiments/west-walk/index.html` 未提交修改全程保持未动、未暂存。未经本轮授权未推送远端。

## 已完成与实测结果

- **A · 数据库完整性与重复初始化（`IT-07` / `ST-03` / `ST-04c`）**：
  - 确认 `DataLayer.test.ts` 运行于 Node v24.11.1 内置真实 `node:sqlite`（SQLite 3.50.4）。
  - 补齐 `PRAGMA foreign_keys = 1` 实测、6 类非法外键与 12 类 `CHECK` 约束拒绝、隔离的 `RESTRICT`/`CASCADE`/`SET NULL` 行为、`ST-03` 种子空值（`image_path`/`audio_path`/`audio_duration_sec` 与 `routes` 距离耗时）及 `R03` 六站顺序校验，以及连续重开 `init()`/`reseedNonDestructive()` 与带既有数据的一次初始化失败重试。
- **B · 旧库迁移与安卓原地覆盖升级（`ST-07a`）**：
  - 由 `Gemini Helium (Medium)` 只读子代理审查发现并经单测复现真实缺陷：旧库 `user_marks` 已有行（`is_favorite=1, is_visited=0, note='旧短笔记'`）且旧 `stamp_records` 有图时，`migrateUserMarksPhotoColumn` 未在冲突分支置 `is_visited=1`（`webFallbackStore.ts` 同类）。已在 `1a8e6f6` 最小修复两处并补齐六类 SQLite 迁移场景与 Web 迁移单测（`BUG-006`）。
  - 在临时短路径 worktree 构建旧版 `91b950b`（`28173c2~1`，无 `photo_uris_json` 列）APK（`19,275,294` B，SHA-256 `0BE554F82E8B6591AD977811BBABB4D608E89565B441E23E7355ACD3B5038276`），在只读 `Pixel_9a`（Android 17，4008 MB，飞行模式）建立样本：24 号收藏 + 双图（`QA-A`、`QA-B`）、59 号收藏 + 无图旧打卡、`UpgradeQA` 手记配 `QA-C`（图鉴显示 `2/10 · 收藏 2`）。
  - 执行 `adb install -r` 原地升级至 `1a8e6f6`（`19,309,526` B，SHA-256 `A279B2F17C4DB98D8EAC6C0A9B5AD8FEFBBDF55C67DF84AF3A1571F69B423E87`；`firstInstallTime=05:50:07`、`lastUpdateTime=05:57:11`）。升级后实测 `1/10 · 收藏 2`、24 号 `[QA-B(封面), QA-A]`、59 号无图旧打卡已忽略且收藏保留、`UpgradeQA` 手记与 `QA-C` 完整保留。
  - 验证完后已清理临时 `sl91` worktree 与其中拷贝的 `debug.keystore` 副本，并关闭临时模拟器。
- **C · 持久化与异常恢复（`ST-01` / `ST-04c`）**：
  - 24 号封面切至 `QA-A` → `am force-stop` 冷启动保留；连续移除两张（含末张撤章二次确认）→ `am force-stop` 冷启动仍为 `0/10 · 收藏 2`、恢复纯色占位、无复活；`UpgradeQA` 与 `/sdcard/Pictures/shijia-qa/` 原件字节不变。
  - 全程 `dumpsys activity exit-info` 仅见 3 次主动 `FORCE STOP`，无 `LOW_MEMORY`、ANR 或崩溃。
  - **登记差距（`BUG-005`）**：全仓 UI 无 `user_marks.note` 短笔记入口（旧版 `91b950b` 与新版 `1a8e6f6` 均无），未以手记替代。
  - 在 `Souvenir.test.tsx`（`11527d8`）补齐选图取消不误点亮且可返回、坏图在封面/缩略图/预览优雅降级并隐藏纪念照入口。

## 验证命令与摘要

- `DataLayer.test.ts`：`14/14` 通过（`node:sqlite` 3.50.4）。
- `AppIntegration`/`Journal`/`Souvenir`/`GuideDisplayAndUI`：`40/40` 通过；去重补测后 `Souvenir.test.tsx` `5/5` 通过。
- `tsc --noEmit` 与 `tsc -p tsconfig.web.json --noEmit`：均退出 `0`。
- 离线 Gradle `x86_64` Release：`91b950b` 与 `1a8e6f6` 均构建成功。

## 提交与交接

- 分支 `codex/day3-data-qa`：`1a8e6f6`（迁移修复与数据层单测）、`11527d8`（`Souvenir` `ST-04c` 用例）、本次文档归档提交。
- 证据目录：[data-qa-android](../tests/archive/data-qa-android-10pt-1a8e6f6/)（7 张纯合成截图，不含背景选图器与其他图片）。
- **未决/下一步**：未推送远端、未合入 `main`；待按接力计划第 4 节执行非体素页面的窄屏（360×800）、长文本、返回键与缺图检查，随后复核用户手册、≤10 页 A4 正式文档包及答辩幻灯片。体素验收、性能专项、2 GB 稳定性复核及 `BUG-005`/`BUG-007` 保持原状态。
