import React, { useState } from 'react';
import { X, Tag, Plus, Trash2, CheckCircle2, Layers } from 'lucide-react';

export function CategoryModal({
  isOpen,
  onClose,
  categories,
  products,
  onAddCategory,
  onDeleteCategory
}) {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleAdd = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a category name.');
      return;
    }

    if (categories.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      setErrorMsg(`Category "${trimmed}" already exists.`);
      return;
    }

    onAddCategory(trimmed);
    setNewCategoryName('');
  };

  // Get item counts per category
  const getItemCount = (catName) => {
    if (catName === 'All Categories') return products.length;
    return products.filter(p => p.category === catName).length;
  };

  const nonSystemCategories = categories.filter(c => c !== 'All Categories');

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
            <div style={{ padding: '6px', background: 'rgba(59, 130, 246, 0.12)', borderRadius: '8px', color: '#2563eb' }}>
              <Tag size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: '#0f172a', margin: 0 }}>
                Inventory Categories (श्रेणी प्रबंधन)
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                Create, organize, and manage factory product & ingredient classifications
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {/* Create New Category Form */}
          <form onSubmit={handleAdd} style={{ marginBottom: '1.5rem', background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-medium)' }}>
            <label className="form-label form-label-required" style={{ fontWeight: 700 }}>
              Add New Category (नई श्रेणी बनाएं)
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input 
                type="text" 
                className="input-field" 
                placeholder="e.g. Papad & Khakhra, Roasted Nuts, Sweets..."
                value={newCategoryName}
                onChange={(e) => {
                  setNewCategoryName(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                autoFocus
              />
              <button 
                type="submit" 
                className="btn btn-primary"
                style={{ whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Plus size={16} />
                <span>Add Category</span>
              </button>
            </div>
            {errorMsg && (
              <div style={{ color: '#e11d48', fontSize: '0.78rem', marginTop: '0.35rem' }}>
                {errorMsg}
              </div>
            )}
          </form>

          {/* List of existing categories */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Active Categories ({nonSystemCategories.length})
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {products.length} total inventory items
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '320px', overflowY: 'auto' }}>
              {nonSystemCategories.map((cat) => {
                const count = getItemCount(cat);
                const canDelete = count === 0;

                return (
                  <div 
                    key={cat}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.7rem 0.9rem',
                      background: '#ffffff',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '6px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Layers size={15} style={{ color: '#64748b' }} />
                      <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                        {cat}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span className={`badge ${count > 0 ? 'badge-emerald' : 'badge-gray'}`} style={{ fontSize: '0.75rem' }}>
                        {count} {count === 1 ? 'item' : 'items'}
                      </span>

                      {canDelete ? (
                        <button
                          type="button"
                          onClick={() => onDeleteCategory(cat)}
                          title="Delete unused category"
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#e11d48',
                            cursor: 'pointer',
                            padding: '4px',
                            borderRadius: '4px',
                            display: 'flex',
                            alignItems: 'center'
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      ) : (
                        <span 
                          title="Cannot delete category while items are assigned to it" 
                          style={{ color: '#cbd5e1', padding: '4px', display: 'flex', alignItems: 'center' }}
                        >
                          <Trash2 size={15} />
                        </span>
                      )}
                    </div>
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
