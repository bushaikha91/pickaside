import { useCallback, useEffect, useRef, useState } from 'react';
import { useData, useAuth, setGuest, toast, ask, ui } from '../../store';
import { Empty, Icon, Sec } from '../common';
import { platform } from '../../platform';
import { importShared, type SharedItem } from '../../core/share';
import type { Friends as F, Inbox, Profile } from '../../platform/ports';
import { fmtShort } from '../fmt';
import { useT } from '../i18n';

const RemoteImg = ({ shareId, path }: { shareId: string; path?: string }) => {
  const [u, setU] = useState<string | null>(null);
  useEffect(() => { let on = true; if (path) void platform.backend.social.imageUrl(shareId, path).then(x => on && setU(x)); return () => { on = false; }; }, [shareId, path]);
  return u ? <img src={u} alt="" /> : null;
};
const Thumbs = ({ e }: { e: Inbox }) => {
  const imgs = [...e.payload.items.map((i: SharedItem) => i.images[0]?.path), e.payload.photoPath].filter((x): x is string => !!x).slice(0, 4);
  const sw = e.payload.items.filter(i => !i.images.length).slice(0, 4);
  return <div className="thumbs" style={{ marginTop: 'var(--sp-2)' }}>{imgs.map(p => <span key={p} className="th"><RemoteImg shareId={e.id} path={p} /></span>)}{!imgs.length && sw.map((i, k) => <span key={k} className="th"><i style={{ background: i.color }} /></span>)}</div>;
};

export function Friends() {
  const { t } = useT(); const me = useAuth(a => a.me); const set = useData(d => d.set);
  const [f, setF] = useState<F>({ friends: [], incoming: [], outgoing: [] }); const [inbox, setInbox] = useState<Inbox[]>([]); const [loaded, setLoaded] = useState(false);
  const [q, setQ] = useState(''); const [found, setFound] = useState<Profile[] | null>(null); const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const refresh = useCallback(async () => { try { const [a, b] = await Promise.all([platform.backend.social.friends(), platform.backend.social.inbox()]); setF(a); setInbox(b); } finally { setLoaded(true); } }, []);
  useEffect(() => { if (me) void refresh(); }, [me, refresh]);
  useEffect(() => { clearTimeout(timer.current); if (q.trim().length < 2) { setFound(null); return; } timer.current = setTimeout(() => void platform.backend.social.search(q).then(setFound).catch(() => setFound([])), 300); }, [q]);
  if (!me) return <><header className="top"><h1>{t('friendsTitle')}</h1></header><main>
    <Empty icon="friends" title={t('signInToSee')} action={<button className="btn" onClick={() => void setGuest(false)}>{t('signIn')}</button>}>{t('signInToSeeBody')}</Empty></main></>;
  const known = new Set([...f.friends, ...f.incoming, ...f.outgoing].map(p => p.id));
  const add = async (p: Profile) => { const e = await platform.backend.social.request(p.id); toast(e === null ? t('reqSent') : e === 'duplicate' ? t('reqDup') : t('err.network')); await refresh(); };
  const remove = async (p: Profile) => { if (await ask({ title: t('removeFriendQ', { u: p.username }), confirm: t('removeFriend'), danger: true })) { await platform.backend.social.removeFriend(p.id); await refresh(); } };
  const take = async (e: Inbox) => {
    const map = new Map<string, string>(); const paths = [...new Set(e.payload.items.flatMap(i => i.images.map(im => im.path)).filter((x): x is string => !!x))];
    await Promise.all(paths.map(async p => { const url = await platform.backend.social.imageUrl(e.id, p); const blob = url ? await platform.fetchImage(url) : null; if (blob) map.set(p, await platform.images.put(blob)); }));
    set(st => importShared(st, e.payload, p => map.get(p)).state); await platform.backend.social.dismiss(e.id); toast(t('addedToCloset')); await refresh(); ui({ tab: 'closet' });
  };
  const row = (p: Profile, right: React.ReactNode) => <div className="li" key={p.id}><div className="grow"><b>@{p.username}</b></div>{right}</div>;
  return <><header className="top"><h1>{t('friendsTitle')}</h1></header><main>
    <section><Sec end={inbox.length || undefined}>{t('inboxTitle')}</Sec>
      {inbox.length === 0 ? <p className="empty-inline">{loaded ? t('inboxEmpty') : t('working')}</p> : inbox.map(e => <div className="card" key={e.id}>
        <div className="row between"><b>{e.payload.title || t('kind.' + e.payload.kind)}</b><span className="pill">{t('kind.' + e.payload.kind)}</span></div>
        <div className="muted">{t('fromUser', { u: e.from.username })} · {fmtShort(e.createdAt.slice(0, 10))}</div>
        {e.payload.note && <p style={{ margin: 'var(--sp-2) 0 0' }}>{e.payload.note}</p>}<Thumbs e={e} />
        <div className="row wrap" style={{ marginTop: 'var(--sp-3)' }}>{e.payload.items.length > 0 && <button className="btn sm" onClick={() => void take(e)}>{t('addToCloset')}</button>}<button className="btn sm line" onClick={async () => { await platform.backend.social.dismiss(e.id); await refresh(); }}>{t('dismissShare')}</button></div></div>)}</section>
    {f.incoming.length > 0 && <section><Sec>{t('requestsTitle')}</Sec><div className="card">{f.incoming.map(p => row(p, <div className="row"><button className="btn sm" onClick={async () => { await platform.backend.social.respond(p.id, true); await refresh(); }}>{t('accept')}</button><button className="btn sm line" onClick={async () => { await platform.backend.social.respond(p.id, false); await refresh(); }}>{t('decline')}</button></div>))}</div></section>}
    <section><Sec>{t('addFriend')}</Sec>
      <div className="search"><Icon n="search" /><input type="text" dir="ltr" autoCapitalize="none" aria-label={t('searchUser')} placeholder={t('searchUser')} value={q} onChange={e => setQ(e.target.value)} /></div>
      {found && <div className="card">{found.length === 0 ? <p className="empty-inline">{t('noUsers')}</p> : found.map(p => row(p, known.has(p.id) ? <span className="pill">{f.outgoing.some(o => o.id === p.id) ? t('pending') : '✓'}</span> : <button className="btn sm" onClick={() => void add(p)}>{t('sendReq')}</button>))}</div>}
      {f.outgoing.length > 0 && <div className="muted" style={{ marginBottom: 'var(--sp-3)' }}>{t('pending')}: {f.outgoing.map(p => '@' + p.username).join('، ')}</div>}</section>
    <section><Sec end={f.friends.length || undefined}>{t('myFriends')}</Sec><div className="card">{f.friends.length === 0 ? <p className="empty-inline">{t('noFriends')}</p> : f.friends.map(p => row(p, <button className="btn sm line" onClick={() => void remove(p)}>{t('removeFriend')}</button>))}</div></section>
  </main></>;
}
