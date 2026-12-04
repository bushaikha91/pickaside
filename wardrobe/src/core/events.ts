/** سجل أحداث إضافة-فقط. الحالة المشتقة (usage، غسيل، موقع) تُحسب منه ومن اللقطة، والتصحيح بحدث معوّض. */
import type { AppEvent, AppState, EventType, Wear } from './types';
import { uid } from './ids';

type Draft = Omit<AppEvent, 'id' | 'ts' | 'confirmed' | 'source'> & Partial<Pick<AppEvent, 'ts' | 'confirmed' | 'source'>>;

/** يضيف حدثاً ما لم يوجد حدث بنفس المفتاح (منع التكرار). المصدر الافتراضي: يدوي ومؤكد. */
export function appendEvent(s: AppState, d: Draft, now: Date = new Date()): AppState {
  if (s.events.some(e => e.key === d.key)) return s;
  const source = d.source ?? 'manual';
  const ev: AppEvent = { ...d, id: uid(), ts: d.ts ?? now.toISOString(), source, confirmed: d.confirmed ?? source === 'manual' };
  return { ...s, events: [...s.events, ev] };
}

export const eventsOf = (s: AppState, itemId: string, type?: EventType): AppEvent[] =>
  s.events.filter(e => e.itemId === itemId && (!type || e.type === type)).sort((a, b) => a.ts.localeCompare(b.ts));

/** ملاحظة: حدث WEAR_VOIDED يلغي أثر ITEM_WORN المرتبط به (نفس wearId) دون حذفه من السجل. */
export const activeWornEvents = (s: AppState): AppEvent[] => {
  const voided = new Set(s.events.filter(e => e.type === 'WEAR_VOIDED').map(e => String(e.meta?.wearId)));
  return s.events.filter(e => e.type === 'ITEM_WORN' && !voided.has(String(e.meta?.wearId)));
};

const wearKey = (w: Wear, itemId: string) => `wear:${w.id}:${itemId}`;
const wornDrafts = (w: Wear): Draft[] => [
  { type: 'OUTFIT_WORN', key: `wear:${w.id}`, ts: `${w.date}T12:00:00.000Z`, meta: { wearId: w.id, pieces: w.itemIds.length } },
  ...w.itemIds.map((id): Draft => ({ type: 'ITEM_WORN', itemId: id, key: wearKey(w, id), ts: `${w.date}T12:00:00.000Z`, meta: { wearId: w.id } }))
];
export const recordWear = (s: AppState, w: Wear): AppState => wornDrafts(w).reduce((a, d) => appendEvent(a, d), s);
export const voidWear = (s: AppState, w: Wear): AppState =>
  appendEvent(s, { type: 'WEAR_VOIDED', key: `void:${w.id}`, meta: { wearId: w.id } });

export const backfillWearEvents = (wears: unknown[]): AppEvent[] =>
  (wears as Wear[]).filter(w => w && typeof w.id === 'string' && Array.isArray(w.itemIds) && typeof w.date === 'string')
    .reduce((s, w) => recordWear(s, w), { events: [] } as unknown as AppState).events;

const TYPES = new Set<string>(['ITEM_CREATED', 'ITEM_WORN', 'ITEM_RETURNED', 'ITEM_LOCATION_CHANGED', 'ITEM_ADDED_TO_LAUNDRY', 'ITEM_REMOVED_FROM_LAUNDRY', 'WASH_STARTED', 'WASH_COMPLETED', 'ITEM_IRONED', 'ITEM_PACKED', 'ITEM_UNPACKED', 'TAG_LINKED', 'TAG_DETECTED', 'TAG_NOT_DETECTED', 'BODY_MEASUREMENTS_UPDATED', 'ITEM_FIT_UPDATED', 'OUTFIT_PLANNED', 'OUTFIT_WORN', 'WEAR_VOIDED', 'DEVICE_CONNECTED', 'DEVICE_DISCONNECTED']);
export function cleanEvents(list: unknown[]): AppEvent[] {
  const seen = new Set<string>(), out: AppEvent[] = [];
  for (const e of list as Partial<AppEvent>[]) {
    if (!e || typeof e.id !== 'string' || typeof e.key !== 'string' || !TYPES.has(String(e.type)) || typeof e.ts !== 'string' || seen.has(e.key)) continue;
    seen.add(e.key); out.push(e as AppEvent);
  }
  return out;
}
