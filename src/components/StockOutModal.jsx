import React, { useState, useEffect } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { toSubUnits, formatCompoundQty, getItemStockAtLocation } from '../utils/inventoryUtils';

export function StockOutModal({
  isOpen,
  onClose,
  items,
  locations,
  workers = [],
  preselectedItem,
  onSubmitStockOut,
}) {
  const [selectedItemId, setSelectedItemId] = useState('');
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [fromLocationId, setFromLocationId] = useState('');
  const [party, setParty] = useState('');
  const [workerName, setWorkerName] = useState('');
  const [bulkQty, setBulkQty] = useState('');
  const [subQty, setSubQty] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setEntryDate(new Date().toISOString().split('T')[0]);
    const activeItem = preselectedItem || items[0];
    setSelectedItemId(activeItem?.id || '');

    // Default to first location that has stock, or first location
    if (activeItem) {
      const locWithStock = locations.find((l) => getItemStockAtLocation(activeItem, l.id) > 0);
      setFromLocationId(locWithStock?.id || locations[0]?.id || '');
    } else {
      setFromLocationId(locations[0]?.id || '');
    }

    setParty('');
    setWorkerName(workers[0] || '');
    setBulkQty('');
    setSubQty('');
    setNotes('');
  }, [isOpen, preselectedItem, items, locations]);

  if (!isOpen) return null;

  const currentItem = items.find((i) => i.id === selectedItemId) || items[0];
  const ratio = Number(currentItem?.subUnitsPerBulk) || 1;
  const availableAtLoc = currentItem ? getItemStockAtLocation(currentItem, fromLocationId) : 0;
  const totalDeductSub = toSubUnits(bulkQty, subQty, ratio);
  const isOverLimit = totalDeductSub > availableAtLoc;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!currentItem || !fromLocationId) {
      alert('Please select an item and source location.');
      return;
    }
    if (totalDeductSub <= 0) {
      alert('Please enter a valid quantity.');
      return;
    }
    if (isOverLimit) {
      alert(`Insufficient stock at selected location! Available: ${formatCompoundQty(availableAtLoc, currentItem)}.`);
      return;
    }

    const fromLoc = locations.find((l) => l.id === fromLocationId);

    onSubmitStockOut({
      item: currentItem,
      date: entryDate,
      fromLocationId,
      fromLocationName: fromLoc?.name || 'Store',
      party: party.trim() || 'Counter / Dispatch',
      workerName: workerName.trim() || 'Staff',
      bulkQty: Number(bulkQty) || 0,
      subQty: Number(subQty) || 0,
      totalSubUnits: totalDeductSub,
      notes: notes.trim(),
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
      <div className="modal-content" style={{ maxWidth: '600px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ padding: '7px', background: 'rgba(217, 119, 6, 0.12)', borderRadius: '8px', color: '#d97706' }}>
              <ArrowUpRight size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: '#0f172a', margin: 0 }}>
                Stock Out / Dispatch (माल बाहर भेजा)
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                Deduct Katta + Loose Packets from a Store or Godown (Quantity only)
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
              {/* Item Select */}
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
                    <option key={it.id} value={it.id}>
                      {it.name} ({it.subUnitsPerBulk > 1 ? `1 ${it.bulkUnit} = ${it.subUnitsPerBulk} ${it.subUnit}` : it.bulkUnit})
                    </option>
                  ))}
                </select>
              </div>

              {/* Date */}
              <div>
                <label className="form-label form-label-required">Dispatch Date (तारीख)</label>
                <input
                  type="date"
                  className="input-field"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  required
                />
              </div>

              {/* From Location */}
              <div>
                <label className="form-label form-label-required">Take From Location (कहां से निकाला)</label>
                <select
                  className="select-field"
                  style={{ width: '100%' }}
                  value={fromLocationId}
                  onChange={(e) => setFromLocationId(e.target.value)}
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
                {currentItem && (
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: availableAtLoc > 0 ? '#059669' : '#e11d48', marginTop: '3px' }}>
                    Available here: {formatCompoundQty(availableAtLoc, currentItem)}
                  </div>
                )}
              </div>

              {/* Sent To / Party */}
              <div>
                <label className="form-label">Sent To / Party (कहां भेजा)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Counter Sale, Customer, Party..."
                  value={party}
                  onChange={(e) => setParty(e.target.value)}
                />
              </div>

              {/* Handled by Worker */}
              <div>
                <label className="form-label">Handled By (Worker)</label>
                <input
                  type="text"
                  list="outward-workers-list"
                  className="input-field"
                  placeholder="Worker name..."
                  value={workerName}
                  onChange={(e) => setWorkerName(e.target.value)}
                />
                <datalist id="outward-workers-list">
                  {workers.map((w) => (
                    <option key={w} value={w} />
                  ))}
                </datalist>
              </div>

              {/* Compound Quantity */}
              <div
                className="form-group-full"
                style={{
                  background: '#fffbeb',
                  border: `1px solid ${isOverLimit ? '#f43f5e' : '#fcd34d'}`,
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                }}
              >
                <label className="form-label form-label-required" style={{ color: '#92400e', marginBottom: '0.5rem' }}>
                  Quantity to Deduct (कितना माल गया)
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: ratio > 1 ? '1fr 1fr' : '1fr', gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#b45309', marginBottom: '3px' }}>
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
                      onFocus={(e) => e.target.select()}
                    />
                  </div>

                  {ratio > 1 && (
                    <div>
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#b45309', marginBottom: '3px' }}>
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
                        onFocus={(e) => e.target.select()}
                      />
                    </div>
                  )}
                </div>

                {totalDeductSub > 0 && currentItem && (
                  <div style={{ marginTop: '0.55rem', fontSize: '0.82rem', fontWeight: 700, color: isOverLimit ? '#e11d48' : '#92400e' }}>
                    {isOverLimit
                      ? `⚠️ Exceeds available stock (${formatCompoundQty(availableAtLoc, currentItem)})`
                      : `Deducting: ${formatCompoundQty(totalDeductSub, currentItem)} (Remaining: ${formatCompoundQty(availableAtLoc - totalDeductSub, currentItem)})`}
                  </div>
                )}
              </div>

              {/* Notes */}
              <div className="form-group-full">
                <label className="form-label">Notes / Slip Ref (Optional)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Optional remark..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-amber" disabled={isOverLimit}>
              <ArrowUpRight size={16} />
              <span>Confirm Stock Out</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
