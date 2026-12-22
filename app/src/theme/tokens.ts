import { Platform } from 'react-native';

/**
 * 《史家胡同 · 漫游志》统一视觉主题变量（轻治愈竖屏探索收集小游戏风）
 * 对应正式首页高保真定稿（docs/03-design/formal-home-hifi-map.jpg）与 design-spec.md
 */
export const COLORS = {
  /** 宣纸米白（主背景） */
  paper: '#FAF7ED',
  /** 宣纸暖底（面板内衬） */
  paperWarm: '#F4EDE0',
  /** 宣纸边纹色 */
  paperEdge: '#E6DAC2',
  /** 牛皮/旧手账纸底 */
  parchment: '#EFE5D1',
  /** 暖米白卡片底色 */
  cream: '#FFF9EE',
  /** 地图底色 */
  mapGround: '#F8F8F3',
  /** 地图道路边线（浅灰蓝青） */
  roadOutline: '#8FA5AA',
  /** 青灰砖瓦（主文字与结构线） */
  brick: '#243C3C',
  /** 深青灰底沿（立体按钮阴影） */
  brickDeep: '#182A2A',
  /** 瓦青（图标主色） */
  slateRoof: '#3B5B5B',
  /** 瓦青深沿 */
  slateDeep: '#263E3E',
  /** 胡桃深描边 */
  walnut: '#332820',
  /** 柔和墨色（正文） */
  inkSoft: '#4A3D32',
  /** 柔和次级文字 */
  muted: '#665B50',
  /** 细分隔线 */
  line: '#DFD5BF',
  /** 木框浅高光 */
  woodLight: '#D5BB92',
  /** 核桃木框中色 */
  wood: '#B9986E',
  /** 木框深沿阴影 */
  woodDeep: '#8E6F49',
  /** 浅木槽底 */
  woodTray: '#F0E5D1',
  /** 朱漆门红（主强调色与路线高亮） */
  vermilion: '#C74532',
  /** 朱漆深底（立体按钮下沿） */
  vermilionDeep: '#922D1E',
  /** 印泥正红（北京记忆方印） */
  sealRed: '#B63928',
  /** 秋日银杏金 */
  ginkgoGold: '#EBB24A',
  /** 进度条金 */
  gold: '#D99E3A',
  /** 鎏金深沿 */
  goldDeep: '#A9741D',
  /** 靛青印色 */
  indigo: '#2E4E6E',
  /** 赭石印色 */
  ochre: '#9E622E',
  /** 赭石深沿 */
  ochreDeep: '#76461E',
  /** 松墨/球场柔和绿 */
  pine: '#2D5242',
  /** 松墨深沿 */
  pineDeep: '#1D382D',
  /** 球场草绿（低饱和） */
  courtGreen: '#A7BEA8',
  /** 好园暖沙高亮 */
  highlightSand: '#EFE0BE',
  /** 淡雅胶带绿 */
  washiSage: 'rgba(143, 173, 146, 0.78)',
  /** 淡雅胶带金 */
  washiGold: 'rgba(235, 178, 74, 0.62)',
  /** 淡雅胶带朱 */
  washiRose: 'rgba(216, 126, 108, 0.56)',
} as const;

export const STAMP_COLOR_MAP = {
  vermilion: COLORS.vermilion,
  indigo: COLORS.indigo,
  ochre: COLORS.ochre,
  pine: COLORS.pine,
} as const;

export const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

export const RADII = {
  card: 18,
  slot: 14,
  panel: 20,
  button: 20,
  pill: 16,
  badge: 10,
} as const;

export const SHADOWS = {
  plaque: {
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 4,
  },
  card: {
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  floating: {
    shadowColor: '#173B30',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.18,
    shadowRadius: 11,
    elevation: 6,
  },
} as const;
