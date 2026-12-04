import { useEffect } from 'react';
import { useData, useUI, useAuth, backendOn, ui, type Tab } from '../store';
import { useT } from './i18n';
import { Icon, Toast, Dialog, Boundary, Splash } from './common';
import { Welcome } from './Welcome';
import { Studio } from './views/Studio';
import { Closet } from './views/Closet';
import { Log } from './views/Log';
import { Trips } from './views/Trips';
import { Stats } from './views/Stats';
import { ItemForm, ItemView } from './sheets/ItemSheets';
import { WearForm } from './sheets/WearForm';
import { TripForm, TripView, TripPickLook } from './sheets/TripSheets';
import { AvatarSheet } from './sheets/AvatarSheet';
import { CategorySheet } from './sheets/CategorySheet';
import { SetForm, SetView } from './sheets/SetSheets';
import { KindSheet } from './sheets/KindSheet';
import { ShareSheet } from './sheets/ShareSheet';
import { Friends } from './views/Friends';
import { LoginPage } from './LoginPage';

const BASE_TABS: Tab[] = ['studio', 'closet', 'log', 'trips', 'stats'];
export function App() {
  const { t, lang, rtl } = useT(); const ready = useData(d => d.ready); const tab = useUI(s => s.tab); const sh = useUI(s => s.sheet);
  useEffect(() => { const h = document.documentElement; h.lang = lang; h.dir = rtl ? 'rtl' : 'ltr'; document.title = t('appName'); }, [lang, rtl, t]);
  const auth = useAuth();
  if (!ready || !auth.ready) return <Splash />;
  if (backendOn() && !auth.me && !auth.guest) return <><LoginPage /><Toast /></>; // البوابة: حساب أو متابعة كضيف
  const TABS: Tab[] = backendOn() ? ['studio', 'closet', 'friends', 'log', 'trips', 'stats'] : BASE_TABS;
  const V = { studio: Studio, closet: Closet, log: Log, trips: Trips, stats: Stats, friends: Friends }[tab];
  return <>
    <Boundary key={tab}><V /></Boundary>
    <nav className="tabs" aria-label={t('tabsLabel')}>{TABS.map(k => <button key={k} className={k === tab ? 'on' : ''} aria-current={k === tab ? 'page' : undefined} onClick={() => { ui({ tab: k }); scrollTo(0, 0); }}><Icon n={k} /><span>{t('tab.' + k)}</span></button>)}</nav>
    <Boundary sheet key={sh ? sh.k : 'none'}>
      {sh?.k === 'item' && <ItemForm id={sh.id} type={sh.type} />}
      {sh?.k === 'itemView' && <ItemView id={sh.id} />}
      {sh?.k === 'wear' && <WearForm date={sh.date} ids={sh.ids} />}
      {sh?.k === 'trip' && <TripForm id={sh.id} />}
      {sh?.k === 'tripView' && <TripView id={sh.id} />}
      {sh?.k === 'tripPickLook' && <TripPickLook id={sh.id} />}
      {sh?.k === 'avatar' && <AvatarSheet />}
    {sh?.k === 'cats' && <CategorySheet />}
    {sh?.k === 'kinds' && <KindSheet />}
      {sh?.k === 'set' && <SetForm id={sh.id} />}
      {sh?.k === 'setView' && <SetView id={sh.id} />}
      {sh?.k === 'share' && <ShareSheet what={sh.what} />}
    </Boundary>
    <Dialog /><Toast /><Welcome />
  </>;
}
