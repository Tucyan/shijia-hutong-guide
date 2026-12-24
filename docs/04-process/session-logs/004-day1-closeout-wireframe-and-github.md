# 004 · Day 1 收口：低保真五屏线框导出与公开 GitHub 建仓

- **日期与时段**：`2026-12-21 16:28` 起（Day 1 收口阶段）
- **基线提交**：`2109930`（`main` 分支）
- **关联需求**：`PROC-01`、`PROC-02`、`DOC-02`、`REQ-CORE-04`、`FUNC-CORE-01`~`04`、`FUNC-AUDIO-01`、`FUNC-VOXEL-01`、`FUNC-JOURNAL-01`、`FUNC-STAMP-01`、`ADR-003`、`ADR-004`

## 目标与产出

1. **五屏低保真线框重绘与 PNG 导出**：
   - 将 [day1-prototype.html](../../03-design/archive/day1-prototype.html) 重写为纯 HTML/CSS（零外链、零 JS）的简洁低保真线框板，仅保留结构框、说明文字与 3×2 总览排版（5 屏移动界面 + 图例/8 表底座/合规边界说明）。
   - 同步纠正此前原型中的「OSM 实测坐标」误表述为「OSM 节点或面中心坐标（2 个 `osm_node` + 6 个 `osm_centroid`）」，并统一 `FUNC-AUDIO-01`（额外功能 · P1/P2 · 真机必测）、体素 3D「示意沙盘 · 非测绘复原」与电子印章「App 原创 · 非官方实体章」表述。
   - 使用无头 Chrome（`1600×1900` @2x）导出 [day1-prototype-wireframe.png](../../03-design/archive/day1-prototype-wireframe.png)（`3200×3800 px`，`1,493,079` bytes）。
2. **Day 1 文档缺口收口**：
   - 在 [requirements-and-priority.md](../../02-plan/requirements-and-priority.md) 补齐 4 类目标用户画像（U1–U4）与核心需求映射表；
   - 在 [hutong-summary-half-page.md](../../01-research/hutong-summary-half-page.md) 补齐 4 类游客定位并明确语音播放为额外功能（非 P0 阻塞）；
   - 清理 [daily-reports/day1.md](../daily-reports/day1.md) 内初版 Web/5 表口径与现行 RN/8 表口径的混杂，补录 `ADR-004`、体素实验与新版线框实测说明；
   - 同步 [design-spec.md](../../03-design/design-spec.md)、[docs/README.md](../../README.md) 与 [00-course-requirements.md](../../00-course-requirements.md) 链接。
3. **安全与仓库建仓**：
   - 在 [.gitignore](../../../.gitignore) 增补 RN/Android 构建缓存、APK/AAB、签名 keystore、运行 `.db`/`.sqlite` 与用户拍照样本排除规则；
   - 经 `gh auth status` 核验当前账号为 `Tucyan`，按用户指令新建公开 GitHub 仓库 `shijia-hutong-guide` 并推送 `main`。

## 实际验证结果

- **线框 PNG 视觉复核**：首次 `1600×1850` 导出发现底部页脚轻微裁切；调整为 `1600×1900` 并微调图例文字后二次导出，人工查看图像确认六格边框、中文文字与页脚完整无裁切。
- **链接校验、提交状态与推送结果**：随本次提交复核并记录于终端输出（详见 `git log` 与远端仓库状态）。

## 遗留与 Day 2 入口

- 调研待补项（`H01-S029` 原页、线下地名志查档、SVG 示意图为 0）与本机 Android 环境变量缺口（`ANDROID_HOME`/`PATH`）保持透明挂账。
- 尚未创建 RN 产品工程；获用户授权后进入 Day 2 配置环境、锁版脚手架、跑通 `Pixel_9a` 与 30 分钟体素 Spike。

## 续记（`2026-12-21 17:30` · 修复图片资产 `H01-M011` 登记）

- 按用户指令将提供的史家胡同导览铭牌风格修复图归档至 [docs/01-research/assets/shijia-hutong-plaque-map-restored.jpg](../../01-research/assets/shijia-hutong-plaque-map-restored.jpg)（`2000×611 px`，`265,619` bytes，SHA-256 已校验一致），新建资产卡片 [assets/README.md](../../01-research/assets/README.md)，并在 [source-register.md](../../01-research/source-register.md) 登记为 `H01-M011`、在 [poi-data-sheet.md](../../01-research/poi-data-sheet.md) 与 [01-research/README.md](../../01-research/README.md) 添加交叉索引（保持候选 POI 为 15）。
- 图面 11 处标注已逐条与现有采集表核对，新增 `33/23/17/5` 号、`59` 号“清左翼宗学旧址”及 `8` 号“王子野”线索均标为**待核**（不写入定论）；`47` 号仅标傅作义，涉 `CF-01` 冲突。
- 因原图出处、修复方式与许可授权待确认，且远端 GitHub 仓库当前为 `PUBLIC`，按 [asset-guidelines.md](../../01-research/asset-guidelines.md) 仅作**本地原子提交、暂未推送公开远端**，待用户确认许可后再决定是否推送或转存私有/忽略。
- `17:38` 用户确认：该图**来源为实拍导览铭牌照片，经 AI 处理修复以提升清晰度，允许公开推送至 GitHub 仓库**；已更新 [assets/README.md](../../01-research/assets/README.md)、[source-register.md](../../01-research/source-register.md) 与 [poi-data-sheet.md](../../01-research/poi-data-sheet.md)（仍注明正式随包分发许可待上线前复核、AI 修复不替代权威来源与实拍原片），并推送 `main` 至 `origin`。

## 续记（`2026-12-21 18:12` · 组员 R2/R3 分工互换）

- 按用户指令互换两位组员分工：**王子熙（`2024250361052`）** 改为 **R2 · RN 安卓主程（Mobile Dev）**，**王瑔涛（`2024250361666`）** 改为 **R3 · UI 模板、测试与文档（Design/QA/Docs）**；同步更新 [task-allocation.md](../../02-plan/task-allocation.md)、[daily-reports/day1.md](../daily-reports/day1.md) 及本地 `作业交付/day1/` 分工附件与 PDF 汇报（历史快照 `001` 保持不改写）。
- `19:18` 更正学号：王瑔涛学号由 `2024250361666` 更正为 **`2024250361044`**，已同步更新 [project-plan.md](../../02-plan/project-plan.md)、[task-allocation.md](../../02-plan/task-allocation.md)、[standups/day1.md](../standups/day1.md) 及本地 `作业交付/day1/` 目录与 PDF。
