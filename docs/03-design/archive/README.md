# 设计归档说明（Archive）

本目录保留历史草图、早期原型图、旧版 Web 截图、Day 2 独立体素交付报告与已替代方案，仅供过程追溯（`PROC-01`~`PROC-03`），**不作为当前 13 点 RN 安卓产品研发或现行 UI 基准**。

| 归档文件 / 目录 | 原用途 | 归档原因与现行替代 |
|---|---|---|
| [day1-prototype.html](day1-prototype.html) | Day 1 低保真五屏线框 HTML | 已被竖屏小游戏风正式首页取代 → 见 [设计说明书](../design-spec.md) 与 `app/` |
| [day1-prototype-wireframe.png](day1-prototype-wireframe.png) | Day 1 线框导出图（`3200×3800`） | 同上，保留供 Day 1 交付记录追溯 |
| [v1-app-spec-preview.html](v1-app-spec-preview.html) | 早期 5-Tab 杂志风交互确认 HTML | 已调整为无底栏竖屏小游戏首页架构 → 现行交互以 `app/` 为准 |
| [v1-app-ui-showcase.jpg](v1-app-ui-showcase.jpg) | 早期 AI 生成五屏展板图 | 存在乱码/重复字样且风格已替代 |
| [prototypes/](prototypes/) | 早期 5-Tab 杂志风 AI 原型图（5 张：[01-map](prototypes/01-map.jpg)、[02-detail](prototypes/02-detail.jpg)、[03-voxel](prototypes/03-voxel.jpg)、[04-journal](prototypes/04-journal.jpg)、[05-stamps](prototypes/05-stamps.jpg)） | 已升级为无常驻底栏的轻治愈小游戏风五页面架构 |
| [prototypes-game/](prototypes-game/) | Day 2 小游戏风次级页面 AI 概念图（4 张：[02-game-story](prototypes-game/02-game-story.jpg)、[03-game-voxel](prototypes-game/03-game-voxel.jpg)、[04-game-journal](prototypes-game/04-game-journal.jpg)、[05-game-stamps](prototypes-game/05-game-stamps.jpg)） | 仍含旧底部 5-Tab 栏、「听讲解」按钮、`5/15` 及 `42/8` 门牌，仅作早期视觉氛围参考；现行实现为真全屏无底栏与 13 点通透白底 |
| [01-game-map.jpg](01-game-map.jpg) | 小游戏风旧版蜿蜒地图首页 | 已被正式首页定稿参考与现行 `app/` 矢量地图替代 |
| [formal-home-hifi.jpg](formal-home-hifi.jpg) | 正式首页高保真（屋顶插画地图版） | 底层地图已更换为简约 2.5D 建筑矢量风 → 参见 [formal-home-hifi-map.jpg](../formal-home-hifi-map.jpg)（Day 2 定稿参考） |
| [day2-web-home/](day2-web-home/) | Day 2 Web 预览首页旧截图（4 张：[home-white-320](day2-web-home/home-white-320.png)、[home-white-390](day2-web-home/home-white-390.png)、[float-320](day2-web-home/float-320.png)、[float-390](day2-web-home/float-390.png)） | 含已移除的 `42/41/50` 占位门牌、旧暖灰底色、旧罗盘位置与旧初始相机视角；现行 13 点白底效果见 `app/` 与 [会话 017–018](../../04-process/session-logs/README.md) |
| [day2-voxel-delivery-report.md](day2-voxel-delivery-report.md) | 原仓库根 `DELIVERY_REPORT.md`（Day 2 独立体素预览与西/中段建模交付报告） | 对应旧版 `dist-web3d/index.html`（15 点、`42` 入口、`50` 问号、`1.12 MB`）；现行 13 点安卓内嵌体素包说明见 [体素资产契约](../voxel-assets.md) 与 [静态资产管理](../../06-summary-defense/static-assets.md) |
| [map-style-ref.jpg](map-style-ref.jpg) | 外部地图风格参考截图（百度地图） | 仅作样式参考，不随成品发布 |
| [formal-home-svg-icons.html](formal-home-svg-icons.html) | 五套 SVG 图标候选选型交付页 | 选定的 6 项已提取至 `app/src/assets/svg/`，详见 [正式资产清单](../formal-home-assets.md) |
| [day1-5tab-persona-tts-baseline.md](day1-5tab-persona-tts-baseline.md) | Day 1 底部 5-Tab 线框、四类用户画像与 TTS 优先语音方案 | 被 [ADR-005](../../01-research/adr-005-five-pages-persona-recorded-audio.md) 及后续 [ADR-006](../../01-research/adr-006-free-roam-cancel-routes-filters.md) / [ADR-009](../../01-research/adr-009-bidirectional-free-roam.md) 替代 |

> **说明**：仓库根 `qa-renders/`（96 张体素预览渲染图）因 `scripts/preview-test.cjs` 与 `scripts/plate_index.py` 直接输出至该路径而保持原位。按 2026-12-24 全仓排查：其中 `walk.jpg`、`gate-24.jpg`、`above.jpg` 3 张由 [PPT 逐页稿](../../06-summary-defense/ppt-content.md) 引用，东段街景等 37 张由 [体素资产契约](../voxel-assets.md) 引用，其余 51 张历史西/中段截图由本目录 [day2-voxel-delivery-report.md](day2-voxel-delivery-report.md) 引用；另 `fly.jpg`、`gate-11.jpg`、`gate-22.jpg`、`gate-45.jpg`、`lane.jpg` 5 张暂未被现行或归档正文引用（`fly.jpg` 由 `scripts/preview-test.cjs` 直接写出，保留作渲染历史）。
