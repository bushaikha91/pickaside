import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuthResult, AuthService, Backend, Friends, Inbox, Profile, SocialError, SocialService } from '../ports';
import type { SharePayload } from '../../core/share';

const GUEST = 'khz-guest';
type PRow = { id: string; username: string; display_name: string };
const prof = (r: PRow): Profile => ({ id: r.id, username: r.username, displayName: r.display_name || r.username });

export function supabaseBackend(url: string, anonKey: string): Backend {
  const sb: SupabaseClient = createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
  const profileOf = async (id: string): Promise<Profile | null> => {
    const { data } = await sb.from('profiles').select('id,username,display_name').eq('id', id).maybeSingle(); return data ? prof(data as PRow) : null;
  };
  const myId = async () => (await sb.auth.getSession()).data.session?.user.id ?? null;
  const map = (e: { message?: string; status?: number } | null): AuthResult => {
    const m = (e?.message ?? '').toLowerCase();
    if (m.includes('already') || m.includes('registered')) return { ok: false, error: 'exists' };
    if (m.includes('username') || m.includes('profiles_username')) return { ok: false, error: 'username_taken' };
    if (m.includes('password')) return { ok: false, error: 'weak_password' };
    if (m.includes('invalid login')) return { ok: false, error: 'invalid' };
    return { ok: false, error: 'network' };
  };
  const auth: AuthService = {
    async me() { const id = await myId(); return id ? profileOf(id) : null; },
    onChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, session) => { void (session ? profileOf(session.user.id) : Promise.resolve(null)).then(cb); });
      return () => data.subscription.unsubscribe();
    },
    async signUp(email, password, username): Promise<AuthResult> {
      const name = username.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(name)) return { ok: false, error: 'bad_username' };
      if (password.length < 8) return { ok: false, error: 'weak_password' };
      const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: { data: { username: name } } });
      if (error) return map(error);
      return data.session ? { ok: true } : { ok: false, error: 'confirm_email' }; // المشروع يطلب تأكيد الإيميل
    },
    async signIn(email, password): Promise<AuthResult> { const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password }); return error ? map(error) : { ok: true }; },
    async signOut() { await sb.auth.signOut(); },
    guest: () => localStorage.getItem(GUEST) === '1', setGuest(v) { v ? localStorage.setItem(GUEST, '1') : localStorage.removeItem(GUEST); }
  };
  const social: SocialService = {
    async search(q) {
      const s = q.trim().toLowerCase().replace(/[^a-z0-9_]/g, ''); if (s.length < 2) return [];
      const me = await myId(); const { data } = await sb.from('profiles').select('id,username,display_name').ilike('username', `${s}%`).neq('id', me ?? '').limit(20);
      return ((data ?? []) as PRow[]).map(prof);
    },
    async friends(): Promise<Friends> {
      const me = await myId(); const out: Friends = { friends: [], incoming: [], outgoing: [] }; if (!me) return out;
      const { data } = await sb.from('friendships').select('requester_id,addressee_id,status'); const rows = data ?? [];
      const ids = [...new Set(rows.flatMap(r => [r.requester_id, r.addressee_id]).filter(x => x !== me))];
      const { data: ps } = ids.length ? await sb.from('profiles').select('id,username,display_name').in('id', ids) : { data: [] };
      const byId = new Map(((ps ?? []) as PRow[]).map(p => [p.id, prof(p)]));
      for (const r of rows) { const other = byId.get(r.requester_id === me ? r.addressee_id : r.requester_id); if (!other) continue;
        if (r.status === 'accepted') out.friends.push(other); else (r.addressee_id === me ? out.incoming : out.outgoing).push(other); }
      return out;
    },
    async request(userId): Promise<SocialError | null> {
      const me = await myId(); if (!me) return 'network'; if (me === userId) return 'self';
      const { error } = await sb.from('friendships').insert({ requester_id: me, addressee_id: userId });
      if (!error) return null; return error.code === '23505' ? 'duplicate' : error.code === '23503' ? 'not_found' : 'network';
    },
    async respond(userId, accept) {
      const me = await myId(); if (!me) return;
      if (accept) await sb.from('friendships').update({ status: 'accepted' }).eq('requester_id', userId).eq('addressee_id', me);
      else await sb.from('friendships').delete().eq('requester_id', userId).eq('addressee_id', me);
    },
    async removeFriend(userId) { const me = await myId(); if (!me) return; await sb.from('friendships').delete().or(`and(requester_id.eq.${me},addressee_id.eq.${userId}),and(requester_id.eq.${userId},addressee_id.eq.${me})`); },
    async share(payload, uploads, toUserIds): Promise<SocialError | null> {
      if (!toUserIds.length) return 'not_friends';
      const { data: row, error } = await sb.from('shares').insert({ payload }).select('id').single(); if (error || !row) return 'network';
      const rollback = async () => { await sb.from('shares').delete().eq('id', row.id); return 'network' as const; };
      for (const u of uploads) { const { error: e } = await sb.storage.from('shares').upload(`${row.id}/${u.key}`, u.blob, { contentType: u.blob.type || 'image/png' }); if (e) return rollback(); }
      const { error: re } = await sb.from('share_recipients').insert(toUserIds.map(user_id => ({ share_id: row.id, user_id })));
      if (re) { await sb.from('shares').delete().eq('id', row.id); return re.code === '42501' ? 'not_friends' : 'network'; }
      return null;
    },
    async inbox(): Promise<Inbox[]> {
      const me = await myId(); if (!me) return [];
      const { data: rec } = await sb.from('share_recipients').select('share_id').eq('user_id', me); const ids = (rec ?? []).map(r => r.share_id); if (!ids.length) return [];
      const { data: sh } = await sb.from('shares').select('id,owner_id,payload,created_at').in('id', ids).order('created_at', { ascending: false });
      const owners = [...new Set((sh ?? []).map(s => s.owner_id))];
      const { data: ps } = await sb.from('profiles').select('id,username,display_name').in('id', owners); const byId = new Map(((ps ?? []) as PRow[]).map(p => [p.id, prof(p)]));
      return (sh ?? []).flatMap(s => { const from = byId.get(s.owner_id); return from ? [{ id: s.id, from, createdAt: s.created_at, payload: s.payload as SharePayload }] : []; });
    },
    async imageUrl(shareId, path) { const { data } = await sb.storage.from('shares').createSignedUrl(`${shareId}/${path}`, 3600); return data?.signedUrl ?? null; },
    async dismiss(shareId) { const me = await myId(); if (me) await sb.from('share_recipients').delete().eq('share_id', shareId).eq('user_id', me); }
  };
  return { kind: 'supabase', auth, social };
}
