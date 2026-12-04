/** تواريخ بصيغة YYYY-MM-DD محلية (بدون مناطق زمنية) */
export const toISO = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const todayISO = (now: Date = new Date()): string => toISO(now);
const at = (s: string) => new Date(s + 'T12:00:00');
export const daysBetween = (a: string, b: string): number => Math.round((at(b).getTime() - at(a).getTime()) / 864e5);
export const parseISO = at;
export const fmtLong = (s: string) => at(s).toLocaleDateString('ar-AE', { day: 'numeric', month: 'long', year: 'numeric' });
export const fmtShort = (s: string) => at(s).toLocaleDateString('ar-AE', { day: 'numeric', month: 'short' });
