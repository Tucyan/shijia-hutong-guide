# ADR-010：接入离线随包 AI 合成语音讲解（Edge TTS）

- **决策编号**：ADR-010
- **日期**：2026-12-24（Day 5）
- **状态**：**已确认并落地**
- **替代关系**：
  - **部分替代** [ADR-005](adr-005-five-pages-persona-recorded-audio.md) 第 5 节“录音本期不做、仅保留文字讲解稿与提示「录音待提供」”的收敛口径；
  - **保留** ADR-005 的核心原则：**不调用 Android 系统 TTS**，音频以本地随包 `recorded_audio` 文件形式离线播放，保留 `audio_script` 文字讲解稿用于无声阅读与异常兜底。
- **关联需求**：`FUNC-AUDIO-01`、`FUNC-VOXEL-01`、`R-TECH-05`

## 1. 背景与方案选型

为提升体素漫游页的沉浸式讲解体验，在兼顾 **Offline-First**、包体积预算与答辩前工期的约束下，选用 **`edge-tts`（微软神经语音 `zh-CN-XiaoxiaoNeural`，语速 `-6%`）** 批量将 13 处已核验展示点位的 `audio_script` 预合成为离线音频，再经 FFmpeg 转码为单声道 AAC/M4A 随 APK 打包。

- **编码规格**：AAC-LC / `.m4a`，单声道，24 kHz，48 kbps，`-movflags +faststart`
- **资产路径**：`app/android/app/src/main/assets/audio/h01-pXXX.m4a`（并在 `app/android/app/build.gradle` 配置 `androidResources { noCompress 'm4a' }`，确保 `AssetManager.openFd()` 直接零解压读取）
- **总量统计**：**13 个文件**，总时长 **505.8 秒**（约 8 分 26 秒），总体积 **3,176,829 B（约 3.03 MB）**

## 2. 音频清单与时长明细

| 点位 ID | 文件路径 | 时长（s） | 体积（KB） | 讲稿字数 |
|---|---|---:|---:|---:|
| `H01-P001` | `audio/h01-p001.m4a` | 42.1 | 260.2 | 184 |
| `H01-P002` | `audio/h01-p002.m4a` | 39.2 | 240.1 | 173 |
| `H01-P003` | `audio/h01-p003.m4a` | 37.9 | 233.9 | 176 |
| `H01-P004` | `audio/h01-p004.m4a` | 40.3 | 245.2 | 188 |
| `H01-P006` | `audio/h01-p006.m4a` | 39.2 | 242.6 | 176 |
| `H01-P007` | `audio/h01-p007.m4a` | 39.3 | 237.4 | 176 |
| `H01-P011` | `audio/h01-p011.m4a` | 42.0 | 256.5 | 193 |
| `H01-P012` | `audio/h01-p012.m4a` | 37.4 | 231.7 | 174 |
| `H01-P013` | `audio/h01-p013.m4a` | 41.2 | 249.8 | 184 |
| `H01-P014` | `audio/h01-p014.m4a` | 36.4 | 222.6 | 167 |
| `H01-P016` | `audio/h01-p016.m4a` | 39.6 | 243.1 | 169 |
| `H01-P017` | `audio/h01-p017.m4a` | 36.8 | 225.5 | 172 |
| `H01-P018` | `audio/h01-p018.m4a` | 34.4 | 214.0 | 157 |

> 其余 5 条未核验候选（`P005/008/009/010/015`）保持 `audio_path = NULL`、`audio_duration_sec = NULL`。

## 3. 工程实现与真实性约束

- **原生播放模块**：新增零第三方依赖的 [ShijiaAudioModule.kt](../../app/android/app/src/main/java/com/com.shijiahutong.guide/ShijiaAudioModule.kt)（基于 Android 原生 `MediaPlayer` + `AudioFocusRequest`），通过 `app/src/native/audio.ts`（含 `audio.web.ts` 降级）向 JS 暴露 `playNarrationAsset` / `stopNarration` / `subscribeAudioState`。
- **界面联动**：在 `App.tsx` 统一管理单实例播放状态 `playingAudioSpotId`，同步驱动漫游页附近建筑卡片（`RoamScreen.tsx`）与体素内详情弹层（`SpotStoryModal.tsx`）的「播放讲解 ↔ 停止讲解」按钮；退出漫游或卸载时自动停止释放；异常时提示「播放失败，请查看文字讲解稿」。
- **署名与真实性**：`app/src/db/seed.sql`（及同步生成的 `sqlAssets.ts`）中 13 处核验点位的 `audio_credit` 统一如实标注 **`AI 语音合成（Edge TTS · zh-CN-XiaoxiaoNeural）`**，绝不虚构真人配音或官方录制。
