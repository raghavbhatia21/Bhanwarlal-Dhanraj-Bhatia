// Zero-dependency GitHub Remote Auto-Updater for Bhanwarlal Dhanraj Bhatia Inventory
// Runs automatically on startup via start.bat before launching server.cjs.
// Never touches browser localStorage or Google Drive user data.

const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const ROOT_DIR = __dirname;
const LOCAL_VERSION_FILE = path.join(ROOT_DIR, 'version.json');

function compareVersions(remote, local) {
  const rParts = String(remote || '0').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const lParts = String(local || '0').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const len = Math.max(rParts.length, lParts.length);
  for (let i = 0; i < len; i++) {
    const r = rParts[i] || 0;
    const l = lParts[i] || 0;
    if (r > l) return 1;
    if (r < l) return -1;
  }
  return 0;
}

function fetchText(url, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'BDB-Inventory-Updater' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return fetchText(res.headers.location, timeoutMs).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => resolve(data));
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('Request timed out'));
    });
  });
}

function downloadFile(url, destPath, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'BDB-Inventory-Updater' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return downloadFile(res.headers.location, destPath, timeoutMs).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`Download failed with HTTP ${res.statusCode}`));
      }
      const file = fs.createWriteStream(destPath);
      res.pipe(file);
      file.on('finish', () => {
        file.close(() => resolve(destPath));
      });
      file.on('error', (err) => {
        fs.unlink(destPath, () => {});
        reject(err);
      });
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('Download timed out'));
    });
  });
}

function copyRecursiveSync(src, dest) {
  if (!fs.existsSync(src)) return;
  const stats = fs.statSync(src);
  if (stats.isDirectory()) {
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursiveSync(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

async function main() {
  if (!fs.existsSync(LOCAL_VERSION_FILE)) {
    return;
  }

  let localMeta;
  try {
    localMeta = JSON.parse(fs.readFileSync(LOCAL_VERSION_FILE, 'utf8'));
  } catch {
    return;
  }

  const repo = (localMeta.repo || '').trim();
  const branch = (localMeta.branch || 'main').trim();
  const localVersion = (localMeta.version || '1.0.0').trim();

  if (!repo || !repo.includes('/')) {
    console.log(`[INFO] App Version: v${localVersion} (Remote GitHub repo not configured yet)`);
    return;
  }

  console.log(`[UPDATE] Checking for updates (Current: v${localVersion})...`);

  try {
    const rawUrl = `https://raw.githubusercontent.com/${repo}/${branch}/version.json?t=${Date.now()}`;
    const remoteText = await fetchText(rawUrl, 5000);
    const remoteMeta = JSON.parse(remoteText);
    const remoteVersion = (remoteMeta.version || '').trim();

    if (!remoteVersion || compareVersions(remoteVersion, localVersion) <= 0) {
      console.log(`[UPDATE] You are on the latest version (v${localVersion}).`);
      return;
    }

    console.log('--------------------------------------------------------------------');
    console.log(`[UPDATE] New version available: v${remoteVersion} (Current: v${localVersion})`);
    if (remoteMeta.notes) {
      console.log(`[NOTES]  ${remoteMeta.notes}`);
    }
    console.log('[UPDATE] Downloading update from GitHub...');

    const tmpId = `bdb_upd_${Date.now()}`;
    const zipPath = path.join(os.tmpdir(), `${tmpId}.zip`);
    const extractDir = path.join(os.tmpdir(), tmpId);

    const zipUrl = `https://github.com/${repo}/archive/refs/heads/${branch}.zip`;
    await downloadFile(zipUrl, zipPath, 45000);

    console.log('[UPDATE] Extracting update files...');
    fs.mkdirSync(extractDir, { recursive: true });
    execSync(
      `powershell -NoProfile -Command "Expand-Archive -Path '${zipPath.replace(/'/g, "''")}' -DestinationPath '${extractDir.replace(/'/g, "''")}' -Force"`,
      { stdio: 'ignore' }
    );

    const entries = fs.readdirSync(extractDir);
    const extractedRoot = entries
      .map((e) => path.join(extractDir, e))
      .find((p) => fs.statSync(p).isDirectory());

    if (!extractedRoot) {
      throw new Error('Extracted folder not found.');
    }

    // Update dist, version.json, public/version.json, server.cjs, src
    const itemsToUpdate = ['dist', 'version.json', 'public', 'server.cjs', 'src', 'index.html', 'package.json'];
    for (const item of itemsToUpdate) {
      const srcItem = path.join(extractedRoot, item);
      const destItem = path.join(ROOT_DIR, item);
      if (fs.existsSync(srcItem)) {
        copyRecursiveSync(srcItem, destItem);
      }
    }

    // Cleanup temp files
    try {
      fs.unlinkSync(zipPath);
      fs.rmSync(extractDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }

    console.log(`[UPDATE] Successfully updated to v${remoteVersion}!`);
    console.log('--------------------------------------------------------------------');
  } catch (err) {
    console.log(`[UPDATE] Skipped update check (${err.message}). Starting current version...`);
  }
}

main();
