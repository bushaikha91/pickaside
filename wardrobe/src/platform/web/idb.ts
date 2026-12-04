export function openDB(name: string, stores: string[]): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => stores.forEach(s => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
export const idbGet = <T>(db: IDBDatabase, store: string, key: string): Promise<T | undefined> =>
  new Promise(res => { const q = db.transaction(store).objectStore(store).get(key); q.onsuccess = () => res(q.result as T); q.onerror = () => res(undefined); });
export const idbPut = (db: IDBDatabase, store: string, key: string, v: unknown): Promise<void> =>
  new Promise(res => { const t = db.transaction(store, 'readwrite'); t.objectStore(store).put(v, key); t.oncomplete = () => res(); t.onerror = () => res(); });
export const idbDel = (db: IDBDatabase, store: string, key: string): Promise<void> =>
  new Promise(res => { const t = db.transaction(store, 'readwrite'); t.objectStore(store).delete(key); t.oncomplete = () => res(); t.onerror = () => res(); });
