# Consignment Management (Quản Lý Hàng Ký Gửi)

Trong mô hình kinh doanh Rượu Vang nhập khẩu, **hàng ký gửi (Consignment)** là nghiệp vụ cực kỳ phổ biến:
- Công ty đặt rượu **tại tủ rượu/kho của nhà hàng, khách sạn (HORECA)** nhưng hàng hóa đó **vẫn thuộc quyền sở hữu của công ty** cho đến khi khách hàng thực sự bán/tiêu thụ hết
- Khách hàng không phải trả tiền trước — chỉ thanh toán khi hàng đã bán ra

Đây là điểm **khác biệt then chốt** so với bán hàng thông thường và cần module riêng biệt.

---

## 1. Luồng Nghiệp Vụ Consignment (End-to-End)

```
[1] Công ty tạo Consignment Agreement với HORECA
         ↓
[2] Xuất Hàng Ký Gửi → Tồn kho TẠI ĐỊA ĐIỂM HORECA
(Hàng KHÔNG GIẢM khỏi Company Stock, chỉ CHUYỂN sang "Consigned Inventory")
         ↓
[3] HORECA bán cho khách lẻ
         ↓
[4] HORECA báo cáo kỳ (hàng tuần / hàng tháng): Đã bán X chai
         ↓
[5] Hệ thống ghi nhận Doanh Thu → Xuất Hóa đơn → Công nợ AR
    Tồn kho "Consigned" giảm đi X chai
         ↓
[6] Replenishment: Nếu tồn tại điểm < Min Stock → Hệ thống tự sinh đề xuất bổ sung hàng
```

---

## 2. Tính Năng Chính

### A. Quản Lý Hợp Đồng Ký Gửi (Consignment Agreement)
- Số hợp đồng, ngày ký, ngày hết hạn
- Điều khoản ký gửi: Công ty chịu phí giao hàng, phí lưu kho hay không?
- Kỳ Báo Cáo: HORECA báo cáo hàng tuần/tháng
- Cơ chế rút lại hàng (Reclaim): Nếu HORECA không bán được, hàng về kho công ty sau bao lâu?
- Tỷ lệ hoa hồng/chiết khấu đặc biệt cho kênh Consignment

### B. Tồn Kho Ký Gửi (Consigned Stock Tracking)
- Đây là loại tồn kho **Ngoài Doanh Nghiệp (Off-site Inventory)** — khác với **On-site Warehouse**
- Hệ thống phân tách rõ ràng:
  - `On-hand Stock` = Hàng thực tế trong kho của công ty
  - `Consigned Stock` = Hàng đang ký gửi tại các địa điểm HORECA
  - `Available to Promise (ATP)` = On-hand - Đã commit cho SO - Đã commit cho Consignment mới
- **Bản đồ Consignment:** Giao diện xem tất cả địa điểm đang có hàng ký gửi, số lượng tồn tại mỗi điểm

### C. Đối Chiếu Kỳ (Periodic Reconciliation)
- HORECA gửi báo cáo bán (Manual nhập hoặc Upload Excel) vào cuối kỳ
- Hệ thống tự đối chiếu: Tồn đầu kỳ + Xuất thêm - Tồn cuối kỳ = Số lượng đã bán
- Nếu có sai lệch (Variance) → Cảnh báo, yêu cầu HORECA giải thích (Bể, Hỏng, Mất?)
- Sau khi xác nhận số liệu bán → Tự động sinh Sales Invoice và cộng vào AR

### D. Kiểm Kê Thực Tế Định Kỳ (Physical Count tại HORECA)
- Lên lịch cho Sales Rep đến điểm HORECA kiểm kê thực tế
- So sánh kết quả kiểm kê vs Hệ thống → Điều chỉnh sai lệch có duyệt

---

## 3. Phân Biệt Vs Bán Hàng Thông Thường

| Tiêu chí | Bán Hàng (SO) | Ký Gửi (Consignment) |
|---|---|---|
| Quyền sở hữu | Chuyển ngay khi giao | Giữ cho đến khi khách bán được |
| Xuất hóa đơn | Ngay khi giao | Sau khi HORECA báo cáo đã bán |
| Thanh toán | Theo Payment Term của SO | Sau khi đã bán và xuất hóa đơn |
| Tồn kho | Giảm ngay | Chỉ dịch chuyển Loại tồn (On-hand → Consigned) |
| Rủi ro hàng hỏng | Thuộc về Khách hàng | Thường vẫn thuộc Công ty (cần ghi rõ HĐ) |

---

## 4. Database Design

- `ConsignmentAgreement`: Hợp đồng ký gửi với từng điểm HORECA
- `ConsignmentDelivery`: Lô hàng xuất ra điểm ký gửi (Chuyển từ On-hand → Consigned)
- `ConsignmentStock`: Snapshot tồn kho ký gửi theo điểm × SKU
- `ConsignmentReport`: Báo cáo HORECA gửi về (Đã bán bao nhiêu)
- `ConsignmentReconciliation`: Kết quả đối chiếu + Variance
- `ConsignmentInvoice`: Liên kết đến Invoice chính thức sau khi xác nhận bán

---

## 5. Implementation Status (Trạng Thái Triển Khai)

> Cập nhật 07/03/2026 — **Hoàn thiện 100%**

### ✅ Đã triển khai
| Tính năng | File code | Ghi chú |
|---|---|---|
| **Kho Ký Gửi Riêng Biệt** | `createConsignmentWarehouse`, `getConsignmentWarehouses` | Mỗi khách hàng 1 kho riêng (`type: CONSIGNMENT`, mã `WH-CSG-[Mã KH]`), tự động tạo location mặc định `CSG-DEFAULT` |
| **Xuất Hàng Ký Gửi (Chuyển Kho)** | `createConsignmentTransfer`, `getConsignmentTransfers` | Chuyển từ Kho Tổng sang Kho Ký Gửi, không xuất hóa đơn VAT, trừ tồn nguồn tăng tồn đích FIFO |
| **Phiếu Xuất Kho Ký Gửi (A4)** | `PrintableConsignmentDispatch.tsx` | In phiếu xuất kho gửi bán đại lý kiêm vận chuyển nội bộ chuẩn A4 ký 4 bên |
| **Xuất Bán Từ Kho Ký Gửi** | `sellFromConsignmentWarehouse`, `getConsignmentStockWithPrices` | Bán trực tiếp từ kho ký gửi: tự động lấy đơn giá theo Đơn Ký Gửi gốc / Bảng giá, trừ tồn `StockLot` FIFO, tạo **1 Đơn Bán Hàng `STANDARD` (`DELIVERED`)** kèm `DeliveryOrder` (`DELIVERED`), sinh **bút toán giá vốn COGS (DR 632 / CR 156)** và đồng bộ `ConsignmentStock` để Kế toán xuất hóa đơn VAT / VNPT trực tiếp trên đơn bán tại `/dashboard/sales?soId=<id>` |
| **Thu Hồi / Hoàn Hàng Ký Gửi (Kiểm Đếm Nhập Kho)** | `createConsignmentReturn`, `getConsignmentReturnDetail`, `confirmConsignmentReturnReceipt`, `cancelConsignmentReturn` | Cho phép tạo Lệnh Hoàn Hàng (`TH-YYMM-XXXX`, trạng thái `CONFIRMED`) từ Kho Ký Gửi về Kho Nội Bộ (không cần Kế toán duyệt); Thủ kho kiểm đếm thực nhận từng SKU/niên vụ, chọn vị trí kệ nhập kho và xác nhận (hàng vỡ/hỏng vẫn nhập về kho trước rồi xử lý theo quy trình vỡ hỏng riêng), tự động hoàn trả tồn `StockLot` & đồng bộ `ConsignmentStock` |
| **Tất Toán 1-Chạm Đơn Ký Gửi (Ngắn Hạn & Dài Hạn)** | `getConsignmentOrderForSettlement`, `settleConsignmentOrder`, `SettleConsignmentOrderModal` | Mở trực tiếp từ dòng Đơn Hàng Ký Gửi đã giao: nhập SL Đã Dùng (tạo Đơn Bán Hàng `STANDARD` kế thừa giá, chiết khấu, VAT, pháp nhân từ đơn gốc) và SL Hoàn Về Kho (tạo Lệnh Hoàn Hàng `TH-` chờ thủ kho kiểm đếm) trong 1 thao tác |
| **Phiếu Thu Hồi / Hoàn Hàng Ký Gửi (A4)** | `PrintableConsignmentDispatch.tsx`, `getConsignmentTransferPrintData` | Hỗ trợ in cả Phiếu Xuất Kho Ký Gửi và Phiếu Thu Hồi / Hoàn Hàng Ký Gửi (`isReturn = true`) khổ A4 kèm cột SL Dự Kiến Hoàn & SL Thực Nhận |
| **Chặn Xuất Hóa Đơn Trực Tiếp Lên Đơn Ký Gửi** | `sales/actions.ts:createARInvoiceForSO`, `sales/actions-vnpt.ts:uploadDraftInvoiceToVnpt`, `SalesClient.tsx` | Ngăn xuất `ARInvoice` hoặc đẩy nháp VNPT trực tiếp trên SO có `orderType = 'CONSIGNMENT'`; hướng dẫn thao tác Tất Toán tạo Đơn bán từ kho ký gửi rồi mới xuất hóa đơn |
| **Kiểm Kê Kho Ký Gửi (In A4)** | `PrintableConsignmentCount.tsx`, `getConsignmentInventoryForCount` | In Biên bản kiểm kê chuẩn A4 đối soát ký nhận 2 bên (Bên gửi & Bên nhận), không can thiệp logic sau in |
| Agreement CRUD | `consignment/actions.ts` | Tạo, xem danh sách agreements |
| Consignment Stock | `addConsignmentStock`, `getConsignmentStocks` | Upsert stock per agreement × product |
| Sales Report | `createConsignmentReport` | HORECA báo cáo bán kỳ |
| Confirm Report → AR | `confirmConsignmentReport` | Xác nhận → Auto tạo AR Invoice CSG-INV-xxx |
| **Consigned Stock Map** | `getConsignedStockMap` | Bản đồ tồn kho ký gửi per Customer × SKU |
| **Replenishment Alerts** | `getReplenishmentAlerts` | Cảnh báo khi tồn < min stock (10 chai) |
| **Periodic Reconciliation** | `getPeriodicReconciliation` | Tổng hợp per-customer: consigned, sold, remaining, variance, pending AR, overdue detection |
| Stats | `getConsignmentStats` | KPI: total agreements, active, stock sent, sold |
| **Đơn Hàng Ký Gửi (`CONSIGNMENT` OrderType)** | `CreateSODrawer.tsx`, `EditSODrawer.tsx`, `sales/actions.ts`, `warehouse/actions.ts`, `ConsignmentClient.tsx` | Cho phép lên Đơn Ký Gửi đầy đủ trường thông tin y hệt Đơn Bán Hàng (khách hàng như Theodore, cơ chế giá riêng, chiết khấu dòng/đơn, VAT, địa chỉ/SĐT nhận hàng, duyệt đơn). Tự động khởi tạo Kho Ký Gửi `WH-CSG-[Mã KH]` & Hợp đồng Ký Gửi. Khi xuất kho giao hàng (`DO`), tự động chuyển lô hàng sang Kho Ký Gửi của khách hàng thay vì ghi nhận giá vốn COGS hay công nợ AR thương mại |
| **In Đơn Ký Gửi & Chống Gãy Trang A4** | `sales/print/page.tsx`, `PrintableConsignmentDispatch.tsx`, `PrintableConsignmentCount.tsx` | Hỗ trợ in `ĐƠN HÀNG KÝ GỬI` khổ A4 đầy đủ đơn giá, chiết khấu, thuế VAT kèm nút bật/tắt `Hiện đơn giá / Ẩn đơn giá`. Áp dụng CSS `@media print` lặp lại tiêu đề bảng (`table-header-group`), chống cắt ngang dòng (`break-inside: avoid`) và khóa cụm Tổng tiền + Chữ ký (`print-keep-together`) không bị rớt lẻ sang trang sau |
| **Quản Lý Tập Trung Trên Danh Sách Đơn Hàng (`/dashboard/sales`)** | `SalesClient.tsx`, `sales/actions.ts`, `SettleConsignmentOrderModal.tsx` | Đưa nhóm nút lọc nhanh `Tất cả | Thương Mại | Ký Gửi | Tasting` lên thanh công cụ chính `/dashboard/sales`, gắn badge `Chốt Ký Gửi` phân biệt đơn `STANDARD` xuất từ kho `WH-CSG-...`, và nhúng nút `Tất Toán / Hoàn Hàng` trực tiếp trong `SODetailDrawer` của đơn `CONSIGNMENT` |
| **Phân Quyền RBAC Theo Nghiệp Vụ (SoD)** | `session.ts`, `Sidebar.tsx`, `seed-rbac.ts`, `ConsignmentClient.tsx`, `consignment/actions.ts` | Cấp quyền `CSG:READ/CREATE/UPDATE` cho `Sales Admin`, `Thủ Kho`, `Kế Toán`, `Sales Manager`, `Sales Rep`. Phân tách rõ: **Sales Admin** toàn quyền nghiệp vụ Ký Gửi; **Thủ Kho** chuyên trách phần Kho (Xem & In đơn ký gửi, Tạo kho ký gửi, Xuất chuyển kho ký gửi, Kiểm đếm & Xác nhận hoàn hàng ký gửi, Kiểm kê kho ký gửi — ẩn nút Tạo đơn giá bán & Chốt bán tạo đơn bán); **Kế Toán** đối soát tồn & chốt bán xuất hóa đơn VNPT/VAT |

*Last updated: 2026-12-01 | Wine ERP v12.60*

