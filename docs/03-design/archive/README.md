# 设计归档说明（Archive）

本目录保留历史草图、已替代方案与选型原稿，仅供过程追溯（`PROC-01`~`PROC-03`），**不作为当前 RN 产品研发基准**。

| 归档文件 / 目录 | 原用途 | 归档原因与现行替代 |
|---|---|---|
| [day1-prototype.html](day1-prototype.html) | Day 1 低保真五屏线框 HTML | 已被竖屏小游戏风正式首页取代 → 见 [首页草图](../formal-home-sketch.jpg) 与 [正式首页高保真](../formal-home-hifi-map.jpg) |
| [day1-prototype-wireframe.png](day1-prototype-wireframe.png) | Day 1 线框导出图（`3200×3800`） | 同上，保留供 Day 1 交付记录追溯 |
| [v1-app-spec-preview.html](v1-app-spec-preview.html) | 早期 5-Tab 杂志风交互确认 HTML | 已调整为无底栏竖屏小游戏首页架构 → 现行交互以 `app/` 为准 |
| [v1-app-ui-showcase.jpg](v1-app-ui-showcase.jpg) | 早期 AI 生成五屏展板图 | 存在乱码/重复字样且风格已替代 |
| [prototypes/](prototypes/) | 早期 5-Tab 杂志风 AI 原型图（5 张） | 已升级为竖屏轻治愈小游戏风 → 次级页面见 [prototypes-game/](../prototypes-game/) |
| [01-game-map.jpg](01-game-map.jpg) | 小游戏风旧版蜿蜒地图首页 | 已被手绘定稿 + 2.5D 建筑矢量地图版替代 → [formal-home-hifi-map.jpg](../formal-home-hifi-map.jpg) |
| [formal-home-hifi.jpg](formal-home-hifi.jpg) | 正式首页高保真（屋顶插画地图版） | 用户确认仅保留 HUD，底层地图更换为建筑 2.5D 矢量风 → [formal-home-hifi-map.jpg](../formal-home-hifi-map.jpg) |
| [map-style-ref.jpg](map-style-ref.jpg) | 外部地图风格参考截图（百度地图） | 仅作样式参考，不随成品发布 |
| [formal-home-svg-icons.html](formal-home-svg-icons.html) | 五套 SVG 图标候选选型交付页 | 选定的 6 项已提取至 `app/src/assets/svg/`，详见 [正式资产清单](../formal-home-assets.md) |
| [day1-5tab-persona-tts-baseline.md](day1-5tab-persona-tts-baseline.md) | Day 1 底部 5-Tab 线框、四类用户画像与 TTS 优先语音方案 | 被 [ADR-005](../../01-research/adr-005-five-pages-persona-recorded-audio.md) 替代（现为 5 页面、统一目标画像、录音文件播报） |
