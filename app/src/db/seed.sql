-- 《史家胡同 · 漫游志》SQLite 种子数据（幂等、非破坏式 upsert）
-- 权威来源：
--   docs/01-research/poi-data-sheet.md（18 条候选 POI，其中 13 条 fact_status='verified'）
--   docs/01-research/candidates/H01-shijia.md（胡同概览与两条西→东路线）
--   scripts/data/pois-voxel-contract.json（WGS-84 坐标与体素资产 ID）
-- 安全约定：
--   1. 禁止 DROP / TRUNCATE / DELETE / INSERT OR REPLACE 被用户表引用的 pois。
--   2. 重复执行或版本升级仅更新字典字段，绝不影响 user_marks / stamp_records / journal_entries / journal_media。
--   3. 10 个 range_pending 点位的 lat/lng/x_from_west_m/y_from_west_m 严格为 NULL（相对位置以体素模型为准）。
--   4. 独立命令行导入请显式包事务：BEGIN; .read seed.sql; COMMIT;
--   5. 录音文件尚未录制（无真实音频授权资产），audio_kind 显式写入 'recorded_audio' 且 audio_path 为 NULL。

PRAGMA foreign_keys = ON;

-- 1. 胡同主信息（hutongs）
INSERT INTO hutongs (
  id, name, english_name, district, subdistrict,
  length_official_m, length_osm_m, numbering_rule, origin_note,
  bounds_json, transit_json, etiquette_json, sound_themes_json, last_verified_date
) VALUES (
  'H01',
  '史家胡同',
  'Shijia Hutong',
  '东城区',
  '朝阳门街道',
  726.0,
  745.5,
  '东起西止，路北单号（59→11），路南双号（50→8）',
  '传统地名保护名录将史家胡同列为元代地名。到了明代，1560 年的《京师五城坊巷胡同集》里已经能读到这个名字。',
  '{"westEnd":{"lat":39.9169724,"lng":116.4114524,"street":"东四南大街"},"eastEnd":{"lat":39.9170371,"lng":116.4201910,"street":"朝阳门南小街"},"approxWidthM":7}',
  '[{"station":"灯市口站 A 口（地铁 5 号线）","distanceToWestM":93.5,"distanceToMuseumM":427.7,"note":"按 OSM WGS-84 节点直线计算"},{"station":"东四站 C 口（地铁 5/6 号线）","distanceToWestM":662,"note":"直线参考距离，行前以实时导航为准"}]',
  '["多数院落为现役民居、单位或学校，请于公共道路安静参观、勿擅入。","拍照打卡请勿对准住户正门私密空间或小学生拍摄。","建议避开学校上下学高峰。"]',
  '["胡同吆喝","鸽哨声","四合院生活声景","秋季风声"]',
  '2026-12-21'
)
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  english_name = excluded.english_name,
  district = excluded.district,
  subdistrict = excluded.subdistrict,
  length_official_m = excluded.length_official_m,
  length_osm_m = excluded.length_osm_m,
  numbering_rule = excluded.numbering_rule,
  origin_note = excluded.origin_note,
  bounds_json = excluded.bounds_json,
  transit_json = excluded.transit_json,
  etiquette_json = excluded.etiquette_json,
  sound_themes_json = excluded.sound_themes_json,
  last_verified_date = excluded.last_verified_date;

-- 2. 景点 POI（18 条候选：13 条 verified 供图鉴与交互，4 条 partial 与 1 条 conflict 仅供地图参照/考据留痕）
INSERT INTO pois (
  id, hutong_id, name, aliases_json, house_number, old_house_number, side, category,
  lat, lng, x_from_west_m, y_from_west_m, coord_status, protection_tier,
  access_type, access_status, opening_note, summary, story, architecture, sound_tag,
  correction_note, fact_status, source_ids_json, image_path, image_kind, fallback_svg_id,
  image_credit, license_status, audio_script, audio_path, audio_kind, audio_credit,
  audio_duration_sec, voxel_asset_id, stamp_design_id, stamp_tagline, last_verified_date
) VALUES
(
  'H01-P001', 'H01', '史家胡同小学二年级部', '["史家小学59号"]', '59号', NULL, 'north', '教育史迹 / 名校',
  39.9173431, 116.4123442, 76.14, 41.16, 'osm_centroid', NULL,
  'exterior_only', 'verified', '避开上下学高峰，在街边轻声经过。请勿在校门口停留、进入校园或拍摄师生。',
  '从 1939 年走来的校址',
  '从西口走进史家胡同，路北的 59 号是史家胡同小学二年级部。市教委的资料把这处校址的历史追溯到 1939 年 9 月。想想你上学时最熟悉的一段路。对这里的孩子来说，胡同里的一段墙、一处转角，也许就是每天快到学校时的路标。',
  '史家胡同西段路北的校址。', '课间与下课铃声（校外轻声经过）',
  '硬冲突隔离：传统说法称 1909–1911 游美学务处考场在此（S014/S028）；清华校友总会 2014 考据称前三批考场在学部考棚/京师法政学堂/清华学堂（S018），游美学务处旧门牌未查到。',
  'verified', '["S001","S013","S014","S018","S019","S028"]', NULL, 'schematic_svg', 'school',
  '原创 SVG 示意（M003/M009 实拍另行核验归档）', 'original_svg_cc0',
  '从西口走进史家胡同，路北的 59 号是史家胡同小学二年级部。市教委的资料把这处校址的历史追溯到 1939 年 9 月。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-59-school', 'stamp-p001', '学堂', '2026-12-21'
),
(
  'H01-P002', 'H01', '史家胡同 55 号院', '["55号院"]', '55号', NULL, 'north', '市级文保 / 故居',
  39.9173145, 116.4128729, 121.28, 37.98, 'osm_centroid', '第八批市级文物保护单位 8-1',
  'exterior_only', 'verified', '住宅不开放。请在街边轻声看门楼，避让进出的人，勿探看或拍摄院内。',
  '广亮大门后的三进院',
  '从街上看，55 号院最值得留意的是广亮大门。顺着门往里想，院子一重接着一重，前后共有三进。这座院子有多深？东城区图书馆的资料把它的南半部记在史家胡同 55 号，北半部却要到另一条街上找，门牌是内务部街 44 号。',
  '广亮大门与三进四合院。', NULL,
  '李维汉入住年份缺档案（S013 另有“80s 迁入 53 号”说）；“甲44号”/李铁映无官方依据；刘文辉/傅作义住 55 号已被 A 级证据否定。',
  'verified', '["S001","S002","S013","S016","S017"]', NULL, 'schematic_svg', 'mansion',
  '原创 SVG 示意图', 'original_svg_cc0',
  '从街上看，55 号院最值得留意的是广亮大门。顺着门往里想，院子一重接着一重，前后共有三进。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-55-courtyard', 'stamp-p002', '广亮', '2026-12-21'
),
(
  'H01-P003', 'H01', '好园宾馆 / 53 号宅院', '["好园宾馆","53号院"]', '53号', '25号', 'north', '市级文保 / 宅院',
  39.9170561, 116.4132096, 150.03, 9.29, 'osm_node', '第八批市级文物保护单位 8-1',
  'open_commercial', 'unknown', '非住客能否入内尚未确认。请在街边看门匾，勿堵入口或拍摄住客。',
  '“好园”二字从何而来',
  '53 号院曾是全国妇联的办公地点，邓颖超也曾在这里工作。后来，院子改作好园宾馆，门楼上的“好园”二字由她题写。把“好”字左右拆开，恰好是“女”和“子”。再把它们连起来读一遍，“女子园”这个有趣的读法，正好呼应了大院的往事。',
  '好园门楼与题匾。', NULL,
  '李莲英外宅/洪钧/张自忠/史可法祠堂均属民间传说（S031）；华国锋说法仅坊间传闻无权威日期。',
  'verified', '["S001","S002","S017","S031","S039"]', NULL, 'schematic_svg', 'garden',
  '原创 SVG 示意图', 'original_svg_cc0',
  '53 号院曾是全国妇联的办公地点，邓颖超也曾在这里工作。后来，院子改作好园宾馆，门楼上的“好园”二字由她题写。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-53-haoyuan', 'stamp-p003', '好园', '2026-12-21'
),
(
  'H01-P004', 'H01', '史家胡同 51 号院', '["51号院"]', '51号', '24号', 'north', '市级文保 / 故居',
  39.9174111, 116.4134610, 171.49, 48.71, 'osm_centroid', '第八批市级文物保护单位 8-1',
  'exterior_only', 'verified', '院落不开放。请在街边轻声经过，勿叩门、探看院内或拍摄住户。',
  '章含之笔下的大红门',
  '章士钊和女儿章含之都曾在 51 号院生活。章含之把家里的故事写进《跨过厚厚的大红门》，让读者也能从这道门走进她的回忆。从 55 号、53 号一路读到 51 号，三个门牌各有故事。在北京市第八批文物保护单位名单里，这三座宅院却合在同一条目下。',
  '与 53、55 号合列保护的宅院。', NULL,
  '“三进”测绘细节与乔冠华完整履历表述待二次核对。',
  'verified', '["S001","S002","S017","S039"]', NULL, 'schematic_svg', 'redgate',
  '原创 SVG 示意图（参考 PD 档案 M006）', 'original_svg_cc0',
  '章士钊和女儿章含之都曾在 51 号院生活。章含之把家里的故事写进《跨过厚厚的大红门》，让读者也能从这道门走进她的回忆。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-51-courtyard', 'stamp-p004', '红门', '2026-12-21'
),
(
  'H01-P005', 'H01', '史家胡同 50 号', '["50号院"]', '50号', NULL, 'south', '名人旧居',
  NULL, NULL, NULL, NULL, 'range_pending', NULL,
  'exterior_only', 'unknown', '推测仅外观（待补来源核验）',
  '据维基载原晚清外务部大臣梁敦彦后人房产，后转予徐向前夫妇居住。',
  '史家胡同 50 号位于胡同西段路南，公开资料记载曾为晚清外务部大臣梁敦彦后人房产，后转予徐向前夫妇居住。目前为居民管理院落，不对外开放。',
  NULL, NULL,
  '目前仅依赖 S037（维基），精确入住年份及独立第二来源待补；坐标待拾取。',
  'partial', '["S037"]', NULL, 'schematic_svg', 'residence',
  '原创 SVG 示意图（参考 PD 档案 M007）', 'original_svg_cc0',
  '史家胡同 50 号位于西段路南，安静伫立在青砖街墙之间。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-50-placeholder', 'stamp-p005', '五十', '2026-12-21'
),
(
  'H01-P006', 'H01', '史家胡同 47 号（荣毅仁故居）', '["47号院","荣毅仁故居"]', '47号', '23号', 'north', '名人故居',
  NULL, NULL, NULL, NULL, 'range_pending', NULL,
  'exterior_only', 'verified', '故居不开放。请在街边轻声经过，勿敲门寻访或将镜头伸进院内。',
  '荣毅仁故居里的“戒欺室”',
  '1978 年，荣毅仁从北太平庄搬到史家胡同 47 号，一住就是二十多年。小院里种着他喜欢的各色月季。客厅里曾挂着邓小平题写的“戒欺室”匾额。“戒欺”是荣毅仁的父亲荣德生奉行的信条，他在无锡的书房里也挂过一块写着“戒欺室”的匾。',
  '带东西厢房的小四合院。', NULL,
  '历史关联争议：旧 23→今 47 主链载傅作义 1946–1958、刘文辉 1959–1976 居此（S012/S013/S014/S030），但与央广 S015 “32 号说”冲突，缺《东城区地名志》原页。',
  'verified', '["S009","S010","S011","S012","S013","S014","S015","S030"]', NULL, 'schematic_svg', 'residence',
  '原创 SVG 示意图', 'original_svg_cc0',
  '1978 年，荣毅仁从北太平庄搬到史家胡同 47 号，一住就是二十多年。小院里种着他喜欢的各色月季。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-47-courtyard', 'stamp-p006', '戒欺', '2026-12-21'
),
(
  'H01-P007', 'H01', '史家胡同 45 号', '["45号院"]', '45号', NULL, 'north', '社区治理 / 建筑',
  NULL, NULL, NULL, NULL, 'range_pending', NULL,
  'exterior_only', 'verified', '这里是居民院落。垂花门在院内，请在街边轻声经过，勿入院寻找或拍摄。',
  '一扇垂花门的修复故事',
  '45 号院里的垂花门曾经破损得很厉害，木头不时掉落，居民只好用油毡布遮挡。2015 年，院落改造启动，修门成了一件大事。怎么找回门上原来的颜色？参与修复的团队先用三维扫描记录残存的构件，推想门的原貌，再从留下的漆片里找到了配色的线索。',
  '居民院内修复的垂花门。', NULL,
  '史家胡同风貌保护协会 2014-09-23 挂牌（S025）；聚合页 S033 载登记址为 24 号而非 45 号。',
  'verified', '["S025","S032","S033"]', NULL, 'schematic_svg', 'arch',
  '原创 SVG 示意图', 'original_svg_cc0',
  '45 号院里的垂花门曾经破损得很厉害，木头不时掉落，居民只好用油毡布遮挡。2015 年，院落改造启动，修门成了一件大事。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-45-chuihuamen', 'stamp-p007', '垂花', '2026-12-21'
),
(
  'H01-P008', 'H01', '北京红墙花园酒店', '["41号","红墙花园酒店"]', '41号', '22号片区', 'north', '精品酒店 / 使馆片区',
  NULL, NULL, NULL, NULL, 'range_pending', NULL,
  'open_commercial', 'unknown', '酒店住宿经营（非住客规则待核）',
  '现为青砖灰瓦朱漆门精品酒店，位于 1912 丹麦公使馆旧址大致片区。',
  '41 号北京红墙花园酒店位于 1912 年丹麦公使馆旧址大致片区，青砖灰瓦与红墙庭院营造出宁静的胡同尺度。',
  '铁艺大门、红砖墙与木露台庭院。', NULL,
  '1915 警方档案“旧路北 22 号（12 院落）”与今 41–47 精确切分边界未查到；已排除傅作义、洪承畴误传。',
  'partial', '["S028","S037"]', NULL, 'schematic_svg', 'wall',
  '原创 SVG 示意图', 'original_svg_cc0',
  '沿街往东便是 41 号北京红墙花园酒店，红墙与青砖灰瓦在胡同中形成鲜明的建筑节奏。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-41-redwall', 'stamp-p008', '红墙', '2026-12-21'
),
(
  'H01-P009', 'H01', '基督徒会堂旧址（今精诚实验幼儿园）', '["42号","精诚实验幼儿园"]', '42号', '42–43号', 'south', '近代史迹',
  39.9168894, 116.4149899, 302.03, -9.22, 'osm_centroid', NULL,
  'exterior_only', 'verified', '现为幼儿园，仅外观，勿向园内拍照',
  '1936 购地、1937-08-01 献堂、1955-08-07 后充公；今 42 号为精诚实验幼儿园。',
  '史家胡同 42 号一带曾为 1937 年献堂的基督徒会堂旧址，现为精诚实验幼儿园，通行时请安静并尊重儿童隐私。',
  '路南灰砖院墙与花架入口示意。', NULL,
  '1965 改号前后旧 42–43 与今 42 是否完全同一地块边界未查到。',
  'partial', '["S001","S028","S037"]', NULL, 'schematic_svg', 'church',
  '原创 SVG 示意图', 'original_svg_cc0',
  '路南 42 号一带曾为 1937 年献堂的基督徒会堂旧址，如今是幼儿园，请不要向园内拍照。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-42-placeholder', 'stamp-p009', '会堂', '2026-12-21'
),
(
  'H01-P010', 'H01', '史家胡同 32 号', '["32号院","32号待考院落"]', '32号', NULL, 'south', '待考院落（门牌争议）',
  NULL, NULL, NULL, NULL, 'range_pending', NULL,
  'conflict_pending', 'unknown', '推测仅外观（门牌归属争议待查档）',
  '存在“傅作义故居在 32 号”说法，目前作为待考院落以院号呈现，不作定论标题。',
  '史家胡同 32 号位于胡同南侧中段，现为居民院落，请在公共道路安静参观，不打扰住户日常起居。',
  NULL, NULL,
  'CF-01 必要事实冲突：央广 S015 称解放初期傅作义住 32 号，但与旧 23 号（今 47 号路北）主链及 1958 前住址时间线矛盾；待查《东城区地名志》。',
  'conflict', '["S011","S012","S013","S015"]', NULL, 'schematic_svg', 'wall',
  '原创 SVG 示意图（参考 PD 档案 M005）', 'original_svg_cc0',
  '史家胡同 32 号位于南侧中段，请沿着公共街巷缓步经过，留心老城院墙与秋日树色。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-32-pending', 'stamp-p010', '卅二', '2026-12-21'
),
(
  'H01-P011', 'H01', '史家胡同博物馆', '["凌叔华故居","24号博物馆","声音展厅"]', '24号', '甲54号', 'south', '博物馆 / 故居',
  39.9166059, 116.4162478, 409.43, -40.69, 'osm_node', NULL,
  'open_free', 'verified', '行前请查馆方最新公告，确认开放时间、午间能否入馆及预约要求。拍摄前请留意展厅标识。',
  '在凌叔华故居听见老北京',
  '路南 24 号曾是作家凌叔华的家。2013 年，这里成了史家胡同博物馆。居民们拿出家里的收音机、黑白电视机和公交月票，让日常用品也成了展品。还有些展品要用耳朵去找。馆里收集了七十多种胡同声音，其中有警哨，也有脚铃。听的时候，试试先不看名字，你能猜出几种？',
  '两进四合院，院中有柿子树。', '警哨、脚铃等胡同声音',
  'S023 与 S038 记录的午间安排不同，出行前请复核馆方公告。',
  'verified', '["S001","S020","S021","S022","S023","S033","S038"]', NULL, 'schematic_svg', 'museum',
  '原创 SVG 示意（M002 展板 CC BY-SA 4.0 / M004 另行归档）', 'original_svg_cc0',
  '路南 24 号曾是作家凌叔华的家。2013 年，这里成了史家胡同博物馆。居民们拿出家里的收音机、黑白电视机和公交月票，让日常用品也成了展品。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-24-museum', 'stamp-p011', '京声', '2026-12-21'
),
(
  'H01-P012', 'H01', '史家胡同文创社 / 文创馆', '["史家胡同文创社","22号文创馆"]', '22号', NULL, 'south', '公共文化 / 文创',
  39.9169261, 116.4163949, 421.99, -5.14, 'osm_centroid', NULL,
  'open_commercial', 'unknown', '营业时间尚未确认，请看现场公示。若遇社区活动，拍摄前先征得参与者同意。',
  '博物馆旁的文创小屋',
  '博物馆旁的 22 号，原本有一间闲置的小屋。2016 年，史家胡同文创社在这里起步，四十多平方米的空间成了讲述街坊故事的地方。文创社曾用一幅近三米长的画卷串起二十六个院落的故事。要是请你为这条胡同画一页手记，你会挑哪一扇门？',
  '由闲置空间改成的社区文创小屋。', NULL,
  '2024–2026 官方营业时间公告未检出。',
  'verified', '["S001","S024"]', NULL, 'schematic_svg', 'craft',
  '原创 SVG 示意图', 'original_svg_cc0',
  '博物馆旁的 22 号，原本有一间闲置的小屋。2016 年，史家胡同文创社在这里起步，四十多平方米的空间成了讲述街坊故事的地方。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-22-store', 'stamp-p012', '文创', '2026-12-21'
),
(
  'H01-P013', 'H01', '北京人艺发祥地大院', '["海棠院儿","20号院","北京人艺摇篮"]', '20号', '56号', 'south', '戏剧文化 / 历史院落',
  39.9167185, 116.4168021, 456.76, -28.19, 'osm_centroid', NULL,
  'exterior_only', 'verified', '这里是生活院落，不开放参观。请在街边轻声经过，勿入院寻访或拍摄居民。',
  '北京人艺的建院大会',
  '翻看北京人艺的往事，会读到“史家胡同 56 号”。那是今天 20 号院的旧门牌。1952 年，北京人民艺术剧院在这里举行建院大会，曹禺出任首任院长。在剧院的早年，不少戏就在院里排练。后来剧院迁往首都剧场，院子成了职工宿舍，焦菊隐、于是之等人也曾在这里生活。',
  '北京人艺早期工作和生活的院落。', NULL,
  '已纠偏：非老舍故居（老舍故居位于丰富胡同 19 号）；曹汝霖传闻无档案依据。',
  'verified', '["S001","S028","S037","S040"]', NULL, 'schematic_svg', 'theater',
  '原创 SVG 示意图（参考 PD 档案 M008）', 'original_svg_cc0',
  '翻看北京人艺的往事，会读到“史家胡同 56 号”。那是今天 20 号院的旧门牌。1952 年，北京人民艺术剧院在这里举行建院大会，曹禺出任首任院长。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-20-bpat', 'stamp-p013', '海棠', '2026-12-21'
),
(
  'H01-P014', 'H01', '史家胡同 11 号住宅', '["11号院"]', '11号', NULL, 'north', '北京市历史建筑',
  NULL, NULL, NULL, NULL, 'range_pending', '北京市第一批历史建筑（429 处第 22 处，2019-11-25 公告）',
  'exterior_only', 'unknown', '请只在公共街巷轻声看外观。住宅内部开放情况未确认，勿入院、窥窗或拍摄住户。',
  '同一处住宅，两种建筑',
  '走到路北 11 号，留意名录里的两个词“西式楼房”和“倒座房”。在北京市第一批历史建筑名录里，它们写在同一处住宅的名下。还记得西段 55、53、51 号院吗？那边是三个门牌合列一项文物保护单位，这里则是一个门牌下记录了两种建筑。沿街读门牌，也能读出院落的不同组合。',
  '西式楼房与倒座房。', NULL,
  '市政府批复文号、表内登记编号、历史业主与建年未公开；二/三批名录均无史家胡同其他门牌。',
  'verified', '["S004","S005","S006"]', NULL, 'schematic_svg', 'villa',
  '原创 SVG 示意图', 'original_svg_cc0',
  '走到路北 11 号，留意名录里的两个词“西式楼房”和“倒座房”。在北京市第一批历史建筑名录里，它们写在同一处住宅的名下。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-11-western', 'stamp-p014', '西楼', '2026-12-21'
),
(
  'H01-P015', 'H01', '史家胡同 8 号', '["8号院"]', '8号', '61号', 'south', '名人旧居',
  NULL, NULL, NULL, NULL, 'range_pending', NULL,
  'exterior_only', 'unknown', '推测仅外观（待补来源核验）',
  '据维基载曾为同仁堂经理乐松生房产，于光远、黄敬曾居。',
  '史家胡同 8 号位于东段路南，公开资料记载曾为同仁堂经理乐松生房产，于光远、黄敬曾居于此。',
  NULL, NULL,
  '目前仅依赖 S037（维基），精确入住年份及独立第二来源待补；待核线索不作定论。',
  'partial', '["S037"]', NULL, 'schematic_svg', 'residence',
  '原创 SVG 示意图', 'original_svg_cc0',
  '走到胡同东段路南，8 号院曾留下老城商界与学界人物的居住记忆，现请于门外安静参观。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-08-courtyard', 'stamp-p015', '东八', '2026-12-21'
),
(
  'H01-P016', 'H01', '史家胡同 33 号院', '["33号院","王炳南旧居"]', '33号', NULL, 'north', '名人旧居',
  NULL, NULL, NULL, NULL, 'range_pending', NULL,
  'exterior_only', 'unknown', '院落不开放。请在街边轻声经过，勿叩门或拍摄院内。',
  '外交官王炳南曾居此院',
  '史家胡同 33 号位于胡同中段路北，24 号博物馆对面偏东。公开资料与胡同走访记录显示，原外交部副部长王炳南（1908—1988）在 1964 年后曾居住于此。院落门外保留青灰砖墙与邻墙彩绘，现仅在街外静览。',
  '青灰砖墙与双灯笼门楼，东侧紧邻彩绘墙。', NULL,
  '多源交叉记王炳南 1964 年后曾居 33 号（无档案原件）；“兰畹敬庐”旧匾仅自媒体孤证，不作定论；民国张君度及 1972 年后仲曦东说待进一步核验。',
  'verified', '["S048","S049","S050","S051","S052"]', NULL, 'schematic_svg', 'residence',
  '原创 SVG 示意图', 'original_svg_cc0',
  '史家胡同 33 号位于中段路北，公开资料与胡同走访记录显示，原外交部副部长王炳南在 1964 年后曾居住于此。',
  NULL, 'recorded_audio', NULL, NULL, 'north-mural', 'stamp-p016', '外交', '2026-12-23'
),
(
  'H01-P017', 'H01', '史家胡同 27 号', '["27号院","艾青寓所"]', '27号', NULL, 'north', '名人寓所',
  NULL, NULL, NULL, NULL, 'range_pending', NULL,
  'exterior_only', 'unknown', '院落不开放。请在街边轻声经过，勿叩门或拍摄住户。',
  '诗人艾青曾在此暂居写作',
  '诗人艾青（1910—1996）从新疆返京后，曾在此处过渡暂居。据中国作家网转载文章记载，1978 年 7 月一家人迁入史家胡同 27 号五间房，直至 1979 年 12 月搬往北纬饭店；其间写下《在浪尖上》《光的赞歌》《古罗马的大斗技场》等诗作。',
  '灰砖门楼与彩绘门廊。', NULL,
  '属约一年半的临时过渡寓所，宜称“曾居/寓所”而非长期“故居”。徐刚《光明日报》回忆 1976 年冬已暂住史家胡同大杂院，与 1978 年 7 月入住说存在时间差，暂并列待复核。',
  'verified', '["S014","S050","S054","S055","S056"]', NULL, 'schematic_svg', 'redgate',
  '原创 SVG 示意图', 'original_svg_cc0',
  '诗人艾青从新疆返京后，曾在此处过渡暂居。据记载，1978 年 7 月迁入史家胡同 27 号，其间写下《光的赞歌》等诗作。',
  NULL, 'recorded_audio', NULL, NULL, 'lane27-north', 'stamp-p017', '诗韵', '2026-12-23'
),
(
  'H01-P018', 'H01', '史家胡同 13 号', '["13号院","史家13號","细活里"]', '13号', NULL, 'north', '街景空间 / 手作',
  NULL, NULL, NULL, NULL, 'range_pending', NULL,
  'open_commercial', 'unknown', '沿街门牌与空间开放情况以现场为准，请勿打扰相邻住户。',
  '绿门红墙间的手作生活空间',
  '沿着胡同东段路北经过 11 号再向东，可见一处外翻绿门与红门紧邻的门面，绿门上挂着“史家 13 號”木牌，旁侧窗内立着“细活里”字样。这里以手作与可持续生活小物为特色，为安静的老街增添了一处慢节奏的停留点。',
  '外翻绿门、菱格亮窗与红门并置的沿街立面。', NULL,
  '待核说明：自媒体视频字幕曾称“著名版画家、山水画家、出版家邹雅曾居史家胡同 13 号院”，但公开权威资料暂未见交叉印证，不作为定论写入标题或正文。相对位置以体素模型为准。',
  'verified', '["S001"]', NULL, 'schematic_svg', 'residence',
  '原创 SVG 示意图', 'original_svg_cc0',
  '史家胡同 13 号位于东段路北，绿门旁挂着“史家 13 號”木牌，旁侧“细活里”空间充满手作生活气息。',
  NULL, 'recorded_audio', NULL, NULL, 'dongdan-north', 'stamp-p018', '细活', '2026-12-23'
)
ON CONFLICT(id) DO UPDATE SET
  hutong_id = excluded.hutong_id,
  name = excluded.name,
  aliases_json = excluded.aliases_json,
  house_number = excluded.house_number,
  old_house_number = excluded.old_house_number,
  side = excluded.side,
  category = excluded.category,
  lat = excluded.lat,
  lng = excluded.lng,
  x_from_west_m = excluded.x_from_west_m,
  y_from_west_m = excluded.y_from_west_m,
  coord_status = excluded.coord_status,
  protection_tier = excluded.protection_tier,
  access_type = excluded.access_type,
  access_status = excluded.access_status,
  opening_note = excluded.opening_note,
  summary = excluded.summary,
  story = excluded.story,
  architecture = excluded.architecture,
  sound_tag = excluded.sound_tag,
  correction_note = excluded.correction_note,
  fact_status = excluded.fact_status,
  source_ids_json = excluded.source_ids_json,
  image_path = excluded.image_path,
  image_kind = excluded.image_kind,
  fallback_svg_id = excluded.fallback_svg_id,
  image_credit = excluded.image_credit,
  license_status = excluded.license_status,
  audio_script = excluded.audio_script,
  audio_path = excluded.audio_path,
  audio_kind = excluded.audio_kind,
  audio_credit = excluded.audio_credit,
  audio_duration_sec = excluded.audio_duration_sec,
  voxel_asset_id = excluded.voxel_asset_id,
  stamp_design_id = excluded.stamp_design_id,
  stamp_tagline = excluded.stamp_tagline,
  last_verified_date = excluded.last_verified_date;

-- 3. 推荐走法 R03（R01/R02 保留历史引用，严格西 → 东；逐段距离与耗时未实测，诚实留 NULL）
INSERT INTO routes (
  id, hutong_id, title, theme, distance_m, estimated_walk_min, estimated_visit_min, highlight_note, route_badge_stamp_id
) VALUES
(
  'R01', 'H01', '半部近代史 · 名人宅院与外交记忆线', '建筑与人文（西→东）',
  NULL, NULL, NULL,
  '串联 59 号教育史迹、55/53/51 号市级文保院落与 47 号荣毅仁故居。', 'route-badge-r01'
),
(
  'R02', 'H01', '文学戏剧 · 老城声音与社区更新线', '声景与社区（西→东）',
  NULL, NULL, NULL,
  '沿途可留意居民共创的胡同微花园与秋日树影，重点停留 24 号博物馆声音展厅与 20 号人艺发祥地。', 'route-badge-r02'
),
(
  'R03', 'H01', '从史家小学走到北京人艺发祥地', '西向东 · 院落与人文',
  NULL, NULL, NULL,
  '从西口沿主街向东，沿途看门楼、听胡同声音，走到人艺发祥地。', NULL
)
ON CONFLICT(id) DO UPDATE SET
  hutong_id = excluded.hutong_id,
  title = excluded.title,
  theme = excluded.theme,
  distance_m = excluded.distance_m,
  estimated_walk_min = excluded.estimated_walk_min,
  estimated_visit_min = excluded.estimated_visit_min,
  highlight_note = excluded.highlight_note,
  route_badge_stamp_id = excluded.route_badge_stamp_id;

-- 4. 路线站点关联（按 H01-shijia.md 严格西 → 东；微花园解说写入 tip，不建伪 POI）
INSERT INTO route_stops (route_id, stop_order, poi_id, tip) VALUES
  ('R03', 1, 'H01-P001', '从西口向东经过史家小学，避开上下学高峰，勿拍师生。'),
  ('R03', 2, 'H01-P002', '从街边看广亮大门，住宅不开放。'),
  ('R03', 3, 'H01-P003', '留意好园宾馆的门匾，别挡住入口。'),
  ('R03', 4, 'H01-P004', '在街边看大红门，院落不开放。'),
  ('R03', 5, 'H01-P011', '到馆听老北京的声音。开放与预约请先查馆方公告。'),
  ('R03', 6, 'H01-P013', '到北京人艺发祥地读海棠院的故事。居民院落不开放。'),
  ('R01', 1, 'H01-P001', '在用小学，避开上下学高峰，仅在街外参观。'),
  ('R01', 2, 'H01-P002', '第八批市保 8-1 院落，留意广亮大门形制。'),
  ('R01', 3, 'H01-P003', '好园宾馆门前市保石碑与题匾。'),
  ('R01', 4, 'H01-P004', '《跨过厚厚的大红门》故地，现为封闭管理院落。'),
  ('R01', 5, 'H01-P005', '历史旧居候选（暂不纳入默认图鉴）。'),
  ('R01', 6, 'H01-P006', '荣毅仁故居，门外静览。'),
  ('R01', 7, 'H01-P010', '待考院落（存在归属争议，暂不纳入默认图鉴）。'),
  ('R01', 8, 'H01-P015', '东段南侧历史旧居候选（暂不纳入默认图鉴）。'),
  ('R02', 1, 'H01-P007', '居民院内修复垂花门；沿途可留意居民参与共创的胡同微花园（S026/S034–S036）。'),
  ('R02', 2, 'H01-P008', '红墙花园酒店片区（暂不纳入默认图鉴）。'),
  ('R02', 3, 'H01-P011', '建议重点停留：24 号史家胡同博物馆声音展厅与微缩沙盘。'),
  ('R02', 4, 'H01-P012', '紧邻博物馆东侧的社区文创空间。'),
  ('R02', 5, 'H01-P013', '北京人艺发祥地“海棠院儿”，非老舍故居。'),
  ('R02', 6, 'H01-P014', '北京市第一批历史建筑，西式楼房与倒座房。')
ON CONFLICT(route_id, stop_order) DO UPDATE SET
  poi_id = excluded.poi_id,
  tip = excluded.tip;
