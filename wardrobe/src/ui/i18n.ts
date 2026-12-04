import { create } from 'zustand';
import type { Build, Category, HairStyle, ItemType, Slot } from '../core/types';
import { categoryName } from '../core/selectors';
import { useData } from '../store';

/* لغتان: العربية (RTL) والإنجليزية (LTR). التخزين داخل الجلسة فقط (لا منفذ تفضيلات في platform)،
   والافتراضي: الإنجليزية إذا كانت لغة الجهاز إنجليزية، وإلا العربية. */
export type Lang = 'ar' | 'en';
const initial = (): Lang => (typeof navigator !== 'undefined' && /^en/i.test(navigator.language || '') ? 'en' : 'ar');
export const useLang = create<{ lang: Lang; set: (l: Lang) => void }>(set => ({ lang: initial(), set: lang => set({ lang }) }));

type Str = string | ((p: Record<string, string | number>) => string);

const D: Record<string, { ar: Str; en: Str }> = {
  appName: { ar: 'خزانتي', en: 'My Closet' },
  tabsLabel: { ar: 'التنقل الرئيسي', en: 'Main navigation' },
  'tab.studio': { ar: 'الاستوديو', en: 'Studio' }, 'tab.closet': { ar: 'الخزانة', en: 'Closet' }, 'tab.log': { ar: 'يومياتي', en: 'Journal' },
  'tab.trips': { ar: 'الرحلات', en: 'Trips' }, 'tab.stats': { ar: 'ملخص', en: 'Summary' },
  loading: { ar: 'جاري التحميل', en: 'Loading' },
  errTitle: { ar: 'تعذّر عرض هذه الشاشة', en: "This screen couldn't load" }, errOpen: { ar: 'تعذّر فتح خزانتك', en: "Couldn't open your closet" },
  errBody: { ar: 'حدث خلل غير متوقع. جرّب مرة ثانية، وإن تكرر أعد فتح التطبيق.', en: 'Something went wrong. Try again, and if it keeps happening, reopen the app.' },
  retry: { ar: 'إعادة المحاولة', en: 'Try again' }, reopen: { ar: 'إعادة فتح التطبيق', en: 'Reopen app' },
  imgFail: { ar: 'تعذّر عرض الصورة', en: "Image couldn't load" }, avatarLabel: { ar: 'المودل', en: 'Model' },
  cancel: { ar: 'إلغاء', en: 'Cancel' }, save: { ar: 'حفظ', en: 'Save' }, del: { ar: 'حذف', en: 'Delete' }, close: { ar: 'إغلاق', en: 'Close' }, edit: { ar: 'تعديل', en: 'Edit' },
  done: { ar: 'تم', en: 'Done' }, all: { ar: 'الكل', en: 'All' }, none: { ar: 'بدون', en: 'None' }, later: { ar: 'لاحقاً', en: 'Later' }, category: { ar: 'التصنيف', en: 'Category' },
  // welcome
  welcomeLabel: { ar: 'مرحباً بك في خزانتي', en: 'Welcome to My Closet' }, welcomeSub: { ar: 'خزانة ملابسك، مرتّبة وهادئة.', en: 'Your wardrobe, calm and in order.' },
  'w1.t': { ar: 'أضف قطعك', en: 'Add your pieces' }, 'w1.d': { ar: 'صوّرها أو ارفعها، ونحسّن الصورة تلقائياً', en: 'Photograph or upload them; we tidy the photo for you' },
  'w2.t': { ar: 'ركّب لوكك', en: 'Build your look' }, 'w2.d': { ar: 'جرّب القطع على المودل واحفظ ما يعجبك', en: 'Try pieces on the model and save what you like' },
  'w3.t': { ar: 'سجّل لبسك', en: 'Log what you wear' }, 'w3.d': { ar: 'تابع ما لبسته وما نسيته في الخزانة', en: 'Track what you wore and what you forgot' },
  addFirst: { ar: 'إضافة أول قطعة', en: 'Add your first piece' }, tryDemo: { ar: 'تجربة ببيانات تجريبية', en: 'Try with sample data' }, demoAdded: { ar: 'تمت إضافة بيانات تجريبية', en: 'Sample data added' },
  loadDemo: { ar: 'تحميل بيانات تجريبية', en: 'Load sample data' },
  // studio
  editModel: { ar: 'تعديل المودل', en: 'Edit model' }, clearSel: { ar: 'مسح التركيب', en: 'Clear outfit' }, saveLook: { ar: 'حفظ اللوك', en: 'Save look' }, wornToday: { ar: 'لبسته اليوم', en: 'Wore it today' },
  myLooks: { ar: 'لوكاتي المحفوظة', en: 'Saved looks' }, closetEmpty: { ar: 'خزانتك فاضية', en: 'Your closet is empty' },
  closetEmptyBody: { ar: 'أضف قطعك من تبويب «الخزانة»، أو جرّب التطبيق ببيانات تجريبية.', en: 'Add pieces from the Closet tab, or try the app with sample data.' },
  pickOne: { ar: 'اختر قطعة واحدة على الأقل', en: 'Pick at least one piece' }, lookName: { ar: 'اسم اللوك', en: 'Look name' }, lookSaved: { ar: 'تم حفظ اللوك', en: 'Look saved' },
  buildFirst: { ar: 'ركّب لوكاً أولاً', en: 'Build a look first' }, lookDefault: { ar: p => `لوك ${p.n}`, en: p => `Look ${p.n}` },
  pieceCount: { ar: p => `${p.n} قطعة`, en: p => `${p.n} ${Number(p.n) === 1 ? 'piece' : 'pieces'}` }, addSlot: { ar: p => `إضافة ${p.s}`, en: p => `Add ${p.s}` },
  // closet
  addPiece: { ar: 'إضافة قطعة', en: 'Add a piece' }, search: { ar: 'بحث', en: 'Search' }, searchPh: { ar: 'ابحث بالاسم أو الماركة', en: 'Search by name or brand' },
  noMatch: { ar: 'ما لقينا شي', en: 'Nothing found' }, noMatchBody: { ar: 'جرّب كلمة ثانية أو تصنيفاً آخر.', en: 'Try another word or category.' }, clearSearch: { ar: 'مسح البحث', en: 'Clear search' },
  firstPieceBody: { ar: 'ابدأ بأول قطعة، وبعدها ركّبها في الاستوديو.', en: 'Start with your first piece, then style it in the Studio.' },
  wornInfo: { ar: p => `لبسته ${p.n} ${Number(p.n) === 1 ? 'مرة' : 'مرات'}`, en: p => `Worn ${p.n} ${Number(p.n) === 1 ? 'time' : 'times'}` },
  // log
  logWear: { ar: 'سجّل لبس', en: 'Log an outfit' }, logBtn: { ar: 'سجّل', en: 'Log' }, prevMonth: { ar: 'الشهر السابق', en: 'Previous month' }, nextMonth: { ar: 'الشهر التالي', en: 'Next month' },
  hasEntry: { ar: '، فيه سجل', en: ', has an entry' }, nPieces: { ar: p => `${p.n} قطع`, en: p => `${p.n} ${Number(p.n) === 1 ? 'piece' : 'pieces'}` },
  delEntry: { ar: 'حذف السجل', en: 'Delete entry' }, delEntryQ: { ar: 'حذف هذا السجل؟', en: 'Delete this entry?' }, noWear: { ar: 'ما سجلت لبس في هذا اليوم.', en: 'Nothing logged for this day.' },
  // trips
  newTrip: { ar: 'رحلة جديدة', en: 'New trip' }, tripsEmpty: { ar: 'ما عندك رحلات بعد', en: 'No trips yet' },
  tripsEmptyBody: { ar: 'اختر لوكات كل يوم، ويطلع لك ملخص بالقطع اللي تحتاج تاخذها.', en: "Pick looks for each day and get a summary of what to pack." },
  lookCount: { ar: p => `${p.n} لوك`, en: p => `${p.n} ${Number(p.n) === 1 ? 'look' : 'looks'}` }, trip: { ar: 'رحلة', en: 'Trip' },
  editTrip: { ar: 'تعديل الرحلة', en: 'Edit trip' }, tripName: { ar: 'اسم الرحلة / الوجهة', en: 'Trip name / destination' }, tripPh: { ar: 'مثال: لندن', en: 'e.g. London' },
  from: { ar: 'من', en: 'From' }, to: { ar: 'إلى', en: 'To' }, looksN: { ar: p => `اللوكات (${p.n})`, en: p => `Looks (${p.n})` }, remove: { ar: 'إزالة', en: 'Remove' },
  removeLook: { ar: p => `إزالة ${p.n}`, en: p => `Remove ${p.n}` }, addLook: { ar: 'إضافة لوك', en: 'Add a look' }, saveLooksFirst: { ar: 'احفظ لوكات من الاستوديو أولاً.', en: 'Save looks from the Studio first.' },
  packSummary: { ar: 'ملخص الحقيبة', en: 'Packing summary' }, totalPieces: { ar: 'قطعة إجمالاً', en: 'pieces total' }, looksLbl: { ar: 'لوك', en: 'looks' }, repeats: { ar: 'قطع مكررة بين اللوكات', en: 'pieces repeated across looks' },
  packList: { ar: 'قائمة التجهيز', en: 'Packing list' }, inNLooks: { ar: p => `في ${p.n} لوكات`, en: p => `in ${p.n} looks` }, delTrip: { ar: 'حذف الرحلة', en: 'Delete trip' }, delTripQ: { ar: 'حذف الرحلة؟', en: 'Delete this trip?' },
  addLookToTrip: { ar: 'أضف لوك للرحلة', en: 'Add a look to the trip' }, edit2: { ar: 'تعديل', en: 'Edit' },
  // stats
  statsTitle: { ar: 'الملخص', en: 'Summary' }, statsEmpty: { ar: 'ما في أرقام بعد', en: 'No numbers yet' }, statsEmptyBody: { ar: 'أضف قطعك وسجّل لبسك، وبتظهر هنا ملخصات هادئة عن خزانتك.', en: 'Add pieces and log outfits to see calm summaries of your closet here.' },
  importBackup: { ar: 'استيراد نسخة احتياطية', en: 'Import a backup' }, totalLbl: { ar: 'إجمالي القطع', en: 'Total pieces' }, daysLbl: { ar: 'أيام مسجّلة', en: 'Days logged' }, valueLbl: { ar: 'قيمة الخزانة', en: 'Closet value' },
  byCat: { ar: 'حسب التصنيف', en: 'By category' }, kinds: { ar: p => `${p.n} صنف`, en: p => `${p.n} ${Number(p.n) === 1 ? 'kind' : 'kinds'}` }, dupes: { ar: p => `${p.n} مكرر`, en: p => `${p.n} duplicated` },
  idleTitle: { ar: 'ما لبستها من زمان (٣٠ يوم+)', en: "Haven't worn in a while (30+ days)" }, never: { ar: 'ما لبستها', en: 'Never worn' }, daysAgo: { ar: p => `قبل ${p.n} يوم`, en: p => `${p.n} ${Number(p.n) === 1 ? 'day' : 'days'} ago` },
  idleNone: { ar: 'كل قطعك مستخدمة مؤخراً.', en: 'All your pieces were worn recently.' }, mostWorn: { ar: 'الأكثر لبساً', en: 'Most worn' }, mostNone: { ar: 'سجّل لبسك اليومي لتظهر الإحصائيات.', en: 'Log what you wear to see statistics.' },
  allPieces: { ar: 'كل القطع وعدد مرات لبسها', en: 'All pieces and times worn' }, noPieces: { ar: 'لا توجد قطع.', en: 'No pieces.' }, myData: { ar: 'بياناتي', en: 'My data' },
  exportBackup: { ar: 'تصدير نسخة احتياطية', en: 'Export a backup' }, importShort: { ar: 'استيراد', en: 'Import' }, imported: { ar: 'تم الاستيراد', en: 'Imported' }, badFile: { ar: 'ملف غير صالح', en: 'Invalid file' },
  language: { ar: 'اللغة', en: 'Language' }, langCard: { ar: 'اللغة / Language', en: 'Language / اللغة' },
  timesN: { ar: p => `${p.n} ${Number(p.n) === 1 ? 'مرة' : 'مرات'}`, en: p => `${p.n} ${Number(p.n) === 1 ? 'time' : 'times'}` },
  // item sheets
  newItem: { ar: 'قطعة جديدة', en: 'New piece' }, editItem: { ar: 'تعديل القطعة', en: 'Edit piece' }, photoTitle: { ar: 'صورة المنتج', en: 'Product photo' }, uploadShoot: { ar: 'رفع / تصوير', en: 'Upload / shoot' },
  fetchUrlBtn: { ar: 'جلب من رابط', en: 'Fetch from link' }, imgUrlLabel: { ar: 'رابط الصورة', en: 'Image link' }, imgUrlPh: { ar: 'الصق رابط الصورة المباشر', en: 'Paste a direct image link' },
  enhance: { ar: 'تحسين تلقائي (إزالة الخلفية + ظل)', en: 'Auto-enhance (remove background + shadow)' }, enhancing: { ar: 'جاري تحسين الصورة…', en: 'Enhancing photo…' },
  pasteUrl: { ar: 'الصق رابط الصورة', en: 'Paste the image link' }, blocked: { ar: 'الموقع يمنع جلب الصورة. نزّلها وارفعها يدوياً', en: 'That site blocks image fetching. Download it and upload manually.' },
  nameLbl: { ar: 'الاسم', en: 'Name' }, namePh: { ar: 'مثال: جاكيت جلد بني', en: 'e.g. Brown leather jacket' }, typeLbl: { ar: 'النوع', en: 'Type' }, colorLbl: { ar: 'اللون', en: 'Color' }, customColor: { ar: 'لون مخصص', en: 'Custom color' },
  qtyLbl: { ar: 'العدد', en: 'Quantity' }, moreTitle: { ar: 'تفاصيل إضافية (اختياري)', en: 'More details (optional)' }, brandLbl: { ar: 'الماركة', en: 'Brand' }, priceLbl: { ar: 'السعر', en: 'Price' },
  linkLbl: { ar: 'رابط المنتج', en: 'Product link' }, notesLbl: { ar: 'ملاحظات / معلومات القطعة', en: 'Notes / details' }, nameFirst: { ar: 'اكتب اسم القطعة', en: 'Enter a name for the piece' }, saved: { ar: 'تم الحفظ', en: 'Saved' },
  delItemQ: { ar: 'حذف هذه القطعة؟', en: 'Delete this piece?' }, currency: { ar: p => `${p.n} درهم`, en: p => `AED ${p.n}` }, qtyPill: { ar: p => `العدد ${p.n}`, en: p => `Qty ${p.n}` },
  productLink: { ar: 'رابط المنتج', en: 'Product link' }, notWornYet: { ar: 'ما لبسته للحين', en: 'Not worn yet' }, lastWorn: { ar: p => `آخر مرة ${p.d}`, en: p => `last on ${p.d}` }, tryInStudio: { ar: 'جرّبه في الاستوديو', en: 'Try in Studio' },
  // wear form
  wearTitle: { ar: 'سجّل لبس يوم', en: 'Log an outfit' }, dateLbl: { ar: 'التاريخ', en: 'Date' }, piecesN: { ar: p => `القطع (${p.n})`, en: p => `Pieces (${p.n})` }, myPhoto: { ar: 'صورتي بهذا اللوك (اختياري)', en: 'My photo in this look (optional)' },
  pickPhoto: { ar: 'اختر / صوّر', en: 'Choose / shoot' }, noteLbl: { ar: 'ملاحظة', en: 'Note' }, notePh: { ar: 'مناسبة، مكان…', en: 'Occasion, place…' }, addPiecesFirst: { ar: 'أضف قطعاً للخزانة أولاً', en: 'Add pieces to your closet first' },
  pickPieces: { ar: 'اختر القطع التي لبستها', en: 'Pick the pieces you wore' }, wearLogged: { ar: 'تم تسجيل اللبس', en: 'Outfit logged' },
  // الصور المتعددة والأطقم
  galleryTitle: { ar: 'صور المنتج', en: 'Product photos' }, coverBadge: { ar: 'الغلاف', en: 'Cover' }, makeCover: { ar: 'اجعلها الغلاف', en: 'Make cover' }, removeImg: { ar: 'حذف الصورة', en: 'Remove photo' },
  imgLabelLbl: { ar: 'الزاوية / الوصف', en: 'Angle / description' }, imgSourceLbl: { ar: 'الجهة (متجر / موقع)', en: 'Source (store / site)' }, imgSourcePh: { ar: 'مثال: Zara، صورتي، أمازون', en: 'e.g. Zara, my photo, Amazon' },
  maxImgs: { ar: p => `الحد الأقصى ${p.n} صور`, en: p => `Up to ${p.n} photos` }, imgN: { ar: p => `صورة ${p.n}`, en: p => `Photo ${p.n}` }, mine: { ar: 'صورتي', en: 'My photo' },
  lblFront: { ar: 'أمام', en: 'Front' }, lblBack: { ar: 'خلف', en: 'Back' }, lblSide: { ar: 'جانب', en: 'Side' }, lblDetail: { ar: 'تفصيل', en: 'Detail' }, lblModel: { ar: 'على الموديل', en: 'On model' },
  viewItems: { ar: 'القطع', en: 'Pieces' }, viewSets: { ar: 'الأطقم', en: 'Sets' }, mySets: { ar: 'الأطقم', en: 'Sets' }, addSet: { ar: 'طقم جديد', en: 'New set' }, newSet: { ar: 'طقم جديد', en: 'New set' }, editSet: { ar: 'تعديل الطقم', en: 'Edit set' },
  setHint: { ar: 'الطقم قطع تنلبس مع بعض (بدلة، طقم رياضي، زي فريق). القطع تبقى مستقلة وتقدر تلبسها لحالها.', en: 'A set is pieces worn together (a suit, tracksuit, team kit). Pieces stay individual and can be worn alone.' },
  setNamePh: { ar: 'مثال: طقم الفريق', en: 'e.g. Team kit' }, setPieces: { ar: 'قطع الطقم', en: 'Set pieces' }, setNameFirst: { ar: 'اكتب اسم الطقم', en: 'Enter a set name' }, setTooFew: { ar: p => `اختر ${p.n} قطع على الأقل`, en: p => `Pick at least ${p.n} pieces` },
  delSetQ: { ar: 'حذف الطقم؟ القطع تبقى في خزانتك.', en: 'Delete this set? Its pieces stay in your closet.' }, setDeleted: { ar: 'تم حذف الطقم', en: 'Set deleted' },
  noSets: { ar: 'ما عندك أطقم', en: 'No sets yet' }, noSetsBody: { ar: 'اجمع القطع اللي تنلبس مع بعض في طقم، وطبّقه على المودل بنقرة.', en: 'Group pieces that go together into a set and apply it to the model in one tap.' },
  setsRow: { ar: 'الأطقم', en: 'Sets' }, setApplied: { ar: p => `طُبّق «${p.n}»`, en: p => `Applied “${p.n}”` },
  allKinds: { ar: 'الكل', en: 'All' },
  kindLbl: { ar: 'النوع', en: 'Kind' }, pickKind: { ar: 'اختر النوع', en: 'Pick a kind' }, noKind: { ar: 'بدون نوع', en: 'No kind' }, newKindOpt: { ar: '+ نوع جديد…', en: '+ New kind…' }, newKindTitle: { ar: 'اسم النوع الجديد', en: 'New kind name' },
  kindFirst: { ar: 'اختر نوع الحذاء (سنيكرز، رسمي...)', en: 'Pick the shoe kind (sneakers, formal…)' }, manageKinds: { ar: 'إدارة الأنواع', en: 'Manage kinds' },
  kindsTitle: { ar: 'الأنواع', en: 'Kinds' }, kindsHint: { ar: 'أضف أو احذف أو غيّر أي نوع بحرية. الأنواع مرتبطة بمكان القطعة على المودل.', en: 'Add, rename or delete any kind. Each kind belongs to a place on the model.' },
  newKindPh: { ar: 'نوع جديد', en: 'New kind' }, addKind: { ar: 'إضافة', en: 'Add' }, kindAdded: { ar: 'انضاف النوع', en: 'Kind added' }, kindDeleted: { ar: 'انحذف النوع', en: 'Kind deleted' }, kindDup: { ar: 'النوع موجود مسبقاً', en: 'That kind already exists' }, noKinds: { ar: 'لا توجد أنواع هنا', en: 'No kinds here' },
  delKindQ: { ar: p => `حذف النوع «${p.name}»؟`, en: p => `Delete the kind “${p.name}”?` }, delKindKeep: { ar: p => `${p.n} قطعة ستبقى بدون نوع.`, en: p => `${p.n} pieces will stay without a kind.` },
  genderTitle: { ar: 'أنت؟', en: 'You are' }, male: { ar: 'رجل', en: 'Man' }, female: { ar: 'امرأة', en: 'Woman' }, genderHint: { ar: 'يحدد شكل المودل والأنواع المقترحة. تقدر تغيّره لاحقاً.', en: 'Sets the model and suggested kinds. You can change it later.' }, genderLbl: { ar: 'الجنس', en: 'Gender' },
  sizeLbl: { ar: 'المقاس', en: 'Size' }, sizePill: { ar: p => `مقاس ${p.s}`, en: p => `Size ${p.s}` },
  autoColor: { ar: 'تم تحديده تلقائياً من الصورة', en: 'detected from the photo' },
  // حالات القطع
  piecesTitle: { ar: 'الحالة', en: 'Status' }, readyOf: { ar: p => `${p.r} من ${p.n} جاهزة`, en: p => `${p.r} of ${p.n} ready` }, pieceNo: { ar: p => `القطعة ${p.n}`, en: p => `Piece ${p.n}` }, thisPiece: { ar: 'هذه القطعة', en: 'This piece' },
  'st.ready': { ar: 'جاهزة', en: 'Ready' }, 'st.unavailable': { ar: 'غير متاحة', en: 'Unavailable' }, locLbl: { ar: 'الموقع', en: 'Location' }, clnLbl: { ar: 'النظافة', en: 'Cleanliness' },
  dormantLbl: { ar: 'غير مناسبة حالياً (أخفِها من التنسيقات دون حذفها)', en: 'Not suitable now (hide from outfits, keep it)' }, unconfirmed: { ar: 'حالة مستنتجة، لم تُؤكَّد.', en: 'Inferred, not confirmed.' }, confirm: { ar: 'تأكيد', en: 'Confirm' },
  'loc.in_closet': { ar: 'داخل الكبت', en: 'In closet' }, 'loc.out_of_closet': { ar: 'خارج الكبت', en: 'Out of closet' }, 'loc.laundry_basket': { ar: 'في سلة الغسيل', en: 'Laundry basket' }, 'loc.in_washer': { ar: 'داخل الغسالة', en: 'In washer' },
  'loc.drying': { ar: 'منطقة التجفيف', en: 'Drying' }, 'loc.external_laundry': { ar: 'المغسلة الخارجية', en: 'External laundry' }, 'loc.tailor': { ar: 'عند الخياط', en: 'At tailor' }, 'loc.travel_bag': { ar: 'شنطة السفر', en: 'Travel bag' }, 'loc.other': { ar: 'موقع آخر', en: 'Other' }, 'loc.unknown': { ar: 'غير معروف', en: 'Unknown' },
  'cln.clean': { ar: 'نظيفة', en: 'Clean' }, 'cln.worn_rewearable': { ar: 'ملبوسة، تُلبس مرة ثانية', en: 'Worn, re-wearable' }, 'cln.needs_wash': { ar: 'تحتاج غسيل', en: 'Needs wash' }, 'cln.washing': { ar: 'قيد الغسيل', en: 'Washing' },
  'cln.needs_drying': { ar: 'تحتاج تجفيف', en: 'Needs drying' }, 'cln.needs_ironing': { ar: 'تحتاج كي', en: 'Needs ironing' }, 'cln.unknown': { ar: 'غير معروفة', en: 'Unknown' },
  // الحساب والأصدقاء والمشاركة
  'tab.friends': { ar: 'الأصدقاء', en: 'Friends' },
  loginTitle: { ar: 'أهلاً بك', en: 'Welcome' }, loginSub: { ar: 'سجّل دخولك عشان تشارك قطعك ولوكاتك مع أصدقائك.', en: 'Sign in to share your pieces and looks with friends.' },
  signIn: { ar: 'تسجيل الدخول', en: 'Sign in' }, signUp: { ar: 'إنشاء حساب', en: 'Create account' }, signOut: { ar: 'تسجيل الخروج', en: 'Sign out' },
  email: { ar: 'البريد الإلكتروني', en: 'Email' }, password: { ar: 'كلمة المرور', en: 'Password' }, username: { ar: 'اسم المستخدم', en: 'Username' },
  usernameHint: { ar: 'حروف إنجليزية وأرقام و _ (٣–٢٠). أصدقاؤك يبحثون فيه عنك.', en: 'Letters, numbers and _ (3–20). Friends find you by it.' },
  continueGuest: { ar: 'متابعة بدون حساب', en: 'Continue without an account' }, guestNote: { ar: 'تقدر تسجل لاحقاً. بياناتك تبقى على جهازك.', en: 'You can sign in later. Your data stays on this device.' },
  haveAccount: { ar: 'عندي حساب', en: 'I have an account' }, noAccount: { ar: 'ما عندي حساب', en: "I don't have an account" }, working: { ar: 'لحظة…', en: 'One moment…' },
  'err.invalid': { ar: 'البريد أو كلمة المرور غلط', en: 'Wrong email or password' }, 'err.exists': { ar: 'هذا البريد مسجّل من قبل', en: 'That email is already registered' },
  'err.username_taken': { ar: 'اسم المستخدم محجوز', en: 'That username is taken' }, 'err.weak_password': { ar: 'كلمة المرور لازم ٨ أحرف على الأقل', en: 'Password must be at least 8 characters' },
  'err.bad_username': { ar: 'اسم المستخدم غير صالح', en: 'Invalid username' }, 'err.network': { ar: 'تعذّر الاتصال. جرّب مرة ثانية', en: "Couldn't connect. Try again" },
  'err.confirm_email': { ar: 'أرسلنا لك رابط تأكيد على بريدك. أكّده ثم سجّل دخولك.', en: 'We sent a confirmation link to your email. Confirm it, then sign in.' },
  accountCard: { ar: 'الحساب', en: 'Account' }, signedAs: { ar: p => `مسجّل باسم @${p.u}`, en: p => `Signed in as @${p.u}` }, guestMode: { ar: 'أنت تستخدم التطبيق بدون حساب.', en: "You're using the app without an account." },
  friendsTitle: { ar: 'الأصدقاء', en: 'Friends' }, signInToSee: { ar: 'سجّل دخولك لتضيف أصدقاء وتشارك', en: 'Sign in to add friends and share' },
  signInToSeeBody: { ar: 'شارك قطعك وأطقمك ولوكاتك وصور لبسك مع أصدقائك، وتستقبل منهم.', en: 'Share pieces, sets, looks and outfit photos with friends, and receive theirs.' },
  inboxTitle: { ar: 'وصلني', en: 'Received' }, inboxEmpty: { ar: 'ما وصلك شي للحين', en: 'Nothing received yet' }, requestsTitle: { ar: 'طلبات الصداقة', en: 'Friend requests' },
  myFriends: { ar: 'أصدقائي', en: 'My friends' }, noFriends: { ar: 'ما عندك أصدقاء للحين. ابحث عنهم باسم المستخدم.', en: 'No friends yet. Find them by username.' },
  addFriend: { ar: 'إضافة صديق', en: 'Add a friend' }, searchUser: { ar: 'ابحث باسم المستخدم', en: 'Search by username' }, noUsers: { ar: 'ما لقينا أحد بهذا الاسم', en: 'No one found with that name' },
  sendReq: { ar: 'إضافة', en: 'Add' }, pending: { ar: 'بانتظار القبول', en: 'Pending' }, accept: { ar: 'قبول', en: 'Accept' }, decline: { ar: 'رفض', en: 'Decline' }, removeFriend: { ar: 'إزالة', en: 'Remove' },
  removeFriendQ: { ar: p => `إزالة @${p.u} من أصدقائك؟`, en: p => `Remove @${p.u} from your friends?` }, reqSent: { ar: 'تم إرسال الطلب', en: 'Request sent' }, reqDup: { ar: 'بينكم طلب أو صداقة مسبقاً', en: 'You already have a request or friendship' },
  share: { ar: 'مشاركة', en: 'Share' }, shareTitle: { ar: 'مشاركة مع الأصدقاء', en: 'Share with friends' }, shareTo: { ar: 'اختر الأصدقاء', en: 'Choose friends' }, shareNote: { ar: 'رسالة (اختياري)', en: 'Message (optional)' },
  sendShare: { ar: 'إرسال', en: 'Send' }, shareSent: { ar: 'تمت المشاركة', en: 'Shared' }, shareFail: { ar: 'تعذّرت المشاركة. جرّب مرة ثانية', en: "Couldn't share. Try again" }, shareNoFriends: { ar: 'أضف أصدقاء أولاً', en: 'Add friends first' },
  pickFriend: { ar: 'اختر صديقاً واحداً على الأقل', en: 'Pick at least one friend' }, goFriends: { ar: 'فتح الأصدقاء', en: 'Open friends' },
  'kind.item': { ar: 'قطعة', en: 'Piece' }, 'kind.set': { ar: 'طقم', en: 'Set' }, 'kind.look': { ar: 'لوك', en: 'Look' }, 'kind.wear': { ar: 'لبس يوم', en: 'Outfit' },
  fromUser: { ar: p => `من @${p.u}`, en: p => `From @${p.u}` }, addToCloset: { ar: 'أضف لخزانتي', en: 'Add to my closet' }, dismissShare: { ar: 'تجاهل', en: 'Dismiss' }, addedToCloset: { ar: 'انضافت لخزانتك', en: 'Added to your closet' },
  shareLookTitle: { ar: 'لوكي', en: 'My look' },
  // التصنيفات المخصصة
  manageCats: { ar: 'تعديل التصنيفات', en: 'Edit categories' }, catsTitle: { ar: 'تصنيفاتي', en: 'My categories' },
  catsHint: { ar: 'أضف أو عدّل أو احذف أو رتّب تصنيفاتك زي ما تبغى. حذف تصنيف ما يحذف قطعك.', en: 'Add, rename, delete or reorder categories as you like. Deleting one never deletes your pieces.' },
  newCatPh: { ar: 'اسم تصنيف جديد', en: 'New category name' }, addCat: { ar: 'إضافة', en: 'Add' }, newCatOpt: { ar: '＋ تصنيف جديد…', en: '＋ New category…' },
  newCatTitle: { ar: 'تصنيف جديد', en: 'New category' }, uncat: { ar: 'بدون تصنيف', en: 'Uncategorized' },
  catDup: { ar: 'هذا التصنيف موجود', en: 'That category already exists' }, catEmpty: { ar: 'اكتب اسم التصنيف', en: 'Enter a category name' },
  catAdded: { ar: 'تمت إضافة التصنيف', en: 'Category added' }, catDeleted: { ar: 'تم حذف التصنيف', en: 'Category deleted' },
  catUp: { ar: 'تحريك لفوق', en: 'Move up' }, catDown: { ar: 'تحريك لتحت', en: 'Move down' }, catRename: { ar: 'اسم التصنيف', en: 'Category name' }, catDelete: { ar: 'حذف التصنيف', en: 'Delete category' },
  delCatQ: { ar: p => `حذف تصنيف «${p.name}»؟`, en: p => `Delete “${p.name}”?` },
  delCatKeep: { ar: p => `${p.n} قطعة فيه ما تنحذف، تصير بدون تصنيف.`, en: p => `Its ${p.n} ${Number(p.n) === 1 ? 'piece stays' : 'pieces stay'} and become uncategorized.` },
  uncatCount: { ar: p => `${p.n} قطعة بدون تصنيف`, en: p => `${p.n} uncategorized ${Number(p.n) === 1 ? 'piece' : 'pieces'}` }, noCats: { ar: 'ما عندك تصنيفات. أضف أول واحد فوق.', en: 'No categories yet. Add your first one above.' },
  // avatar sheet
  myModel: { ar: 'مودلي', en: 'My model' }, skin: { ar: 'لون البشرة', en: 'Skin tone' }, build: { ar: 'الجسم', en: 'Build' }, hair: { ar: 'الشعر', en: 'Hair' }, hairColor: { ar: 'لون الشعر', en: 'Hair color' }
};
const LISTS = {
  type: { outer: ['جاكيت / معطف', 'Jacket / Coat'], top: ['قميص / تيشيرت', 'Shirt / T-shirt'], base: ['فانيلة (طبقة تحتية)', 'Undershirt (base layer)'], bottom: ['بنطلون / شورت', 'Trousers / Shorts'], shoes: ['حذاء', 'Shoes'], acc: ['إكسسوار', 'Accessory'], under: ['ملابس داخلية', 'Underwear'] },
  typeShort: { outer: ['جاكيت', 'Jacket'], top: ['قميص', 'Shirt'], base: ['فانيلة', 'Undershirt'], bottom: ['بنطلون', 'Trousers'], shoes: ['حذاء', 'Shoes'], acc: ['إكسسوار', 'Accessory'], under: ['داخلية', 'Underwear'] },
  slot: { outer: ['جاكيت', 'Jacket'], top: ['قميص', 'Shirt'], base: ['فانيلة', 'Undershirt'], bottom: ['بنطلون', 'Trousers'], shoes: ['حذاء', 'Shoes'], acc: ['إكسسوار', 'Accessories'] },
  build: { slim: ['نحيف', 'Slim'], regular: ['متوسط', 'Regular'], broad: ['عريض', 'Broad'] },
  hairStyle: { none: ['بدون', 'None'], buzz: ['حليق خفيف', 'Buzz cut'], short: ['قصير', 'Short'], medium: ['متوسط', 'Medium'], long: ['طويل', 'Long'] }
} as const;
const DAYS = { ar: ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };

export type TFn = (k: string, p?: Record<string, string | number>) => string;
const make = (lang: Lang): TFn => (k, p = {}) => { const e = D[k]; if (!e) return k; const v = e[lang]; return typeof v === 'function' ? v(p) : v; };
const fns: Record<Lang, TFn> = { ar: make('ar'), en: make('en') };
export const tr: TFn = (k, p) => fns[useLang.getState().lang](k, p);
export function useT() {
  const lang = useLang(s => s.lang);
  const t = fns[lang]; const i = lang === 'ar' ? 0 : 1;
  return {
    t, lang, rtl: lang === 'ar',
    cat: (c: Category) => categoryName(useData.getState().s.categories, c, lang === 'en') || t('uncat'), type: (c: ItemType) => LISTS.type[c][i], typeShort: (c: ItemType) => LISTS.typeShort[c][i], slot: (c: Slot) => LISTS.slot[c][i],
    build: (c: Build) => LISTS.build[c][i], hairStyle: (c: HairStyle) => LISTS.hairStyle[c][i], days: DAYS[lang],
    list: <K extends keyof typeof LISTS>(k: K) => Object.fromEntries(Object.entries(LISTS[k]).map(([key, v]) => [key, (v as readonly string[])[i]])) as Record<string, string>
  };
}
