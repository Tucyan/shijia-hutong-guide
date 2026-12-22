# 技术方案横向对比（`REQ-TECH-01`）

- **当前有效决策**：**`React Native + TypeScript`（Android 优先，Offline-First 本地 SQLite + 上线期同步 API 预留）**（见 [ADR-003](adr-003-react-native-android.md)）；**五页面架构与录音文件语音方案**见 [ADR-005](adr-005-five-pages-persona-recorded-audio.md)。
- **历史决策记录**：首轮推荐「纯静态 HTML5 + CSS3 + JS + JSON」（[ADR-001](adr-001-topic-and-stack.md)）→ 第二轮确认「前后端分离 React + TS + Vite + Node API + SQLite」（[ADR-002](adr-002-react-ts-node-sqlite.md)），均已被替代但保留作比选依据。
- **本机环境实测（2026-12-21）**：`Node v24.11.1`、`npm 11.6.2`、`Python 3.11.9`、`OpenJDK 17.0.17+10-LTS`（Microsoft）；已安装 Android Studio 与 SDK（`android-35/36/37.0`、`build-tools 34.0.0–37.0.0`、`ndk 27.1.12297006`[另存 `broken-codex` 残留目录]、AVD `Pixel_9a`）；**缺口**：`ANDROID_HOME`/`ANDROID_SDK_ROOT` 未配置，`adb`/`gradle`/`emulator` 不在 `PATH`，无已连接真机。

## 1. 第一、二轮方案回顾（历史基线）

| 方案 | 核心特点 | 最终结论 |
|---|---|---|
| 组合 1：微信小程序 + 云开发 | 需开发者工具、AppID、扫码与云配额 | 未采纳 |
| 组合 2：Java Swing + SQLite | 桌面端 UI 打磨成本高、缺 WiX 无法打 `.exe` | 未采纳 |
| 组合 3：纯静态 HTML5 + CSS3 + JS + JSON | 零依赖最快，但不满足安卓 App 部署上线定位 | 被 [ADR-002](adr-002-react-ts-node-sqlite.md) 替代 |
| 方案 A：`React + TS + Vite + sql.js` | 浏览器 WASM SQLite，无后端与原生能力 | 未采纳 |
| 方案 B：`React + TS + Vite + Node API + SQLite` | 适合 Web 演示，但不具备原生安卓拍照/相册/离线 APK 上架形态 | 被 [ADR-003](adr-003-react-native-android.md) 替代 |

## 2. 第三轮：安卓移动端技术栈对比（面向部署上线）

| 维度 | 原生 Kotlin + Compose | Flutter | **React Native + TypeScript（已确认）** |
|---|---|---|---|
| 团队现有技能衔接 | 需新学 Kotlin/Compose 生态 | 需新学 Dart | **最佳（无缝衔接 React + TS 工程认知）** |
| 相机、相册、系统分享、本地音频播放、本地 SQLite | 原生最强 | 成熟插件生态 | **成熟（社区/Expo 原生模块覆盖完整）** |
| 3D 体素与 SVG 矢量图 | SceneView/OpenGL 调试重 | 偏重（需 Impeller/插件） | **灵活（`react-native-svg` + 离线 WebView/Three.js 快路径）** |
| 后续扩展至 iOS / 跨端 | 仅限 Android | 跨端强 | **跨端强（Android 优先，未来低成本扩展）** |
| 5 天工期风险 | 高 | 中–高 | **高（靠离线优先、模块分级与 30min Spike 控制）** |

## 3. RN 工程内部关键选型候选（待 Day 2 实测锁版）

| 子问题 | 候选 A | 候选 B | 当前推荐倾向 |
|---|---|---|---|
| **工程脚手架** | **Expo（Prebuild / Dev Client + 本地 Android Gradle 构建）**：模块 API 统一（`expo-sqlite`、`expo-image-picker`、`expo-media-library`、`expo-haptics`、`expo-sharing`），减少手动改原生 XML/Manifest 踩坑 | **Bare RN CLI（`@react-native-community/cli`）**：完全掌控 `android/` 目录，零 Expo 层依赖，但需逐个排雷 Gradle/NDK/新架构兼容 | **已选 Bare RN CLI `0.81.6`**（见 `app/`，显式锁定 NDK `27.1.12297006` 与阿里云 Maven 镜像） |
| **SQLite 驱动** | `expo-sqlite`（Expo 体系集成度高、支持同步/异步事务） | `op-sqlite` / `react-native-sqlite-storage`（Bare 体系，注意 NDK 与新架构兼容） | 随脚手架联动实测；均以纯文本 `schema.sql` + `seed.sql` 为单一事实源 |
| **体素胡同 3D** | **离线内嵌 WebView + 本地 Three.js `InstancedMesh`**：网页端可先调试，Android 离线加载 `assets/`，开发速度最快 | **`expo-gl` + `three` 原生 GL**：无 WebView 桥接，但 Android 模拟器/新架构兼容排雷耗时 | **优先 WebView + Three.js**；Day 2 限 30 分钟验证，失败立即降级为 **2.5D 等距体素 Canvas/SVG** |
| **语音播报（`FUNC-AUDIO-01` · 额外功能）** | **本地随包预录音频文件（`.m4a` / `.mp3`，`recorded_audio`，已确认方向 · [ADR-005](adr-005-five-pages-persona-recorded-audio.md)）**：音质稳定、避开厂商 ROM 中文 TTS 缺失问题，需管控录制工时、授权与 APK 体积 | **Android 系统 TTS**（原方案已归档，见 [归档基线](../03-design/archive/day1-5tab-persona-tts-baseline.md)）：曾存在“模拟器可播、真机不可播”风险 | **改为采用录音文件实现**（非 P0 阻塞，保留文字讲稿兜底；本地播放路径/编码/音频焦点仍须真机实测，未录制完成前不得虚构） |
| **拍照与打卡** | `expo-image-picker` / 系统相机 Intent（稳妥、兼容模拟器与相册兜底） | `react-native-vision-camera`（自定义取景框强，但原生权限/编译更重） | **MVP 优先系统相机/相册选择器**，上线期按需升级自定义相机取景叠框 |
| **手记与图鉴导出** | **`react-native-view-shot`** 截取高分 RN/SVG 视图 PNG + 保存相册 + Android 系统 Share Sheet | 原生 Canvas/Skia 离屏绘图 + PDF 生成（`react-native-print`） | **MVP 手记导出页用 ViewShot PNG（3:4/1:1/9:16）**；多页 PDF 折页放 P2/上线期 |
| **后端与上线部署** | MVP 纯本地离线运行（`DataRepository` 抽象） | V1.x 上线期接入轻量只读同步 API + 对象存储 CDN | **两阶段演进**：Day 1–5 不搭云端，避免分散工期与答辩断网风险 |

## 4. 地图、图片与版权合规策略

- **俯视简约地图**：延续不使用高德/百度付费 JS API、不批量抓取 OSM 瓦片原则；采用基于 OSM `WGS-84` 坐标线性投影的自研 **`react-native-svg` 矢量平面图**（断网不白屏，未来可叠加原生 GPS 蓝点）。
- **图片策略**：经核验 CC/PD 协议并本地打包的少量图片 + **原创统一风格 SVG 门楼插画兜底**（按需署名，记录于规划的 `assets/images/CREDITS.md`）。
- **电子印章与体素模型**：全部原创绘制，显式标注「App 原创电子纪念章（非官方实体章）」与「体素风格示意沙盘（非测绘复原模型）」。

## 5. 关键工程坑点与应对

- **国内下载与镜像**：npm、Gradle（`settings.gradle`/`init.gradle` 阿里云等可信镜像）与 Maven 须提前配置；单命令耗时重试不超过 3 次。
- **NDK 残留与环境变量**：Day 2 需先设置 `ANDROID_HOME`、加入 `platform-tools` 到 `PATH`，并显式确认 `ndkVersion` 避开 `27.1.12297006.broken-codex`。
- **APK 体积与二进制控制**：Git 排除 `node_modules/`、`android/app/build/`、APK/AAB、签名 keystore、运行时 `.db` 与用户拍照样本；仅提交源码、锁文件、纯文本 SQL 及合规静态资源。
