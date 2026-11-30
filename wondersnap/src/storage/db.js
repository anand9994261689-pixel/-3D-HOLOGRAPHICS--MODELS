// Local-First Storage & Offline Model Cache (IndexedDB)
// Manages models, component mappings, educational metadata, and cached binary assets.

const DB_NAME = 'vision-knowledge-db';
const DB_VERSION = 1;

export class VisionDatabase {
  constructor() {
    this.db = null;
    this.initPromise = this.init();
  }

  async init() {
    if (typeof indexedDB === 'undefined') return null;
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('models')) {
          db.createObjectStore('models', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('metadata')) {
          db.createObjectStore('metadata', { keyPath: 'modelId' });
        }
        if (!db.objectStoreNames.contains('assets')) {
          db.createObjectStore('assets', { keyPath: 'hash' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      };
      request.onsuccess = (e) => {
        this.db = e.target.result;
        resolve(this.db);
      };
      request.onerror = (e) => {
        console.warn('IndexedDB unavailable:', e);
        resolve(null);
      };
    });
  }

  async saveModel(id, modelData) {
    await this.initPromise;
    if (!this.db) return false;
    return new Promise((resolve) => {
      const tx = this.db.transaction('models', 'readwrite');
      const store = tx.objectStore('models');
      store.put({ id, data: modelData, updatedAt: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  async getModel(id) {
    await this.initPromise;
    if (!this.db) return null;
    return new Promise((resolve) => {
      const tx = this.db.transaction('models', 'readonly');
      const store = tx.objectStore('models');
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result?.data || null);
      req.onerror = () => resolve(null);
    });
  }

  async saveSetting(key, value) {
    await this.initPromise;
    if (!this.db) return false;
    return new Promise((resolve) => {
      const tx = this.db.transaction('settings', 'readwrite');
      const store = tx.objectStore('settings');
      store.put({ key, value });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  async getSetting(key, defaultValue = null) {
    await this.initPromise;
    if (!this.db) return defaultValue;
    return new Promise((resolve) => {
      const tx = this.db.transaction('settings', 'readonly');
      const store = tx.objectStore('settings');
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : defaultValue);
      req.onerror = () => resolve(defaultValue);
    });
  }
}

export const db = new VisionDatabase();
