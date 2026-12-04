'use strict';
/* ========= ثوابت ========= */
const TYPES = {
  outer: 'جاكيت / معطف', top: 'قميص / تيشيرت', base: 'فانيلة (طبقة تحتية)',
  bottom: 'بنطلون / شورت', shoes: 'حذاء', acc: 'إكسسوار', under: 'ملابس داخلية'
};
const SLOTS = ['outer', 'top', 'base', 'bottom', 'shoes', 'acc'];
const SLOT_LABEL = { outer: 'جاكيت', top: 'قميص', base: 'فانيلة', bottom: 'بنطلون', shoes: 'حذاء', acc: 'إكسسوار' };
const CATS = { casual: 'كاجوال', winter: 'شتوية', summer: 'صيفية', formal: 'رسمي', sport: 'رياضية', football: 'كرة قدم', underwear: 'داخلية' };
const PALETTE = ['#f4efe6', '#d8c8ad', '#b89f7d', '#8b6f4e', '#5b4636', '#2f2a26', '#ffffff', '#9aa6b2', '#3c5373', '#1f2f4a', '#6f8a6b', '#3f5a40', '#a85d4f', '#7a2f35', '#d9a441', '#c9b6c9'];
const SKINS = ['#f3d9c3', '#e8c3a0', '#d3a27a', '#b57e55', '#8a5a3c', '#5e3b27'];
const HAIRC = ['#1e1a17', '#3b2a1e', '#6b4a2f', '#a0784a', '#c9a96a', '#8a8a8a', '#7a2f2f'];
const HAIRS = { none: 'بدون', buzz: 'حليق خفيف', short: 'قصير', medium: 'متوسط', long: 'طويل' };
const BUILDS = { slim: 'نحيف', regular: 'متوسط', broad: 'عريض' };

/* ========= الحالة والتخزين (IndexedDB) ========= */
let S = {
  avatar: { skin: SKINS[1], hair: 'short', hairColor: HAIRC[1], build: 'regular', named: false },
  items: [], looks: [], wears: [], trips: [], packed: {}
};
const idb = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('wardrobe', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  get(k) { return new Promise(res => { const q = this.db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); },
  set(k, v) { return new Promise(res => { const t = this.db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = res; }); }
};
let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => idb.set('state', S), 250); };

/* ========= أدوات ========= */
const $ = s => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iso = d => { const z = new Date(d); return `${z.getFullYear()}-${String(z.getMonth() + 1).padStart(2, '0')}-${String(z.getDate()).padStart(2, '0')}`; };
const today = () => iso(new Date());
const fmt = d => new Date(d + 'T12:00:00').toLocaleDateString('ar-AE', { day: 'numeric', month: 'long', year: 'numeric' });
const fmtShort = d => new Date(d + 'T12:00:00').toLocaleDateString('ar-AE', { day: 'numeric', month: 'short' });
const item = id => S.items.find(i => i.id === id);
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2200); }
function wearInfo(id) {
  const w = S.wears.filter(x => x.items.includes(id)).map(x => x.date).sort();
  return { count: w.length, last: w[w.length - 1] || null };
}
const ico = p => `<svg viewBox="0 0 24 24">${p}</svg>`;
const ICONS = {
  studio: ico('<path d="M12 3a2.5 2.5 0 1 1 1.8 2.4L12 7l8.5 6.2a1.6 1.6 0 0 1-.9 2.9H4.4a1.6 1.6 0 0 1-.9-2.9L12 7"/>'),
  closet: ico('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v18M9 11v2M15 11v2"/>'),
  log: ico('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4"/>'),
  trip: ico('<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M5 12h14"/>'),
  stats: ico('<path d="M5 20V10M12 20V4M19 20v-7"/>'),
  plus: ico('<path d="M12 5v14M5 12h14"/>'),
  user: ico('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'),
  more: ico('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>')
};

/* ========= معالجة صورة المنتج (استوديو محلي) ========= */
function loadImg(src, cors) {
  return new Promise((res, rej) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
const fileToURL = f => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
async function fetchImageURL(url) {
  try { const r = await fetch(url); const b = await r.blob(); if (b.type.startsWith('image/')) return await fileToURL(b); } catch { }
  try { const i = await loadImg(url, true); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/png'); } catch { }
  return null;
}
/** إزالة خلفية بسيطة (لون الحواف) + قص + ظل ناعم + تحسين ألوان */
async function studioize(dataURL, { removeBg = true } = {}) {
  const img = await loadImg(dataURL);
  const sc = Math.min(1, 720 / Math.max(img.width, img.height));
  const w = Math.round(img.width * sc), h = Math.round(img.height * sc);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), d = id.data;
  if (removeBg) {
    const px = (i) => [d[i], d[i + 1], d[i + 2]];
    const samples = []; for (let t = 0; t < w; t += Math.max(1, w >> 4)) { samples.push(px(4 * t), px(4 * ((h - 1) * w + t))); }
    for (let t = 0; t < h; t += Math.max(1, h >> 4)) { samples.push(px(4 * t * w), px(4 * (t * w + w - 1))); }
    const bg = [0, 1, 2].map(k => samples.map(s => s[k]).sort((a, b) => a - b)[samples.length >> 1]);
    const dist = i => Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2]);
    const TH = 46, seen = new Uint8Array(w * h), st = [];
    const push = p => { if (!seen[p] && dist(p * 4) < TH) { seen[p] = 1; st.push(p); } };
    for (let i = 0; i < w; i++) { push(i); push((h - 1) * w + i); }
    for (let j = 0; j < h; j++) { push(j * w); push(j * w + w - 1); }
    while (st.length) {
      const p = st.pop(), cx = p % w, cy = (p / w) | 0;
      if (cx > 0) push(p - 1); if (cx < w - 1) push(p + 1); if (cy > 0) push(p - w); if (cy < h - 1) push(p + w);
    }
    // لو أُزيل أكثر من 92% فالخلفية ملتبسة بالمنتج → تجاهل
    let rem = 0; for (let p = 0; p < w * h; p++) if (seen[p]) rem++;
    if (rem / (w * h) < .92 && rem / (w * h) > .05) {
      for (let p = 0; p < w * h; p++) if (seen[p]) d[p * 4 + 3] = 0;
      // تنعيم الحواف
      for (let p = 0; p < w * h; p++) if (!seen[p]) {
        const cx = p % w, cy = (p / w) | 0; let n = 0;
        if (cx > 0 && seen[p - 1]) n++; if (cx < w - 1 && seen[p + 1]) n++; if (cy > 0 && seen[p - w]) n++; if (cy < h - 1 && seen[p + w]) n++;
        if (n) d[p * 4 + 3] = 255 - n * 55;
      }
    }
  }
  // تحسين: تباين + تشبع خفيف
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const g = .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2];
    for (let k = 0; k < 3; k++) { let v = g + (d[i + k] - g) * 1.12; v = (v - 128) * 1.06 + 128; d[i + k] = Math.max(0, Math.min(255, v)); }
  }
  x.putImageData(id, 0, 0);
  // قص حسب الحدود
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (d[(yy * w + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
  if (x1 <= x0 || y1 <= y0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, pad = Math.round(Math.max(bw, bh) * .08);
  const out = document.createElement('canvas'); out.width = bw + pad * 2; out.height = bh + pad * 2 + 14;
  const o = out.getContext('2d');
  o.shadowColor = 'rgba(70,50,30,.28)'; o.shadowBlur = 16; o.shadowOffsetY = 8;
  o.drawImage(c, x0, y0, bw, bh, pad, pad, bw, bh);
  return out.toDataURL('image/png');
}

/* ========= الأفاتار والملابس (SVG) ========= */
const shade = (hex, a) => {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(a < 0 ? v * (1 + a) : v + (255 - v) * a)));
  return `#${[f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('')}`;
};
const BOX = { // مناطق وضع صور المنتجات على الأفاتار
  outer: [14, 84, 172, 176], top: [26, 88, 148, 150], base: [34, 92, 132, 146], bottom: [44, 214, 112, 204], shoes: [40, 404, 120, 50]
};
function garment(slot, col, it) {
  const st = `stroke="rgba(40,28,16,.28)" stroke-width="1" stroke-linejoin="round"`;
  if (it && it.img && BOX[slot]) {
    const [x, y, w, h] = BOX[slot];
    return `<image href="${it.img}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  const dk = shade(col, -.18);
  switch (slot) {
    case 'base': return `<g ${st}><path fill="${col}" d="M62 94 L86 91 Q100 110 114 91 L138 94 L146 128 L140 134 L140 242 L60 242 L60 134 L54 128Z"/></g>
      <path d="M86 91 Q100 110 114 91" fill="none" stroke="${dk}" stroke-width="3"/>`;
    case 'top': return `<g ${st}><path fill="${col}" d="M62 94 L88 90 L100 120 L112 90 L138 94 L152 120 L146 226 L132 224 L134 140 L140 242 L60 242 L66 140 L68 224 L54 226 L48 120Z"/>
      <path fill="${dk}" d="M88 90 L100 120 L90 100Z M112 90 L100 120 L110 100Z"/></g>
      <path d="M100 120 L100 240" stroke="${dk}" stroke-width="1.4" stroke-dasharray="3 5" opacity=".7"/>`;
    case 'outer': return `<g ${st}><path fill="${col}" d="M60 90 L86 86 L92 94 L90 256 L56 256 L58 130 L42 124 L30 226 L12 222 L28 118Z"/>
      <path fill="${col}" d="M140 90 L114 86 L108 94 L110 256 L144 256 L142 130 L158 124 L170 226 L188 222 L172 118Z"/>
      <path fill="${dk}" d="M86 86 L92 94 L90 256 L86 256Z M114 86 L108 94 L110 256 L114 256Z"/></g>`;
    case 'bottom': return `<g ${st}><path fill="${col}" d="M62 224 L138 224 L142 252 L134 416 L106 416 L100 270 L94 416 L66 416 L58 252Z"/>
      <rect x="62" y="224" width="76" height="9" fill="${dk}" rx="2"/></g>`;
    case 'shoes': return `<g ${st}><path fill="${col}" d="M62 414 L94 414 L98 436 Q100 446 88 446 L58 446 Q52 444 54 436Z"/>
      <path fill="${col}" d="M106 414 L138 414 L146 436 Q148 444 142 446 L112 446 Q100 446 102 436Z"/></g>`;
  }
  return '';
}
function avatarSVG(sel = {}, ov = {}, opt = {}) {
  const A = S.avatar, skin = A.skin, sdk = shade(skin, -.12);
  const hair = A.hair, hc = A.hairColor;
  const sx = { slim: .92, regular: 1, broad: 1.1 }[A.build];
  const get = s => { const it = item(sel[s]); return it ? { it, col: ov[s] || it.color } : null; };
  const g = {}; SLOTS.forEach(s => g[s] = get(s));
  const hairBack = hair === 'long' ? `<path d="M76 40 Q76 8 100 8 Q124 8 124 40 L130 110 Q100 120 70 110Z" fill="${hc}"/>` : hair === 'medium' ? `<path d="M77 40 Q77 8 100 8 Q123 8 123 40 L125 74 Q100 80 75 74Z" fill="${hc}"/>` : '';
  const hairFront = { none: '', buzz: `<path d="M78 38 Q78 14 100 14 Q122 14 122 38 Q100 26 78 38Z" fill="${hc}" opacity=".85"/>`,
    short: `<path d="M77 40 Q74 10 100 10 Q126 10 123 40 Q118 24 100 24 Q82 24 77 40Z" fill="${hc}"/>`,
    medium: `<path d="M76 44 Q72 8 100 8 Q128 8 124 44 Q116 22 100 22 Q84 22 76 44Z" fill="${hc}"/>`,
    long: `<path d="M76 46 Q72 8 100 8 Q128 8 124 46 Q114 22 100 22 Q86 22 76 46Z" fill="${hc}"/>` }[hair];
  const noTop = !g.top && !g.base && !g.outer, noBottom = !g.bottom;
  const body = `
    <ellipse cx="100" cy="452" rx="62" ry="7" fill="rgba(70,50,30,.14)"/>
    ${hairBack}
    <path d="M44 100 Q34 160 36 214" stroke="${skin}" stroke-width="17" stroke-linecap="round" fill="none"/>
    <path d="M156 100 Q166 160 164 214" stroke="${skin}" stroke-width="17" stroke-linecap="round" fill="none"/>
    <circle cx="36" cy="222" r="9" fill="${skin}"/><circle cx="164" cy="222" r="9" fill="${skin}"/>
    <rect x="66" y="228" width="31" height="190" rx="14" fill="${skin}"/><rect x="103" y="228" width="31" height="190" rx="14" fill="${skin}"/>
    <path d="M61 94 Q100 82 139 94 L142 232 L58 232Z" fill="${skin}"/>
    <rect x="91" y="62" width="18" height="30" rx="7" fill="${sdk}"/>
    <ellipse cx="100" cy="42" rx="22" ry="26" fill="${skin}"/>
    ${hairFront}
    <circle cx="91" cy="44" r="1.8" fill="#2b221b"/><circle cx="109" cy="44" r="1.8" fill="#2b221b"/>
    <path d="M94 57 Q100 61 106 57" stroke="#9c6d5b" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    ${noTop ? `<g stroke="rgba(40,28,16,.2)"><path fill="#e7ddcc" d="M64 96 L86 92 Q100 108 114 92 L136 96 L140 236 L60 236Z"/></g>` : ''}
    ${noBottom ? `<path d="M60 226 L140 226 L142 262 L104 268 L100 252 L96 268 L58 262Z" fill="#d8cdb9" stroke="rgba(40,28,16,.2)"/>` : ''}
    ${!g.shoes ? `<ellipse cx="80" cy="428" rx="14" ry="8" fill="${skin}"/><ellipse cx="120" cy="428" rx="14" ry="8" fill="${skin}"/>` : ''}`;
  let layers = '';
  ['bottom', 'base', 'top', 'outer', 'shoes'].forEach(s => { if (g[s]) layers += garment(s, g[s].col, g[s].it); });
  return `<svg viewBox="0 0 200 462" xmlns="http://www.w3.org/2000/svg" ${opt.mini ? '' : 'role="img" aria-label="الأفاتار"'}>
    <g transform="translate(100 0) scale(${sx} 1) translate(-100 0)">${body}${layers}</g></svg>`;
}
function thumb(it, on) {
  const inner = it.img ? `<img src="${it.img}" alt="">` : `<i style="background:${it.color}"></i>`;
  return inner;
}

/* ========= التنقل ========= */
const TABS = [['studio', 'الاستوديو'], ['closet', 'الخزانة'], ['log', 'يومياتي'], ['trips', 'الرحلات'], ['stats', 'ملخص']];
let tab = 'studio';
function go(t) { tab = t; renderTabs(); render(); scrollTo(0, 0); }
function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-go="${k}">${ICONS[k === 'trips' ? 'trip' : k]}<span>${l}</span></button>`).join('');
}
function render() {
  const T = { studio: ['الاستوديو', studioView], closet: ['خزانتي', closetView], log: ['يومياتي', logView], trips: ['الرحلات', tripsView], stats: ['الملخص', statsView] }[tab];
  $('#title').textContent = T[0]; $('#topActions').innerHTML = '';
  T[1]();
}
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
  const a = e.target.closest('[data-act]'); if (a) { const f = ACT[a.dataset.act]; if (f) f(a.dataset, a, e); }
});

/* ========= نافذة سفلية ========= */
function sheet(html) { const s = $('#sheet'); s.innerHTML = `<div class="panel">${html}</div>`; s.hidden = false; }
function closeSheet() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });

/* ========= الاستوديو ========= */
let sel = { outer: null, top: null, base: null, bottom: null, shoes: null, acc: [] };
let ov = {}, studioCat = 'all';
function studioView() {
  $('#topActions').innerHTML = `<button class="icon-btn" data-act="avatarEdit" aria-label="تعديل الأفاتار">${ICONS.user}</button>`;
  const cats = ['all', ...Object.keys(CATS)];
  const rows = SLOTS.map(s => {
    const list = S.items.filter(i => i.type === s && (studioCat === 'all' || i.cat === studioCat));
    const cur = s === 'acc' ? null : item(sel[s]);
    const sw = cur && !cur.img ? `<div class="colors" style="margin:2px 0 8px">${PALETTE.map(c => `<button data-act="ovc" data-slot="${s}" data-c="${c}" class="${(ov[s] || cur.color) === c ? 'on' : ''}" style="background:${c}" aria-label="لون"></button>`).join('')}</div>` : '';
    return `<div class="slotrow"><h4><span>${SLOT_LABEL[s]}</span><span>${list.length} قطعة</span></h4>
      <div class="thumbs"><button class="th ${(s === 'acc' ? !sel.acc.length : !sel[s]) ? 'on' : ''}" data-act="pick" data-slot="${s}" data-id="">بدون</button>
      ${list.map(i => `<button class="th ${(s === 'acc' ? sel.acc.includes(i.id) : sel[s] === i.id) ? 'on' : ''}" data-act="pick" data-slot="${s}" data-id="${i.id}" title="${esc(i.name)}">${thumb(i)}</button>`).join('')}
      <button class="th" data-act="addItem" data-type="${s}" aria-label="إضافة">${ICONS.plus}</button></div>${sw}</div>`;
  }).join('');
  $('#view').innerHTML = `
    <div class="stage">${avatarSVG(sel, ov)}
      <div class="tools"><button class="icon-btn" data-act="clearLook" title="مسح">${ico('<path d="M5 6h14M9 6V4h6v2M7 6l1 14h8l1-14"/>')}</button></div></div>
    <div class="row wrap" style="margin:12px 0"><button class="btn" data-act="saveLook">حفظ اللوك</button>
      <button class="btn ghost" data-act="wearToday">لبسته اليوم</button></div>
    ${S.looks.length ? `<div class="card"><h3>لوكاتي المحفوظة</h3><div class="thumbs">${S.looks.map(l => `<button class="minilook" style="width:62px;height:106px" data-act="loadLook" data-id="${l.id}">${avatarSVG(lookSel(l), {}, { mini: 1 })}</button>`).join('')}</div></div>` : ''}
    <div class="chips">${cats.map(c => `<button class="chip ${studioCat === c ? 'on' : ''}" data-act="studioCat" data-c="${c}">${c === 'all' ? 'الكل' : CATS[c]}</button>`).join('')}</div>
    ${S.items.length ? '' : `<div class="empty">خزانتك فاضية.<br>أضف قطعك من تبويب «الخزانة»، أو حمّل بيانات تجريبية لتجرب التطبيق.<br><br><button class="btn ghost" data-act="demo">تحميل بيانات تجريبية</button></div>`}
    ${rows}`;
}
function lookSel(l) {
  const r = { outer: null, top: null, base: null, bottom: null, shoes: null, acc: [] };
  l.items.forEach(id => { const i = item(id); if (!i) return; if (i.type === 'acc') r.acc.push(id); else if (r[i.type] !== undefined) r[i.type] = id; });
  return r;
}
const selIds = () => [sel.outer, sel.top, sel.base, sel.bottom, sel.shoes, ...sel.acc].filter(Boolean);

/* ========= الخزانة ========= */
let closetCat = 'all', closetQ = '';
function closetView() {
  $('#topActions').innerHTML = `<button class="icon-btn" data-act="addItem" aria-label="إضافة قطعة">${ICONS.plus}</button>`;
  const qty = c => S.items.filter(i => c === 'all' || i.cat === c).reduce((a, i) => a + (+i.qty || 1), 0);
  const list = S.items.filter(i => (closetCat === 'all' || i.cat === closetCat) && (!closetQ || (i.name + i.brand).toLowerCase().includes(closetQ.toLowerCase())));
  $('#view').innerHTML = `
    <input type="text" id="q" placeholder="ابحث بالاسم أو الماركة" value="${esc(closetQ)}" style="margin-bottom:10px">
    <div class="chips">${['all', ...Object.keys(CATS)].map(c => `<button class="chip ${closetCat === c ? 'on' : ''}" data-act="closetCat" data-c="${c}">${c === 'all' ? 'الكل' : CATS[c]}<b>${qty(c)}</b></button>`).join('')}</div>
    ${list.length ? `<div class="grid">${list.map(i => {
    const w = wearInfo(i.id);
    return `<button class="item" data-act="viewItem" data-id="${i.id}"><div class="ph">${i.img ? `<img src="${i.img}" alt="">` : `<div class="swatch" style="background:${i.color}"></div>`}${i.qty > 1 ? `<span class="badge">×${i.qty}</span>` : ''}</div>
      <div class="meta"><b>${esc(i.name)}</b><small>${CATS[i.cat]} · لبسته ${w.count} ${w.count === 1 ? 'مرة' : 'مرات'}</small></div></button>`;
  }).join('')}</div>` : `<div class="empty">ما في قطع هنا.<br><button class="btn ghost" data-act="addItem" style="margin-top:10px">إضافة قطعة</button></div>`}`;
  $('#q').oninput = e => { closetQ = e.target.value; const p = e.target.selectionStart; closetView(); const q = $('#q'); q.focus(); q.setSelectionRange(p, p); };
}

/* نموذج إضافة/تعديل قطعة */
let draft = null;
function itemForm(it) {
  draft = it ? { ...it } : { id: uid(), name: '', type: 'top', cat: 'casual', color: PALETTE[3], brand: '', price: '', link: '', notes: '', qty: 1, img: '', raw: '', added: today() };
  sheet(`<h2>${it ? 'تعديل القطعة' : 'قطعة جديدة'}</h2>
    <div class="card"><h3>صورة المنتج</h3>
      <div class="row wrap"><label class="btn ghost sm" style="cursor:pointer">رفع / تصوير<input id="f_file" type="file" accept="image/*" hidden></label>
      <input type="url" id="f_url" placeholder="أو الصق رابط الصورة المباشر" style="flex:1;min-width:150px"></div>
      <div class="row" style="margin-top:10px"><button class="btn sm line" data-act="fetchUrl">جلب الصورة</button>
      <label class="row muted" style="gap:6px"><input type="checkbox" id="f_enh" checked> تحسين تلقائي (إزالة الخلفية + ظل)</label></div>
      <div id="f_prev" style="margin-top:10px">${draft.img ? `<img src="${draft.img}" style="width:100%;max-height:220px;object-fit:contain;background:#efe6d6;border-radius:14px">` : ''}</div></div>
    <label class="f"><span>الاسم</span><input type="text" id="f_name" value="${esc(draft.name)}" placeholder="مثال: جاكيت جلد بني"></label>
    <div class="row"><label class="f" style="flex:1"><span>النوع</span><select id="f_type">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${draft.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="f" style="flex:1"><span>التصنيف</span><select id="f_cat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${draft.cat === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <label class="f"><span>اللون</span><div class="colors">${PALETTE.map(c => `<button data-act="setColor" data-c="${c}" class="${draft.color === c ? 'on' : ''}" style="background:${c}"></button>`).join('')}<input type="color" id="f_color" value="${draft.color}" style="width:34px;height:30px;padding:0;border:0;background:none"></div></label>
    <div class="row"><label class="f" style="flex:1"><span>الماركة (اختياري)</span><input type="text" id="f_brand" value="${esc(draft.brand)}"></label>
    <label class="f" style="flex:1"><span>السعر (اختياري)</span><input type="number" id="f_price" value="${esc(draft.price)}" inputmode="decimal"></label></div>
    <div class="row"><label class="f" style="flex:1"><span>رابط المنتج (اختياري)</span><input type="url" id="f_link" value="${esc(draft.link)}"></label>
    <label class="f" style="width:90px"><span>العدد</span><input type="number" id="f_qty" min="1" value="${draft.qty || 1}"></label></div>
    <label class="f"><span>ملاحظات / معلومات القطعة</span><textarea id="f_notes" rows="2">${esc(draft.notes)}</textarea></label>
    <div class="row"><button class="btn" style="flex:1" data-act="saveItem">حفظ</button>${it ? `<button class="btn danger" data-act="delItem" data-id="${it.id}">حذف</button>` : ''}<button class="btn line" data-act="closeSheet">إلغاء</button></div>`);
  $('#f_file').onchange = async e => { const f = e.target.files[0]; if (!f) return; await setDraftImg(await fileToURL(f)); };
  $('#f_color').oninput = e => { draft.color = e.target.value; };
}
async function setDraftImg(url) {
  draft.raw = url; $('#f_prev').innerHTML = '<span class="muted">جاري المعالجة…</span>';
  try { draft.img = $('#f_enh').checked ? await studioize(url) : url; } catch { draft.img = url; }
  $('#f_prev').innerHTML = `<img src="${draft.img}" style="width:100%;max-height:220px;object-fit:contain;background:#efe6d6;border-radius:14px">`;
}
function readForm() {
  const v = id => $('#' + id).value;
  Object.assign(draft, { name: v('f_name').trim(), type: v('f_type'), cat: v('f_cat'), brand: v('f_brand').trim(), price: v('f_price'), link: v('f_link').trim(), qty: Math.max(1, +v('f_qty') || 1), notes: v('f_notes').trim() });
}
function itemDetail(id) {
  const i = item(id), w = wearInfo(id);
  const hist = S.wears.filter(x => x.items.includes(id)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  sheet(`<h2>${esc(i.name)}</h2>
    <div class="card" style="text-align:center">${i.img ? `<img src="${i.img}" style="max-width:100%;max-height:260px">` : `<div class="swatch" style="background:${i.color};width:120px;margin:auto"></div>`}</div>
    <div class="card"><div class="row wrap"><span class="pill">${TYPES[i.type]}</span><span class="pill">${CATS[i.cat]}</span>${i.brand ? `<span class="pill">${esc(i.brand)}</span>` : ''}${i.price ? `<span class="pill">${esc(i.price)} درهم</span>` : ''}<span class="pill">العدد ${i.qty || 1}</span></div>
      ${i.notes ? `<p class="muted">${esc(i.notes)}</p>` : ''}${i.link ? `<a href="${esc(i.link)}" target="_blank" rel="noopener" class="muted">رابط المنتج ↗</a>` : ''}
      <hr><div class="muted">لبسته ${w.count} ${w.count === 1 ? 'مرة' : 'مرات'} · ${w.last ? 'آخر مرة ' + fmt(w.last) : 'ما لبسته للحين'}</div>
      ${hist.length ? `<div class="muted" style="margin-top:6px">${hist.map(h => fmtShort(h.date)).join(' · ')}</div>` : ''}</div>
    <div class="row"><button class="btn" style="flex:1" data-act="editItem" data-id="${id}">تعديل</button><button class="btn ghost" data-act="useInStudio" data-id="${id}">جرّبه في الاستوديو</button><button class="btn line" data-act="closeSheet">إغلاق</button></div>`);
}

/* ========= اليوميات ========= */
let calM = new Date(), calSel = today();
function logView() {
  $('#topActions').innerHTML = `<button class="icon-btn" data-act="logWear" data-date="${calSel}" aria-label="سجل لبس">${ICONS.plus}</button>`;
  const y = calM.getFullYear(), m = calM.getMonth(), first = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate();
  const has = new Set(S.wears.map(w => w.date));
  const dn = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  let cells = dn.map(d => `<div class="h">${d}</div>`).join('') + '<div></div>'.repeat(first);
  for (let d = 1; d <= dim; d++) { const k = iso(new Date(y, m, d)); cells += `<button data-act="selDay" data-d="${k}" class="${has.has(k) ? 'has' : ''} ${k === today() ? 'today' : ''} ${k === calSel ? 'sel' : ''}">${d}</button>`; }
  const ws = S.wears.filter(w => w.date === calSel);
  $('#view').innerHTML = `<div class="card"><div class="row between" style="margin-bottom:8px">
    <button class="icon-btn" data-act="calNav" data-d="1">›</button><b>${calM.toLocaleDateString('ar-AE', { month: 'long', year: 'numeric' })}</b><button class="icon-btn" data-act="calNav" data-d="-1">‹</button></div>
    <div class="cal">${cells}</div></div>
    <div class="card"><div class="row between"><h3 style="margin:0">${fmt(calSel)}</h3><button class="btn sm" data-act="logWear" data-date="${calSel}">+ سجّل</button></div>
    ${ws.length ? ws.map(w => `<div style="margin-top:12px"><div class="look"><div class="minilook">${avatarSVG(lookSel({ items: w.items }), {}, { mini: 1 })}</div>
      <div class="grow" style="flex:1"><div class="muted">${w.items.length} قطع</div>${w.items.map(id => item(id)).filter(Boolean).map(i => `<span class="pill" style="display:inline-block;margin:2px">${esc(i.name)}</span>`).join('')}${w.note ? `<p class="muted" style="margin:6px 0 0">${esc(w.note)}</p>` : ''}</div>
      <button class="icon-btn" data-act="delWear" data-id="${w.id}" aria-label="حذف">${ico('<path d="M5 6h14M9 6V4h6v2M7 6l1 14h8l1-14"/>')}</button></div>
      ${w.photo ? `<img class="photo" src="${w.photo}" alt="">` : ''}</div>`).join('<hr>') : '<p class="muted">ما سجلت لبس في هذا اليوم.</p>'}</div>`;
}
let wearDraft = null;
function wearForm(date, ids, lookId) {
  wearDraft = { id: uid(), date, items: ids || [], photo: '', note: '', lookId: lookId || null };
  sheet(`<h2>سجّل لبس يوم</h2>
    <label class="f"><span>التاريخ</span><input type="date" id="w_date" value="${date}" max="${today()}"></label>
    <div class="card"><h3>القطع (${'<span id="w_n">' + wearDraft.items.length + '</span>'})</h3>
      ${S.looks.length ? `<div class="chips">${S.looks.map(l => `<button class="chip" data-act="wLook" data-id="${l.id}">${esc(l.name)}</button>`).join('')}</div>` : ''}
      <div id="w_items">${wearItemsHTML()}</div></div>
    <div class="card"><h3>صورتي بهذا اللوك (اختياري)</h3><label class="btn ghost sm" style="cursor:pointer;display:inline-block">اختر / صوّر<input type="file" id="w_photo" accept="image/*" hidden></label><div id="w_prev"></div></div>
    <label class="f"><span>ملاحظة</span><input type="text" id="w_note" placeholder="مناسبة، مكان…"></label>
    <div class="row"><button class="btn" style="flex:1" data-act="saveWear">حفظ</button><button class="btn line" data-act="closeSheet">إلغاء</button></div>`);
  $('#w_photo').onchange = async e => { const f = e.target.files[0]; if (!f) return; wearDraft.photo = await shrink(await fileToURL(f), 900); $('#w_prev').innerHTML = `<img class="photo" src="${wearDraft.photo}">`; };
}
function wearItemsHTML() {
  return `<div class="thumbs" style="flex-wrap:wrap">${S.items.filter(i => i.type !== 'under' || true).map(i => `<button class="th ${wearDraft.items.includes(i.id) ? 'on' : ''}" data-act="wToggle" data-id="${i.id}" title="${esc(i.name)}">${thumb(i)}</button>`).join('') || '<span class="muted">أضف قطعًا للخزانة أولاً</span>'}</div>`;
}
async function shrink(url, max) {
  const i = await loadImg(url), s = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas');
  c.width = i.width * s; c.height = i.height * s; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .82);
}

/* ========= الرحلات ========= */
function tripsView() {
  $('#topActions').innerHTML = `<button class="icon-btn" data-act="newTrip" aria-label="رحلة جديدة">${ICONS.plus}</button>`;
  $('#view').innerHTML = S.trips.length ? S.trips.map(t => {
    const sum = tripSummary(t);
    return `<button class="card" style="width:100%;text-align:start" data-act="openTrip" data-id="${t.id}"><div class="row between"><b>${esc(t.name)}</b><span class="pill">${sum.unique.length} قطعة</span></div>
      <div class="muted" style="margin-top:4px">${t.start ? fmtShort(t.start) : ''}${t.end ? ' ← ' + fmtShort(t.end) : ''} · ${t.looks.length} لوك</div></button>`;
  }).join('') : `<div class="empty">خطط لرحلتك: اختر لوكات كل يوم، وبيطلع لك ملخص بالقطع اللي تحتاج تاخذها.<br><button class="btn ghost" data-act="newTrip" style="margin-top:10px">رحلة جديدة</button></div>`;
}
function tripSummary(t) {
  const cnt = {}; t.looks.forEach(lid => { const l = S.looks.find(x => x.id === lid); if (l) l.items.forEach(id => cnt[id] = (cnt[id] || 0) + 1); });
  const unique = Object.keys(cnt).map(item).filter(Boolean);
  const byType = {}; unique.forEach(i => byType[i.type] = (byType[i.type] || 0) + 1);
  return { cnt, unique, byType, repeats: unique.filter(i => cnt[i.id] > 1) };
}
let tripDraft = null;
function tripForm(t) {
  const d = t || { id: uid(), name: '', start: today(), end: today(), looks: [] };
  const n = !t; tripDraft = d;
  sheet(`<h2>${n ? 'رحلة جديدة' : 'تعديل الرحلة'}</h2>
    <label class="f"><span>اسم الرحلة / الوجهة</span><input type="text" id="t_name" value="${esc(d.name)}" placeholder="مثال: لندن"></label>
    <div class="row"><label class="f" style="flex:1"><span>من</span><input type="date" id="t_s" value="${d.start}"></label><label class="f" style="flex:1"><span>إلى</span><input type="date" id="t_e" value="${d.end}"></label></div>
    <button class="btn block" data-act="saveTrip" data-id="${d.id}">حفظ</button>`);
}
function tripDetail(id) {
  const t = S.trips.find(x => x.id === id), s = tripSummary(t);
  const packed = i => !!S.packed[t.id + ':' + i.id];
  sheet(`<div class="row between"><h2 style="margin:0">${esc(t.name || 'رحلة')}</h2><button class="icon-btn" data-act="editTrip" data-id="${id}" aria-label="تعديل">${ICONS.more}</button></div>
    <div class="muted" style="margin:4px 0 12px">${t.start ? fmt(t.start) : ''}${t.end ? ' — ' + fmt(t.end) : ''}</div>
    <div class="card"><h3>اللوكات (${t.looks.length})</h3>
      <div class="thumbs">${t.looks.map((lid, ix) => { const l = S.looks.find(x => x.id === lid); return l ? `<div style="flex:none;text-align:center"><div class="minilook" style="width:62px;height:106px">${avatarSVG(lookSel(l), {}, { mini: 1 })}</div><button class="muted" data-act="rmTripLook" data-id="${id}" data-ix="${ix}">إزالة ✕</button></div>` : ''; }).join('')}
      <button class="th" style="height:106px;width:62px" data-act="tripAddLook" data-id="${id}">${ICONS.plus}</button></div>
      ${S.looks.length ? '' : '<p class="muted">احفظ لوكات من الاستوديو أولاً.</p>'}</div>
    ${s.unique.length ? `<div class="card"><h3>ملخص الحقيبة</h3>
      <div class="stat"><div><b>${s.unique.length}</b><small>قطعة إجمالاً</small></div><div><b>${t.looks.length}</b><small>لوك</small></div><div><b>${s.repeats.length}</b><small>قطع مكررة بين اللوكات</small></div></div>
      <div class="row wrap" style="margin-top:10px">${Object.entries(s.byType).map(([k, v]) => `<span class="pill">${TYPES[k].split(' ')[0]} ${v}</span>`).join('')}</div></div>
      <div class="card"><h3>قائمة التجهيز</h3>${s.unique.map(i => `<label class="check ${packed(i) ? 'done' : ''}"><input type="checkbox" data-act="pack" data-k="${t.id}:${i.id}" ${packed(i) ? 'checked' : ''}><span>${esc(i.name)} <small class="muted">· ${TYPES[i.type].split(' ')[0]}${s.cnt[i.id] > 1 ? ' · في ' + s.cnt[i.id] + ' لوكات' : ''}</small></span></label>`).join('')}</div>` : ''}
    <div class="row"><button class="btn danger" data-act="delTrip" data-id="${id}">حذف الرحلة</button><button class="btn line" style="flex:1" data-act="closeSheet">إغلاق</button></div>`);
}

/* ========= الملخص ========= */
function statsView() {
  const tot = S.items.reduce((a, i) => a + (+i.qty || 1), 0), val = S.items.reduce((a, i) => a + (+i.price || 0) * (+i.qty || 1), 0);
  const infos = S.items.map(i => ({ i, ...wearInfo(i.id) }));
  const t0 = today();
  const idle = infos.map(x => ({ ...x, days: x.last ? daysBetween(x.last, t0) : null })).filter(x => x.days === null || x.days >= 30).sort((a, b) => (b.days ?? 1e9) - (a.days ?? 1e9));
  const top = [...infos].filter(x => x.count).sort((a, b) => b.count - a.count).slice(0, 5);
  const row = (x, right) => `<div class="li"><div class="th">${thumb(x.i)}</div><div class="grow"><b>${esc(x.i.name)}</b><small class="muted">${CATS[x.i.cat]}</small></div>${right}</div>`;
  $('#view').innerHTML = `
    <div class="card"><div class="stat"><div><b>${tot}</b><small>إجمالي القطع</small></div><div><b>${S.wears.length}</b><small>أيام مسجّلة</small></div><div><b>${val ? Math.round(val) : '—'}</b><small>قيمة الخزانة</small></div></div></div>
    <div class="card"><h3>حسب التصنيف</h3>${Object.entries(CATS).map(([k, v]) => {
    const its = S.items.filter(i => i.cat === k), q = its.reduce((a, i) => a + (+i.qty || 1), 0), dup = its.filter(i => i.qty > 1).length;
    return `<div class="li"><div class="grow"><b>${v}</b></div><span class="pill">${its.length} صنف</span><span class="pill">${q} قطعة</span>${dup ? `<span class="pill warn">${dup} مكرر</span>` : ''}</div>`;
  }).join('')}</div>
    <div class="card"><h3>ما لبستها من زمان (٣٠ يوم+)</h3><div class="list">${idle.length ? idle.map(x => row(x, `<span class="pill ${x.days === null ? 'warn' : ''}">${x.days === null ? 'ما لبستها' : 'قبل ' + x.days + ' يوم'}</span>`)).join('') : '<p class="muted">كل قطعك مستخدمة مؤخراً.</p>'}</div></div>
    <div class="card"><h3>الأكثر لبساً</h3><div class="list">${top.length ? top.map(x => row(x, `<span class="pill">${x.count} ${x.count === 1 ? 'مرة' : 'مرات'}</span>`)).join('') : '<p class="muted">سجّل لبسك اليومي لتظهر الإحصائيات.</p>'}</div></div>
    <div class="card"><h3>كل القطع وعدد مرات لبسها</h3><div class="list">${infos.sort((a, b) => b.count - a.count).map(x => row(x, `<span class="pill">${x.count}×</span>`)).join('') || '<p class="muted">لا توجد قطع.</p>'}</div></div>
    <div class="card"><h3>بياناتي</h3><div class="row wrap"><button class="btn sm line" data-act="exportData">تصدير نسخة احتياطية</button><label class="btn sm line" style="cursor:pointer">استيراد<input type="file" id="imp" accept="application/json" hidden></label></div></div>`;
  $('#imp').onchange = async e => { try { const j = JSON.parse(await e.target.files[0].text()); S = { ...S, ...j }; save(); toast('تم الاستيراد'); render(); } catch { toast('ملف غير صالح'); } };
}

/* ========= الأفاتار: التعديل ========= */
function avatarForm() {
  const A = S.avatar;
  const opts = (k, o) => Object.entries(o).map(([v, l]) => `<button class="chip ${A[k] === v ? 'on' : ''}" data-act="av" data-k="${k}" data-v="${v}">${l}</button>`).join('');
  const sw = (k, arr) => `<div class="colors">${arr.map(c => `<button data-act="av" data-k="${k}" data-v="${c}" class="${A[k] === c ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>`;
  sheet(`<h2>مودلي</h2><div class="stage" style="margin-bottom:14px">${avatarSVG(sel, ov)}</div>
    <label class="f"><span>لون البشرة</span>${sw('skin', SKINS)}</label>
    <label class="f"><span>الجسم</span><div class="chips">${opts('build', BUILDS)}</div></label>
    <label class="f"><span>الشعر</span><div class="chips">${opts('hair', HAIRS)}</div></label>
    <label class="f"><span>لون الشعر</span>${sw('hairColor', HAIRC)}</label>
    <button class="btn block" data-act="closeSheet">تم</button>`);
}

/* ========= الإجراءات ========= */
const ACT = {
  closeSheet: closeSheet,
  studioCat: d => { studioCat = d.c; studioView(); },
  closetCat: d => { closetCat = d.c; closetView(); },
  pick(d) {
    const s = d.slot;
    if (s === 'acc') { if (!d.id) sel.acc = []; else sel.acc = sel.acc.includes(d.id) ? sel.acc.filter(x => x !== d.id) : [...sel.acc, d.id]; }
    else { sel[s] = d.id || null; delete ov[s]; }
    studioView();
  },
  ovc: d => { ov[d.slot] = d.c; studioView(); },
  clearLook: () => { sel = { outer: null, top: null, base: null, bottom: null, shoes: null, acc: [] }; ov = {}; studioView(); },
  saveLook() {
    const ids = selIds(); if (!ids.length) return toast('اختر قطعة واحدة على الأقل');
    const name = prompt('اسم اللوك:', 'لوك ' + (S.looks.length + 1)); if (!name) return;
    S.looks.push({ id: uid(), name, items: ids }); save(); toast('تم حفظ اللوك'); studioView();
  },
  loadLook: d => { const l = S.looks.find(x => x.id === d.id); sel = lookSel(l); ov = {}; studioView(); },
  wearToday() { const ids = selIds(); if (!ids.length) return toast('ركّب لوك أولاً'); wearForm(today(), ids); },
  avatarEdit: avatarForm,
  av(d) { S.avatar[d.k] = d.v; save(); avatarForm(); },
  addItem(d) { itemForm(null); if (d.type) { draft.type = d.type; $('#f_type').value = d.type; } },
  viewItem: d => itemDetail(d.id),
  editItem: d => itemForm(item(d.id)),
  useInStudio(d) { const i = item(d.id); closeSheet(); if (i.type === 'acc') sel.acc = [...new Set([...sel.acc, i.id])]; else if (sel[i.type] !== undefined) sel[i.type] = i.id; go('studio'); },
  setColor(d, el) { draft.color = d.c; $('#f_color').value = d.c; document.querySelectorAll('[data-act=setColor]').forEach(b => b.classList.toggle('on', b === el)); },
  async fetchUrl() {
    const u = $('#f_url').value.trim(); if (!u) return toast('الصق رابط الصورة');
    draft.link = draft.link || u; $('#f_link').value = draft.link;
    const data = await fetchImageURL(u);
    if (data) await setDraftImg(data); else toast('الموقع يمنع جلب الصورة. نزّلها وارفعها يدوياً');
  },
  saveItem() {
    readForm(); if (!draft.name) return toast('اكتب اسم القطعة');
    const ix = S.items.findIndex(i => i.id === draft.id); if (ix >= 0) S.items[ix] = draft; else S.items.push(draft);
    save(); closeSheet(); toast('تم الحفظ'); render();
  },
  delItem(d) { if (!confirm('حذف هذه القطعة؟')) return; S.items = S.items.filter(i => i.id !== d.id); S.looks.forEach(l => l.items = l.items.filter(x => x !== d.id)); S.wears.forEach(w => w.items = w.items.filter(x => x !== d.id)); save(); closeSheet(); render(); },
  selDay: d => { calSel = d.d; logView(); },
  calNav: d => { calM = new Date(calM.getFullYear(), calM.getMonth() + (+d.d), 1); logView(); },
  logWear: d => wearForm(d.date || today(), []),
  wToggle(d) { const a = wearDraft.items, ix = a.indexOf(d.id); ix >= 0 ? a.splice(ix, 1) : a.push(d.id); $('#w_items').innerHTML = wearItemsHTML(); $('#w_n').textContent = a.length; },
  wLook(d) { const l = S.looks.find(x => x.id === d.id); wearDraft.items = [...l.items]; $('#w_items').innerHTML = wearItemsHTML(); $('#w_n').textContent = wearDraft.items.length; },
  saveWear() {
    if (!wearDraft.items.length) return toast('اختر القطع التي لبستها');
    wearDraft.date = $('#w_date').value || today(); wearDraft.note = $('#w_note').value.trim();
    S.wears.push(wearDraft); calSel = wearDraft.date; calM = new Date(calSel + 'T12:00:00'); save(); closeSheet(); toast('تم تسجيل اللبس'); go('log');
  },
  delWear(d) { if (!confirm('حذف هذا السجل؟')) return; S.wears = S.wears.filter(w => w.id !== d.id); save(); logView(); },
  newTrip: () => tripForm(null),
  openTrip: d => tripDetail(d.id),
  editTrip: d => tripForm(S.trips.find(t => t.id === d.id)),
  saveTrip(d) { let t = S.trips.find(x => x.id === d.id); if (!t) { t = tripDraft; S.trips.push(t); } t.name = $('#t_name').value.trim() || 'رحلة'; t.start = $('#t_s').value; t.end = $('#t_e').value; save(); tripDetail(t.id); tripsView(); },
  tripAddLook(d) {
    const t = S.trips.find(x => x.id === d.id); if (!S.looks.length) return toast('احفظ لوكات من الاستوديو أولاً');
    sheet(`<h2>أضف لوك للرحلة</h2><div class="thumbs" style="flex-wrap:wrap;gap:12px">${S.looks.map(l => `<button style="text-align:center" data-act="tripPick" data-id="${t.id}" data-l="${l.id}"><div class="minilook" style="width:70px;height:120px">${avatarSVG(lookSel(l), {}, { mini: 1 })}</div><small class="muted">${esc(l.name)}</small></button>`).join('')}</div>`);
  },
  tripPick(d) { S.trips.find(x => x.id === d.id).looks.push(d.l); save(); tripDetail(d.id); tripsView(); },
  rmTripLook(d) { S.trips.find(x => x.id === d.id).looks.splice(+d.ix, 1); save(); tripDetail(d.id); tripsView(); },
  delTrip(d) { if (!confirm('حذف الرحلة؟')) return; S.trips = S.trips.filter(t => t.id !== d.id); save(); closeSheet(); tripsView(); },
  pack(d, el) { S.packed[d.k] = el.checked; save(); el.closest('.check').classList.toggle('done', el.checked); },
  exportData() {
    const b = new Blob([JSON.stringify(S)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'wardrobe-backup-' + today() + '.json'; a.click();
  },
  demo() {
    const mk = (name, type, cat, color, extra = {}) => ({ id: uid(), name, type, cat, color, brand: '', price: '', link: '', notes: '', qty: 1, img: '', added: today(), ...extra });
    const I = [mk('جاكيت جلد بني', 'outer', 'winter', '#5b4636', { brand: 'Zara', price: 450 }), mk('معطف كاميل', 'outer', 'winter', '#b89f7d'),
    mk('قميص أبيض', 'top', 'formal', '#ffffff'), mk('قميص كتان بيج', 'top', 'summer', '#d8c8ad'), mk('تيشيرت أسود', 'top', 'casual', '#2f2a26', { qty: 3 }),
    mk('فانيلة بيضاء', 'base', 'underwear', '#f4efe6', { qty: 5 }), mk('فانيلة رمادية', 'base', 'casual', '#9aa6b2'),
    mk('جينز كحلي', 'bottom', 'casual', '#1f2f4a'), mk('تشينو بيج', 'bottom', 'casual', '#d8c8ad'), mk('شورت رياضي', 'bottom', 'sport', '#2f2a26'),
    mk('جزمة رياضية', 'shoes', 'sport', '#ffffff'), mk('حذاء جلد', 'shoes', 'formal', '#5b4636'),
    mk('قميص المنتخب', 'top', 'football', '#a85d4f'), mk('سروال داخلي', 'under', 'underwear', '#2f2a26', { qty: 8 })];
    S.items.push(...I); save(); toast('تمت إضافة بيانات تجريبية'); render();
  }
};

/* ========= تشغيل ========= */
(async function init() {
  try { await idb.open(); const s = await idb.get('state'); if (s) S = { ...S, ...s, avatar: { ...S.avatar, ...(s.avatar || {}) } }; } catch (e) { console.warn('تخزين غير متاح', e); }
  renderTabs(); render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();
