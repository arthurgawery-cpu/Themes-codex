import type { StoredCustomMedia } from '../types';

const DB_NAME = 'ai-ascii-wallpapers-db';
const DB_VERSION = 1;
const STORE_NAME = 'custom_media';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB não está disponível neste ambiente.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Falha ao abrir IndexedDB.'));
  });
}

export async function saveCustomMedia(media: StoredCustomMedia): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(media);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Falha ao salvar mídia no IndexedDB.'));
    };
  });
}

export async function loadCustomMedia(): Promise<StoredCustomMedia | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get('active');
    req.onsuccess = () => {
      db.close();
      resolve((req.result as StoredCustomMedia) || null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error('Falha ao carregar mídia do IndexedDB.'));
    };
  });
}

export async function clearCustomMedia(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete('active');
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Falha ao remover mídia do IndexedDB.'));
    };
  });
}
