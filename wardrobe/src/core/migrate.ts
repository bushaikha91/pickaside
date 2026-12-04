import { SCHEMA_VERSION } from './constants';
import { cleanKinds, defaultKinds, guessKind } from './kinds';
import { cleanPieces, syncPieces } from './pieces';
import { cleanEvents, backfillWearEvents } from './events';
import type { AppState } from './types';
import { SKINS, HAIR_COLORS, DEFAULT_CATEGORIES } from './constants';
import type { CategoryDef, KindDef, Item, ItemImage, ItemSet } from './types';

export const emptyState = (): AppState => ({
  schemaVersion: SCHEMA_VERSION,
  avatar: { gender: '', skin: SKINS[1], hair: 'short', hairColor: HAIR_COLORS[1], build: 'regular' },
  categories: DEFAULT_CATEGORIES.map(c => ({ ...c })), kinds: defaultKinds(),
  items: [], pieces: [], events: [], sets: [], looks: [], wears: [], trips: [], packed: {}
});

/** أي بيانات قادمة من التخزين أو الاستيراد تمر من هنا. أضف خطوة لكل رفع للـ schemaVersion. */
export function migrate(raw: unknown): AppState {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<AppState>;
  // v2 → v3: Item.imageId → Item.images[]، وأُضيفت sets.
  // v1 → v2: التصنيفات صارت بيانات. بيانات v1 ما فيها categories فتُزرع الافتراضية (معرّفاتها نفس معرّفات v1).
  // v3 → v4: سجل القطع الفعلية (Piece) لكل Item بعدد qty، بمعرّفات دائمة.
  // v4 → v5: الأنواع (kinds) صارت بيانات يديرها المستخدم؛ تُزرع الافتراضية ويُخمَّن نوع القطع الموجودة من أسمائها.
  const kinds = Array.isArray(r.kinds) ? cleanKinds(r.kinds) : base.kinds;
  const out: AppState = {
    ...base, ...r,
    schemaVersion: SCHEMA_VERSION,
    avatar: { ...base.avatar, ...(r.avatar ?? {}) },
    categories: Array.isArray(r.categories) ? cleanCategories(r.categories) : base.categories,
    kinds,
    items: Array.isArray(r.items) ? r.items.map(x => normalizeItem(x, kinds)) : [],
    sets: Array.isArray(r.sets) ? cleanSets(r.sets) : [],
    looks: Array.isArray(r.looks) ? r.looks : [],
    wears: Array.isArray(r.wears) ? r.wears : [],
    trips: Array.isArray(r.trips) ? r.trips : [],
    pieces: Array.isArray(r.pieces) ? cleanPieces(r.pieces) : [],
    events: Array.isArray(r.events) ? cleanEvents(r.events) : backfillWearEvents(Array.isArray(r.wears) ? r.wears : []),
    packed: r.packed && typeof r.packed === 'object' ? r.packed : {}
  };
  return syncPieces(out);
}

function cleanCategories(list: unknown[]): CategoryDef[] {
  const seen = new Set<string>(), out: CategoryDef[] = [];
  for (const c of list as Partial<CategoryDef>[]) {
    if (!c || typeof c.id !== 'string' || !c.id || typeof c.name !== 'string' || !c.name.trim() || seen.has(c.id)) continue;
    seen.add(c.id); out.push({ id: c.id, name: c.name, ...(typeof c.nameEn === 'string' && c.nameEn ? { nameEn: c.nameEn } : {}) });
  }
  return out;
}

/** v2 كان فيه imageId واحد؛ v3 فيه images[] */
function normalizeItem(raw: Item & { imageId?: string }, kinds: KindDef[]): Item {
  const { imageId, ...rest } = raw;
  const images: ItemImage[] = Array.isArray(raw.images) ? raw.images.filter(x => x && typeof x.id === 'string') : imageId ? [{ id: imageId }] : [];
  const kind = typeof raw.kind === 'string' && kinds.some(k => k.id === raw.kind && k.type === raw.type) ? raw.kind : guessKind(kinds, raw.type, String(raw.name ?? ''));
  return { ...rest, size: typeof raw.size === 'string' ? raw.size : '', kind, images };
}
function cleanSets(list: unknown[]): ItemSet[] {
  return (list as Partial<ItemSet>[]).filter(x => x && typeof x.id === 'string' && typeof x.name === 'string' && Array.isArray(x.itemIds))
    .map(x => ({ id: x.id!, name: x.name!, itemIds: x.itemIds!.filter(i => typeof i === 'string'), cat: typeof x.cat === 'string' ? x.cat : '', notes: typeof x.notes === 'string' ? x.notes : '' }));
}
