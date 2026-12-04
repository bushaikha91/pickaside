import { describe, it, expect } from 'vitest';
import { emptyState, migrate } from './migrate';
import { upsertItem, deleteItem, withDemo } from './reducers';
import { syncPieces, piecesOf, linkTag, unlinkTag, replaceTag, checkTag } from './pieces';
import type { Item } from './types';

const item = (id: string, qty = 1): Item => ({ id, name: id, type: 'top', cat: '', color: '#fff', brand: '', price: null, link: '', notes: '', qty, images: [], added: '2026-01-01' });

describe('pieces', () => {
  it('migrates v3 data: one piece per qty, ids stay stable on re-migrate', () => {
    const v3 = { schemaVersion: 3, items: [item('a', 3), item('b')] };
    const m = migrate(v3); expect(m.schemaVersion).toBe(4); expect(m.pieces).toHaveLength(4); expect(piecesOf(m, 'a')).toHaveLength(3);
    const again = migrate(JSON.parse(JSON.stringify(m))); expect(again.pieces.map(p => p.id)).toEqual(m.pieces.map(p => p.id));
  });
  it('keeps all other data when migrating', () => {
    const m = migrate({ schemaVersion: 3, items: [item('a')], wears: [{ id: 'w', date: '2026-01-02', itemIds: ['a'], note: '' }], packed: { x: true } });
    expect(m.wears).toHaveLength(1); expect(m.packed).toEqual({ x: true });
  });
  it('item reducers keep pieces in sync and existing ids permanent', () => {
    let s = upsertItem(emptyState(), item('a', 2)); const ids = s.pieces.map(p => p.id);
    s = upsertItem(s, item('a', 3)); expect(s.pieces).toHaveLength(3); expect(s.pieces.slice(0, 2).map(p => p.id)).toEqual(ids);
    s = upsertItem(s, item('a', 1)); expect(s.pieces).toHaveLength(1);
    s = deleteItem(s, 'a'); expect(s.pieces).toHaveLength(0);
  });
  it('shrinking qty keeps tagged pieces', () => {
    let s = upsertItem(emptyState(), item('a', 3)); const last = s.pieces[2].id;
    s = linkTag(s, last, 'nfc', 'E1', '2026-01-01'); s = upsertItem(s, item('a', 1)); expect(s.pieces.map(p => p.id)).toEqual([last]);
  });
  it('demo data gets pieces; sync is a no-op when consistent', () => {
    const s = withDemo(emptyState()); expect(s.pieces.length).toBe(s.items.reduce((a, i) => a + i.qty, 0)); expect(syncPieces(s)).toBe(s);
  });
  it('tags: no duplicate active link, unlink keeps history, replace keeps piece id', () => {
    let s = upsertItem(emptyState(), item('a', 2)); const [p1, p2] = s.pieces;
    s = linkTag(s, p1.id, 'uhf', 'EPC1', 'd'); expect(checkTag(s, p2.id, 'EPC1')).toBe('duplicate'); expect(linkTag(s, p2.id, 'uhf', 'EPC1', 'd')).toBe(s);
    const tag = s.pieces[0].tags[0]; s = replaceTag(s, tag.id, 'uhf', 'EPC2', 'd2');
    expect(s.pieces[0].id).toBe(p1.id); expect(s.pieces[0].tags.map(t => [t.identifier, t.active])).toEqual([['EPC1', false], ['EPC2', true]]);
    expect(checkTag(s, p2.id, 'EPC1')).toBe('ok'); // الوسم المعطّل يُعاد استخدامه
    s = unlinkTag(s, s.pieces[0].tags[1].id); expect(s.pieces[0].tags.every(t => !t.active)).toBe(true);
  });
  it('drops garbage pieces on load', () => {
    const m = migrate({ items: [item('a')], pieces: [{ id: 'p', itemId: 'zzz', tags: [] }, null, { id: 'q', itemId: 'a', tags: [{ bad: 1 }] }] });
    expect(m.pieces).toHaveLength(1); expect(m.pieces[0].id).toBe('q'); expect(m.pieces[0].tags).toEqual([]);
  });
});
