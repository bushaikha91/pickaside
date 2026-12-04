/** تصنيف الألوان تلقائياً: من البكسلات إلى لون سائد، ومن اللون إلى عائلة مسمّاة. نقي بلا DOM. */
export type ColorFamily = 'white' | 'black' | 'gray' | 'beige' | 'brown' | 'red' | 'burgundy' | 'orange' | 'yellow' | 'olive' | 'green' | 'teal' | 'blue' | 'navy' | 'purple' | 'pink';
export const COLOR_NAMES: Record<ColorFamily, { ar: string; en: string }> = {
  white: { ar: 'أبيض', en: 'White' }, black: { ar: 'أسود', en: 'Black' }, gray: { ar: 'رمادي', en: 'Gray' }, beige: { ar: 'بيج', en: 'Beige' }, brown: { ar: 'بني', en: 'Brown' },
  red: { ar: 'أحمر', en: 'Red' }, burgundy: { ar: 'عنابي', en: 'Burgundy' }, orange: { ar: 'برتقالي', en: 'Orange' }, yellow: { ar: 'أصفر', en: 'Yellow' }, olive: { ar: 'زيتي', en: 'Olive' },
  green: { ar: 'أخضر', en: 'Green' }, teal: { ar: 'تركوازي', en: 'Teal' }, blue: { ar: 'أزرق', en: 'Blue' }, navy: { ar: 'كحلي', en: 'Navy' }, purple: { ar: 'بنفسجي', en: 'Purple' }, pink: { ar: 'وردي', en: 'Pink' }
};

const HEX = /^#([0-9a-f]{6})$/i;
export const parseHex = (hex: string): [number, number, number] | null => { const m = HEX.exec(hex.trim()); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const toHex = (r: number, g: number, b: number): string => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

export function hsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)); const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

/** عائلة اللون لقيمة hex. قيمة غير صالحة ترجع null. */
export function colorFamily(hex: string): ColorFamily | null {
  const rgb = parseHex(hex); if (!rgb) return null; const [h, s, l] = hsl(...rgb);
  if (l >= 0.92 && s < 0.6) return 'white';
  if (l <= 0.13 || (l < 0.2 && s < 0.25)) return 'black';
  if (s < 0.15) return l < 0.22 ? 'black' : 'gray';
  if (h >= 20 && h < 50 && s < 0.5 && l >= 0.62) return 'beige';
  if (h >= 345 || h < 15) return l < 0.36 ? 'burgundy' : l > 0.72 ? 'pink' : 'red';
  if (h < 45) return l < 0.45 ? 'brown' : l > 0.72 && s < 0.7 ? 'beige' : 'orange';
  if (h < 65) return l < 0.4 && s < 0.6 ? 'olive' : l < 0.3 ? 'brown' : 'yellow';
  if (h < 100) return l < 0.45 ? 'olive' : 'green';
  if (h < 165) return 'green';
  if (h < 195) return 'teal';
  if (h < 250) return l < 0.3 ? 'navy' : 'blue';
  if (h < 290) return 'purple';
  return l > 0.6 ? 'pink' : 'purple';
}

/** اللون السائد من بكسلات RGBA. يتجاهل الشفاف (خلفية مزالة/ظل) ويرجّح المركز. null لو ما فيه بكسلات كافية. */
export function dominantColor(rgba: ArrayLike<number>, w: number, h: number): string | null {
  const buckets = new Map<number, { wt: number; r: number; g: number; b: number }>(); let total = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (rgba[i + 3] < 220) continue;
    const dx = (x + 0.5) / w - 0.5, dy = (y + 0.5) / h - 0.5, wt = 1.2 - Math.min(1, Math.hypot(dx, dy) * 1.4); // المركز أثقل
    const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2], k = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const e = buckets.get(k) ?? { wt: 0, r: 0, g: 0, b: 0 }; e.wt += wt; e.r += r * wt; e.g += g * wt; e.b += b * wt; buckets.set(k, e); total += wt;
  }
  if (total < 30) return null;
  let best: { wt: number; r: number; g: number; b: number } | null = null;
  for (const e of buckets.values()) if (!best || e.wt > best.wt) best = e;
  return best ? toHex(best.r / best.wt, best.g / best.wt, best.b / best.wt) : null;
}
