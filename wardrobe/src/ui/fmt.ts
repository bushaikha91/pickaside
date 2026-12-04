/** تنسيق تواريخ للعرض بأرقام لاتينية (1,2,3) حسب الـbrief، بغض النظر عن إعدادات الجهاز. */
const at = (s: string) => new Date(s + 'T12:00:00');
const L = 'ar-AE-u-nu-latn';
export const fmtLong = (s: string) => at(s).toLocaleDateString(L, { day: 'numeric', month: 'long', year: 'numeric' });
export const fmtShort = (s: string) => at(s).toLocaleDateString(L, { day: 'numeric', month: 'short' });
export const fmtMonth = (y: number, m: number) => new Date(y, m - 1, 1).toLocaleDateString(L, { month: 'long', year: 'numeric' });
