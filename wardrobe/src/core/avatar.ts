/**
 * يولّد SVG كنص. لا يعتمد على DOM ولا React → يُعاد استخدامه في أي واجهة
 * (ويب، Capacitor، أو react-native-svg عبر تحويل النص/العناصر).
 *
 * الأسلوب (quiet luxury): مانيكان بدون ملامح، ألوان مسطحة، وتظليل خفيف بطبقات شفافة
 * (بلا gradients ولا ids، فلا تتعارض عدة نسخ من الـSVG في الصفحة نفسها).
 * أبعاد viewBox ثابتة 200×462، ومناطق BOX للصور ثابتة.
 * الصنف `gl` على مجموعات الملابس تستخدمه الواجهة لحركة «نزول القطعة».
 */
import type { Avatar, Item, Overrides, Selection, Slot } from './types';

export interface AvatarInput {
  avatar: Avatar; items: Map<string, Item>; selection: Selection; overrides?: Overrides;
  imageUrl: (id?: string | null) => string | undefined; mini?: boolean;
}
const HEX = /^#[0-9a-fA-F]{6}$/;
const safe = (c: string | undefined, fb = '#cccccc') => (c && HEX.test(c) ? c : fb);
export function shade(hex: string, a: number): string {
  const n = parseInt(safe(hex).slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(a < 0 ? v * (1 + a) : v + (255 - v) * a)));
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
}
const BOX: Partial<Record<Slot, [number, number, number, number]>> = {
  outer: [14, 84, 172, 176], top: [26, 88, 148, 150], base: [34, 92, 132, 146], bottom: [44, 214, 112, 204], shoes: [40, 404, 120, 50]
};
/* ألوان ثابتة من لوحة التطبيق (greige) + طبقات تظليل شفافة */
const SEAM = 'rgba(43,35,28,.30)', SH = 'rgba(43,35,28,.10)', SH2 = 'rgba(43,35,28,.18)', HI = 'rgba(255,255,255,.18)', FOLD = 'rgba(43,35,28,.07)';
const UNDER = '#e9dfcd', UNDER_SH = '#d8c8ad';

function garment(slot: Slot, color: string, imgUrl: string | undefined, cls: string): string {
  const col = safe(color);
  if (imgUrl && BOX[slot]) { const [x, y, w, h] = BOX[slot]!; return `<g${cls}><image href="${imgUrl}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/></g>`; }
  const st = `stroke="${SEAM}" stroke-width=".9" stroke-linejoin="round"`, dk = shade(col, -.2), lt = shade(col, .3);
  const hair = (d: string, c = SEAM, w = .8, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
  switch (slot) {
    case 'base': return `<g${cls}><g ${st}><path fill="${col}" d="M62 94 L86 91 Q100 112 114 91 L138 94 L146 128 L140 134 L140 242 Q100 246 60 242 L60 134 L54 128Z"/></g>
      <path d="M86 91 Q100 112 114 91 Q100 100 86 91Z" fill="${dk}"/><path d="M62 94 L86 91 Q80 108 66 116Z" fill="${HI}"/>
      <path d="M140 134 L140 242 Q128 244 118 245 Q126 190 124 140Z" fill="${SH}"/>${hair('M60 236 Q100 241 140 236', SEAM, .7)}${hair('M80 160 Q100 168 120 160', FOLD, 1.4)}</g>`;
    case 'top': return `<g${cls}><g ${st}><path fill="${col}" d="M62 94 L88 90 L100 120 L112 90 L138 94 L152 120 L146 226 L132 224 L134 140 L140 242 Q100 247 60 242 L66 140 L68 224 L54 226 L48 120Z"/></g>
      <path fill="${dk}" d="M88 90 L100 120 L90 100Z M112 90 L100 120 L110 100Z"/><path d="M88 90 L100 120 L112 90 L100 96Z" fill="${SH2}" opacity=".5"/>
      <path d="M62 94 L88 90 L84 104 L66 112Z" fill="${HI}"/><path d="M138 94 L152 120 L146 226 L132 224 L134 140Z" fill="${SH}"/>
      ${hair('M100 122 L100 242', lt, 1, ' stroke-dasharray="1 7"')}
      ${[142, 164, 186, 208, 230].map(y => `<circle cx="100" cy="${y}" r="1.7" fill="${lt}" stroke="${SEAM}" stroke-width=".6"/>`).join('')}
      ${hair('M66 140 Q70 190 68 224', SEAM, .6)}${hair('M134 140 Q130 190 132 224', SEAM, .6)}${hair('M60 238 Q100 243 140 238', SEAM, .7)}${hair('M84 170 Q100 176 116 170', FOLD, 1.6)}</g>`;
    case 'outer': return `<g${cls}><g ${st}><path fill="${col}" d="M60 90 L86 86 L92 94 L90 262 L56 262 L58 130 L42 124 L30 226 L12 222 L28 118Z"/><path fill="${col}" d="M140 90 L114 86 L108 94 L110 262 L144 262 L142 130 L158 124 L170 226 L188 222 L172 118Z"/></g>
      <path fill="${dk}" d="M86 86 L92 94 L90 262 L86 262Z M114 86 L108 94 L110 262 L114 262Z"/>
      <path d="M60 90 L86 86 L88 100 L64 108Z" fill="${HI}"/><path d="M140 90 L114 86 L112 100 L136 108Z" fill="${HI}"/>
      <path d="M12 222 L30 226 L28 238 L12 234Z M170 226 L188 222 L188 234 L172 238Z" fill="${dk}" stroke="${SEAM}" stroke-width=".6"/>
      ${hair('M64 210 L84 208', SEAM, .8)}${hair('M136 210 L116 208', SEAM, .8)}${hair('M58 256 L90 256', SEAM, .7)}${hair('M142 256 L110 256', SEAM, .7)}
      ${hair('M90 98 L90 258', lt, 1, ' stroke-dasharray="1 6"')}${hair('M110 98 L110 258', lt, 1, ' stroke-dasharray="1 6"')}</g>`;
    case 'bottom': return `<g${cls}><g ${st}><path fill="${col}" d="M62 224 L138 224 L142 252 L134 416 L106 416 L100 270 L94 416 L66 416 L58 252Z"/></g>
      <rect x="62" y="224" width="76" height="9" fill="${dk}" rx="2" stroke="${SEAM}" stroke-width=".6"/>
      <path d="M100 233 L100 270" stroke="${SEAM}" stroke-width=".8"/><path d="M100 233 Q108 250 104 262" fill="none" stroke="${SEAM}" stroke-width=".7"/>
      <path d="M62 236 Q74 246 78 262" fill="none" stroke="${SEAM}" stroke-width=".7"/><path d="M138 236 Q126 246 122 262" fill="none" stroke="${SEAM}" stroke-width=".7"/>
      <path d="M120 233 L134 416 L106 416 L100 270 Q116 262 120 233Z" fill="${SH}"/><path d="M62 233 L59 252 L66 416 L69 416 L64 252Z" fill="${HI}" opacity=".5"/>
      ${hair('M80 300 L81 410', FOLD, 1.6)}${hair('M120 300 L119 410', FOLD, 1.6)}
      <path d="M66 406 L94 406 L94 416 L66 416Z M106 406 L134 406 L134 416 L106 416Z" fill="${dk}" opacity=".55"/></g>`;
    case 'shoes': return `<g${cls}><g ${st}><path fill="${col}" d="M62 414 L94 414 L98 436 Q100 446 88 446 L58 446 Q52 444 54 436Z"/><path fill="${col}" d="M106 414 L138 414 L146 436 Q148 444 142 446 L112 446 Q100 446 102 436Z"/></g>
      <path d="M54 440 Q52 446 58 447 L88 447 Q99 447 98 440Z M146 440 Q148 446 142 447 L112 447 Q101 447 102 440Z" fill="${dk}" opacity=".7"/>
      <path d="M64 416 L92 416 L94 424 L62 424Z M108 416 L136 416 L138 424 L106 424Z" fill="${HI}"/>
      ${hair('M68 424 L88 424', SEAM, .6)}${hair('M112 424 L132 424', SEAM, .6)}</g>`;
    default: return '';
  }
}
export function avatarSvg(i: AvatarInput): string {
  const A = i.avatar, skin = safe(A.skin), sdk = shade(skin, -.12), sdd = shade(skin, -.24), hc = safe(A.hairColor);
  const sx = ({ slim: .92, regular: 1, broad: 1.1 }[A.build] ?? 1) * (A.gender === 'female' ? .93 : 1);
  const cls = i.mini ? '' : ' class="gl"';
  const pick = (s: Slot) => { const it = i.items.get((i.selection as unknown as Record<string, string | null>)[s] ?? ''); return it ? { it, col: i.overrides?.[s] ?? it.color } : null; };
  const g = { outer: pick('outer'), top: pick('top'), base: pick('base'), bottom: pick('bottom'), shoes: pick('shoes') };
  const hairBack = A.hair === 'long' ? `<path d="M76 40 Q76 8 100 8 Q124 8 124 40 L131 112 Q100 122 69 112Z" fill="${hc}"/><path d="M118 30 L126 108" stroke="rgba(0,0,0,.14)" stroke-width="5" fill="none"/>`
    : A.hair === 'medium' ? `<path d="M77 40 Q77 8 100 8 Q123 8 123 40 L126 76 Q100 82 74 76Z" fill="${hc}"/><path d="M118 30 L122 72" stroke="rgba(0,0,0,.14)" stroke-width="4" fill="none"/>` : '';
  const hairFront = ({ none: '', buzz: `<path d="M78 38 Q78 14 100 14 Q122 14 122 38 Q100 26 78 38Z" fill="${hc}" opacity=".85"/>`,
    short: `<path d="M77 40 Q74 10 100 10 Q126 10 123 40 Q118 24 100 24 Q82 24 77 40Z" fill="${hc}"/><path d="M84 17 Q100 9 112 15" stroke="rgba(255,255,255,.22)" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    medium: `<path d="M76 44 Q72 8 100 8 Q128 8 124 44 Q116 22 100 22 Q84 22 76 44Z" fill="${hc}"/><path d="M84 15 Q100 7 114 13" stroke="rgba(255,255,255,.22)" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    long: `<path d="M76 46 Q72 8 100 8 Q128 8 124 46 Q114 22 100 22 Q86 22 76 46Z" fill="${hc}"/><path d="M84 15 Q100 7 114 13" stroke="rgba(255,255,255,.22)" stroke-width="2" fill="none" stroke-linecap="round"/>` } as const)[A.hair] ?? '';
  const noTop = !g.top && !g.base && !g.outer, noBottom = !g.bottom;
  const o = !!g.outer; // الأكمام الواسعة للجاكيت تتبعها الأذرع حتى لا تنفصل عنها
  const armL = o ? 'M46 100 Q32 160 22 214' : 'M48 102 Q50 160 58 214', handL = o ? 21 : 58;
  const armR = o ? 'M154 100 Q168 160 178 214' : 'M152 102 Q150 160 142 214';
  const body = `<ellipse cx="100" cy="452" rx="64" ry="6.5" fill="rgba(70,50,30,.13)"/><ellipse cx="100" cy="452" rx="38" ry="3.5" fill="rgba(70,50,30,.12)"/>${hairBack}
    <path d="${armL}" stroke="${skin}" stroke-width="16" stroke-linecap="round" fill="none"/><path d="${armR}" stroke="${skin}" stroke-width="16" stroke-linecap="round" fill="none"/>
    <path d="${armR}" stroke="${SH}" stroke-width="7" stroke-linecap="round" fill="none" transform="translate(3 0)"/>
    <ellipse cx="${handL}" cy="225" rx="8" ry="11" fill="${skin}"/><ellipse cx="${200 - handL}" cy="225" rx="8" ry="11" fill="${sdk}"/>
    <path d="M66 228 L97 228 L95 404 Q94 418 80 418 Q68 418 67 404Z" fill="${skin}"/><path d="M103 228 L134 228 L133 404 Q132 418 120 418 Q106 418 105 404Z" fill="${sdk}"/>
    <path d="M61 94 Q100 82 139 94 Q144 160 136 200 L142 232 L58 232 L64 200 Q56 160 61 94Z" fill="${skin}"/><path d="M139 94 Q144 160 136 200 L142 232 L122 232 Q130 170 126 100Z" fill="${SH}"/>
    <path d="M91 62 L109 62 L110 90 Q100 98 90 90Z" fill="${sdk}"/><path d="M90 74 Q100 84 110 74 L110 80 Q100 90 90 80Z" fill="${sdd}" opacity=".55"/>
    <path d="M78 40 C78 22 88 15 100 15 C112 15 122 22 122 40 C122 55 113 69 100 69 C87 69 78 55 78 40Z" fill="${skin}"/>
    <path d="M122 40 C122 55 113 69 100 69 C108 62 113 50 112 30 C118 26 122 32 122 40Z" fill="${SH}"/>${hairFront}
    ${noTop ? `<g stroke="${SEAM}" stroke-width=".8"><path fill="${UNDER}" d="M64 96 L86 92 Q100 108 114 92 L136 96 L140 236 L60 236Z"/><path fill="${UNDER_SH}" opacity=".5" d="M122 100 L136 96 L140 236 L124 236Z" stroke="none"/></g>` : ''}
    ${noBottom ? `<path d="M60 226 L140 226 L142 262 L104 268 L100 252 L96 268 L58 262Z" fill="${UNDER}" stroke="${SEAM}" stroke-width=".8"/><path d="M60 226 L140 226 L141 233 L59 233Z" fill="${UNDER_SH}"/>` : ''}
    ${!g.shoes ? `<ellipse cx="80" cy="430" rx="14" ry="8" fill="${skin}"/><ellipse cx="120" cy="430" rx="14" ry="8" fill="${sdk}"/>` : ''}`;
  let layers = '';
  (['bottom', 'base', 'top', 'outer', 'shoes'] as const).forEach(s => { const x = g[s]; if (x) layers += garment(s, x.col, i.imageUrl(x.it.images[0]?.id), cls); });
  return `<svg viewBox="0 0 200 462" xmlns="http://www.w3.org/2000/svg"${i.mini ? '' : ' role="img" aria-label="المودل"'}><g transform="translate(100 0) scale(${sx} 1) translate(-100 0)">${body}${layers}</g></svg>`;
}
