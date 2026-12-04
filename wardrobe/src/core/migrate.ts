import { SCHEMA_VERSION } from './constants';
import type { AppState } from './types';
import { SKINS, HAIR_COLORS } from './constants';

export const emptyState = (): AppState => ({
  schemaVersion: SCHEMA_VERSION,
  avatar: { skin: SKINS[1], hair: 'short', hairColor: HAIR_COLORS[1], build: 'regular' },
  items: [], looks: [], wears: [], trips: [], packed: {}
});

/** أي بيانات قادمة من التخزين أو الاستيراد تمر من هنا. أضف خطوة لكل رفع للـ schemaVersion. */
export function migrate(raw: unknown): AppState {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<AppState>;
  // (مثال مستقبلي) if ((r.schemaVersion ?? 0) < 2) { ...حوّل... }
  return {
    ...base, ...r,
    schemaVersion: SCHEMA_VERSION,
    avatar: { ...base.avatar, ...(r.avatar ?? {}) },
    items: Array.isArray(r.items) ? r.items : [],
    looks: Array.isArray(r.looks) ? r.looks : [],
    wears: Array.isArray(r.wears) ? r.wears : [],
    trips: Array.isArray(r.trips) ? r.trips : [],
    packed: r.packed && typeof r.packed === 'object' ? r.packed : {}
  };
}
