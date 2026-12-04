/** تحويلات نقية على الحالة: (state, ...args) => state. لا I/O ولا DOM. */
import type { AppState, Avatar, Item, Look, Trip, Wear } from './types';
import { uid } from './ids';
import { todayISO } from './dates';

const upsert = <T extends { id: string }>(list: T[], x: T) => list.some(i => i.id === x.id) ? list.map(i => i.id === x.id ? x : i) : [...list, x];

export const upsertItem = (s: AppState, it: Item): AppState => ({ ...s, items: upsert(s.items, it) });
export const deleteItem = (s: AppState, id: string): AppState => ({
  ...s,
  items: s.items.filter(i => i.id !== id),
  looks: s.looks.map(l => ({ ...l, itemIds: l.itemIds.filter(x => x !== id) })),
  wears: s.wears.map(w => ({ ...w, itemIds: w.itemIds.filter(x => x !== id) }))
});
export const addLook = (s: AppState, name: string, itemIds: string[]): AppState => ({ ...s, looks: [...s.looks, { id: uid(), name, itemIds }] });
export const addWear = (s: AppState, w: Wear): AppState => ({ ...s, wears: [...s.wears, w] });
export const deleteWear = (s: AppState, id: string): AppState => ({ ...s, wears: s.wears.filter(w => w.id !== id) });
export const setAvatar = (s: AppState, a: Partial<Avatar>): AppState => ({ ...s, avatar: { ...s.avatar, ...a } });
export const upsertTrip = (s: AppState, t: Trip): AppState => ({ ...s, trips: upsert(s.trips, t) });
export const deleteTrip = (s: AppState, id: string): AppState => ({ ...s, trips: s.trips.filter(t => t.id !== id) });
export const tripAddLook = (s: AppState, tripId: string, lookId: string): AppState => ({ ...s, trips: s.trips.map(t => t.id === tripId ? { ...t, lookIds: [...t.lookIds, lookId] } : t) });
export const tripRemoveLookAt = (s: AppState, tripId: string, ix: number): AppState => ({ ...s, trips: s.trips.map(t => t.id === tripId ? { ...t, lookIds: t.lookIds.filter((_, i) => i !== ix) } : t) });
export const setPacked = (s: AppState, key: string, v: boolean): AppState => ({ ...s, packed: { ...s.packed, [key]: v } });
export const newTrip = (): Trip => ({ id: uid(), name: '', start: todayISO(), end: todayISO(), lookIds: [] });
export const lookById = (s: AppState, id: string): Look | undefined => s.looks.find(l => l.id === id);

export function demoItems(): Item[] {
  const mk = (name: string, type: Item['type'], cat: Item['cat'], color: string, x: Partial<Item> = {}): Item =>
    ({ id: uid(), name, type, cat, color, brand: '', price: null, link: '', notes: '', qty: 1, added: todayISO(), ...x });
  return [
    mk('جاكيت جلد بني', 'outer', 'winter', '#5b4636', { brand: 'Zara', price: 450 }), mk('معطف كاميل', 'outer', 'winter', '#b89f7d'),
    mk('قميص أبيض', 'top', 'formal', '#ffffff'), mk('قميص كتان بيج', 'top', 'summer', '#d8c8ad'), mk('تيشيرت أسود', 'top', 'casual', '#2f2a26', { qty: 3 }),
    mk('فانيلة بيضاء', 'base', 'underwear', '#f4efe6', { qty: 5 }), mk('فانيلة رمادية', 'base', 'casual', '#9aa6b2'),
    mk('جينز كحلي', 'bottom', 'casual', '#1f2f4a'), mk('تشينو بيج', 'bottom', 'casual', '#d8c8ad'), mk('شورت رياضي', 'bottom', 'sport', '#2f2a26'),
    mk('جزمة رياضية', 'shoes', 'sport', '#ffffff'), mk('حذاء جلد', 'shoes', 'formal', '#5b4636'),
    mk('قميص المنتخب', 'top', 'football', '#a85d4f'), mk('سروال داخلي', 'under', 'underwear', '#2f2a26', { qty: 8 })
  ];
}
