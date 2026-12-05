import React, { useState } from 'react';
import { X, Warehouse, Plus, Trash2, Edit2, Check, Store, ArrowUp, ArrowDown } from 'lucide-react';
import { getItemStockAtLocation } from '../utils/inventoryUtils';

export function LocationManagerModal({
  isOpen,
  onClose,
  locations,
  items,
  onAddLocation,
  onUpdateLocation,
  onDeleteLocation,
  onReorderLocation
}) {
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('GODOWN'); // 'STORE' | 'GODOWN'
  const [newDesc, setNewDesc] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState('GODOWN');
  const [editDesc, setEditDesc] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleAdd = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmed = newName.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a location / godown name.');
      return;
    }
    if (locations.some((l) => l.name.toLowerCase() === trimmed.toLowerCase())) {
      setErrorMsg(`Location "${trimmed}" already exists.`);
      return;
    }

    onAddLocation({
      name: trimmed,
      type: newType,
      description: newDesc.trim() || (newType === 'STORE' ? 'Store / Counter' : 'Storage Godown'),
    });
    setNewName('');
    setNewDesc('');
  };

  const startEdit = (loc) => {
    setEditingId(loc.id);
    setEditName(loc.name);
    setEditType(loc.type || 'GODOWN');
    setEditDesc(loc.description || '');
  };

  const saveEdit = (locId) => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    onUpdateLocation(locId, {
      name: trimmed,
      type: editType,
      description: editDesc.trim(),
    });
    setEditingId(null);
  };

  const getLocationStats = (locId) => {
    let itemCount = 0;
    let totalUnits = 0;
    items.forEach((it) => {
      const qty = getItemStockAtLocation(it, locId);
      if (qty > 0) {
        itemCount += 1;
        totalUnits += qty;
      }
    });
    return { itemCount, totalUnits };
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content" style={{ maxWidth: '680px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{ padding: '7px', background: 'rgba(217, 119, 6, 0.12)', borderRadius: '8px', color: '#d97706' }}>
              <Warehouse size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: '#0f172a', margin: 0 }}>
                Godowns & Storage Locations (जगह प्रबंधन)
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                Add, rename, reorder, or remove Stores & Godowns anytime as your space grows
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

        <div className="modal-body" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
          {/* Add New Godown / Store */}
          <form
            onSubmit={handleAdd}
            style={{
              background: '#f8fafc',
              padding: '1rem',
              borderRadius: '10px',
              border: '1px solid var(--border-medium)',
              marginBottom: '1.25rem',
            }}
          >
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.65rem' }}>
              + Add New Store / Godown (नई जगह जोड़ें)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.9fr 1.2fr auto', gap: '0.5rem', alignItems: 'end' }}>
              <div>
                <label className="form-label" style={{ fontSize: '0.74rem', marginBottom: '0.2rem' }}>Location Name *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Godown 3, Shop Floor..."
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.74rem', marginBottom: '0.2rem' }}>Type</label>
                <select
                  className="select-field"
                  style={{ width: '100%' }}
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                >
                  <option value="GODOWN">Godown</option>
                  <option value="STORE">Store / Counter</option>
                </select>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.74rem', marginBottom: '0.2rem' }}>Note (Optional)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Back Lane Shed"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>
                <Plus size={16} />
                <span>Add</span>
              </button>
            </div>
            {errorMsg && (
              <div style={{ color: '#e11d48', fontSize: '0.78rem', marginTop: '0.4rem' }}>{errorMsg}</div>
            )}
          </form>

          {/* Existing Locations List */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                Configured Locations ({locations.length})
              </span>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Order shown here is used in catalog columns
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {locations.map((loc, idx) => {
                const stats = getLocationStats(loc.id);
                const isEditing = editingId === loc.id;
                const isStore = loc.type === 'STORE';

                return (
                  <div
                    key={loc.id}
                    style={{
                      background: '#ffffff',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '10px',
                      padding: '0.8rem 1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                    }}
                  >
                    {isEditing ? (
                      <div style={{ display: 'flex', gap: '0.5rem', flex: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                        <input
                          type="text"
                          className="input-field"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          style={{ flex: 1, minWidth: '140px' }}
                        />
                        <select
                          className="select-field"
                          value={editType}
                          onChange={(e) => setEditType(e.target.value)}
                        >
                          <option value="GODOWN">Godown</option>
                          <option value="STORE">Store</option>
                        </select>
                        <input
                          type="text"
                          className="input-field"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          placeholder="Description"
                          style={{ flex: 1, minWidth: '140px' }}
                        />
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => saveEdit(loc.id)}
                        >
                          <Check size={14} />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              background: isStore ? '#ecfdf5' : '#fef3c7',
                              color: isStore ? '#059669' : '#d97706',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {isStore ? <Store size={18} /> : <Warehouse size={18} />}
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                              <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>{loc.name}</span>
                              <span
                                className="badge"
                                style={{
                                  fontSize: '0.68rem',
                                  background: isStore ? '#d1fae5' : '#fef3c7',
                                  color: isStore ? '#065f46' : '#92400e',
                                }}
                              >
                                {isStore ? 'Store' : 'Godown'}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                              {loc.description || 'Storage Location'} •{' '}
                              <strong style={{ color: stats.itemCount > 0 ? '#059669' : '#64748b' }}>
                                {stats.itemCount} active items ({stats.totalUnits} base units)
                              </strong>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          {onReorderLocation && (
                            <>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => onReorderLocation(idx, -1)}
                                disabled={idx === 0}
                                title="Move Up"
                                style={{ padding: '0.3rem' }}
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => onReorderLocation(idx, 1)}
                                disabled={idx === locations.length - 1}
                                title="Move Down"
                                style={{ padding: '0.3rem' }}
                              >
                                <ArrowDown size={13} />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => startEdit(loc)}
                            title="Rename / Edit Location"
                            style={{ padding: '0.3rem 0.5rem' }}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              if (stats.totalUnits > 0) {
                                alert(`Cannot remove "${loc.name}" because it currently holds stock (${stats.itemCount} items). Please move or clear the stock first.`);
                                return;
                              }
                              if (locations.length <= 1) {
                                alert('At least 1 storage location is required.');
                                return;
                              }
                              if (confirm(`Remove location "${loc.name}"?`)) {
                                onDeleteLocation(loc.id);
                              }
                            }}
                            title="Remove Location"
                            style={{ padding: '0.3rem 0.5rem', color: '#e11d48', borderColor: '#fecdd3' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
