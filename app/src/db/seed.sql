-- 《史家胡同 · 漫游志》SQLite 种子数据（幂等、非破坏式 upsert）
-- 权威来源：
--   docs/01-research/poi-data-sheet.md（15 条候选 POI，其中 10 条 fact_status='verified'）
--   docs/01-research/candidates/H01-shijia.md（胡同概览与两条西→东路线）
--   scripts/data/pois-voxel-contract.json（WGS-84 坐标与体素资产 ID）
-- 安全约定：
--   1. 禁止 DROP / TRUNCATE / DELETE / INSERT OR REPLACE 被用户表引用的 pois。
--   2. 重复执行或版本升级仅更新字典字段，绝不影响 user_marks / stamp_records / journal_entries / journal_media。
--   3. 7 个 range_pending 点位的 lat/lng/x_from_west_m/y_from_west_m 严格为 NULL。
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
  '2022-03-01 传统地名保护名录将史家胡同归入元代 2 处之一（H01-S007）；1560 年《京师五城坊巷胡同集》为最早明确文字记载；东四南为 2005 年第三批历史文化街区。',
  '{"westEnd":{"lat":39.9169724,"lng":116.4114524,"street":"东四南大街"},"eastEnd":{"lat":39.9170371,"lng":116.4201910,"street":"朝阳门南小街"},"approxWidthM":7}',
  '[{"station":"灯市口站 A 口（地铁 5 号线）","distanceToWestM":93.5,"distanceToMuseumM":427.7,"note":"按 OSM WGS-84 节点直线计算"},{"station":"东四站 C 口（地铁 5/6 号线）","distanceToWestM":662,"note":"直线参考距离，行前以实时导航为准"}]',
  '["多数院落为现役民居、单位或学校，请于公共道路安静参观、勿擅入。","拍照打卡请勿对准住户正门私密空间或小学生拍摄。","建议避开工作日 59 号小学与 42 号幼儿园上下学高峰。"]',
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

-- 2. 景点 POI（15 条候选：10 条 verified 供图鉴与交互，4 条 partial 与 1 条 conflict 仅供地图参照/考据留痕）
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
  'exterior_only', 'verified', '在用小学，仅外观，避开上下学高峰',
  '1939-09 创办；市教委 2025-06-12 确认 59 号为史家胡同小学二年级部；B 级多源载为史可法祠堂旧址。',
  '史家胡同小学二年级部创办于 1939 年 9 月，坐落在胡同西段路北，多处资料记载这里曾为史可法祠堂旧址。校园内留有南北两块运动场，至今仍是周边充满朝气的教学空间，经过时请于公共道路安静参观并避开上下学高峰。',
  '校门与青砖街墙沿北侧展开，院内含南北两块运动场。', '课间与下课铃声（校外轻声经过）',
  '硬冲突隔离：传统说法称 1909–1911 游美学务处考场在此（S014/S028）；清华校友总会 2014 考据称前三批考场在学部考棚/京师法政学堂/清华学堂（S018），游美学务处旧门牌未查到。',
  'verified', '["S001","S013","S014","S018","S019","S028"]', NULL, 'schematic_svg', 'school',
  '原创 SVG 示意（M003/M009 实拍另行核验归档）', 'original_svg_cc0',
  '您现在看到的是史家胡同 59 号，史家胡同小学二年级部。学校创办于 1939 年，校园如今仍是教学场所，请轻声慢行。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-59-school', 'stamp-p001', '学堂', '2026-12-21'
),
(
  'H01-P002', 'H01', '史家胡同 55 号院', '["55号院"]', '55号', NULL, 'north', '市级文保 / 故居',
  39.9173145, 116.4128729, 121.28, 37.98, 'osm_centroid', '第八批市级文物保护单位 8-1',
  'exterior_only', 'verified', '外交部宿舍，不开放',
  '第八批市保 8-1（三号合列），三进四合院、广亮大门；主流称李维汉曾居（现为外交部宿舍）。',
  '史家胡同 55 号院与 53、51 号院合列为第八批北京市文物保护单位，保留规整的广亮大门与三进院落格局。院落南半部为今 55 号，北半部现为内务部街 44 号。主流资料记载李维汉曾居于此，目前院内不对外开放。',
  '广亮大门、三进四合院格局，南半部为今 55 号，北半部现为内务部街 44 号。', NULL,
  '李维汉入住年份缺档案（S013 另有“80s 迁入 53 号”说）；“甲44号”/李铁映无官方依据；刘文辉/傅作义住 55 号已被 A 级证据否定。',
  'verified', '["S001","S002","S013","S016","S017"]', NULL, 'schematic_svg', 'mansion',
  '原创 SVG 示意图', 'original_svg_cc0',
  '55 号院保留了规整的广亮大门与三进四合院格局，与东侧 53、51 号院共同构成第八批市级文物保护单位。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-55-courtyard', 'stamp-p002', '广亮', '2026-12-21'
),
(
  'H01-P003', 'H01', '好园宾馆 / 53 号宅院', '["好园宾馆","53号院"]', '53号', '25号', 'north', '市级文保 / 宅院',
  39.9170561, 116.4132096, 150.03, 9.29, 'osm_node', '第八批市级文物保护单位 8-1',
  'open_commercial', 'unknown', '宾馆经营（非住客进入规则待核）',
  '第八批市保 8-1；全国妇联早期办公地（帅孟奇/邓颖超/康克清），1984 改建好园宾馆（邓颖超题匾）。',
  '53 号宅院同属第八批市级文物保护单位，曾为全国妇联早期办公地，帅孟奇、邓颖超、康克清等曾在此工作。1984 年改建为好园宾馆，门前匾额由邓颖超题写，朱漆大门与门前石碑共同构成西段醒目的地标。',
  '朱红大门、好园题匾与门前市保石碑，院落尺度规整典雅。', NULL,
  '李莲英外宅/洪钧/张自忠/史可法祠堂均属民间传说（S031）；华国锋说法仅坊间传闻无权威日期。',
  'verified', '["S001","S002","S017","S031"]', NULL, 'schematic_svg', 'garden',
  '原创 SVG 示意图', 'original_svg_cc0',
  '这里是史家胡同 53 号好园宾馆，曾是全国妇联早期办公地。1984 年改建后保留了典雅的宅院尺度与门楼题匾。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-53-haoyuan', 'stamp-p003', '好园', '2026-12-21'
),
(
  'H01-P004', 'H01', '史家胡同 51 号院', '["51号院"]', '51号', '24号', 'north', '市级文保 / 故居',
  39.9174111, 116.4134610, 171.49, 48.71, 'osm_centroid', '第八批市级文物保护单位 8-1',
  'exterior_only', 'verified', '封闭管理院落，不开放',
  '第八批市保 8-1；原李树春私邸，1960 章士钊迁入，章含之、乔冠华、洪晃曾居，《跨过厚厚的大红门》记其事。',
  '51 号院原为李树春私邸，1960 年章士钊迁入，章含之、乔冠华、洪晃曾在此居住。散文集《跨过厚厚的大红门》记述了这座宅院与当代外交史交织的往事，现为封闭管理院落，可在街外欣赏门楼形制。',
  '广亮大门朱红厚门，院落格局规整。', NULL,
  '“三进”测绘细节与乔冠华完整履历表述待二次核对。',
  'verified', '["S001","S002","S017"]', NULL, 'schematic_svg', 'redgate',
  '原创 SVG 示意图（参考 PD 档案 M006）', 'original_svg_cc0',
  '51 号院因散文集《跨过厚厚的大红门》而被广为人知，1960 年起章士钊、章含之、乔冠华曾先后在此生活。',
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
  'exterior_only', 'verified', '不开放',
  '统战部确认 1978 年迁入 47 号居 20 余年，1988 年邓小平题“戒欺室”匾。',
  '47 号院为荣毅仁故居，1978 年迁入居住二十余年，1988 年邓小平亲题“戒欺室”匾额。此院在历史上亦常被提及为旧 23 号宅院所在片区，目前不对外开放。',
  '传统北侧四合院门楼，街面青砖墙延续西段肌理。', NULL,
  '历史关联争议：旧 23→今 47 主链载傅作义 1946–1958、刘文辉 1959–1976 居此（S012/S013/S014/S030），但与央广 S015 “32 号说”冲突，缺《东城区地名志》原页。',
  'verified', '["S009","S010","S011","S012","S013","S014","S015","S030"]', NULL, 'schematic_svg', 'residence',
  '原创 SVG 示意图', 'original_svg_cc0',
  '史家胡同 47 号为荣毅仁故居，1978 年迁入居住二十余年，院内曾悬“戒欺室”匾额。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-47-courtyard', 'stamp-p006', '戒欺', '2026-12-21'
),
(
  'H01-P007', 'H01', '史家胡同 45 号', '["45号院"]', '45号', NULL, 'north', '社区治理 / 建筑',
  NULL, NULL, NULL, NULL, 'range_pending', NULL,
  'exterior_only', 'verified', '居民自治院落，不列为开放景点',
  '三进四合院微更新试点院落，原址复建垂花门（居民自治院落，不列为开放景点）。',
  '45 号院是一座三进四合院社区微更新试点院落，原址复建了素净典雅的黑红净垂花门，并配有无障碍木坡道，兼顾风貌保护与居民日常通行。',
  '三进四合院微更新试点，复建黑红净垂花门及无障碍木坡道。', NULL,
  '史家胡同风貌保护协会 2014-09-23 挂牌（S025）；聚合页 S033 载登记址为 24 号而非 45 号。',
  'verified', '["S025","S032","S033"]', NULL, 'schematic_svg', 'arch',
  '原创 SVG 示意图', 'original_svg_cc0',
  '45 号院展示了史家胡同的社区微更新实践，原址复建的黑红净垂花门兼顾风貌保护与居民通行。',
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
  'open_free', 'verified', '周二–日 09:30–16:30（无午休，16:20 止入），周一闭馆，免费，个人免预约，8+ 团队预约，瞬时限流 500',
  '2013-10-18 开馆，2023 年底起由朝阳门街道+北京住总集团运营；8 展厅、130 院落沙盘与 70 余种老北京声音。',
  '这里曾是凌叔华的故居，2013 年 10 月开馆。馆内设八个展厅，陈列着依照 1957 测绘与 1959 航拍复原的一百三十座四合院微缩沙盘。声音展厅收录了七十多种老北京胡同声响，从吆喝声到鸽哨声，把旧城的一天留在了院子里。',
  '深色木双门、黑底金匾、两进四合院、藤架花窗与老柿子树。', '70 余种老北京声音（吆喝、鸽哨等）',
  '最近可查公开规则（发布日未标，核验日 2026-12-21）：周二–日 09:30–16:30 无午休、16:20 止入；09:30–12:00 / 14:00–16:30 为 2013 旧规（S038）。行前以官方公众号为准。',
  'verified', '["S001","S020","S021","S022","S023","S033","S038"]', NULL, 'schematic_svg', 'museum',
  '原创 SVG 示意（M002 展板 CC BY-SA 4.0 / M004 另行归档）', 'original_svg_cc0',
  '欢迎来到史家胡同 24 号博物馆。这里原是作家凌叔华故居，馆内陈列百余座微缩四合院沙盘，并收录七十多种老北京胡同声音。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-24-museum', 'stamp-p011', '京声', '2026-12-21'
),
(
  'H01-P012', 'H01', '史家胡同文创社 / 文创馆', '["史家胡同文创社","22号文创馆"]', '22号', NULL, 'south', '公共文化 / 文创',
  39.9169261, 116.4163949, 421.99, -5.14, 'osm_centroid', NULL,
  'open_commercial', 'unknown', '公共文创空间（2024–2026 官方营业时间公告未检出）',
  '废旧储物间/水站改造，2025-12 仍在运营；社区文化与“史家礼物”空间。',
  '紧邻 24 号博物馆的 22 号平房由废旧储物间与水站改造而成，朱红窗框与门前长椅汇聚着“史家礼物”与社区文化。',
  '约 40 平方米临街平房、红框橱窗与社区微更新空间。', NULL,
  '2024–2026 官方营业时间公告未检出。',
  'verified', '["S001","S024"]', NULL, 'schematic_svg', 'craft',
  '原创 SVG 示意图', 'original_svg_cc0',
  '博物馆东侧紧邻的 22 号文创社，由旧储物间与水站微更新而来，是社区文化与“史家礼物”的展示窗口。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-22-store', 'stamp-p012', '文创', '2026-12-21'
),
(
  'H01-P013', 'H01', '北京人艺发祥地大院', '["海棠院儿","20号院","北京人艺摇篮"]', '20号', '56号', 'south', '戏剧文化 / 历史院落',
  39.9167185, 116.4168021, 456.76, -28.19, 'osm_centroid', NULL,
  'exterior_only', 'verified', '大院不开放',
  '1952-06-12 北京人艺成立地与早期宿舍，曹禺、焦菊隐、于是之、蓝天野等曾居。',
  '20 号院被称为“海棠院儿”，是 1952 年北京人民艺术剧院的成立地与早期宿舍，曹禺、焦菊隐、于是之、蓝天野等曾居于此。',
  '前侧灰砖院门与后侧五层爬藤棕砖宿舍楼。', NULL,
  '已纠偏：非老舍故居（老舍故居位于丰富胡同 19 号）；曹汝霖传闻无档案依据。',
  'verified', '["S001","S028","S037"]', NULL, 'schematic_svg', 'theater',
  '原创 SVG 示意图（参考 PD 档案 M008）', 'original_svg_cc0',
  '史家胡同 20 号是被称为“海棠院儿”的北京人艺发祥地大院，1952 年北京人民艺术剧院在这里诞生。',
  NULL, 'recorded_audio', NULL, NULL, 'shijia-20-bpat', 'stamp-p013', '海棠', '2026-12-21'
),
(
  'H01-P014', 'H01', '史家胡同 11 号住宅', '["11号院"]', '11号', NULL, 'north', '北京市历史建筑',
  NULL, NULL, NULL, NULL, 'range_pending', '北京市第一批历史建筑（429 处第 22 处，2019-11-25 公告）',
  'exterior_only', 'unknown', '推测仅外观',
  '第一批历史建筑（429 处第 22 处，2019-11-25 公告），“西式楼房；倒座房”。',
  '11 号住宅入选北京市第一批历史建筑，以倒座房与二层民国西洋式小楼的组合，展现胡同东段独特的近代风貌。',
  '临街倒座房与二层民国西洋式红砖窗套小楼。', NULL,
  '市政府批复文号、表内登记编号、历史业主与建年未公开；二/三批名录均无史家胡同其他门牌。',
  'verified', '["S004","S005","S006"]', NULL, 'schematic_svg', 'villa',
  '原创 SVG 示意图', 'original_svg_cc0',
  '史家胡同 11 号入选北京市第一批历史建筑，倒座房与西洋式二层小楼见证了东段的近代建筑交融。',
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

-- 3. 推荐路线（2 条，严格西 → 东；逐段距离与耗时未实测，诚实留 NULL）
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
  ('R01', 1, 'H01-P001', '在用小学，避开上下学高峰，仅在街外参观。'),
  ('R01', 2, 'H01-P002', '第八批市保 8-1 院落，留意广亮大门形制。'),
  ('R01', 3, 'H01-P003', '好园宾馆门前市保石碑与题匾。'),
  ('R01', 4, 'H01-P004', '《跨过厚厚的大红门》故地，现为封闭管理院落。'),
  ('R01', 5, 'H01-P005', '历史旧居候选（暂不纳入默认图鉴）。'),
  ('R01', 6, 'H01-P006', '荣毅仁故居，门外静览。'),
  ('R01', 7, 'H01-P010', '待考院落（存在归属争议，暂不纳入默认图鉴）。'),
  ('R01', 8, 'H01-P015', '东段南侧历史旧居候选（暂不纳入默认图鉴）。'),
  ('R02', 1, 'H01-P007', '微更新试点复建垂花门；沿途可留意居民参与共创的胡同微花园（S026/S034–S036）。'),
  ('R02', 2, 'H01-P008', '红墙花园酒店片区（暂不纳入默认图鉴）。'),
  ('R02', 3, 'H01-P011', '建议重点停留：24 号史家胡同博物馆声音展厅与微缩沙盘。'),
  ('R02', 4, 'H01-P012', '紧邻博物馆东侧的社区文创空间。'),
  ('R02', 5, 'H01-P013', '北京人艺发祥地“海棠院儿”，非老舍故居。'),
  ('R02', 6, 'H01-P014', '北京市第一批历史建筑，中西合璧二层小楼。')
ON CONFLICT(route_id, stop_order) DO UPDATE SET
  poi_id = excluded.poi_id,
  tip = excluded.tip;
