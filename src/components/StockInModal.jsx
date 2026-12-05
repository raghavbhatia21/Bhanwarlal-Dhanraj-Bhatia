import React, { useState, useEffect } from 'react';
import { X, ArrowDownLeft } from 'lucide-react';
import { toSubUnits, formatCompoundQty, getItemStockAtLocation } from '../utils/inventoryUtils';

export function StockInModal({
  isOpen,
  onClose,
  items,
  locations,
  workers = [],
  preselectedItem,
  onSubmitStockIn,
}) {
  const [selectedItemId, setSelectedItemId] = useState('');
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [toLocationId, setToLocationId] = useState('');
  const [source, setSource] = useState('');
  const [workerName, setWorkerName] = useState('');
  const [bulkQty, setBulkQty] = useState('');
  const [subQty, setSubQty] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setEntryDate(new Date().toISOString().split('T')[0]);
    setSelectedItemId(preselectedItem?.id || (items.length > 0 ? items[0].id : ''));
    setToLocationId(locations[0]?.id || '');
    setSource('');
    setWorkerName(workers[0] || '');
    setBulkQty('');
    setSubQty('');
    setNotes('');
  }, [isOpen, preselectedItem, items, locations]);

  if (!isOpen) return null;

  const currentItem = items.find((i) => i.id === selectedItemId) || items[0];
  const ratio = Number(currentItem?.subUnitsPerBulk) || 1;
  const totalAddedSub = toSubUnits(bulkQty, subQty, ratio);
  const currentLocStock = currentItem ? getItemStockAtLocation(currentItem, toLocationId) : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!currentItem || !toLocationId) {
      alert('Please select an item and destination location.');
      return;
    }
    if (totalAddedSub <= 0) {
      alert('Please enter a valid quantity.');
      return;
    }

    const destLoc = locations.find((l) => l.id === toLocationId);

    onSubmitStockIn({
      item: currentItem,
      date: entryDate,
      toLocationId,
      toLocationName: destLoc?.name || 'Godown',
      source: source.trim() || 'Direct Inward',
      workerName: workerName.trim() || 'Staff',
      bulkQty: Number(bulkQty) || 0,
      subQty: Number(subQty) || 0,
      totalSubUnits: totalAddedSub,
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
            <div style={{ padding: '7px', background: 'rgba(5, 150, 105, 0.12)', borderRadius: '8px', color: '#059669' }}>
              <ArrowDownLeft size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: '#0f172a', margin: 0 }}>
                Record Stock Inward (माल आया)
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                Log incoming stock quantity, date, source, and destination godown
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
                <label className="form-label form-label-required">Inward Date (तारीख)</label>
                <input
                  type="date"
                  className="input-field"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  required
                />
              </div>

              {/* Destination Godown / Store */}
              <div>
                <label className="form-label form-label-required">Place Into Location (कहां रखा)</label>
                <select
                  className="select-field"
                  style={{ width: '100%' }}
                  value={toLocationId}
                  onChange={(e) => setToLocationId(e.target.value)}
                  required
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.type === 'STORE' ? 'Store' : 'Godown'})
                    </option>
                  ))}
                </select>
                {currentItem && (
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
                    Current stock there: <strong>{formatCompoundQty(currentLocStock, currentItem)}</strong>
                  </div>
                )}
              </div>

              {/* Came From / Source */}
              <div>
                <label className="form-label form-label-required">Came From / Source (कहां से आया)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Bikaner Mandi, Factory Plant, Party Name..."
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  required
                />
              </div>

              {/* Handled by Worker */}
              <div>
                <label className="form-label">Received / Placed By (Worker)</label>
                <input
                  type="text"
                  list="inward-workers-list"
                  className="input-field"
                  placeholder="Worker name..."
                  value={workerName}
                  onChange={(e) => setWorkerName(e.target.value)}
                />
                <datalist id="inward-workers-list">
                  {workers.map((w) => (
                    <option key={w} value={w} />
                  ))}
                </datalist>
              </div>

              {/* Compound Quantity */}
              <div
                className="form-group-full"
                style={{
                  background: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                }}
              >
                <label className="form-label form-label-required" style={{ color: '#065f46', marginBottom: '0.5rem' }}>
                  Quantity Received (कितना माल आया)
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: ratio > 1 ? '1fr 1fr' : '1fr', gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#047857', marginBottom: '3px' }}>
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
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#047857', marginBottom: '3px' }}>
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

                {totalAddedSub > 0 && currentItem && (
                  <div style={{ marginTop: '0.55rem', fontSize: '0.82rem', fontWeight: 700, color: '#065f46' }}>
                    Adding: {formatCompoundQty(totalAddedSub, currentItem)}
                    {ratio > 1 && ` (${totalAddedSub} total ${currentItem.subUnit})`}
                  </div>
                )}
              </div>

              {/* Notes */}
              <div className="form-group-full">
                <label className="form-label">Notes / Vehicle / Slip No. (Optional)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Tempo RJ-07, Unloaded at Gate 2..."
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
            <button type="submit" className="btn btn-primary">
              <ArrowDownLeft size={16} />
              <span>Save Inward Stock</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
