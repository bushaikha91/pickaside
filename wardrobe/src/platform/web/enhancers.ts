import type { ColorReader, ImageEnhancer } from '../ports';
import { dominantColor } from '../../core/color';

/** تحسين محلي بدون خدمات خارجية: إزالة خلفية (لون الحواف) + قص + ظل + تحسين ألوان */
export const localEnhancer: ImageEnhancer = {
  async enhance(input, { removeBackground }) {
    const bmp = await createImageBitmap(input);
    const sc = Math.min(1, 720 / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * sc), h = Math.round(bmp.height * sc);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(bmp, 0, 0, w, h);
    const id = x.getImageData(0, 0, w, h), d = id.data;
    if (removeBackground) {
      const samples: number[][] = [], px = (i: number) => [d[i], d[i + 1], d[i + 2]];
      for (let t = 0; t < w; t += Math.max(1, w >> 4)) samples.push(px(4 * t), px(4 * ((h - 1) * w + t)));
      for (let t = 0; t < h; t += Math.max(1, h >> 4)) samples.push(px(4 * t * w), px(4 * (t * w + w - 1)));
      const bg = [0, 1, 2].map(k => samples.map(s => s[k]).sort((a, b) => a - b)[samples.length >> 1]);
      const seen = new Uint8Array(w * h), st: number[] = [];
      const push = (p: number) => { if (!seen[p] && Math.hypot(d[p * 4] - bg[0], d[p * 4 + 1] - bg[1], d[p * 4 + 2] - bg[2]) < 46) { seen[p] = 1; st.push(p); } };
      for (let i = 0; i < w; i++) { push(i); push((h - 1) * w + i); }
      for (let j = 0; j < h; j++) { push(j * w); push(j * w + w - 1); }
      while (st.length) { const p = st.pop()!, cx = p % w, cy = (p / w) | 0; if (cx > 0) push(p - 1); if (cx < w - 1) push(p + 1); if (cy > 0) push(p - w); if (cy < h - 1) push(p + w); }
      let rem = 0; for (let p = 0; p < w * h; p++) if (seen[p]) rem++;
      const ratio = rem / (w * h);
      if (ratio > .05 && ratio < .92) { // غير ذلك: الخلفية ملتبسة بالمنتج، لا نلمس الصورة
        for (let p = 0; p < w * h; p++) if (seen[p]) d[p * 4 + 3] = 0;
        for (let p = 0; p < w * h; p++) if (!seen[p]) {
          const cx = p % w, cy = (p / w) | 0; let n = 0;
          if (cx > 0 && seen[p - 1]) n++; if (cx < w - 1 && seen[p + 1]) n++; if (cy > 0 && seen[p - w]) n++; if (cy < h - 1 && seen[p + w]) n++;
          if (n) d[p * 4 + 3] = 255 - n * 55;
        }
      }
    }
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue; const g = .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2];
      for (let k = 0; k < 3; k++) { const v = (g + (d[i + k] - g) * 1.12 - 128) * 1.06 + 128; d[i + k] = Math.max(0, Math.min(255, v)); }
    }
    x.putImageData(id, 0, 0);
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (d[(yy * w + xx) * 4 + 3] > 40) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); }
    if (x1 <= x0 || y1 <= y0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, pad = Math.round(Math.max(bw, bh) * .08);
    const out = document.createElement('canvas'); out.width = bw + pad * 2; out.height = bh + pad * 2 + 14;
    const o = out.getContext('2d')!; o.shadowColor = 'rgba(70,50,30,.28)'; o.shadowBlur = 16; o.shadowOffsetY = 8;
    o.drawImage(c, x0, y0, bw, bh, pad, pad, bw, bh);
    return new Promise<Blob>((res, rej) => out.toBlob(b => (b ? res(b) : rej(new Error('toBlob'))), 'image/png'));
  }
};

/**
 * محسّن بعيد (ذكاء اصطناعي): يرسل الصورة لنقطة نهاية تُرجع صورة معالجة.
 * العقد: POST multipart {image, removeBackground} → image/*  (راجع README)
 * عند أي فشل يرجع للمحسّن المحلي حتى لا يتعطل المستخدم.
 */
export function remoteEnhancer(endpoint: string, fallback: ImageEnhancer): ImageEnhancer {
  return {
    async enhance(input, opts) {
      try {
        const f = new FormData(); f.append('image', input); f.append('removeBackground', String(opts.removeBackground));
        const r = await fetch(endpoint, { method: 'POST', body: f });
        const b = await r.blob(); if (r.ok && b.type.startsWith('image/')) return b;
      } catch { /* fallthrough */ }
      return fallback.enhance(input, opts);
    }
  };
}

/** يصغّر الصورة ويمرر بكسلاتها لمنطق اللون النقي في core. */
export const webReadColor: ColorReader = async blob => {
  try {
    const bmp = await createImageBitmap(blob); const sc = Math.min(1, 96 / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * sc)), h = Math.max(1, Math.round(bmp.height * sc));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(bmp, 0, 0, w, h);
    return dominantColor(x.getImageData(0, 0, w, h).data, w, h);
  } catch { return null; }
};
