export type ItemType = 'outer' | 'top' | 'base' | 'bottom' | 'shoes' | 'acc' | 'under';
/** معرّف تصنيف. التصنيفات بيانات يضيفها المستخدم ويحذفها؛ '' = بدون تصنيف. */
export type Category = string;
export interface CategoryDef { id: string; name: string; nameEn?: string }
export type Slot = 'outer' | 'top' | 'base' | 'bottom' | 'shoes' | 'acc';
export type HairStyle = 'none' | 'buzz' | 'short' | 'medium' | 'long';
export type Build = 'slim' | 'regular' | 'broad';

export interface Item {
  id: string; name: string; type: ItemType; cat: Category; color: string;
  brand: string; price: number | null; link: string; notes: string; qty: number;
  /** صور المنتج (من أكثر من زاوية/جهة). الأولى هي الغلاف. */
  images: ItemImage[]; added: string;
}
/** label: الزاوية (أمام/خلف/تفصيل...) · source: الجهة (اسم المتجر أو الموقع أو «صورتي») */
export interface ItemImage { id: string; label?: string; source?: string }
/** طقم: مجموعة قطع تنلبس مع بعض (بدلة، طقم رياضي، زي فريق...). القطع تبقى قطعاً مستقلة. */
export interface ItemSet { id: string; name: string; itemIds: string[]; cat: Category; notes: string }
export interface Look { id: string; name: string; itemIds: string[] }
export interface Wear { id: string; date: string; itemIds: string[]; photoId?: string; note: string }
export interface Trip { id: string; name: string; start: string; end: string; lookIds: string[] }
export interface Avatar { skin: string; hair: HairStyle; hairColor: string; build: Build }

/** وسم إلكتروني مربوط بقطعة فعلية. ليس معرّفاً أساسياً: قد يتلف أو يُستبدل. لا يحمل بيانات شخصية. */
export interface TagAssignment { id: string; tech: 'nfc' | 'uhf'; identifier: string; active: boolean; assignedAt: string }
/** قطعة فعلية. الـ Item هو المنتج/الموديل، وعدد القطع = Item.qty. المعرّف دائم. */
export interface Piece { id: string; itemId: string; tags: TagAssignment[] }

export interface AppState {
  schemaVersion: number;
  avatar: Avatar; categories: CategoryDef[]; items: Item[]; pieces: Piece[]; sets: ItemSet[]; looks: Look[]; wears: Wear[]; trips: Trip[];
  packed: Record<string, boolean>;
}
export interface Selection { outer: string | null; top: string | null; base: string | null; bottom: string | null; shoes: string | null; acc: string[] }
export type Overrides = Partial<Record<Slot, string>>;
