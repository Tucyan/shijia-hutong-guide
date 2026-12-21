# 技术方案横向对比（`REQ-TECH-01`）

- **状态**：推荐组合 3（HTML5 + CSS3 + JavaScript + JSON + LocalStorage）为 **「推荐」**，待用户在 [ADR-001](adr-001-topic-and-stack.md) 确认后转为「已确认」。
- **本机环境实测**（2026-12-21）：`Node v24.11.1`、`Python 3.11.9`、`OpenJDK 17.0.17+10-LTS`（未安装 WiX Toolset，未发现微信开发者工具）。

## 1. 指导书推荐组合对比

| 维度 | 组合 1：微信小程序 + 云开发 | 组合 2：Java Swing + SQLite | 组合 3：HTML5 + CSS3 + JS + JSON + LocalStorage（**推荐**） |
|---|---|---|---|
| 五天工期与上手成本 | 高（需开发者工具、AppID、扫码、4 文件样板） | 中–高（布局与美观迭代慢，需处理 HiDPI/JDBC） | **低**（标准 Web 三件套，零依赖，AI 编码与迭代最快） |
| 演示环境门槛 | 需微信/开发者工具，预览码易过期 | 评委机可能缺 JDK 17；本机缺 WiX 无法打 `.exe`/`.msi` | **极低**（任意 Edge/Chrome/Firefox 5 秒内打开） |
| 数据维护与 Diff | 云数据库不便于 Git diff | 二进制 `.db` 需额外 `.sql` 种子 | **佳**（`data/*.json` 纯文本结构化，Git diff 清晰） |
| 外部依赖与离线风险 | 高（云资源需联网；试用配额 40,000 点/月且有期限制） | 低（本地 SQLite，但需管理 native DLL JAR） | **极低**（零 CDN/零 API Key/双模式 `bundle.js` + `sw.js`） |
| 自动化测试 | 弱–中 | 强（JUnit，需配置构建/依赖） | **强**（Node 24 内置 `node:test` + `node:assert`，零安装） |
| 降级与打包成本 | 差 | 重（`jpackage --type app-image` 体积大） | **极佳**（静态发布目录 + `start.bat`/`start.ps1` + zip） |

## 2. 地图、图片与扩展功能评估

- **地图方案**：不采用高德/百度 JS API（需实名密钥/配额且断网空白），不批量抓取 OSM 公共瓦片（OSMF 政策明确禁止）。**推荐**：基于真实坐标线性投影的**自研内联 SVG 比例导览图**（零依赖、矢量化无损缩放、键盘无障碍、支持路线高亮）。
- **图片策略**：**推荐**逐页核验许可后本地化的 Wikimedia Commons CC/PD 图片 + 统一风格本地 SVG 建筑门楼插画兜底（`onerror` 单次防死循环替换），并在 `assets/images/CREDITS.md`（规划）逐项署名。
- **扩展功能选型（4.3 选 2 项）**：
  - **推荐**：`EXT-01` 收藏/标记（`localStorage` 封装 `try/catch` + 内存降级）+ `EXT-03` 离线模式（PWA-lite，`sw.js` 仅在 `localhost`/`127.0.0.1`/`https:` 安全上下文注册）。
  - **延后/放弃**：`EXT-02` 简单 AR（摄像头/HTTPS/桌面投影风险高）、`EXT-04` 多语言（文案核验量翻倍，仅作余裕附加项）、`EXT-05` 社交分享（Web Share API 需 HTTPS 且桌面兼容不一）。

## 3. 关键技术坑点与应对（对应 `R-TECH-03`）

- **`file://` 协议 CORS**：双击 `index.html` 时现代浏览器将 `file://` 视为不透明源（`null`），阻断 `fetch('./data/*.json')` 和 `<script type="module">`。应对：保留标准 `data/*.json` 作为单一事实源，用 Node 24 脚本生成同步的 `data/bundle.js`（挂载 `window.HUTONG_DATA`），并附绑定 `127.0.0.1` 的 `start.bat`/`start.ps1`（Python 3.11 文档明确警示 `http.server` 仅限开发/测试）。
- **无外部字体/CDN**：避免 Google Fonts/unpkg 等在断网教室卡住首屏。

## 4. 尚未核实项

- 百度地图个人配额详情未单独检索（同属在线密钥架构限制）。
- 正式文档包导出 PDF/Word 分页工具链尚未在 Windows 本机演练。
- 评委机无 Python/Node 时双击 `start.bat` 回退至直接打开 `index.html` 的路径待 Day 4 实测。
