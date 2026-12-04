import type { AppState, Item, ItemImage } from './types';
import { MAX_IMAGES_PER_ITEM } from './constants';

export const coverId = (it: Pick<Item, 'images'>): string | undefined => it.images[0]?.id;
/** كل معرّفات الصور في الحالة (أغطية + صور متعددة + صور اللبس): للنسخ الاحتياطي والتحميل */
export const allImageIds = (s: AppState): string[] =>
  [...s.items.flatMap(i => i.images.map(x => x.id)), ...s.wears.map(w => w.photoId)].filter((x): x is string => !!x);

export const addImage = (list: ItemImage[], img: ItemImage): ItemImage[] => list.length >= MAX_IMAGES_PER_ITEM ? list : [...list, img];
export const removeImage = (list: ItemImage[], id: string): ItemImage[] => list.filter(x => x.id !== id);
/** يجعل الصورة هي الغلاف (تتحرك لأول القائمة) */
export const setCover = (list: ItemImage[], id: string): ItemImage[] => { const x = list.find(i => i.id === id); return x ? [x, ...list.filter(i => i.id !== id)] : list; };
export const updateImage = (list: ItemImage[], id: string, patch: Partial<Omit<ItemImage, 'id'>>): ItemImage[] => list.map(x => x.id === id ? { ...x, ...patch } : x);
