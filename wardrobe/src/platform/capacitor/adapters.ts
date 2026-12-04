import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Haptics as H, ImpactStyle } from '@capacitor/haptics';
import type { FetchImage, FileService, Haptics, MediaPicker } from '../ports';
import { webFiles } from '../web/adapters';

export const nativeMedia: MediaPicker = {
  async pick(source) {
    try {
      const p = await Camera.getPhoto({ quality: 85, width: 1400, resultType: CameraResultType.Uri, source: source === 'camera' ? CameraSource.Camera : CameraSource.Prompt });
      return p.webPath ? await (await fetch(p.webPath)).blob() : null;
    } catch { return null; } // أُلغي من المستخدم
  }
};
export const nativeFiles: FileService = {
  async exportText(filename, text) {
    const w = await Filesystem.writeFile({ path: filename, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: filename, url: w.uri });
  },
  importText: webFiles.importText // input[type=file] يعمل داخل الـWebView
};
export const nativeHaptics: Haptics = { tap() { void H.impact({ style: ImpactStyle.Light }); } };
/** مع plugins.CapacitorHttp.enabled في capacitor.config.ts تتجاوز fetch قيود CORS على النيتيف */
export const nativeFetchImage: FetchImage = async url => {
  try { const r = await fetch(url); const b = await r.blob(); return b.type.startsWith('image/') ? b : null; } catch { return null; }
};
