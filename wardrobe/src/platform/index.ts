/** نقطة التركيب الوحيدة: هنا فقط تُختار تنفيذات المنصة. */
import { Capacitor } from '@capacitor/core';
import type { Platform } from './ports';
import { idbImages, idbRepo } from './web/repo';
import { webFetchImage, webFiles, webHaptics, webMedia } from './web/adapters';
import { localEnhancer, remoteEnhancer } from './web/enhancers';
import { nativeFetchImage, nativeFiles, nativeHaptics, nativeMedia } from './capacitor/adapters';

const native = Capacitor.isNativePlatform();
const aiUrl = import.meta.env.VITE_AI_ENHANCE_URL as string | undefined;

export const platform: Platform = {
  kind: native ? 'native' : 'web',
  repo: idbRepo, // لاحقاً: sqliteRepo أو cloudRepo
  images: idbImages(),
  media: native ? nativeMedia : webMedia,
  files: native ? nativeFiles : webFiles,
  haptics: native ? nativeHaptics : webHaptics,
  enhancer: aiUrl ? remoteEnhancer(aiUrl, localEnhancer) : localEnhancer,
  fetchImage: native ? nativeFetchImage : webFetchImage
};
