/** الأنواع (kinds): تصنيف المستخدم لنوع القطعة (سنيكرز، كندورة، جينز...). بيانات يضيفها ويحذفها المستخدم.
 *  كل نوع مربوط بخانة تلبيس ثابتة (type) تحدد مكانه على المودل؛ هذا الجزء التقني لا يتغير. */
import type { AppState, Gender, ItemType, KindDef } from './types';
import { uid } from './ids';

const K = (id: string, name: string, nameEn: string, type: ItemType, kw: string[], only?: Gender): KindDef & { kw: string[] } => ({ id, name, nameEn, type, ...(only ? { only } : {}), kw });
const SEEDS = [
  K('shoes-sneakers', 'سنيكرز', 'Sneakers', 'shoes', ['sneaker', 'سنيكر', 'كوتشي', 'كوتش', 'nike', 'adidas']),
  K('shoes-formal', 'رسمي', 'Formal', 'shoes', ['formal', 'oxford', 'derby', 'رسمي', 'كلاسيك', 'حذاء جلد']),
  K('shoes-loafers', 'لوفر', 'Loafers', 'shoes', ['loafer', 'moccasin', 'لوفر', 'موكاسين']),
  K('shoes-boots', 'بوت', 'Boots', 'shoes', ['boot', 'بوت', 'شيلسي', 'chelsea']),
  K('shoes-sport', 'رياضي', 'Sport', 'shoes', ['running', 'training', 'sport', 'رياضي', 'جري', 'تدريب']),
  K('shoes-football', 'كرة قدم', 'Football', 'shoes', ['football', 'cleat', 'soccer', 'كرة', 'استدز']),
  K('shoes-sandals', 'صندل', 'Sandals', 'shoes', ['sandal', 'صندل']),
  K('shoes-slippers', 'شبشب', 'Slippers', 'shoes', ['slipper', 'slide', 'flip', 'شبشب', 'نعال', 'زنوبة']),
  K('shoes-heels', 'كعب عالي', 'Heels', 'shoes', ['heel', 'pump', 'كعب'], 'female'),
  K('shoes-flats', 'فلات', 'Flats', 'shoes', ['flat', 'ballet', 'فلات', 'باليرينا'], 'female'),
  K('top-thobe', 'كندورة / ثوب', 'Thobe', 'top', ['thobe', 'kandura', 'ثوب', 'دشداشة', 'كندورة', 'كنادير'], 'male'),
  K('top-shirt', 'قميص', 'Shirt', 'top', ['shirt', 'قميص']),
  K('top-tshirt', 'تيشيرت', 'T-shirt', 'top', ['t-shirt', 'tee', 'تيشيرت', 'تي شيرت']),
  K('top-polo', 'بولو', 'Polo', 'top', ['polo', 'بولو']),
  K('top-sweater', 'سويتر', 'Sweater', 'top', ['sweater', 'knit', 'hoodie', 'سويتر', 'هودي']),
  K('top-blouse', 'بلوزة', 'Blouse', 'top', ['blouse', 'بلوزة'], 'female'),
  K('top-dress', 'فستان', 'Dress', 'top', ['dress', 'فستان'], 'female'),
  K('bottom-jeans', 'جينز', 'Jeans', 'bottom', ['jean', 'denim', 'جينز']),
  K('bottom-trousers', 'بنطلون', 'Trousers', 'bottom', ['trouser', 'pant', 'chino', 'بنطلون', 'شينو']),
  K('bottom-shorts', 'شورت', 'Shorts', 'bottom', ['short', 'شورت']),
  K('bottom-sweatpants', 'رياضي', 'Sweatpants', 'bottom', ['jogger', 'sweatpant', 'track', 'جوقر']),
  K('bottom-skirt', 'تنورة', 'Skirt', 'bottom', ['skirt', 'تنورة', 'جيبة'], 'female'),
  K('outer-jacket', 'جاكيت', 'Jacket', 'outer', ['jacket', 'جاكيت']),
  K('outer-coat', 'معطف', 'Coat', 'outer', ['coat', 'معطف', 'بالطو']),
  K('outer-bisht', 'بشت', 'Bisht', 'outer', ['bisht', 'بشت'], 'male'),
  K('outer-abaya', 'عباية', 'Abaya', 'outer', ['abaya', 'عباية'], 'female')
];
const KW = new Map(SEEDS.map(k => [k.id, k.kw]));
/** الأنواع التي تُزرع أول مرة فقط؛ بعدها كلها ملك المستخدم. */
export const defaultKinds = (): KindDef[] => SEEDS.map(({ kw: _kw, ...k }) => ({ ...k }));
export const MAX_KIND_NAME = 30;

/** الأنواع المتاحة لخانة معيّنة (ولجنس المستخدم إن حُدِّد). */
export const kindsFor = (s: AppState, type: ItemType): KindDef[] => s.kinds.filter(k => k.type === type && (!k.only || !s.avatar.gender || k.only === s.avatar.gender));
export const kindName = (s: AppState, id: string, lang: 'ar' | 'en'): string => { const k = s.kinds.find(x => x.id === id); return k ? (lang === 'en' && k.nameEn ? k.nameEn : k.name) : ''; };
/** أنواع الأحذية إلزامية طالما فيه أنواع أحذية معرّفة؛ لو حذفها المستخدم كلها ما نفرضها. */
export const kindRequired = (s: AppState, type: ItemType): boolean => type === 'shoes' && s.kinds.some(k => k.type === 'shoes');
export const kindCount = (s: AppState, id: string): number => s.items.filter(i => i.kind === id).length;

/** يخمّن النوع من اسم القطعة: كلمات النوع الجاهز، أو اسم النوع نفسه (لأنواع المستخدم). الأطول تطابقاً يفوز. */
export function guessKind(kinds: KindDef[], type: ItemType, name: string): string {
  const n = name.toLowerCase(); let best = '', len = 0;
  for (const k of kinds) { if (k.type !== type) continue;
    for (const w of [...(KW.get(k.id) ?? []), k.name, k.nameEn ?? '']) { const x = w.trim().toLowerCase(); if (x.length > 1 && n.includes(x) && x.length > len) { best = k.id; len = x.length; } } }
  return best;
}

const norm = (x: string) => x.trim().toLocaleLowerCase();
export type KindCheck = 'ok' | 'empty' | 'duplicate';
export const checkKindName = (s: AppState, name: string, type: ItemType, exceptId?: string): KindCheck =>
  !name.trim() ? 'empty' : s.kinds.some(k => k.id !== exceptId && k.type === type && (norm(k.name) === norm(name) || (!!k.nameEn && norm(k.nameEn) === norm(name)))) ? 'duplicate' : 'ok';
export const addKind = (s: AppState, name: string, type: ItemType): AppState =>
  checkKindName(s, name, type) !== 'ok' ? s : { ...s, kinds: [...s.kinds, { id: uid(), name: name.trim().slice(0, MAX_KIND_NAME), type }] };
export const renameKind = (s: AppState, id: string, name: string): AppState => {
  const k = s.kinds.find(x => x.id === id); if (!k || checkKindName(s, name, k.type, id) !== 'ok') return s;
  return { ...s, kinds: s.kinds.map(x => x.id === id ? { id, type: x.type, name: name.trim().slice(0, MAX_KIND_NAME), ...(x.only ? { only: x.only } : {}) } : x) };
};
/** الحذف لا يمس القطع: يصير نوعها فارغاً. */
export const deleteKind = (s: AppState, id: string): AppState => ({ ...s, kinds: s.kinds.filter(k => k.id !== id), items: s.items.map(i => i.kind === id ? { ...i, kind: '' } : i) });

export function cleanKinds(list: unknown[]): KindDef[] {
  const TYPES = ['outer', 'top', 'base', 'bottom', 'shoes', 'acc', 'under']; const seen = new Set<string>(), out: KindDef[] = [];
  for (const k of list as Partial<KindDef>[]) {
    if (!k || typeof k.id !== 'string' || !k.id || typeof k.name !== 'string' || !k.name.trim() || !TYPES.includes(String(k.type)) || seen.has(k.id)) continue;
    seen.add(k.id); out.push({ id: k.id, name: k.name, type: k.type as ItemType, ...(typeof k.nameEn === 'string' && k.nameEn ? { nameEn: k.nameEn } : {}), ...(k.only === 'male' || k.only === 'female' ? { only: k.only } : {}) });
  }
  return out;
}
