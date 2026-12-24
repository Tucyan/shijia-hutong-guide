> **归档说明（2026-12-24）**：2026-12-22 旧版 10 点无头 Edge 拍照命中专项记录（已归档）。现行 13 点体素包见 [会话 018](../../session-logs/018-day4-web3d-restore-camera-fix-and-apk.md)。

# 体素拍照核验 · FUNC-VOXEL-01 / IT-09

2026-12-22，Web 专项。用无头 Edge 390×844 加载[打包页](../../../../app/android/app/src/main/assets/web3d/index.html)，Playwright 在内存插入相机控制和桥接消息采集，调用原有附近检测及拍照函数。未改磁盘上的页面。50 次均取得 WebGL 成片，40 张非人工遮挡图的灰度标准差最低 40.26，排除纯色空帧。未逐图人工辨识。

正面站在门面锚点同 x 的街道中线，高 1.68 m，俯仰 0.04 rad。下表实例数来自同名模型 count，附近与正面两列合并记录相同的 H01-P 编号。所有反例 poiId 均为空。E 为 edge_only，O 为 occluded，F 为 too_far，B 为 facing_away。

|门牌|实例数|附近及正面|背转 180°|西移 45 m 朝门面|偏转 70.2°|人工墙|
|---|---:|---|---|---|---|---|
|59|7501|001|B|E|E|O|
|55|9156|002|B|E|E|O|
|53|8755|003|B|E|O|O|
|51|3540|004|B|E|O|O|
|47|8597|006|B|O|E|O|
|45|8343|007|B|E|E|O|
|24|3156|011|B|E|E|O|
|22|1445|012|B|O|E|O|
|20|2877|013|B|E|E|O|
|11|10424|014|B|F|E|O|

- 远拍沿街受邻院干扰，只有 11 号触发距离原因。偏转为斜拍压力测试，无法保证每张只露出目标边缘。拒绝原因针对整帧，可能涉及其他建筑。
- 人工墙为镜头正前方 1 m 的 6×6 m 实体网格，验证完全遮挡。部分遮挡、相邻院落同框及 30 m 临界处仍有误判风险。打包算法按网格名取整院，拍到墙体未必能辨认门脸。
- [单测](../../../../app/__tests__/VoxelPhoto.test.ts)本轮 15/15 通过，含模拟射线的纯边缘、过远、遮挡及多目标选择。未覆盖安卓、实际手势、连续行走滞回、上层确认或持久化。

## 复跑

在仓库根目录配置 PLAYWRIGHT_PATH 指向可用的 playwright 模块目录，安装 Edge。可选 PHOTO_DIR 指向已有临时目录以保存成片，勿提交样本。[脚本](../../../../app/verifyVoxelPhoto.cjs)依赖本版打包变量名，重新打包后需核对。

```powershell
node app/verifyVoxelPhoto.cjs
Set-Location app
node node_modules/jest/bin/jest.js VoxelPhoto.test --runInBand
```
