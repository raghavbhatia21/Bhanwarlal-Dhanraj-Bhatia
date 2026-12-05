// Pure Quantity & Compound Unit Utilities (v2.0)

export function formatDate(dateString) {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateString;
  }
}

export function createEntryTimestamp(dateStr) {
  if (!dateStr) return new Date().toISOString();
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const now = new Date();
      const d = new Date(year, month, day, now.getHours(), now.getMinutes(), now.getSeconds());
      return d.toISOString();
    }
    return new Date(dateStr).toISOString();
  } catch {
    return new Date().toISOString();
  }
}

export function generateId(prefix = 'ID') {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
}

// Convert bulk + loose sub-units into total base sub-units
export function toSubUnits(bulkQty, subQty, subUnitsPerBulk = 1) {
  const ratio = Math.max(1, Number(subUnitsPerBulk) || 1);
  const b = Number(bulkQty) || 0;
  const s = Number(subQty) || 0;
  if (ratio <= 1) {
    return Math.round((b + s) * 100) / 100;
  }
  return Math.round((b * ratio + s) * 100) / 100;
}

// Split total base sub-units into { bulk, sub, total }
export function splitSubUnits(totalSubUnits, subUnitsPerBulk = 1) {
  const total = Math.max(0, Number(totalSubUnits) || 0);
  const ratio = Math.max(1, Number(subUnitsPerBulk) || 1);
  if (ratio <= 1) {
    return { bulk: total, sub: 0, total };
  }
  const bulk = Math.floor(total / ratio);
  const sub = Math.round((total - bulk * ratio) * 100) / 100;
  return { bulk, sub, total };
}

// Format total sub-units as readable string: e.g. "1 Katta, 10 Packet"
export function formatCompoundQty(totalSubUnits, item) {
  const total = Math.max(0, Number(totalSubUnits) || 0);
  const ratio = Math.max(1, Number(item?.subUnitsPerBulk) || 1);
  const bulkUnit = item?.bulkUnit || 'Unit';
  const subUnit = item?.subUnit || 'Pcs';

  if (ratio <= 1) {
    return `${total} ${bulkUnit}`;
  }

  if (total === 0) {
    return `0 ${bulkUnit}`;
  }

  const { bulk, sub } = splitSubUnits(total, ratio);
  if (bulk > 0 && sub > 0) {
    return `${bulk} ${bulkUnit}, ${sub} ${subUnit}`;
  }
  if (bulk > 0) {
    return `${bulk} ${bulkUnit}`;
  }
  return `${sub} ${subUnit}`;
}

// Format a movement line item (handles stored bulkQty/subQty or totalSubUnits)
export function formatMovementItemQty(line) {
  if (!line) return '0';
  const ratio = Math.max(1, Number(line.subUnitsPerBulk) || 1);
  const bulkUnit = line.bulkUnit || 'Unit';
  const subUnit = line.subUnit || 'Pcs';

  if (line.totalSubUnits !== undefined) {
    return formatCompoundQty(line.totalSubUnits, line);
  }

  const b = Number(line.bulkQty) || 0;
  const s = Number(line.subQty) || 0;
  if (ratio <= 1) return `${b + s} ${bulkUnit}`;
  if (b > 0 && s > 0) return `${b} ${bulkUnit}, ${s} ${subUnit}`;
  if (b > 0) return `${b} ${bulkUnit}`;
  return `${s} ${subUnit}`;
}

export function getItemTotalSubUnits(item) {
  if (!item || !item.stockByLocation) return 0;
  return Object.values(item.stockByLocation).reduce((sum, val) => sum + (Number(val) || 0), 0);
}

export function getItemStockAtLocation(item, locationId) {
  if (!item || !item.stockByLocation || !locationId) return 0;
  return Number(item.stockByLocation[locationId]) || 0;
}

export function isItemLowStock(item) {
  if (!item) return false;
  const min = Number(item.minStockSubUnits) || 0;
  if (min <= 0) return false;
  return getItemTotalSubUnits(item) <= min;
}

export function downloadJsonFile(data, filename = 'bdb_godown_backup.json') {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
