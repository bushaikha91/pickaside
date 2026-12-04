/**
 * سيرفر تجريبي محلي (localStorage) لتجربة تسجيل الدخول والأصدقاء والمشاركة بدون سيرفر حقيقي.
 * يدعم عدة حسابات في نفس المتصفح. للتطوير والاختبار فقط (VITE_BACKEND=demo).
 */
import type { AuthResult, AuthService, Backend, Friends, Inbox, Profile, SocialError, SocialService } from '../ports';
import type { SharePayload } from '../../core/share';
import { uid } from '../../core/ids';

interface U { id: string; email: string; password: string; username: string }
interface Share { id: string; owner: string; payload: SharePayload; to: string[]; createdAt: string; blobs: Record<string, string> }
interface DB { users: U[]; fr: { a: string; b: string; status: 'pending' | 'accepted' }[]; shares: Share[]; session: string | null; guest: boolean }
const K = 'khz-fake-backend';
const load = (): DB => { try { return JSON.parse(localStorage.getItem(K) ?? '') as DB; } catch { return { users: [], fr: [], shares: [], session: null, guest: false }; } };
const save = (d: DB) => localStorage.setItem(K, JSON.stringify(d));
const prof = (u: U): Profile => ({ id: u.id, username: u.username, displayName: u.username });
const toDataURL = (b: Blob) => new Promise<string>(r => { const f = new FileReader(); f.onload = () => r(f.result as string); f.readAsDataURL(b); });

export function fakeBackend(): Backend {
  const subs = new Set<(p: Profile | null) => void>();
  const cur = (d = load()) => d.users.find(u => u.id === d.session) ?? null;
  const emit = () => { const u = cur(); subs.forEach(f => f(u ? prof(u) : null)); };
  const auth: AuthService = {
    async me() { const u = cur(); return u ? prof(u) : null; },
    onChange(cb) { subs.add(cb); return () => subs.delete(cb); },
    async signUp(email, password, username): Promise<AuthResult> {
      const d = load(), name = username.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(name)) return { ok: false, error: 'bad_username' };
      if (password.length < 8) return { ok: false, error: 'weak_password' };
      if (d.users.some(u => u.email === email.trim().toLowerCase())) return { ok: false, error: 'exists' };
      if (d.users.some(u => u.username === name)) return { ok: false, error: 'username_taken' };
      const u = { id: uid(), email: email.trim().toLowerCase(), password, username: name }; d.users.push(u); d.session = u.id; save(d); emit(); return { ok: true };
    },
    async signIn(email, password): Promise<AuthResult> {
      const d = load(), u = d.users.find(x => x.email === email.trim().toLowerCase() && x.password === password);
      if (!u) return { ok: false, error: 'invalid' }; d.session = u.id; save(d); emit(); return { ok: true };
    },
    async signOut() { const d = load(); d.session = null; save(d); emit(); },
    guest: () => load().guest, setGuest(v) { const d = load(); d.guest = v; save(d); emit(); }
  };
  const social: SocialService = {
    async search(q) { const d = load(), s = q.trim().toLowerCase(); return s.length < 2 ? [] : d.users.filter(u => u.id !== d.session && u.username.includes(s)).slice(0, 20).map(prof); },
    async friends(): Promise<Friends> {
      const d = load(), me = d.session, byId = (id: string) => prof(d.users.find(u => u.id === id)!); const out: Friends = { friends: [], incoming: [], outgoing: [] };
      for (const f of d.fr) { if (f.a !== me && f.b !== me) continue; const other = f.a === me ? f.b : f.a;
        if (f.status === 'accepted') out.friends.push(byId(other)); else (f.b === me ? out.incoming : out.outgoing).push(byId(other)); }
      return out;
    },
    async request(userId): Promise<SocialError | null> {
      const d = load(), me = d.session; if (!me) return 'network'; if (userId === me) return 'self'; if (!d.users.some(u => u.id === userId)) return 'not_found';
      if (d.fr.some(f => (f.a === me && f.b === userId) || (f.a === userId && f.b === me))) return 'duplicate';
      d.fr.push({ a: me, b: userId, status: 'pending' }); save(d); return null;
    },
    async respond(userId, accept) {
      const d = load(), me = d.session; const f = d.fr.find(x => x.a === userId && x.b === me); if (!f) return;
      if (accept) f.status = 'accepted'; else d.fr = d.fr.filter(x => x !== f); save(d);
    },
    async removeFriend(userId) { const d = load(), me = d.session; d.fr = d.fr.filter(f => !((f.a === me && f.b === userId) || (f.a === userId && f.b === me))); save(d); },
    async share(payload, uploads, toUserIds): Promise<SocialError | null> {
      const d = load(), me = d.session; if (!me) return 'network';
      const friends = new Set(d.fr.filter(f => f.status === 'accepted' && (f.a === me || f.b === me)).map(f => (f.a === me ? f.b : f.a)));
      if (!toUserIds.length || toUserIds.some(id => !friends.has(id))) return 'not_friends';
      const blobs: Record<string, string> = {}; for (const u of uploads) blobs[u.key] = await toDataURL(u.blob);
      const d2 = load(); d2.shares.push({ id: uid(), owner: me, payload, to: toUserIds, createdAt: new Date().toISOString(), blobs }); save(d2); return null;
    },
    async inbox(): Promise<Inbox[]> {
      const d = load(), me = d.session; return d.shares.filter(s => s.to.includes(me ?? '')).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(s => ({ id: s.id, from: prof(d.users.find(u => u.id === s.owner)!), createdAt: s.createdAt, payload: s.payload }));
    },
    async imageUrl(shareId, path) { return load().shares.find(s => s.id === shareId)?.blobs[path] ?? null; },
    async dismiss(shareId) { const d = load(), me = d.session ?? ''; const s = d.shares.find(x => x.id === shareId); if (s) s.to = s.to.filter(x => x !== me); save(d); }
  };
  return { kind: 'demo', auth, social };
}
