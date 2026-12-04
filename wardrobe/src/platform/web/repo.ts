import type { AppState } from '../../core/types';
import type { ImageStore, StateRepository } from '../ports';
import { openDB, idbGet, idbPut, idbDel } from './idb';
import { uid } from '../../core/ids';

const DB = 'khizanati';
let dbp: Promise<IDBDatabase> | null = null;
const db = () => (dbp ??= openDB(DB, ['kv', 'img']));

export const idbRepo: StateRepository = {
  async load() { try { return (await idbGet<unknown>(await db(), 'kv', 'state')) ?? null; } catch { return null; } },
  async save(s: AppState) { await idbPut(await db(), 'kv', 'state', s); }
};

const blobToDataURL = (b: Blob) => new Promise<string>(r => { const f = new FileReader(); f.onload = () => r(f.result as string); f.readAsDataURL(b); });
const dataURLToBlob = async (u: string) => (await fetch(u)).blob();

export function idbImages(): ImageStore {
  const cache = new Map<string, string>();
  return {
    async init(ids) {
      const d = await db();
      await Promise.all(ids.map(async id => { const b = await idbGet<Blob>(d, 'img', id); if (b) cache.set(id, URL.createObjectURL(b)); }));
    },
    async put(blob) { const id = uid(); await idbPut(await db(), 'img', id, blob); cache.set(id, URL.createObjectURL(blob)); return id; },
    url: id => (id ? cache.get(id) : undefined),
    async remove(id) { const u = cache.get(id); if (u) URL.revokeObjectURL(u); cache.delete(id); await idbDel(await db(), 'img', id); },
    async exportAll(ids) {
      const d = await db(), out: Record<string, string> = {};
      for (const id of ids) { const b = await idbGet<Blob>(d, 'img', id); if (b) out[id] = await blobToDataURL(b); }
      return out;
    },
    async importAll(map) {
      const d = await db();
      for (const [id, u] of Object.entries(map)) { const b = await dataURLToBlob(u); await idbPut(d, 'img', id, b); cache.set(id, URL.createObjectURL(b)); }
    }
  };
}
