import { useLang } from './i18n';
/** تنسيق تواريخ للعرض بأرقام لاتينية (1,2,3) في اللغتين، بغض النظر عن إعدادات الجهاز. */
const at = (s: string) => new Date(s + 'T12:00:00');
const loc = () => (useLang.getState().lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');
export const fmtLong = (s: string) => at(s).toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric' });
export const fmtShort = (s: string) => at(s).toLocaleDateString(loc(), { day: 'numeric', month: 'short' });
export const fmtMonth = (y: number, m: number) => new Date(y, m - 1, 1).toLocaleDateString(loc(), { month: 'long', year: 'numeric' });
