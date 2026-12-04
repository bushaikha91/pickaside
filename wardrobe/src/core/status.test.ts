import { describe, it, expect } from 'vitest';
import { emptyState, migrate } from './migrate';
import { upsertItem, addWear } from './reducers';
import { availability, itemAvailability, setPieceStatus, confirmStatus, setDormant, wearsSinceWash } from './status';
import type { Item } from './types';

const item = (id: string, qty = 1): Item => ({ id, name: id, type: 'bottom', cat: '', color: '#888', brand: '', size: '', kind: '', price: null, link: '', notes: '', qty, images: [], added: '2026-01-01' });
const T = (n: number) => new Date(`2026-03-0${n}T10:00:00Z`);

describe('status & availability', () => {
  it('new pieces: closet/clean/unknown fit, source default, available', () => {
    const s = upsertItem(emptyState(), item('a')); const p = s.pieces[0];
    expect(p.status.location.value).toBe('in_closet'); expect(p.status.location.source).toBe('default'); expect(availability(p.status).available).toBe(true);
  });
  it('clean + fits but in a travel bag is not available at home', () => {
    let s = upsertItem(emptyState(), item('a')); const id = s.pieces[0].id;
    s = setPieceStatus(s, id, { location: 'travel_bag', fit: 'fits' }, 'manual', T(1));
    const a = availability(s.pieces[0].status); expect(a.available).toBe(false); expect(a.blockers).toEqual(['location']);
    expect(s.events.map(e => e.type)).toContain('ITEM_PACKED');
  });
  it('laundry cycle: events, blockers, and wear counter reset only on confirmed wash completion', () => {
    let s = upsertItem(emptyState(), item('a')); const id = s.pieces[0].id;
    s = addWear(s, { id: 'w1', date: '2026-03-01', itemIds: ['a'], note: '' }); s = addWear(s, { id: 'w2', date: '2026-03-02', itemIds: ['a'], note: '' });
    expect(wearsSinceWash(s, 'a')).toBe(2);
    s = setPieceStatus(s, id, { location: 'laundry_basket', cleanliness: 'needs_wash' }, 'manual', T(3)); expect(availability(s.pieces[0].status).blockers.sort()).toEqual(['cleanliness', 'location']);
    s = setPieceStatus(s, id, { cleanliness: 'washing', location: 'in_washer' }, 'manual', T(4));
    expect(wearsSinceWash(s, 'a')).toBe(2);
    s = setPieceStatus(s, id, { cleanliness: 'clean', location: 'in_closet' }, 'manual', new Date('2026-03-09T10:00:00Z'));
    expect(wearsSinceWash(s, 'a')).toBe(0); expect(availability(s.pieces[0].status).available).toBe(true);
  });
  it('inferred state is unconfirmed, warns, and does not reset counters until confirmed', () => {
    let s = upsertItem(emptyState(), item('a')); const id = s.pieces[0].id;
    s = addWear(s, { id: 'w1', date: '2026-03-01', itemIds: ['a'], note: '' });
    s = setPieceStatus(s, id, { cleanliness: 'washing' }, 'manual', T(2));
    s = setPieceStatus(s, id, { cleanliness: 'clean', location: 'out_of_closet' }, 'device', new Date('2026-03-09T10:00:00Z'));
    expect(s.events.filter(e => e.type === 'WASH_COMPLETED' && !e.confirmed)).toHaveLength(1); expect(wearsSinceWash(s, 'a')).toBe(1);
    expect(availability(s.pieces[0].status).warnings).toContain('unconfirmed_location');
    s = confirmStatus(s, id); expect(s.pieces[0].status.cleanliness.source).toBe('manual');
  });
  it('dormant and lifecycle block; item readiness counts pieces', () => {
    let s = upsertItem(emptyState(), item('a', 3)); s = setDormant(s, s.pieces[0].id, true); s = setPieceStatus(s, s.pieces[1].id, { lifecycle: 'sold' });
    expect(itemAvailability(s, 'a')).toMatchObject({ total: 3, ready: 1 });
  });
  it('v3 data migrates to defaults; junk statuses are repaired', () => {
    const m = migrate({ schemaVersion: 3, items: [item('a')], pieces: [{ id: 'p', itemId: 'a', tags: [], status: { location: { value: 'mars' } } }] });
    expect(m.pieces[0].status.location.value).toBe('in_closet'); expect(m.pieces[0].dormant).toBe(false);
  });
});
