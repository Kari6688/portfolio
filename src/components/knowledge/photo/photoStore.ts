/**
 * Photos live in IndexedDB, not in the board.
 *
 * The board is one JSON blob in localStorage, which has a few megabytes
 * to go round. A phone photo is a few megabytes on its own. So the card
 * keeps only an id, and the image itself sits here as a Blob, keyed by
 * that id.
 */

const DB = "knowledge-photos";
const STORE = "photos";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export const putPhoto = (id: string, blob: Blob) =>
  run("readwrite", (s) => s.put(blob, id)).then(() => undefined);

export const getPhoto = (id: string) =>
  run<Blob | undefined>("readonly", (s) => s.get(id));

export const deletePhoto = (id: string) =>
  run("readwrite", (s) => s.delete(id)).then(() => undefined);
