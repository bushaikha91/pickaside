export type ItemType = 'outer' | 'top' | 'base' | 'bottom' | 'shoes' | 'acc' | 'under';
/** معرّف تصنيف. التصنيفات بيانات يضيفها المستخدم ويحذفها؛ '' = بدون تصنيف. */
export type Category = string;
/** نوع تعرّفه أنت. type هي خانة التلبيس على المودل (لا تتغير بعد الإنشاء). */
export interface KindDef { id: string; name: string; nameEn?: string; type: ItemType; /** يظهر لهذا الجنس فقط ('' = للجميع) */ only?: Gender }
export interface CategoryDef { id: string; name: string; nameEn?: string }
export type Slot = 'outer' | 'top' | 'base' | 'bottom' | 'shoes' | 'acc';
export type HairStyle = 'none' | 'buzz' | 'short' | 'medium' | 'long';
export type Gender = 'male' | 'female';
export type Build = 'slim' | 'regular' | 'broad';

export interface Item {
  id: string; name: string; type: ItemType; cat: Category; color: string;
  brand: string; /** المقاس كما هو مكتوب على القطعة (S، 42، 32/34...). نص حر */ size: string; /** معرّف النوع (KindDef.id): سنيكرز، كندورة... '' = بدون. إلزامي للأحذية. */ kind: string; price: number | null; link: string; notes: string; qty: number;
  /** صور المنتج (من أكثر من زاوية/جهة). الأولى هي الغلاف. */
  images: ItemImage[]; added: string;
}
/** label: الزاوية (أمام/خلف/تفصيل...) · source: الجهة (اسم المتجر أو الموقع أو «صورتي») */
export interface ItemImage { id: string; label?: string; source?: string }
/** طقم: مجموعة قطع تنلبس مع بعض (بدلة، طقم رياضي، زي فريق...). القطع تبقى قطعاً مستقلة. */
export interface ItemSet { id: string; name: string; itemIds: string[]; cat: Category; notes: string }
export interface Look { id: string; name: string; itemIds: string[] }
export interface Wear { id: string; date: string; itemIds: string[]; photoId?: string; note: string }
export interface Trip { id: string; name: string; start: string; end: string; lookIds: string[] }
export interface Avatar { /** '' = لم يُحدَّد بعد (يُسأل المستخدم في أول تشغيل) */ gender: Gender | ''; skin: string; hair: HairStyle; hairColor: string; build: Build }

/** سجل الأحداث: إضافة فقط. التصحيح يكون بحدث معوّض لا بتعديل أو حذف. */
export type EventType =
  | 'ITEM_CREATED' | 'ITEM_WORN' | 'ITEM_RETURNED' | 'ITEM_LOCATION_CHANGED' | 'ITEM_ADDED_TO_LAUNDRY' | 'ITEM_REMOVED_FROM_LAUNDRY'
  | 'WASH_STARTED' | 'WASH_COMPLETED' | 'ITEM_IRONED' | 'ITEM_PACKED' | 'ITEM_UNPACKED' | 'TAG_LINKED' | 'TAG_DETECTED' | 'TAG_NOT_DETECTED'
  | 'BODY_MEASUREMENTS_UPDATED' | 'ITEM_FIT_UPDATED' | 'OUTFIT_PLANNED' | 'OUTFIT_WORN' | 'WEAR_VOIDED' | 'DEVICE_CONNECTED' | 'DEVICE_DISCONNECTED';
export type EventSource = 'manual' | 'inferred' | 'device';
export interface AppEvent {
  id: string; type: EventType; ts: string;
  itemId?: string; pieceId?: string; deviceId?: string; zoneId?: string;
  source: EventSource; /** 0..1، للأحداث المستنتجة */ confidence?: number; confirmed: boolean;
  /** مفتاح منع التكرار: حدثان بنفس المفتاح يُحسبان حدثاً واحداً (إعادة المحاولة، أحداث متأخرة) */
  key: string; meta?: Record<string, string | number | boolean | null>;
}
/** وسم إلكتروني مربوط بقطعة فعلية. ليس معرّفاً أساسياً: قد يتلف أو يُستبدل. لا يحمل بيانات شخصية. */
export interface TagAssignment { id: string; tech: 'nfc' | 'uhf'; identifier: string; active: boolean; assignedAt: string }
/** قطعة فعلية. الـ Item هو المنتج/الموديل، وعدد القطع = Item.qty. المعرّف دائم. */
export interface Piece { id: string; itemId: string; tags: TagAssignment[]; status: PieceStatus; /** قسم «الملابس غير المناسبة حالياً»: تبقى في الكبت وتُستبعد من التنسيقات اليومية */ dormant: boolean }

export type Location = 'in_closet' | 'out_of_closet' | 'laundry_basket' | 'in_washer' | 'drying' | 'external_laundry' | 'tailor' | 'travel_bag' | 'other' | 'unknown';
export type Cleanliness = 'clean' | 'worn_rewearable' | 'needs_wash' | 'washing' | 'needs_drying' | 'needs_ironing' | 'unknown';
export type FitState = 'fits' | 'slightly_tight' | 'too_tight' | 'slightly_loose' | 'too_loose' | 'retry' | 'unknown';
export type Lifecycle = 'owned' | 'lent' | 'for_sale' | 'sold' | 'donated' | 'archived';
/** أين جاءت القيمة: default = افتراض لم يؤكده أحد، manual = المستخدم، inferred/device = استنتاج يحتاج تأكيداً */
export type StatusSource = 'default' | 'manual' | 'inferred' | 'device';
export interface Tracked<T> { value: T; source: StatusSource; at: string }
/** أربع حالات منفصلة. التوفر (availability) لا يُخزَّن، يُحسب منها. */
export interface PieceStatus { location: Tracked<Location>; cleanliness: Tracked<Cleanliness>; fit: Tracked<FitState>; lifecycle: Tracked<Lifecycle> }

export interface AppState {
  schemaVersion: number;
  avatar: Avatar; categories: CategoryDef[]; kinds: KindDef[]; items: Item[]; pieces: Piece[]; events: AppEvent[]; sets: ItemSet[]; looks: Look[]; wears: Wear[]; trips: Trip[];
  packed: Record<string, boolean>;
}
export interface Selection { outer: string | null; top: string | null; base: string | null; bottom: string | null; shoes: string | null; acc: string[] }
export type Overrides = Partial<Record<Slot, string>>;
