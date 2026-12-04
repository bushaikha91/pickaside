import type { FetchImage, FileService, Haptics, MediaPicker } from '../ports';

export const webMedia: MediaPicker = {
  pick(source) {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
      if (source === 'camera') i.setAttribute('capture', 'environment');
      i.onchange = () => res(i.files?.[0] ?? null); i.oncancel = () => res(null); i.click();
    });
  }
};
export const webFiles: FileService = {
  async exportText(filename, text) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  },
  importText() {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json';
      i.onchange = async () => res(i.files?.[0] ? await i.files[0].text() : null); i.oncancel = () => res(null); i.click();
    });
  }
};
export const webHaptics: Haptics = { tap() { navigator.vibrate?.(8); } };
export const webFetchImage: FetchImage = async url => {
  try { const r = await fetch(url); const b = await r.blob(); return b.type.startsWith('image/') ? b : null; } catch { return null; }
};
