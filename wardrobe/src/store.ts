import { create } from 'zustand';
import type { AppState, Category, Overrides, Selection } from './core/types';
import { emptySelection } from './core/selectors';
import { emptyState, migrate } from './core/migrate';
import { platform } from './platform';
import type { Profile } from './platform/ports';
import { todayISO } from './core/dates';
import { allImageIds } from './core/images';

/** حالة البيانات (تُحفَظ) */
export const useData = create<{ s: AppState; ready: boolean; set: (f: (s: AppState) => AppState) => void; replace: (s: AppState) => void }>((set, get) => ({
  s: emptyState(), ready: false,
  set: f => set({ s: f(get().s) }),
  replace: s => set({ s })
}));

let t: ReturnType<typeof setTimeout>;
useData.subscribe((st, prev) => { if (st.ready && st.s !== prev.s) { clearTimeout(t); t = setTimeout(() => void platform.repo.save(st.s), 250); } });

/** حالة الحساب. ready=false أثناء التحقق من الجلسة. guest = اختار المتابعة بدون حساب */
export const useAuth = create<{ me: Profile | null; guest: boolean; ready: boolean }>(() => ({ me: null, guest: platform.backend.auth.guest(), ready: false }));
export const backendOn = () => platform.backend.kind !== 'none';
export async function setGuest(v: boolean) { platform.backend.auth.setGuest(v); useAuth.setState({ guest: v }); }

export async function bootstrap() {
  const s = migrate(await platform.repo.load());
  await platform.images.init(allImageIds(s));
  useData.setState({ s, ready: true });
  const { auth } = platform.backend;
  useAuth.setState({ me: await auth.me().catch(() => null), guest: auth.guest(), ready: true });
  auth.onChange(me => useAuth.setState({ me, guest: auth.guest() }));
}

/** حالة الواجهة (لا تُحفَظ) */
export type Tab = 'studio' | 'closet' | 'log' | 'trips' | 'stats' | 'friends';
export type SheetState =
  | { k: 'item'; id?: string; type?: string } | { k: 'itemView'; id: string } | { k: 'wear'; date: string; ids: string[] }
  | { k: 'trip'; id?: string } | { k: 'tripView'; id: string } | { k: 'tripPickLook'; id: string } | { k: 'avatar' } | { k: 'cats' } | { k: 'kinds' } | { k: 'set'; id?: string } | { k: 'setView'; id: string } | { k: 'share'; what: ShareWhat } | null;
export type ShareWhat = { kind: 'item' | 'set' | 'wear'; id: string } | { kind: 'look'; ids: string[]; title: string };
export interface DialogState { title: string; input?: string; confirm: string; danger?: boolean; resolve: (v: string | boolean | null) => void }

export interface UIState {
  tab: Tab; sheet: SheetState; dialog: DialogState | null; toast: string | null;
  sel: Selection; ov: Overrides; studioCat: string; closetCat: Category | 'all'; /* '' = بدون تصنيف */ closetQ: string; closetView: 'items' | 'sets';
  calMonth: string; calSel: string;
  patch: (p: Partial<UIState>) => void;
}
export const useUI = create<UIState>(set => ({
  tab: 'studio', sheet: null, dialog: null, toast: null,
  sel: emptySelection(), ov: {}, studioCat: 'all', closetCat: 'all', closetQ: '', closetView: 'items',
  calMonth: todayISO().slice(0, 7), calSel: todayISO(),
  patch: p => set(p)
}));
export const ui = (p: Partial<UIState>) => useUI.getState().patch(p);
export const openSheet = (sheet: SheetState) => ui({ sheet });
export const closeSheet = () => ui({ sheet: null });
let tt: ReturnType<typeof setTimeout>;
export const toast = (m: string) => { ui({ toast: m }); clearTimeout(tt); tt = setTimeout(() => ui({ toast: null }), 2200); };
export const ask = (o: Omit<DialogState, 'resolve'>) => new Promise<string | boolean | null>(resolve => ui({ dialog: { ...o, resolve } }));
