/** تغيير حالات القطع الفعلية + حساب التوفر. التوفر مشتق دائماً ولا يُخزَّن. */
import type { AppState, Cleanliness, FitState, Lifecycle, Location, PieceStatus, StatusSource } from './types';
import { appendEvent } from './events';

export type Blocker = 'lifecycle' | 'location' | 'cleanliness' | 'dormant';
export type Warning = 'fit' | 'needs_ironing' | 'unconfirmed_location';
export interface Availability { available: boolean; blockers: Blocker[]; warnings: Warning[] }

const AT_HOME: Location[] = ['in_closet', 'out_of_closet'];
const DIRTY: Cleanliness[] = ['needs_wash', 'washing', 'needs_drying'];

/** جاهزة للاستخدام الآن؟ نظيفة ومناسبة قد تكون غير متاحة لأنها في شنطة سفر مثلاً. */
export function availability(st: PieceStatus, dormant = false): Availability {
  const blockers: Blocker[] = [], warnings: Warning[] = [];
  if (st.lifecycle.value !== 'owned') blockers.push('lifecycle');
  if (dormant) blockers.push('dormant');
  if (!AT_HOME.includes(st.location.value) && st.location.value !== 'unknown') blockers.push('location');
  if (DIRTY.includes(st.cleanliness.value)) blockers.push('cleanliness');
  if (st.cleanliness.value === 'needs_ironing') warnings.push('needs_ironing');
  if (['too_tight', 'too_loose', 'retry', 'slightly_tight', 'slightly_loose'].includes(st.fit.value)) warnings.push('fit');
  if (st.location.value === 'unknown' || (st.location.source !== 'manual' && st.location.value !== 'in_closet')) warnings.push('unconfirmed_location');
  return { available: blockers.length === 0, blockers, warnings };
}

export const itemAvailability = (s: AppState, itemId: string) => {
  const ps = s.pieces.filter(p => p.itemId === itemId); const av = ps.map(p => availability(p.status, p.dormant));
  return { total: ps.length, ready: av.filter(a => a.available).length, pieces: av };
};

export interface StatusPatch { location?: Location; cleanliness?: Cleanliness; fit?: FitState; lifecycle?: Lifecycle }
const EVENT_KEY = (pieceId: string, kind: string, to: string, at: string) => `status:${pieceId}:${kind}:${to}:${at}`;

/** يغيّر حالات قطعة. المصدر manual يُحتسب مؤكداً، أما inferred/device فيُسجَّل غير مؤكد حتى يؤكده المستخدم. */
export function setPieceStatus(s: AppState, pieceId: string, patch: StatusPatch, source: StatusSource = 'manual', now: Date = new Date()): AppState {
  const p = s.pieces.find(x => x.id === pieceId); if (!p) return s;
  const at = now.toISOString(); let st = p.status, out = s; const prev = p.status;
  (Object.keys(patch) as (keyof StatusPatch)[]).forEach(k => {
    const v = patch[k]; if (v === undefined || prev[k].value === v) return;
    st = { ...st, [k]: { value: v, source, at } };
  });
  if (st === p.status) return s;
  out = { ...s, pieces: s.pieces.map(x => x.id === pieceId ? { ...x, status: st } : x) };
  const base = { itemId: p.itemId, pieceId, source: (source === 'default' ? 'manual' : source) as 'manual' | 'inferred' | 'device', confirmed: source === 'manual' };
  if (patch.location && patch.location !== prev.location.value)
    out = appendEvent(out, { ...base, type: patch.location === 'laundry_basket' ? 'ITEM_ADDED_TO_LAUNDRY' : prev.location.value === 'laundry_basket' ? 'ITEM_REMOVED_FROM_LAUNDRY' : patch.location === 'travel_bag' ? 'ITEM_PACKED' : prev.location.value === 'travel_bag' ? 'ITEM_UNPACKED' : 'ITEM_LOCATION_CHANGED', key: EVENT_KEY(pieceId, 'loc', patch.location, at), meta: { from: prev.location.value, to: patch.location } }, now);
  if (patch.cleanliness && patch.cleanliness !== prev.cleanliness.value) {
    const done = patch.cleanliness === 'clean' && ['washing', 'needs_drying', 'needs_ironing'].includes(prev.cleanliness.value);
    if (done) out = appendEvent(out, { ...base, type: 'WASH_COMPLETED', key: EVENT_KEY(pieceId, 'wash', 'clean', at) }, now);
    if (patch.cleanliness === 'washing') out = appendEvent(out, { ...base, type: 'WASH_STARTED', key: EVENT_KEY(pieceId, 'wash', 'start', at) }, now);
  }
  if (patch.fit && patch.fit !== prev.fit.value) out = appendEvent(out, { ...base, type: 'ITEM_FIT_UPDATED', key: EVENT_KEY(pieceId, 'fit', patch.fit, at), meta: { from: prev.fit.value, to: patch.fit } }, now);
  return out;
}

/** يؤكد المستخدم حالة مستنتجة: تصير يدوية بنفس القيمة. */
export const confirmStatus = (s: AppState, pieceId: string, now: Date = new Date()): AppState =>
  ({ ...s, pieces: s.pieces.map(p => p.id !== pieceId ? p : { ...p, status: Object.fromEntries((Object.keys(p.status) as (keyof PieceStatus)[]).map(k => [k, p.status[k].source === 'inferred' || p.status[k].source === 'device' ? { ...p.status[k], source: 'manual', at: now.toISOString() } : p.status[k]])) as unknown as PieceStatus }) });

export const setDormant = (s: AppState, pieceId: string, dormant: boolean): AppState =>
  ({ ...s, pieces: s.pieces.map(p => p.id === pieceId ? { ...p, dormant } : p) });

/** عدد اللبسات منذ آخر غسيل مكتمل لهذه القطعة (تقدير على مستوى الـ Item). */
export function wearsSinceWash(s: AppState, itemId: string): number {
  const voided = new Set(s.events.filter(e => e.type === 'WEAR_VOIDED').map(e => String(e.meta?.wearId)));
  const evs = s.events.filter(e => e.itemId === itemId).sort((a, b) => a.ts.localeCompare(b.ts));
  let lastWash = ''; for (const e of evs) if (e.type === 'WASH_COMPLETED' && e.confirmed) lastWash = e.ts;
  return evs.filter(e => e.type === 'ITEM_WORN' && !voided.has(String(e.meta?.wearId)) && e.ts > lastWash).length;
}
