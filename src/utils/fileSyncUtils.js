// Browser File System Access API & IndexedDB sync utilities
// Allows saving directly into a chosen file in Google Drive / local folder
// and updating the exact same file in future backups.

const DB_NAME = 'bdb_backup_sync_db';
const STORE_NAME = 'handles';
const HANDLE_KEY = 'backup_file_handle';

function isFileSystemAccessSupported() {
  return typeof window !== 'undefined' && 'showSaveFilePicker' in window;
}

function openSyncDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB is not supported'));
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveStoredHandle(handle) {
  const db = await openSyncDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(handle, HANDLE_KEY);
    tx.oncomplete = () => {
      localStorage.setItem('bdb_linked_filename', handle.name || 'Bhanwarlal_Inventory_Backup.json');
      resolve(true);
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function getStoredHandle() {
  try {
    const db = await openSyncDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(HANDLE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function clearStoredHandle() {
  try {
    const db = await openSyncDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(HANDLE_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Error clearing handle:', err);
  }
  localStorage.removeItem('bdb_linked_filename');
  localStorage.removeItem('bdb_last_sync_time');
}

export async function pickBackupFile() {
  if (!isFileSystemAccessSupported()) {
    throw new Error('Your browser does not support Direct File System Access. Please use Chrome or Edge.');
  }

  const handle = await window.showSaveFilePicker({
    suggestedName: 'Bhanwarlal_Inventory_Backup.json',
    types: [{
      description: 'JSON Backup File (*.json)',
      accept: { 'application/json': ['.json'] },
    }],
  });

  await saveStoredHandle(handle);
  return handle;
}

export async function verifyHandlePermission(handle, readWrite = true) {
  const options = { mode: readWrite ? 'readwrite' : 'read' };
  try {
    if ((await handle.queryPermission(options)) === 'granted') {
      return true;
    }
    if ((await handle.requestPermission(options)) === 'granted') {
      return true;
    }
  } catch (e) {
    console.warn('Permission query failed:', e);
  }
  return false;
}

export async function writeDataToHandle(handle, data) {
  const hasPermission = await verifyHandlePermission(handle, true);
  if (!hasPermission) {
    throw new Error('PERMISSION_DENIED');
  }

  const writable = await handle.createWritable();
  const content = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  await writable.write(content);
  await writable.close();

  const now = new Date().toISOString();
  localStorage.setItem('bdb_last_sync_time', now);
  return now;
}

export async function readDataFromHandle(handle) {
  const hasPermission = await verifyHandlePermission(handle, false);
  if (!hasPermission) {
    throw new Error('PERMISSION_DENIED');
  }

  const file = await handle.getFile();
  const text = await file.text();
  return JSON.parse(text);
}

export function getSyncMetadata() {
  return {
    isSupported: isFileSystemAccessSupported(),
    linkedFileName: localStorage.getItem('bdb_linked_filename'),
    lastSyncTime: localStorage.getItem('bdb_last_sync_time'),
    autoSyncEnabled: localStorage.getItem('bdb_auto_sync_enabled') === 'true'
  };
}

export function setAutoSyncSetting(enabled) {
  localStorage.setItem('bdb_auto_sync_enabled', enabled ? 'true' : 'false');
}
