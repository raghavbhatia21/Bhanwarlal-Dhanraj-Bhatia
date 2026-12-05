import React, { useState, useMemo } from 'react';
import {
  History,
  ArrowDownLeft,
  ArrowUpRight,
  Truck,
  SlidersHorizontal,
  Search,
  FileSpreadsheet,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatDate,
  formatDateTime,
  formatMovementItemQty,
} from '../utils/inventoryUtils';
import {
  printMovementOrderSlip,
  printConfirmationReceipt,
  printSingleMovementSlip,
} from '../utils/printUtils';

export function MovementLedger({
  movements,
  locations,
  company,
  onDeleteMovement,
  onClearMovements,
}) {
  const [filterType, setFilterType] = useState('ALL');
  const [filterLocation, setFilterLocation] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const filteredMovements = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return movements.filter((mov) => {
      const matchesType = filterType === 'ALL' || mov.type === filterType;

      const matchesLocation =
        filterLocation === 'ALL' ||
        mov.fromLocationId === filterLocation ||
        mov.toLocationId === filterLocation;

      const itemNames = (mov.items || []).map((i) => i.itemName.toLowerCase()).join(' ');
      const matchesQuery =
        !q ||
        itemNames.includes(q) ||
        (mov.workerName && mov.workerName.toLowerCase().includes(q)) ||
        (mov.source && mov.source.toLowerCase().includes(q)) ||
        (mov.orderNo && mov.orderNo.toLowerCase().includes(q)) ||
        (mov.receiptNo && mov.receiptNo.toLowerCase().includes(q)) ||
        (mov.notes && mov.notes.toLowerCase().includes(q));

      const movDate = mov.date || (mov.createdAt ? mov.createdAt.split('T')[0] : '');
      let matchesDate = true;
      if (startDate && movDate < startDate) matchesDate = false;
      if (endDate && movDate > endDate) matchesDate = false;

      return matchesType && matchesLocation && matchesQuery && matchesDate;
    });
  }, [movements, filterType, filterLocation, searchQuery, startDate, endDate]);

  const exportCSV = () => {
    const headers = [
      'Date',
      'Type',
      'Order/Ref No',
      'Receipt No',
      'Status',
      'Worker Name',
      'From / Source',
      'To / Destination',
      'Items & Quantities',
      'Notes',
    ];
    const rows = filteredMovements.map((m) => [
      m.date || (m.createdAt ? m.createdAt.split('T')[0] : ''),
      m.type,
      m.orderNo || '',
      m.receiptNo || '',
      m.status || 'CONFIRMED',
      `"${(m.workerName || '').replace(/"/g, '""')}"`,
      `"${(m.fromLocationName || m.source || '').replace(/"/g, '""')}"`,
      `"${(m.toLocationName || '').replace(/"/g, '""')}"`,
      `"${(m.items || []).map((it) => `${it.itemName}: ${formatMovementItemQty(it)}`).join('; ').replace(/"/g, '""')}"`,
      `"${(m.notes || '').replace(/"/g, '""')}"`,
    ]);

    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute('download', `bdb_movement_ledger_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="content-card">
      <div className="card-title-row">
        <div>
          <h2 className="card-title">
            <History size={20} style={{ color: '#2563eb' }} />
            <span>Inward, Worker Movement & Dispatch Ledger</span>
          </h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
            Complete history of where stock came from, who moved it, from where to where, and when — with instant Order & Receipt reprints
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCSV}>
            <FileSpreadsheet size={15} />
            <span>Export CSV</span>
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
            <Printer size={15} />
            <span>Print Ledger</span>
          </button>
          {movements.length > 0 && onClearMovements && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ color: '#e11d48', borderColor: '#fecdd3' }}
              onClick={() => {
                if (confirm('Clear all movement history logs? (Current stock quantities will NOT be changed)')) {
                  onClearMovements();
                }
              }}
            >
              <Trash2 size={14} />
              <span>Clear Logs</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="input-field"
            placeholder="Search by Worker, Item, Source, Order/Receipt #..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <select className="select-field" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
          <option value="ALL">All Activities</option>
          <option value="INWARD">📥 Inward (Maal Aaya)</option>
          <option value="TRANSFER">🚚 Worker Transfers</option>
          <option value="OUTWARD">📤 Stock Out / Dispatch</option>
          <option value="ADJUSTMENT">⚖️ Adjustments (+/-)</option>
        </select>

        <select className="select-field" value={filterLocation} onChange={(e) => setFilterLocation(e.target.value)}>
          <option value="ALL">All Locations</option>
          {locations.map((loc) => (
            <option key={loc.id} value={loc.id}>📍 {loc.name}</option>
          ))}
        </select>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600 }}>From:</span>
          <input
            type="date"
            className="input-field"
            style={{ width: 'auto', padding: '0.4rem 0.5rem', fontSize: '0.8rem' }}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600 }}>To:</span>
          <input
            type="date"
            className="input-field"
            style={{ width: 'auto', padding: '0.4rem 0.5rem', fontSize: '0.8rem' }}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
          {(startDate || endDate) && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => { setStartDate(''); setEndDate(''); }}
              style={{ padding: '0.35rem 0.55rem', fontSize: '0.74rem', color: '#e11d48' }}
            >
              <X size={13} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {filteredMovements.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
          <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>No movement records found.</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="modern-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type & Ref</th>
                <th>Item & Quantity</th>
                <th>From ➔ To / Source</th>
                <th>Worker</th>
                <th>Notes</th>
                <th className="actions-col" style={{ textAlign: 'center' }}>Print / Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredMovements.map((mov) => {
                const isIn = mov.type === 'INWARD';
                const isTransfer = mov.type === 'TRANSFER';
                const isOut = mov.type === 'OUTWARD';
                const isAdj = mov.type === 'ADJUSTMENT';

                return (
                  <tr key={mov.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                      <div style={{ fontWeight: 700 }}>{formatDate(mov.date || mov.createdAt)}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {formatDateTime(mov.confirmedAt || mov.createdAt).split(',')[1] || ''}
                      </div>
                    </td>

                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'flex-start' }}>
                        {isIn && (
                          <span className="badge badge-emerald">
                            <ArrowDownLeft size={12} /> Inward
                          </span>
                        )}
                        {isTransfer && (
                          <span className={`badge ${mov.status === 'CONFIRMED' ? 'badge-blue' : 'badge-amber'}`}>
                            <Truck size={12} /> {mov.status === 'CONFIRMED' ? 'Transfer Confirmed' : 'Pending Order'}
                          </span>
                        )}
                        {isOut && (
                          <span className="badge badge-amber">
                            <ArrowUpRight size={12} /> Dispatch
                          </span>
                        )}
                        {isAdj && (
                          <span className="badge badge-purple">
                            <SlidersHorizontal size={12} /> Adjustment
                          </span>
                        )}
                        <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                          {mov.receiptNo ? `${mov.orderNo} / ${mov.receiptNo}` : mov.orderNo}
                        </span>
                      </div>
                    </td>

                    <td>
                      {(mov.items || []).map((it, idx) => (
                        <div key={idx} style={{ marginBottom: idx < mov.items.length - 1 ? '4px' : 0 }}>
                          <span style={{ fontWeight: 700, fontSize: '0.86rem' }}>{it.itemName}</span>
                          <div className="mono" style={{ fontSize: '0.82rem', fontWeight: 800, color: isOut ? '#d97706' : '#059669' }}>
                            {formatMovementItemQty(it)}
                          </div>
                        </div>
                      ))}
                    </td>

                    <td style={{ fontSize: '0.82rem' }}>
                      {isIn && (
                        <div>
                          <span style={{ color: 'var(--text-secondary)' }}>From: <strong>{mov.source || mov.fromLocationName}</strong></span>
                          <br />
                          <span style={{ color: '#059669', fontWeight: 700 }}>➔ Placed in: {mov.toLocationName}</span>
                        </div>
                      )}
                      {isTransfer && (
                        <div style={{ fontWeight: 700 }}>
                          <span style={{ color: '#b45309' }}>{mov.fromLocationName}</span>
                          <span> ➔ </span>
                          <span style={{ color: '#059669' }}>{mov.toLocationName}</span>
                        </div>
                      )}
                      {isOut && (
                        <div>
                          <span style={{ color: '#b45309', fontWeight: 700 }}>From: {mov.fromLocationName}</span>
                          <br />
                          <span style={{ color: 'var(--text-secondary)' }}>➔ To: <strong>{mov.source || mov.toLocationName}</strong></span>
                        </div>
                      )}
                      {isAdj && (
                        <div style={{ fontWeight: 700, color: '#7c3aed' }}>
                          Location: {mov.toLocationName || mov.fromLocationName}
                        </div>
                      )}
                    </td>

                    <td style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                      {mov.workerName || '—'}
                    </td>

                    <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', maxWidth: '180px' }}>
                      {mov.notes || '—'}
                    </td>

                    <td className="actions-col">
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
                        {isTransfer ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                              onClick={() => printMovementOrderSlip(mov, company)}
                              title="Print Order Slip"
                            >
                              <Printer size={12} /> Order
                            </button>
                            {mov.status === 'CONFIRMED' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                                onClick={() => printConfirmationReceipt(mov, company)}
                                title="Print Confirmation Receipt"
                              >
                                <Printer size={12} /> Receipt
                              </button>
                            )}
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                            onClick={() => printSingleMovementSlip(mov, company)}
                            title="Print Slip"
                          >
                            <Printer size={12} /> Slip
                          </button>
                        )}

                        {onDeleteMovement && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: '0.25rem 0.45rem', color: '#e11d48', borderColor: '#fecdd3' }}
                            onClick={() => {
                              if (confirm('Delete this log entry?')) onDeleteMovement(mov.id);
                            }}
                            title="Delete Log"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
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
