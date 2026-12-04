import { describe, it, expect } from 'vitest';
import { emptyState, migrate } from './migrate';
import { idleItems, tripSummary, selectionFromIds, wearInfo, categoryTotals } from './selectors';
import { demoItems, addLook, addWear, deleteItem, upsertTrip, newTrip } from './reducers';
import { avatarSvg } from './avatar';
import { emptySelection } from './selectors';

const base = () => { let s = emptyState(); s = { ...s, items: demoItems() }; return s; };
const byName = (s: ReturnType<typeof base>, n: string) => s.items.find(i => i.name === n)!;

describe('core', () => {
  it('wearInfo يحسب العدد وآخر مرة', () => {
    let s = base(); const a = byName(s, 'قميص أبيض');
    s = addWear(s, { id: '1', date: '2026-01-02', itemIds: [a.id], note: '' });
    s = addWear(s, { id: '2', date: '2026-02-10', itemIds: [a.id], note: '' });
    expect(wearInfo(s, a.id)).toEqual({ count: 2, last: '2026-02-10' });
  });
  it('idleItems: غير الملبوس أولاً ثم الأقدم', () => {
    let s = base(); const a = byName(s, 'قميص أبيض'), b = byName(s, 'جينز كحلي');
    s = addWear(s, { id: '1', date: '2026-01-01', itemIds: [a.id], note: '' });
    s = addWear(s, { id: '2', date: '2026-03-01', itemIds: [b.id], note: '' });
    const r = idleItems(s, '2026-03-10', 30);
    expect(r[0].days).toBeNull();
    const ia = r.find(x => x.item.id === a.id)!, ib = r.find(x => x.item.id === b.id);
    expect(ia.days).toBe(68); expect(ib).toBeUndefined();
  });
  it('tripSummary: القطعة المكررة تُحسب مرة وحدة وتُعلَّم مكررة', () => {
    let s = base(); const sh = byName(s, 'قميص أبيض'), j = byName(s, 'جينز كحلي'), k = byName(s, 'تشينو بيج');
    s = addLook(s, 'أ', [sh.id, j.id]); s = addLook(s, 'ب', [sh.id, k.id]);
    const t = { ...newTrip(), lookIds: s.looks.map(l => l.id) }; s = upsertTrip(s, t);
    const r = tripSummary(s, t);
    expect(r.unique).toHaveLength(3); expect(r.repeats.map(x => x.id)).toEqual([sh.id]); expect(r.byType.bottom).toBe(2);
  });
  it('selectionFromIds يوزع القطع على خانات', () => {
    const s = base(); const sel = selectionFromIds(s, [byName(s, 'جاكيت جلد بني').id, byName(s, 'سروال داخلي').id]);
    expect(sel.outer).toBeTruthy(); expect(sel.top).toBeNull(); expect(sel.acc).toEqual([]);
  });
  it('deleteItem ينظف اللوكات والسجلات', () => {
    let s = base(); const a = byName(s, 'قميص أبيض');
    s = addLook(s, 'x', [a.id]); s = addWear(s, { id: 'w', date: '2026-01-01', itemIds: [a.id], note: '' });
    s = deleteItem(s, a.id); expect(s.looks[0].itemIds).toEqual([]); expect(s.wears[0].itemIds).toEqual([]);
  });
  it('categoryTotals يحسب الأصناف والقطع والمكرر', () => {
    expect(categoryTotals(base(), 'underwear')).toEqual({ kinds: 2, pieces: 13, duplicated: 2 });
  });
  it('migrate يتحمل بيانات ناقصة/فاسدة', () => {
    expect(migrate(null).items).toEqual([]); expect(migrate({ items: 'x' }).items).toEqual([]);
  });
  it('avatarSvg يمنع حقن الألوان', () => {
    const s = base(); const bad = { ...s.items[0], color: '"/><script>alert(1)</script>' };
    const out = avatarSvg({ avatar: s.avatar, items: new Map([[bad.id, bad]]), selection: { ...emptySelection(), outer: bad.id }, imageUrl: () => undefined });
    expect(out).not.toContain('<script');
  });
});

import { addCategory, renameCategory, deleteCategory, moveCategory, checkCategoryName } from './reducers';
import { itemCat, totalPieces, hasUncategorized, categoryName } from './selectors';
describe('التصنيفات المخصصة', () => {
  it('إضافة: تُقبل، وترفض الفارغ والمكرر (بدون حساسية حروف، وتشمل الاسم الإنجليزي)', () => {
    const s = base(); const n = addCategory(s, '  سفر  ');
    expect(n.categories.at(-1)!.name).toBe('سفر'); expect(addCategory(n, 'سفر')).toBe(n);
    expect(addCategory(s, '   ')).toBe(s); expect(checkCategoryName(s, 'CASUAL')).toBe('duplicate'); expect(checkCategoryName(s, 'كاجوال')).toBe('duplicate');
  });
  it('تعديل الاسم يلغي الاسم الإنجليزي المدمج', () => {
    const s = renameCategory(base(), 'casual', 'يومي'); const c = s.categories.find(x => x.id === 'casual')!;
    expect(c.name).toBe('يومي'); expect(c.nameEn).toBeUndefined(); expect(categoryName(s.categories, 'casual', true)).toBe('يومي');
  });
  it('تعديل اسم تصنيف باسم تصنيف ثاني يُرفض، وباسمه الحالي مسموح', () => {
    const s = base(); expect(renameCategory(s, 'casual', 'رسمي')).toBe(s); expect(checkCategoryName(s, 'كاجوال', 'casual')).toBe('ok');
  });
  it('الحذف لا يحذف القطع: تصير بدون تصنيف وتبقى محسوبة', () => {
    let s = base(); const total = totalPieces(s); const before = s.items.filter(i => i.cat === 'casual').length;
    s = deleteCategory(s, 'casual');
    expect(s.items).toHaveLength(base().items.length); expect(totalPieces(s)).toBe(total);
    expect(s.items.filter(i => itemCat(s, i) === '')).toHaveLength(before); expect(hasUncategorized(s)).toBe(true);
    expect(totalPieces(s, 'casual')).toBe(0);
  });
  it('الكل قابل للحذف حتى لو صارت القائمة فاضية', () => {
    let s = base(); s.categories.map(c => c.id).forEach(id => { s = deleteCategory(s, id); });
    expect(s.categories).toEqual([]); expect(s.items.every(i => itemCat(s, i) === '')).toBe(true);
  });
  it('ترتيب التصنيفات', () => {
    const s = moveCategory(base(), 'winter', -1); expect(s.categories[0].id).toBe('winter'); expect(moveCategory(s, 'winter', -1)).toBe(s);
  });
  it('ترحيل v1: بيانات بدون categories تأخذ الافتراضية وتحافظ على قطعها', () => {
    const m = migrate({ schemaVersion: 1, items: [{ id: 'a', name: 'x', type: 'top', cat: 'winter', color: '#ffffff', brand: '', price: null, link: '', notes: '', qty: 1, added: '2026-01-01' }] });
    expect(m.schemaVersion).toBe(2); expect(m.categories.map(c => c.id)).toContain('winter'); expect(itemCat(m, m.items[0])).toBe('winter');
  });
  it('migrate ينظف تصنيفات فاسدة ولا يعيد زرع الافتراضية لو المستخدم حذفها كلها', () => {
    expect(migrate({ categories: [] }).categories).toEqual([]);
    expect(migrate({ categories: [{ id: 'a', name: 'س' }, { id: 'a', name: 'مكرر' }, { id: '', name: 'x' }, null, { id: 'b' }] }).categories).toEqual([{ id: 'a', name: 'س' }]);
  });
});
