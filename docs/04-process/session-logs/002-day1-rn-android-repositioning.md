# 会话 002 · Day 1 定位修正为可部署上线 RN 安卓移动 App

- **日期与时段**：`2026-12-21 15:51–16:15`（东八区，Day 1 下午实训场次）
- **所属阶段**：Day 1（需求分析、定位修正与设计收尾；**尚未创建产品工程代码**）
- **基线与分支**：`main`（接续 `8a213ba` → 本次修订提交区间 `d6c88dc`..）
- **关联需求**：`REQ-BG-01`、`REQ-TECH-01`、`FUNC-CORE-01`~`04`、`FUNC-UX-01`~`04`、`FUNC-AUDIO-01`、`FUNC-VOXEL-01`、`FUNC-JOURNAL-01`、`FUNC-STAMP-01`、`EXT-01`/`03`/`05`/`06`、`RISK-01`

## 一、本次会话目标

按用户 2026-12-21 指令，继续完善 Day 1 基线：将软件整体定位修正为**计划最终部署上线、主要服务于安卓移动设备**的文化漫游 App，技术栈更正为 **`React Native + TypeScript`（Android 优先）**，并重构五大核心功能与设计文档/原型。

## 二、已完成工作与产出清单

1. **新增决策与本机环境实测（`d6c88dc`）**：
   - 新增 [ADR-003](../../01-research/adr-003-react-native-android.md)（替代 [ADR-002](../../01-research/adr-002-react-ts-node-sqlite.md)，保留 ADR-001 选题与历史替代链）；
   - 更新 [tech-comparison.md](../../01-research/tech-comparison.md)、[hutong-summary-half-page.md](../../01-research/hutong-summary-half-page.md)、[H01-shijia.md](../../01-research/candidates/H01-shijia.md)；
   - 实测本机环境：`Node v24.11.1`、`npm 11.6.2`、`Python 3.11.9`、`OpenJDK 17.0.17`、`gh` 登录账号 `Tucyan`；已安装 Android Studio 与 SDK（`android-35/36/37.0`、`build-tools 34–37`、`ndk 27.1.12297006`[另存 `broken-codex` 残留目录]、AVD `Pixel_9a`）；缺口：`ANDROID_HOME`/`ANDROID_SDK_ROOT` 未设、`adb`/`gradle`/`emulator` 未入 `PATH`、无真机连接。
2. **计划、优先级与五天排期重构（`44c7472`）**：
   - 更新 [project-plan.md](../../02-plan/project-plan.md)、[requirements-and-priority.md](../../02-plan/requirements-and-priority.md)、[task-allocation.md](../../02-plan/task-allocation.md)；
   - 明确**两阶段交付边界**（课程 5 天 MVP 离线优先 APK vs 课后 V1.1+ 云端同步/商店上架）与社交传播模板规格（`3:4` 小红书首选 / `1:1` 朋友圈 / `9:16` 快拍）。
3. **移动架构、8 表 SQLite DDL 与五屏手机原型（`c9d85de`）**：
   - 更新 [design-spec.md](../../03-design/design-spec.md)：4 核心表 + 4 扩展表 = **8 张物理表**（`hutongs`/`pois`/`routes`/`route_stops`/`user_marks`/`stamp_records`/`journal_entries`/`journal_media`），`ON DELETE RESTRICT` 防重导误删用户数据；
   - 更新 [engineering-guidelines.md](../../03-design/engineering-guidelines.md)；
   - 重写 [day1-prototype.html](../../03-design/archive/day1-prototype.html)：单文件零外链 Android 五屏交互草图（导览地图、景点+语音讲解、Canvas 体素 3D 示意沙盘、3 套潮流海报模板+live 编辑+文案复制、电子拍照打卡盖章册+动效+导出预览+2 页 A4 横向打印摘要）。
4. **全仓规范、测试、手册与答辩材料同步（`03f824f` 及后续提交）**：
   - 同步 `AGENTS.md`、`docs/README.md`、`docs/00-course-requirements.md`、`collaboration.md`、`quality-gates.md`、`risk-and-contingency.md`；
   - 同步 Day 3/4 测试模板、Day 1–5 站会与日报、[user-manual.md](../../05-manual/user-manual.md)、[project-summary.md](../../06-summary-defense/project-summary.md)、[defense-outline-and-script.md](../../06-summary-defense/defense-outline-and-script.md)。

## 三、实际验证结果

- **8 表 SQLite DDL（Python `sqlite3` `:memory:`）**：成功创建 8 张表；7 项反例约束测试全部通过（`range_pending` 带坐标、非法 `audio_kind`、`geo_source='none'` 带坐标、非法 `template_id`、非法 `aspect_ratio`、非法 JSON、`ON DELETE RESTRICT` 拦截父表删除）。
- **移动端原型 `day1-prototype.html`**：`EXTERNAL URLS: 0`；`<script>` 经 `node --check` 退出码 `0`。
- **Markdown 相对链接检查**：已复核 `55` 份 `.md` 文件、共 `306` 条相对链接，断链 **`0`**。
- **旧栈残留检查**：有效文档中无未标注的 Web 旧方案残留（仅保留 `ADR-001/002/003` 替代说明、`day1` 站会/日报历史记录与 `session 001` 快照）。

## 四、遗留事项与 Day 2 入口

- **待用户授权**：尚未创建 RN 产品工程；授权启动 Day 2 后第一步配置 `ANDROID_HOME`/`PATH`/国内镜像并锁定 `ndkVersion = "27.1.12297006"`。
- **Day 2 首要风险验证**：30 分钟 Spike 验证 Expo Prebuild vs Bare RN CLI 离线打 APK、Android 中文 TTS 语音包、离线 WebView + Three.js 体素 3D 性能与帧率（不兼容立即切 2.5D 降级）。
- **注**：本会话前 [会话 001](001-day1-research-baseline-and-review.md) 保持历史快照未修改。
