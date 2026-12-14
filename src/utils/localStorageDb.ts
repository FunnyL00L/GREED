import { StudioProject } from '../types/studio';

const DB_NAME = 'gridstudio_local_db_v1';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_MEDIA = 'media';
const PROJECT_KEY = 'active_project';
const LS_FALLBACK_KEY = 'gridstudio_project_fallback_v1';

interface StoredMediaRecord {
  id: string;
  dataUrl: string;
  sizeBytes: number;
  mimeType: string;
  createdAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB tidak tersedia di browser ini.'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS);
      }
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Gagal membuka database lokal.'));
    };
  });

  return dbPromise;
}

export function isLocalMediaKey(imageId: string | null | undefined): imageId is string {
  return typeof imageId === 'string' && imageId.startsWith('local_img_');
}

function readFileAsDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Saves an uploaded image File/Blob directly into local IndexedDB storage.
 * Returns a persistent mediaId (`local_img_...`) and its DataURL for immediate display.
 */
export async function saveMediaFile(
  file: File | Blob
): Promise<{ mediaId: string; dataUrl: string; sizeBytes: number }> {
  const dataUrl = await readFileAsDataUrl(file);
  const mediaId = `local_img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const record: StoredMediaRecord = {
    id: mediaId,
    dataUrl,
    sizeBytes: file.size || Math.round((dataUrl.length * 3) / 4),
    mimeType: file.type || 'image/png',
    createdAt: Date.now(),
  };

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      tx.objectStore(STORE_MEDIA).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Graceful fallback if IndexedDB is blocked in private mode
    try {
      localStorage.setItem(mediaId, dataUrl);
    } catch {
      // If quota exceeded, keep in memory for the current session
    }
  }

  return { mediaId, dataUrl, sizeBytes: record.sizeBytes };
}

export async function saveMediaDataUrl(
  mediaId: string,
  dataUrl: string
): Promise<void> {
  const sizeBytes = Math.round((dataUrl.length * 3) / 4);
  const record: StoredMediaRecord = {
    id: mediaId,
    dataUrl,
    sizeBytes,
    mimeType: dataUrl.slice(5, dataUrl.indexOf(';')) || 'image/png',
    createdAt: Date.now(),
  };

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      tx.objectStore(STORE_MEDIA).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(mediaId, dataUrl);
    } catch {
      // Ignore quota error
    }
  }
}

export async function getAllMediaMap(): Promise<{
  mediaMap: Record<string, string>;
  count: number;
  totalBytes: number;
}> {
  const mediaMap: Record<string, string> = {};
  let count = 0;
  let totalBytes = 0;

  try {
    const db = await openDb();
    const records = await new Promise<StoredMediaRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, 'readonly');
      const req = tx.objectStore(STORE_MEDIA).getAll();
      req.onsuccess = () => resolve((req.result as StoredMediaRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    for (const rec of records) {
      mediaMap[rec.id] = rec.dataUrl;
      count += 1;
      totalBytes += rec.sizeBytes || 0;
    }
  } catch {
    // Check localStorage fallback keys
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('local_img_')) {
        const val = localStorage.getItem(key);
        if (val) {
          mediaMap[key] = val;
          count += 1;
          totalBytes += Math.round((val.length * 3) / 4);
        }
      }
    }
  }

  return { mediaMap, count, totalBytes };
}

export async function deleteMedia(mediaId: string): Promise<void> {
  if (!isLocalMediaKey(mediaId)) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      tx.objectStore(STORE_MEDIA).delete(mediaId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.removeItem(mediaId);
  }
}

export async function saveProjectState(project: StudioProject): Promise<void> {
  const payload: StudioProject = { ...project, updatedAt: Date.now() };
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(payload));
  } catch {
    // Ignore localStorage quota error
  }

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).put(payload, PROJECT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Already mirrored to localStorage
  }
}

export async function loadProjectState(): Promise<StudioProject | null> {
  try {
    const db = await openDb();
    const stored = await new Promise<StudioProject | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).get(PROJECT_KEY);
      req.onsuccess = () => resolve(req.result as StudioProject | undefined);
      req.onerror = () => reject(req.error);
    });
    if (stored && Array.isArray(stored.slots) && stored.slots.length === 12) {
      return stored;
    }
  } catch {
    // Fall through to localStorage
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudioProject;
      if (parsed && Array.isArray(parsed.slots) && parsed.slots.length === 12) {
        return parsed;
      }
    }
  } catch {
    // Ignore malformed localStorage
  }

  return null;
}

export async function clearAllLocalData(): Promise<void> {
  localStorage.removeItem(LS_FALLBACK_KEY);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_PROJECTS, STORE_MEDIA], 'readwrite');
      tx.objectStore(STORE_PROJECTS).clear();
      tx.objectStore(STORE_MEDIA).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export interface ProjectBackupBundle {
  format: 'gridstudio-backup-v1';
  exportedAt: string;
  project: StudioProject;
  media: Record<string, string>;
}

export function createProjectBackupJson(
  project: StudioProject,
  mediaMap: Record<string, string>
): string {
  const bundle: ProjectBackupBundle = {
    format: 'gridstudio-backup-v1',
    exportedAt: new Date().toISOString(),
    project,
    media: mediaMap,
  };
  return JSON.stringify(bundle);
}

export async function restoreProjectBackupJson(
  jsonText: string
): Promise<{ project: StudioProject; mediaMap: Record<string, string> }> {
  const parsed = JSON.parse(jsonText) as ProjectBackupBundle;
  if (
    !parsed ||
    parsed.format !== 'gridstudio-backup-v1' ||
    !parsed.project ||
    !Array.isArray(parsed.project.slots) ||
    parsed.project.slots.length !== 12
  ) {
    throw new Error('Format file backup tidak valid.');
  }

  const restoredMedia: Record<string, string> = {};
  if (parsed.media && typeof parsed.media === 'object') {
    for (const [id, dataUrl] of Object.entries(parsed.media)) {
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
        await saveMediaDataUrl(id, dataUrl);
        restoredMedia[id] = dataUrl;
      }
    }
  }

  await saveProjectState(parsed.project);
  return { project: parsed.project, mediaMap: restoredMedia };
}
