import React from 'react';
import {
  Boxes,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Database,
  SlidersHorizontal,
  Truck,
  Warehouse,
} from 'lucide-react';

export function Header({
  company,
  appVersion = '1.0.0',
  availableUpdate = null,
  onOpenStockIn,
  onOpenStockOut,
  onOpenWorkerMove,
  onOpenAdjust,
  onOpenAddItem,
  onOpenLocations,
  onOpenBackup,
  pendingOrdersCount = 0,
}) {
  const isSynced =
    localStorage.getItem('bdb_gdrive_script_url') ||
    localStorage.getItem('bdb_linked_filename');

  return (
    <header className="top-header">
      <div className="header-inner">
        <div className="brand-wrapper">
          <div className="brand-logo-icon">
            <Boxes size={26} />
          </div>
          <div>
            <h1 className="brand-title">{company.name}</h1>
            <div className="brand-subtitle">
              <span>{company.tagline}</span>
              {company.address && (
                <>
                  <span>•</span>
                  <span>{company.address}</span>
                </>
              )}
              <span>•</span>
              <span className="mono" style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700 }}>
                v{appVersion}
              </span>
              {availableUpdate && (
                <span
                  onClick={() => alert(`New Update v${availableUpdate.version} is available on GitHub!\n\nNotes: ${availableUpdate.notes || 'Bug fixes & improvements'}\n\nTo install automatically: Close this app and double-click start.bat again.`)}
                  style={{
                    background: '#dbeafe',
                    color: '#1d4ed8',
                    padding: '1px 7px',
                    borderRadius: '10px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                  title="Click for update instructions"
                >
                  ⬆️ v{availableUpdate.version} Update Ready
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="header-actions">
          {/* 1. Stock Inward */}
          <button
            className="btn btn-primary btn-sm"
            onClick={onOpenStockIn}
            title="Record Incoming Stock (Maal Aaya)"
          >
            <ArrowDownLeft size={15} />
            <span>+ Stock In</span>
          </button>

          {/* 2. Worker Movement & Receipts */}
          <button
            className="btn btn-sm"
            onClick={onOpenWorkerMove}
            style={{
              background: '#2563eb',
              color: '#ffffff',
              border: 'none',
              position: 'relative',
            }}
            title="Assign Worker to Move Stock & Print Order / Confirmation Receipt"
          >
            <Truck size={15} />
            <span>Worker Move / Receipt</span>
            {pendingOrdersCount > 0 && (
              <span
                style={{
                  background: '#fbbf24',
                  color: '#0f172a',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  padding: '0 6px',
                  borderRadius: '10px',
                  marginLeft: '3px',
                }}
              >
                {pendingOrdersCount}
              </span>
            )}
          </button>

          {/* 3. Stock Out */}
          <button
            className="btn btn-amber btn-sm"
            onClick={onOpenStockOut}
            title="Deduct Dispatched Stock"
          >
            <ArrowUpRight size={15} />
            <span>Stock Out</span>
          </button>

          {/* 4. Adjust Stock */}
          <button
            className="btn btn-outline btn-sm"
            onClick={onOpenAdjust}
            title="Add or Subtract Stock at any Godown"
          >
            <SlidersHorizontal size={15} />
            <span>Adjust</span>
          </button>

          {/* 5. Manage Godowns / Locations */}
          <button
            className="btn btn-outline btn-sm"
            onClick={onOpenLocations}
            title="Add, Rename, or Remove Stores & Godowns"
          >
            <Warehouse size={15} />
            <span>Godowns</span>
          </button>

          {/* 6. Add Item */}
          <button
            className="btn btn-outline btn-sm"
            onClick={onOpenAddItem}
            title="Create New Inventory Item & Unit Rule"
          >
            <Plus size={15} />
            <span>Add Item</span>
          </button>

          {/* 7. Backup */}
          <button
            className="btn btn-outline btn-sm"
            onClick={onOpenBackup}
            title="Backup & Restore Data"
          >
            <Database size={15} />
            <span>Backup</span>
            {isSynced && (
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: '#16a34a',
                  display: 'inline-block',
                  marginLeft: '3px',
                }}
                title="Backup Linked"
              />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
