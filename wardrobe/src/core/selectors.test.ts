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
    expect(m.schemaVersion).toBe(5); expect(m.categories.map(c => c.id)).toContain('winter'); expect(itemCat(m, m.items[0])).toBe('winter');
  });
  it('migrate ينظف تصنيفات فاسدة ولا يعيد زرع الافتراضية لو المستخدم حذفها كلها', () => {
    expect(migrate({ categories: [] }).categories).toEqual([]);
    expect(migrate({ categories: [{ id: 'a', name: 'س' }, { id: 'a', name: 'مكرر' }, { id: '', name: 'x' }, null, { id: 'b' }] }).categories).toEqual([{ id: 'a', name: 'س' }]);
  });
});

import type { ItemImage } from './types';
import { addImage, removeImage, setCover, coverId, allImageIds } from './images';
import { upsertSet, deleteSet, checkSet, withDemo, newSet } from './reducers';
import { applyIds, setPieces } from './selectors';
describe('تعدد الصور', () => {
  const imgs: ItemImage[] = [{ id: 'a' }, { id: 'b', label: 'خلف' }, { id: 'c', source: 'Zara' }];
  it('الغلاف هو الأولى، وتغييره يحرّك الصورة للأول بدون فقد شي', () => {
    expect(coverId({ images: imgs })).toBe('a'); const r = setCover(imgs, 'c');
    expect(r.map(x => x.id)).toEqual(['c', 'a', 'b']); expect(r[0].source).toBe('Zara');
  });
  it('الحد الأقصى 8 صور، والحذف يرجع الغلاف للتالية', () => {
    let l: ItemImage[] = []; for (let i = 0; i < 12; i++) l = addImage(l, { id: 'x' + i }); expect(l).toHaveLength(8);
    expect(coverId({ images: removeImage(imgs, 'a') })).toBe('b');
  });
  it('allImageIds يجمع كل صور القطع وصور اللبس', () => {
    let s = base(); s = { ...s, items: s.items.map((i, k) => k === 0 ? { ...i, images: imgs } : i) };
    s = addWear(s, { id: 'w', date: '2026-01-01', itemIds: [], photoId: 'p', note: '' });
    expect(allImageIds(s).sort()).toEqual(['a', 'b', 'c', 'p']);
  });
  it('ترحيل v2: imageId يصير images[] ويختفي الحقل القديم', () => {
    const m = migrate({ schemaVersion: 2, items: [{ id: 'a', name: 'x', type: 'top', cat: '', color: '#ffffff', brand: '', price: null, link: '', notes: '', qty: 1, added: '2026-01-01', imageId: 'img1' }] });
    expect(m.items[0].images).toEqual([{ id: 'img1' }]); expect('imageId' in m.items[0]).toBe(false); expect(m.sets).toEqual([]);
  });
});
describe('الأطقم', () => {
  it('الطقم يحتاج اسم وقطعتين على الأقل', () => {
    expect(checkSet({ name: '', itemIds: ['a', 'b'] })).toBe('noName'); expect(checkSet({ name: 'x', itemIds: ['a', 'a'] })).toBe('tooFew'); expect(checkSet({ name: 'x', itemIds: ['a', 'b'] })).toBe('ok');
    const s = base(); expect(upsertSet(s, { ...newSet(), name: 'x', itemIds: ['a'] })).toBe(s);
  });
  it('حذف الطقم يبقي القطع، وحذف قطعة يشيلها من الأطقم', () => {
    let s = withDemo(base()); const set = s.sets[0]; const piece = set.itemIds[0]; const n = s.items.length;
    s = deleteItem(s, piece); expect(s.sets[0].itemIds).not.toContain(piece);
    s = deleteSet(s, set.id); expect(s.sets.find(x => x.id === set.id)).toBeUndefined(); expect(s.items).toHaveLength(n - 1);
  });
  it('تطبيق طقم فوق تركيب: يستبدل الخانات المتأثرة فقط', () => {
    const s = withDemo(emptyState()); const set = s.sets.find(x => x.name === 'طقم الشتاء')!; const shirt = s.items.find(i => i.name === 'قميص أبيض')!;
    const cur = { ...selectionFromIds(s, [shirt.id]) }; const r = applyIds(cur, s, set.itemIds);
    expect(r.top).toBe(shirt.id); expect(r.outer).toBeTruthy(); expect(r.bottom).toBeTruthy(); expect(setPieces(s, set)).toHaveLength(3);
  });
});

import { buildItemShare, buildSetShare, buildWearShare, importShared } from './share';
describe('المشاركة', () => {
  const withImgs = () => { let s = withDemo(emptyState()); const it = s.items[0]; s = { ...s, items: s.items.map(i => i === it ? { ...i, images: [{ id: 'L1', label: 'أمام', source: 'Zara' }, { id: 'L2' }] } : i) }; return { s, it: s.items[0] }; };
  it('مشاركة قطعة: تبني حمولة بمفاتيح صور نظيفة بدون معرّفات محلية', () => {
    const { s, it } = withImgs(); const b = buildItemShare(s, it.id)!;
    expect(b.uploads).toEqual([{ key: 'i0', imageId: 'L1' }, { key: 'i1', imageId: 'L2' }]);
    expect(JSON.stringify(b.payload)).not.toContain('L1'); expect(b.payload.items[0].images[0]).toEqual({ label: 'أمام', source: 'Zara', path: 'i0' });
    expect(b.payload.items[0].category).toBe('شتوية');
  });
  it('مشاركة طقم تحمل كل قطعه، والصورة المشتركة بين قطعتين ترفع مرة وحدة', () => {
    const { s } = withImgs(); const set = s.sets[1]; const shared = { ...s, items: s.items.map(i => set.itemIds.slice(0, 2).includes(i.id) ? { ...i, images: [{ id: 'SAME' }] } : i) };
    const b = buildSetShare(shared, set.id)!; expect(b.payload.items).toHaveLength(3); expect(b.uploads.filter(u => u.imageId === 'SAME')).toHaveLength(1);
  });
  it('مشاركة لبس يوم تحمل الصورة الحقيقية وتاريخها', () => {
    const { s, it } = withImgs(); const w = { id: 'w', date: '2026-02-01', itemIds: [it.id], photoId: 'PH', note: 'عشا' };
    const b = buildWearShare(s, w)!; expect(b.payload.date).toBe('2026-02-01'); expect(b.uploads.find(u => u.imageId === 'PH')?.key).toBe(b.payload.photoPath);
  });
  it('الاستيراد: ينشئ قطعاً جديدة (معرّفات جديدة)، يطابق التصنيف بالاسم، وينشئ الطقم', () => {
    const { s, it } = withImgs(); const b = buildSetShare(s, s.sets[1].id)!;
    const mine = emptyState(); const r = importShared(mine, b.payload, p => 'NEW_' + p);
    expect(r.state.items).toHaveLength(3); expect(r.state.items.some(i => i.id === it.id)).toBe(false);
    expect(r.state.sets).toHaveLength(1); expect(r.state.sets[0].itemIds).toEqual(r.itemIds);
    expect(r.state.items.find(i => i.name === 'جاكيت جلد بني')!.cat).toBe('winter');
  });
  it('الاستيراد: تصنيف غير موجود يصير بدون تصنيف، وصورة فشل تنزيلها تُتجاهل', () => {
    const { s, it } = withImgs(); const b = buildItemShare(s, it.id)!; const mine = { ...emptyState(), categories: [] };
    const r = importShared(mine, b.payload, p => p === 'i0' ? 'OK' : undefined);
    expect(r.state.items[0].cat).toBe(''); expect(r.state.items[0].images.map(x => x.id)).toEqual(['OK']);
  });
});

import { colorFamily, dominantColor, parseHex } from './color';
describe('color classification', () => {
  it.each([['#ffffff', 'white'], ['#f4efe6', 'white'], ['#d8c8ad', 'beige'], ['#5b4636', 'brown'], ['#1f2f4a', 'navy'], ['#3c5373', 'blue'], ['#3f5a40', 'green'], ['#7a2f35', 'burgundy'], ['#c0392b', 'red'], ['#2f2a26', 'black'], ['#9aa6b2', 'gray'], ['#6b6b2a', 'olive'], ['#e89bb0', 'pink'], ['#d9a441', 'orange'], ['#8b6f4e', 'brown']] as const)('%s → %s', (hex, fam) => { expect(colorFamily(hex)).toBe(fam); });
  it('invalid hex → null', () => { expect(colorFamily('red')).toBeNull(); expect(parseHex('#12')).toBeNull(); });
  it('dominant color ignores transparent pixels and favors the center', () => {
    const w = 20, h = 20, px = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; const inside = x > 4 && x < 16 && y > 4 && y < 16; px.set(inside ? [31, 47, 74, 255] : [0, 0, 0, 0], i * 4); }
    expect(colorFamily(dominantColor(px, w, h)!)).toBe('navy');
    expect(dominantColor(new Uint8ClampedArray(w * h * 4), w, h)).toBeNull();
  });
  it('shaded single-color garment resolves to one family', () => {
    const w = 16, h = 16, px = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) { const sh = 70 + (i % 9) * 6; px.set([sh * 0.4, sh * 0.6, sh * 0.9, 255], i * 4); }
    expect(['navy', 'blue']).toContain(colorFamily(dominantColor(px, w, h)!));
  });
});
