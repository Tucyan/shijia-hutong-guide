/**
 * 正式采用的首页 SVG 资产登记（2026-12-22 确认）
 *
 * 纳入范围：
 * - 图鉴：彩绘标准版（icon-tujian.svg）
 * - 手记：彩绘标准版（icon-shouji.svg）
 * - 北京记忆：全部（朱文印 seal-beijing-jiyi-zhuwen.svg + 白文印 seal-beijing-jiyi-baiwen.svg）
 * - 进入漫游：完整立体主按钮（常态 cta-enter-roam-default.svg + 按压态 cta-enter-roam-pressed.svg）
 *
 * 未纳入项（图鉴/手记单色线稿版、史家胡同徽标版、进入漫游独立门楼图标）留在设计归档目录，不进入 App 资产层。
 * 运行时渲染请引用 `src/components/icons/FormalHomeAssets.tsx`（基于 react-native-svg，Android 与 Web 共用）。
 */
export const ADOPTED_SVG_ASSETS = {
  tujianColor: 'icon-tujian.svg',
  shoujiColor: 'icon-shouji.svg',
  beijingJiyiZhuwen: 'seal-beijing-jiyi-zhuwen.svg',
  beijingJiyiBaiwen: 'seal-beijing-jiyi-baiwen.svg',
  enterRoamDefault: 'cta-enter-roam-default.svg',
  enterRoamPressed: 'cta-enter-roam-pressed.svg',
} as const;

export type AdoptedSvgAssetKey = keyof typeof ADOPTED_SVG_ASSETS;
