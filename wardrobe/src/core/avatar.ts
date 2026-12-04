/**
 * يولّد SVG كنص. لا يعتمد على DOM ولا React → يُعاد استخدامه في أي واجهة
 * (ويب، Capacitor، أو react-native-svg عبر تحويل النص/العناصر).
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
function garment(slot: Slot, color: string, imgUrl: string | undefined): string {
  const col = safe(color);
  if (imgUrl && BOX[slot]) { const [x, y, w, h] = BOX[slot]!; return `<image href="${imgUrl}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`; }
  const st = 'stroke="rgba(40,28,16,.28)" stroke-width="1" stroke-linejoin="round"', dk = shade(col, -.18);
  switch (slot) {
    case 'base': return `<g ${st}><path fill="${col}" d="M62 94 L86 91 Q100 110 114 91 L138 94 L146 128 L140 134 L140 242 L60 242 L60 134 L54 128Z"/></g><path d="M86 91 Q100 110 114 91" fill="none" stroke="${dk}" stroke-width="3"/>`;
    case 'top': return `<g ${st}><path fill="${col}" d="M62 94 L88 90 L100 120 L112 90 L138 94 L152 120 L146 226 L132 224 L134 140 L140 242 L60 242 L66 140 L68 224 L54 226 L48 120Z"/><path fill="${dk}" d="M88 90 L100 120 L90 100Z M112 90 L100 120 L110 100Z"/></g><path d="M100 120 L100 240" stroke="${dk}" stroke-width="1.4" stroke-dasharray="3 5" opacity=".7"/>`;
    case 'outer': return `<g ${st}><path fill="${col}" d="M60 90 L86 86 L92 94 L90 256 L56 256 L58 130 L42 124 L30 226 L12 222 L28 118Z"/><path fill="${col}" d="M140 90 L114 86 L108 94 L110 256 L144 256 L142 130 L158 124 L170 226 L188 222 L172 118Z"/><path fill="${dk}" d="M86 86 L92 94 L90 256 L86 256Z M114 86 L108 94 L110 256 L114 256Z"/></g>`;
    case 'bottom': return `<g ${st}><path fill="${col}" d="M62 224 L138 224 L142 252 L134 416 L106 416 L100 270 L94 416 L66 416 L58 252Z"/><rect x="62" y="224" width="76" height="9" fill="${dk}" rx="2"/></g>`;
    case 'shoes': return `<g ${st}><path fill="${col}" d="M62 414 L94 414 L98 436 Q100 446 88 446 L58 446 Q52 444 54 436Z"/><path fill="${col}" d="M106 414 L138 414 L146 436 Q148 444 142 446 L112 446 Q100 446 102 436Z"/></g>`;
    default: return '';
  }
}
export function avatarSvg(i: AvatarInput): string {
  const A = i.avatar, skin = safe(A.skin), sdk = shade(skin, -.12), hc = safe(A.hairColor);
  const sx = { slim: .92, regular: 1, broad: 1.1 }[A.build] ?? 1;
  const pick = (s: Slot) => { const it = i.items.get((i.selection as unknown as Record<string, string | null>)[s] ?? ''); return it ? { it, col: i.overrides?.[s] ?? it.color } : null; };
  const g = { outer: pick('outer'), top: pick('top'), base: pick('base'), bottom: pick('bottom'), shoes: pick('shoes') };
  const hairBack = A.hair === 'long' ? `<path d="M76 40 Q76 8 100 8 Q124 8 124 40 L130 110 Q100 120 70 110Z" fill="${hc}"/>` : A.hair === 'medium' ? `<path d="M77 40 Q77 8 100 8 Q123 8 123 40 L125 74 Q100 80 75 74Z" fill="${hc}"/>` : '';
  const hairFront = ({ none: '', buzz: `<path d="M78 38 Q78 14 100 14 Q122 14 122 38 Q100 26 78 38Z" fill="${hc}" opacity=".85"/>`,
    short: `<path d="M77 40 Q74 10 100 10 Q126 10 123 40 Q118 24 100 24 Q82 24 77 40Z" fill="${hc}"/>`,
    medium: `<path d="M76 44 Q72 8 100 8 Q128 8 124 44 Q116 22 100 22 Q84 22 76 44Z" fill="${hc}"/>`,
    long: `<path d="M76 46 Q72 8 100 8 Q128 8 124 46 Q114 22 100 22 Q86 22 76 46Z" fill="${hc}"/>` } as const)[A.hair] ?? '';
  const noTop = !g.top && !g.base && !g.outer, noBottom = !g.bottom;
  const body = `<ellipse cx="100" cy="452" rx="62" ry="7" fill="rgba(70,50,30,.14)"/>${hairBack}
    <path d="M44 100 Q34 160 36 214" stroke="${skin}" stroke-width="17" stroke-linecap="round" fill="none"/><path d="M156 100 Q166 160 164 214" stroke="${skin}" stroke-width="17" stroke-linecap="round" fill="none"/>
    <circle cx="36" cy="222" r="9" fill="${skin}"/><circle cx="164" cy="222" r="9" fill="${skin}"/>
    <rect x="66" y="228" width="31" height="190" rx="14" fill="${skin}"/><rect x="103" y="228" width="31" height="190" rx="14" fill="${skin}"/>
    <path d="M61 94 Q100 82 139 94 L142 232 L58 232Z" fill="${skin}"/><rect x="91" y="62" width="18" height="30" rx="7" fill="${sdk}"/>
    <ellipse cx="100" cy="42" rx="22" ry="26" fill="${skin}"/>${hairFront}
    <circle cx="91" cy="44" r="1.8" fill="#2b221b"/><circle cx="109" cy="44" r="1.8" fill="#2b221b"/><path d="M94 57 Q100 61 106 57" stroke="#9c6d5b" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    ${noTop ? '<g stroke="rgba(40,28,16,.2)"><path fill="#e7ddcc" d="M64 96 L86 92 Q100 108 114 92 L136 96 L140 236 L60 236Z"/></g>' : ''}
    ${noBottom ? '<path d="M60 226 L140 226 L142 262 L104 268 L100 252 L96 268 L58 262Z" fill="#d8cdb9" stroke="rgba(40,28,16,.2)"/>' : ''}
    ${!g.shoes ? `<ellipse cx="80" cy="428" rx="14" ry="8" fill="${skin}"/><ellipse cx="120" cy="428" rx="14" ry="8" fill="${skin}"/>` : ''}`;
  let layers = '';
  (['bottom', 'base', 'top', 'outer', 'shoes'] as const).forEach(s => { const x = g[s]; if (x) layers += garment(s, x.col, i.imageUrl(x.it.imageId)); });
  return `<svg viewBox="0 0 200 462" xmlns="http://www.w3.org/2000/svg"${i.mini ? '' : ' role="img" aria-label="المودل"'}><g transform="translate(100 0) scale(${sx} 1) translate(-100 0)">${body}${layers}</g></svg>`;
}
