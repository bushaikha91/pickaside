# أصول الملمس

كل البلاطات مولَّدة بالكود (SVG)، مكتوبة خصيصاً لهذا المشروع. لا مصدر خارجي ولا صور، فلا ترخيص طرف ثالث.
الترخيص: نفس ترخيص المشروع (ملك صاحب «خزانتي»).

| الملف | الاستخدام | الحجم | المصدر |
|---|---|---|---|
| `paper.svg` | حبيبات ورق على خلفية التطبيق (`--tex-paper`) | < 1KB | `feTurbulence` fractalNoise، ترددات .9، octaves 2 |
| `plaster.svg` | جبس خلف المودل (`--tex-plaster`) | < 1KB | `feTurbulence` fractalNoise، ترددات .55، octaves 3 |
| `linen.svg` | مرجع لنسيج الكتان (`--tex-linen`، يُبنى فعلياً بتدرجات CSS) | < 1KB | خيوط 0°/90° |

التطبيق الفعلي يضمّن البلاطتين الأولى والثانية مباشرة داخل `src/ui/tokens.css` (data URI)
حتى تعمل بدون طلب شبكة وبدون كاش، والملفات هنا نسخة مصدرية مطابقة للمراجعة والتعديل.
شدة كل طبقة من `--tex-opacity` و`--tex-linen-opacity` و`--tex-plaster-opacity`، وتُصفَّر تلقائياً مع
`prefers-reduced-transparency` و`prefers-contrast: more`.
