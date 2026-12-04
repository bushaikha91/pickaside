# خزانتي

تطبيق تنسيق ملابس (React + TypeScript + Vite). يعمل كـPWA اليوم، ويتحول لتطبيق iOS/Android عبر Capacitor بدون إعادة كتابة.

```
npm install
npm run dev          # تطوير
npm run verify       # حدود المعمارية + اختبارات + بناء (شغّله قبل أي رفع)
```

## المعمارية (القواعد التي تحفظ قابلية التحويل)

```
src/core/      منطق نقي: أنواع، تحويلات الحالة، إحصائيات، توليد SVG للمودل. بلا DOM ولا مكتبات.
src/platform/  عقود (ports.ts) + تنفيذات web/ و capacitor/ . index.ts هو المكان الوحيد الذي يختار التنفيذ.
src/ui/        React فقط. يتعامل مع المنصة عبر `platform` ولا يستورد @capacitor ولا indexedDB.
src/store.ts   حالة البيانات (تُحفظ عبر platform.repo) وحالة الواجهة (مؤقتة).
```

`npm run check:boundaries` يفشل إذا انكسرت هذه الحدود. القاعدة: **كل ما يخص الجهاز أو المتصفح يدخل من `platform/`**.

| الحاجة | العقد | اليوم | عند النيتيف / لاحقاً |
|---|---|---|---|
| حفظ البيانات | `StateRepository` | IndexedDB | SQLite أو مزامنة سحابية: تنفيذ جديد فقط |
| الصور | `ImageStore` (Blobs، والحالة تحمل id) | IndexedDB | ملفات على القرص |
| كاميرا/معرض | `MediaPicker` | `<input type=file>` | `@capacitor/camera` (جاهز) |
| نسخ احتياطي | `FileService` | تنزيل ملف | Filesystem + Share (جاهز) |
| اهتزاز لمس | `Haptics` | `navigator.vibrate` | `@capacitor/haptics` (جاهز) |
| جلب صورة من رابط | `FetchImage` | `fetch` (قيود CORS) | `CapacitorHttp` يتجاوز CORS |
| تحسين صورة المنتج | `ImageEnhancer` | محلي (إزالة خلفية + ظل) | ذكاء اصطناعي: ضع `VITE_AI_ENHANCE_URL` |

**عقد خدمة التحسين بالذكاء الاصطناعي:** `POST multipart` بالحقول `image` و`removeBackground`، والرد صورة (`image/*`). عند أي فشل يرجع تلقائياً للمحسّن المحلي.

## التحويل لنيتيف

```
npm run build
npx cap add ios        # يحتاج macOS + Xcode
npx cap add android    # يحتاج Android Studio
npm run cap:sync && npx cap open ios|android
```
ملاحظات: أضف وصف إذن الكاميرا/الصور في `Info.plist` وصلاحيات Android. لم أختبر البناء النيتيف في هذه البيئة (لا Xcode/Android SDK).

## البيانات
`schemaVersion` + `core/migrate.ts`: أي تغيير في شكل البيانات = رفع الرقم + خطوة ترحيل واحدة. النسخ الاحتياطية (JSON فيه الصور) تمر من نفس الدالة.

## التصميم
المصمم يعمل داخل `src/ui/` فقط، ويبدأ من `docs/DESIGN_BRIEF.md` و`src/ui/tokens.css`.
