import { useEffect, useState } from 'react';
import { Sheet, Icon, useS } from '../common';
import { closeSheet, ui, toast, useAuth, setGuest, type ShareWhat } from '../../store';
import { platform } from '../../platform';
import { buildItemShare, buildLookShare, buildSetShare, buildWearShare, type Built } from '../../core/share';
import type { Profile } from '../../platform/ports';
import { useT } from '../i18n';

function build(s: ReturnType<typeof useS>, w: ShareWhat, note: string): Built | null {
  switch (w.kind) {
    case 'item': return buildItemShare(s, w.id, note);
    case 'set': return buildSetShare(s, w.id, note);
    case 'look': return buildLookShare(s, w.ids, w.title, note);
    case 'wear': { const x = s.wears.find(y => y.id === w.id); return x ? buildWearShare(s, x, note) : null; }
  }
}
export function ShareSheet({ what }: { what: ShareWhat }) {
  const { t } = useT(); const s = useS(); const me = useAuth(a => a.me);
  const [friends, setFriends] = useState<Profile[] | null>(null); const [pick, setPick] = useState<string[]>([]); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (me) void platform.backend.social.friends().then(f => setFriends(f.friends)).catch(() => setFriends([])); }, [me]);
  if (!me) return <Sheet><h2>{t('shareTitle')}</h2><p className="muted">{t('signInToSeeBody')}</p>
    <button className="btn block" onClick={() => { void setGuest(false); closeSheet(); }}>{t('signIn')}</button></Sheet>;
  const send = async () => {
    if (!pick.length) return toast(t('pickFriend')); const b = build(s, what, note.trim()); if (!b) return; setBusy(true);
    try {
      const uploads = (await Promise.all(b.uploads.map(async u => { const url = platform.images.url(u.imageId); if (!url) return null; try { return { key: u.key, blob: await (await fetch(url)).blob() }; } catch { return null; } }))).filter((x): x is { key: string; blob: Blob } => !!x);
      const err = await platform.backend.social.share(b.payload, uploads, pick);
      if (err) toast(t(err === 'not_friends' ? 'shareNoFriends' : 'shareFail')); else { toast(t('shareSent')); closeSheet(); }
    } catch { toast(t('shareFail')); } finally { setBusy(false); }
  };
  return <Sheet><h2>{t('shareTitle')}</h2>
    {friends === null ? <p className="muted">{t('working')}</p> : friends.length === 0
      ? <div className="card"><p className="muted" style={{ marginTop: 0 }}>{t('shareNoFriends')}</p><button className="btn ghost" onClick={() => { closeSheet(); ui({ tab: 'friends' }); }}>{t('goFriends')}</button></div>
      : <div className="card"><h3>{t('shareTo')}</h3>{friends.map(f => <label key={f.id} className="check"><input type="checkbox" checked={pick.includes(f.id)} onChange={e => setPick(p => e.target.checked ? [...p, f.id] : p.filter(x => x !== f.id))} /><span>@{f.username}</span></label>)}</div>}
    <label className="f"><span>{t('shareNote')}</span><input type="text" maxLength={200} value={note} onChange={e => setNote(e.target.value)} /></label>
    <div className="row wrap"><button className="btn" style={{ flex: 1 }} disabled={busy || !friends?.length} onClick={send}><Icon n="share" />{busy ? t('working') : t('sendShare')}</button><button className="btn line" onClick={closeSheet}>{t('cancel')}</button></div></Sheet>;
}
