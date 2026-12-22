# 正式首页已采用 SVG 资产清单

- **确认日期**：`2026-12-22`（Day 2）
- **来源选型稿**：[formal-home-svg-icons.html](archive/formal-home-svg-icons.html)（已归档）
- **运行组件入口**：`app/src/components/icons/FormalHomeAssets.tsx`（基于 `react-native-svg`，Android 与 Web 预览共用）
- **源文件目录**：`app/src/assets/svg/`（索引 `app/src/assets/svg/index.ts`）

## 1. 正式采用（共 6 项）

| 资产名称 | 变体 | SVG 源文件 | 组件 / 用法 | 尺寸 (`viewBox`) |
|---|---|---|---|---|
| **图鉴** | 彩绘标准版 | `app/src/assets/svg/icon-tujian.svg` | `TujianColorIcon`（首页左上「图鉴」卡片） | `0 0 64 64` |
| **手记** | 彩绘标准版 | `app/src/assets/svg/icon-shouji.svg` | `ShoujiColorIcon`（首页左上「手记」卡片） | `0 0 64 64` |
| **北京记忆** | 朱文印（全部采用） | `app/src/assets/svg/seal-beijing-jiyi-zhuwen.svg` | `BeijingJiyiSeal variant="zhuwen"`（首页右上） | `0 0 80 80` |
| **北京记忆** | 白文印（全部采用） | `app/src/assets/svg/seal-beijing-jiyi-baiwen.svg` | `BeijingJiyiSeal variant="baiwen"`（深色横幅反差） | `0 0 80 80` |
| **进入漫游** | 完整立体主按钮 · 常态 | `app/src/assets/svg/cta-enter-roam-default.svg` | `EnterRoamButtonGraphic pressed={false}` | `0 0 240 68` |
| **进入漫游** | 完整立体主按钮 · 按压态 | `app/src/assets/svg/cta-enter-roam-pressed.svg` | `EnterRoamButtonGraphic pressed={true}` | `0 0 240 68` |

## 2. 未纳入正式资产（保留于归档 HTML，不进入 `app/`）

- 图鉴 · 单色线稿版（`tujian-mono`）
- 手记 · 单色线稿版（`shouji-mono`）
- 史家胡同 · 主标题徽标版 / 反白版（`wordmark` / `wordmark-light`；首页主标题改用系统衬线排版）
- 进入漫游 · 独立门楼漫游图标（`roam-icon`）
