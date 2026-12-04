import type { CategoryDef, ItemType, Slot, HairStyle, Build } from './types';
export const SCHEMA_VERSION = 3;
export const MAX_IMAGES_PER_ITEM = 8;
export const MIN_SET_PIECES = 2;
export const MAX_CATEGORY_NAME = 30;
export const TYPES: Record<ItemType, string> = {
  outer: 'جاكيت / معطف', top: 'قميص / تيشيرت', base: 'فانيلة (طبقة تحتية)',
  bottom: 'بنطلون / شورت', shoes: 'حذاء', acc: 'إكسسوار', under: 'ملابس داخلية'
};
export const SLOTS: Slot[] = ['outer', 'top', 'base', 'bottom', 'shoes', 'acc'];
export const SLOT_LABEL: Record<Slot, string> = { outer: 'جاكيت', top: 'قميص', base: 'فانيلة', bottom: 'بنطلون', shoes: 'حذاء', acc: 'إكسسوار' };
/** تصنيفات تُزرع أول مرة فقط؛ بعدها كلها ملك المستخدم (تعديل/حذف/ترتيب). */
export const DEFAULT_CATEGORIES: readonly CategoryDef[] = [
  { id: 'casual', name: 'كاجوال', nameEn: 'Casual' }, { id: 'winter', name: 'شتوية', nameEn: 'Winter' }, { id: 'summer', name: 'صيفية', nameEn: 'Summer' },
  { id: 'formal', name: 'رسمي', nameEn: 'Formal' }, { id: 'sport', name: 'رياضية', nameEn: 'Sport' }, { id: 'football', name: 'كرة قدم', nameEn: 'Football' },
  { id: 'underwear', name: 'داخلية', nameEn: 'Underwear' }
];
export const PALETTE = ['#f4efe6', '#d8c8ad', '#b89f7d', '#8b6f4e', '#5b4636', '#2f2a26', '#ffffff', '#9aa6b2', '#3c5373', '#1f2f4a', '#6f8a6b', '#3f5a40', '#a85d4f', '#7a2f35', '#d9a441', '#c9b6c9'];
export const SKINS = ['#f3d9c3', '#e8c3a0', '#d3a27a', '#b57e55', '#8a5a3c', '#5e3b27'];
export const HAIR_COLORS = ['#1e1a17', '#3b2a1e', '#6b4a2f', '#a0784a', '#c9a96a', '#8a8a8a', '#7a2f2f'];
export const HAIRS: Record<HairStyle, string> = { none: 'بدون', buzz: 'حليق خفيف', short: 'قصير', medium: 'متوسط', long: 'طويل' };
export const BUILDS: Record<Build, string> = { slim: 'نحيف', regular: 'متوسط', broad: 'عريض' };
export const IDLE_DAYS = 30;
