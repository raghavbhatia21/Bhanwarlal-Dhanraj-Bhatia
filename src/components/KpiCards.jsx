import React from 'react';
import { Package, AlertTriangle, Warehouse, Store, Truck } from 'lucide-react';
import {
  getItemTotalSubUnits,
  getItemStockAtLocation,
  isItemLowStock,
} from '../utils/inventoryUtils';

export function KpiCards({
  items,
  locations,
  movements,
  selectedLocationFilter,
  onSelectLocationFilter,
  onSelectStatusFilter,
  onOpenWorkerMove,
}) {
  const lowStockCount = items.filter((it) => isItemLowStock(it)).length;
  const pendingOrdersCount = movements.filter(
    (m) => m.type === 'TRANSFER' && m.status === 'PENDING'
  ).length;

  return (
    <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))' }}>
      {/* Total Items Card */}
      <div
        className="kpi-card"
        style={{ cursor: 'pointer', borderColor: selectedLocationFilter === 'ALL' ? '#059669' : undefined }}
        onClick={() => {
          onSelectLocationFilter('ALL');
          onSelectStatusFilter('ALL');
        }}
      >
        <div className="kpi-header">
          <span className="kpi-label">Total Items</span>
          <div className="kpi-icon" style={{ background: 'rgba(5, 150, 105, 0.12)', color: '#059669' }}>
            <Package size={18} />
          </div>
        </div>
        <div className="kpi-value mono">{items.length}</div>
        <div className="kpi-sub">
          {lowStockCount > 0 ? (
            <span style={{ color: '#d97706', fontWeight: 700 }}>
              ⚠️ {lowStockCount} Low Stock Alert{lowStockCount > 1 ? 's' : ''}
            </span>
          ) : (
            <span style={{ color: '#059669' }}>✅ All Stock Healthy</span>
          )}
        </div>
      </div>

      {/* Pending Worker Orders Card */}
      <div
        className="kpi-card"
        style={{ cursor: 'pointer', borderColor: pendingOrdersCount > 0 ? '#f59e0b' : undefined }}
        onClick={onOpenWorkerMove}
      >
        <div className="kpi-header">
          <span className="kpi-label">Worker Orders</span>
          <div className="kpi-icon" style={{ background: 'rgba(37, 99, 235, 0.12)', color: '#2563eb' }}>
            <Truck size={18} />
          </div>
        </div>
        <div className="kpi-value mono" style={{ color: pendingOrdersCount > 0 ? '#d97706' : '#0f172a' }}>
          {pendingOrdersCount} Pending
        </div>
        <div className="kpi-sub">Click to assign or confirm receipt</div>
      </div>

      {/* Dynamic Location Cards (Store, Godown 1, Godown 2, etc.) */}
      {locations.map((loc) => {
        const isStore = loc.type === 'STORE';
        let activeItems = 0;
        let bulkSummary = 0;

        items.forEach((it) => {
          const qtySub = getItemStockAtLocation(it, loc.id);
          if (qtySub > 0) {
            activeItems += 1;
            const ratio = Math.max(1, Number(it.subUnitsPerBulk) || 1);
            bulkSummary += Math.floor(qtySub / ratio);
          }
        });

        const isSelected = selectedLocationFilter === loc.id;

        return (
          <div
            key={loc.id}
            className="kpi-card"
            style={{
              cursor: 'pointer',
              borderColor: isSelected ? '#2563eb' : undefined,
              background: isSelected ? '#eff6ff' : undefined,
            }}
            onClick={() => onSelectLocationFilter(isSelected ? 'ALL' : loc.id)}
            title={`Click to filter inventory in ${loc.name}`}
          >
            <div className="kpi-header">
              <span className="kpi-label">{loc.name}</span>
              <div
                className="kpi-icon"
                style={{
                  background: isStore ? 'rgba(5, 150, 105, 0.12)' : 'rgba(217, 119, 6, 0.12)',
                  color: isStore ? '#059669' : '#d97706',
                }}
              >
                {isStore ? <Store size={18} /> : <Warehouse size={18} />}
              </div>
            </div>
            <div className="kpi-value mono">{activeItems} Items</div>
            <div className="kpi-sub">
              ~{bulkSummary} Bulk Units • {isStore ? 'Store' : 'Godown'}
            </div>
          </div>
        );
      })}
    </div>
  );
}
