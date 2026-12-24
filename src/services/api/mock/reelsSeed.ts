import type { VideoReelModel } from '../../../types/models';

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600000).toISOString();

/**
 * Prototype food & product video reels linked directly to SEED_STORES & SEED_ITEMS
 * so Store navigation, live GPS delivery price, Quick Cart, and Express Order work end-to-end.
 */
export const SEED_REELS: VideoReelModel[] = [
  {
    id: 'reel_1',
    videoUrl: '/videos/reel_sandwich.mp4',
    posterUrl: '/videos/reel_sandwich.jpg',
    caption: 'سكالوب رويال مقرمش بالجبن الذائب والصلصة الخاصة 🔥',
    categoryId: 'cat_restaurants',
    storeId: 'store_1',
    itemId: 'item_1_1',
    likesCount: 1240,
    sharesCount: 185,
    durationSeconds: 8,
    createdAt: hoursAgo(2),
  },
  {
    id: 'reel_2',
    videoUrl: '/videos/reel_sweets.mp4',
    posterUrl: '/videos/reel_sweets.jpg',
    caption: 'حلويات أم وليد الطازجة كل يوم بأجود المكونات 🍯',
    categoryId: 'cat_sweets',
    storeId: 'store_2',
    itemId: 'item_2_1',
    likesCount: 2480,
    sharesCount: 340,
    durationSeconds: 8,
    createdAt: hoursAgo(5),
  },
  {
    id: 'reel_3',
    videoUrl: '/videos/reel_grill.mp4',
    posterUrl: '/videos/reel_grill.jpg',
    caption: 'شواء على الفحم الساخن — وجبة مشوية مشكلة من منشاوي سطايفي 🥩',
    categoryId: 'cat_restaurants',
    storeId: 'store_1',
    itemId: 'item_1_3',
    likesCount: 960,
    sharesCount: 112,
    durationSeconds: 8,
    createdAt: hoursAgo(9),
  },
  {
    id: 'reel_4',
    videoUrl: '/videos/reel_homecook.mp4',
    posterUrl: '/videos/reel_homecook.jpg',
    caption: 'شخشوخة قايسية أصيلة مطبوخة على نار هادئة من مطبخ الدار 🍲',
    categoryId: 'cat_home',
    storeId: 'store_5',
    itemId: 'item_5_1',
    likesCount: 1620,
    sharesCount: 274,
    durationSeconds: 8,
    createdAt: hoursAgo(14),
  },
  {
    id: 'reel_5',
    videoUrl: '/videos/reel_oliveoil.mp4',
    posterUrl: '/videos/reel_oliveoil.jpg',
    caption: 'زيت زيتون بكر معصور على البارد — متوفر الآن في سوبرماركت البركة 🫒',
    categoryId: 'cat_supermarket',
    storeId: 'store_3',
    itemId: 'item_3_1',
    likesCount: 745,
    sharesCount: 96,
    durationSeconds: 8,
    createdAt: hoursAgo(20),
  },
];
