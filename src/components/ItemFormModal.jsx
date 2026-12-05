import React, { useState, useEffect } from 'react';
import { X, PackagePlus, Plus, Layers } from 'lucide-react';
import { generateId, toSubUnits, splitSubUnits } from '../utils/inventoryUtils';

const UNIT_PRESETS = [
  { label: '1 Katta = 25 Packet', bulk: 'Katta', sub: 'Packet', ratio: 25 },
  { label: '1 Carton = 24 Packet', bulk: 'Carton', sub: 'Packet', ratio: 24 },
  { label: '1 Bag = 50 Kg', bulk: 'Bag', sub: 'Kg', ratio: 50 },
  { label: '1 Tin = 15 Litre', bulk: 'Tin', sub: 'Litre', ratio: 15 },
  { label: '1 Bundle = 100 Piece', bulk: 'Bundle', sub: 'Piece', ratio: 100 },
  { label: 'Single Unit (Kg only)', bulk: 'Kg', sub: 'Kg', ratio: 1 },
];

export function ItemFormModal({
  isOpen,
  onClose,
  itemToEdit,
  categories,
  locations,
  onSaveItem,
  onAddCategory,
}) {
  const isEditing = Boolean(itemToEdit);
  const validCategories = categories.filter((c) => c !== 'All Categories');

  const [name, setName] = useState('');
  const [category, setCategory] = useState(validCategories[0] || 'Namkeen & Sev');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Adjustable Compound Unit Configuration
  const [bulkUnit, setBulkUnit] = useState('Katta');
  const [subUnit, setSubUnit] = useState('Packet');
  const [subUnitsPerBulk, setSubUnitsPerBulk] = useState('25');
  const [minStockBulk, setMinStockBulk] = useState('3');

  // Stock per location: { [locId]: { bulk: '', sub: '' } }
  const [locInputs, setLocInputs] = useState({});

  useEffect(() => {
    if (!isOpen) return;

    if (itemToEdit) {
      setName(itemToEdit.name || '');
      setCategory(itemToEdit.category || validCategories[0] || 'Namkeen & Sev');
      setBulkUnit(itemToEdit.bulkUnit || 'Katta');
      setSubUnit(itemToEdit.subUnit || 'Packet');
      const ratio = Number(itemToEdit.subUnitsPerBulk) || 1;
      setSubUnitsPerBulk(ratio.toString());
      setMinStockBulk(
        itemToEdit.minStockSubUnits
          ? Math.round((itemToEdit.minStockSubUnits / ratio) * 100) / 100 + ''
          : '0'
      );

      const initialLocs = {};
      locations.forEach((loc) => {
        const total = itemToEdit.stockByLocation?.[loc.id] || 0;
        const { bulk, sub } = splitSubUnits(total, ratio);
        initialLocs[loc.id] = {
          bulk: bulk > 0 ? bulk.toString() : '',
          sub: sub > 0 ? sub.toString() : '',
        };
      });
      setLocInputs(initialLocs);
    } else {
      setName('');
      setCategory(validCategories[0] || 'Namkeen & Sev');
      setBulkUnit('Katta');
      setSubUnit('Packet');
      setSubUnitsPerBulk('25');
      setMinStockBulk('3');

      const initialLocs = {};
      locations.forEach((loc) => {
        initialLocs[loc.id] = { bulk: '', sub: '' };
      });
      setLocInputs(initialLocs);
    }
    setIsAddingCategory(false);
    setNewCategoryName('');
  }, [itemToEdit, isOpen, locations]);

  if (!isOpen) return null;

  const ratio = Math.max(1, parseFloat(subUnitsPerBulk) || 1);

  const handleLocInputChange = (locId, field, value) => {
    setLocInputs((prev) => ({
      ...prev,
      [locId]: {
        ...(prev[locId] || { bulk: '', sub: '' }),
        [field]: value,
      },
    }));
  };

  const handleCreateInlineCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (onAddCategory) onAddCategory(trimmed);
    setCategory(trimmed);
    setNewCategoryName('');
    setIsAddingCategory(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Please enter an item name.');
      return;
    }

    const stockByLocation = {};
    locations.forEach((loc) => {
      const entry = locInputs[loc.id] || { bulk: 0, sub: 0 };
      const total = toSubUnits(entry.bulk, entry.sub, ratio);
      if (total > 0) {
        stockByLocation[loc.id] = total;
      }
    });

    const itemData = {
      id: isEditing ? itemToEdit.id : generateId('ITEM'),
      name: name.trim(),
      category: category || 'General',
      bulkUnit: bulkUnit.trim() || 'Unit',
      subUnit: ratio > 1 ? (subUnit.trim() || 'Packet') : (bulkUnit.trim() || 'Unit'),
      subUnitsPerBulk: ratio,
      minStockSubUnits: Math.max(0, (parseFloat(minStockBulk) || 0) * ratio),
      stockByLocation,
    };

    onSaveItem(itemData, isEditing);
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content" style={{ maxWidth: '720px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ padding: '7px', background: 'rgba(37, 99, 235, 0.12)', borderRadius: '8px', color: '#2563eb' }}>
              <PackagePlus size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: '#0f172a', margin: 0 }}>
                {isEditing ? 'Edit Item & Unit Settings' : 'Add New Inventory Item'}
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                Configure item name, adjustable Katta/Packet unit ratio, and stock per location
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
          <div className="modal-body" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
            <div className="form-grid">
              {/* Item Name */}
              <div className="form-group-full">
                <label className="form-label form-label-required">Item Name (सामान का नाम)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Royal Bikaneri Bhujia (400g)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              {/* Category */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                  <label className="form-label" style={{ marginBottom: 0 }}>Category</label>
                  <button
                    type="button"
                    onClick={() => setIsAddingCategory(!isAddingCategory)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#2563eb',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '2px',
                    }}
                  >
                    <Plus size={12} />
                    <span>{isAddingCategory ? 'Cancel' : 'New Category'}</span>
                  </button>
                </div>

                {isAddingCategory ? (
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="New category..."
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                    />
                    <button type="button" className="btn btn-primary btn-sm" onClick={handleCreateInlineCategory}>
                      Add
                    </button>
                  </div>
                ) : (
                  <select
                    className="select-field"
                    style={{ width: '100%' }}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {validCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Minimum Stock Alert */}
              <div>
                <label className="form-label">
                  Low Stock Alert Limit ({bulkUnit || 'Bulk Units'})
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="input-field mono"
                  value={minStockBulk}
                  onChange={(e) => setMinStockBulk(e.target.value)}
                />
              </div>
            </div>

            {/* Adjustable Unit Conversion Box */}
            <div
              style={{
                marginTop: '1.15rem',
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: '10px',
                padding: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.9rem', color: '#0f172a' }}>
                  <Layers size={16} style={{ color: '#7c3aed' }} />
                  <span>Adjustable Packaging Unit Setup (पैकिंग यूनिट सेटअप)</span>
                </div>
              </div>

              {/* Quick Presets */}
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                {UNIT_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '0.72rem', padding: '0.2rem 0.55rem' }}
                    onClick={() => {
                      setBulkUnit(p.bulk);
                      setSubUnit(p.sub);
                      setSubUnitsPerBulk(p.ratio.toString());
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="form-label form-label-required" style={{ fontSize: '0.76rem' }}>
                    Bulk Unit (बड़ी पैकिंग)
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Katta, Carton, Bag"
                    value={bulkUnit}
                    onChange={(e) => setBulkUnit(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="form-label form-label-required" style={{ fontSize: '0.76rem' }}>
                    Loose / Sub-Unit (छोटी यूनिट)
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Packet, Kg, Piece"
                    value={subUnit}
                    onChange={(e) => setSubUnit(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="form-label form-label-required" style={{ fontSize: '0.76rem' }}>
                    1 {bulkUnit || 'Bulk'} = ? {subUnit || 'Sub'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    className="input-field mono"
                    value={subUnitsPerBulk}
                    onChange={(e) => setSubUnitsPerBulk(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '0.5rem' }}>
                {ratio > 1 ? (
                  <span>
                    ✅ Rule: <strong>1 {bulkUnit || 'Unit'} = {ratio} {subUnit || 'Sub-Units'}</strong>. You can enter stock as both {bulkUnit} + {subUnit} everywhere!
                  </span>
                ) : (
                  <span>ℹ️ Single-unit mode (only {bulkUnit || 'Unit'} will be used).</span>
                )}
              </div>
            </div>

            {/* Stock per Godown / Location */}
            <div style={{ marginTop: '1.15rem' }}>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                {isEditing ? 'Current Stock by Location (adjust if needed):' : 'Opening Stock by Location:'}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {locations.map((loc) => {
                  const val = locInputs[loc.id] || { bulk: '', sub: '' };
                  const totalSub = toSubUnits(val.bulk, val.sub, ratio);

                  return (
                    <div
                      key={loc.id}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: ratio > 1 ? '1.2fr 1fr 1fr 0.8fr' : '1.4fr 1fr 0.8fr',
                        gap: '0.6rem',
                        alignItems: 'center',
                        background: '#ffffff',
                        border: '1px solid var(--border-subtle)',
                        padding: '0.6rem 0.85rem',
                        borderRadius: '8px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0f172a' }}>{loc.name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{loc.type === 'STORE' ? 'Store' : 'Godown'}</div>
                      </div>

                      <div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '2px' }}>{bulkUnit || 'Bulk'}</div>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className="input-field mono"
                          placeholder="0"
                          value={val.bulk}
                          onChange={(e) => handleLocInputChange(loc.id, 'bulk', e.target.value)}
                          style={{ padding: '0.35rem 0.5rem' }}
                        />
                      </div>

                      {ratio > 1 && (
                        <div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '2px' }}>{subUnit || 'Loose'}</div>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            className="input-field mono"
                            placeholder="0"
                            value={val.sub}
                            onChange={(e) => handleLocInputChange(loc.id, 'sub', e.target.value)}
                            style={{ padding: '0.35rem 0.5rem' }}
                          />
                        </div>
                      )}

                      <div style={{ textAlign: 'right', fontSize: '0.78rem', fontWeight: 700, color: totalSub > 0 ? '#059669' : '#94a3b8' }} className="mono">
                        = {totalSub} {ratio > 1 ? subUnit : bulkUnit}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {isEditing ? 'Save Changes' : 'Create Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
