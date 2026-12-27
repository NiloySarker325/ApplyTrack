import type { ApplicationRecord, SavedDraft, ThemePreference } from '../types/application';

const DB_NAME = 'ApplyTrackDB';
const DB_VERSION = 1;
const STORE_NAME = 'applications';
const FALLBACK_APPS_KEY = 'applytrack_applications_fallback_v1';
const DRAFT_KEY = 'applytrack_draft_v1';
const THEME_KEY = 'applytrack_theme_v1';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('dateApplied', 'dateApplied', { unique: false });
          store.createIndex('lastUpdated', 'lastUpdated', { unique: false });
          store.createIndex('status', 'status', { unique: false });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function isValidRecord(value: unknown): value is ApplicationRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.companyName === 'string' &&
    typeof candidate.roleTitle === 'string'
  );
}

function readFallbackApplications(): ApplicationRecord[] {
  try {
    const raw = window.localStorage.getItem(FALLBACK_APPS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValidRecord) : [];
  } catch {
    return [];
  }
}

function writeFallbackApplications(apps: ApplicationRecord[]): void {
  try {
    window.localStorage.setItem(FALLBACK_APPS_KEY, JSON.stringify(apps));
  } catch {
    // Ignore quota errors in fallback
  }
}

export async function getAllApplications(): Promise<ApplicationRecord[]> {
  const db = await openDatabase();
  if (!db) {
    return readFallbackApplications();
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => {
        const rows = Array.isArray(request.result) ? request.result.filter(isValidRecord) : [];
        resolve(rows);
      };
      request.onerror = () => resolve(readFallbackApplications());
    } catch {
      resolve(readFallbackApplications());
    }
  });
}

export async function upsertApplication(record: ApplicationRecord): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    const existing = readFallbackApplications().filter((item) => item.id !== record.id);
    writeFallbackApplications([record, ...existing]);
    return;
  }

  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save application.'));
      tx.onabort = () => reject(tx.error ?? new Error('Database transaction aborted.'));
    } catch (error) {
      reject(error);
    }
  });
}

export async function bulkUpsertApplications(records: readonly ApplicationRecord[]): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    const map = new Map(readFallbackApplications().map((a) => [a.id, a]));
    for (const rec of records) {
      map.set(rec.id, rec);
    }
    writeFallbackApplications(Array.from(map.values()));
    return;
  }

  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const rec of records) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save applications.'));
      tx.onabort = () => reject(tx.error ?? new Error('Database transaction aborted.'));
    } catch (error) {
      reject(error);
    }
  });
}

export async function deleteApplicationById(id: string): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    writeFallbackApplications(readFallbackApplications().filter((item) => item.id !== id));
    return;
  }

  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to delete application.'));
      tx.onabort = () => reject(tx.error ?? new Error('Database transaction aborted.'));
    } catch (error) {
      reject(error);
    }
  });
}

export function loadSavedDraft(): SavedDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const record = parsed as Record<string, unknown>;
    if (!record.values || typeof record.values !== 'object' || Array.isArray(record.values)) {
      return null;
    }
    return parsed as SavedDraft;
  } catch {
    return null;
  }
}

export function persistDraft(draft: SavedDraft): void {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSavedDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadThemePreference(): ThemePreference {
  try {
    const raw = window.localStorage.getItem(THEME_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      return raw;
    }
    return 'system';
  } catch {
    return 'system';
  }
}

export function persistThemePreference(pref: ThemePreference): void {
  try {
    window.localStorage.setItem(THEME_KEY, pref);
  } catch {
    // Ignore storage errors
  }
}
