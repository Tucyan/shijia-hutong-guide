import type {
  HutongRoute,
  HutongSpot,
  JournalEntry,
  RoamDirection,
  StickerId,
} from '../types/models';

export type { HutongSpot, RoamDirection };

/**
 * 正式五页面展示数据（面向最终用户的干净口径）
 * - HUTONG_SPOTS 保留 15 条完整候选供地图与参照对齐
 * - DISPLAY_SPOTS / isDisplaySpot 严格过滤为调研表 fact_status = verified 的 10 处点位（西→东顺序），
 *   含 47 号（P006）、45 号（P007）、11 号（P014），不含 42 号（P009），
 *   作为图鉴、搜索、首页互动、自由漫游与分享海报的唯一展示集合
 * - 地图锚点仅落位有 OSM 节点或地块参考点的院落，其余点位绝不伪造坐标
 * - 不提供选线/路线章/路线筛选；支持西↔东沿街自由前后移动（东段资料不全待后续，两端停住不越界、不循环；ADR-009）
 * - 争议条目采用证据最充分的主流说法，详情底注保留灰色小字免责声明
 * - 当前无随包录音文件，所有条目 hasAudio = false，界面不展示音频按钮
 */
export const DISPLAY_SPOT_IDS = [
  'H01-P001',
  'H01-P002',
  'H01-P003',
  'H01-P004',
  'H01-P006',
  'H01-P007',
  'H01-P011',
  'H01-P016',
  'H01-P012',
  'H01-P013',
  'H01-P017',
  'H01-P014',
  'H01-P018',
] as const;

const DISPLAY_SPOT_ID_SET = new Set<string>(DISPLAY_SPOT_IDS);

export function isDisplaySpot(id: string): boolean {
  return DISPLAY_SPOT_ID_SET.has(id);
}

export const MAP_WORLD = {
  width: 540,
  height: 1960,
  /** 主巷中心 X 坐标 */
  laneX: 270,
  /** 主巷宽度 */
  laneWidth: 56,
  /** 西口（底部）与东口（顶部）Y 坐标 */
  westY: 1860,
  eastY: 100,
  /** 对应的胡同长度（米，OSM 参考线约 746m） */
  lengthMeters: 746,
} as const;

export const DISCLAIMER_TEXT = '历史资料整理自公开档案，仅供参考';
export const STAMP_DISCLAIMER_TEXT = 'App 原创电子纪念章 · 非馆方官方实体印章';
export const VOXEL_DISCLAIMER_TEXT = '示意沙盘 · 非测绘复原';
export const EXPORT_FOOTER_TEXT = '史家胡同漫游志 · 电子纪念卡';
export const PHOTO_PRIVACY_TIP =
  '拍照礼仪：请勿对准住户正门私密空间、院内生活区或小学生拍摄；课程版仅作本地预览与记录。';
export const EAST_PENDING_NOTE =
  '可沿街前后自由漫游 · 东段资料不全，待后续补充';
export const PHOTO_PLACEHOLDER_HINT = '实拍图待补 · 轻触纯色块可放大查看';

/** 按西→东距离（m）映射至细长纵轴世界坐标（下西→上东） */
export function metersToWorldY(distFromWestM: number): number {
  const ratio = Math.max(0, Math.min(1, distFromWestM / MAP_WORLD.lengthMeters));
  return Math.round(MAP_WORLD.westY - ratio * (MAP_WORLD.westY - MAP_WORLD.eastY));
}

// OSM 2026-12-22: selected south-side junctions, easting from the west end.
// Position is schematic. Width represents road class, not measured clearance.
export const SOUTH_JUNCTIONS = [
  { way: 59174597, east: 185.87, width: 22, label: '' },
  { way: 1068735553, east: 317.76, width: 9, label: '' },
  { way: 59174452, east: 561.03, width: 22, label: '西罗圈胡同' },
  { way: 59174438, east: 662.23, width: 22, label: '东罗圈胡同' },
].map(j => ({ ...j, y: metersToWorldY(j.east) }));

// Schematic frontage layout, west to east. See shijia-hutong.json#frontages.
// Keep the curb fixed across different plot widths. Stretch crowded sections
// along the street only; neither the OSM source nor voxel positions change.
function frontage(side: 'north' | 'south', y: number, width: number, height: number) {
  const offset = MAP_WORLD.laneWidth / 2 + 9 + width / 2;
  const x = MAP_WORLD.laneX + (side === 'north' ? -offset : offset);
  return { side, x, y, width, height };
}

const westJunction = SOUTH_JUNCTIONS.find(j => j.way === 59174597)!.y;

// Schematic frontage only. Never write these display positions to the POI source.
export const FRONTAGE_RANGES = [
  { id: 'H01-P005', ...frontage('south', 1501, 122, 56) },
  { id: 'H01-P006', ...frontage('north', 1335, 122, 56) },
  { id: 'H01-P007', ...frontage('north', 1253, 122, 56) },
  { id: 'H01-P008', ...frontage('north', 1171, 122, 56) },
  { id: 'H01-P010', ...frontage('south', 1039, 122, 56) },
];

export const HUTONG_OVERVIEW = {
  name: '史家胡同',
  district: '北京市东城区 · 朝阳门街道',
  span: '西起东四南大街，东至朝阳门南小街，全长约 726 米',
  origin: '传统地名保护名录将史家胡同列为元代地名。到了明代，1560 年的《京师五城坊巷胡同集》里已经能读到这个名字。',
  transit: [
    '地铁 5 号线灯市口站 A 口（直线约 93 米）',
    '地铁 5 / 6 号线东四站 C 口（直线约 662 米）',
  ],
  museumRule:
    '行前请查馆方最新公告，确认开放时间、午间能否入馆及预约要求。拍摄前请留意展厅标识。',
  etiquette: [
    '多数院落为现役民居、单位或学校，请于公共道路安静参观、勿擅入。',
    '拍照打卡请勿对准住户正门私密空间、院内生活区或小学生拍摄。',
    '建议避开工作日 59 号小学与沿街幼儿园上下学高峰。',
  ],
} as const;

export const HUTONG_SPOTS: HutongSpot[] = [
  {
    id: 'H01-P001',
    houseNumber: '59号',
    shortLabel: '小学',
    name: '史家胡同小学二年级部',
    tagline: '从 1939 年走来的胡同校址',
    visitTip: '避开上下学高峰，在街边轻声经过。请勿在校门口停留、进入校园或拍摄师生。',
    storyPages: [
      '从西口的东四南大街走进史家胡同，路北的 59 号是如今的史家胡同小学二年级部。按“东起西止、路北单号”的门牌顺序，这里是西段北侧最先遇见的门牌之一。2025 年北京市教委公开的服务导图确认了这处校址的归属，并将其创办历史追溯到 1939 年 9 月。八十余年来，读书声一直留在胡同西口。',
      '除了近现代教育记忆，多源地方报道还提到这里一带与史可法祠堂旧址的渊源，不过早期沿革仍有待更多档案印证。对每天来往的孩子来说，青灰街墙、巷口转角与院外树影，也许就是最熟悉的上学路标。由于校园仍在使用，漫步时请避开早晚接送高峰，在街边轻声经过，不要在门口久留或拍摄师生。',
    ],
    audioScript:
      '从西口的东四南大街走进史家胡同，路北 59 号是史家胡同小学二年级部。北京市教委公开资料将这处校址的创办追溯到 1939 年 9 月，八十余年来书声一直伴着胡同西口。这里仍在正常教学，请避开上下学高峰，在街边轻声经过，不要拍摄师生。',
    hasAudio: false,
    stampColor: 'indigo',
    stampWord: '学堂',
    motif: 'school',
    mapNode: frontage('north', 1712, 161, 127),
  },
  {
    id: 'H01-P002',
    houseNumber: '55号',
    shortLabel: '55号院',
    name: '史家胡同 55 号院',
    tagline: '广亮大门后纵深三进的市保宅院',
    visitTip: '住宅不开放。请在街边轻声看门楼，避让进出的人，勿探看或拍摄院内。',
    storyPages: [
      '继续向东，路北 55 号是北京市第八批文物保护单位中的一座宅院，与东侧的 53 号、51 号共同列在同一保护条目下。从街边望去，最醒目的是高敞规整的广亮大门，这是传统等级较高宅院的常见门形。如今院落作为外交部宿舍使用，不对外开放，漫步者仅可在公共道路上静览临街门楼。',
      '这座老宅的纵深比街面看起来更深。东城区图书馆的资料记载，它是一座前后三进的四合院，南半部对应史家胡同 55 号，北半部则连通至北侧另一条街上的内务部街 44 号。此外，地方文史与报道常将老门牌 26 号称作“焦家大院”，提及咸丰年间顾命八大臣之一的焦祐瀛曾居于此，但文物保护名录未载旧住户，尚待档案佐证。',
    ],
    audioScript:
      '路北 55 号院是北京市第八批文物保护单位之一，现为外交部宿舍。站在街边，可以先留意它规整的广亮大门。根据东城区图书馆资料，院内共有三进，南半部在史家胡同 55 号，北半部一直延伸到内务部街 44 号。院落不对外开放，请在门外安静观看门楼。',
    hasAudio: false,
    stampColor: 'vermilion',
    stampWord: '广亮',
    motif: 'mansion',
    mapNode: frontage('north', 1604, 126, 56),
  },
  {
    id: 'H01-P003',
    houseNumber: '53号',
    shortLabel: '好园',
    name: '好园宾馆 · 53 号宅院',
    tagline: '“好园”题匾里的妇联与大院往事',
    visitTip: '非住客能否入内尚未确认。请在街边看门匾，勿堵入口或拍摄住客。',
    storyPages: [
      '紧邻 55 号院东侧的 53 号，旧门牌为 25 号，同样位列北京市第八批文物保护单位。新中国成立后，这里曾是全国妇联的早期办公地，帅孟奇、邓颖超、康克清都曾在这里工作过。1984 年，这座深宅院落改建为好园宾馆，门楼上方“好园”二字，便是由邓颖超亲笔题写。',
      '“好园”这个名字还藏着一个小巧思：把“好”字左右拆开，恰是“女”与“子”两字，连起来读成“女子园”，正呼应了全国妇联曾在此办公的这段往事。由于民间对老宅旧主流传过不少未获证实的传闻，游览时不妨只看有据可查的门楼、文保石碑与题匾；非住客能否入内暂未确认，请勿堵住入口或拍摄住客。',
    ],
    audioScript:
      '53 号院旧门牌为 25 号，曾是全国妇联的早期办公地，邓颖超、帅孟奇、康克清都曾在这里工作。1984 年这里改建为好园宾馆，门匾上的“好园”二字由邓颖超题写。把“好”字拆开是“女”和“子”，恰好呼应了这段女性工作者的记忆。',
    hasAudio: false,
    stampColor: 'pine',
    stampWord: '好园',
    motif: 'garden',
    mapNode: frontage('north', 1518, 133, 88),
  },
  {
    id: 'H01-P004',
    houseNumber: '51号',
    shortLabel: '51号院',
    name: '史家胡同 51 号院',
    tagline: '从报社办事处到大红门里的回忆',
    visitTip: '院落不开放。请在街边轻声经过，勿叩门、探看院内或拍摄住户。',
    storyPages: [
      '沿着路北继续向东，51 号院的旧门牌是 24 号，它与 55 号、53 号共同构成北京市第八批文物保护单位条目。这座宅院原为李树春私邸；据当事人回忆与报史资料互证，1953 年至 1956 年间，沪津合并后的《大公报》曾在此购院设立北京办事处及职工宿舍，拥有房屋约七八十间，直至 1956 年报社迁往永安路 173 号。',
      '1960 年，章士钊一家迁入这座宅院，女儿章含之及乔冠华、洪晃都曾在此生活。章含之将院里的家事与变迁写进《跨过厚厚的大红门》，让“大红门”成为许多人认识史家胡同 51 号的起点。院落至今仍不对外开放，站在街外抬头看看门墙，正可以感受半个多世纪以来从报人宿舍到学者家宅的层叠记忆。',
    ],
    audioScript:
      '51 号院旧门牌为 24 号，与 55 号、53 号合列北京市第八批文物保护单位。1953 至 1956 年，这里曾是《大公报》北京办事处和职工宿舍。1960 年章士钊一家迁入，章含之后来把这里的岁月写进了《跨过厚厚的大红门》。院落不开放，请在街边轻声经过。',
    hasAudio: false,
    stampColor: 'vermilion',
    stampWord: '红门',
    motif: 'redgate',
    mapNode: frontage('north', westJunction, 117, 82),
  },
  {
    id: 'H01-P005',
    houseNumber: '50号',
    shortLabel: '50号院',
    name: '史家胡同 50 号',
    tagline: '西段南侧历史旧居',
    storyPages: [
      '史家胡同 50 号位于胡同西段路南，公开资料记载曾为晚清外务部大臣梁敦彦后人房产，后转予徐向前夫妇居住。',
      '目前为居民管理院落，不对外开放，漫步时可留意西段街墙与秋日树影。',
    ],
    audioScript:
      '史家胡同 50 号位于西段路南，安静伫立在青砖街墙之间，是一处承载近代记忆的院落。',
    hasAudio: false,
    stampColor: 'ochre',
    stampWord: '五十',
    motif: 'residence',
  },
  {
    id: 'H01-P006',
    houseNumber: '47号',
    shortLabel: '47号院',
    name: '史家胡同 47 号',
    tagline: '荣毅仁故居与“戒欺室”家训匾额',
    visitTip: '故居不开放。请在街边轻声经过，勿敲门寻访或将镜头伸进院内。',
    storyPages: [
      '走过 51 号再向东，路北的 47 号（旧门牌 23 号）是荣毅仁故居。据中央统战部 2026 年公开资料确认，荣毅仁自 1978 年由北太平庄迁入史家胡同 47 号，在此一住就是二十多年。据报道，平日里小院中种着他喜爱的各色月季，在喧闹的京城里，这座安静的小院陪伴他度过了二十余年的居家岁月。',
      '这座院落最广为人知的文化印记，是客厅里曾悬挂的“戒欺室”匾额，由邓小平在 1988 年亲笔题写。“戒欺”是荣毅仁的父亲荣德生长期奉行的做人做事信条，他在无锡的书房里也挂过一块同名匾额。从无锡到北京，两代人一脉相承的家训留在了史家胡同里。如今故居不对外开放，请在街边静览外观，勿叩门寻匾。',
    ],
    audioScript:
      '路北 47 号是荣毅仁故居。据中央统战部资料确认，1978 年他从北太平庄搬到这里，一住就是二十多年。院内曾种着他喜爱的月季，客厅里挂着邓小平 1988 年题写的“戒欺室”匾额，“戒欺”二字正是父亲荣德生传下的信条。故居不开放，请在街边安静经过。',
    hasAudio: false,
    stampColor: 'indigo',
    stampWord: '戒欺',
    motif: 'residence',
  },
  {
    id: 'H01-P007',
    houseNumber: '45号',
    shortLabel: '45号院',
    name: '史家胡同 45 号',
    tagline: '从三维扫描到漆片配色的垂花门修复',
    visitTip: '这里是居民院落。垂花门在院内，请在街边轻声经过，勿入院寻找或拍摄。',
    storyPages: [
      '45 号院位于路北中段，是史家胡同居民自治与微更新改造的代表性试点院落。2014 年 9 月，史家胡同风貌保护协会挂牌，街坊与专业团队开始更细致地守护老院风貌；次年，45 号院改造启动。它所在的东四南历史街区保护更新公众参与项目，后来获得了 2017 年度住建部中国人居环境范例奖。',
      '这场改造里最动人的一段，是修复院内破损严重的垂花门。此前木构件不时掉落，居民只能先用油毡布遮挡。2015 年启动修缮时，修复团队没有凭空涂刷，而是先用三维扫描仔细记录残存构件、推想原本形制，再从保留下来的旧漆片里寻找原始配色线索。由于垂花门位于居民院内，街上并不一定可见，请在门外安静体会这份修旧如旧的巧思。',
    ],
    audioScript:
      '路北 45 号是居民自治的微更新试点院落。2015 年启动改造时，团队为院内破损严重的垂花门做了三维扫描，并从残存旧漆片里找回原始配色线索，留住了老门楼的本来模样。它所在的东四南街区公众参与项目还获得过 2017 年中国人居环境范例奖。垂花门在院内，请在街边安静经过。',
    hasAudio: false,
    stampColor: 'pine',
    stampWord: '垂花',
    motif: 'arch',
  },
  {
    id: 'H01-P008',
    houseNumber: '41号',
    shortLabel: '41号',
    name: '北京红墙花园酒店',
    tagline: '青砖红墙庭院空间',
    storyPages: [
      '41 号北京红墙花园酒店位于 1912 年丹麦公使馆旧址大致片区，青砖灰瓦与红墙庭院营造出宁静的胡同尺度。',
    ],
    audioScript:
      '沿街往东便是 41 号北京红墙花园酒店，红墙与青砖灰瓦在胡同中形成鲜明的建筑节奏。',
    hasAudio: false,
    stampColor: 'vermilion',
    stampWord: '红墙',
    motif: 'wall',
  },
  {
    id: 'H01-P009',
    houseNumber: '42号',
    shortLabel: '42号',
    name: '基督徒会堂旧址',
    tagline: '1937 年献堂 · 今为幼儿园',
    storyPages: [
      '史家胡同 42 号一带曾为 1937 年献堂的基督徒会堂旧址，现为精诚实验幼儿园，通行时请安静并尊重儿童隐私。',
    ],
    audioScript:
      '路南 42 号一带曾为 1937 年献堂的基督徒会堂旧址，如今是幼儿园，请不要向园内拍照。',
    hasAudio: false,
    stampColor: 'ochre',
    stampWord: '会堂',
    motif: 'church',
    mapNode: frontage('south', 1166, 122, 82),
  },
  {
    id: 'H01-P010',
    houseNumber: '32号',
    shortLabel: '32号院',
    name: '史家胡同 32 号',
    tagline: '胡同南侧中段历史门牌院落',
    storyPages: [
      '史家胡同 32 号位于胡同南侧中段，现为居民院落，请在公共道路安静参观，不打扰住户日常起居。',
    ],
    audioScript:
      '史家胡同 32 号位于南侧中段，请沿着公共街巷缓步经过，留心老城院墙与秋日树色。',
    hasAudio: false,
    stampColor: 'ochre',
    stampWord: '卅二',
    motif: 'wall',
  },
  {
    id: 'H01-P011',
    houseNumber: '24号',
    shortLabel: '博物馆',
    name: '史家胡同博物馆',
    tagline: '在凌叔华故居里听见七十多种老北京声音',
    visitTip: '行前请查馆方最新公告，确认开放时间、午间能否入馆及预约要求。拍摄前请留意展厅标识。',
    storyPages: [
      '来到路南 24 号（旧门牌甲 54 号），这里是作家凌叔华故居，2013 年 10 月 18 日改建为史家胡同博物馆并正式开馆。两进四合院里种着柿子树，馆内共设 8 个展厅，核心展陈包括依据 1957 年测绘与 1959 年航拍制作的 130 个院落微缩沙盘。2023 年底起，这里由朝阳门街道与北京住总集团共同运营。',
      '除了静物陈列，这座馆最特别的是把“日常”和“声音”请进了展厅。200 余位居民与合作方捐出的收音机、黑白电视机和公交月票，让老物件自己讲述街坊往事；声音展厅则收录了七十多种老北京声景，从胡同里的警哨到清脆的脚铃都能听到。行前请查看馆方最新公告确认开放与预约要求，入馆时轻声细语，留意展厅拍摄标识。',
    ],
    audioScript:
      '路南 24 号曾是作家凌叔华故居，2013 年开馆为史家胡同博物馆。两进院落里设有 8 个展厅，能看到根据上世纪五十年代测绘与航拍还原的 130 个院落微缩沙盘，以及居民捐赠的老物件。声音展厅收录了七十多种胡同声音，不妨细听警哨与脚铃。行前请查馆方最新公告确认开放安排。',
    hasAudio: false,
    stampColor: 'vermilion',
    stampWord: '京声',
    motif: 'museum',
    mapNode: frontage('south', 938, 139, 83),
  },
  {
    id: 'H01-P012',
    houseNumber: '22号',
    shortLabel: '文创',
    name: '史家胡同文创社',
    tagline: '四十多平方米闲置小屋里的社区文创',
    visitTip: '营业时间尚未确认，请看现场公示。若遇社区活动，拍摄前先征得参与者同意。',
    storyPages: [
      '紧挨着 24 号博物馆东侧的 22 号，原本只是街边一间不起眼的闲置小屋。2016 年，史家胡同文创社在这里落地起步，把这处四十多平方米的小空间改造成连接居民与访客的公共文化角。据 2025 年底《北京日报》报道，这间社区文创空间至今仍在持续运营，为老胡同保留着一处讲述日常故事的窗口。',
      '虽然面积不大，文创社却很擅长用轻巧的视觉作品整理街坊记忆。它曾推出一幅近三米长的研学画卷，把沿街二十六个院落的故事串联在一起，让人们不用敲开每扇门，也能读懂胡同的烟火与层次。目前暂未查到官方公开的固定营业时间公告，路过时不妨看一眼现场公示；若遇社区活动，拍摄前请先征得参与者同意。',
    ],
    audioScript:
      '史家胡同博物馆东侧的 22 号，是 2016 年成立的史家胡同文创社。它由四十多平方米的闲置空间改造而来，曾用一幅近三米长的画卷串起二十六个院落的故事。官方营业时间暂未确认，路过时可留意现场公示，若遇社区活动请先征得同意再拍摄。',
    hasAudio: false,
    stampColor: 'vermilion',
    stampWord: '文创',
    motif: 'craft',
    mapNode: frontage('south', 854, 132, 56),
  },
  {
    id: 'H01-P013',
    houseNumber: '20号',
    shortLabel: '人艺',
    name: '北京人艺发祥地大院',
    tagline: '旧门牌 56 号与北京人艺建院起点',
    visitTip: '这里是生活院落，不开放参观。请在街边轻声经过，勿入院寻访或拍摄居民。',
    storyPages: [
      '翻看北京人艺的早期档案，常会读到“史家胡同 56 号”这个地址，它对应的正是今天路南的 20 号院，人们也亲切地叫它“海棠院儿”。1952 年 6 月 12 日，北京人民艺术剧院在这里举行了建院大会，著名剧作家曹禺出任首任院长。对中国当代话剧来说，一段影响深远的舞台记忆，正是从这座胡同大院起笔的。',
      '在剧院成立的早年，不少剧目就在这座院子里酝酿、排练。后来剧院迁往首都剧场办公演出，20 号院便渐渐转为职工宿舍，焦菊隐、于是之、蓝天野等戏剧艺术家也曾在此生活。需要留意的是，这里并非对外开放的剧场，也不是某位个人的专属宅院，更不能与位于别处的其他作家住处混淆；请在街边轻声经过，勿打扰院内居民。',
    ],
    audioScript:
      '路南 20 号院旧门牌是史家胡同 56 号，也被称为“海棠院儿”。1952 年 6 月 12 日，北京人民艺术剧院在这里举行建院大会，曹禺出任首任院长。剧院早年曾在此排练，后来迁至首都剧场，院子转为职工宿舍，焦菊隐、于是之、蓝天野等都曾在此居住。大院现不开放，请在门外静览。',
    hasAudio: false,
    stampColor: 'pine',
    stampWord: '海棠',
    motif: 'theater',
    mapNode: frontage('south', 768, 136, 86),
  },
  {
    id: 'H01-P014',
    houseNumber: '11号',
    shortLabel: '11号',
    name: '史家胡同 11 号住宅',
    tagline: '名录里中西并置的北京市第一批历史建筑',
    visitTip: '请只在公共街巷轻声看外观。住宅内部开放情况未确认，勿入院、窥窗或拍摄住户。',
    storyPages: [
      '继续沿着路北向东行至 11 号，你会遇见史家胡同目前唯一明确列入北京市历史建筑名录的院落。2019 年 11 月 25 日，市规划和自然资源委员会公告《北京市第一批历史建筑名录》（共 429 处），“史家胡同 11 号住宅”排在第 22 处；此后公布的第二、第三批名录中，再未收录这条胡同的其他门牌。',
      '名录条目里最耐人寻味的，是括注中的两个词：“西式楼房”与“倒座房”，两种截然不同的建筑形制并列在同一处住宅名下。还记得西段 55、53、51 号院吗？那边是三个门牌合列一项文物保护单位，东段 11 号则是单个门牌同时记录两种风格。历史业主与建年目前暂未公开，仅建议在公共街巷轻声远观外观，勿窥窗打扰住户。',
    ],
    audioScript:
      '路北 11 号是 2019 年公布的北京市第一批历史建筑名录第 22 处。名录在这一门牌下同时标注了“西式楼房”与“倒座房”，显示出同一座住宅里中西建筑形制的并存。目前其历史业主与建年尚未公开，请在公共街巷轻声看外观，不要入院或窥窗拍摄。',
    hasAudio: false,
    stampColor: 'indigo',
    stampWord: '西楼',
    motif: 'villa',
  },
  {
    id: 'H01-P015',
    houseNumber: '8号',
    shortLabel: '8号',
    name: '史家胡同 8 号',
    tagline: '东段南侧历史旧居',
    storyPages: [
      '史家胡同 8 号位于东段路南，公开资料记载曾为同仁堂经理乐松生房产，于光远、黄敬曾居于此。',
    ],
    audioScript:
      '走到胡同东段路南，8 号院曾留下老城商界与学界人物的居住记忆，现请于门外安静参观。',
    hasAudio: false,
    stampColor: 'pine',
    stampWord: '东八',
    motif: 'residence',
  },
  {
    id: 'H01-P016',
    houseNumber: '33号',
    shortLabel: '33号',
    name: '史家胡同 33 号院',
    tagline: '外交官王炳南 1964 年后曾居此院',
    visitTip: '院落不开放。请在街边轻声经过，勿叩门或拍摄院内。',
    storyPages: [
      '从 24 号博物馆斜望对面路北，便是史家胡同 33 号院。多源公开资料与胡同走访记录显示，原外交部副部长王炳南（1908—1988）在 1964 年后曾居住于此。据外交部官网简历，他曾任驻波兰大使并兼任中美大使级会谈中方首席代表九年，1964 年 3 月至 1975 年 7 月任外交部副部长。',
      '1975 年 8 月，王炳南出任对外友协会长，也有公开走访文章记述他的遗孀姚淑贤老人后来仍居住在 33 号院。需要说明的是，关于这座院落住户的记载来自公开报道与走访记录，目前尚未见到房契等档案原件。临街门外保留着青灰砖墙与双灯笼门楼，东侧紧邻彩绘墙面；院落不对外开放，请在街边安静欣赏砖墙风貌。',
    ],
    audioScript:
      '路北 33 号院位于 24 号博物馆对面偏东。公开资料与胡同走访记录显示，原外交部副部长王炳南在 1964 年后曾居住于此，他曾任驻波兰大使兼中美大使级会谈中方首席代表。门外青灰砖墙配着双灯笼门楼，东侧紧邻彩绘墙。院落不开放，请在街边静览外观。',
    hasAudio: false,
    stampColor: 'indigo',
    stampWord: '外交',
    motif: 'residence',
  },
  {
    id: 'H01-P017',
    houseNumber: '27号',
    shortLabel: '27号',
    name: '史家胡同 27 号',
    tagline: '诗人艾青返京后的过渡寓所与《光的赞歌》',
    visitTip: '院落不开放。请在街边轻声经过，勿叩门或拍摄住户。',
    storyPages: [
      '路北的 27 号，是诗人艾青（1910—1996，原名蒋海澄）从新疆返京后的一处临时过渡寓所。据中国作家网转载的《传记文学》文章记载，艾青此前曾借居别处，1978 年 7 月经安排迁入史家胡同 27 号大大小小五间房，居住条件大为改善，一直住到 1979 年 12 月搬往北纬饭店，后于 1982 年秋返回丰收胡同。',
      '虽然前后只住了约一年半，这里仍宜称为艾青的寓所或曾居处，而非长期旧宅；但这短暂的停留却见证了他诗作井喷的时刻。据公开文章记载，他在这里写下了《在浪尖上》《光的赞歌》《古罗马的大斗技场》等诗篇；诗人牛汉在回忆里也曾写道，约 1978 年底接到艾青电话，赶来史家胡同听他朗诵刚写完的《光的赞歌》。如今院落不开放，仅可在街边驻足。',
    ],
    audioScript:
      '路北 27 号是诗人艾青从新疆返京后的一处临时过渡寓所。据中国作家网转载文章记载，1978 年 7 月一家人迁入这里五间房，直至 1979 年 12 月迁往北纬饭店。其间他写下《光的赞歌》等名篇，诗人牛汉也曾来此听他朗诵。院落不开放，请在街边轻声经过。',
    hasAudio: false,
    stampColor: 'ochre',
    stampWord: '诗韵',
    motif: 'redgate',
  },
  {
    id: 'H01-P018',
    houseNumber: '13号',
    shortLabel: '13号',
    name: '史家胡同 13 号',
    tagline: '绿门红墙与“细活里”慢生活角落',
    visitTip: '沿街门牌与空间开放情况以现场为准，请勿打扰相邻住户。',
    storyPages: [
      '从 11 号再向东几步，路北可见一处风格明快的沿街立面：一扇外翻绿门与相邻的红门并排而立，绿门上挂着“史家 13 號”木牌，旁侧菱格亮窗内立着“细活里”字样。再往东走便渐近史家胡同东口与朝阳门南小街，这处小巧的门面正好成为整段漫游收尾前的一处清新落点。',
      '“细活里”以手作与可持续生活小物为特色，与胡同西段厚重的门楼和名人旧居形成轻盈对照，让安静的老街多了一处贴近当下的慢节奏停留点。不过，胡同东段的历史与门牌资料目前仍相对有限，沿街小空间的开放时间也以现场公示为准。经过时不妨放慢脚步留意木牌与窗景，同时尊重相邻住户的安静起居。',
    ],
    audioScript:
      '史家胡同 13 号位于东段路北，11 号以东。外翻绿门上挂着“史家 13 號”木牌，与相邻红门形成鲜明对比，旁侧窗内是主打手作与可持续生活小物的“细活里”空间。沿街开放情况以现场为准，经过时请放慢脚步，不要打扰相邻住户。',
    hasAudio: false,
    stampColor: 'pine',
    stampWord: '细活',
    motif: 'craft',
  },
];

/** 仅包含调研表 verified 的 10 处点位（严格西→东顺序，唯一图鉴/搜索/漫游/海报集合） */
export const DISPLAY_SPOTS: HutongSpot[] = DISPLAY_SPOT_IDS.map(id =>
  HUTONG_SPOTS.find(spot => spot.id === id),
).filter((spot): spot is HutongSpot => Boolean(spot));

/** 沿街自由漫游配置（西→东基准顺序，支持前后自由移动，替代旧主题线/选线/路线章） */
export const FREE_ROAM_MODE = 'free_street' as const;
export const FREE_ROAM_SPOT_IDS = DISPLAY_SPOT_IDS;
export const FREE_ROAM_SPOTS: HutongSpot[] = DISPLAY_SPOTS;

/** 按西→东顺序返回 verified 全十点（列表排布固定，漫游期支持前后自由移动） */
export function getOrderedDisplaySpots(
  _direction: RoamDirection = 'west_to_east',
): HutongSpot[] {
  return [...DISPLAY_SPOTS];
}

/** 图鉴 13 点位实拍图纯色占位色板（无字纯色矩形，待替换为核验授权实拍图） */
export const SPOT_PLACEHOLDER_COLORS: Record<string, string> = {
  'H01-P001': '#7D95AB',
  'H01-P002': '#B67768',
  'H01-P003': '#7FA18C',
  'H01-P004': '#A85C50',
  'H01-P006': '#6D859B',
  'H01-P007': '#8EA68B',
  'H01-P011': '#C06E5B',
  'H01-P016': '#6E8294',
  'H01-P012': '#D4A564',
  'H01-P013': '#698D7B',
  'H01-P017': '#B98C5E',
  'H01-P014': '#7E8FA5',
  'H01-P018': '#5E8A7F',
};

// The five approximate frontages are street context, not interactive map pins.
export const HOME_SPOTS = HUTONG_SPOTS.map(spot => {
  const layout = FRONTAGE_RANGES.find(range => range.id === spot.id);
  return layout ? { ...spot, mapNode: layout } : spot;
});
export const MAP_SPOTS = HUTONG_SPOTS.filter(spot => spot.mapNode != null);

/**
 * 历史路线定义（仅保留给尚未改造的 UI 组件与类型做兼容，以免 RoamScreen 索引越界崩溃）
 * @deprecated 暂时取消所有推荐路线、主题线、选线与成就；App 与 integration 层不再对外注入本数组
 */
export const HUTONG_ROUTES: HutongRoute[] = [
  {
    id: 'R01',
    title: '名人宅院线',
    subtitle: '西口 → 东口 · 建筑与人文',
    badgeLabel: '宅院章',
    stopIds: [
      'H01-P001',
      'H01-P002',
      'H01-P003',
      'H01-P004',
      'H01-P006',
      'H01-P013',
    ],
  },
  {
    id: 'R02',
    title: '声音更新线',
    subtitle: '西口 → 东口 · 声景与社区',
    badgeLabel: '京声章',
    stopIds: ['H01-P003', 'H01-P007', 'H01-P011', 'H01-P012', 'H01-P013'],
    alongTip: '沿途可留意居民参与共创的胡同微花园与秋日树影。',
  },
];

/**
 * @deprecated 仅保留给既有单元测试复用，运行态已移除所有演示初值
 */
export const INITIAL_STAMPED_IDS = [
  'H01-P001',
  'H01-P003',
  'H01-P011',
  'H01-P012',
  'H01-P013',
];

export const JOURNAL_MOOD_TAGS = [
  '松弛感漫步',
  '秋日胡同',
  '老城声景',
  '砖瓦光影',
  '人文回响',
] as const;

export const STICKER_OPTIONS: { id: StickerId; label: string }[] = [
  { id: 'ginkgo', label: '银杏叶' },
  { id: 'persimmon', label: '秋柿' },
  { id: 'gate', label: '红门' },
  { id: 'cat', label: '胡同猫' },
  { id: 'seal', label: '小印' },
];

/**
 * @deprecated 仅保留类型/预览参考，运行态不注入任何示例手记
 */
export const SAMPLE_JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 'sample-1',
    title: '秋日漫游史家胡同',
    body: '从西口走进来，砖瓦和黄叶把日光切得很柔和。24 号博物馆里听见久违的鸽哨声，转角 20 号院静静立在秋风里，很适合慢慢走一遍。',
    routeId: null,
    poiIds: ['H01-P003', 'H01-P011', 'H01-P012', 'H01-P013'],
    moodTags: ['秋日胡同', '老城声景', '松弛感漫步'],
    weatherTag: '晴 · 微风',
    visitDate: '2026-12-22',
    templateId: 'editorial_paper',
    aspectRatio: '3:4',
    stickers: ['ginkgo', 'gate', 'seal'],
    isSample: true,
  },
];

export function generateShareCopy(entry: JournalEntry): string {
  const stopNames = entry.poiIds
    .map(id => DISPLAY_SPOTS.find(s => s.id === id))
    .filter((s): s is HutongSpot => Boolean(s))
    .map(s =>
      s.shortLabel.startsWith(s.houseNumber)
        ? s.shortLabel
        : `${s.houseNumber}${s.shortLabel}`,
    )
    .join(' · ');
  const tags = entry.moodTags.map(t => `#${t}`).join(' ');
  const parts = [
    `【${entry.title}】`,
    entry.body.trim(),
    stopNames ? `今日经过：${stopNames}` : '',
    `日期：${entry.visitDate}  ${entry.weatherTag}`,
    `#史家胡同 #北京Citywalk ${tags}`.trim(),
  ].filter(Boolean);
  return parts.join('\n\n');
}
