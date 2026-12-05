import React, { useState, useEffect } from 'react';
import {
  X,
  Truck,
  Plus,
  Trash2,
  Printer,
  CheckCircle2,
  Clock,
  User,
  Calendar,
  ArrowRight,
  FileCheck,
} from 'lucide-react';
import {
  toSubUnits,
  formatCompoundQty,
  getItemStockAtLocation,
  formatDate,
  formatDateTime,
} from '../utils/inventoryUtils';
import {
  printMovementOrderSlip,
  printConfirmationReceipt,
} from '../utils/printUtils';

export function WorkerMovementModal({
  isOpen,
  onClose,
  items = [],
  locations = [],
  workers = [],
  movements = [],
  company = {},
  initialItemToMove = null,
  onCreateOrder,
  onConfirmOrder,
  onCancelOrder,
}) {
  const [activeTab, setActiveTab] = useState('new'); // 'new' | 'pending' | 'history'
  const [workerName, setWorkerName] = useState(workers[0] || 'Ramesh');
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [fromLocationId, setFromLocationId] = useState('');
  const [toLocationId, setToLocationId] = useState('');
  const [notes, setNotes] = useState('');
  const [lineItems, setLineItems] = useState([]);

  useEffect(() => {
    if (!isOpen) return;
    setOrderDate(new Date().toISOString().split('T')[0]);
    setWorkerName(workers[0] || 'Ramesh');

    // Smart default From -> To
    const defaultFrom =
      (initialItemToMove && locations.find((l) => getItemStockAtLocation(initialItemToMove, l.id) > 0)?.id) ||
      locations[1]?.id ||
      locations[0]?.id ||
      '';
    const defaultTo =
      locations.find((l) => l.id !== defaultFrom)?.id ||
      locations[0]?.id ||
      '';

    setFromLocationId(defaultFrom);
    setToLocationId(defaultTo);
    setNotes('');

    const firstItem = initialItemToMove || items[0];
    if (firstItem) {
      setLineItems([
        {
          itemId: firstItem.id,
          bulkQty: '1',
          subQty: '0',
        },
      ]);
    } else {
      setLineItems([]);
    }

    if (initialItemToMove) {
      setActiveTab('new');
    }
  }, [isOpen, initialItemToMove]);

  if (!isOpen) return null;

  const pendingOrders = movements.filter((m) => m.type === 'TRANSFER' && m.status === 'PENDING');
  const confirmedOrders = movements.filter((m) => m.type === 'TRANSFER' && m.status === 'CONFIRMED');

  const handleAddRow = () => {
    if (items.length === 0) return;
    const usedIds = lineItems.map((r) => r.itemId);
    const nextItem = items.find((i) => !usedIds.includes(i.id)) || items[0];
    setLineItems([
      ...lineItems,
      { itemId: nextItem.id, bulkQty: '1', subQty: '0' },
    ]);
  };

  const handleRemoveRow = (idx) => {
    setLineItems(lineItems.filter((_, i) => i !== idx));
  };

  const handleRowChange = (idx, field, val) => {
    const updated = [...lineItems];
    updated[idx] = { ...updated[idx], [field]: val };
    setLineItems(updated);
  };

  const buildOrderPayload = () => {
    if (!workerName.trim()) {
      alert('Please enter the worker name.');
      return null;
    }
    if (!fromLocationId || !toLocationId) {
      alert('Please select both From and To locations.');
      return null;
    }
    if (fromLocationId === toLocationId) {
      alert('From Location and To Location cannot be the same.');
      return null;
    }
    if (lineItems.length === 0) {
      alert('Please add at least one item to move.');
      return null;
    }

    const preparedItems = [];
    for (const row of lineItems) {
      const itemObj = items.find((i) => i.id === row.itemId);
      if (!itemObj) continue;

      const ratio = Number(itemObj.subUnitsPerBulk) || 1;
      const totalSub = toSubUnits(row.bulkQty, row.subQty, ratio);
      if (totalSub <= 0) {
        alert(`Please enter a valid quantity for ${itemObj.name}.`);
        return null;
      }

      const available = getItemStockAtLocation(itemObj, fromLocationId);
      if (totalSub > available) {
        alert(`Insufficient stock for "${itemObj.name}" at the source location! Available: ${formatCompoundQty(available, itemObj)}.`);
        return null;
      }

      preparedItems.push({
        itemId: itemObj.id,
        itemName: itemObj.name,
        bulkUnit: itemObj.bulkUnit,
        subUnit: itemObj.subUnit,
        subUnitsPerBulk: ratio,
        bulkQty: Number(row.bulkQty) || 0,
        subQty: Number(row.subQty) || 0,
        totalSubUnits: totalSub,
      });
    }

    const fromLoc = locations.find((l) => l.id === fromLocationId);
    const toLoc = locations.find((l) => l.id === toLocationId);
    const num = Math.floor(1000 + Math.random() * 9000);

    return {
      id: `MOV-${Date.now()}`,
      orderNo: `ORD-${num}`,
      receiptNo: null,
      type: 'TRANSFER',
      status: 'PENDING',
      date: orderDate,
      createdAt: new Date().toISOString(),
      confirmedAt: null,
      workerName: workerName.trim(),
      fromLocationId,
      fromLocationName: fromLoc?.name || 'Source',
      toLocationId,
      toLocationName: toLoc?.name || 'Destination',
      items: preparedItems,
      notes: notes.trim(),
    };
  };

  const handleSaveAndPrintOrder = () => {
    const order = buildOrderPayload();
    if (!order) return;
    onCreateOrder(order);
    printMovementOrderSlip(order, company);
    setActiveTab('pending');
  };

  const handleSaveOrderOnly = () => {
    const order = buildOrderPayload();
    if (!order) return;
    onCreateOrder(order);
    setActiveTab('pending');
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content" style={{ maxWidth: '860px', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div className="modal-header" style={{ padding: '1rem 1.4rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{ padding: '8px', background: 'rgba(37, 99, 235, 0.12)', borderRadius: '10px', color: '#2563eb' }}>
              <Truck size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: '#0f172a', margin: 0 }}>
                Worker Stock Movement & Receipts (वर्कर मूवमेंट व रसीद)
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                Assign worker to move stock between Store & Godowns, print Order Slip & Confirmation Receipt
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: '#f1f5f9', border: 'none', borderRadius: '6px', padding: '5px', color: 'var(--text-secondary)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', background: '#ffffff' }}>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'new' ? 'active' : ''}`}
            onClick={() => setActiveTab('new')}
            style={{ flex: 1, borderRadius: 0, justifyContent: 'center' }}
          >
            <Plus size={15} />
            <span>New Movement Order</span>
          </button>

          <button
            type="button"
            className={`tab-btn ${activeTab === 'pending' ? 'active' : ''}`}
            onClick={() => setActiveTab('pending')}
            style={{ flex: 1, borderRadius: 0, justifyContent: 'center' }}
          >
            <Clock size={15} />
            <span>Pending Confirmation</span>
            {pendingOrders.length > 0 && (
              <span className="tab-badge" style={{ background: '#f59e0b', color: '#fff' }}>
                {pendingOrders.length}
              </span>
            )}
          </button>

          <button
            type="button"
            className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
            style={{ flex: 1, borderRadius: 0, justifyContent: 'center' }}
          >
            <FileCheck size={15} />
            <span>Confirmed Receipts ({confirmedOrders.length})</span>
          </button>
        </div>

        {/* TAB 1: NEW ORDER */}
        {activeTab === 'new' && (
          <>
            <div className="modal-body" style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Worker + Date + Route */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.8fr', gap: '0.85rem' }}>
                <div>
                  <label className="form-label form-label-required" style={{ fontSize: '0.78rem' }}>
                    <User size={13} style={{ display: 'inline', marginRight: '4px', verticalAlign: '-1px' }} />
                    Worker Name (किसने माल रखा / ले गया)
                  </label>
                  <input
                    type="text"
                    list="movement-workers-list"
                    className="input-field"
                    placeholder="e.g. Ramesh, Suresh..."
                    value={workerName}
                    onChange={(e) => setWorkerName(e.target.value)}
                    required
                  />
                  <datalist id="movement-workers-list">
                    {workers.map((w) => (
                      <option key={w} value={w} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="form-label form-label-required" style={{ fontSize: '0.78rem' }}>
                    <Calendar size={13} style={{ display: 'inline', marginRight: '4px', verticalAlign: '-1px' }} />
                    Order Date (तारीख)
                  </label>
                  <input
                    type="date"
                    className="input-field"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* From -> To Route Box */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto 1fr',
                  gap: '0.75rem',
                  alignItems: 'center',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                }}
              >
                <div>
                  <label className="form-label form-label-required" style={{ fontSize: '0.76rem', color: '#b45309' }}>
                    📤 From Location (कहां से उठाया)
                  </label>
                  <select
                    className="select-field"
                    style={{ width: '100%' }}
                    value={fromLocationId}
                    onChange={(e) => setFromLocationId(e.target.value)}
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>{loc.name}</option>
                    ))}
                  </select>
                </div>

                <div style={{ paddingTop: '18px', color: '#2563eb' }}>
                  <ArrowRight size={22} />
                </div>

                <div>
                  <label className="form-label form-label-required" style={{ fontSize: '0.76rem', color: '#059669' }}>
                    📥 To Location (कहां रखा)
                  </label>
                  <select
                    className="select-field"
                    style={{ width: '100%' }}
                    value={toLocationId}
                    onChange={(e) => setToLocationId(e.target.value)}
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>{loc.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Items Table */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                    Items & Quantities to Move
                  </span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddRow}>
                    <Plus size={14} />
                    <span>Add Item</span>
                  </button>
                </div>

                <div style={{ border: '1px solid var(--border-medium)', borderRadius: '8px', overflow: 'hidden' }}>
                  <table className="modern-table" style={{ margin: 0 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc' }}>
                        <th>Item</th>
                        <th style={{ width: '150px' }}>Available at Source</th>
                        <th style={{ width: '220px' }}>Quantity (Bulk + Loose)</th>
                        <th style={{ width: '40px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {lineItems.map((row, idx) => {
                        const itemObj = items.find((i) => i.id === row.itemId) || items[0];
                        const ratio = Number(itemObj?.subUnitsPerBulk) || 1;
                        const avail = itemObj ? getItemStockAtLocation(itemObj, fromLocationId) : 0;
                        const entered = toSubUnits(row.bulkQty, row.subQty, ratio);
                        const over = entered > avail;

                        return (
                          <tr key={idx}>
                            <td>
                              <select
                                className="select-field"
                                style={{ width: '100%', padding: '0.4rem' }}
                                value={row.itemId}
                                onChange={(e) => handleRowChange(idx, 'itemId', e.target.value)}
                              >
                                {items.map((it) => (
                                  <option key={it.id} value={it.id}>{it.name}</option>
                                ))}
                              </select>
                            </td>

                            <td style={{ fontSize: '0.8rem', fontWeight: 700, color: avail > 0 ? '#059669' : '#e11d48' }}>
                              {itemObj ? formatCompoundQty(avail, itemObj) : '0'}
                            </td>

                            <td>
                              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                                <div style={{ flex: 1 }}>
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    className="input-field mono"
                                    style={{ padding: '0.35rem', borderColor: over ? '#e11d48' : undefined }}
                                    value={row.bulkQty}
                                    onChange={(e) => handleRowChange(idx, 'bulkQty', e.target.value)}
                                    onFocus={(e) => e.target.select()}
                                  />
                                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{itemObj?.bulkUnit}</div>
                                </div>

                                {ratio > 1 && (
                                  <div style={{ flex: 1 }}>
                                    <input
                                      type="number"
                                      min="0"
                                      step="any"
                                      className="input-field mono"
                                      style={{ padding: '0.35rem', borderColor: over ? '#e11d48' : undefined }}
                                      value={row.subQty}
                                      onChange={(e) => handleRowChange(idx, 'subQty', e.target.value)}
                                      onFocus={(e) => e.target.select()}
                                    />
                                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>+{itemObj?.subUnit}</div>
                                  </div>
                                )}
                              </div>
                            </td>

                            <td style={{ textAlign: 'center' }}>
                              {lineItems.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveRow(idx)}
                                  style={{ background: 'transparent', border: 'none', color: '#e11d48', cursor: 'pointer' }}
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.78rem' }}>Instructions / Notes (Optional)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Stack carefully near Bay 2..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
              <button type="button" className="btn btn-outline" onClick={onClose}>
                Close
              </button>
              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <button type="button" className="btn btn-secondary" onClick={handleSaveOrderOnly}>
                  Save Order (Pending)
                </button>
                <button type="button" className="btn btn-primary" onClick={handleSaveAndPrintOrder} style={{ background: '#2563eb' }}>
                  <Printer size={16} />
                  <span>Save & Print Order Slip</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* TAB 2: PENDING CONFIRMATION */}
        {activeTab === 'pending' && (
          <>
            <div className="modal-body" style={{ overflowY: 'auto' }}>
              {pendingOrders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                  <CheckCircle2 size={40} style={{ margin: '0 auto 0.5rem', color: '#059669', opacity: 0.6 }} />
                  <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>No Pending Worker Orders</p>
                  <p style={{ fontSize: '0.82rem' }}>All worker stock movements have been confirmed.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {pendingOrders.map((order) => (
                    <div
                      key={order.id}
                      style={{
                        background: '#fffbeb',
                        border: '1.5px solid #fcd34d',
                        borderRadius: '10px',
                        padding: '1rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.65rem' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span className="mono" style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0f172a' }}>{order.orderNo}</span>
                            <span className="badge badge-amber">⏳ In Progress</span>
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#92400e' }}>
                              Worker: {order.workerName}
                            </span>
                            <span style={{ fontSize: '0.78rem', color: '#475569' }}>
                              Date: {formatDate(order.date)}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a', marginTop: '4px' }}>
                            📤 {order.fromLocationName} ➔ 📥 {order.toLocationName}
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => printMovementOrderSlip(order, company)}
                          >
                            <Printer size={13} />
                            <span>Print Order</span>
                          </button>

                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              const confirmed = onConfirmOrder(order.id);
                              if (confirmed) {
                                printConfirmationReceipt(confirmed, company);
                              }
                            }}
                          >
                            <CheckCircle2 size={14} />
                            <span>Confirm & Print Receipt</span>
                          </button>

                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              if (confirm(`Cancel order ${order.orderNo}?`)) {
                                onCancelOrder(order.id);
                              }
                            }}
                            style={{ color: '#e11d48', borderColor: '#fecdd3' }}
                            title="Cancel Order"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <div style={{ background: '#ffffff', borderRadius: '6px', padding: '0.5rem 0.75rem', fontSize: '0.82rem' }}>
                        {order.items.map((it, i) => (
                          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: i < order.items.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                            <span style={{ fontWeight: 600 }}>{it.itemName}</span>
                            <span className="mono" style={{ fontWeight: 800, color: '#0f172a' }}>
                              {formatCompoundQty(it.totalSubUnits, it)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-outline" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        )}

        {/* TAB 3: CONFIRMED RECEIPTS HISTORY */}
        {activeTab === 'history' && (
          <>
            <div className="modal-body" style={{ overflowY: 'auto' }}>
              {confirmedOrders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                  <p>No confirmed placement receipts yet.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                  {confirmedOrders.map((order) => (
                    <div
                      key={order.id}
                      style={{
                        background: '#f8fafc',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '8px',
                        padding: '0.85rem 1rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.6rem',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span className="mono" style={{ fontWeight: 800, color: '#059669' }}>{order.receiptNo || order.orderNo}</span>
                          <span className="badge badge-emerald">✅ Confirmed</span>
                          <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Worker: {order.workerName}</span>
                          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            {formatDateTime(order.confirmedAt || order.createdAt)}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#334155', marginTop: '3px' }}>
                          <strong>{order.fromLocationName} ➔ {order.toLocationName}</strong> •{' '}
                          {order.items.map((it) => `${it.itemName} (${formatCompoundQty(it.totalSubUnits, it)})`).join(', ')}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => printMovementOrderSlip(order, company)}
                        >
                          <Printer size={13} />
                          <span>Order</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => printConfirmationReceipt(order, company)}
                        >
                          <Printer size={13} />
                          <span>Confirmation Receipt</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-outline" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
