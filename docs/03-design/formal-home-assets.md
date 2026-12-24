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
| **北京记忆** | 朱文印（全部采用） | `app/src/assets/svg/seal-beijing-jiyi-zhuwen.svg` | `BeijingJiyiSeal variant="zhuwen"`（首页右上；2026-12-24 已切至离线 AI 水彩 `seal_beijing_jiyi.webp`，SVG 留作源文件） | `0 0 80 80` |
| **北京记忆** | 白文印（全部采用） | `app/src/assets/svg/seal-beijing-jiyi-baiwen.svg` | `BeijingJiyiSeal variant="baiwen"`（深色横幅反差） | `0 0 80 80` |
| **进入漫游** | 完整立体主按钮 · 常态 | `app/src/assets/svg/cta-enter-roam-default.svg` | `EnterRoamButtonGraphic pressed={false}` | `0 0 240 68` |
| **进入漫游** | 完整立体主按钮 · 按压态 | `app/src/assets/svg/cta-enter-roam-pressed.svg` | `EnterRoamButtonGraphic pressed={true}` | `0 0 240 68` |

## 2. 未纳入正式资产（保留于归档 HTML，不进入 `app/`）

- 图鉴 · 单色线稿版（`tujian-mono`）
- 手记 · 单色线稿版（`shouji-mono`）
- 史家胡同 · 主标题徽标版 / 反白版（`wordmark` / `wordmark-light`；首页主标题改用系统衬线排版）
- 进入漫游 · 独立门楼漫游图标（`roam-icon`）

## 历史原型验证记录（2026-12-22 · 旧版截图已归档）

> 以下三节为 Day 2 浏览器端首页原型调优记录，所附截图含早期已移除的 `42/41/50` 占位门牌、旧暖灰底色与旧罗盘/相机位置，已统一归档至 `docs/03-design/archive/day2-web-home/`。现行 13 点通透白底首页以 `app/` 与 [会话 017–018](../04-process/session-logs/README.md) 为准。

### 首页地图原型验证（2026-12-22 历史记录）

关联 FUNC-CORE-02、FUNC-CORE-03。沿用现有 8 个有位置依据的地点和地图方向。新增 [MapArtwork](../../app/src/components/icons/MapArtwork.tsx)（手写 SVG），供 [首页地图](../../app/src/components/HutongVectorMap.tsx) 绘制地点符号、旅行者和树冠。符号与色块只用于辨识，位置采用示意排版，不表示实际建筑形制、院界或入口。树木和落叶为装饰。摇杆移动的是虚拟旅行者，靠近提示按地图纵向间距触发，不代表 GPS 到访。

在 app 目录运行 `npm run web -- --host 127.0.0.1 --port 5174 --strictPort`。Chrome Web 预览检查（Playwright）通过以下操作。

- 390 × 844 下打开好园，缩放并回到当前位置，拖动摇杆至小学附近，点提示打开对应介绍卡。
- 360 × 720 下通过小地图跳至中段，分别打开并关闭人艺、文创、博物馆卡片，返回当前位置并打开搜索。

Web 构建、原生与 Web TypeScript、涉及文件 ESLint 和 Jest 渲染测试通过。ADB 未检测到设备，未验证 Android 触摸与渲染，不计作正式 IT-02 / IT-03 或真机验收。

### 原版首页配色优化（2026-12-22 历史记录）

保留原版卡片、印章、人物和控件。主路、普通门牌与标题使用纯白，地图底色为浅暖白，重点地点沿用淡彩。缩小窄屏控件并调整首屏取景。地图仍为非等比例示意，未更改门牌、坐标、道路或史料。

Chrome 加载本地 Web 构建，检查 [320 × 620（归档）](archive/day2-web-home/home-white-320.png) 和 [390 × 780（归档）](archive/day2-web-home/home-white-390.png)，两种尺寸均可点击 51 号院打开介绍。agy 截图和代码复核通过，部分控件覆盖卡片空白边角。原生与 Web 类型检查、Web 构建、Jest 4 项测试通过，包括 51 号对准南侧支路、沿街顺序和参照门牌分离。尚未验证 Android 真机。

### 悬浮控件分层（2026-12-22 历史记录）

首页无通栏，图鉴和手记共用白底，标题与概览、搜索共用浮层。指南针放在右侧。地图上下边缘渐隐，装饰层不接收触摸。Chrome Web 构建的 [320 × 620（归档）](archive/day2-web-home/float-320.png) 和 [390 × 780（归档）](archive/day2-web-home/float-390.png) 首屏经过目视及 agy 复核。两种尺寸均试点 51 号院、关闭卡片、拖动地图、放大和点击回中。自由拖动时地标可经过控件下方，首屏构图检查不保证任意视角无遮挡。Android 真机待验。
