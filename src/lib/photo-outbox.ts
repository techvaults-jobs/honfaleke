// Pictures waiting for network, kept in the phone's IndexedDB (localStorage
// is too small for images). Browser-only.

export type QueuedPhoto = { clientId: string; capturedAt: string; kind: string; comment: string; blob: Blob; election?: string };

const DB = "fm_outbox";
const STORE = "photos";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "clientId" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).finally(() => db.close()) as Promise<T>;
}

export const queuePhoto = (p: QueuedPhoto) => run("readwrite", (s) => s.put(p));
export const removePhoto = (clientId: string) => run("readwrite", (s) => s.delete(clientId));
export async function queuedPhotos(): Promise<QueuedPhoto[]> {
  try {
    const all = await run<QueuedPhoto[]>("readonly", (s) => s.getAll());
    return all.sort((a, b) => a.capturedAt.localeCompare(b.capturedAt));
  } catch {
    return []; // private mode or no IndexedDB
  }
}
