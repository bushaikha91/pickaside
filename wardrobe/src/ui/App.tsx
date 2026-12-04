import { useData, useUI, ui, type Tab } from '../store';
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

const TABS: [Tab, string][] = [['studio', 'الاستوديو'], ['closet', 'الخزانة'], ['log', 'يومياتي'], ['trips', 'الرحلات'], ['stats', 'ملخص']];
export function App() {
  const ready = useData(d => d.ready); const tab = useUI(s => s.tab); const sh = useUI(s => s.sheet);
  if (!ready) return <Splash />;
  const V = { studio: Studio, closet: Closet, log: Log, trips: Trips, stats: Stats }[tab];
  return <>
    <Boundary key={tab}><V /></Boundary>
    <nav className="tabs" aria-label="التنقل الرئيسي">{TABS.map(([k, l]) => <button key={k} className={k === tab ? 'on' : ''} aria-current={k === tab ? 'page' : undefined} onClick={() => { ui({ tab: k }); scrollTo(0, 0); }}><Icon n={k} /><span>{l}</span></button>)}</nav>
    <Boundary sheet key={sh ? sh.k : 'none'}>
      {sh?.k === 'item' && <ItemForm id={sh.id} type={sh.type} />}
      {sh?.k === 'itemView' && <ItemView id={sh.id} />}
      {sh?.k === 'wear' && <WearForm date={sh.date} ids={sh.ids} />}
      {sh?.k === 'trip' && <TripForm id={sh.id} />}
      {sh?.k === 'tripView' && <TripView id={sh.id} />}
      {sh?.k === 'tripPickLook' && <TripPickLook id={sh.id} />}
      {sh?.k === 'avatar' && <AvatarSheet />}
    </Boundary>
    <Dialog /><Toast /><Welcome />
  </>;
}
