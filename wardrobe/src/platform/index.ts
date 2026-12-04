/** نقطة التركيب الوحيدة: هنا فقط تُختار تنفيذات المنصة. */
import { Capacitor } from '@capacitor/core';
import type { Backend, Platform } from './ports';
import { idbImages, idbRepo } from './web/repo';
import { webFetchImage, webFiles, webHaptics, webMedia } from './web/adapters';
import { localEnhancer, remoteEnhancer, webReadColor } from './web/enhancers';
import { fakeBackend } from './web/fakeBackend';
import { supabaseBackend } from './web/supabaseBackend';
import { nativeFetchImage, nativeFiles, nativeHaptics, nativeMedia } from './capacitor/adapters';

const native = Capacitor.isNativePlatform();
const sbUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined, sbKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
/** none = تطبيق محلي بدون حسابات (الافتراضي). demo = سيرفر تجريبي محلي. supabase = حقيقي. */
const noBackend = (): Backend => { const no = async () => { throw new Error('no backend'); }; return { kind: 'none', auth: { me: async () => null, onChange: () => () => { }, signUp: no, signIn: no, signOut: async () => { }, guest: () => true, setGuest: () => { } }, social: { search: async () => [], friends: async () => ({ friends: [], incoming: [], outgoing: [] }), request: async () => 'network', respond: async () => { }, removeFriend: async () => { }, share: async () => 'network', inbox: async () => [], imageUrl: async () => null, dismiss: async () => { } } }; };
const backend: Backend = import.meta.env.VITE_BACKEND === 'demo' ? fakeBackend() : sbUrl && sbKey ? supabaseBackend(sbUrl, sbKey) : noBackend();
const aiUrl = import.meta.env.VITE_AI_ENHANCE_URL as string | undefined;

export const platform: Platform = {
  kind: native ? 'native' : 'web',
  repo: idbRepo, // لاحقاً: sqliteRepo أو cloudRepo
  images: idbImages(),
  media: native ? nativeMedia : webMedia,
  files: native ? nativeFiles : webFiles,
  haptics: native ? nativeHaptics : webHaptics,
  enhancer: aiUrl ? remoteEnhancer(aiUrl, localEnhancer) : localEnhancer,
  fetchImage: native ? nativeFetchImage : webFetchImage,
  readColor: webReadColor, // نفس الكود يعمل داخل WebView على النيتيف
  backend
};
