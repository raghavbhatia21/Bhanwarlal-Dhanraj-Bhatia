import React, { useState, useEffect } from 'react';
import { X, SlidersHorizontal } from 'lucide-react';
import { toSubUnits, formatCompoundQty, getItemStockAtLocation } from '../utils/inventoryUtils';

export function StockAdjustModal({
  isOpen,
  onClose,
  items,
  locations,
  workers = [],
  preselectedItem,
  onSubmitAdjustment,
}) {
  const [selectedItemId, setSelectedItemId] = useState('');
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [locationId, setLocationId] = useState('');
  const [mode, setMode] = useState('ADD'); // 'ADD' | 'SUBTRACT'
  const [bulkQty, setBulkQty] = useState('');
  const [subQty, setSubQty] = useState('');
  const [reason, setReason] = useState('Physical Count Correction');
  const [workerName, setWorkerName] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setEntryDate(new Date().toISOString().split('T')[0]);
    setSelectedItemId(preselectedItem?.id || (items.length > 0 ? items[0].id : ''));
    setLocationId(locations[0]?.id || '');
    setMode('ADD');
    setBulkQty('');
    setSubQty('');
    setReason('Physical Count Correction');
    setWorkerName(workers[0] || '');
  }, [isOpen, preselectedItem, items, locations]);

  if (!isOpen) return null;

  const currentItem = items.find((i) => i.id === selectedItemId) || items[0];
  const ratio = Number(currentItem?.subUnitsPerBulk) || 1;
  const availableAtLoc = currentItem ? getItemStockAtLocation(currentItem, locationId) : 0;
  const deltaSub = toSubUnits(bulkQty, subQty, ratio);
  const isOverLimit = mode === 'SUBTRACT' && deltaSub > availableAtLoc;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!currentItem || !locationId) return;
    if (deltaSub <= 0) {
      alert('Please enter a valid adjustment quantity.');
      return;
    }
    if (isOverLimit) {
      alert(`Cannot subtract more than available stock (${formatCompoundQty(availableAtLoc, currentItem)}).`);
      return;
    }

    const loc = locations.find((l) => l.id === locationId);

    onSubmitAdjustment({
      item: currentItem,
      date: entryDate,
      locationId,
      locationName: loc?.name || 'Godown',
      mode,
      deltaSubUnits: mode === 'ADD' ? deltaSub : -deltaSub,
      bulkQty: Number(bulkQty) || 0,
      subQty: Number(subQty) || 0,
      totalSubUnits: deltaSub,
      reason: reason.trim() || 'Stock Adjustment',
      workerName: workerName.trim() || 'Manager',
    });
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content" style={{ maxWidth: '580px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ padding: '7px', background: 'rgba(124, 58, 237, 0.12)', borderRadius: '8px', color: '#7c3aed' }}>
              <SlidersHorizontal size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: '#0f172a', margin: 0 }}>
                Adjust Stock (+ / - Correction)
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                Directly add or subtract stock at any specific Store or Godown
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group-full">
                <label className="form-label form-label-required">Select Item</label>
                <select
                  className="select-field"
                  style={{ width: '100%' }}
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  required
                >
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>{it.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label form-label-required">Date</label>
                <input
                  type="date"
                  className="input-field"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="form-label form-label-required">Select Location</label>
                <select
                  className="select-field"
                  style={{ width: '100%' }}
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                  required
                >
                  {locations.map((loc) => {
                    const stk = currentItem ? getItemStockAtLocation(currentItem, loc.id) : 0;
                    return (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} — ({currentItem ? formatCompoundQty(stk, currentItem) : 0})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Add vs Subtract Toggle */}
              <div className="form-group-full">
                <label className="form-label form-label-required">Adjustment Action</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                  <button
                    type="button"
                    onClick={() => setMode('ADD')}
                    className={`btn ${mode === 'ADD' ? 'btn-primary' : 'btn-outline'}`}
                    style={{ justifyContent: 'center' }}
                  >
                    ➕ Add Stock (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('SUBTRACT')}
                    className={`btn ${mode === 'SUBTRACT' ? 'btn-danger' : 'btn-outline'}`}
                    style={{ justifyContent: 'center' }}
                  >
                    ➖ Subtract Stock (-)
                  </button>
                </div>
              </div>

              {/* Compound Qty */}
              <div
                className="form-group-full"
                style={{
                  background: '#f8fafc',
                  border: `1px solid ${isOverLimit ? '#e11d48' : '#cbd5e1'}`,
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
                  <label className="form-label form-label-required" style={{ margin: 0 }}>
                    {mode === 'ADD' ? 'Quantity to Add' : 'Quantity to Subtract'}
                  </label>
                  {currentItem && (
                    <span style={{ fontSize: '0.76rem', color: '#475569' }}>
                      Current: <strong>{formatCompoundQty(availableAtLoc, currentItem)}</strong>
                    </span>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: ratio > 1 ? '1fr 1fr' : '1fr', gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                      {currentItem?.bulkUnit || 'Bulk'}
                    </div>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className="input-field mono"
                      placeholder="0"
                      value={bulkQty}
                      onChange={(e) => setBulkQty(e.target.value)}
                    />
                  </div>
                  {ratio > 1 && (
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                        + Loose {currentItem?.subUnit || 'Packet'}
                      </div>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className="input-field mono"
                        placeholder="0"
                        value={subQty}
                        onChange={(e) => setSubQty(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                {isOverLimit && (
                  <div style={{ color: '#e11d48', fontSize: '0.76rem', fontWeight: 700, marginTop: '0.4rem' }}>
                    ⚠️ Cannot subtract more than current stock at this location.
                  </div>
                )}
              </div>

              <div>
                <label className="form-label form-label-required">Reason</label>
                <input
                  type="text"
                  className="input-field"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="form-label">Checked By (Worker / Manager)</label>
                <input
                  type="text"
                  className="input-field"
                  value={workerName}
                  onChange={(e) => setWorkerName(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isOverLimit}>
              Save Adjustment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
