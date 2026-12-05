// Print utilities for Worker Movement Orders, Placement Confirmation Receipts, and Inward/Outward Slips
// Supports adjustable paper sizes: 58mm POS, 80mm POS (default), A5, and A4 — with saved preference.

import { formatCompoundQty, formatDateTime, formatDate } from './inventoryUtils';

const PAPER_SIZE_KEY = 'bdb_print_paper_size';

function getSavedPaperSize() {
  try {
    return localStorage.getItem(PAPER_SIZE_KEY) || '80mm';
  } catch {
    return '80mm';
  }
}

function openPrintWindow(title, bodyHtml) {
  const savedSize = getSavedPaperSize();
  const printWindow = window.open('', '_blank', 'width=840,height=900');
  if (!printWindow) {
    alert('Popup blocked! Please allow popups in your browser to print slips and receipts.');
    return;
  }

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${title}</title>
      <style id="pageSizeStyle"></style>
      <style>
        * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
        body { margin: 0; padding: 16px; background: #f1f5f9; color: #000; }

        /* Top No-Print Toolbar */
        .print-toolbar {
          max-width: 780px;
          margin: 0 auto 16px auto;
          background: #ffffff;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 10px 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          box-shadow: 0 2px 6px rgba(0,0,0,0.06);
        }
        .size-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
        .size-label { font-size: 12px; font-weight: 700; color: #475569; margin-right: 4px; }
        .size-btn {
          padding: 6px 11px;
          border: 1px solid #cbd5e1;
          background: #f8fafc;
          color: #334155;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }
        .size-btn.active {
          background: #0f172a;
          color: #ffffff;
          border-color: #0f172a;
        }
        .print-btn {
          padding: 8px 20px;
          background: #059669;
          color: #fff;
          border: none;
          font-size: 13px;
          font-weight: 700;
          border-radius: 6px;
          cursor: pointer;
        }

        /* Base Slip Box */
        .slip-box {
          background: #fff;
          margin: 0 auto;
          color: #000;
        }
        .header { text-align: center; padding-bottom: 10px; margin-bottom: 12px; }
        .firm-name { font-weight: 800; text-transform: uppercase; letter-spacing: 0.3px; }
        .tagline { color: #334155; margin-top: 2px; }
        .doc-badge { display: inline-block; margin-top: 8px; padding: 4px 12px; font-weight: 800; border-radius: 4px; text-transform: uppercase; color: #fff; }
        .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; background: #f8fafc; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; }
        .route-banner { display: flex; align-items: center; justify-content: space-between; background: #f1f5f9; border: 1.5px solid #64748b; border-radius: 6px; padding: 8px 14px; margin-bottom: 12px; font-weight: 700; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
        th { background: #0f172a; color: #fff; text-align: left; padding: 7px 8px; text-transform: uppercase; }
        td { padding: 7px 8px; border-bottom: 1px solid #cbd5e1; vertical-align: top; }
        .qty-highlight { font-weight: 800; color: #000; }
        .notes-box { background: #fffbeb; border: 1px solid #f59e0b; border-radius: 6px; padding: 8px 10px; margin-bottom: 14px; }
        .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 32px; }
        .sig-box { border-top: 1.5px dashed #334155; padding-top: 5px; text-align: center; font-weight: 700; color: #000; }

        /* ========== A4 & A5 STANDARD LAYOUT ========== */
        body.paper-a4 .slip-box {
          max-width: 760px; border: 2px solid #0f172a; padding: 22px; border-radius: 6px;
        }
        body.paper-a4 .header { border-bottom: 2px solid #0f172a; }
        body.paper-a4 .firm-name { font-size: 21px; }
        body.paper-a4 .tagline { font-size: 12px; }
        body.paper-a4 .doc-badge { font-size: 13px; }
        body.paper-a4 .meta-grid { font-size: 13px; }
        body.paper-a4 .route-banner { font-size: 14px; }
        body.paper-a4 table { font-size: 13px; }
        body.paper-a4 th { font-size: 11px; }
        body.paper-a4 .qty-highlight { font-size: 14px; }
        body.paper-a4 .notes-box { font-size: 12px; }
        body.paper-a4 .sig-box { font-size: 12px; }

        body.paper-a5 .slip-box {
          max-width: 520px; border: 2px solid #0f172a; padding: 14px; border-radius: 6px;
        }
        body.paper-a5 .header { border-bottom: 1.5px solid #0f172a; }
        body.paper-a5 .firm-name { font-size: 17px; }
        body.paper-a5 .tagline { font-size: 11px; }
        body.paper-a5 .doc-badge { font-size: 11px; }
        body.paper-a5 .meta-grid { font-size: 11.5px; padding: 8px 10px; gap: 6px; }
        body.paper-a5 .route-banner { font-size: 12px; padding: 6px 10px; }
        body.paper-a5 table { font-size: 11.5px; }
        body.paper-a5 th { font-size: 10px; padding: 6px; }
        body.paper-a5 td { padding: 6px; }
        body.paper-a5 .qty-highlight { font-size: 12.5px; }
        body.paper-a5 .notes-box { font-size: 11px; }
        body.paper-a5 .sig-box { font-size: 11px; }

        /* ========== POS THERMAL RECEIPT LAYOUT (80mm & 58mm) ========== */
        body.paper-80mm .slip-box,
        body.paper-58mm .slip-box {
          border: 1px dashed #000;
          padding: 8px;
          border-radius: 0;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
        }
        body.paper-80mm .slip-box { width: 76mm; max-width: 100%; }
        body.paper-58mm .slip-box { width: 54mm; max-width: 100%; padding: 5px; }

        body.paper-80mm .header,
        body.paper-58mm .header {
          border-bottom: 1.5px dashed #000;
          padding-bottom: 6px;
          margin-bottom: 8px;
        }
        body.paper-80mm .firm-name { font-size: 15px; color: #000; }
        body.paper-58mm .firm-name { font-size: 13px; color: #000; }
        body.paper-80mm .tagline { font-size: 10px; color: #000; }
        body.paper-58mm .tagline { font-size: 9px; color: #000; }

        body.paper-80mm .doc-badge,
        body.paper-58mm .doc-badge {
          background: #000 !important;
          color: #fff !important;
          font-size: 10px;
          padding: 3px 8px;
          margin-top: 5px;
          width: 100%;
          text-align: center;
        }
        body.paper-58mm .doc-badge { font-size: 9px; padding: 2px 4px; }

        body.paper-80mm .meta-grid,
        body.paper-58mm .meta-grid {
          grid-template-columns: 1fr;
          gap: 3px;
          background: #fff;
          border: none;
          border-bottom: 1px dashed #000;
          border-radius: 0;
          padding: 0 0 6px 0;
          margin-bottom: 8px;
          font-size: 11px;
        }
        body.paper-58mm .meta-grid { font-size: 10px; }

        body.paper-80mm .route-banner,
        body.paper-58mm .route-banner {
          flex-direction: column;
          align-items: flex-start;
          gap: 2px;
          background: #fff;
          border: 1px solid #000;
          border-radius: 3px;
          padding: 5px 7px;
          margin-bottom: 8px;
          font-size: 11.5px;
        }
        body.paper-58mm .route-banner { font-size: 10px; padding: 4px 5px; }
        body.paper-80mm .route-arrow,
        body.paper-58mm .route-arrow { display: none; }

        body.paper-80mm table,
        body.paper-58mm table {
          font-size: 11px;
          margin-bottom: 8px;
        }
        body.paper-58mm table { font-size: 9.5px; }
        body.paper-80mm th,
        body.paper-58mm th {
          background: #fff !important;
          color: #000 !important;
          border-top: 1px solid #000;
          border-bottom: 1px solid #000;
          padding: 4px 2px;
          font-size: 10px;
        }
        body.paper-58mm th { font-size: 9px; }
        body.paper-80mm td,
        body.paper-58mm td {
          padding: 4px 2px;
          border-bottom: 1px dashed #999;
        }
        body.paper-80mm .col-idx,
        body.paper-58mm .col-idx,
        body.paper-80mm .col-base,
        body.paper-58mm .col-base {
          display: none;
        }
        body.paper-80mm .pos-sub-qty,
        body.paper-58mm .pos-sub-qty {
          display: block !important;
          font-size: 9.5px;
          color: #333;
        }
        body.paper-80mm .qty-highlight { font-size: 12px; text-align: right; white-space: nowrap; }
        body.paper-58mm .qty-highlight { font-size: 10.5px; text-align: right; white-space: nowrap; }

        body.paper-80mm .notes-box,
        body.paper-58mm .notes-box {
          background: #fff;
          border: 1px dashed #000;
          padding: 5px;
          font-size: 10.5px;
          margin-bottom: 8px;
        }
        body.paper-58mm .notes-box { font-size: 9.5px; }

        body.paper-80mm .sig-grid,
        body.paper-58mm .sig-grid {
          grid-template-columns: 1fr;
          gap: 22px;
          margin-top: 24px;
        }
        body.paper-80mm .sig-box,
        body.paper-58mm .sig-box {
          font-size: 10.5px;
          border-top: 1px dashed #000;
        }
        body.paper-58mm .sig-box { font-size: 9.5px; }

        @media print {
          .no-print { display: none !important; }
          body { padding: 0 !important; margin: 0 !important; background: #fff !important; }
          body.paper-80mm .slip-box,
          body.paper-58mm .slip-box {
            border: none !important;
            box-shadow: none !important;
            width: 100% !important;
            margin: 0 !important;
          }
        }
      </style>
    </head>
    <body class="paper-${savedSize}">
      <div class="print-toolbar no-print">
        <div class="size-group">
          <span class="size-label">Paper Size:</span>
          <button type="button" class="size-btn ${savedSize === '58mm' ? 'active' : ''}" onclick="setPaperSize('58mm')">🧾 58mm POS</button>
          <button type="button" class="size-btn ${savedSize === '80mm' ? 'active' : ''}" onclick="setPaperSize('80mm')">🧾 80mm POS</button>
          <button type="button" class="size-btn ${savedSize === 'a5' ? 'active' : ''}" onclick="setPaperSize('a5')">📄 A5</button>
          <button type="button" class="size-btn ${savedSize === 'a4' ? 'active' : ''}" onclick="setPaperSize('a4')">📄 A4</button>
        </div>
        <button type="button" class="print-btn" onclick="window.print()">🖨️ Print Slip</button>
      </div>

      ${bodyHtml}

      <script>
        function applyPageRule(size) {
          var styleEl = document.getElementById('pageSizeStyle');
          if (!styleEl) return;
          if (size === '58mm') {
            styleEl.textContent = '@page { size: 58mm auto; margin: 1.5mm; }';
          } else if (size === '80mm') {
            styleEl.textContent = '@page { size: 80mm auto; margin: 2mm; }';
          } else if (size === 'a5') {
            styleEl.textContent = '@page { size: A5; margin: 8mm; }';
          } else {
            styleEl.textContent = '@page { size: A4; margin: 10mm; }';
          }
        }

        function setPaperSize(size) {
          document.body.className = 'paper-' + size;
          applyPageRule(size);
          var btns = document.querySelectorAll('.size-btn');
          btns.forEach(function(b) {
            b.classList.remove('active');
            if (b.textContent.toLowerCase().indexOf(size) !== -1) {
              b.classList.add('active');
            }
          });
          try {
            localStorage.setItem('${PAPER_SIZE_KEY}', size);
            if (window.opener && window.opener.localStorage) {
              window.opener.localStorage.setItem('${PAPER_SIZE_KEY}', size);
            }
          } catch (e) {}
        }

        applyPageRule('${savedSize}');
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}

function renderItemRows(items, qtyColor = '#000') {
  return (items || []).map((it, idx) => `
    <tr>
      <td class="col-idx" style="text-align:center; font-weight:700;">${idx + 1}</td>
      <td>
        <div style="font-weight:700;">${it.itemName}</div>
        ${it.subUnitsPerBulk > 1 ? `<div style="font-size:10px; color:#475569;">1 ${it.bulkUnit} = ${it.subUnitsPerBulk} ${it.subUnit}</div>` : ''}
      </td>
      <td class="qty-highlight" style="color:${qtyColor};">
        ${formatCompoundQty(it.totalSubUnits, it)}
        <span class="pos-sub-qty" style="display:none;">(${it.totalSubUnits} ${it.subUnit || ''})</span>
      </td>
      <td class="col-base" style="text-align:right; color:#475569; font-weight:600;">${it.totalSubUnits} ${it.subUnit || ''}</td>
    </tr>
  `).join('');
}

export function printMovementOrderSlip(order, company = {}) {
  const rows = renderItemRows(order.items, '#000');

  const body = `
    <div class="slip-box">
      <div class="header">
        <div class="firm-name">${company.name || 'Bhanwarlal Dhanraj Bhatia'}</div>
        <div class="tagline">${company.address || ''} ${company.phone ? '• Ph: ' + company.phone : ''}</div>
        <div class="doc-badge" style="background:#1e293b;">Worker Movement Order</div>
      </div>

      <div class="meta-grid">
        <div><strong>Order No:</strong> <span style="font-family:monospace;">${order.orderNo}</span></div>
        <div><strong>Date:</strong> ${formatDate(order.date)}</div>
        <div><strong>Worker:</strong> <span style="font-weight:800;">${order.workerName}</span></div>
        <div><strong>Status:</strong> ${order.status === 'CONFIRMED' ? '✅ Confirmed' : '⏳ Pending'}</div>
      </div>

      <div class="route-banner">
        <div>📤 FROM: <span>${order.fromLocationName}</span></div>
        <div class="route-arrow" style="font-size:16px;">➔</div>
        <div>📥 TO: <span>${order.toLocationName}</span></div>
      </div>

      <table>
        <thead>
          <tr>
            <th class="col-idx" style="width:36px; text-align:center;">#</th>
            <th>Item</th>
            <th style="text-align:right;">Qty</th>
            <th class="col-base" style="text-align:right;">Base Units</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>

      ${order.notes ? `<div class="notes-box"><strong>Notes:</strong> ${order.notes}</div>` : ''}

      <div class="sig-grid">
        <div class="sig-box">Worker Sign (${order.workerName})</div>
        <div class="sig-box">Manager Sign</div>
      </div>
    </div>
  `;

  openPrintWindow(`Order_${order.orderNo}`, body);
}

export function printConfirmationReceipt(order, company = {}) {
  const rows = renderItemRows(order.items, '#047857');

  const body = `
    <div class="slip-box" style="border-color:#059669;">
      <div class="header" style="border-bottom-color:#059669;">
        <div class="firm-name">${company.name || 'Bhanwarlal Dhanraj Bhatia'}</div>
        <div class="tagline">${company.address || ''} ${company.phone ? '• Ph: ' + company.phone : ''}</div>
        <div class="doc-badge" style="background:#059669;">✅ Confirmation Receipt</div>
      </div>

      <div class="meta-grid">
        <div><strong>Receipt No:</strong> <span style="font-family:monospace;">${order.receiptNo || ('RCPT-' + (order.orderNo || '').replace('ORD-', ''))}</span></div>
        <div><strong>Order Ref:</strong> <span style="font-family:monospace;">${order.orderNo}</span></div>
        <div><strong>Worker:</strong> <span style="font-weight:800;">${order.workerName}</span></div>
        <div><strong>Order Date:</strong> ${formatDate(order.date)}</div>
        <div><strong>Confirmed:</strong> ${formatDateTime(order.confirmedAt || order.createdAt)}</div>
        <div><strong>Status:</strong> ✅ Verified & Placed</div>
      </div>

      <div class="route-banner" style="background:#ecfdf5; border-color:#10b981;">
        <div>📤 FROM: <span>${order.fromLocationName}</span></div>
        <div class="route-arrow" style="font-size:16px;">➔</div>
        <div>📥 PLACED AT: <span>${order.toLocationName}</span></div>
      </div>

      <table>
        <thead>
          <tr style="background:#065f46;">
            <th class="col-idx" style="width:36px; text-align:center;">#</th>
            <th>Item</th>
            <th style="text-align:right;">Confirmed Qty</th>
            <th class="col-base" style="text-align:right;">Base Units</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>

      ${order.notes ? `<div class="notes-box"><strong>Remarks:</strong> ${order.notes}</div>` : ''}

      <div class="sig-grid">
        <div class="sig-box">Worker Sign (${order.workerName})</div>
        <div class="sig-box">Verified By (Manager)</div>
      </div>
    </div>
  `;

  openPrintWindow(`Receipt_${order.receiptNo || order.orderNo}`, body);
}

export function printSingleMovementSlip(movement, company = {}) {
  if (movement.type === 'TRANSFER') {
    if (movement.status === 'CONFIRMED') {
      printConfirmationReceipt(movement, company);
    } else {
      printMovementOrderSlip(movement, company);
    }
    return;
  }

  const isInward = movement.type === 'INWARD';
  const badgeText = isInward ? '📥 Stock Inward Slip' : movement.type === 'OUTWARD' ? '📤 Stock Dispatch Slip' : '⚖️ Adjustment Note';
  const badgeColor = isInward ? '#059669' : movement.type === 'OUTWARD' ? '#d97706' : '#64748b';
  const rows = renderItemRows(movement.items, '#000');

  const body = `
    <div class="slip-box">
      <div class="header">
        <div class="firm-name">${company.name || 'Bhanwarlal Dhanraj Bhatia'}</div>
        <div class="tagline">${company.address || ''} ${company.phone ? '• Ph: ' + company.phone : ''}</div>
        <div class="doc-badge" style="background:${badgeColor};">${badgeText}</div>
      </div>

      <div class="meta-grid">
        <div><strong>Ref No:</strong> <span style="font-family:monospace;">${movement.orderNo}</span></div>
        <div><strong>Date:</strong> ${formatDate(movement.date)}</div>
        <div><strong>${isInward ? 'Source' : 'Party'}:</strong> ${movement.source || movement.toLocationName || '—'}</div>
        <div><strong>Location:</strong> ${isInward ? movement.toLocationName : movement.fromLocationName}</div>
        <div><strong>Worker:</strong> ${movement.workerName || '—'}</div>
        <div><strong>Time:</strong> ${formatDateTime(movement.createdAt)}</div>
      </div>

      <table>
        <thead>
          <tr>
            <th class="col-idx" style="width:36px; text-align:center;">#</th>
            <th>Item</th>
            <th style="text-align:right;">Qty</th>
            <th class="col-base" style="text-align:right;">Base Units</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>

      ${movement.notes ? `<div class="notes-box"><strong>Notes:</strong> ${movement.notes}</div>` : ''}

      <div class="sig-grid">
        <div class="sig-box">Worker Sign</div>
        <div class="sig-box">Manager Sign</div>
      </div>
    </div>
  `;

  openPrintWindow(`Slip_${movement.orderNo}`, body);
}
