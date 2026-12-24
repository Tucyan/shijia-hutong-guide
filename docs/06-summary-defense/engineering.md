# 软件工程图集与数据字典

对应 SCORE-02、DOC-02、FUNC-CORE-01～04、FUNC-STAMP-01。基线基于 `3feb58b` 整理，图 06 已于 2026-12-24 同步补入 `ShijiaAudioModule`（`fec659e`，[ADR-010](../01-research/adr-010-offline-ai-narration.md)）。图均为独立 SVG，可点击放大。图 08 及构建案例见[静态资产管理](static-assets.md)。主讲建议选图 02、04、06、08，其他图在追问时使用。

## 需求分析与系统边界

游客离线查找院落、按推荐顺序参观，也可以自由移动并记录照片。应用负责生成导览内容和分享图片，系统负责提供相机、选图、保存和分享接口。图 02、03 合起来是图 01 的一次分解，箭头表示传递的数据，先后次序见图 07。

![图 01 系统上下文](figures/context.svg)

![图 02 第一层数据流](figures/dfd.svg)

![图 03 媒体外部接口](figures/media.svg)

## 数据库设计

![图 04 八表 ER 图](figures/er.svg)

[建表脚本](../../app/src/db/schema.sql)定义八张表、九条外键。主键除站序用整数外均为文本。以下列出答辩要解释的字段和约束。

| 存储 | 表与主键 | 核心字段和业务含义 |
|---|---|---|
| D1 | hutongs · id | name 为胡同名称，length_official_m 为正实数，transit_json 保存交通资料 |
| D1 | pois · id | hutong_id 指向胡同。fact_status 区分核验、部分核验、冲突。coord_status 为 range_pending 时经纬度和相对坐标均为空 |
| D1 | routes · id | hutong_id 指向胡同。distance_m、estimated_walk_min 可空，未知距离和耗时不填零 |
| D1 | route_stops · (route_id, stop_order) | route_id 和 poi_id 分别指向路线与地点。站序为正整数，同一条路线同一站序不能重复。删路线级联删站点 |
| D2 | user_marks · poi_id | 地点 ID 同时是主外键。is_favorite、is_visited 限 0 或 1。photo_uris_json 为有序图片地址列表的 JSON 文本 |
| D2 | stamp_records · id | poi_id 建有索引，可对应多条历史记录。旧记录的 photo_uri 可为空，统计已盖章地点时排除空值并按地点去重 |
| D3 | journal_entries · id | route_id 可空，删路线时置空。title 在库内要求非空，界面允许不填。mood_tags_json 保存标签 |
| D3 | journal_media · id | entry_id 指向手记并建有索引，删手记时级联删除关联行。poi_id 可空，删地点时置空。sort_order 为正整数 |

**删除边界**　有标记或章记录引用的地点受 RESTRICT 保护，有站点引用时同样不能直接删除。相册删空只清理该地点的章和相册状态。手记关联、用户收藏和磁盘原件保留。

![图 05 关系表与对象映射](figures/structures.svg)

**为什么需要关联表**　站序属于一条路线中的某次出现。博物馆在旧 R02 排第三，在 R03 排第五，把站序写进地点表就会冲突。联合主键约束的是站位，允许不同路线复用同一个地点。数据库保留三条路线，展示适配器只选择站数为六、所有站点均能展示的 R03。

**为什么照片有两种存法**　地点相册按地点整体读取、重排和保存，使用 JSON 数组便于取首图，但单图检索和独立更新成本更高。手记媒体需要独立排序、配文和可选地点关联，单独建表便于维护外键。json_valid 只检查 JSON 语法，数组内容仍由应用处理。

用[种子数据](../../app/src/db/seed.sql)和下列查询复查站序。六行应依次为 59、55、53、51、24、20 号，均为 verified。

```sql
SELECT s.stop_order, p.id, p.house_number, p.name, p.fact_status
FROM route_stops AS s JOIN pois AS p ON p.id = s.poi_id
WHERE s.route_id = 'R03'
ORDER BY s.stop_order;
```

## 详细设计与一致性

![图 06 分层架构](figures/architecture.svg)

首页查询由 [AppDataProvider](../../app/src/integration/AppDataProvider.tsx) 调用[展示适配器](../../app/src/integration/repositoryAdapter.ts)，[仓储](../../app/src/db/repository.ts)执行查询，适配器核对事实状态和展示名单，并把[数据库类型](../../app/src/db/types.ts)转换为界面对象。安卓原生接口（含 `ShijiaAudioModule` 等 5 个 Kotlin 模块）见[模块说明](../../app/src/native/README.md)。

![图 07 删空相册时序](figures/sequence.svg)

**可验证的边界条件**　取消删除时原图与章不变。两张删至一张时保留章，最后一张删掉后撤章，重启后仍为空。删除章记录与修改标记在同一事务里，任一写入失败应一起回滚。图中只画成功路径，故障注入属于建议补测项。[普通相册与旧库升级记录](../04-process/tests/system-test-day4.md)可查已执行的场景。

## 软件配置管理

![图 08 静态资产管理](figures/assets.svg)
