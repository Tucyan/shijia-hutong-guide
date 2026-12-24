import type { ImageSourcePropType } from 'react-native';
import type { StickerId } from '../../types/models';

import p001School from './badges/p001_59_school.webp';
import p002Gate from './badges/p002_55_gate.webp';
import p003Haoyuan from './badges/p003_53_haoyuan.webp';
import p004Redgate from './badges/p004_51_redgate.webp';
import p006Gate from './badges/p006_47_gate.webp';
import p007Chuihuamen from './badges/p007_45_chuihuamen.webp';
import p011Museum from './badges/p011_24_museum.webp';
import p016Gate from './badges/p016_33_gate.webp';
import p012Store from './badges/p012_22_store.webp';
import p014Villa from './badges/p014_11_villa.webp';

import heroPending from './heroes/hero_pending.webp';
import heroP001 from './heroes/hero_p001_59.webp';
import heroP002 from './heroes/hero_p002_55.webp';
import heroP003 from './heroes/hero_p003_53.webp';
import heroP004 from './heroes/hero_p004_51.webp';
import heroP006 from './heroes/hero_p006_47.webp';
import heroP007 from './heroes/hero_p007_45.webp';
import heroP011 from './heroes/hero_p011_24.webp';
import heroP016 from './heroes/hero_p016_33.webp';
import heroP012 from './heroes/hero_p012_22.webp';
import heroP014 from './heroes/hero_p014_11.webp';

import stickerGinkgo from './stickers/sticker_ginkgo.webp';
import stickerPersimmon from './stickers/sticker_persimmon.webp';
import stickerGate from './stickers/sticker_gate.webp';
import stickerCat from './stickers/sticker_cat.webp';
import stickerSeal from './stickers/sticker_seal.webp';

import splashHutong from './splash_hutong.webp';
import sealBeijingJiyi from './seal_beijing_jiyi.webp';

/**
 * 10 处已收集参考图的 AI 水彩透明底建筑插画映射（离线随包 WebP）
 * - 同时驱动 SpotEmblemIcon（徽章）与 SpotPhotoPlaceholder（详情页空相册取景框）
 * - 标注口径：原创插画 · 非实拍（其中 45 号垂花门实位于私宅院内，体素临街属艺术加工示意）
 *
 * 仍待收集实拍参考图、暂留原 SVG 的点位（3 处，见 docs/01-research/poi-photos-13/README.md）：
 * - H01-P013（20 号）、H01-P017（27 号）、H01-P018（13 号）
 */
export const POI_ILLUSTRATION_MAP: Partial<Record<string, ImageSourcePropType>> = {
  'H01-P001': p001School,
  'H01-P002': p002Gate,
  'H01-P003': p003Haoyuan,
  'H01-P004': p004Redgate,
  'H01-P006': p006Gate,
  'H01-P007': p007Chuihuamen,
  'H01-P011': p011Museum,
  'H01-P016': p016Gate,
  'H01-P012': p012Store,
  'H01-P014': p014Villa,
};

/** 全部 5 款离线手账贴纸（带白边模切透明底 WebP） */
export const STICKER_ART_MAP: Record<StickerId, ImageSourcePropType> = {
  ginkgo: stickerGinkgo,
  persimmon: stickerPersimmon,
  gate: stickerGate,
  cat: stickerCat,
  seal: stickerSeal,
};

/** 启动加载页门楼与银杏水彩主视觉（边缘羽化透明底 WebP） */
export const SPLASH_HUTONG_ART: ImageSourcePropType = splashHutong;

export const HERO_PENDING_ART: ImageSourcePropType = heroPending;

export const POI_HERO_ART_MAP: Partial<Record<string, ImageSourcePropType>> = {
  'H01-P001': heroP001,
  'H01-P002': heroP002,
  'H01-P003': heroP003,
  'H01-P004': heroP004,
  'H01-P006': heroP006,
  'H01-P007': heroP007,
  'H01-P011': heroP011,
  'H01-P016': heroP016,
  'H01-P012': heroP012,
  'H01-P014': heroP014,
};

export function getHeroLabel(spotId?: string) {
  return spotId && POI_HERO_ART_MAP[spotId] ? '风格化插画 · AI生成' : '待补充';
}

/** 主页「北京记忆」朱文方印（App 原创电子纪念章 · 非官方实体章） */
export const BEIJING_JIYI_SEAL_ART: ImageSourcePropType = sealBeijingJiyi;
