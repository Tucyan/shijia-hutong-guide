# 静态资产怎么管理

对应 SCORE-02、FUNC-VOXEL-01、DOC-02、RISK-01。基线已同步至 `fec659e`（体素 142 项 SHA-256 校验仍以 `3feb58b` 实测为准，未重跑构建脚本）。

![图 08 静态资产的版本管理与离线交付](figures/assets.svg)

## 现场讲法（约 45 秒）

“以街边的灯笼为例，灯笼做成可复用构件，建筑引用构件，街景再摆放建筑。换颜色可以查色板，改造型可以找到模型，查依据可以看旁边的说明文件。我们把这些文件和代码一起放进 Git。桌面预览和安卓内嵌页面同名，有一次更新街景把安卓专用交互覆盖了。后来保留新版街景，恢复移动、罗盘和拍照接口，再核对安装包里的文件。这个问题说明，模型文件齐全，也需要检查它在客户端里能否操作。”

## 哪些文件归谁管

下表为后续维护分工建议。修改人负责提交源文件，接手人按右栏检查。

| 资产 | 维护建议与源文件 | 更新与验收 |
|---|---|---|
| 首页图标与印章 | 王瑔涛维护[六份 SVG 登记表](../../app/src/assets/svg/index.ts)及[正式组件](../../app/src/components/icons/FormalHomeAssets.tsx) | 图鉴、手记各一份，北京记忆两种印色（朱文现接入离线 WebP，白文留 SVG），漫游按钮两种状态。地点徽章和地图符号另见 [HutongIcons](../../app/src/components/icons/HutongIcons.tsx) 与 [MapArtwork](../../app/src/components/icons/MapArtwork.tsx) |
| 离线 AI 水彩插画 | 集中登记于 [poiArt.ts](../../app/src/assets/images/poiArt.ts)（`app/src/assets/images/`，目录共 **29 个 `.webp`、`2,264,844` B ≈ `2,211.8 KB`**） | 10/13 建筑徽章与空相册取景框（`badges/`，`499.9 KB`）、10 处故事主图 + 1 张待补充底图（`heroes/`，`1,302.9 KB`）、5 款白边贴纸（`stickers/`，`75.9 KB`）、启动页与朱文方印（`197.7 KB`）；原 `gate_autumn.webp`（`143,246` B）在 `0b67177` 取消引用（暂留目录及 APK 资源中待后续清理）；`20/27/13` 徽章留 SVG |
| 离线 AI 语音讲解 | `app/android/app/src/main/assets/audio/h01-pXXX.m4a`（共 **13 个 M4A、`3,176,829` B ≈ `3.03 MB` / `505.8s`**），见 [ADR-010](../01-research/adr-010-offline-ai-narration.md) | `Edge TTS · zh-CN-XiaoxiaoNeural` 单声道 24 kHz 48 kbps AAC-LC；`build.gradle` 配置 `noCompress 'm4a'` 零解压读取，由 `ShijiaAudioModule.kt` 原生播放，保留 `audio_script` 与 AI 署名 |
| Android 桌面图标 | 源图 [hutong-icon.png](../01-research/assets/hutong-icon.png)（`H01-M012`，`1254×1254`）→ `app/android/app/src/main/res/` 下 **18 个 `hutong*` 文件（`427.1 KB`）** | 五档密度 `hutong.png`/`hutong_foreground.png`/`hutong_round.png` + `mipmap-anydpi-v26` + `values/hutong_icon.xml`；胡同意象示意图，不计入实拍素材 |
| 地点与路线 | 冯子轩核来源和地点 ID，王子熙同步[建表](../../app/src/db/schema.sql)、[种子](../../app/src/db/seed.sql)及[包内 SQL 文本](../../app/src/db/sqlAssets.ts) | [数据层测试](../../app/__tests__/DataLayer.test.ts)检查一致性。初始化用非破坏式更新，用户表独立保留 |
| 体素素材 | 王瑔涛核造型与场景，冯子轩核依据。例如[西口模型](../../assets/voxel/models/landmark-west-entrance/model.json)与[同目录元数据](../../assets/voxel/models/landmark-west-entrance/meta.json) | assetId 关联几何与来源说明，revision 表示修订。meta 记录参考、推断、许可和课程预览范围。[可复用灯笼](../../assets/voxel/components/lantern.json)、[场景](../../assets/voxel/scenes/shijia-hutong.json)与[色板](../../assets/voxel/palettes/shijia-real-sampled-v1.json)分开保存 |
| 安卓内嵌场景 | 王子熙负责[安卓资源](../../app/android/app/src/main/assets/web3d/index.html)和[客户端接口](../../app/src/native/VoxelView.tsx)，王瑔涛复测 | 加载离线文件，检查 13 点名单、罗盘、移动、附近提示、取景及失败降级。场景标注“示意沙盘 · 非测绘复原” |
| 参考照片与原型 | 冯子轩查[资料来源](../01-research/source-register.md)及[资产规范](../01-research/asset-guidelines.md)，王瑔涛维护[旧稿归档](../03-design/archive/README.md) | 参考图下载目录和图板留在本机，未经授权的实拍不随包发布。电子印章标注“App 原创 · 非官方实体章” |
| 游客照片与导出 | 王子熙维护[原生媒体模块](../../app/android/app/src/main/java/com/com.shijiahutong.guide/ShijiaMediaModule.kt) | 导入图片复制到私有 filesDir/user-photos，SQLite 记录地址。相机临时文件和导出缓存分开。[忽略规则](../../.gitignore)排除用户照片目录、运行库、签名密钥和安装包 |

## 构建时到底校验了什么

1. [构建脚本](../../scripts/validate_and_build.py)读取场景、模型和构件，按 JSON Schema、资源 ID、课程用途、引用关系和色值校验，生成[依赖清单](../../assets/voxel/manifest.json)。[场景入口](../../src/web3d/main.js)、数据和 Three.js 许可等打入[单文件桌面预览](../../dist-web3d/index.html)。
2. 本次按清单逐文件重新计算 SHA-256，**142/142 一致**，包括 130 份模型、10 份构件、1 份场景、1 份色板。另有 130 份 meta.json，不在这 142 项内。清单没有覆盖安卓页面或全部脚本，也不能证明素材已获发布授权。两份 SQL 与嵌入文本统一换行后相同。
3. [桌面点位契约](../../scripts/data/pois-voxel-contract.json)仍为 15 条，安卓当前数据为 18 条候选、13 处展示。桌面预览缺少安卓内嵌页面中的 VERIFIED_POIS、speed-pad、headingDeg 和 _photoCore。构建脚本输出到 dist-web3d，安卓资源需单独合并。
4. [恢复记录](../04-process/session-logs/018-day4-web3d-restore-camera-fix-and-apk.md)说明 eb70299 如何保留东段街景并恢复安卓交互。[VoxelView 测试](../../app/__tests__/VoxelView.test.tsx)可检查内嵌文件。发布前还应检查 APK 中的实际资源，并在飞行模式下操作。建议后续把安卓页面生成和桥接检查加入同一构建任务，减少人工覆盖风险。
