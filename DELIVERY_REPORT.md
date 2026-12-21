# 史家胡同 · 漫游志

FUNC-VOXEL-01 / FUNC-UX-04 · 示意沙盘 · 非测绘复原

双击 [离线网页](dist-web3d/index.html) 即可使用，可以单独复制这个文件。按 F 切换步行和飞行，按住鼠标拖动环顾，WASD 移动，左 Shift 加速，飞行时 E 上升、Q 下降。H 收起操作栏。手机使用左摇杆、右侧升降键和空白区域拖动。全景点选任意街段可飞到该处，点击底部地点名回到取景位。

![好园入口](qa-renders/haoyuan.jpg)

## 资产和取舍

- [源场景](assets/voxel/scenes/shijia-hutong.json) 包括 799 个实例、130 个模型、10 个构件，秋色版展开为 240,997 个盒体（包括按距离隐藏的近景构件）。离线 HTML 约 1.06 MB，内嵌 Three.js、着色器及几何数据，不带参考照片。
- 15 处地点、东西口和约 746 米主街。8 处保留原始平面锚点，门楼投影到临街面。7 处仅作区间展示。42、50 号外观推断。门牌定位、院内尺度、背街体量和树木均不可作为实测依据。
- [OSM 提取数据](scripts/data/osm.json) © OpenStreetMap contributors，ODbL。读取 106 个建筑轮廓，优先给主街、院落与道路留位，裁剪后 92 个轮廓有剩余面积，沿主方向分条近似。空白部分按通用民居模数补齐。部分墙角可能相交或留缝。
- 步行限主巷，飞行可穿过建筑。导览图按街序排列，无 WebGL 时仅供选点。网页版桥接按场景实例解析地点，预览内置 [地点快照](scripts/data/pois-voxel-contract.json)。接入 Android 时把入口复制到包内 assets/web3d/index.html，并对接数据库、消息和原生降级页。

## 校验与重建

在 Windows 仓库根目录执行。重新生成几何需要微软雅黑字体，手调 JSON 后跳过 model.py 以免覆盖。

```powershell
python -m pip install shapely Pillow jsonschema -i https://pypi.tuna.tsinghua.edu.cn/simple
New-Item -ItemType Directory -Force tmp | Out-Null
Copy-Item scripts/package.json tmp/package.json
npm install --prefix tmp --registry=https://registry.npmmirror.com
python scripts/model.py
python scripts/validate_and_build.py
```

[构建脚本](scripts/validate_and_build.py) 校验模型和场景 Schema、引用、材质、位置及白名单，生成 [SHA-256 清单](assets/voxel/manifest.json) 和网页。

桌面 Chrome 断网模式抽测通过。使用 Playwright 和本机 Chrome，检查点选消息、步行和飞行画面变化、全景跳转、390 × 844 竖屏和模拟 WebGL 上下文丢失，未记录页面错误。[截图](qa-renders/) 包含 [步行](qa-renders/walk.jpg)、[飞行](qa-renders/above.jpg)、[全景](qa-renders/overview.jpg)、[竖屏](qa-renders/mobile.jpg) 和 [降级](qa-renders/fallback.jpg)。复测可执行 `npm install --prefix tmp --no-save playwright --registry=https://registry.npmmirror.com` 和 `node scripts/preview-test.cjs`。未实测 Android 真机帧率、触控和 RN 联动，未完成 IT-09 验收。


## 胡同秋色 · 重点建筑图

[24 个视角总览](qa-renders/plates.jpg) 采用暖白底、独立底座及正交镜头。10 处建筑另含两张院景、四张砖墙局部、四张沿街视角与四张院内近景。独立 PNG 为 2560 × 1600。门楼、院墙、瓦和近景砖块细化由 [秋色几何脚本](src/web3d/autumn.js) 在加载时生成，源 JSON 单独打开不含全部细节。普通街屋仅近景增加砖面，远景保留简化着色。砖缝和凸出量为表现需要，未实测。单体图中的树、花箱、灯、院后截面为展示配景。

外观参照交接包 03-references 下的实拍。重点复核 59_gate_commons、55_gate_sohu、53_courtyard_visitbj、51_gate_sohu、45_gate_cri、41_facade_visitbj、24_gate_thehutong、22_facade_bjd、20_gate_focus、11_facade_sohu。照片不随成品分发。局部细节不同取景和时期存在差别，未作精确复原。

按前述步骤安装 Playwright 后，可用以下命令复建图片与压缩包。

```powershell
$env:NODE_PATH = (Resolve-Path tmp/node_modules).Path
node scripts/render-plates.cjs 59 55 53 51 45 41-court 24 22 20 11 24-court 24-detail 53-detail 45-detail 22-detail 55-court street-45 street-22 street-53 street-55 inside-11 inside-24 inside-41 inside-55
python scripts/plate_index.py
```

### 临街外观与院内视角

[门楼和院落](src/web3d/facades.js) 分别控制入口偏移、跨度、墙高及木构。下拉菜单新增 11、24、41、55 号院内取景位，均为示意镜头，不代表对外开放。桌面离线抽测已覆盖四处跳转。网页采用近景分组，远排民居不生成逐砖细节。

[街边构件](src/web3d/street.js) 参考交接包 45_detail_bjdch、45_gate_cri、51_archive_bjdclib_01、55_archive_bjdclib_18、24_courtyard_flickr_DSC00203、41_courtyard_visitbj_04、midstreet_street_thepaper 与 micro-garden 系列。自行车、花盆竹架、架空线、电表及板凳按街景节奏配置，具体位置和院内装饰为推断。百度地图全景读取超时，本轮未通过街景逐门核验。
