import type { AppState, Category, Item, ItemType, Look, Selection, Trip } from './types';
import { IDLE_DAYS } from './constants';
import { daysBetween } from './dates';

export const emptySelection = (): Selection => ({ outer: null, top: null, base: null, bottom: null, shoes: null, acc: [] });
export const itemMap = (s: AppState) => new Map(s.items.map(i => [i.id, i]));

export function wearInfo(s: AppState, itemId: string): { count: number; last: string | null } {
  const dates = s.wears.filter(w => w.itemIds.includes(itemId)).map(w => w.date).sort();
  return { count: dates.length, last: dates[dates.length - 1] ?? null };
}
export function selectionFromIds(s: AppState, ids: string[]): Selection {
  const r = emptySelection(); const m = itemMap(s);
  for (const id of ids) {
    const it = m.get(id); if (!it) continue;
    if (it.type === 'acc') r.acc.push(id);
    else if (it.type !== 'under') r[it.type] = id;
  }
  return r;
}
export const selectionIds = (sel: Selection): string[] => [sel.outer, sel.top, sel.base, sel.bottom, sel.shoes, ...sel.acc].filter((x): x is string => !!x);

export interface TripSummary { counts: Record<string, number>; unique: Item[]; byType: Partial<Record<ItemType, number>>; repeats: Item[] }
export function tripSummary(s: AppState, t: Trip): TripSummary {
  const counts: Record<string, number> = {};
  for (const lid of t.lookIds) { const l = s.looks.find(x => x.id === lid); l?.itemIds.forEach(id => { counts[id] = (counts[id] ?? 0) + 1; }); }
  const m = itemMap(s);
  const unique = Object.keys(counts).map(id => m.get(id)).filter((x): x is Item => !!x);
  const byType: Partial<Record<ItemType, number>> = {};
  unique.forEach(i => { byType[i.type] = (byType[i.type] ?? 0) + 1; });
  return { counts, unique, byType, repeats: unique.filter(i => counts[i.id] > 1) };
}

export interface IdleRow { item: Item; days: number | null; count: number }
/** قطع ما لُبست من minDays يوم (أو ما لُبست أبداً)، الأقدم أولاً */
export function idleItems(s: AppState, today: string, minDays = IDLE_DAYS): IdleRow[] {
  return s.items.map(item => { const w = wearInfo(s, item.id); return { item, count: w.count, days: w.last ? daysBetween(w.last, today) : null }; })
    .filter(r => r.days === null || r.days >= minDays)
    .sort((a, b) => (b.days ?? Infinity) - (a.days ?? Infinity));
}
export const mostWorn = (s: AppState, n = 5) =>
  s.items.map(item => ({ item, ...wearInfo(s, item.id) })).filter(r => r.count > 0).sort((a, b) => b.count - a.count).slice(0, n);

export function categoryTotals(s: AppState, cat: Category) {
  const items = s.items.filter(i => i.cat === cat);
  return { kinds: items.length, pieces: items.reduce((a, i) => a + (i.qty || 1), 0), duplicated: items.filter(i => i.qty > 1).length };
}
export const totalPieces = (s: AppState, cat?: Category) => s.items.filter(i => !cat || i.cat === cat).reduce((a, i) => a + (i.qty || 1), 0);
export const wardrobeValue = (s: AppState) => s.items.reduce((a, i) => a + (i.price ?? 0) * (i.qty || 1), 0);
export const lookItems = (s: AppState, l: Look) => { const m = itemMap(s); return l.itemIds.map(id => m.get(id)).filter((x): x is Item => !!x); };
