import { useLang, type Lang } from './i18n';

const OPTS: [Lang, string][] = [['ar', 'العربية'], ['en', 'English']];
/** مبدّل اللغة. تسمياته بلغتيه دائماً حتى يُعثر عليه من أي لغة. */
export function LangSwitch() {
  const { lang, set } = useLang();
  return <div className="seg" role="group" aria-label="اللغة / Language">{OPTS.map(([k, l]) =>
    <button key={k} lang={k} aria-pressed={lang === k} className={'chip ' + (lang === k ? 'on' : '')} onClick={() => set(k)}>{l}</button>)}</div>;
}
