import React, { useState, useMemo } from 'react';
import {
  Search,
  Package,
  Edit2,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  Truck,
  SlidersHorizontal,
  Tag,
  Info,
  Warehouse,
} from 'lucide-react';
import {
  getItemTotalSubUnits,
  getItemStockAtLocation,
  formatCompoundQty,
  isItemLowStock,
} from '../utils/inventoryUtils';

export function InventoryCatalog({
  items,
  locations,
  categories,
  movements = [],
  selectedLocationFilter,
  setSelectedLocationFilter,
  statusFilter,
  setStatusFilter,
  onQuickStockIn,
  onQuickStockOut,
  onQuickMove,
  onQuickAdjust,
  onEditItem,
  onDeleteItem,
  onOpenCategoryModal,
  onOpenLocationModal,
  onOpenWorkerMove,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');

  const pendingOrders = movements.filter(
    (m) => m.type === 'TRANSFER' && m.status === 'PENDING'
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return items.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.category && item.category.toLowerCase().includes(q));

      const matchesCategory =
        selectedCategory === 'All Categories' || item.category === selectedCategory;

      const matchesLocation =
        selectedLocationFilter === 'ALL' ||
        getItemStockAtLocation(item, selectedLocationFilter) > 0;

      const total = getItemTotalSubUnits(item);
      const isLow = isItemLowStock(item);

      let matchesStatus = true;
      if (statusFilter === 'LOW_STOCK') matchesStatus = isLow && total > 0;
      else if (statusFilter === 'OUT_OF_STOCK') matchesStatus = total === 0;
      else if (statusFilter === 'HEALTHY') matchesStatus = !isLow && total > 0;

      return matchesSearch && matchesCategory && matchesLocation && matchesStatus;
    });
  }, [items, searchQuery, selectedCategory, selectedLocationFilter, statusFilter]);

  return (
    <div className="content-card">
      <div className="card-title-row">
        <div>
          <h2 className="card-title">
            <Package size={20} style={{ color: '#059669' }} />
            <span>Live Godown & Store Stock Overview</span>
          </h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
            Complete view of every item, its packaging unit rule, total stock, and exact stock in each Store & Godown
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onOpenLocationModal}
        >
          <Warehouse size={14} />
          <span>+ Add / Edit Godowns</span>
        </button>
      </div>

      {/* Active Worker Orders Alert Banner */}
      {pendingOrders.length > 0 && (
        <div
          style={{
            background: '#fffbeb',
            border: '1px solid #fcd34d',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            marginBottom: '1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.85rem', color: '#92400e', fontWeight: 600 }}>
            <Truck size={18} style={{ color: '#d97706' }} />
            <span>
              <strong>{pendingOrders.length} Worker Movement Order{pendingOrders.length > 1 ? 's' : ''}</strong> currently awaiting placement confirmation:{' '}
              {pendingOrders.map((o) => `${o.orderNo} (${o.workerName}: ${o.fromLocationName} ➔ ${o.toLocationName})`).join(' • ')}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onOpenWorkerMove}
            style={{ background: '#d97706', border: 'none' }}
          >
            Confirm & Print Receipt
          </button>
        </div>
      )}

      {/* Filters Bar */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="input-field"
            placeholder="Search item name or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <select
            className="select-field"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <button
            type="button"
            className="btn btn-outline"
            onClick={onOpenCategoryModal}
            style={{ padding: '0.45rem 0.65rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', whiteSpace: 'nowrap' }}
            title="Manage Categories"
          >
            <Tag size={14} style={{ color: '#2563eb' }} />
            <span>+ Category</span>
          </button>
        </div>

        <select
          className="select-field"
          value={selectedLocationFilter}
          onChange={(e) => setSelectedLocationFilter(e.target.value)}
        >
          <option value="ALL">All Locations</option>
          {locations.map((loc) => (
            <option key={loc.id} value={loc.id}>📍 {loc.name}</option>
          ))}
        </select>

        <select
          className="select-field"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Stock Status</option>
          <option value="LOW_STOCK">⚠️ Low Stock</option>
          <option value="OUT_OF_STOCK">❌ Out of Stock (0)</option>
          <option value="HEALTHY">✅ Healthy Stock</option>
        </select>
      </div>

      {/* Inventory Table */}
      {filteredItems.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted)' }}>
          <Info size={38} style={{ margin: '0 auto 0.6rem', opacity: 0.5 }} />
          <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>No items match your filters</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="modern-table">
            <thead>
              <tr>
                <th style={{ minWidth: '210px' }}>Item & Unit Rule</th>
                <th style={{ textAlign: 'right', minWidth: '150px' }}>Total Stock</th>
                {locations.map((loc) => (
                  <th
                    key={loc.id}
                    style={{
                      textAlign: 'right',
                      minWidth: '125px',
                      background: selectedLocationFilter === loc.id ? '#eff6ff' : undefined,
                      color: selectedLocationFilter === loc.id ? '#1d4ed8' : undefined,
                    }}
                  >
                    {loc.type === 'STORE' ? '🏪' : '🏭'} {loc.name}
                  </th>
                ))}
                <th className="actions-col" style={{ textAlign: 'center', minWidth: '250px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const totalSub = getItemTotalSubUnits(item);
                const isLow = isItemLowStock(item);
                const isOut = totalSub === 0;
                const ratio = Number(item.subUnitsPerBulk) || 1;

                return (
                  <tr key={item.id}>
                    {/* Item Name + Category + Unit Rule */}
                    <td>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                        {item.name}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                        <span className="badge badge-gray">{item.category}</span>
                        <span
                          className="badge"
                          style={{ background: '#f3e8ff', color: '#7c3aed', fontSize: '0.72rem' }}
                        >
                          {ratio > 1
                            ? `1 ${item.bulkUnit} = ${ratio} ${item.subUnit}`
                            : `Unit: ${item.bulkUnit}`}
                        </span>
                      </div>
                    </td>

                    {/* Total Stock */}
                    <td style={{ textAlign: 'right' }}>
                      <div
                        className="mono"
                        style={{
                          fontSize: '0.98rem',
                          fontWeight: 800,
                          color: isOut ? '#e11d48' : isLow ? '#d97706' : '#059669',
                        }}
                      >
                        {formatCompoundQty(totalSub, item)}
                      </div>
                      {ratio > 1 && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }} className="mono">
                          ({totalSub} {item.subUnit})
                        </div>
                      )}
                      {isLow && (
                        <div style={{ fontSize: '0.7rem', color: '#d97706', fontWeight: 700 }}>
                          ⚠️ Low Stock
                        </div>
                      )}
                    </td>

                    {/* Per-Location Columns */}
                    {locations.map((loc) => {
                      const locQty = getItemStockAtLocation(item, loc.id);
                      const isColActive = selectedLocationFilter === loc.id;
                      return (
                        <td
                          key={loc.id}
                          style={{
                            textAlign: 'right',
                            background: isColActive ? '#f8fafc' : undefined,
                          }}
                        >
                          {locQty > 0 ? (
                            <span
                              className="mono"
                              style={{
                                fontWeight: 700,
                                fontSize: '0.86rem',
                                color: '#0f172a',
                              }}
                            >
                              {formatCompoundQty(locQty, item)}
                            </span>
                          ) : (
                            <span style={{ color: '#cbd5e1', fontSize: '0.85rem' }}>—</span>
                          )}
                        </td>
                      );
                    })}

                    {/* Actions */}
                    <td className="actions-col">
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ padding: '0.28rem 0.5rem', fontSize: '0.74rem' }}
                          onClick={() => onQuickStockIn(item)}
                          title="Record Stock Inward"
                        >
                          <ArrowDownLeft size={12} /> In
                        </button>

                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ padding: '0.28rem 0.5rem', fontSize: '0.74rem', background: '#2563eb', color: '#fff', border: 'none' }}
                          onClick={() => onQuickMove(item)}
                          title="Move with Worker & Print Receipt"
                        >
                          <Truck size={12} /> Move
                        </button>

                        <button
                          type="button"
                          className="btn btn-amber btn-sm"
                          style={{ padding: '0.28rem 0.5rem', fontSize: '0.74rem' }}
                          onClick={() => onQuickStockOut(item)}
                          title="Stock Out / Dispatch"
                        >
                          <ArrowUpRight size={12} /> Out
                        </button>

                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ padding: '0.28rem 0.45rem' }}
                          onClick={() => onQuickAdjust(item)}
                          title="Adjust (+/-)"
                        >
                          <SlidersHorizontal size={12} />
                        </button>

                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ padding: '0.28rem 0.45rem' }}
                          onClick={() => onEditItem(item)}
                          title="Edit Item & Unit Ratio"
                        >
                          <Edit2 size={12} />
                        </button>

                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ padding: '0.28rem 0.45rem', color: '#e11d48', borderColor: '#fecdd3' }}
                          onClick={() => onDeleteItem(item.id)}
                          title="Delete Item"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
