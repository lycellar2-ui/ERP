import { formatDate, formatVND } from '@/lib/utils'
import type { TransferOrderDetail } from './actions'

export interface TransferPickRow {
    skuCode: string
    productName: string
    locationCode: string
    lotNo: string
    vintage: number | null
    qtyToPick: number
}

function escapeHtml(value: string | number | null | undefined): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
}

const COMMON_PRINT_CSS = `
  @page { size: A4 portrait; margin: 14mm 14mm 16mm 14mm; }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: #0f172a;
    font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
    font-size: 11px;
    line-height: 1.4;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .sheet { width: 100%; max-width: 182mm; margin: 0 auto; }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 2px solid #0f172a;
    padding-bottom: 8px;
    margin-bottom: 12px;
    gap: 16px;
  }
  .company-name { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #0f172a; margin: 0; }
  .company-meta { font-size: 10px; color: #334155; margin: 3px 0 0; line-height: 1.4; }
  .doc-title-box { text-align: right; flex-shrink: 0; }
  .doc-title { font-size: 17px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; margin: 0 0 2px; color: #000; }
  .doc-code { font-size: 11.5px; font-weight: 700; font-family: 'Consolas', monospace; margin: 0; }
  .doc-date { font-size: 9.5px; color: #475569; margin: 2px 0 0; }
  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 10px; }
  .info-block h3 {
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; margin: 0 0 6px; color: #1e293b;
  }
  .info-table { width: 100%; border-collapse: collapse; font-size: 10px; }
  .info-table td { padding: 2px 0; vertical-align: top; }
  .info-label { color: #475569; width: 110px; padding-right: 6px; }
  .info-val { color: #0f172a; font-weight: 600; }
  .note-box {
    margin-bottom: 10px;
    padding: 6px 8px;
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 3px;
    font-size: 10px;
  }
  table.lines { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 10px; }
  table.lines th, table.lines td { border: 1px solid #cbd5e1; padding: 5px 6px; vertical-align: middle; }
  table.lines thead th {
    background: #f1f5f9;
    color: #0f172a;
    font-weight: 700;
    border-bottom: 2px solid #1e293b;
  }
  .tc { text-align: center; }
  .tr { text-align: right; }
  .mono { font-family: 'Consolas', monospace; }
  .bold { font-weight: 700; }
  .totals-wrap { display: flex; justify-content: flex-end; margin-bottom: 14px; page-break-inside: avoid; break-inside: avoid; }
  table.totals { width: 290px; border-collapse: collapse; font-size: 11px; }
  table.totals td { padding: 4px 0; }
  table.totals tr.grand td { border-top: 2px solid #0f172a; padding-top: 6px; font-weight: 700; font-size: 11.5px; }
  .sigs {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    text-align: center;
    margin-top: 14px;
    padding-top: 10px;
    border-top: 1px dashed #cbd5e1;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .sigs-2 {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 24px;
    text-align: center;
    width: 300px;
  }
  .sig-title { font-size: 10.5px; font-weight: 700; text-transform: uppercase; color: #1e293b; margin: 0; }
  .sig-sub { font-size: 9px; color: #64748b; font-style: italic; margin: 2px 0 46px; }
  .pick-footer {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-top: 14px;
    padding-top: 10px;
    border-top: 1px solid #cbd5e1;
    page-break-inside: avoid;
    break-inside: avoid;
  }
`

export function buildTransferVoucherPrintHtml(detail: TransferOrderDetail): string {
    const companyName = detail.fromWarehouseEntity?.companyName || detail.fromWarehouse || "CÔNG TY CỔ PHẦN LYS CELLARS"
    const address = detail.fromWarehouseEntity?.address || "15 Giang Văn Minh, Phường Đội Cấn, Q. Ba Đình, TP. Hà Nội"
    const taxId = detail.fromWarehouseEntity?.taxId || "0109579480"
    const phone = detail.fromWarehouseEntity?.phone || "024.3933.8888"
    const email = detail.fromWarehouseEntity?.email || "accounting@lyscellars.com"

    const rowsHtml = detail.lines.map((line, idx) => `
      <tr>
        <td class="tc">${idx + 1}</td>
        <td class="mono bold">${escapeHtml(line.skuCode)}</td>
        <td class="bold">${escapeHtml(line.productName)}</td>
        <td class="tc mono">${escapeHtml(line.vintage || 'NV')}</td>
        <td class="tr mono bold">${escapeHtml(line.qtyTransferred)} chai</td>
        <td class="tr mono">${escapeHtml(formatVND(line.unitCost))}</td>
        <td class="tr mono bold">${escapeHtml(formatVND(line.totalValue))}</td>
      </tr>
    `).join('')

    const notesHtml = detail.notes
        ? `<div class="note-box"><strong>LÝ DO / DIỄN GIẢI CHUYỂN KHO:</strong> <em>${escapeHtml(detail.notes)}</em></div>`
        : ''

    return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Phiếu Chuyển Kho ${escapeHtml(detail.transferNo)}</title>
  <style>${COMMON_PRINT_CSS}</style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <h2 class="company-name">${escapeHtml(companyName)}</h2>
        <p class="company-meta">
          Địa chỉ: ${escapeHtml(address)}<br />
          MST: ${escapeHtml(taxId)} &nbsp;|&nbsp; SĐT: ${escapeHtml(phone)} &nbsp;|&nbsp; Email: ${escapeHtml(email)}
        </p>
      </div>
      <div class="doc-title-box">
        <h1 class="doc-title">PHIẾU CHUYỂN KHO NỘI BỘ</h1>
        <p class="doc-code">Mã: ${escapeHtml(detail.transferNo)}</p>
        <p class="doc-date">Ngày lập: ${escapeHtml(formatDate(detail.createdAt))}</p>
      </div>
    </div>

    <div class="info-grid">
      <div class="info-block">
        <h3>Tuyến đường chuyển kho</h3>
        <table class="info-table">
          <tr><td class="info-label">Kho xuất (Kho đi):</td><td class="info-val">${escapeHtml(detail.fromWarehouse)}</td></tr>
          <tr><td class="info-label">Kho nhận (Kho đến):</td><td class="info-val">${escapeHtml(detail.toWarehouse)}</td></tr>
          <tr><td class="info-label">Người lập phiếu:</td><td class="info-val" style="font-weight:400">${escapeHtml(detail.requesterName)}</td></tr>
        </table>
      </div>
      <div class="info-block">
        <h3>Thông tin phê duyệt</h3>
        <table class="info-table">
          <tr><td class="info-label">Ngày chuyển dự kiến:</td><td class="info-val">${escapeHtml(formatDate(detail.transferDate))}</td></tr>
          <tr><td class="info-label">Kế toán phê duyệt:</td><td class="info-val">${escapeHtml(detail.accountingApprovedBy || 'Đã duyệt')}</td></tr>
          <tr><td class="info-label">Trạng thái phiếu:</td><td class="info-val">${escapeHtml(detail.status)}</td></tr>
        </table>
      </div>
    </div>

    ${notesHtml}

    <table class="lines">
      <thead>
        <tr>
          <th class="tc" style="width:32px">STT</th>
          <th style="width:90px">Mã SKU</th>
          <th>Tên sản phẩm / Rượu vang</th>
          <th class="tc" style="width:45px">VTG</th>
          <th class="tr" style="width:72px">Số lượng</th>
          <th class="tr" style="width:95px">Đơn giá vốn</th>
          <th class="tr" style="width:105px">Thành tiền</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="totals-wrap">
      <table class="totals">
        <tr>
          <td>Tổng số lượng rượu chuyển:</td>
          <td class="tr mono bold">${escapeHtml(detail.totalQty)} chai</td>
        </tr>
        <tr class="grand">
          <td>Tổng giá trị chuyển kho (giá vốn):</td>
          <td class="tr mono">${escapeHtml(formatVND(detail.totalValue))}</td>
        </tr>
      </table>
    </div>

    <div class="sigs">
      <div><p class="sig-title">Người lập phiếu</p><p class="sig-sub">(Ký, ghi rõ họ tên)</p></div>
      <div><p class="sig-title">Kế toán phê duyệt</p><p class="sig-sub">(Ký, ghi rõ họ tên)</p></div>
      <div><p class="sig-title">Thủ kho xuất (kho đi)</p><p class="sig-sub">(Ký khi giao hàng)</p></div>
      <div><p class="sig-title">Thủ kho nhận (kho đến)</p><p class="sig-sub">(Ký khi nhận đủ hàng)</p></div>
    </div>
  </div>
</body>
</html>`
}

export function buildTransferPickListPrintHtml(detail: TransferOrderDetail, pickRows: TransferPickRow[]): string {
    const companyName = detail.fromWarehouseEntity?.companyName || detail.fromWarehouse || "CÔNG TY CỔ PHẦN LYS CELLARS"

    const rowsHtml = pickRows.map((row, idx) => `
      <tr>
        <td class="tc mono">${idx + 1}</td>
        <td class="mono bold">${escapeHtml(row.skuCode)}</td>
        <td class="bold">${escapeHtml(row.productName)}</td>
        <td class="tc mono bold" style="background:#f0f9ff;color:#1e3a8a">${escapeHtml(row.locationCode)}</td>
        <td class="tc mono">${escapeHtml(row.lotNo)}</td>
        <td class="tc mono">${escapeHtml(row.vintage || 'NV')}</td>
        <td class="tr mono bold" style="background:#ecfdf5">${escapeHtml(row.qtyToPick)} chai</td>
        <td class="tc bold" style="color:#64748b">[ &nbsp; ]</td>
      </tr>
    `).join('')

    return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Pick List ${escapeHtml(detail.transferNo)}</title>
  <style>${COMMON_PRINT_CSS}</style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <h2 class="company-name">${escapeHtml(companyName)}</h2>
        <p class="company-meta">
          Kho xuất: <strong>${escapeHtml(detail.fromWarehouse)}</strong> &nbsp;|&nbsp;
          Kho nhận: <strong>${escapeHtml(detail.toWarehouse)}</strong>
        </p>
      </div>
      <div class="doc-title-box">
        <h1 class="doc-title" style="font-size:15px">DANH SÁCH NHẶT HÀNG (PICK LIST)</h1>
        <p class="doc-code">Phiếu: ${escapeHtml(detail.transferNo)}</p>
        <p class="doc-date">Ngày nhặt hàng: ${escapeHtml(formatDate(new Date()))}</p>
      </div>
    </div>

    <div class="note-box">
      <strong>Hướng dẫn thủ kho:</strong> Nhặt hàng theo thứ tự Vị trí Kệ (FIFO). Đánh dấu [x] khi đã nhặt xong từng vị trí.
    </div>

    <table class="lines">
      <thead>
        <tr>
          <th class="tc" style="width:30px">STT</th>
          <th style="width:80px">SKU Code</th>
          <th>Tên Rượu Vang</th>
          <th class="tc" style="width:105px;background:#e0f2fe">VỊ TRÍ KỆ</th>
          <th class="tc" style="width:95px">MÃ LÔ</th>
          <th class="tc" style="width:42px">VTG</th>
          <th class="tr" style="width:65px;background:#d1fae5">CẦN NHẶT</th>
          <th class="tc" style="width:55px">XÁC NHẬN</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="pick-footer">
      <div class="bold" style="font-size:11px">
        Tổng số mặt hàng: ${escapeHtml(detail.lines.length)} SKU &nbsp;|&nbsp; Tổng số lượng nhặt: ${escapeHtml(detail.totalQty)} chai
      </div>
      <div class="sigs-2">
        <div><p class="sig-title" style="font-size:10px">Thủ Kho Xuất Hàng</p><p class="sig-sub">(Ký & ghi rõ họ tên)</p></div>
        <div><p class="sig-title" style="font-size:10px">Nhân Viên Nhặt Hàng</p><p class="sig-sub">(Ký xác nhận)</p></div>
      </div>
    </div>
  </div>
</body>
</html>`
}

export function printIsolatedHtml(html: string) {
    if (typeof document === 'undefined') return

    const iframe = document.createElement('iframe')
    iframe.setAttribute('aria-hidden', 'true')
    iframe.style.position = 'fixed'
    iframe.style.left = '-10000px'
    iframe.style.top = '0'
    iframe.style.width = '794px'
    iframe.style.height = '1123px'
    iframe.style.border = '0'
    iframe.style.opacity = '1'
    iframe.style.visibility = 'visible'
    iframe.style.pointerEvents = 'none'
    document.body.appendChild(iframe)

    let cleaned = false
    const cleanup = () => {
        if (cleaned) return
        cleaned = true
        iframe.remove()
    }

    const doc = iframe.contentDocument || iframe.contentWindow?.document
    const frameWindow = iframe.contentWindow
    if (!doc || !frameWindow) {
        cleanup()
        window.print()
        return
    }

    doc.open()
    doc.write(html)
    doc.close()

    frameWindow.onafterprint = cleanup
    setTimeout(cleanup, 60_000)
    setTimeout(() => {
        frameWindow.focus()
        frameWindow.print()
    }, 150)
}
