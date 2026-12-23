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
    tagline: '从 1939 年走来的校址',
    visitTip: '避开上下学高峰，在街边轻声经过。请勿在校门口停留、进入校园或拍摄师生。',
    storyPages: [
      '从西口走进史家胡同，路北的 59 号是史家胡同小学二年级部。市教委的资料把这处校址的历史追溯到 1939 年 9 月。',
      '想想你上学时最熟悉的一段路。对这里的孩子来说，胡同里的一段墙、一处转角，也许就是每天快到学校时的路标。',
    ],
    audioScript:
      '从西口走进史家胡同，路北的 59 号是史家胡同小学二年级部。市教委的资料把这处校址的历史追溯到 1939 年 9 月。',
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
    tagline: '广亮大门后的三进院',
    visitTip: '住宅不开放。请在街边轻声看门楼，避让进出的人，勿探看或拍摄院内。',
    storyPages: [
      '从街上看，55 号院最值得留意的是广亮大门。顺着门往里想，院子一重接着一重，前后共有三进。',
      '这座院子有多深？东城区图书馆的资料把它的南半部记在史家胡同 55 号，北半部却要到另一条街上找，门牌是内务部街 44 号。',
    ],
    audioScript:
      '从街上看，55 号院最值得留意的是广亮大门。顺着门往里想，院子一重接着一重，前后共有三进。',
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
    tagline: '“好园”二字从何而来',
    visitTip: '非住客能否入内尚未确认。请在街边看门匾，勿堵入口或拍摄住客。',
    storyPages: [
      '53 号院曾是全国妇联的办公地点，邓颖超也曾在这里工作。后来，院子改作好园宾馆，门楼上的“好园”二字由她题写。',
      '把“好”字左右拆开，恰好是“女”和“子”。再把它们连起来读一遍，“女子园”这个有趣的读法，正好呼应了大院的往事。',
    ],
    audioScript:
      '53 号院曾是全国妇联的办公地点，邓颖超也曾在这里工作。后来，院子改作好园宾馆，门楼上的“好园”二字由她题写。',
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
    tagline: '章含之笔下的大红门',
    visitTip: '院落不开放。请在街边轻声经过，勿叩门、探看院内或拍摄住户。',
    storyPages: [
      '章士钊和女儿章含之都曾在 51 号院生活。章含之把家里的故事写进《跨过厚厚的大红门》，让读者也能从这道门走进她的回忆。',
      '从 55 号、53 号一路读到 51 号，三个门牌各有故事。在北京市第八批文物保护单位名单里，这三座宅院却合在同一条目下。',
    ],
    audioScript:
      '章士钊和女儿章含之都曾在 51 号院生活。章含之把家里的故事写进《跨过厚厚的大红门》，让读者也能从这道门走进她的回忆。',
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
    tagline: '荣毅仁故居里的“戒欺室”',
    visitTip: '故居不开放。请在街边轻声经过，勿敲门寻访或将镜头伸进院内。',
    storyPages: [
      '1978 年，荣毅仁从北太平庄搬到史家胡同 47 号，一住就是二十多年。小院里种着他喜欢的各色月季。',
      '客厅里曾挂着邓小平题写的“戒欺室”匾额。“戒欺”是荣毅仁的父亲荣德生奉行的信条，他在无锡的书房里也挂过一块写着“戒欺室”的匾。',
    ],
    audioScript:
      '1978 年，荣毅仁从北太平庄搬到史家胡同 47 号，一住就是二十多年。小院里种着他喜欢的各色月季。',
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
    tagline: '一扇垂花门的修复故事',
    visitTip: '这里是居民院落。垂花门在院内，请在街边轻声经过，勿入院寻找或拍摄。',
    storyPages: [
      '45 号院里的垂花门曾经破损得很厉害，木头不时掉落，居民只好用油毡布遮挡。2015 年，院落改造启动，修门成了一件大事。',
      '怎么找回门上原来的颜色？参与修复的团队先用三维扫描记录残存的构件，推想门的原貌，再从留下的漆片里找到了配色的线索。',
    ],
    audioScript:
      '45 号院里的垂花门曾经破损得很厉害，木头不时掉落，居民只好用油毡布遮挡。2015 年，院落改造启动，修门成了一件大事。',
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
    tagline: '在凌叔华故居听见老北京',
    visitTip: '行前请查馆方最新公告，确认开放时间、午间能否入馆及预约要求。拍摄前请留意展厅标识。',
    storyPages: [
      '路南 24 号曾是作家凌叔华的家。2013 年，这里成了史家胡同博物馆。居民们拿出家里的收音机、黑白电视机和公交月票，让日常用品也成了展品。',
      '还有些展品要用耳朵去找。馆里收集了七十多种胡同声音，其中有警哨，也有脚铃。听的时候，试试先不看名字，你能猜出几种？',
    ],
    audioScript:
      '路南 24 号曾是作家凌叔华的家。2013 年，这里成了史家胡同博物馆。居民们拿出家里的收音机、黑白电视机和公交月票，让日常用品也成了展品。',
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
    tagline: '博物馆旁的文创小屋',
    visitTip: '营业时间尚未确认，请看现场公示。若遇社区活动，拍摄前先征得参与者同意。',
    storyPages: [
      '博物馆旁的 22 号，原本有一间闲置的小屋。2016 年，史家胡同文创社在这里起步，四十多平方米的空间成了讲述街坊故事的地方。',
      '文创社曾用一幅近三米长的画卷串起二十六个院落的故事。要是请你为这条胡同画一页手记，你会挑哪一扇门？',
    ],
    audioScript:
      '博物馆旁的 22 号，原本有一间闲置的小屋。2016 年，史家胡同文创社在这里起步，四十多平方米的空间成了讲述街坊故事的地方。',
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
    tagline: '北京人艺的建院大会',
    visitTip: '这里是生活院落，不开放参观。请在街边轻声经过，勿入院寻访或拍摄居民。',
    storyPages: [
      '翻看北京人艺的往事，会读到“史家胡同 56 号”。那是今天 20 号院的旧门牌。1952 年，北京人民艺术剧院在这里举行建院大会，曹禺出任首任院长。',
      '在剧院的早年，不少戏就在院里排练。后来剧院迁往首都剧场，院子成了职工宿舍，焦菊隐、于是之等人也曾在这里生活。',
    ],
    audioScript:
      '翻看北京人艺的往事，会读到“史家胡同 56 号”。那是今天 20 号院的旧门牌。1952 年，北京人民艺术剧院在这里举行建院大会，曹禺出任首任院长。',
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
    tagline: '同一处住宅，两种建筑',
    visitTip: '请只在公共街巷轻声看外观。住宅内部开放情况未确认，勿入院、窥窗或拍摄住户。',
    storyPages: [
      '走到路北 11 号，留意名录里的两个词“西式楼房”和“倒座房”。在北京市第一批历史建筑名录里，它们写在同一处住宅的名下。',
      '还记得西段 55、53、51 号院吗？那边是三个门牌合列一项文物保护单位，这里则是一个门牌下记录了两种建筑。沿街读门牌，也能读出院落的不同组合。',
    ],
    audioScript:
      '走到路北 11 号，留意名录里的两个词“西式楼房”和“倒座房”。在北京市第一批历史建筑名录里，它们写在同一处住宅的名下。',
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
    tagline: '外交官王炳南曾居此院',
    visitTip: '院落不开放。请在街边轻声经过，勿叩门或拍摄院内。',
    storyPages: [
      '史家胡同 33 号位于胡同中段路北，24 号博物馆对面偏东。公开资料与胡同走访记录显示，原外交部副部长王炳南（1908—1988）在 1964 年后曾居住于此。',
      '院落门外保留青灰砖墙与邻墙彩绘，现仅在街外静览。',
    ],
    audioScript:
      '史家胡同 33 号位于中段路北，公开资料与胡同走访记录显示，原外交部副部长王炳南在 1964 年后曾居住于此。',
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
    tagline: '诗人艾青曾在此暂居写作',
    visitTip: '院落不开放。请在街边轻声经过，勿叩门或拍摄住户。',
    storyPages: [
      '诗人艾青（1910—1996）从新疆返京后，曾在此处过渡暂居。据中国作家网转载文章记载，1978 年 7 月一家人迁入史家胡同 27 号五间房，直至 1979 年 12 月搬往北纬饭店；',
      '其间写下《在浪尖上》《光的赞歌》《古罗马的大斗技场》等诗作。',
    ],
    audioScript:
      '诗人艾青从新疆返京后，曾在此处过渡暂居。据记载，1978 年 7 月迁入史家胡同 27 号，其间写下《光的赞歌》等诗作。',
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
    tagline: '绿门红墙间的手作生活空间',
    visitTip: '沿街门牌与空间开放情况以现场为准，请勿打扰相邻住户。',
    storyPages: [
      '沿着胡同东段路北经过 11 号再向东，可见一处外翻绿门与红门紧邻的门面，绿门上挂着“史家 13 號”木牌，旁侧窗内立着“细活里”字样。',
      '这里以手作与可持续生活小物为特色，为安静的老街增添了一处慢节奏的停留点。',
    ],
    audioScript:
      '史家胡同 13 号位于东段路北，绿门旁挂着“史家 13 號”木牌，旁侧“细活里”空间充满手作生活气息。',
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
    .map(s => `${s.houseNumber}${s.shortLabel}`)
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
