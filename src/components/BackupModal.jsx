import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Upload,
  RotateCcw,
  Check,
  Cloud,
  RefreshCw,
  Folder,
  Unlink,
  FileJson,
  AlertCircle,
  Copy,
  ExternalLink,
  Link,
  CheckCircle2,
  HardDrive,
} from 'lucide-react';
import { downloadJsonFile } from '../utils/inventoryUtils';
import {
  pickBackupFile,
  getStoredHandle,
  clearStoredHandle,
  writeDataToHandle,
  readDataFromHandle,
  getSyncMetadata,
} from '../utils/fileSyncUtils';
import {
  APPS_SCRIPT_TEMPLATE,
  getGDriveConfig,
  saveGDriveConfig,
  disconnectGDrive,
  uploadToGoogleDrive,
  fetchFromGoogleDrive,
} from '../utils/googleDriveScriptUtils';

export function BackupModal({
  isOpen,
  onClose,
  items,
  locations,
  movements,
  categories,
  company,
  onUpdateCompany,
  onResetData,
  onImportData,
}) {
  const [activeTab, setActiveTab] = useState('gdrive'); // 'gdrive' | 'offline' | 'company'
  const [companyForm, setCompanyForm] = useState(company);
  const [importStatus, setImportStatus] = useState(null);

  const [gdriveConfig, setGdriveConfig] = useState(() => getGDriveConfig());
  const [scriptUrlInput, setScriptUrlInput] = useState('');
  const [isGDriveLoading, setIsGDriveLoading] = useState(false);
  const [gdriveMessage, setGdriveMessage] = useState(null);
  const [isCopied, setIsCopied] = useState(false);
  const [showScriptCode, setShowScriptCode] = useState(false);

  const [syncMeta, setSyncMeta] = useState(() => getSyncMetadata());
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState(null);

  useEffect(() => {
    if (isOpen) {
      const cfg = getGDriveConfig();
      setGdriveConfig(cfg);
      setScriptUrlInput(cfg.scriptUrl);
      setGdriveMessage(null);
      setSyncMeta(getSyncMetadata());
      setSyncMessage(null);
      setCompanyForm(company);
    }
  }, [isOpen, company]);

  if (!isOpen) return null;

  const buildBackupPayload = () => ({
    version: '2.0',
    exportedAt: new Date().toISOString(),
    company,
    locations,
    categories,
    items,
    movements,
  });

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_TEMPLATE);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 3000);
    } catch {
      alert('Could not copy automatically. Please copy manually.');
    }
  };

  const handleConnectGDrive = async (e) => {
    e.preventDefault();
    const cleanUrl = scriptUrlInput.trim();
    if (!cleanUrl.startsWith('https://script.google.com/macros/s/')) {
      alert('Invalid URL. It should start with "https://script.google.com/macros/s/..."');
      return;
    }

    try {
      setIsGDriveLoading(true);
      setGdriveMessage(null);
      const res = await uploadToGoogleDrive(cleanUrl, buildBackupPayload());
      saveGDriveConfig({ scriptUrl: cleanUrl, autoSync: true });
      setGdriveConfig(getGDriveConfig());
      setGdriveMessage({
        type: 'success',
        text: `✅ Connected to Google Drive! Backup saved to "${res.fileName}".`,
      });
    } catch (err) {
      setGdriveMessage({ type: 'error', text: `Connection failed: ${err.message}` });
    } finally {
      setIsGDriveLoading(false);
    }
  };

  const handleGDriveSyncNow = async () => {
    try {
      setIsGDriveLoading(true);
      setGdriveMessage(null);
      const res = await uploadToGoogleDrive(gdriveConfig.scriptUrl, buildBackupPayload());
      setGdriveConfig(getGDriveConfig());
      setGdriveMessage({
        type: 'success',
        text: `✅ Google Drive file "${res.fileName}" updated!`,
      });
      setTimeout(() => setGdriveMessage(null), 4000);
    } catch (err) {
      setGdriveMessage({ type: 'error', text: `Sync failed: ${err.message}` });
    } finally {
      setIsGDriveLoading(false);
    }
  };

  const handleGDriveRestore = async () => {
    try {
      setIsGDriveLoading(true);
      setGdriveMessage(null);
      const data = await fetchFromGoogleDrive(gdriveConfig.scriptUrl);
      if (!data.items || !Array.isArray(data.items)) {
        throw new Error('Invalid v2 backup format (missing items array)');
      }
      if (window.confirm('Restore all items, godowns, and movement history from Google Drive?')) {
        onImportData(data);
        setGdriveMessage({
          type: 'success',
          text: `✅ Restored ${data.items.length} items and ${data.movements?.length || 0} movement records!`,
        });
      }
    } catch (err) {
      setGdriveMessage({ type: 'error', text: `Restore failed: ${err.message}` });
    } finally {
      setIsGDriveLoading(false);
    }
  };

  const handleGDriveDisconnect = () => {
    if (window.confirm('Disconnect Google Drive backup?')) {
      disconnectGDrive();
      setGdriveConfig(getGDriveConfig());
      setScriptUrlInput('');
    }
  };

  const handleLinkFile = async () => {
    try {
      setIsSyncing(true);
      const handle = await pickBackupFile();
      if (!handle) return;
      await writeDataToHandle(handle, buildBackupPayload());
      setSyncMeta(getSyncMetadata());
      setSyncMessage({ type: 'success', text: `✅ Linked "${handle.name}" and saved backup.` });
    } catch (err) {
      if (err.name !== 'AbortError') {
        setSyncMessage({ type: 'error', text: err.message });
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUpdateLinkedBackup = async () => {
    try {
      setIsSyncing(true);
      const handle = await getStoredHandle();
      if (!handle) throw new Error('No linked file found.');
      await writeDataToHandle(handle, buildBackupPayload());
      setSyncMeta(getSyncMetadata());
      setSyncMessage({ type: 'success', text: `✅ Updated "${syncMeta.linkedFileName}"!` });
    } catch (err) {
      setSyncMessage({ type: 'error', text: err.message });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRestoreFromLinked = async () => {
    try {
      setIsSyncing(true);
      const handle = await getStoredHandle();
      if (!handle) throw new Error('No linked file found.');
      const json = await readDataFromHandle(handle);
      if (!json.items || !Array.isArray(json.items)) throw new Error('Invalid v2 backup file.');
      if (window.confirm(`Restore data from "${syncMeta.linkedFileName}"?`)) {
        onImportData(json);
        setSyncMessage({ type: 'success', text: '✅ Data restored from linked file!' });
      }
    } catch (err) {
      setSyncMessage({ type: 'error', text: err.message });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExport = () => {
    downloadJsonFile(buildBackupPayload(), `Bhanwarlal_Godown_Backup_${new Date().toISOString().split('T')[0]}.json`);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result);
        if (!json.items || !Array.isArray(json.items)) {
          throw new Error('Invalid JSON backup file (missing items array)');
        }
        onImportData(json);
        setImportStatus('Backup restored successfully!');
        setTimeout(() => setImportStatus(null), 3000);
      } catch (err) {
        alert('Failed to restore backup: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  const handleCompanySubmit = (e) => {
    e.preventDefault();
    onUpdateCompany(companyForm);
    alert('Firm profile updated!');
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" style={{ maxWidth: '720px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ padding: '6px', background: 'rgba(37, 99, 235, 0.12)', borderRadius: '8px', color: '#2563eb' }}>
              <Cloud size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: '#0f172a', margin: 0 }}>Backup, Cloud Sync & Firm Profile</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                Google Drive backup, offline JSON exports, and firm header details
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', background: '#ffffff' }}>
          <button type="button" className={`tab-btn ${activeTab === 'gdrive' ? 'active' : ''}`} onClick={() => setActiveTab('gdrive')} style={{ flex: 1, borderRadius: 0, justifyContent: 'center' }}>
            ☁️ Google Drive
          </button>
          <button type="button" className={`tab-btn ${activeTab === 'offline' ? 'active' : ''}`} onClick={() => setActiveTab('offline')} style={{ flex: 1, borderRadius: 0, justifyContent: 'center' }}>
            💾 Offline / File Backup
          </button>
          <button type="button" className={`tab-btn ${activeTab === 'company' ? 'active' : ''}`} onClick={() => setActiveTab('company')} style={{ flex: 1, borderRadius: 0, justifyContent: 'center' }}>
            🏢 Firm Profile
          </button>
        </div>

        <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
          {activeTab === 'gdrive' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {gdriveMessage && (
                <div style={{ padding: '0.7rem 0.95rem', borderRadius: '8px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: gdriveMessage.type === 'success' ? '#ecfdf5' : '#fef2f2', color: gdriveMessage.type === 'success' ? '#065f46' : '#991b1b', border: `1px solid ${gdriveMessage.type === 'success' ? '#a7f3d0' : '#fecaca'}` }}>
                  {gdriveMessage.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                  <span>{gdriveMessage.text}</span>
                </div>
              )}

              {gdriveConfig.isConnected ? (
                <div style={{ background: '#f0fdf4', border: '1.5px solid #86efac', padding: '1.25rem', borderRadius: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                      <h4 style={{ margin: 0, color: '#0f172a' }}>Google Drive Connected</h4>
                      <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                        Last Sync: {gdriveConfig.lastSync ? new Date(gdriveConfig.lastSync).toLocaleString() : 'Never'}
                      </div>
                    </div>
                    <button type="button" className="btn btn-outline btn-sm" onClick={handleGDriveDisconnect} style={{ color: '#dc2626', borderColor: '#fca5a5' }}>
                      <Unlink size={13} /> Disconnect
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
                    <button type="button" className="btn btn-primary" onClick={handleGDriveSyncNow} disabled={isGDriveLoading}>
                      <RefreshCw size={15} />
                      <span>{isGDriveLoading ? 'Syncing...' : 'Backup to Google Drive Now'}</span>
                    </button>
                    <button type="button" className="btn btn-outline" onClick={handleGDriveRestore} disabled={isGDriveLoading}>
                      <Upload size={15} /> Restore from Drive
                    </button>
                    {gdriveConfig.fileUrl && (
                      <a href={gdriveConfig.fileUrl} target="_blank" rel="noreferrer" className="btn btn-outline" style={{ textDecoration: 'none' }}>
                        <ExternalLink size={14} /> Open in Drive
                      </a>
                    )}
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={gdriveConfig.autoSync}
                      onChange={(e) => {
                        saveGDriveConfig({ autoSync: e.target.checked });
                        setGdriveConfig(getGDriveConfig());
                      }}
                    />
                    <span>Enable Auto-Sync on changes</span>
                  </label>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                  <div style={{ background: '#eff6ff', border: '1px solid #93c5fd', borderRadius: '10px', padding: '1rem', fontSize: '0.82rem', lineHeight: 1.6 }}>
                    <strong>Quick 2-Minute Setup:</strong>
                    <ol style={{ margin: '0.4rem 0 0 1.2rem', padding: 0 }}>
                      <li>Open <a href="https://script.new" target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontWeight: 700 }}>script.new</a>.</li>
                      <li>Click <strong>Copy Script Code</strong> below and paste it into the editor.</li>
                      <li>Click <strong>Deploy ➔ New deployment ➔ Web app</strong> (Execute as: <em>Me</em>, Who has access: <em>Anyone</em>).</li>
                      <li>Paste the Web App URL below and click Connect.</li>
                    </ol>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyCode}>
                      {isCopied ? <Check size={14} /> : <Copy size={14} />}
                      <span>{isCopied ? 'Copied!' : 'Copy Script Code'}</span>
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowScriptCode(!showScriptCode)}>
                      {showScriptCode ? 'Hide Code' : 'View Code'}
                    </button>
                  </div>

                  {showScriptCode && (
                    <pre style={{ background: '#0f172a', color: '#f8fafc', padding: '0.75rem', borderRadius: '6px', fontSize: '0.72rem', maxHeight: '150px', overflowY: 'auto' }}>
                      {APPS_SCRIPT_TEMPLATE}
                    </pre>
                  )}

                  <form onSubmit={handleConnectGDrive} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <input
                      type="url"
                      className="input-field mono"
                      placeholder="https://script.google.com/macros/s/.../exec"
                      value={scriptUrlInput}
                      onChange={(e) => setScriptUrlInput(e.target.value)}
                      style={{ flex: 1 }}
                      required
                    />
                    <button type="submit" className="btn btn-primary" disabled={isGDriveLoading}>
                      <Link size={15} /> {isGDriveLoading ? 'Connecting...' : 'Connect'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {activeTab === 'offline' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {importStatus && (
                <div style={{ padding: '0.75rem', background: '#ecfdf5', border: '1px solid #10b981', borderRadius: '8px', color: '#047857' }}>
                  {importStatus}
                </div>
              )}

              <div style={{ background: '#f8fafc', border: '1px solid var(--border-subtle)', padding: '1rem', borderRadius: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <HardDrive size={17} color="#2563eb" />
                  <h4 style={{ margin: 0, fontSize: '0.92rem' }}>Link Local Backup File (1-Click Overwrite)</h4>
                </div>
                {syncMessage && (
                  <div style={{ fontSize: '0.8rem', marginBottom: '0.5rem', color: syncMessage.type === 'success' ? '#059669' : '#dc2626' }}>
                    {syncMessage.text}
                  </div>
                )}
                {syncMeta.linkedFileName ? (
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <FileJson size={16} color="#16a34a" />
                    <strong style={{ fontSize: '0.84rem' }}>{syncMeta.linkedFileName}</strong>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleUpdateLinkedBackup} disabled={isSyncing}>
                      Update File
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={handleRestoreFromLinked} disabled={isSyncing}>
                      Restore
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={async () => { await clearStoredHandle(); setSyncMeta(getSyncMetadata()); }} style={{ color: '#dc2626' }}>
                      Unlink
                    </button>
                  </div>
                ) : (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleLinkFile} disabled={isSyncing}>
                    <Folder size={14} /> Link Backup File
                  </button>
                )}
              </div>

              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.92rem' }}>Download JSON Backup</h4>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {items.length} items, {locations.length} godowns, {movements.length} movement logs
                  </p>
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleExport}>
                  <Download size={14} /> Download JSON
                </button>
              </div>

              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.92rem' }}>Restore from JSON File</h4>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Load a previously saved backup file</p>
                </div>
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> Select JSON
                  <input type="file" accept=".json" onChange={handleFileUpload} style={{ display: 'none' }} />
                </label>
              </div>

              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.92rem' }}>Reset Sample Data</h4>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Restore default sample godowns & items</p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ color: '#e11d48', borderColor: '#fecdd3' }}
                  onClick={() => {
                    if (confirm('Reset all data to default sample state?')) {
                      onResetData();
                      setImportStatus('Data reset to default.');
                    }
                  }}
                >
                  <RotateCcw size={14} /> Reset
                </button>
              </div>
            </div>
          )}

          {activeTab === 'company' && (
            <form onSubmit={handleCompanySubmit}>
              <div className="form-grid">
                <div className="form-group-full">
                  <label className="form-label form-label-required">Firm / Business Name</label>
                  <input type="text" className="input-field" value={companyForm.name || ''} onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })} required />
                </div>
                <div className="form-group-full">
                  <label className="form-label">Subtitle / Tagline</label>
                  <input type="text" className="input-field" value={companyForm.tagline || ''} onChange={(e) => setCompanyForm({ ...companyForm, tagline: e.target.value })} />
                </div>
                <div>
                  <label className="form-label">Address</label>
                  <input type="text" className="input-field" value={companyForm.address || ''} onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })} />
                </div>
                <div>
                  <label className="form-label">Phone</label>
                  <input type="text" className="input-field" value={companyForm.phone || ''} onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })} />
                </div>
              </div>
              <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary">Save Profile</button>
              </div>
            </form>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-outline" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
