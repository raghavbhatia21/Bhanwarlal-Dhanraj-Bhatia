// Google Drive Direct Cloud Sync via Google Apps Script Webhook
// Connects directly to Google Drive in the cloud, updates a single backup file,
// and works seamlessly across devices without any local folder or app needed.

const SCRIPT_URL_KEY = 'bdb_gdrive_script_url';
const LAST_SYNC_KEY = 'bdb_gdrive_last_sync';
const FILE_URL_KEY = 'bdb_gdrive_file_url';
const AUTO_SYNC_KEY = 'bdb_gdrive_auto_sync';

export const APPS_SCRIPT_TEMPLATE = `// === Bhanwarlal Dhanraj Bhatia - Google Drive Auto-Backup Script ===
// Copy-paste this script into https://script.new and Deploy as Web App

function doPost(e) {
  try {
    var raw = e.postData.contents;
    var data = JSON.parse(raw);
    var fileName = "Bhanwarlal_Inventory_Backup.json";
    
    // Find existing file in Drive or create a new one
    var files = DriveApp.getFilesByName(fileName);
    var file;
    if (files.hasNext()) {
      file = files.next();
      file.setContent(JSON.stringify(data, null, 2));
    } else {
      file = DriveApp.createFile(fileName, JSON.stringify(data, null, 2), MimeType.PLAIN_TEXT);
    }
    
    var response = {
      status: "success",
      message: "Backup saved and updated successfully in Google Drive",
      fileName: fileName,
      fileId: file.getId(),
      fileUrl: file.getUrl(),
      updatedAt: new Date().toISOString()
    };
    
    return ContentService.createTextOutput(JSON.stringify(response))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  try {
    var fileName = "Bhanwarlal_Inventory_Backup.json";
    var files = DriveApp.getFilesByName(fileName);
    if (files.hasNext()) {
      var file = files.next();
      var content = file.getBlob().getDataAsString();
      return ContentService.createTextOutput(content)
        .setMimeType(ContentService.MimeType.JSON);
    } else {
      return ContentService.createTextOutput(JSON.stringify({
        status: "error",
        message: "No backup file found in Google Drive"
      })).setMimeType(ContentService.MimeType.JSON);
    }
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}`;

export function getGDriveConfig() {
  return {
    scriptUrl: localStorage.getItem(SCRIPT_URL_KEY) || '',
    lastSync: localStorage.getItem(LAST_SYNC_KEY) || null,
    fileUrl: localStorage.getItem(FILE_URL_KEY) || null,
    autoSync: localStorage.getItem(AUTO_SYNC_KEY) === 'true',
    isConnected: !!localStorage.getItem(SCRIPT_URL_KEY)
  };
}

export function saveGDriveConfig({ scriptUrl, autoSync }) {
  if (scriptUrl !== undefined) {
    if (scriptUrl) {
      localStorage.setItem(SCRIPT_URL_KEY, scriptUrl.trim());
    } else {
      localStorage.removeItem(SCRIPT_URL_KEY);
    }
  }
  if (autoSync !== undefined) {
    localStorage.setItem(AUTO_SYNC_KEY, autoSync ? 'true' : 'false');
  }
}

export function disconnectGDrive() {
  localStorage.removeItem(SCRIPT_URL_KEY);
  localStorage.removeItem(LAST_SYNC_KEY);
  localStorage.removeItem(FILE_URL_KEY);
  localStorage.removeItem(AUTO_SYNC_KEY);
}

// Upload backup directly to Google Drive in the cloud
export async function uploadToGoogleDrive(scriptUrl, backupData) {
  const url = (scriptUrl || localStorage.getItem(SCRIPT_URL_KEY) || '').trim();
  if (!url) {
    throw new Error('Google Drive Web App URL is not set');
  }

  // Use text/plain to avoid preflight CORS redirection failures on Google script endpoints
  const response = await fetch(url, {
    method: 'POST',
    body: JSON.stringify(backupData),
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    }
  });

  if (!response.ok) {
    throw new Error(`Google Drive returned status ${response.status}`);
  }

  const result = await response.json();
  if (result.status === 'error') {
    throw new Error(result.message || 'Error updating Google Drive backup');
  }

  const now = result.updatedAt || new Date().toISOString();
  localStorage.setItem(LAST_SYNC_KEY, now);
  if (result.fileUrl) {
    localStorage.setItem(FILE_URL_KEY, result.fileUrl);
  }

  return result;
}

// Fetch backup directly from Google Drive in the cloud
export async function fetchFromGoogleDrive(scriptUrl) {
  const url = (scriptUrl || localStorage.getItem(SCRIPT_URL_KEY) || '').trim();
  if (!url) {
    throw new Error('Google Drive Web App URL is not set');
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch from Google Drive: status ${response.status}`);
  }

  const data = await response.json();
  if (data.status === 'error') {
    throw new Error(data.message || 'Backup file not found in Google Drive');
  }

  return data;
}
