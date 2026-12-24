# 会话 019 · Day 5 AI 水彩资产全量替换、45 号体素备注与真机实测验收

- **时间**：`2026-12-24 13:45–14:55`
- **阶段**：Day 5 准备阶段
- **前置基线**：`1c255b5`（`style(atlas): 优化空相册纯色占位为原创胡同画册矢量取景框`）
- **产出提交**：`298f683`（`feat(assets,roam): 接入 18 个离线 AI 水彩 WebP 并补 45 号体素艺术加工备注`）+ 本次文档同步提交

## 1. 本次目标与已完成工作

1. **全仓 SVG 盘点与替换评估**：
   - 核查运行时 6 份登记 `.svg` 与 13 个导入 `react-native-svg` 的源码文件（`assets/web3d/index.html` 与 `src/web3d/` 内 **0 个 `<svg>`**）。
   - 明确分层：P0/P1 适合替换（启动插画、通用门楼插画、5 款贴纸、朱文方印、10 处有实拍参考的建筑徽章/空相册框）；功能图标、实时罗盘、小地图、导出点线、交互地图底图与 `Traveler` 步行角色保留 SVG。
2. **13 处点位本地实拍参考图盘点与单层集中归档**：
   - 逐一开图目视核验清晰度、水印、人像及许可，在 `docs/01-research/poi-photos-13/` 建立单层集中归档文件夹与 [台账 README](../../01-research/poi-photos-13/README.md)（共 **10/13 处、21 张本地参考图**；`.gitignore` 已忽略二进制，仅跟踪 `README.md`）。
   - 收录用户新增 **`55 号` 3 张**、**`53 号` 好园 2 张**、**`24 号` 博物馆 1 张**（均同步备存 `voxel-refs/downloads/`）；按用户确认保留 **`11 号` 汇图参考图**（标注 `REFONLY`）；视频字幕中未获档案核验的说法（如 55 号李维汉年份、53 号张治中/范汉杰）严格不入定论。
   - 仍待收集实拍参考图：**`20 号`、`27 号`、`13 号`**（3 处，继续保留原 SVG）。
3. **45 号垂花门事实备注（仅体素世界）**：
   - 确认 `45 号` 垂花门实际位于私人住宅院内不对外开放（现有两张参考图亦为院内拍摄），体素世界保留临街版本视作艺术加工。
   - **仅在体素世界内**添加备注：`RoamScreen.tsx`（附近建筑卡 `voxel-artistic-note`）、`SpotStoryModal.tsx`（仅 `requireVoxelPhoto && spot.id === 'H01-P007'`）、`VoxelCaptureModal.tsx`（命中 `H01-P007`）；普通图鉴/主页/手记不受影响。
4. **18 个离线 AI 水彩 WebP 资产接入（`908.8 KB`，零外部 CDN）**：
   - 统一由 `app/src/assets/images/poiArt.ts` 管理（附 `images.d.ts` 类型声明）：
     - **10/13 处建筑插画**（`badges/*.webp`：`59/55/53/51/47/45/24/33/22/11`，其中 `45 号` 已按真实红木垂莲柱修正重绘，废弃此前误画莲花灯的草案）→ 同时驱动 `SpotEmblemIcon` 徽章与 `SpotPhotoPlaceholder` 空相册取景框；
     - **5/5 款手账贴纸**（`stickers/*.webp`：`ginkgo/persimmon/gate/cat/seal`，白边模切透明底）→ `StickerSvg`；
     - **3 处全局主视觉**：`splash_hutong.webp`（`GuideLoadingScreen`）、`gate_autumn.webp`（`HutongGateIllustration`）、`seal_beijing_jiyi.webp`（`BeijingJiyiSeal` 朱文，`baiwen` 保留 SVG 兜底）。
   - 导出前目视 QA 修正了 `11 号` 与 `ginkgo` 上传图顺序互换问题。
5. **测试修正与全量自动化验证**：
   - `VoxelRoamInteraction.test.tsx`：保持 `voxel-nearby-card` 2 个直接子节点结构并新增 `voxel-artistic-note` 断言。
   - `VoxelCaptureModal.test.tsx`：因 `SpotEmblemIcon` 新增 `<Image>`，将 `findAllByType(Image).toHaveLength(1)` 收紧为校验 `source.uri === 'file:///ok.jpg'`。
   - `npx tsc --noEmit` 退出 `0`；全量 Jest **`15/15` 套件 / `112/112` 用例通过**。
6. **`arm64-v8a` Release APK 重打包与真机验证**：
   - 构建 `app/android/app/build/outputs/apk/release/app-release.apk`：**`19,776,788` B**（较旧基线 `18,797,878` B 增 `~979 KB`），SHA-256 `C975E873FD35A4C0BF0A5EF227348513455EADCDA9890BBACC3C16C149ADDB85`，APK ZIP 内实计 **`18` 个 `.webp`** 全部打入。
   - 安装至真机 **`Xiaomi 23117RK66C`（`f0a9da3d`）**（未动 `emulator-5554`），实测核验主页方印、图鉴上下屏（10 AI + 3 SVG）、13 点图鉴海报、`51/24/22/11` 详情页徽章与空相册取景框、`45` 号图鉴无体素备注、`53` 号故事卡、手记导出双模板、搜索小尺寸徽章与体素漫游竖屏 HUD；临时 `/sdcard/_qa*` 已清理。

## 2. 诚实未测与遗留项

- 启动加载页 `GuideLoadingScreen` 因 Release 冷启动 `<350 ms` 未抓到瞬时帧（`splash_hutong.webp` 已确认打入 APK `res/HC.webp`）。
- 真机已存在 1 篇用户手记 `好好`，为保留数据未清空测手账空状态 5 款贴纸（WebP 已确认全部打入 APK）。
- 体素内 `45 号` 实时附近卡片备注由 `VoxelRoamInteraction.test.tsx` 单测验证，图鉴侧已实机确认不显示。
- 课程正式 `x86_64` 安卓模拟器（`Pixel_9a`）全量回归、最终 PPT、`formal-doc-pack.html` 导出核页（≤10 页 A4）、备份录屏及 `20/27/13` 号后续补图仍待推进。
