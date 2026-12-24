> **归档说明（2026-12-24）**：本文件原位于仓库根目录 `DELIVERY_REPORT.md`，记录 Day 2（2026-12-21/22）独立桌面体素预览 `dist-web3d/index.html`（15 处旧口径、`42` 入口、`50` 问号、`1.12 MB`）及西/中段建模进度，**不再作为现行安卓项目入口**。现行 13 点安卓内嵌体素包、东段街景与校验说明见 [体素资产契约](../voxel-assets.md)、[静态资产管理](../../06-summary-defense/static-assets.md) 与 [会话 018](../../04-process/session-logs/018-day4-web3d-restore-camera-fix-and-apk.md)。

# 史家胡同 · 漫游志

FUNC-VOXEL-01 / FUNC-UX-04 · 示意沙盘 · 非测绘复原

双击 [离线网页](../../../dist-web3d/index.html) 即可使用，可以单独复制这个文件。按 F 切换步行和飞行，按住鼠标拖动环顾，WASD 移动，左 Shift 加速，飞行时 E 上升、Q 下降。H 收起操作栏。手机使用左摇杆、右侧升降键和空白区域拖动。全景点选任意街段可飞到该处，点击底部地点名回到取景位。

![好园入口](../../../qa-renders/haoyuan.jpg)

## 资产和取舍

- [源场景](../../../assets/voxel/scenes/shijia-hutong.json) 包括 799 个实例、130 个模型、10 个构件，秋色版展开为 211,917 个盒体（包括按距离隐藏的近景构件）。离线 HTML 约 1.12 MB，内嵌 Three.js、着色器及几何数据，不带参考照片。
- 15 处地点、东西口和约 746 米主街。8 处保留原始平面锚点，门楼投影到临街面。6 处仅作区间展示，另有 50 号仅保留资料。42 号入口按街景示意，位置与尺度为估算。门牌定位、院内尺度、背街体量和树木均不可作为实测依据。
- [OSM 提取数据](../../../scripts/data/osm.json) © OpenStreetMap contributors，ODbL。读取 106 个建筑轮廓，优先给主街、院落与道路留位，裁剪后 92 个轮廓有剩余面积，沿主方向分条近似。空白部分按通用民居模数补齐。部分墙角可能相交或留缝。
- 步行限主巷，飞行可穿过建筑。导览图按街序排列，无 WebGL 时仅供选点。网页版桥接按场景实例解析地点，预览内置 [地点快照](../../../scripts/data/pois-voxel-contract.json)。接入 Android 时把入口复制到包内 assets/web3d/index.html，并对接数据库、消息和原生降级页。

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

[构建脚本](../../../scripts/validate_and_build.py) 校验模型和场景 Schema、引用、材质、位置及白名单，生成 [SHA-256 清单](../../../assets/voxel/manifest.json) 和网页。

桌面 Chrome 断网模式抽测通过。使用 Playwright 和本机 Chrome，检查点选消息、步行和飞行画面变化、全景跳转、390 × 844 竖屏和模拟 WebGL 上下文丢失，未记录页面错误。[截图](../../../qa-renders/) 包含 [步行](../../../qa-renders/walk.jpg)、[飞行](../../../qa-renders/above.jpg)、[全景](../../../qa-renders/overview.jpg)、[竖屏](../../../qa-renders/mobile.jpg) 和 [降级](../../../qa-renders/fallback.jpg)。复测可执行 `npm install --prefix tmp --no-save playwright --registry=https://registry.npmmirror.com` 和 `node scripts/preview-test.cjs`。未实测 Android 真机帧率、触控和 RN 联动，未完成 IT-09 验收。


## 胡同秋色 · 重点建筑图

[62 个视角总览](../../../qa-renders/plates.jpg) 中的单体图采用暖白底、独立底座及正交镜头。11 处建筑另含两张院景、四张砖墙局部、五张沿街视角与四张院内近景，另附十五张西段街景和二十一张中段街景。独立 PNG 为 2560 × 1600。门楼、院墙、瓦和近景砖块细化由 [秋色几何脚本](../../../src/web3d/autumn.js) 在加载时生成，源 JSON 单独打开不含全部细节。普通街屋仅近景增加砖面，远景保留简化着色。砖缝和凸出量为表现需要，未实测。单体图中的树、花箱、灯、院后截面为展示配景。

外观参照交接包 03-references 下的实拍。重点复核 59_gate_commons、55_gate_sohu、53_courtyard_visitbj、51_gate_sohu、45_gate_cri、41_facade_visitbj、24_gate_thehutong、22_facade_bjd、20_gate_focus、11_facade_sohu。照片不随成品分发。局部细节不同取景和时期存在差别，未作精确复原。

按前述步骤安装 Playwright 后，可用以下命令复建图片与压缩包。

```powershell
$env:NODE_PATH = (Resolve-Path tmp/node_modules).Path
node scripts/render-plates.cjs 59 55 53 51 47 street-47 45 41-court 24 22 20 11 24-court 24-detail 53-detail 45-detail 22-detail 55-court street-45 street-22 street-53 street-55 inside-11 inside-24 inside-41 inside-55 palace link shops lights notices schoolwest plan courts junction turn eastplan arbour seniors museum studio crossing mural hotel dormplan dormeast dormwest grilles lowgate to47 dormface redgate arbour42 east42 stone42 brick42 canopy42 northGate haoyuanWest cafe928 inn east35
python scripts/plate_index.py
```

### 临街外观与院内视角

[门楼和院落](../../../src/web3d/facades.js) 分别控制入口偏移、跨度、墙高及木构。下拉菜单新增 11、24、41、55 号院内取景位，均为示意镜头，不代表对外开放。桌面离线抽测已覆盖四处跳转。网页采用近景分组，远排民居不生成逐砖细节。

[街边构件](../../../src/web3d/street.js) 参考交接包 45_detail_bjdch、45_gate_cri、51_archive_bjdclib_01、55_archive_bjdclib_18、24_courtyard_flickr_DSC00203、41_courtyard_visitbj_04、midstreet_street_thepaper 与 micro-garden 系列。自行车、花盆竹架、架空线、电表及板凳按街景节奏配置，具体位置和院内装饰为推断。后续已结合用户提供的百度地图全景截图校对西段，覆盖范围见下表。

## 2026-12-21 西段建模进度 · FUNC-VOXEL-01

[西段生成脚本](../../../src/web3d/west.js) 在加载时替换对应范围内的通用街屋。打开离线网页，从右上角下拉框选择十二个「街景」视角。按 H 可收起控件。下表按截图批次记录，位置沿用已有场景，朝东看时北侧在左。

| 参考段 | 本轮已完成 | 查看 |
| --- | --- | --- |
| ① 史家小学 | 金色横格雨棚、弧形分段门房、双侧推拉栅、蓝窗黄带、红砖两翼、变压器和花箱护栏 | [校门](../../../qa-renders/gate-59.jpg) |
| ① 对街国赫宫 | 浅色立面、圆窗、深色折坡屋顶和老虎窗、玻璃侧翼、黑色雨棚与岗亭 | [国赫宫外观](../../../qa-renders/palace.jpg) |
| ② 好园西侧 | 小学东墙接灰砖坡屋顶，补高窗、格罩、小门和门前护栏 | [校墙与灰瓦](../../../qa-renders/link.jpg) |
| ③ 好园门东 | 石碑移到门东，补灰门、窗雨棚、邮筒、车库、店面及白腰线砖墙 | [入口](../../../qa-renders/haoyuan.jpg) · [好园以东](../../../qa-renders/shops.jpg) |
| ③ 向东延伸的八张沿街图 | 跨街灯笼、北侧窗格花箱、南侧灰墙、锥桶、瓦顶展栏、院门和两侧楼房 | [灯笼街段](../../../qa-renders/lights.jpg) · [宣传栏与院门](../../../qa-renders/notices.jpg) |

**依据与边界**　截图只用于辨别外观与相对顺序，未收录原图、人物或真实车牌。按[体素资产契约](../voxel-assets.md)统一为秋景，树冠以金黄为主、少量留绿。主巷和支路均不生成汽车或相应障碍物。国赫宫按用户称呼展示，店招仅表示截图中的街景，均未加入 POI。楼间距、门牌对应、院内布局仍为示意。盒体数为本机 Chrome 加载时统计，店招字形随本地字体可能略有差异。

**复查结果**　桌面 Chrome 断网抽测通过十二个街景视角和原有漫游、点选、院景、竖屏与降级流程。38 张 PNG 已检查尺寸，附总览共 39 个文件，ZIP 校验通过。Android 真机性能待测。

**下一段**　④ 仍需 45、41 号临街正面与相邻墙面，当前沿街远景不足以逐门认定。⑤–⑧ 博物馆、20 号院、11 号小楼、东口继续沿用上版参考。


**国赫宫西侧调整 · FUNC-VOXEL-01**　按用户要求，[西口向东看](../../../qa-renders/west-open.jpg)右侧至国赫宫之间留空，移除通用房屋与花箱，保留路面、树木和路灯。留空为建模取舍，不代表现场用地现状。已在桌面离线网页检查步行和飞行视角。

**小学西侧**　依据新补三张截图，从西口至学校去掉通用坡屋顶街屋和坡顶标识墙，增加白色封板、黄色卷帘、平顶红砖楼、双扇门、白色落水管及护栏花箱。见[小学西侧](../../../qa-renders/schoolwest.jpg)。

**国赫宫相对位置**　以用户红框示意图中的小学南门和好园为参照，路南布置东西两翼及中部横楼，北侧留前庭。北1门在校门偏西的对街，北2门在小学和好园之间的对街。见[北朝上俯视](../../../qa-renders/plan.jpg)。展示时替换原 osm-12 简化体量。底层 OSM 数据和 POI 坐标未改。建筑进深、前庭绿化和门宽为示意。

**可见范围复核 · FUNC-VOXEL-01**　按用户提供的西段地图和沿街全景，补上校门东北侧南北排列的[两块篮球场](../../../qa-renders/courts.jpg)、场线和周边通道，调整教学楼使其位于球场西边。国赫宫西侧继续留空，东侧支路在主巷南侧开口，接续路缘、灰墙小门与[住宅楼临街面](../../../qa-renders/junction.jpg)。建筑边界、球场大小与道路宽度按图估算，未推定住宅楼号或补建不可见的室内空间。

**50 号**　现有截图无法确认院门位置。网页加载时移除国赫宫前的推断院门和院落，保留原始场景记录与资料编号。离线抽测确认选择该条目会提示位置待考，保留原取景位并发送 H01-P005。[降级导览图](../../../qa-renders/fallback.jpg)用问号标示。

### 史家胡同 44 附近及丁字路口 · FUNC-VOXEL-01

- [住宅区俯视](../../../qa-renders/eastplan.jpg)　用户红框图和卫星截图显示，史家胡同南侧的长条楼在 46 号楼以东、34 号楼以北，与主巷之间隔着低矮街屋和通道。北门对着楼的偏东段，通道绕楼东端向西折返。旧版通长住宅和坡顶占位房重叠，现已拆分西侧住宅并替换重叠体量，调整[宣传栏与院门](../../../qa-renders/notices.jpg)。
- [丁字路口俯视](../../../qa-renders/turn.jpg)　按用户最后一张红线图，主巷往东略向北偏，南向支路西侧转角较缓、东侧较紧。调整路缘和绿篱，补[转角花架、灰墙红门和台阶](../../../qa-renders/arbour.jpg)。花饰为截图时期的配景，转弯半径和路宽为示意。步行仍限主巷。
- 证据边界　[项目 OSM 快照](../../../scripts/data/osm.json)中的 [way 636389240](https://www.openstreetmap.org/way/636389240) 轮廓约 48.6 × 12.3 米，未填门牌，层数字段为 1，与街景中的多层住宅有出入。网页仅采用外轮廓，立面沿用示意层高与窗列，不认定实际层数。[58 同城住宅资料](https://mfang.58.com/bj/xinfang/xq100407216/xiangqing/)仅辅助判断 44 号院用途。地图标注为“史家胡同44”，未据此添加“44号楼”楼牌或新 POI。[东城区文物名单](https://www.bjdch.gov.cn/zwgk/sjgk/sjxz/cydc/202305/t20230506_3088365.html)第 98 项的内务部街 44 号是另一地址。34 号楼仅作方位参照，未核实其外观。

**暂停点**　住宅区和丁字路口本轮调整已保存，桌面 Chrome 离线抽测通过，36 张视角图及总览已打包，交付网页与构建文件哈希一致。恢复时可从「丁字路口俯视」「住宅区俯视」继续核对。44 号楼牌和层数、34 号楼外观仍待补证，不补猜。

**复核续记（`2026-12-21 20:47`）**　已核对 `manifest.json`（142/142 哈希一致）、`way/636389240` 北缘与旋转角（误差 `< 0.01 m`）、36 张 PNG 与 ZIP 完整性；修复「街景·宣传栏与院门」镜头被北侧国槐树冠裁切的问题（`src/web3d/main.js` `z` 偏移 `-2.4` → `.15`），重建离线网页、同步交付副本并重打总览与 ZIP，断网 Chrome 全流程复测通过（`boxes 228850`、`errors []`、`messages 14`）。④ 段 `45/47/41` 临街正面、44 号楼牌与层数、34 号楼外观及 Android 真机 `IT-09` 仍待补证/授权。详见 [会话记录 006](../../04-process/session-logs/006-day2-voxel-build-and-west-segment.md)。

### 47 号院临街面 · FUNC-VOXEL-01 / H01-P006

依据用户提供的正面视频截图、百度全景和旧模型对照，已识别品味928以东、跨街灯笼以西的门楼。左侧红色门牌可见 47。沿用区间示意坐标，未从截图推算经纬度。照片中的节期旗帜、春联未作为常设构件，未采用字幕中的迁入年份。

[门楼脚本](../../../src/web3d/gate47.js) 在离线网页加载时替换原临街面，撤去石墩和高台阶，增加砖砌深门洞、灰色双扇铁门、红柱、蓝绿彩绘、金色椽头、起翘瓦檐与门牌。西侧白腰线接至咖啡店，补菱格高窗、设备罩和花箱，移开遮门线杆与灯串。院内未按图补建。查看[正面](../../../qa-renders/gate-47.jpg)及[模拟竖屏](../../../qa-renders/mobile-47.jpg)。原始 JSON 仍为基础体量，完整效果见离线网页。

### 博物馆对街及红墙酒店 · FUNC-VOXEL-01

[中段脚本](../../../src/web3d/middle.js) 在离线网页加载时替换临街面。依据用户交接图 01–07 和补充的两张街景，原图仅供本地比对。下拉框可选六个新增街景。

- [35 号全国妇联老年之家](../../../qa-renders/seniors.jpg)保留三开间、四朱柱、侧台、绿格窗和三组梁画。[24 号博物馆](../../../qa-renders/museum.jpg)采用灰砖门楼、木框、黄门牌、黑底金匾与门墩。双灯笼取自部分街景，不表示常年悬挂。
- 按 04、05 图红线核对[对街俯视](../../../qa-renders/crossing.jpg)。从实际石台和台阶盒体计算旋转后的边沿，两者 X 均约 404.17 场景米。35 号门在 24 号门西北侧。该俯视镜头高于 12 米时隐藏东侧树木上部，便于核对边沿。
- [文创社及朝阳门文创中心](../../../qa-renders/studio.jpg)在博物馆以东，补双匾、门扇、海报、座椅与地垫。调整 22 号展示门面位置，保留原始 POI 锚点及 H01-P012。[33 号](../../../qa-renders/mural.jpg)按补图一绘制蓝灰板门上的两名儿童和可辨题字，模糊处简化。海报与彩绘均为体素概括。
- [红墙酒店](../../../qa-renders/hotel.jpg)按补图二替换原 41 号临街面，表现宿舍楼东端、红砖墙、弧顶木门及格窗。41 号仍为区间定位。33、35 号仅作装饰场景，均未新增 POI 或推定院内。门宽、间距与进深为示意。
- 桌面 Chrome 断网抽测通过，含[35 号竖屏](../../../qa-renders/mobile-35.jpg)、[24 号竖屏](../../../qa-renders/mobile.jpg)、博物馆点击回传 H01-P011、步行、飞行、院景及降级。44 张 PNG 和总览已验证打包。Android 真机 IT-09 待测。

### 协和医院宿舍楼及红墙酒店入口 · FUNC-VOXEL-01 / H01-P008

- 位置按用户红框地图与东西两端街景确定。[宿舍楼俯视](../../../qa-renders/dormplan.jpg)可见路北一栋连续长楼，西端约对住宅区北门，东端接酒店。[早期资料](https://blog.sina.com.cn/s/blog_5edc37f30100pibf.html)也描述西侧临街红楼与东侧酒店，仅作方位旁证。[北京市政府资料](https://www.beijing.gov.cn/renwen/sy/whkb/201907/t20190722_1866613.html)提及 41 号曾为红墙花园酒店。未核实当前经营状态。
- [宿舍楼模型](../../../src/web3d/dormitory.js)以街景底层和三排上层窗、两端三层玻璃阳台为依据，按四层表现。地图红框长度约为对街长楼的 1.1–1.2 倍，参考对街约 48.6 米轮廓，模型主体取 54.5 × 12.6 场景米，层高假设 3.15 米，含屋面高约 12.85 米。[本地 OSM 快照](../../../scripts/data/osm.json)的 [way 636389241](https://www.openstreetmap.org/way/636389241) 长边约 48.55 米，短边约 12.11 米，未标名称、门牌，层数为 1，与照片有出入。只作尺度参考，去掉重叠的 osm-44 简化体量。未核实建筑的实测尺寸。
- [东端向西](../../../qa-renders/dormeast.jpg) · [西端向东](../../../qa-renders/dormwest.jpg) · [临街窗列](../../../qa-renders/dormface.jpg)。[沿街脚本](../../../src/web3d/dormWest.js)补[花格罩与高窗](../../../qa-renders/grilles.jpg)、[灰墙小门](../../../qa-renders/lowgate.jpg)及[西望 47 号](../../../qa-renders/to47.jpg)。两处小门未认定门牌，45 号沿用原区间展示。未新增道路、通道或 POI。
- [酒店大门](../../../qa-renders/gate-41.jpg)按用户红线近照补前后砖柱、斜墙、带门钉的弧顶双扇门和转角格窗。[斜视](../../../qa-renders/redgate.jpg)可核对西外柱中心至木门退距，模型取 2.25 米。41 号区间展示点移至宿舍楼东侧，既有示意院景随之避让，未据此认定院内布局。原始经纬度及场景 JSON 未改。
- 断网 Chrome 实测单栋检查、旧占位排除、[竖屏点选](../../../qa-renders/mobile-41.jpg)回传 H01-P008、博物馆对街边沿及 H01-P011、漫游和降级均通过，页面错误 0。52 张 PNG 和总览已打包，未实测 Android 真机 IT-09。

### 42 号幼儿园入口及相邻街墙 · FUNC-VOXEL-01 / H01-P009

- 依据用户提供的两张入口近景（含红框）和沿街向东全景，[临街模型](../../../src/web3d/kindergarten.js)用深红木柱、侧栏和粉花格架替换通用门楼。[西侧](../../../qa-renders/stone42.jpg)表现粗石墙、木门和横格檐屏，[东侧](../../../qa-renders/canopy42.jpg)表现浅石板、检修门、弧形雨棚和窗带。
- [入口近景](../../../qa-renders/arbour42.jpg) · [向东对街关系](../../../qa-renders/east42.jpg) · [正面定位](../../../qa-renders/gate-42.jpg)。花架位于路南、协和宿舍楼东半段对面。依据地图和街景估算展示位置，场景横坐标取 317，开口约 2.7 场景米。原始地块中心及 POI 数据未改。未拍到的墙段仅简化衔接，门后沿用既有底图，不代表园内布局。首版未新增道路、通道、灯笼或电线杆。西段后续更新见下。
- 断网 Chrome 桌面及 [390 × 844 竖屏](../../../qa-renders/mobile-42.jpg)模拟通过，点击开口回传 H01-P009。复查宿舍楼单栋、酒店退距、35 号与 24 号对齐、步行、飞行和 WebGL 降级，页面错误 0。56 张 PNG 和总览已通过 ZIP 完整性检查。Android 真机 IT-09 待测。

### 好园及国赫宫 · FUNC-VOXEL-01

- 根据用户标注，图 3 红框对应 [好园](../../../qa-renders/haoyuan.jpg)。向东依次为小门、邮筒、白色车库门、四扇花格高窗、[深门洞](../../../qa-renders/gate-51.jpg)与店铺。[路口北望](../../../qa-renders/northGate.jpg)的朱门沿用原有 51 号示意对应关系，展示入口移至 x=179.8。门牌与实际退距未据截图核实，原地理锚点保留。
- [国赫宫](../../../qa-renders/palace.jpg)仅沿竖向放大建筑盒体 1.68 倍，依图 1 的窗列层次估算，最高处约 25.8 场景米。平面、庭院、树木及门岗不变。
- 桌面 Chrome 离线测试核对东西顺序、建筑高度、好园与 51 号点选、移动及降级，页面错误 0。未验收 Android 真机。

### 好园东侧商铺 · FUNC-VOXEL-01

- [车库西望好园](../../../qa-renders/haoyuanWest.jpg) · [店铺正面](../../../qa-renders/shops.jpg) · [品味 928](../../../qa-renders/cafe928.jpg)。按用户补充的两张街景调整[商铺模型](../../../src/web3d/shops.js)。窄门和格栅罩以东，驴肉火烧左邻按空铺表现，保留木门、小窗与灰色封板。未核实转让情况，未添加转让文字。店招仅反映参考图拍摄时的外观，不代表当前营业状态。
- 品味 928 补木质门脸、立体字、外挑圆牌、绿纹帘、双层陈列架。街景不新增 POI。离线 Chrome 已抽测新增视角、点选和降级，页面错误 0。Android 真机待测。
- 按同一近照校正 [木门框与灰砖墙交接处](../../../qa-renders/cafe928-front.jpg)。门框沿 47 号西墙的方向定位，左侧以浅色墙面衔接烟酒茶行，右侧补挑檐和格栅罩。[从东侧回望](../../../qa-renders/cafe928-east.jpg)复核侧边与门槛。离线测试检查两段夹角、横向缝隙及木框凸出量，尺寸均为示意。

### 幼儿园西侧临街面 · FUNC-VOXEL-01 / H01-P009

- 按用户补充的三张街景，从[花架](../../../qa-renders/arbour42.jpg)向西依次为[石墙双扇木门](../../../qa-renders/stone42.jpg)、[灰砖高窗与低檐福字门](../../../qa-renders/brick42.jpg)。以较短的石墙替换原来连续铺满的粗石立面，补门钉、分段雨檐、檐下灯笼和架空线。灯笼仅作配景。
- [临街脚本](../../../src/web3d/kindergarten.js)保留原花架入口及点选范围，西侧尺寸、窗间距及杆线端点均为示意。未给邻院添加门牌或认定归属。桌面 Chrome 离线检查两扇窗洞无遮挡，竖屏模拟点击入口回传 H01-P009，漫游及降级检查通过，页面错误 0。Android 真机待测。

## 红墙酒店对街至老年之家 · FUNC-VOXEL-01

- [红墙酒店对街](../../../qa-renders/inn.jpg)按用户提供的朝东街景补灰石墙、铁艺院门、白楼、速8酒店黄招牌和矮砖房。窗框、瓦垄、门扇花格按重复构件表现，院内银杏和墙脚花箱为秋景配饰。招牌仅反映截图，不推断当前营业情况或门牌，不新增 POI。
- [东望全国妇联老年之家](../../../qa-renders/east35.jpg)按用户圈注保留路北朱柱门廊，补串灯笼、花箱和行道树。路南 32 号待考院落的区间示意模型东移并缩短进深，避免与酒店重叠。位置和尺度均为估算，原始资料与争议状态不变。
