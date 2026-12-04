/** القطع الفعلية: لكل Item عدد qty من القطع، كل واحدة بمعرّف دائم (أساس الوسوم والغسيل والموقع). */
import type { AppState, Piece, TagAssignment } from './types';
import { uid } from './ids';

export const piecesOf = (s: AppState, itemId: string): Piece[] => s.pieces.filter(p => p.itemId === itemId);

/** يطابق s.pieces مع s.items: يضيف الناقص، ويحذف الزائد (آخر القطع أولاً، وغير الموسومة قبل الموسومة)، ويزيل اليتيم. المعرّفات الموجودة تبقى كما هي. */
export function syncPieces(s: AppState): AppState {
  const ids = new Set(s.items.map(i => i.id)); const next: Piece[] = []; let changed = false;
  const byItem = new Map<string, Piece[]>();
  for (const p of s.pieces) { if (!ids.has(p.itemId)) { changed = true; continue; } (byItem.get(p.itemId) ?? byItem.set(p.itemId, []).get(p.itemId)!).push(p); }
  for (const it of s.items) {
    const want = Math.max(1, Math.floor(it.qty || 1)); let have = byItem.get(it.id) ?? [];
    if (have.length > want) { // اترك الموسومة ما أمكن
      changed = true; have = [...have].sort((a, b) => Number(b.tags.some(t => t.active)) - Number(a.tags.some(t => t.active))).slice(0, want);
    }
    while (have.length < want) { changed = true; have = [...have, { id: uid(), itemId: it.id, tags: [] }]; }
    next.push(...have);
  }
  return changed ? { ...s, pieces: next } : s;
}

export function cleanPieces(list: unknown[]): Piece[] {
  const seen = new Set<string>(), out: Piece[] = [];
  for (const p of list as Partial<Piece>[]) {
    if (!p || typeof p.id !== 'string' || !p.id || typeof p.itemId !== 'string' || seen.has(p.id)) continue;
    seen.add(p.id);
    out.push({ id: p.id, itemId: p.itemId, tags: Array.isArray(p.tags) ? p.tags.filter((t): t is TagAssignment => !!t && typeof t.id === 'string' && typeof t.identifier === 'string' && (t.tech === 'nfc' || t.tech === 'uhf')).map(t => ({ id: t.id, tech: t.tech, identifier: t.identifier, active: !!t.active, assignedAt: String(t.assignedAt ?? '') })) : [] });
  }
  return out;
}

export type TagCheck = 'ok' | 'duplicate' | 'noPiece';
/** يمنع ربط نفس المعرّف الإلكتروني بقطعتين فعليتين (الوسم النشط فقط). */
export const checkTag = (s: AppState, pieceId: string, identifier: string): TagCheck =>
  !s.pieces.some(p => p.id === pieceId) ? 'noPiece' : s.pieces.some(p => p.tags.some(t => t.active && t.identifier === identifier)) ? 'duplicate' : 'ok';

export const linkTag = (s: AppState, pieceId: string, tech: TagAssignment['tech'], identifier: string, at: string): AppState =>
  checkTag(s, pieceId, identifier) !== 'ok' ? s
    : { ...s, pieces: s.pieces.map(p => p.id === pieceId ? { ...p, tags: [...p.tags, { id: uid(), tech, identifier, active: true, assignedAt: at }] } : p) };

/** إلغاء الربط لا يحذف السجل (تاريخ الاستبدال يبقى)، بل يعطّل الوسم. */
export const unlinkTag = (s: AppState, tagId: string): AppState =>
  ({ ...s, pieces: s.pieces.map(p => ({ ...p, tags: p.tags.map(t => t.id === tagId ? { ...t, active: false } : t) })) });

/** استبدال وسم تالف: تعطيل القديم وربط الجديد بنفس القطعة (المعرّف الدائم للقطعة لا يتغير). */
export const replaceTag = (s: AppState, tagId: string, tech: TagAssignment['tech'], identifier: string, at: string): AppState => {
  const owner = s.pieces.find(p => p.tags.some(t => t.id === tagId)); if (!owner || checkTag(s, owner.id, identifier) !== 'ok') return s;
  return linkTag(unlinkTag(s, tagId), owner.id, tech, identifier, at);
};
