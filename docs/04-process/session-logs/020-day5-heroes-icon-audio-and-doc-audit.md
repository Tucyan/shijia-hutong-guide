# 会话 020 · Day 5 故事主图/自适应图标/离线 AI 语音收口与全仓文档一致性审计

- **时间**：`2026-12-24 15:31–16:10`
- **阶段**：Day 5 准备阶段
- **前置基线**：`62e05ee`（文档同步至 18 个离线 WebP 与 `298f683` 实机基线）
- **涉及代码提交**：`0b67177`、`6fd9441`、`fec659e` + 本次文档审计提交

## 1. 三项前置功能提交核对（`0b67177`–`fec659e`）

1. **`0b67177`（故事主图与手记导出留空插画）**：
   - 新增 `app/src/assets/images/heroes/` 共 **11 个 WebP（`1,334,216` B ≈ `1,302.9 KB`）**：10 处点位专属 `hero_pXXX_*.webp` + 1 张通用 `hero_pending.webp`（`20/27/13` 留空底图）。
   - `SpotStoryModal.tsx` 与 `JournalExportScreen.tsx` 改用 `HutongGateIllustration(spotId)` 并按 `getHeroLabel` 标「风格化插画 · AI生成」/「待补充」；`JournalScreen.tsx` 同步空照片提示文案。
   - 核查发现原通用 `app/src/assets/images/gate_autumn.webp`（`143,246` B）已从 `poiArt.ts` 取消引用（源码/测试中 `0` 引用），仍存在于目录及当前 APK 的 29 个 `.webp` 资源中，记录待后续清理。
2. **`6fd9441`（院门与橘猫 Android 自适应桌面图标）**：
   - 新增源图 `docs/01-research/assets/hutong-icon.png`（`1254×1254`、`2,351,513` B、SHA-256 `DFB9C34DF1C59230C8E509B39112874D257654F675C5302A685F9C118068AC51`），已登记于 `source-register.md` 为 `H01-M012`（胡同意象示意图，不对应具体院落，不计入实拍素材）。
   - `app/android/app/src/main/res/` 新增五档密度 `hutong.png`/`hutong_foreground.png`/`hutong_round.png` 及 `mipmap-anydpi-v26/hutong*.xml`、`values/hutong_icon.xml` 共 **18 个文件（`427.1 KB`）**，`AndroidManifest.xml` 已启用。
3. **`fec659e`（[ADR-010](../../01-research/adr-010-offline-ai-narration.md) 离线随包 AI 语音讲解）**：
   - 新增 `app/android/app/src/main/assets/audio/h01-pXXX.m4a` 共 **13 个 M4A（`3,176,829` B ≈ `3.03 MB` / `505.8s`）**，`Edge TTS · zh-CN-XiaoxiaoNeural`（语速 `-6%`）转单声道 24 kHz 48 kbps AAC-LC；`build.gradle` 配置 `androidResources { noCompress 'm4a' }`。
   - 新增第 **5 个**项目内原生 Kotlin 模块 `ShijiaAudioModule.kt`（`MediaPlayer` + `AudioFocusRequest`，注册于 `ShijiaNativePackage.kt`）及 JS 封装 `audio.ts`/`audio.web.ts`；`App.tsx` 统一管理单实例 `playingAudioSpotId`，同步驱动 `RoamScreen.tsx` 与 `SpotStoryModal.tsx`「播放讲解 ↔ 停止讲解」，退出漫游自动停止释放，异常提示查看文字讲解稿。
   - `seed.sql` / `sqlAssets.ts` 已为 13 处核验点位填入 `audio_path`、`audio_duration_sec` 与 `audio_credit = 'AI 语音合成（Edge TTS · zh-CN-XiaoxiaoNeural）'`（5 条未核验候选保持 `NULL`），**全局绝不调用 Android 系统 TTS**。
4. **本地最新 APK 产物核查（不入 Git）**：
   - 路径：`app/android/app/build/outputs/apk/release/app-release.apk`
   - 体积与时间：**`24,648,163` B（`23.51 MB`）**，`2026-12-24 15:41:20`，架构 **`arm64-v8a`**
   - SHA-256：`81BD25335CDB7983F80F37F9F2F3D49B4A6023F781C53C12976FEDE2F783BE41`
   - ZIP 清单实查：共 `541` 项，含 **`29` 个 `.webp`（`2,264,844` B）**、**`13` 个 `.m4a`（`3,176,829` B）**、`assets/web3d/index.html`（`1,397,405` B）。
   - **真实性边界**：该新包尚未记录实机或模拟器运行验收，严禁标为已实测通过。

## 2. 全仓文档一致性、时效性审查与归档核查

1. **消除过时口径与自相矛盾**：
   - 修正 `AGENTS.md`（原同段内并存「仅提示录音待提供」与「ADR-010 已落地」冲突）及 `docs/README.md`、`app/README.md`、`app/src/native/README.md`、`app/src/integration/UI_WIRING.md`、`docs/00-course-requirements.md`、`poi-data-sheet.md`、`poi-photos-13/README.md`、`hutong-summary-half-page.md`、`project-plan.md`、`requirements-and-priority.md`、`design-spec.md`、`engineering-guidelines.md`、`voxel-assets.md`、`formal-home-assets.md`、`bugs.md`、`collaboration.md`、`quality-gates.md`、`risk-and-contingency.md`、`reviews/README.md`（新增 `REV-003`）、`integration-test-day3.md`、`system-test-day4.md`、`user-manual.md`、`decision-log.md`、`static-assets.md`、`engineering.md`、`defense-outline-and-script.md`、`ppt-content.md`、`project-summary.md`、`team-and-ai.md` 与 `formal-doc-pack.html`。
   - 更新图 06 [architecture.svg](../../06-summary-defense/figures/architecture.svg) 补入 `audio` 原生播放模块；在 [assets/README.md](../../01-research/assets/README.md) 补登 `H01-M012`（院门与橘猫桌面图标源图）。
   - 同步 [evidence-index.md](../../06-summary-defense/evidence-index.md) 文档清单与 Git 提交索引至最新快照。
2. **归档与截图排查**：
   - 确认 `docs/02-plan/archive/`、`docs/03-design/archive/`、`docs/04-process/tests/archive/`、`docs/06-summary-defense/archive/` 已妥善归档旧原型、旧概念图、Day 2 Web 首页截图、Day 2 体素报告、Day 3 接力计划、旧版 10 点安卓测试截图（`61 + 7` 张）与旧答辩幻灯片；`docs/03-design/formal-home-*.jpg` 保留作 Day 2 视觉布局参考（已标时效）。
   - 精确核查仓库根 `qa-renders/`（96 张，`scripts/preview-test.cjs` 与 `scripts/plate_index.py` 输出路径）：`40` 张由现行文档引用（`voxel-assets.md` 37 张 + `ppt-content.md` 3 张）、`51` 张仅由归档 `day2-voxel-delivery-report.md` 引用、`5` 张未被正文引用（`fly.jpg`、`gate-11.jpg`、`gate-22.jpg`、`gate-45.jpg`、`lane.jpg`，其中 `fly.jpg` 为脚本直出），已修正 [docs/03-design/archive/README.md](../../03-design/archive/README.md) 中的统计误差。
   - **未动项**：保留未跟踪本地工作目录 `.workbuddy/`（不纳入 Git 提交）；保留 `app/src/assets/images/gate_autumn.webp` 源码文件（仅在文档注明未引用残留待清理）；未改动 `day5.md` / `standups/day5.md` 状态（避免虚构未执行的站会/答辩结论）。

## 3. 遗留待办

- 在实机或 `x86_64` 安卓模拟器（AVD `Pixel_9a`）验证 `fec659e` 音频新包（`IT-08` 播放/停止/音频焦点/退出释放/异常兜底、新故事主图与自适应桌面图标及 13 点全量回归）。
- 实测浏览器打印导出 `formal-doc-pack.html` 核页（**≤10 页 A4**），制作最终 PPT、录制备份演示视频并完成 Day 5 正式答辩。
- 视需要清理未引用残留 `app/src/assets/images/gate_autumn.webp`，补收 `20/27/13` 号实拍参考图，并跟进 `BUG-005`（短笔记 UI）与 `BUG-007`。
