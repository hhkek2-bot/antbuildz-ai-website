import type { InventoryProvider, InventoryRow } from './live-inventory';

export type InventorySource = {
  agent: string;
  id: string;
  name: string;
  remark?: string;
  provider?: InventoryProvider;
  rows: InventoryRow[];
  tabs: string[];
  selectedTab?: string;
  checked: number;
  lastSynced?: number;
  enabled?: boolean;
  autoSync?: boolean;
  blocked?: boolean;
};

function openSources() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('antbuildz-live-inventory-preview', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('sources', { keyPath: ['agent', 'id'] }).createIndex('agent', 'agent');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readSources(agent: string): Promise<InventorySource[]> {
  const db = await openSources();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction('sources').objectStore('sources').index('agent').getAll(agent);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function saveSource(source: InventorySource, remove = false) {
  const db = await openSources();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('sources', 'readwrite');
      const store = tx.objectStore('sources');
      if (remove) store.delete([source.agent, source.id]);
      else store.put(source);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
