import React, { useState, useEffect } from 'react';
import { Package, History, Warehouse, Store, Truck, Plus } from 'lucide-react';
import {
  INITIAL_ITEMS,
  INITIAL_LOCATIONS,
  INITIAL_MOVEMENTS,
  INITIAL_CATEGORIES,
  INITIAL_WORKERS,
  DEFAULT_COMPANY,
  STORAGE_KEYS,
} from './data/mockData';
import {
  createEntryTimestamp,
  formatCompoundQty,
  getItemStockAtLocation,
} from './utils/inventoryUtils';

import { Header } from './components/Header';
import { KpiCards } from './components/KpiCards';
import { InventoryCatalog } from './components/InventoryCatalog';
import { MovementLedger } from './components/MovementLedger';
import { StockInModal } from './components/StockInModal';
import { StockOutModal } from './components/StockOutModal';
import { StockAdjustModal } from './components/StockAdjustModal';
import { WorkerMovementModal } from './components/WorkerMovementModal';
import { ItemFormModal } from './components/ItemFormModal';
import { LocationManagerModal } from './components/LocationManagerModal';
import { CategoryModal } from './components/CategoryModal';
import { BackupModal } from './components/BackupModal';

import { getStoredHandle, writeDataToHandle } from './utils/fileSyncUtils';
import { uploadToGoogleDrive } from './utils/googleDriveScriptUtils';

export default function App() {
  // Persistent State (v2 Pure Quantity & Multi-Godown Model)
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ITEMS);
      return saved ? JSON.parse(saved) : INITIAL_ITEMS;
    } catch {
      return INITIAL_ITEMS;
    }
  });

  const [locations, setLocations] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LOCATIONS);
      return saved ? JSON.parse(saved) : INITIAL_LOCATIONS;
    } catch {
      return INITIAL_LOCATIONS;
    }
  });

  const [movements, setMovements] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MOVEMENTS);
      return saved ? JSON.parse(saved) : INITIAL_MOVEMENTS;
    } catch {
      return INITIAL_MOVEMENTS;
    }
  });

  const [categories, setCategories] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      return saved ? JSON.parse(saved) : INITIAL_CATEGORIES;
    } catch {
      return INITIAL_CATEGORIES;
    }
  });

  const [workers, setWorkers] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.WORKERS);
      return saved ? JSON.parse(saved) : INITIAL_WORKERS;
    } catch {
      return INITIAL_WORKERS;
    }
  });

  const [company, setCompany] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.COMPANY_INFO);
      return saved ? JSON.parse(saved) : DEFAULT_COMPANY;
    } catch {
      return DEFAULT_COMPANY;
    }
  });

  // UI Navigation & Filters
  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' | 'ledger' | 'godowns'
  const [selectedLocationFilter, setSelectedLocationFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals
  const [isStockInOpen, setIsStockInOpen] = useState(false);
  const [isStockOutOpen, setIsStockOutOpen] = useState(false);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [isWorkerMoveOpen, setIsWorkerMoveOpen] = useState(false);
  const [isItemFormOpen, setIsItemFormOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  // Preselected contexts
  const [preselectedItem, setPreselectedItem] = useState(null);
  const [itemToEdit, setItemToEdit] = useState(null);
  const [appVersion, setAppVersion] = useState('1.0.0');
  const [availableUpdate, setAvailableUpdate] = useState(null);

  // Check local version & remote GitHub version (if repo configured)
  useEffect(() => {
    fetch('/version.json?t=' + Date.now())
      .then((r) => (r.ok ? r.json() : null))
      .then((localMeta) => {
        if (!localMeta) return;
        const localVer = localMeta.version || '1.0.0';
        setAppVersion(localVer);
        const repo = (localMeta.repo || '').trim();
        const branch = (localMeta.branch || 'main').trim();
        if (!repo || !repo.includes('/')) return;

        fetch(`https://raw.githubusercontent.com/${repo}/${branch}/version.json?t=${Date.now()}`)
          .then((r2) => (r2.ok ? r2.json() : null))
          .then((remoteMeta) => {
            if (!remoteMeta?.version) return;
            const rParts = String(remoteMeta.version).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
            const lParts = String(localVer).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
            const len = Math.max(rParts.length, lParts.length);
            let isNewer = false;
            for (let i = 0; i < len; i++) {
              if ((rParts[i] || 0) > (lParts[i] || 0)) { isNewer = true; break; }
              if ((rParts[i] || 0) < (lParts[i] || 0)) break;
            }
            if (isNewer) setAvailableUpdate(remoteMeta);
          })
          .catch(() => {});
      })
      .catch(() => {});
  }, []);

  // Persist to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOCATIONS, JSON.stringify(locations));
  }, [locations]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(movements));
  }, [movements]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WORKERS, JSON.stringify(workers));
  }, [workers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.COMPANY_INFO, JSON.stringify(company));
  }, [company]);

  // Background Auto-sync (Local file)
  useEffect(() => {
    if (localStorage.getItem('bdb_auto_sync_enabled') !== 'true') return;
    const timer = setTimeout(async () => {
      try {
        const handle = await getStoredHandle();
        if (handle && (await handle.queryPermission({ mode: 'readwrite' })) === 'granted') {
          await writeDataToHandle(handle, {
            version: '2.0',
            exportedAt: new Date().toISOString(),
            company,
            locations,
            categories,
            items,
            movements,
          });
        }
      } catch {
        // Ignore if permission not granted
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [items, locations, movements, categories, company]);

  // Background Auto-sync (Google Drive)
  useEffect(() => {
    const url = localStorage.getItem('bdb_gdrive_script_url');
    const autoSync = localStorage.getItem('bdb_gdrive_auto_sync') === 'true';
    if (!url || !autoSync) return;
    const timer = setTimeout(async () => {
      try {
        await uploadToGoogleDrive(url, {
          version: '2.0',
          exportedAt: new Date().toISOString(),
          company,
          locations,
          categories,
          items,
          movements,
        });
      } catch {
        // Silent fallback
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [items, locations, movements, categories, company]);

  const registerWorkerIfNew = (name) => {
    const trimmed = (name || '').trim();
    if (trimmed && !workers.some((w) => w.toLowerCase() === trimmed.toLowerCase())) {
      setWorkers((prev) => [...prev, trimmed]);
    }
  };

  // 1. Stock Inward Handler
  const handleStockInSubmit = ({
    item,
    date,
    toLocationId,
    toLocationName,
    source,
    workerName,
    bulkQty,
    subQty,
    totalSubUnits,
    notes,
  }) => {
    registerWorkerIfNew(workerName);

    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== item.id) return it;
        const currentQty = getItemStockAtLocation(it, toLocationId);
        return {
          ...it,
          stockByLocation: {
            ...(it.stockByLocation || {}),
            [toLocationId]: Math.round((currentQty + totalSubUnits) * 100) / 100,
          },
        };
      })
    );

    const newMov = {
      id: `MOV-${Date.now()}`,
      orderNo: `IN-${Math.floor(1000 + Math.random() * 9000)}`,
      receiptNo: null,
      type: 'INWARD',
      status: 'CONFIRMED',
      date,
      createdAt: createEntryTimestamp(date),
      confirmedAt: createEntryTimestamp(date),
      source,
      workerName,
      fromLocationId: null,
      fromLocationName: source,
      toLocationId,
      toLocationName,
      items: [
        {
          itemId: item.id,
          itemName: item.name,
          bulkUnit: item.bulkUnit,
          subUnit: item.subUnit,
          subUnitsPerBulk: item.subUnitsPerBulk,
          bulkQty,
          subQty,
          totalSubUnits,
        },
      ],
      notes,
    };

    setMovements((prev) => [newMov, ...prev]);
  };

  // 2. Stock Outward Handler
  const handleStockOutSubmit = ({
    item,
    date,
    fromLocationId,
    fromLocationName,
    party,
    workerName,
    bulkQty,
    subQty,
    totalSubUnits,
    notes,
  }) => {
    registerWorkerIfNew(workerName);

    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== item.id) return it;
        const currentQty = getItemStockAtLocation(it, fromLocationId);
        return {
          ...it,
          stockByLocation: {
            ...(it.stockByLocation || {}),
            [fromLocationId]: Math.max(0, Math.round((currentQty - totalSubUnits) * 100) / 100),
          },
        };
      })
    );

    const newMov = {
      id: `MOV-${Date.now()}`,
      orderNo: `OUT-${Math.floor(1000 + Math.random() * 9000)}`,
      receiptNo: null,
      type: 'OUTWARD',
      status: 'CONFIRMED',
      date,
      createdAt: createEntryTimestamp(date),
      confirmedAt: createEntryTimestamp(date),
      source: party,
      workerName,
      fromLocationId,
      fromLocationName,
      toLocationId: null,
      toLocationName: party,
      items: [
        {
          itemId: item.id,
          itemName: item.name,
          bulkUnit: item.bulkUnit,
          subUnit: item.subUnit,
          subUnitsPerBulk: item.subUnitsPerBulk,
          bulkQty,
          subQty,
          totalSubUnits,
        },
      ],
      notes,
    };

    setMovements((prev) => [newMov, ...prev]);
  };

  // 3. Stock Adjustment (+ / -) Handler
  const handleAdjustmentSubmit = ({
    item,
    date,
    locationId,
    locationName,
    mode,
    deltaSubUnits,
    bulkQty,
    subQty,
    totalSubUnits,
    reason,
    workerName,
  }) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== item.id) return it;
        const currentQty = getItemStockAtLocation(it, locationId);
        const nextQty = Math.max(0, Math.round((currentQty + deltaSubUnits) * 100) / 100);
        return {
          ...it,
          stockByLocation: {
            ...(it.stockByLocation || {}),
            [locationId]: nextQty,
          },
        };
      })
    );

    const newMov = {
      id: `MOV-${Date.now()}`,
      orderNo: `ADJ-${Math.floor(1000 + Math.random() * 9000)}`,
      receiptNo: null,
      type: 'ADJUSTMENT',
      status: 'CONFIRMED',
      date,
      createdAt: createEntryTimestamp(date),
      confirmedAt: createEntryTimestamp(date),
      workerName,
      fromLocationId: locationId,
      fromLocationName: locationName,
      toLocationId: locationId,
      toLocationName: locationName,
      items: [
        {
          itemId: item.id,
          itemName: item.name,
          bulkUnit: item.bulkUnit,
          subUnit: item.subUnit,
          subUnitsPerBulk: item.subUnitsPerBulk,
          bulkQty,
          subQty,
          totalSubUnits: mode === 'ADD' ? totalSubUnits : -totalSubUnits,
        },
      ],
      notes: `${mode === 'ADD' ? '(+) Added' : '(-) Subtracted'} • ${reason}`,
    };

    setMovements((prev) => [newMov, ...prev]);
  };

  // 4. Worker Movement Order Create & Confirm
  const handleCreateOrder = (order) => {
    registerWorkerIfNew(order.workerName);
    setMovements((prev) => [order, ...prev]);
  };

  const handleConfirmOrder = (orderId) => {
    const order = movements.find((m) => m.id === orderId);
    if (!order || order.status === 'CONFIRMED') return null;

    // Move stock from fromLocationId -> toLocationId
    setItems((prevItems) =>
      prevItems.map((it) => {
        const line = order.items.find((l) => l.itemId === it.id);
        if (!line) return it;

        const fromQty = getItemStockAtLocation(it, order.fromLocationId);
        const toQty = getItemStockAtLocation(it, order.toLocationId);
        const moveQty = Number(line.totalSubUnits) || 0;

        return {
          ...it,
          stockByLocation: {
            ...(it.stockByLocation || {}),
            [order.fromLocationId]: Math.max(0, Math.round((fromQty - moveQty) * 100) / 100),
            [order.toLocationId]: Math.round((toQty + moveQty) * 100) / 100,
          },
        };
      })
    );

    const confirmedOrder = {
      ...order,
      status: 'CONFIRMED',
      receiptNo: `RCPT-${(order.orderNo || '').replace('ORD-', '')}`,
      confirmedAt: new Date().toISOString(),
    };

    setMovements((prev) => prev.map((m) => (m.id === orderId ? confirmedOrder : m)));
    return confirmedOrder;
  };

  const handleCancelOrder = (orderId) => {
    setMovements((prev) => prev.filter((m) => m.id !== orderId));
  };

  // 5. Location Management (Add, Rename, Delete, Reorder)
  const handleAddLocation = ({ name, type, description }) => {
    const newLoc = {
      id: `loc-${Date.now().toString(36)}`,
      name,
      type,
      description,
    };
    setLocations((prev) => [...prev, newLoc]);
  };

  const handleUpdateLocation = (locId, updates) => {
    setLocations((prev) =>
      prev.map((l) => (l.id === locId ? { ...l, ...updates } : l))
    );
  };

  const handleDeleteLocation = (locId) => {
    setLocations((prev) => prev.filter((l) => l.id !== locId));
    if (selectedLocationFilter === locId) {
      setSelectedLocationFilter('ALL');
    }
  };

  const handleReorderLocation = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= locations.length) return;
    const copy = [...locations];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setLocations(copy);
  };

  // 6. Item Management
  const handleSaveItem = (itemData, isEditing) => {
    if (isEditing) {
      setItems((prev) => prev.map((i) => (i.id === itemData.id ? itemData : i)));
    } else {
      setItems((prev) => [itemData, ...prev]);
      if (!categories.includes(itemData.category)) {
        setCategories((prev) => [...prev, itemData.category]);
      }
    }
  };

  const handleDeleteItem = (itemId) => {
    if (confirm('Delete this item from the inventory catalog?')) {
      setItems((prev) => prev.filter((i) => i.id !== itemId));
    }
  };

  // 7. Category Management
  const handleAddCategory = (newCat) => {
    const trimmed = newCat.trim();
    if (trimmed && !categories.includes(trimmed)) {
      setCategories((prev) => [...prev, trimmed]);
    }
  };

  const handleDeleteCategory = (cat) => {
    if (cat === 'All Categories') return;
    if (items.some((i) => i.category === cat)) {
      alert(`Cannot delete "${cat}" because items are assigned to it.`);
      return;
    }
    setCategories((prev) => prev.filter((c) => c !== cat));
  };

  // 8. Backup / Reset
  const handleResetData = () => {
    setItems(INITIAL_ITEMS);
    setLocations(INITIAL_LOCATIONS);
    setMovements(INITIAL_MOVEMENTS);
    setCategories(INITIAL_CATEGORIES);
    setWorkers(INITIAL_WORKERS);
    setCompany(DEFAULT_COMPANY);
  };

  const handleImportData = (backupJson) => {
    if (backupJson.items) setItems(backupJson.items);
    if (backupJson.locations) setLocations(backupJson.locations);
    if (backupJson.movements) setMovements(backupJson.movements);
    if (backupJson.categories) setCategories(backupJson.categories);
    if (backupJson.company) setCompany(backupJson.company);
  };

  const pendingOrdersCount = movements.filter(
    (m) => m.type === 'TRANSFER' && m.status === 'PENDING'
  ).length;

  return (
    <div className="app-container">
      {/* Top Header */}
      <Header
        company={company}
        appVersion={appVersion}
        availableUpdate={availableUpdate}
        onOpenStockIn={() => {
          setPreselectedItem(null);
          setIsStockInOpen(true);
        }}
        onOpenStockOut={() => {
          setPreselectedItem(null);
          setIsStockOutOpen(true);
        }}
        onOpenWorkerMove={() => {
          setPreselectedItem(null);
          setIsWorkerMoveOpen(true);
        }}
        onOpenAdjust={() => {
          setPreselectedItem(null);
          setIsAdjustOpen(true);
        }}
        onOpenLocations={() => setIsLocationModalOpen(true)}
        onOpenAddItem={() => {
          setItemToEdit(null);
          setIsItemFormOpen(true);
        }}
        onOpenBackup={() => setIsBackupOpen(true)}
        pendingOrdersCount={pendingOrdersCount}
      />

      {/* Dynamic KPI & Location Cards */}
      <KpiCards
        items={items}
        locations={locations}
        movements={movements}
        selectedLocationFilter={selectedLocationFilter}
        onSelectLocationFilter={(locId) => {
          setSelectedLocationFilter(locId);
          setActiveTab('inventory');
        }}
        onSelectStatusFilter={(st) => {
          setStatusFilter(st);
          setActiveTab('inventory');
        }}
        onOpenWorkerMove={() => {
          setPreselectedItem(null);
          setIsWorkerMoveOpen(true);
        }}
      />

      {/* Main Navigation Tabs */}
      <div className="nav-tabs-wrapper">
        <button
          className={`tab-btn ${activeTab === 'inventory' ? 'active' : ''}`}
          onClick={() => setActiveTab('inventory')}
        >
          <Package size={17} />
          <span>Stock & Godown Overview</span>
          <span className="tab-badge">{items.length}</span>
        </button>

        <button
          className={`tab-btn ${activeTab === 'ledger' ? 'active' : ''}`}
          onClick={() => setActiveTab('ledger')}
        >
          <History size={17} />
          <span>Movement & Inward Ledger</span>
          <span className="tab-badge">{movements.length}</span>
        </button>

        <button
          className={`tab-btn ${activeTab === 'godowns' ? 'active' : ''}`}
          onClick={() => setActiveTab('godowns')}
        >
          <Warehouse size={17} />
          <span>Godown-Wise Breakdown</span>
          <span className="tab-badge">{locations.length}</span>
        </button>
      </div>

      {/* Main Content Area */}
      <main>
        {activeTab === 'inventory' && (
          <InventoryCatalog
            items={items}
            locations={locations}
            categories={categories}
            movements={movements}
            selectedLocationFilter={selectedLocationFilter}
            setSelectedLocationFilter={setSelectedLocationFilter}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            onQuickStockIn={(item) => {
              setPreselectedItem(item);
              setIsStockInOpen(true);
            }}
            onQuickStockOut={(item) => {
              setPreselectedItem(item);
              setIsStockOutOpen(true);
            }}
            onQuickMove={(item) => {
              setPreselectedItem(item);
              setIsWorkerMoveOpen(true);
            }}
            onQuickAdjust={(item) => {
              setPreselectedItem(item);
              setIsAdjustOpen(true);
            }}
            onEditItem={(item) => {
              setItemToEdit(item);
              setIsItemFormOpen(true);
            }}
            onDeleteItem={handleDeleteItem}
            onOpenCategoryModal={() => setIsCategoryModalOpen(true)}
            onOpenLocationModal={() => setIsLocationModalOpen(true)}
            onOpenWorkerMove={() => {
              setPreselectedItem(null);
              setIsWorkerMoveOpen(true);
            }}
          />
        )}

        {activeTab === 'ledger' && (
          <MovementLedger
            movements={movements}
            locations={locations}
            company={company}
            onDeleteMovement={(id) => setMovements((prev) => prev.filter((m) => m.id !== id))}
            onClearMovements={() => setMovements([])}
          />
        )}

        {activeTab === 'godowns' && (
          <div className="content-card">
            <div className="card-title-row">
              <div>
                <h2 className="card-title">
                  <Warehouse size={20} style={{ color: '#d97706' }} />
                  <span>Godown & Store-Wise Inventory Breakdown</span>
                </h2>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                  View exact items stored inside each Store & Godown, or add/remove godowns dynamically
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setIsLocationModalOpen(true)}
                >
                  <Plus size={15} />
                  <span>Add / Manage Godowns</span>
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: '#2563eb', color: '#fff', border: 'none' }}
                  onClick={() => {
                    setPreselectedItem(null);
                    setIsWorkerMoveOpen(true);
                  }}
                >
                  <Truck size={15} />
                  <span>Transfer Between Godowns</span>
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.15rem' }}>
              {locations.map((loc) => {
                const isStore = loc.type === 'STORE';
                const storedItems = items.filter((it) => getItemStockAtLocation(it, loc.id) > 0);

                return (
                  <div
                    key={loc.id}
                    style={{
                      background: '#f8fafc',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '12px',
                      padding: '1.1rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', paddingBottom: '0.6rem', borderBottom: '1px solid var(--border-subtle)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        <div style={{ padding: '6px', borderRadius: '8px', background: isStore ? '#d1fae5' : '#fef3c7', color: isStore ? '#059669' : '#d97706' }}>
                          {isStore ? <Store size={18} /> : <Warehouse size={18} />}
                        </div>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>{loc.name}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>{loc.description}</div>
                        </div>
                      </div>
                      <span className="badge badge-gray">{storedItems.length} Items</span>
                    </div>

                    {storedItems.length === 0 ? (
                      <div style={{ padding: '1.25rem 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                        No stock currently in {loc.name}.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                        {storedItems.map((it) => {
                          const qty = getItemStockAtLocation(it, loc.id);
                          return (
                            <div
                              key={it.id}
                              style={{
                                background: '#ffffff',
                                padding: '0.5rem 0.75rem',
                                borderRadius: '8px',
                                border: '1px solid #e2e8f0',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '0.5rem',
                              }}
                            >
                              <span style={{ fontWeight: 600, fontSize: '0.84rem', color: '#0f172a' }}>{it.name}</span>
                              <span className="mono" style={{ fontWeight: 800, fontSize: '0.85rem', color: '#059669', whiteSpace: 'nowrap' }}>
                                {formatCompoundQty(qty, it)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <StockInModal
        isOpen={isStockInOpen}
        onClose={() => setIsStockInOpen(false)}
        items={items}
        locations={locations}
        workers={workers}
        preselectedItem={preselectedItem}
        onSubmitStockIn={handleStockInSubmit}
      />

      <StockOutModal
        isOpen={isStockOutOpen}
        onClose={() => setIsStockOutOpen(false)}
        items={items}
        locations={locations}
        workers={workers}
        preselectedItem={preselectedItem}
        onSubmitStockOut={handleStockOutSubmit}
      />

      <StockAdjustModal
        isOpen={isAdjustOpen}
        onClose={() => setIsAdjustOpen(false)}
        items={items}
        locations={locations}
        workers={workers}
        preselectedItem={preselectedItem}
        onSubmitAdjustment={handleAdjustmentSubmit}
      />

      <WorkerMovementModal
        isOpen={isWorkerMoveOpen}
        onClose={() => setIsWorkerMoveOpen(false)}
        items={items}
        locations={locations}
        workers={workers}
        movements={movements}
        company={company}
        initialItemToMove={preselectedItem}
        onCreateOrder={handleCreateOrder}
        onConfirmOrder={handleConfirmOrder}
        onCancelOrder={handleCancelOrder}
      />

      <ItemFormModal
        isOpen={isItemFormOpen}
        onClose={() => {
          setIsItemFormOpen(false);
          setItemToEdit(null);
        }}
        itemToEdit={itemToEdit}
        categories={categories}
        locations={locations}
        onSaveItem={handleSaveItem}
        onAddCategory={handleAddCategory}
      />

      <LocationManagerModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        locations={locations}
        items={items}
        onAddLocation={handleAddLocation}
        onUpdateLocation={handleUpdateLocation}
        onDeleteLocation={handleDeleteLocation}
        onReorderLocation={handleReorderLocation}
      />

      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        products={items}
        onAddCategory={handleAddCategory}
        onDeleteCategory={handleDeleteCategory}
      />

      <BackupModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
        items={items}
        locations={locations}
        movements={movements}
        categories={categories}
        company={company}
        onUpdateCompany={setCompany}
        onResetData={handleResetData}
        onImportData={handleImportData}
      />
    </div>
  );
}
