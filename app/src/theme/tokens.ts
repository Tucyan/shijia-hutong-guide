/**
 * 《史家胡同 · 漫游志》统一视觉主题变量
 * 对应正式首页高保真定稿（docs/03-design/formal-home-hifi-map.jpg）与 design-spec.md
 */
export const COLORS = {
  /** 宣纸米白（主背景） */
  paper: '#FAF7ED',
  /** 暖米白卡片底色 */
  cream: '#FFF9EE',
  /** 地图底色 */
  mapGround: '#F8F8F3',
  /** 地图道路边线（浅灰蓝青） */
  roadOutline: '#8FA5AA',
  /** 青灰砖瓦（主文字与结构线） */
  brick: '#243C3C',
  /** 瓦青（图标主色） */
  slateRoof: '#3B5B5B',
  /** 胡桃深描边 */
  walnut: '#332820',
  /** 柔和次级文字 */
  muted: '#665B50',
  /** 细分隔线 */
  line: '#DFD5BF',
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
  /** 靛青印色 */
  indigo: '#2E4E6E',
  /** 赭石印色 */
  ochre: '#9E622E',
  /** 松墨/球场柔和绿 */
  pine: '#2D5242',
  /** 球场草绿（低饱和） */
  courtGreen: '#A7BEA8',
  /** 好园暖沙高亮 */
  highlightSand: '#EFE0BE',
} as const;

export const STAMP_COLOR_MAP = {
  vermilion: COLORS.vermilion,
  indigo: COLORS.indigo,
  ochre: COLORS.ochre,
  pine: COLORS.pine,
} as const;
