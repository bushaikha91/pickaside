import { SCHEMA_VERSION } from './constants';
import type { AppState } from './types';
import { SKINS, HAIR_COLORS, DEFAULT_CATEGORIES } from './constants';
import type { CategoryDef } from './types';

export const emptyState = (): AppState => ({
  schemaVersion: SCHEMA_VERSION,
  avatar: { skin: SKINS[1], hair: 'short', hairColor: HAIR_COLORS[1], build: 'regular' },
  categories: DEFAULT_CATEGORIES.map(c => ({ ...c })),
  items: [], looks: [], wears: [], trips: [], packed: {}
});

/** أي بيانات قادمة من التخزين أو الاستيراد تمر من هنا. أضف خطوة لكل رفع للـ schemaVersion. */
export function migrate(raw: unknown): AppState {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<AppState>;
  // v1 → v2: التصنيفات صارت بيانات. بيانات v1 ما فيها categories فتُزرع الافتراضية (معرّفاتها نفس معرّفات v1).
  return {
    ...base, ...r,
    schemaVersion: SCHEMA_VERSION,
    avatar: { ...base.avatar, ...(r.avatar ?? {}) },
    categories: Array.isArray(r.categories) ? cleanCategories(r.categories) : base.categories,
    items: Array.isArray(r.items) ? r.items : [],
    looks: Array.isArray(r.looks) ? r.looks : [],
    wears: Array.isArray(r.wears) ? r.wears : [],
    trips: Array.isArray(r.trips) ? r.trips : [],
    packed: r.packed && typeof r.packed === 'object' ? r.packed : {}
  };
}

function cleanCategories(list: unknown[]): CategoryDef[] {
  const seen = new Set<string>(), out: CategoryDef[] = [];
  for (const c of list as Partial<CategoryDef>[]) {
    if (!c || typeof c.id !== 'string' || !c.id || typeof c.name !== 'string' || !c.name.trim() || seen.has(c.id)) continue;
    seen.add(c.id); out.push({ id: c.id, name: c.name, ...(typeof c.nameEn === 'string' && c.nameEn ? { nameEn: c.nameEn } : {}) });
  }
  return out;
}
