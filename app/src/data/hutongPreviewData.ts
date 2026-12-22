/**
 * 正式首页与次级弹层展示数据（面向最终用户的干净口径）
 * - 地图锚点仅落位 8 处有 OSM 实测节点的院落（x_from_west_m 相对纵轴比例），保持数据诚实
 * - 争议条目采用证据最充分的主流说法，详情底注保留灰色小字免责声明
 * - 未收集齐的字段直接留空/不渲染，不向用户展示内部核验状态标签
 */
export const MAP_WORLD = {
  width: 540,
  height: 1960,
  /** 主巷中心 X 坐标 */
  laneX: 270,
  /** 主巷宽度 */
  laneWidth: 34,
  /** 西口（底部）与东口（顶部）Y 坐标 */
  westY: 1860,
  eastY: 100,
  /** 对应的胡同长度（米，OSM 参考线约 746m） */
  lengthMeters: 746,
} as const;

export const DISCLAIMER_TEXT = '历史资料整理自公开档案，仅供参考';

export interface HutongSpot {
  id: string;
  houseNumber: string;
  shortLabel: string;
  name: string;
  tagline: string;
  storyPages: string[];
  stampColor: 'vermilion' | 'indigo' | 'ochre' | 'pine';
  stampWord: string;
  /** 8 处有真实锚点的院落显示于细长地图上（世界坐标） */
  mapNode?: { x: number; y: number; side: 'north' | 'south' };
  /** 如有明确公开开放提示则显示，缺失则留空不渲染 */
  visitTip?: string;
}

/** 按西→东距离（m）映射至细长纵轴世界坐标（下西→上东） */
export function metersToWorldY(distFromWestM: number): number {
  const ratio = Math.max(0, Math.min(1, distFromWestM / MAP_WORLD.lengthMeters));
  return Math.round(MAP_WORLD.westY - ratio * (MAP_WORLD.westY - MAP_WORLD.eastY));
}

export const HUTONG_SPOTS: HutongSpot[] = [
  {
    id: 'H01-P001',
    houseNumber: '59号',
    shortLabel: '史家小学',
    name: '史家胡同小学二年级部',
    tagline: '1939 年创办，西段名校',
    storyPages: [
      '史家胡同小学二年级部创办于 1939 年 9 月，坐落在胡同西段路北，多处资料记载这里曾为史可法祠堂旧址。',
      '校园内留有南北两块运动场，至今仍是周边充满朝气的教学空间，经过时请于公共道路安静参观并避开上下学高峰。',
    ],
    stampColor: 'indigo',
    stampWord: '学堂',
    mapNode: { x: 146, y: metersToWorldY(76.14), side: 'north' },
  },
  {
    id: 'H01-P002',
    houseNumber: '55号',
    shortLabel: '55号院',
    name: '史家胡同 55 号院',
    tagline: '市级文保，广亮大门三进院',
    storyPages: [
      '史家胡同 55 号院与 53、51 号院合列为第八批北京市文物保护单位，保留规整的广亮大门与三进院落格局。',
      '院落南半部为今 55 号，北半部现为内务部街 44 号。主流资料记载李维汉曾居于此，目前院内不对外开放。',
    ],
    stampColor: 'vermilion',
    stampWord: '广亮',
    mapNode: { x: 184, y: metersToWorldY(121.28), side: 'north' },
  },
  {
    id: 'H01-P003',
    houseNumber: '53号',
    shortLabel: '好园',
    name: '好园宾馆 · 53 号宅院',
    tagline: '全国妇联早期办公地',
    storyPages: [
      '53 号宅院同属第八批市级文物保护单位，曾为全国妇联早期办公地，帅孟奇、邓颖超、康克清等曾在此工作。',
      '1984 年改建为好园宾馆，门前匾额由邓颖超题写，朱漆大门与门前石碑共同构成西段醒目的地标。',
    ],
    stampColor: 'pine',
    stampWord: '好园',
    mapNode: { x: 118, y: metersToWorldY(150.03), side: 'north' },
  },
  {
    id: 'H01-P004',
    houseNumber: '51号',
    shortLabel: '51号院',
    name: '史家胡同 51 号院',
    tagline: '《跨过厚厚的大红门》故地',
    storyPages: [
      '51 号院原为李树春私邸，1960 年章士钊迁入，章含之、乔冠华、洪晃曾在此居住。',
      '散文集《跨过厚厚的大红门》记述了这座宅院与当代外交史交织的往事，现为封闭管理院落，可在街外欣赏门楼形制。',
    ],
    stampColor: 'vermilion',
    stampWord: '红门',
    mapNode: { x: 196, y: metersToWorldY(171.49), side: 'north' },
  },
  {
    id: 'H01-P006',
    houseNumber: '47号',
    shortLabel: '47号院',
    name: '史家胡同 47 号',
    tagline: '荣毅仁故居',
    storyPages: [
      '47 号院为荣毅仁故居，1978 年迁入居住二十余年，1988 年邓小平亲题“戒欺室”匾额。',
      '此院在历史上亦常被提及为旧 23 号宅院所在片区，目前不对外开放。',
    ],
    stampColor: 'indigo',
    stampWord: '戒欺',
  },
  {
    id: 'H01-P007',
    houseNumber: '45号',
    shortLabel: '45号院',
    name: '史家胡同 45 号',
    tagline: '微更新试点 · 复建垂花门',
    storyPages: [
      '45 号院是一座三进四合院社区微更新试点院落，原址复建了素净典雅的黑红净垂花门，并配有无障碍木坡道。',
    ],
    stampColor: 'pine',
    stampWord: '垂花',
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
    stampColor: 'vermilion',
    stampWord: '红墙',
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
    stampColor: 'ochre',
    stampWord: '会堂',
    mapNode: { x: 356, y: metersToWorldY(302.03), side: 'south' },
  },
  {
    id: 'H01-P011',
    houseNumber: '24号',
    shortLabel: '博物馆',
    name: '史家胡同博物馆',
    tagline: '凌叔华故居原址，老北京声音记忆',
    visitTip: '周二至周日 09:30–16:30（16:20 止入），周一闭馆，免费免预约',
    storyPages: [
      '这里曾是凌叔华的故居，2013 年 10 月开馆。馆内设八个展厅，陈列着依照老测绘复原的一百三十座四合院微缩沙盘。',
      '最动人的声音展厅收录了七十多种老北京胡同声响，从吆喝声到鸽哨声，把旧城的一天留在了院子里。',
    ],
    stampColor: 'vermilion',
    stampWord: '京声',
    mapNode: { x: 356, y: metersToWorldY(409.43), side: 'south' },
  },
  {
    id: 'H01-P012',
    houseNumber: '22号',
    shortLabel: '文创社',
    name: '史家胡同文创社',
    tagline: '废旧储物间改造的社区文创空间',
    storyPages: [
      '紧邻 24 号博物馆的 22 号平房由废旧储物间与水站改造而成，朱红窗框与门前长椅汇聚着“史家礼物”与社区文化。',
    ],
    stampColor: 'vermilion',
    stampWord: '文创',
    mapNode: { x: 422, y: metersToWorldY(421.99), side: 'south' },
  },
  {
    id: 'H01-P013',
    houseNumber: '20号',
    shortLabel: '人艺大院',
    name: '北京人艺发祥地大院',
    tagline: '1952 年成立地 · “海棠院儿”',
    storyPages: [
      '20 号院被称为“海棠院儿”，是 1952 年北京人民艺术剧院的成立地与早期宿舍，曹禺、焦菊隐、于是之、蓝天野等曾居于此。',
    ],
    stampColor: 'pine',
    stampWord: '海棠',
    mapNode: { x: 368, y: metersToWorldY(456.76), side: 'south' },
  },
  {
    id: 'H01-P014',
    houseNumber: '11号',
    shortLabel: '11号小楼',
    name: '史家胡同 11 号住宅',
    tagline: '北京市第一批历史建筑',
    storyPages: [
      '11 号住宅入选北京市第一批历史建筑，以倒座房与二层民国西洋式小楼的组合，展现胡同东段独特的近代风貌。',
    ],
    stampColor: 'indigo',
    stampWord: '西楼',
  },
];

export const INITIAL_STAMPED_IDS = [
  'H01-P001',
  'H01-P003',
  'H01-P011',
  'H01-P012',
  'H01-P013',
];
