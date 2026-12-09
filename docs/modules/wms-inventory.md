# WMS — Warehouse Management System (Quản Lý Kho Bãi)

Hệ thống quản lý kho chuyên biệt cho rượu vang nhập khẩu. Điểm đặc thù so với kho thông thường: hàng hóa có giá trị cao, dễ vỡ, nhạy cảm với nhiệt độ/ánh sáng, quản lý theo Vintage, và FIFO là bắt buộc để bảo vệ chất lượng.

---

## 1. Cấu Trúc Vị Trí Kho (Warehouse Location Hierarchy)

Kho được tổ chức theo cấu trúc 4 cấp:

```
Warehouse (Kho)
  └── Zone (Khu vực) — Ví dụ: Khu A (Rượu thường), Khu B (Grand Cru Climate-controlled), Khu Q (Quarantine)
        └── Rack (Kệ) — Ví dụ: Rack A-01, Rack A-02
              └── Bin (Ô/Ngăn) — Ví dụ: Bin A-01-01 (Tầng 1), A-01-02 (Tầng 2)...
```

**Thông tin mỗi Location:**
- `location_code`: Mã địa chỉ tự sinh (A-01-03)
- `location_type`: STORAGE / RECEIVING / SHIPPING / QUARANTINE / VIRTUAL
- `capacity_cases`: Số thùng tối đa có thể chứa
- `temperature_controlled`: Boolean — Có kiểm soát nhiệt độ không?
- `current_occupancy`: % hiện tại đang dùng (Real-time)
- `posX`, `posY`: Tọa độ hiển thị trên bản đồ 2D (Float)
- `width`, `height`: Kích thước hiển thị trên bản đồ 2D (Float)

**Kho ảo (Virtual Location):**
- `IN_TRANSIT`: Hàng trên tàu/xe đang về
- `CONSIGNED`: Hàng đang ký gửi tại HORECA (xem CSG module)
- `PRODUCTION_LOSS`: Hàng đã ghi nhận bể vỡ / hao hụt

---

## 2. Quản Lý Lô Hàng (Stock Lot / Batch)

Mỗi lô hàng nhập về được tạo 1 **Stock Lot** — đơn vị truy xuất nguồn gốc cơ bản:

| Trường | Mô tả |
|---|---|
| `lot_number` | Số lô (tự sinh, liên kết với Shipment/Container) |
| `linked_shipment` | Container / Bill of Lading tương ứng |
| `linked_po` | Purchase Order gốc |
| `product_sku` | SKU rượu vang |
| `qty_received` | Số lượng chai nhập thực tế |
| `qty_available` | Số lượng còn tồn |
| `unit_landed_cost` | Giá vốn / chai sau phân bổ Landed Cost |
| `expiry_date` | Không áp dụng với rượu (Không hết hạn), nhưng lưu Best Drink Window (Khung uống tốt nhất) |
| `received_date` | Ngày nhập kho |
| `storage_location` | Vị trí Zone/Rack/Bin hiện tại |
| `status` | AVAILABLE / RESERVED / QUARANTINE / CONSUMED |

**FIFO Enforcement (Bắt Buộc):**
- Khi xuất kho, hệ thống tự động chọn Lot cũ nhất (Ngày nhập sớm nhất) của SKU đó
- Người xuất kho không được bỏ qua FIFO trừ khi có lý do đặc biệt (Có log + Duyệt)

> **Bảng Danh Mục Tồn Kho (Stock Lots Table) & Đối Soát Song Song Tồn Sổ Sách vs Tồn On-hand**: Đã tối ưu hóa bố cục dạng Compact Table với chiều cao dòng tối thiểu. Tách biệt rõ ràng 3 chỉ số:
> 1. **Tồn Sổ Sách (`qtyBook`)**: Số lượng theo chứng từ gốc (Nhập GR trừ các phiếu xuất DO đã hoàn thành/DELIVERED).
> 2. **Tồn On-hand (`qtyOnHand`)**: Số lượng vật lý thực tế hiện diện trên sàn kho (`qtyAvailable + qtyReserved`). Tự động hiển thị huy hiệu cảnh báo chênh lệch (`⚠️ Lệch X chai`) khi On-hand khác Sổ sách.
> 3. **Khả Dụng (`qtyAvailable`)**: Số lượng sẵn sàng xuất bán ngay = `Tồn On-hand - Đơn Đặt (Reserved)`.
> 
> **Chuẩn Hóa UI/UX 4 Tầng (4-Tier MISA ERP Standard) & Bộ Lọc Đa Chiều (SKU, Vintage, Vị Trí)**:
> - **Bố cục 4 tầng đồng nhất** áp dụng xuyên suốt các màn hình Tồn Kho (`WarehouseClient.tsx`), Nhập Kho (`GoodsReceiptTab.tsx`), Xuất Kho (`DeliveryOrderTab.tsx`), và Điều Chuyển Kho (`TransfersTab.tsx`): (1) Thanh tiêu đề phân hệ chuẩn kèm bộ chuyển chế độ xem & nút thao tác; (2) Hệ thống 4 thẻ chỉ số KPI thu gọn/mở rộng (`Collapsible Stat Cards`); (3) Thanh công cụ lọc MISA đa chiều kèm nút `Xóa lọc` & chip trạng thái đang lọc; (4) Bảng dữ liệu chuẩn hóa sắp xếp đa cột và phân trang (`25/50/100/Tất cả`).
> - **Tra cứu & Lọc chuyên sâu theo SKU, Vintage, Vị trí kệ**:
>   - Hỗ trợ xem tồn kho **Toàn hệ thống (Tất cả các kho)** hoặc từng kho riêng lẻ.
>   - Dropdown lọc động tự động thống kê số lượng chai khả dụng và số vị trí kệ theo từng **Mã SKU**, **Niên vụ (Vintage / NV)**, **Vị trí lưu kho (`formatFriendlyLocationName`)**, **Loại rượu**, và **Quốc gia xuất xứ**, kết hợp các tab lọc nhanh (`Tất cả`, `Còn khả dụng`, `Đang giữ chỗ`, `Lệch kiểm kê`, `Hết khả dụng`).
>   - Hỗ trợ **Interactive Quick-Filter**: Bấm trực tiếp vào huy hiệu `SKU`, `Vintage`, hoặc `Vị trí` ngay trên dòng dữ liệu để lọc tức thì.
>   - Hỗ trợ chuyển đổi linh hoạt giữa 2 chế độ hiển thị: **Theo Vị Trí (Chi tiết từng lô/kệ)** và **Gộp SKU + Vintage** (Tổng hợp số lượng theo từng cặp SKU + Niên vụ, hiển thị danh sách huy hiệu các vị trí phân bổ kèm số chai tại từng vị trí và cho phép mở rộng xem chi tiết).
>
> **Quy tắc phân bổ Đơn Đặt (Reserved) theo Pháp Nhân & Kho mặc định**:
> - **Đơn hàng từ Thắng Ân (`TA` / `CÔNG TY CỔ PHẦN THƯƠNG MẠI THẮNG ÂN`)**: Mặc định giữ chỗ và trừ tồn khả dụng tại **Kho Thắng Ân (Giang Văn Minh tầng 2)** (`WH-TA-GVM`).
> - **Đơn hàng từ Ly's Cellar (`LC` / `CÔNG TY TNHH HẦM RƯỢU LY'S`)**: Mặc định giữ chỗ và trừ tồn khả dụng tại **Kho Showroom (Lys)** (`WH-LYS-SR`).
> - Nếu đơn hàng chỉ định rõ `warehouseId` (ví dụ Kho Thường Tín `WH-TA-TT`), hệ thống sẽ trừ giữ chỗ theo đúng kho chỉ định.
> - Đơn đặt bao gồm các đơn hàng bán (`Sales Orders`) ở trạng thái `CONFIRMED`, `PENDING_ACCOUNTING`, `PARTIALLY_DELIVERED` và các phiếu xuất kho `DeliveryOrder` đang soạn hàng (`DRAFT`, `PICKING`, `PACKED`) chưa xuất xong.

---

## 3. Nghiệp Vụ Nhập Kho (Goods Receipt — GR)

**Nguồn nhập kho:**
1. Từ **Purchase Order** (Qua hải quan xong, hàng về đến kho) — Nguồn chính
2. **Return từ Khách hàng** (Hàng bị trả lại → Nhập vào Quarantine trước)
3. **Transfer nội bộ** (Nhận hàng từ kho khác chuyển tới)
4. **Điều chỉnh tồn đầu kỳ** (Lần đầu setup ERP — Import từ Excel)

**Quy trình Nhập Kho từ PO:**
1. PO được duyệt → Shipment về đến kho → Tạo **Goods Receipt (GR)**
2. Nhân viên kho quét barcode hoặc nhập tay số lượng thực tế nhận (Có thể thiếu/thừa vs PO)
3. Ghi nhận Variances (nếu có): Thiếu hàng / Hàng bể vỡ
4. Gán vị trí lưu trữ (Bin Location) cho từng SKU trong lô
5. Confirm GR → Tồn kho tăng lên, Stock Lot được tạo, Landed Cost được lock
6. GR tự động trigger Finance tạo Journal Entry nợ vào Inventory Asset

**Phân quyền & Bảo vệ thao tác Nhập Kho (Cập nhật 2026-12-09):**
- Vai trò `Kế Toán` (`KE_TOAN`) được cấp bổ sung quyền `WMS:CREATE` và `WMS:UPDATE` (trong DB `role_permissions`, `prisma/seed-rbac.ts`, `src/lib/session.ts`, `src/components/layout/Sidebar.tsx`) để chủ động lập, xác nhận và hủy phiếu nhập kho nháp cùng với `Thủ Kho`, `Trợ Lý`, `ADMIN`, `CEO`.
- Các Server Actions nhập kho (`createGoodsReceipt`, `confirmGoodsReceipt`, `updateGoodsReceiptDate`, `cancelGoodsReceipt` trong `actions.ts` và `actions-gr.ts`) bắt buộc kiểm tra `requirePermission('WMS', 'CREATE' | 'UPDATE')` và dùng `canManageGR` trong `page.tsx` → `WarehouseClient.tsx` → `GoodsReceiptTab.tsx` để ẩn/hiện nút thao tác theo quyền.
- Khi chưa có PO nào ở trạng thái `APPROVED` / `IN_TRANSIT` / `PARTIALLY_RECEIVED`, `CreateGRDrawer` hiển thị thông báo hướng dẫn kèm liên kết chuyển nhanh sang `/dashboard/procurement`.

---

## 4. Nghiệp Vụ Xuất Kho (Goods Issue — DO)

**Nguồn xuất kho:**
1. Từ **Sales Order** đã duyệt — Nguồn chính
2. **Consignment Delivery** → Hàng chuyển sang Virtual Location CONSIGNED
3. **Transfer nội bộ** (Chuyển sang kho khác)
4. **Write-off** (Bể vỡ, hỏng — Cần Approve đặc biệt)

**Luồng xuất kho từ SO:**
1. SO Approved + Allocated → Hệ thống tạo **Delivery Order (DO / Pick List)** cho thủ kho.
2. Pick List chỉ định: SKU nào, Niên vụ nào, Vị trí kệ thân thiện (ví dụ: `Tầng 1 - Kệ gỗ`, `Dưới gầm cầu thang`), số lượng bao nhiêu (ẩn hoàn toàn mã kỹ thuật `LOC-...` và số `Lot` nội bộ trên giao diện để tránh rối mắt).
3. Thủ kho nhặt hàng trên điện thoại hoặc máy tính thông qua giao diện 1 màn hình duy nhất có thanh nút bấm cố định ở đáy (`Sticky Bottom Footer`) và nút cộng/trừ số lượng (`-` / `+`) cỡ lớn chuẩn cảm ứng.
4. Sau khi nhặt xong → In **Phiếu Xuất Kho (PDF)** — mẫu in tiêu chuẩn A4 (đồng bộ layout với Đơn Bán Hàng), kèm hàng giao cho Shipper / Khách hàng.
5. Khi giao thành công → Bấm **"Đã Giao Hàng"** (status: DELIVERED) → SO chuyển DELIVERED, Tồn kho tự động cập nhật & tự sinh bút toán Giá vốn hàng bán (COGS: Nợ 632 / Có 156).
6. **Hoàn tác Xuất Kho (Reverse DO — Admin only):** Khi hoàn tác DO, hệ thống tự động hoàn trả số lượng vào `StockLot`, chuyển DO về `CANCELLED`, hoàn về trạng thái đơn hàng `CONFIRMED` và **tự động sinh bút toán đảo Giá vốn Nợ 156 / Có 632** để cân đối sổ cái tài chính.
7. **Xử lý chai lỗi / bể vỡ khi nhặt hàng (Defect Swapping & Auto-Quarantine):**
   - Khi phát hiện chai nứt vỡ, rách tem hoặc lỗi bao bì trong quá trình pick theo FIFO, nhân viên thủ kho sử dụng nút **"Đổi Lô Lỗi"** ngay trên chi tiết dòng DO.
   - Hệ thống mở modal hoán đổi: chọn lô khả dụng khác của cùng SKU trong kho và bắt buộc nhập lý do lỗi.
   - Giao dịch thực hiện atomic: trừ tồn lô cũ, tạo lô cách ly mới `LOT-Q-YYMM-NNNN` trạng thái `QUARANTINE`, tăng phân bổ vào lô mới trên DO (tách dòng `DeliveryOrderLine` nếu đổi 1 phần), và ghi nhận audit log chi tiết.
8. **Tự động sinh mã QR (`QRCode`) khi Nhập Kho (`autoConfirm`):**
   - Cả 2 luồng nhập kho (Duyệt thủ công từ DRAFT và Lưu & Nhập Ngay `autoConfirm: true`) đều tự động kích hoạt `generateQRCodesForGR` để in tem nhãn truy xuất nguồn gốc.
9. **Bảo toàn tính toàn vẹn khi điều chỉnh kiểm kê (`adjustStockFromCount`):**
   - Nghiêm cấm trừ dở dang: Nếu số lượng hao hụt thực tế vượt quá lượng tồn khả dụng tại vị trí kệ, hệ thống rollback transaction và báo lỗi cảnh báo chi tiết thay vì trừ ngầm một phần.
10. **Quy chuẩn hiển thị Niên vụ (Vintage & NV Badge):**
    - Rượu có niên vụ hiển thị `VTG YYYY` (hoặc số năm). Rượu không niên vụ (`vintage = null`) hiển thị huy hiệu `NV` chuẩn design system trên tất cả các bảng và thẻ di động.
11. **Chuẩn hóa hiển thị Tên Vị Trí Kho Thân Thiện trên toàn bộ phân hệ WMS (`/dashboard/warehouse`):**
    - Ẩn hoàn toàn mã địa chỉ kỹ thuật (`LOC-GVM-*`, `LOC-LYS-SR-*`, `LOC-TT-*`) trên giao diện người dùng tại tất cả các màn hình: Bảng Tồn Kho (`WarehouseClient.tsx`), Xuất Kho & Tạo DO (`DeliveryOrderTab.tsx`), Nhập Kho (`GoodsReceiptTab.tsx`), và Dịch Chuyển Tồn Kho (`StockMovementTab.tsx`).
    - Tất cả dropdown chọn vị trí, thẻ gợi ý nhặt hàng và bảng chi tiết đều sử dụng hàm `formatFriendlyLocationName` để chỉ hiển thị tên vị trí tiếng Việt thực tế (ví dụ: `Khu vực sát cửa phụ`, `Khu vực cửa sổ`, `Kệ hàng lẻ`, `Zone A - Pallet 1`), đồng thời ưu tiên gợi ý lô khớp `vintage` trên đơn hàng và cho phép Thủ kho đổi vị trí lấy hoặc tách lấy từ nhiều vị trí kệ khác nhau.

---

## 5. Điều Chuyển Kho (Inter-Warehouse Transfer)

Hệ thống hỗ trợ **nhiều kho** (Kho HCM, Kho HN, Kho Đà Nẵng, Showroom...). Cần chức năng điều chuyển hàng giữa các kho.

### 5.1 Khi Nào Cần Điều Chuyển?
- Cân bằng tồn kho giữa các kho
- Chuyển hàng từ kho chính → Kho vệ tinh gần khách hàng
- Cấp phát hàng từ kho nhập về → Showroom POS
- Cấp phát cho sự kiện/tasting event ở địa điểm khác

### 5.2 Luồng Nghiệp Vụ Phiếu Chuyển Kho Nội Bộ (Transfer Order Voucher & Pick List)

```
Lập Phiếu Chuyển Kho (Form Đơn Hàng)
      ↓
Trạng thái: PENDING_ACCOUNTING (Gửi Kế Toán Duyệt)
      ↓
Kế toán Phê Duyệt (Status: CONFIRMED — Sẵn sàng)
      ↓
Gợi Ý Vị Trí Nhặt Hàng (Pick List FIFO): Hệ thống tự động gợi ý Vị trí Kệ (Zone/Rack/Bin), Mã Lô, Niên Vụ & Số lượng nhặt tại Kho Đi
      ↓
Thủ Kho Xuất (Kho Đi): Bấm "In Phiếu Nhặt Hàng (Pick List A4)" & "Xuất Kho & Vận Chuyển" (Status: IN_TRANSIT, Trừ kho FIFO Kho Đi)
      ↓
Thủ Kho Nhận (Kho Đến): Kiểm hàng thực nhận & bấm "Xác Nhận Nhận Hàng" (Status: RECEIVED, Khởi tạo Stock Lot Kho Đến)
```

**Đặc tả Phiếu Chuyển Kho Nội Bộ & Luồng Nhặt Hàng:**
- **Mẫu Chứng Từ Form Đơn Hàng (`TO-YYMM-xxxx`)**: Đầy đủ thông tin Kho Đi, Kho Đến, Người Lập Phiếu, Ngày Chuyển, Lý Do Chuyển & Giá Trị Chuyển Kho (Kiểm tra tồn kho Khả dụng Real-time ở Kho Đi).
- **Gợi Ý Vị Trí Nhặt Hàng (Pick List FIFO - Kho Xuất)**: Hệ thống tự động phân tích và chỉ định Vị trí Kệ (Location Code), Mã Lô (`LotNo`), Niên vụ (`Vintage`) và Số lượng chai cần lấy tại từng ô kệ ở Kho Đi theo đúng nguyên tắc FIFO.
- **Mẫu In Giấy A4 Ký 4 Bên (`A4 Printable Voucher`)**: Tích hợp giao diện in ấn khổ A4 tiêu chuẩn chứng từ Kế toán Việt Nam, hỗ trợ 2 chế độ in:
  1. **Phiếu Chuyển Kho Nội Bộ A4**: 4 ô ký tên bằng tay ở chân phiếu dành cho: **Người Lập Phiếu**, **Kế Toán Phê Duyệt**, **Thủ Kho Xuất (Kho Đi)**, **Thủ Kho Nhận (Kho Đến)**.
  2. **Danh Sách Nhặt Hàng (Pick List A4)**: Mẫu in chuyên dụng cho thủ kho di chuyển nhặt hàng tại các kệ kho, hiển thị nổi bật Cột Vị Trí Kệ, Mã Lô, SL Cần Nhặt và ô tích xác nhận nhặt.

### 5.3 Xử Lý Tồn Kho & Kiểm Đếm Thực Nhận (Actual Receipt & Loss Handling)

| Trạng thái | Kho Đi (fromWarehouse) | Kho Đến (toWarehouse) | Ghi Chú & Tồn Kho |
|---|---|---|---|
| **DRAFT** | Còn đủ | Chưa có | Phiếu nháp, có thể chỉnh sửa/xóa dòng hoặc hủy |
| **PENDING_ACCOUNTING** | Còn đủ | Chưa có | Kế toán kiểm tra & duyệt phiếu hoặc từ chối |
| **CONFIRMED** | Còn đủ (chưa trừ) | Chưa có | Đã duyệt; có thể hủy nếu kho chưa kịp xuất hàng |
| **IN_TRANSIT** | Đã xuất (-) theo FIFO | Đang vận chuyển | Hàng rời kho xuất, trừ tồn kho khả dụng tại Kho Đi |
| **RECEIVED** | Đã xuất (-) | Nhập kho (+) theo thực nhận | Nhận đủ hoặc ghi nhận hao hụt |

**Quy trình Kiểm Đếm Thực Nhận & Chọn Vị Trí Kệ Nhận:**
1. **Kiểm đếm thực nhận từng SKU (`qtyReceived`)**: Thủ kho nhận kiểm đếm thực tế; `0 <= qtyReceived <= qtyTransferred`. Nghiêm cấm nhận vượt quá số xuất.
2. **Chọn Vị Trí Kệ Nhận (`destLocationId`)**: Cho phép chọn linh hoạt vị trí kệ (Zone/Rack/Bin) tại Kho Đến cho từng SKU. Xác thực an toàn: Location bắt buộc thuộc về `toWarehouseId`.
3. **Bảo toàn Nguồn Gốc Lô Gốc & Định Danh An Toàn NXT**:
   - Nếu tại kệ nhận đã có sẵn lô cùng sản phẩm, niên vụ, shipment và pháp nhân: tự động cộng dồn tồn kho.
   - Nếu chưa có: tạo lô mới với mã `TRF-${cleanLot}/${whCode}` (ví dụ `TRF-LOT-2608-0005/TA-GVM`). Giữ nguyên `shipmentId`, `unitLandedCost`, `ownerEntityId` và `vintage`. Tiền tố `TRF-` ngăn double-counting trong Báo Cáo Nhập Xuất Tồn (NXT).
4. **Biên Bản Hao Hụt & Chênh Lệch Vận Chuyển**:
   - Nếu phát hiện vỡ, hỏng hoặc thiếu hàng (`qtyReceived < qtyTransferred`), hệ thống tự động sinh biên bản chênh lệch kèm mốc thời gian và ghi chú của thủ kho, lưu trực tiếp vào trường `notes` của chứng từ chuyển kho.
5. **Đồng Bộ Sổ Cái Nhập Xuất Tồn (NXT Ledger)**:
   - Sổ cái NXT (`actions-nxt.ts`) tính Nhập Chuyển Kho (`Transfer IN`) theo chính xác `qtyReceived` thực tế, bảo đảm số dư tồn kho cuối kỳ khớp 100% với tồn kho khả dụng thực tế trên kệ.

### 5.4 Database Design (Transfer)

```
TransferOrder {
  id, to_no (unique), from_warehouse_id, to_warehouse_id,
  requested_by, approved_by, status
  (DRAFT | CONFIRMED | IN_TRANSIT | RECEIVED | CANCELLED),
  created_at, shipped_at, received_at
}

TransferOrderLine {
  id, to_id, product_id, lot_id,
  from_location_id, to_location_id (planned),
  qty_requested, qty_shipped, qty_received
}

StockMove {
  id, reference_type (GR|DO|TRANSFER|COUNT_ADJ|WRITE_OFF),
  reference_id, product_id, lot_id,
  from_location_id, to_location_id,
  qty, moved_at, moved_by
}
```

> `StockMove` là bảng audit log toàn bộ di chuyển tồn kho — Truy xuất history đầy đủ.

---

## 6. Quản Lý Hàng Lỗi / Quarantine

Khu riêng biệt (Quarantine Zone) để cách ly hàng chờ xử lý:

**Nguồn vào Quarantine:**
- Phát hiện bể vỡ lúc nhập kho (GR)
- Hàng khách hàng trả về (Chất lượng không đạt)
- Shipper báo cáo bể vỡ khi giao (từ TRS module)

**Xử lý Quarantine:**
| Quyết định | Hành động |
|---|---|
| Hàng vẫn tốt | Chuyển về kho thường (Transfer to Storage) |
| Hàng hỏng hoàn toàn | Write-off (Xóa tồn, ghi vào Chi phí tổn thất) |
| Hàng bể do vận chuyển | Lập hồ sơ bảo hiểm (Link Insurance Claim) |
| Trả lại cho NCC | Tạo Return PO |

---

## 6. Kiểm Kê Kho Nâng Cao (Stock Count System)

Hệ thống kiểm kê kho bãi đa chế độ, hỗ trợ đếm bằng điện thoại theo vị trí, kiểm kê mù, phân công nhân sự và in Biên bản kiểm kê chuẩn kế toán có chữ ký 3 bên.

### 6.1 4 Chế Độ Phạm Vi Kiểm Kê (Scope Types)
1. 📦 **Kiểm kê Full Kho (`FULL_WAREHOUSE`):** Quét toàn bộ sản phẩm và tất cả vị trí trong kho (kiểm kê tổng thể cuối kỳ).
2. 🔄 **Cycle Count (Kiểm kê chu kỳ):** Chọn cụ thể theo **Vị trí (Zone/Rack)** hoặc **Nhóm danh mục sản phẩm (Rượu vang đỏ/trắng/loại rượu)**.
3. ⚡ **Kiểm kê mã có giao dịch (`TRANSACTED_ITEMS`):** Tự động lọc các mã SKU có phát sinh Giao dịch Nhập (GR), Xuất (DO), hoặc Điều chuyển trong N ngày gần nhất (mặc định 30 ngày).
4. 🚨 **Kiểm kê Đột xuất (`SPOT_COUNT`):** Cho phép Ban Quản Lý / Kiểm toán chọn cụ thể **Danh sách Mã SKU bất kỳ** HOẶC **Khu vực/Kệ cụ thể** để phát lệnh kiểm kê tức thì không báo trước.

### 6.3 Hiện Đại Hóa Giao Diện Kiểm Kê Kho (Modern Stock Count Workflow - Tháng 11/2026)

Thực hiện hợp nhất và thay thế trải nghiệm kiểm kê kho cũ tại `/dashboard/stock-count` bằng kiến trúc và thao tác mượt mà của công cụ kiểm kê hiện đại:
- **Chuẩn hóa Hiển thị Tên Vị Trí Kho Thân Thiện (`location-names.ts`):**
  - Tuyệt đối loại bỏ việc hiển thị các mã địa chỉ khô khan (`LOC-GVM-A1`, `LOC-TT-PALLET-4`, `t1-1`).
  - Toàn bộ giao diện kiểm kê, thẻ vị trí, bộ lọc và phiếu in hiển thị Tên Tiếng Việt thực tế theo ngữ cảnh kho:
    - *Kho Showroom (Lys):* Phòng ngoài T1 - kệ to, Phòng trong T1 - kệ to, Phòng trong T1 - Tủ lạnh, Kệ rượu ngang...
    - *Kho Thắng Ân (GVM Tầng 2):* Kệ hàng lẻ, Kệ cạnh hàng lẻ, Khu vực cạnh bồn rửa, Khu vực sát cửa phụ, Khu vực cửa chính, Khu vực sát tường, Kệ hàng mẫu, Khu vực cửa sổ...
    - *Kho Thường Tín:* Zone A - Pallet 1..12, Zone A - Pallet Cạnh Cửa, Zone B - Kệ Sắt Kho Cũ, Zone B - Pallet 1..14 Kho Cũ...
- **Khởi tạo Đợt Kiểm Kê Linh Hoạt (`CreateSessionModal.tsx`):**
  - **Kiểm kê Toàn phần (Full Warehouse):** Nạp toàn bộ danh mục sản phẩm và toàn bộ vị trí lưu kho.
  - **Kiểm kê Một phần (Partial / Cycle Count):** Cho phép tick chọn danh sách các vị trí kho thân thiện với tiện ích Chọn tất cả / Bỏ chọn nhanh, kèm bộ lọc phân loại sản phẩm.
  - Hỗ trợ chế độ Blind Count (Ẩn tồn sổ sách chống gian lận).
- **Màn hình Kiểm Đếm Thực Tế Hiện Đại (`ModernStockCountView.tsx`):**
  - **Chế độ Thẻ Vị Trí (Spots View):** Trực quan hóa tiến độ kiểm kê của từng kệ/khu vực (Đã kiểm X/Y mã, huy hiệu Chưa kiểm / Đang đếm / Hoàn thành kèm thanh tiến độ).
  - **Đếm Hàng Nhanh (Count View):** Bộ đếm Thùng + Chai lẻ độc lập tự động tính tổng chai (`cases * unitsPerCase + loose`), nút `+` / `-`, nhập số trực tiếp, tự động lưu ngầm (debounced autosave 600ms) chống mất kết nối, hỗ trợ thêm mã phát sinh ngay tại kệ.
  - **Màn hình Tổng Hợp & Phê Duyệt Tồn Kho ERP (Summary View):**
    - Thống kê thời gian thực: Tổng mặt hàng, Tổng chai sổ sách, Tổng chai thực tế, Lệch (+/- chai), Giá trị lệch (VNĐ).
    - Xem chi tiết theo Mặt hàng, theo Vị trí, hoặc danh sách Cảnh báo lệch kho.
    - Nút **"Phê Duyệt & Cập Nhật Tồn ERP"**: Thực thi transaction cập nhật trực tiếp `StockLot` (tồn khả dụng), cập nhật vị trí `Location`, tự sinh phiếu điều chỉnh kho `ADJ-xxx` chuẩn kiểm toán ERP.
    - Hỗ trợ In Biên bản kiểm kê chuẩn hóa.
- **Kịch bản Đồng bộ Chốt Tồn 2 Kho (`scripts/sync-showroom-count-to-erp.ts`):** Tự động chuyển đổi toàn bộ 608 lượt đếm từ công cụ kiểm kê Showroom/GVM thành các bản ghi kiểm kê và cập nhật số tồn thực tế vào ERP sẵn sàng cho việc xuất kho hàng ngày.
- **Trung Tâm Điều Hành Kiểm Kê Dành Cho Lead / Trưởng Kho (Live Lead Command Center Dashboard):** Tích hợp chế độ `🔴 LIVE SYNC (5s)` tự động tải dữ liệu thời gian thực. Bảng điền đóng vai trò Bảng chỉ huy giúp Trưởng kho / Lead theo dõi tiến độ đếm thực tế của từng nhân viên trên điện thoại (tỷ lệ %, số chai khớp, số chai lệch), lọc đa tiêu chí theo **Vị trí kệ / Nhân viên phụ trách / Trạng thái chênh lệch**, và ghi nhận vết thời gian thực đếm (`countedAt` timestamp audit trail).
- **Linh hoạt Giao diện Đếm Điện Thoại & Bảng Điền Trực Tiếp (Mobile Counter ↔ Interactive Grid Table):** Cho phép người dùng chuyển đổi linh hoạt 2 chiều giữa chế độ đếm tập trung di động (`MobileLocationCounter`) và chế độ Bảng Điền trực tiếp kiểu Bảng tính Spreadsheet (`StockCountTableModal`).
- **Bộ Lọc Vị Trí / Kệ Kho (Location/Zone Dropdown Filter):** Cho phép chọn lọc nhanh vị trí kệ kho (`Khu A - Kệ 01`, `Khu B - Kệ 02`...) ngay trên Bảng Điền để kho tập trung kiểm kê và chốt chênh lệch theo từng khu vực cụ thể.
- **Chèn thêm Mã SKU / Vintage ngoài danh sách (`+ Chèn Mã Bổ Sung`):** Cho phép nhân viên kiểm kê ghi nhận trực tiếp các mã sản phẩm hoặc niên vụ (Vintage) phát sinh thực tế trên kệ nhưng chưa được tạo sẵn trong danh sách kiểm kê ban đầu. Hỗ trợ tự động ánh xạ `locationId` theo mã kệ trong kho, gợi ý chip vị trí kệ có sẵn, stepper `+/-` cho số thùng/chai lẻ, tự động kích hoạt phiên từ `DRAFT` sang `IN_PROGRESS` và mở ngay dòng vừa thêm trên giao diện đếm di động.
- **Kiểm kê theo Niên Vụ (Vintage Tracking):** Đơn vị sản phẩm kiểm kê hiển thị rõ ràng Niên vụ (`vintage`: 2018, 2019, NV...), đảm bảo việc kiểm đếm chính xác từng lô rượu theo niên vụ xuất xứ.
- **Quy đổi Thùng + Chai Lẻ Tự Động (Case & Loose Bottle Conversion):** Tự động quy đổi số lượng tổng chai sang `X thùng + Y chai lẻ` dựa theo quy cách đóng thùng (`unitsPerCase`, mặc định 6 chai/thùng) nhưng giữ độc lập state 2 ô nhập khi gõ số nhiều chữ số (ví dụ gõ `12` chai lẻ không bị tự nhảy modulo sang số thùng giữa chừng).
- **Giao diện Đếm Di Động Tối Ưu Công Thái Học (`MobileLocationCounter`):**
  - Header thu gọn 2 hàng kèm nút lọc nhanh kệ được phân công (`Của tôi` theo `currentUserId`).
  - Tự động lưu ngầm (`autoSaveDirtyLine`) khi nhân viên chuyển sang mã trước/sau, bấm `Chưa đếm`, hoặc đổi tab (`Sơ đồ kệ` / `Đếm từng mã` / `Danh sách`) mà chưa kịp bấm nút Lưu.
  - Đồng bộ mảng định vị giữa chế độ `FOCUS` và `LIST` (`openLineInFocus(lineId)`), đảm bảo chạm vào bất kỳ dòng nào trong danh sách hoặc báo cáo tổng kết kệ đều mở chính xác sản phẩm đó.
  - Khóa chỉ đọc (`isLockedStatus`) đối với các phiên kiểm kê đã `APPROVED` hoặc `CANCELLED`.
- **Chế độ Kiểm kê Mù Bảo Mật Tuyệt Đối (Strict Blind Count):** Khi bật tùy chọn "Giấu tồn sổ sách" (`isBlind = true`), hệ thống ẩn hoàn toàn tồn sổ sách (`qtySystem`), ẩn huy hiệu `Có lệch` trên sơ đồ kệ, thay tab lọc `Khớp / Lệch` bằng `Đã đếm`, cho phép mở khung ghi chú/nguyên nhân & chụp ảnh bằng chứng độc lập mà không tiết lộ trạng thái lệch, đồng thời ẩn chỉ số khớp/lệch trên bảng tổng kết khu vực (`completeZoneCount` hỗ trợ cả chốt từng kệ lẫn `ALL` toàn bộ kho).
- **Phân công Nhân sự (Staff Assignment):** Gán nhân viên chịu trách nhiệm kiểm kê (`assignedTo`). Nhân viên mở điện thoại thấy ngay các kệ/mã của mình qua bộ lọc `Của tôi`.
- **Phân loại & Chụp ảnh Bằng chứng:** Ghi nhận nguyên nhân chênh lệch (`VỠ_HỎNG`, `NHẦM_MÃ`, `XUẤT_CHƯA_GHI_SỔ`, `THẤT_THOÁT`...) và chụp ảnh bằng chứng bằng Camera (tự động nén WebP client-side trước khi tải lên).
- **Tự động Khởi tạo Phiếu Điều Chỉnh Kế Toán (Auto Stock Adjustment Voucher):** Khi duyệt phiếu kiểm kê (`APPROVED`), hệ thống tự động tính giá trị chênh lệch (VND) và sinh Bút toán kế toán điều chỉnh tồn kho (Nợ 632 / Có 156 hoặc Nợ 1388 / Có 156).
- **In Biên bản kiểm kê chuẩn A4 Kế toán theo Tên Pháp Nhân Kho (Printable Audit Report):** Mẫu Biên bản kiểm kê A4 tiêu chuẩn Kế toán Việt Nam, tự động truy xuất Tên Pháp Nhân (`legalEntityName`), Mã số thuế (`legalEntityTaxId`) và Địa chỉ từ cấu hình Kho Hàng. Đơn giản hóa bỏ toàn bộ chữ ký điện tử rườm rà, thay bằng 4 khung chữ ký đóng dấu bằng tay mực thực tế (*Người lập phiếu*, *Người kiểm kê*, *Thủ kho / BQL Kho*, *Kế toán kho / Giám đốc*).

---

## 7. Dashboard Kho (Warehouse Dashboard)

Giao diện tổng quan cho Quản lý Kho:
- **Tổng tồn kho:** Số chai / Số thùng / Giá trị VND (từ Landed Cost)
- **Heatmap vị trí:** Màu sắc thể hiện ô kệ đang trống / đang có hàng / quá tải
- **Slow-moving Alert:** SKU không xuất trong > 180 ngày
- **Sắp về (In-transit):** Từ AGN module — Container nào sắp về, số lượng dự kiến
- **Quarantine List:** Hàng đang chờ xử lý

---

## 10. Sơ Đồ Kho 2D — Visual Warehouse Map

> **Tab "Sơ Đồ Kho" trong module WMS** — Bản đồ 2D trực quan, hỗ trợ kéo thả sắp xếp (Admin only).

### 10.1 Tính Năng

| Tính năng | Mô tả |
|---|---|
| **Canvas 2D** | Grid background, pan (kéo nền), scroll wheel zoom (0.3x–3x), reset view |
| **Location blocks** | Hiển thị locationCode, occupancy bar, màu theo mức chiếm dụng (xanh→vàng→đỏ) |
| **Zone labels** | Label tự động hiển thị tên Zone phía trên nhóm locations |
| **Tìm sản phẩm** | Gõ SKU/tên → highlight vị trí trên bản đồ (pulse glow animation) + hiển thị kết quả |
| **Chi tiết vị trí** | Click location → panel phải hiển thị: Zone/Rack/Bin, loại, chiếm dụng %, danh sách SP |
| **Edit mode (Admin)** | CEO/Thủ kho bật "Chỉnh Sửa" → kéo thả từng location block trên canvas |
| **Auto Grid** | Tự động sắp xếp locations theo lưới nhóm theo Zone (6 cột/zone) |
| **Batch Save** | Lưu toàn bộ vị trí layout cùng lúc (transaction) |
| **Chú thích** | Legend: 5 mức chiếm dụng (Trống/Thấp/TB/Cao/Đầy) + Zone colors |

### 10.2 Phân Quyền

| Vai trò | Xem bản đồ | Tìm SP | Kéo thả / Lưu layout |
|---|---|---|---|
| CEO | ✅ | ✅ | ✅ |
| Thủ kho | ✅ | ✅ | ✅ |
| Các role khác | ✅ | ✅ | ❌ (ẩn nút Chỉnh Sửa) |

### 10.3 Backend (actions-map.ts)

```
getWarehouseMapData(warehouseId)         → MapWarehouse with locations + stock occupancy
updateLocationPosition(locationId, pos)  → Admin-only single location update
saveWarehouseLayout(warehouseId, layouts) → Admin-only batch position save (transaction)
autoLayoutWarehouse(warehouseId)          → Auto-grid by zone (6 cols, padding, zone gap)
searchProductLocations(warehouseId, term) → Find product → return locationIds for highlight
```

---

## 11. Sổ Nhập Xuất Tồn Kho — Warehouse Inventory Summary & Detail Ledger (NXT)

> **Tab "Nhập Xuất Tồn" trong module WMS** — Báo cáo Nhập - Xuất - Tồn toàn bộ kho hàng với khả năng lọc theo khoảng thời gian và **Drill-down Sổ Chi Tiết**.

### 11.1 Tính Năng Báo Cáo Tổng Hợp Kho (Summary View)

| Tính năng | Mô tả |
|---|---|
| **Bộ lọc khoảng thời gian** | Từ ngày → Đến ngày với các preset nhanh: *Tháng này*, *Tháng trước*, *Quý này*, *Năm nay*, *Tùy chỉnh* |
| **Bộ lọc kho hàng** | Tất cả các kho hoặc chọn 1 kho cụ thể |
| **Bảng tổng hợp cả kho** | Hiển thị tất cả SKU với các cột: Mã SKU, Tên SP, ĐVT, **Tồn Đầu Kỳ** (SL & Giá trị), **Nhập Trong Kỳ** (SL & Giá trị), **Xuất Trong Kỳ** (SL & Giá trị), **Tồn Cuối Kỳ** (SL & Giá trị), **Đơn Giá Vốn BK (Landed Cost)** |
| **Thẻ KPI tổng quan** | 5 chỉ số: *Tổng SKU*, *Tồn Đầu Kỳ*, *Tổng Nhập Trong Kỳ*, *Tổng Xuất Trong Kỳ*, *Tồn Cuối Kỳ* |
| **Lọc phát sinh** | Option *Chỉ hiện sản phẩm có tồn kho hoặc có phát sinh* để tối ưu báo cáo |
| **Export CSV** | Xuất báo cáo Nhập Xuất Tồn tổng hợp 13 cột với mã định dạng UTF-8 BOM cho Excel |

### 11.2 Tính Năng Sổ Chi Tiết Mã Sản Phẩm (Drill-Down Detail View)

| Tính năng | Mô tả |
|---|---|
| **Kích hoạt Drill-down** | Click vào mã SKU hoặc nút *Sổ Chi Tiết* ở bất kỳ dòng nào trong Bảng Tổng Hợp |
| **Giao diện chi tiết** | Banner thông tin sản phẩm (SKU, tên, loại rượu, xuất xứ, tồn kho hiện tại) + Nút `← Quay lại Bảng Tổng Hợp` |
| **Mốc Tồn Đầu Kỳ** | Dòng hiển thị số dư Tồn Đầu Kỳ chuẩn xác tại mốc ngày `dateFrom` |
| **Sổ chứng từ lũy kế** | Danh sách phiếu GR (nhập) / DO (xuất) và các đơn hàng `SalesOrder` (`DELIVERED` / `INVOICED` / `PAID`) xuất thẳng không tạo phiếu DO (lấy `so.createdAt` làm ngày xuất kho) trong khoảng thời gian, tự động tính **Tồn Lũy Kế (Running Balance)** từng dòng |
| **Phân bổ vị trí kho** | Panel bên phải hiển thị chi tiết các Lô hàng (`StockLot`) & Vị trí (`LocationCode`) đang lưu trữ thực tế |

### 11.3 Backend (`actions-nxt.ts`)

```typescript
getWarehouseNXTReport(filters)           → { items: WarehouseNXTItem[], summary: WarehouseNXTSummary }
getStockMovements(filters)                → { movements: StockMovementRow[], summary: NXTSummary } (Tính openingBalance chuẩn & running balance)
getProductSearchOptions(search?)          → ProductOption[] (SKU, name)
getProductStockByLocation(productId)      → Current lots with location details
```

---

## 12. Quản Lý Tồn Kho & Kiểm Hàng Mẫu — Sample Wine Inventory

> **Tab "Quản Lý Hàng Mẫu" trong module WMS** — Quản lý hàng mẫu riêng biệt không bán hàng thương mại, hỗ trợ hàng có SKU / chưa có SKU, ô đánh dấu Chính ngạch vs Tiểu ngạch trực quan và quy trình kiểm hàng mẫu tinh gọn.

### 12.1 Đặc Điểm Tính Năng
- **Tách biệt 100% kho bán hàng**: Dữ liệu lưu tại model `SampleProduct` và `SampleTransaction`, không bị xuất bán nhầm.
- **Hỗ trợ 2 dạng mẫu**: Đã có mã SKU hệ thống OR Chưa có SKU (tự nhập tên rượu mẫu).
- **Ô đánh dấu Chính ngạch / Tiểu ngạch**:
  - *Chính Ngạch (FORMAL)*: Hàng nhập khẩu chính ngạch (có tờ khai Hải quan).
  - *Tiểu Ngạch / Xách Tay (INFORMAL)*: Hàng winery gửi thử nếm, quà tặng kèm, xách tay nội bộ.
  - Hỗ trợ chuyển đổi nhanh (1-click toggle) trực tiếp trên danh mục tồn kho.
- **Kiểm hàng mẫu (Sample QC & Inspection)**:
  - Tích hợp ô đánh dấu kiểm hàng ngay khi khai báo nhập mẫu mới.
  - Phiếu Kiểm tra & Nghiệm thu mẫu: Checklist nhanh 3 tiêu chí (Nút/seal nắp chai, nhãn mác chai nguyên vẹn, cảm quan màu sắc & thử nếm tasting).
  - Trạng thái nghiệm thu: `Đã kiểm đạt (PASSED)` / `Không đạt (FAILED)` / `Chờ kiểm tra (PENDING)`.
- **Nhật ký xuất mẫu theo mục đích**: *Thử rượu/Sommelier tasting*, *Tặng khách VIP*, *Sự kiện/Workshop*, *Marketing/Media*, *Hư hỏng/Bể vỡ*.

### 12.2 Backend (`actions-sample.ts`)
```typescript
getSampleProducts(filters)          → SampleProductItem[] (hỗ trợ filter originType & inspectionStatus)
getSampleInventoryStats()           → SampleInventoryStats (5 KPI stats)
createSampleProduct(data)           → Create sample item, initial inbound receipt & initial QC flag
createSampleTransaction(data)       → Create SMR/SMO/SMA doc & update qtyOnHand
getSampleTransactions(filters)      → SampleTransactionItem[]
recordSampleInspection(data)        → Lưu kết quả kiểm hàng & nghiệm thu chất lượng mẫu
updateSampleOrigin(id, originType)  → Cập nhật nhanh nguồn hàng Chính ngạch / Tiểu ngạch
```

## 8. Database Design

```
Warehouse → Zone → Rack → Bin (Location)
StockLot { lot_no, sku, shipment_id, qty, unit_cost, received_date, location_id, vintage, status }
StockMove { lot_id, from_location, to_location, qty, move_type, reference_id, created_at }
GoodsReceipt { gr_no, po_id, warehouse_id, status, confirmed_by, confirmed_at }
GoodsReceiptLine { gr_id, sku, lot_id, qty_expected, qty_received, variance }
DeliveryOrder { do_no, so_id, warehouse_id, status }
DeliveryOrderLine { do_id, sku, lot_id, location_id, qty_picked, qty_shipped }
PickList { do_id, assigned_to, status }
PickListLine { pick_id, sku, lot_id, bin_location, qty }
StockCountSession { zone_id, type, status, started_at, completed_at }
StockCountLine { session_id, sku, loc_id, qty_system, qty_actual, variance, assigned_to_id }
TransferOrder { from_wh_id, to_wh_id, status, shipped_at, received_at }
TransferOrderLine { to_id, product_id, lot_id, qty_requested, qty_shipped }
StockMove { reference_type, reference_id, product_id, lot_id, from_loc, to_loc, qty }
```

---

## 9. Quét Mã Bằng Camera Điện Thoại (Mobile Scanner)

> **Thủ kho dùng điện thoại cá nhân** — Không cần mua máy quét chuyên dụng đắt tiền.

### 9.1 Công Nghệ

Ứng dụng web (Next.js) chạy như **PWA (Progressive Web App)**. Trên điện thoại:

```
Thủ kho mở trình duyệt (Chrome/Safari) → Vào đường dẫn kho
→ "Thêm vào màn hình chính" (Add to Home Screen)
→ Chạy như app thực sự, có thể dùng offline
→ Click "Quét mã" → Camera tự bật (Không cần cài app)
```

**Thư viện sử dụng:** [`html5-qrcode`](https://github.com/mebjas/html5-qrcode) (hoặc `@zxing/browser`)
- Hỗ trợ: QR Code, EAN-13, Code 128, Code 39
- Hoạt động: iPhone (Safari) ✅, Android (Chrome) ✅
- Không cần Internet nếu dùng Supabase local cache

### 9.2 Các Nghiệp Vụ Hỗ Trợ Quét Camera

| Nghiệp Vụ | Scan gì | Kết quả |
|---|---|---|
| **Nhập kho (GR)** | Barcode EAN chai | Auto điền SKU, số lượng |
| **Xác nhận vị trí** | QR Bin Location | Gán lot vào đúng Bin A-01-02 |
| **Xuất kho (Picking)** | QR Lot hoặc EAN | Xác nhận đúng hàng/lot cần lấy |
| **Kiểm kê** | QR Bin → QR Lot | Đếm từng ô theo thứ tự |
| **Điều chuyển kho** | QR Lot | Confirm hàng đúng khi bàn giao |
| **POS Showroom** | QR/EAN chai | Add vào giỏ hàng bán |
| **Truy xuất** | QR bất kỳ | Xem thông tin lot/chai ngay |

### 9.3 Giao Diện Mobile WMS

```
┌──────────────────────────────┐
│ 🏭 KHO HCM — Thủ kho: Tuấn  │
├──────────────────────────────┤
│  [📷 QUÉT MÃ NHANH]          │
│                              │
│  ┌──────────────────────┐    │
│  │                      │    │
│  │   📷 Camera Live     │    │
│  │   ┌──────────┐       │    │
│  │   │ aim here │       │    │
│  │   └──────────┘       │    │
│  │                      │    │
│  └──────────────────────┘    │
│                              │
│  Kết quả: LOT-2403-0042      │
│  Château Pétrus 2018         │
│  Bin: A-02-03 | Còn: 48 chai │
│                              │
│  [NHẬP KHO] [XUẤT KHO] [XEM] │
└──────────────────────────────┘
```

### 9.4 Luồng Nhập Kho Bằng Điện Thoại

```
1. Mở app → Chọn "Nhập Kho" → Chọn GR #
2. Scan EAN chai đầu tiên → SKU tự điền
3. Nhập số lượng thực nhận (bàn phím số lớn, dễ bấm)
4. Scan QR Bin Location để gán vị trí
5. Lặp lại cho SKU tiếp theo
6. Confirm GR → Đồng bộ lên server
```

### 9.5 Offline Support (Hoạt Động Không Có Internet)

```
WMS Mobile App (PWA):
  - Cache danh sách GR đang mở (Service Worker)
  - Lưu thao tác scan offline → IndexedDB
  - Khi có kết nối → Auto sync lên Supabase
```
Cần thiết vì kho có thể có vùng mù sóng.

---

## 13. Hệ Thống Kiểm Tra Kho & Sổ Theo Dõi Nhiệt Độ Độ Ẩm (Warehouse Inspection Checklist System)

> **Tab "Kiểm Tra Kho & Sổ Nhiệt Ẩm" trong module WMS** — Bắt nguồn từ thực tế vận hành tại hầm rượu (`So_Theo_Doi_Nhiet_Do_Do_Am.xlsx` Form 5.3-A và `So_Kiem_Tra_Dinh_Ky_Kho_Thanh_Tri.xlsx`). Đảm bảo toàn vẹn chất lượng rượu vang nhập khẩu cao cấp (Grand Cru, Bordeaux, Bourgogne...) vốn cực kỳ nhạy cảm với nhiệt độ và độ ẩm.

### 13.1 Phân Loại Phiếu Kiểm Tra (`WarehouseInspectionType`)

1. **Sổ Theo Dõi Nhiệt Độ & Độ Ẩm 12h (`DAILY_TEMPERATURE_HUMIDITY`)**:
   - Tần suất: 2 lần/ngày (Ca Sáng 08:00 & Ca Chiều 16:00).
   - Đo nhiệt độ tại 3 vị trí kho: Gần cửa ra vào (`TEMP_DOOR`), Trung tâm kho (`TEMP_CENTER`), Góc xa / Cuối kho (`TEMP_CORNER`).
   - Đo độ ẩm tương đối (%) và đánh giá Đạt / Không Đạt.
   - Ngưỡng an toàn hầm vang: Nhiệt độ 16°C - 20°C (Cảnh báo khi > 22°C hoặc < 14°C), Độ ẩm 60% - 75% (Cảnh báo khi > 80% hoặc < 50%).

2. **Phiếu Kiểm Tra Định Kỳ Tuần (`PERIODIC_AUDIT`)**:
   - Tần suất: Thứ 2 và Thứ 5 hàng tuần.
   - Đánh giá 4 nhóm tiêu chuẩn vận hành:
     - Nhóm A: Môi trường & Thiết bị (Nhiệt kế cơ/điện tử, máy lạnh công nghiệp, máy hút ẩm, quạt thông gió, hệ thống chiếu sáng).
     - Nhóm B: An ninh & Cơ sở hạ tầng (Cửa kho, khóa niêm phong, bình PCCC, camera an ninh, pallet, lưới chống côn trùng/chuột).
     - Nhóm C: Tình trạng hàng hóa & Vệ sinh (Sắp xếp theo vintage/pháp nhân, không để rượu sát sàn/sát tường, vệ sinh quét dọn, không mùi lạ).
     - Nhóm D: Quy trình chụp ảnh hiện trường (Ảnh nhiệt kế, ảnh cụm điều hòa, ảnh 4 góc kho, ảnh sự cố bất thường).

### 13.2 Chụp Ảnh Đóng Dấu Bản Quyền (TimeMark Watermark Camera)
- Tích hợp HTML5 Canvas chụp ảnh trực tiếp từ camera điện thoại/máy tính bảng.
- Watermark tự động gồm: Tên kho bãi, Ngày giờ thực tế (ISO/VN format), Tọa độ GPS kinh độ & vĩ độ, Tên nhân viên kiểm tra, và Hạng mục kiểm tra.
- Tự động nén và sinh ảnh thu nhỏ Thumbnail siêu nhẹ (~25KB) phục vụ hiển thị bảng và danh sách mà không làm phình dung lượng database.

### 13.3 Hàng Đợi Lưu Trữ Offline (Offline Draft Queue)
- Khắc phục triệt để sự cố mất sóng 4G/WiFi trong hầm rượu ngầm và kho bảo ôn cách nhiệt.
- Lưu trữ nháp an toàn trên trình duyệt qua LocalStorage (`WAREHOUSE_INSPECTION_OFFLINE_DRAFTS_V1`).
- Tự động nhận diện mạng internet và kích hoạt đồng bộ (Auto Sync) lên server, hoặc cho phép thủ kho bấm nút "Đồng bộ ngay".

### 13.4 Đánh Giá Tự Động & Bắn Cảnh Báo Telegram Khẩn Cấp
- Khi nhiệt độ vượt ngưỡng an toàn (> 22°C) hoặc có tiêu chí kiểm tra bị đánh giá `FAILED`:
  - Phiếu kiểm tra tự động chuyển trạng thái `PENDING_APPROVAL` (Chờ quản lý duyệt xử lý).
  - Tự động gửi thông báo khẩn cấp tới kênh Telegram Bot Quản lý Kho kèm hình ảnh và vị trí vi phạm.
  - Ban Quản lý / Giám đốc kho ký duyệt phê duyệt giải pháp khắc phục trực tiếp trên hệ thống.

### 13.5 Xuất Excel Chuẩn Form Doanh Nghiệp
- Tích hợp thư viện `ExcelJS` sinh file `.xlsx` định dạng chuẩn 100% theo Form 5.3-A và Phiếu kiểm tra Thanh Trì.
- Đầy đủ tiêu đề, viền ô, màu cảnh báo, chữ ký thủ kho và quản lý duyệt.

---

## 14. Implementation Status (Trạng Thái Triển Khai)

> Cập nhật 10/03/2026 — **Hoàn thiện 100% + 2 tính năng mới (NXT, 2D Map)**

### ✅ Core Features (Đã triển khai từ trước)

| Tính năng | File code | Ghi chú |
|---|---|---|
| Warehouse CRUD | `warehouse/actions.ts` | Tạo, sửa, xóa warehouses + locations |
| Location Heatmap | `getLocationHeatmap` | Occupancy per zone |
| Stock Inventory | `getStockInventory` | Lot view: filter by warehouse, wine type, status |
| Goods Receipt | `createGoodsReceipt`, `confirmGoodsReceipt` | GR từ PO → StockLot auto-create |
| Delivery Order | `createDeliveryOrder`, `confirmDeliveryOrder` | DO từ SO → FIFO pick + auto COGS journal |
| **Stock Transfer** | `transferStock` | Chuyển lot giữa locations |
| **Cycle Count** | Full cycle: `create → record → complete → adjust` | Session-based count with variance |
| **FIFO Picking** | `pickByFIFO` | Auto-select oldest lots |
| **Quarantine** | `moveToQuarantine`, `releaseFromQuarantine` | Cách ly + restore/write-off với approval |
| **Write-Off** | `writeOffStock` | Ghi nhận hao hụt → auto DR 811 / CR 156 |
| **Stock Adjustment** | `adjustStockFromCount` | From cycle count variance |
| **Barcode Scanner** | `scanBarcode` | Scan PRODUCT / LOT / LOCATION |
| **Quick Stock Check** | `quickStockCheck` | Product → all lots + locations + days in stock |
| **GR Variance Report** | `getGRVarianceReport` | PO ordered vs GR received per-product |
| WMS Full Stats | `getWMSFullStats` | 9 KPIs: qty, value, SKUs, quarantine, low-stock alerts |

### ✅ Deep Dive Enhancements (08/03/2026 — 32 gaps xử lý)

#### Phase 1: WMS Dashboard & Stock Table

| Tính năng | File | Ghi chú |
|---|---|---|
| 6 enhanced stat cards | `WarehouseClient.tsx`, `getWMSStats` | +Giá trị kho VND, cảnh báo tồn thấp, hàng nằm lâu >180d |
| Vintage column | `StockTable` component | Hiện năm sản xuất hoặc "NV" |
| Days-in-Stock badge | `DaysInStockBadge` | <90d xanh, 90-180d vàng, >180d đỏ |
| Lot Value column | `StockTable` | qty × unitLandedCost (VND) |
| Sortable stock table | All column headers | Click to sort asc/desc |
| 30+ country flags | `COUNTRY_FLAGS` map | FR, IT, ES, US, AU, AR, CL, ZA... |
| Fixed LOT_STATUS colors | `LOT_STATUS` config | 5 unique: AVAILABLE(xanh), RESERVED(xanh dương), QUARANTINE(vàng), CONSUMED(xám), DAMAGED(đỏ) |
| Warehouse value display | `WarehouseCard` | Tổng giá trị tồn VND trên mỗi card |
| Quarantine auto-load | `handleTabChange` | Tự load data khi mở tab Cách Ly |
| Wine type +2 | Filter dropdown | +Fortified, +Dessert |
| **CSV Export** | `WarehouseClient.tsx` | Nút "↓ Export CSV" — 10 cột, BOM cho Excel |

#### Phase 2: GR & DO Detail Drawers

| Tính năng | File | Ghi chú |
|---|---|---|
| GR confirmer columns | `GoodsReceiptTab.tsx` | +Người XN, +Ngày XN trên bảng |
| GR detail drawer | `getGRDetail` + tab UI | Click row → drawer chi tiết: lines + variance |
| DO detail drawer | `getDODetail` + tab UI | Click row → drawer: lots picked + qty shipped |
| Create GR drawer | `CreateGRDrawer` | PO selection + qty + location input |
| Create DO drawer | `CreateDODrawer` | SO selection + lot + qty input |

#### Phase 3: Transfer Order Improvements

| Tính năng | File | Ghi chú |
|---|---|---|
| Preserve unitLandedCost | `transfers/actions.ts` | 🔥 Critical fix — giá vốn không bị mất khi transfer |
| Transfer detail drawer | `getTransferDetail` + UI | Click row → lines with SKU, qty transferred/received |
| Cancel transfer | `cancelTransferOrder` | Hủy lệnh DRAFT |
| TO number format | `createTransferOrder` | TO-YYMM-NNNN (thay vì TO-000001) |

#### Phase 4: Wine Intelligence

| Tính năng | File | Ghi chú |
|---|---|---|
| Aging color code | `DaysInStockBadge` | Tự đổi màu theo ngày tồn kho |
| Slow-moving stat | `getWMSStats` | slowMovingCount (>180 days) |
| Low-stock alert | `getWMSStats` | lowStockCount (<12 chai/SKU) |

#### Technical Fixes

| Fix | Chi tiết |
|---|---|
| **Modular code split** | `actions.ts` → tách ra `actions-gr.ts` (~250 dòng), `actions-do.ts` (~200 dòng) |
| **Atomic numbering** | GR/DO/Lot numbers: `findFirst({orderBy: 'desc'})` thay `count()+1` — no collision |
| **Session auth** | `confirmGoodsReceipt` + `confirmDeliveryOrder` dùng `getCurrentUser()` thay hardcode `'user-admin'` |
| **Edit/Delete warehouse** | `editWarehouse`, `deleteWarehouse` actions (kiểm tra location trước khi xóa) |

#### Phase 5: Stock Movement Report & 2D Map (10/03/2026)

| Tính năng | File | Ghi chú |
|---|---|---|
| **Schema: Location posX/posY/width/height** | `schema.prisma` | Tọa độ 2D cho visual warehouse map |
| **Tab Nhập Xuất Tồn (NXT)** | `StockMovementTab.tsx`, `actions-nxt.ts` | Search SP → timeline GR/DO + running balance + summary + CSV export |
| **Tab Sơ Đồ Kho 2D** | `WarehouseMapTab.tsx`, `actions-map.ts` | Canvas pan/zoom, drag-drop (admin), occupancy heatmap, product search highlight |
| **Product Search Options** | `getProductSearchOptions()` | Cached search by SKU/name for NXT tab |
| **Stock Movement Query** | `getStockMovements()` | GR lines (nhập) + DO lines (xuất) → running balance |
| **Warehouse Map Data** | `getWarehouseMapData()` | Locations + stock occupancy per location |
| **Batch Layout Save** | `saveWarehouseLayout()` | Admin-only batch position update (transaction) |
| **Auto Grid Layout** | `autoLayoutWarehouse()` | Auto-arrange by zone in 6-column grid |
| **Product Location Search** | `searchProductLocations()` | SKU → highlighted locations on map |
| **isAdmin prop** | `page.tsx`, `WarehouseClient.tsx` | CEO/THU_KHO role check for map edit controls |

#### Phase 6: Professional Floor Plan Editor (10/03/2026)

| Tính năng | File | Ghi chú |
|---|---|---|
| **Schema: Warehouse layoutConfig** | `schema.prisma` | JSON field lưu walls/doors/labels |
| **Light canvas with dot grid** | `WarehouseMapTab.tsx` | White background, radial-gradient dots, professional look |
| **Left toolbar (5 tools)** | `WarehouseMapTab.tsx` | Chọn, Tường, Cửa, Nhãn, Xóa — giống Figma |
| **Wall drawing** | SVG `<line>` elements | Click-to-click vẽ tường, snap-to-grid, preview line |
| **Door placement** | SVG `<rect>` + arc | Click đặt cửa với biểu tượng arc |
| **Text labels** | SVG `<text>` | Prompt nhập text, tự do đặt vị trí |
| **Eraser tool** | Distance-based detection | Click gần element → xóa (threshold 15px) |
| **Layout config persistence** | `getWarehouseLayoutConfig()`, `saveWarehouseLayoutConfig()` | Lưu/tải walls+doors+labels từ DB |
| **Zone badges** | Colored badges + dashed border | Badge "ZONE A" với nền dashed bao quanh khu vực |
| **Occupancy color system** | 5-level heatmap | Trống (gray), Thấp (blue), TB (green), Cao (amber), Đầy (red) |

#### Bug Fixes (10/03/2026)

| Fix | Chi tiết |
|---|---|
| **Prisma nested include crash** | `getWarehouses()` + `getWarehouseMapData()` — nested `stockLots` include gây `column (not available)` error trên Vercel. Rewrite thành separate queries |
| **Missing DB columns** | `prisma db push` chạy trên production để sync `posX/posY/width/height` columns |
| **Silent error swallowing** | `.catch(() => [])` trong `page.tsx` nuốt mất error. Thay bằng try/catch + console.error |

#### Phase 7: Unified WMS Command Center & Tab Restructuring (08/08/2026)

| Tính năng | File | Ghi chú |
|---|---|---|
| **Bảng Chức Năng 9 Thẻ Trực Quan** | `WarehouseClient.tsx` | View Toggle (`grid` vs `workspace`), 9 Feature Cards (Tồn Kho, GR, DO, Chuyển Kho, Kiểm Kê, Sơ Đồ Kho 2D, Vị Trí, Cách Ly, Báo Cáo NXT) |
| **Integrate Stock Transfers (Chuyển Kho)** | `TransfersTab.tsx` | Wrap `../transfers/actions` vào phân hệ Kho Hàng, giao diện Light Theme |
| **Integrate Stock Count (Kiểm Kê Kho)** | `StockCountTab.tsx` | Wrap `../stock-count/actions` + quét mã vạch Barcode di động vào phân hệ Kho Hàng |
| **Tối ưu thanh Header WMS** | `WarehouseClient.tsx` | Đưa dropdown chọn kho & nút `⚙️ Cấu Hình Kho` lên hàng header trên cùng bên cạnh `+ Tạo Kho Mới`. Bỏ hoàn toàn thanh bên dưới và nút quay lại thừa |
| **Tự động mặc định kho theo Pháp nhân** | `SalesClient.tsx`, `DeliveryOrderTab.tsx` | Tự động chọn kho mặc định của Pháp nhân sở hữu đơn bán hàng, vô hiệu hóa kho chỉ điều chuyển (`allowSales: false`) khỏi đơn bán hàng để tránh chọn nhầm |
| **Tự động mặc định kho theo Pháp nhân** | `SalesClient.tsx`, `DeliveryOrderTab.tsx` | Tự động chọn kho mặc định của Pháp nhân sở hữu đơn bán hàng, vô hiệu hóa kho chỉ điều chuyển (`allowSales: false`) khỏi đơn bán hàng để tránh chọn nhầm |
| **Tự động tách vị trí nhặt hàng Multi-Location FIFO** | `DeliveryOrderTab.tsx`, `actions-do.ts` | Tự động phân bổ số lượng nhặt tách ra nhiều vị trí/lô theo thứ tự FIFO (VD: nhặt 1 chai ở kệ A, 1 chai ở kệ B cho đủ 2 chai đơn hàng). Bỏ nút phân bổ thừa và hỗ trợ thêm/xóa dòng tách vị trí nhặt linh hoạt |
| **Phân quyền Cấu hình Kho về Cài đặt & RBAC System Admin** | `SettingsClient.tsx`, `WarehouseClient.tsx` | Đưa toàn bộ cấu hình kho (Pháp nhân quản lý, Cho phép Bán Hàng `allowSales`, Cho phép Điều Chuyển `allowTransfer`, Kho Mặc Định `isDefault`) về mục Cài Đặt hệ thống & RBAC (`SYS:ADMIN`). Gỡ nút Cấu Hình Kho khỏi màn hình WMS để tránh thủ kho chọn nhầm |
| **Tái thiết kế Sơ Đồ Kho 2D Light Theme & Sửa Lỗi Kiểm Kê Kho** | `WarehouseMapTab.tsx`, `actions.ts`, `schema.prisma` | Bổ sung Khung Ranh Giới Tổng Thể Mặt Bằng Kho (`24m x 16m`). Sửa triệt để lỗi tạo đợt kiểm kê kho (`Invalid value for argument type. Expected CountType`): bổ sung `FULL`, `SPOT` vào `CountType` enum trong Prisma schema, đồng thời mapping tương thích an toàn cho cả `FULL_PHYSICAL`, `FULL`, `CYCLE`, `SPOT` |

#### Phase 8: Báo Cáo Nhập Xuất Tồn & Lọc Đồng Bộ Kho Hàng (13/08/2026)

| Tính năng / Sửa lỗi | File | Chi tiết |
|---|---|---|
| **Khắc phục Tồn Đầu Kỳ = 0** | `actions-nxt.ts` | Tính nguồn nhập tồn đầu kỳ từ `StockLot` (`receivedDate < fromDate`, loại trừ lô điều chuyển `TRF-`) kết hợp `GoodsReceiptLine`. Sửa dứt điểm lỗi tồn đầu kỳ = 0 làm tồn cuối kỳ bị âm |
| **Loại bỏ luân chuyển nội bộ khi xem Tất cả các kho** | `actions-nxt.ts` | Chỉ cộng `TRANSFER_IN` / `TRANSFER_OUT` vào tổng nhập/xuất khi lọc một kho cụ thể. Ở chế độ xem "Tất cả các kho", các giao dịch điều chuyển nội bộ giữa 2 kho của công ty được ghi nhận net effect = 0, tránh thổi phồng tổng nhập/xuất công ty |
| **Đồng bộ Dropdown chọn kho ở Header** | `WarehouseClient.tsx`, `StockMovementTab.tsx` | Truyền prop `selectedWarehouseId` từ header `WarehouseClient` xuống `StockMovementTab` và tự động re-query số liệu khi chọn kho từ header |
| **Thẻ Cảnh Báo Nhắc Đơn Hàng Mới Tự Động (Web Notification & Audio Alert)** | `web-notifications.ts`, `WarehouseClient.tsx`, `actions.ts` | Bổ sung cơ chế phát âm thanh Web Audio API (Chime D5->A5->D6) + Nảy ô thông báo nổi Desktop (`Notification API`) ngoài màn hình máy tính khi có đơn bán hàng mới cần nhặt. Thêm nút bật/tắt `🔊 Bật Nhắc Đơn` trên thanh Header WMS |
| **Đồng bộ chuẩn Giao diện & Font chữ Kiểm Kê Kho theo chuẩn Đơn Bán Hàng** | `StockCountClient.tsx` | Chuẩn hóa toàn bộ layout, font chữ, mã phiếu (font-mono cyan blue), thanh chỉ số quick stats 1 dòng, tab bộ lọc số lượng badge pill, và các nút hành động (👁️ Xem, ⚡ Bắt Đầu, 🖨️ In) đồng bộ 100% với giao diện màn hình Đơn Bán Hàng |

#### Phase 9: Goods Receipt (GR) Location Dropdown & Vintage Support (18/08/2026)

| Tính năng | File | Chi tiết |
|---|---|---|
| **Vị Trí Kho Dropdown theo Kho Nhận** | `GoodsReceiptTab.tsx`, `actions.ts`, `actions-gr.ts` | Khi chọn kho nhận, hệ thống tự động tải danh sách vị trí kho khả dụng (`Location` / Zone - Kệ - Ô) và hiển thị dạng dropdown chọn nhanh thay vì nhập tay text tự do |
#### Phase 10: Phân Hệ Gợi Ý Điều Chuyển Kho & Cân Bằng Tồn (Stock Replenishment & Rebalance) (31/08/2026)

| Tính năng | File | Chi tiết |
|---|---|---|
| **Module Gợi Ý Điều Chuyển Kho** | `ReplenishmentTab.tsx`, `actions.ts`, `WarehouseClient.tsx` | Tự động phát hiện tình trạng lệch tồn giữa các kho: cảnh báo khi kho bán lẻ/showroom sắp hết hàng nhưng kho tổng/kho cùng pháp nhân còn nhiều tồn kho khả dụng |
| **Hai Luồng Cảnh Báo Điều Chuyển Cốt Lõi** | `actions.ts` | 1. **Nội bộ Thắng Ân**: Kho Tầng 2 GVM còn $\le \text{Ngưỡng Kho Đích}$ trong khi Kho Thường Tín $\ge \text{Ngưỡng Kho Nguồn}$<br/>2. **Cấp hàng Showroom**: Kho Showroom Lys còn $\le 3$ hoặc $\le 6$ chai trong khi các kho Thắng Ân còn tồn |
| **Bộ Lọc Ngưỡng Tùy Chọn Linh Hoạt** | `ReplenishmentTab.tsx` | Cho phép tùy chọn ngưỡng kho đích ($\le 3, 6, 12, 24$ chai), ngưỡng kho nguồn ($\ge 6, 12, 24$ chai), lọc theo phân loại và loại rượu |
| **Tạo Phiếu Chuyển Kho 1-Click** | `CreateTransferDrawer.tsx`, `ReplenishmentTab.tsx` | Nút `[⚡ Tạo Lệnh Chuyển]` tự động điền sẵn Kho đi, Kho đến, SKU và số lượng đề xuất chẵn thùng (6 hoặc 12 chai/thùng) vào drawer chuyển kho |
| **Liên kết nhanh từ Chuyển Kho Nội Bộ** | `TransfersClient.tsx` | Nút `[⚡ Gợi Ý Điều Chuyển]` trên toolbar trang Chuyển Kho điều hướng tức thì về phân hệ Gợi ý |

#### Phase 11: Nâng Cấp Quy Trình Nhận Kho Điều Chuyển (10/09/2026)

| Tính năng | File | Chi tiết |
|---|---|---|
| **Kiểm Đếm Thực Nhận & Xử Lý Hao Hụt/Vỡ** | `TransferDetailDrawer.tsx`, `transfers/actions.ts` | Bổ sung popup kiểm đếm thực nhận cho từng SKU khi hàng đến kho nhận. Cho phép thủ kho điều chỉnh số lượng thực tế, chọn vị trí kệ lưu kho cụ thể tại kho đến, và ghi nhận biên bản hao hụt/vỡ hỏng vào lịch sử phiếu |
| **Bảo Toàn Truy Xuất Nguồn Gốc Lô Hàng (Lot Traceability)** | `transfers/actions.ts` | Khi nhận kho, kế thừa định danh từ lô gốc (`[Mã Lô Gốc]/[Mã Kho Đến]`), liên kết trọn vẹn `shipmentId`, `unitLandedCost`, `vintage` và pháp nhân sở hữu `ownerEntityId`. Cộng dồn tồn kho nếu cùng lô/kệ thay vì sinh lô rác |

#### Phase 12: Tối Ưu Hóa Trải Nghiệm Mobile & Công Thái Học Thủ Kho (Mobile WMS Ergonomics) (04/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Dual-View Chi Tiết Phiếu Nhập Kho** | `GoodsReceiptTab.tsx` | Bổ sung Mobile Card View (`block md:hidden`) hiển thị trực quan thông tin dòng hàng GR (SKU badge, Vintage, Vị trí kệ, Số lô, SL PO vs Nhận thực tế) song song với Desktop Table (9 cột), xóa bỏ hoàn toàn tình trạng bảng bị bóp nghẹt trên điện thoại |
| **Cố Định Chân Trang Drawer Tạo Phiếu Nhập** | `GoodsReceiptTab.tsx` | Tái cấu trúc `CreateGRDrawer` thành Flex Column: Header + Thân cuộn (`overflow-y-auto pb-28`) + Footer cố định (`sticky bottom-0 z-20`) với các nút Lưu nháp & Xác nhận đạt chuẩn touch target $\ge 44$px |
| **Triệt Tiêu Lỗi iOS Safari Auto-Zoom** | Tất cả component kho & chuyển kho | Chuẩn hóa toàn bộ ô nhập liệu, combobox và dropdown sang `text-base sm:text-xs/sm` (16px trên mobile), ngăn chặn hoàn toàn việc trình duyệt iPhone tự ý zoom phóng to giao diện |
| **Chống Che Khuất Bởi Thanh Điều Hướng Đáy** | `WarehouseClient.tsx`, các Tabs con | Bổ sung `pb-24 md:pb-8` cho Workspace và `pb-20 md:pb-4` cho tất cả tab con kể cả `ReplenishmentTab`, đảm bảo bảng dữ liệu và nút bấm cuối trang không bị thanh điều hướng mobile che lấp |
| **Thanh Trượt Ngang Chip Thống Kê Tồn Kho** | `WarehouseClient.tsx` | Chuyển cụm 8 chip lọc tồn kho sang `overflow-x-auto no-scrollbar flex shrink-0` lướt ngón tay mượt mà thay vì vỡ thành 4–5 hàng dọc |
| **Khôi Phục Dòng Hàng Chuyển Kho Trên Mobile** | `CreateTransferDrawer.tsx` | Bổ sung Mobile Card View (`block sm:hidden space-y-3`) khắc phục lỗi mất hiển thị 100% dòng sản phẩm khi lập phiếu chuyển trên điện thoại; sửa Combobox chống tràn màn hình |
| **Dual-View Gợi Ý Cân Bằng Tồn Kho** | `ReplenishmentTab.tsx` | Bổ sung Mobile Card View với thẻ trực quan so sánh 2 kho và nút bấm ngón cái full-width `[⚡ Tạo Lệnh Chuyển Ngay]` đạt chuẩn $\ge 44$px |
| **Dual-View Chi Tiết Phiếu Chuyển Kho & Cách Ly** | `TransferDetailDrawer.tsx`, `WarehouseClient.tsx` | Tích hợp Mobile Card View độc lập với Desktop Table cho dòng hàng chuyển kho và lô hàng cách ly kiểm soát hư hao |
| **Đồng Bộ Màu Thương Hiệu Pure Light** | `GoodsReceiptTab.tsx`, `ReplenishmentTab.tsx` | Thay thế các mã màu xanh nhạt `#87CBB9` bằng brand cyan `#0891B2` tương phản cao chuẩn WCAG AA |

#### Phase 13: Bản Địa Hóa Song Ngữ Toàn Diện (VI / EN Bilingual WMS & Multi-Currency) (04/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Từ Điển WMS Song Ngữ Tập Trung** | `warehouse/i18n.ts` | Xây dựng bộ từ điển chuẩn hóa Anh - Việt `WAREHOUSE_I18N` bao gồm 11 Phân hệ chức năng WMS, danh mục 6 loại rượu, 5 trạng thái lô hàng (`getLotStatusLabel`), thông báo nhắc nhặt hàng (`notifications`), các tiêu đề bảng đối soát và modal tạo kho mới |
| **Bản Địa Hóa Bảng Tồn Kho & Cách Ly** | `WarehouseClient.tsx` | Chuyển đổi 100% nhãn tiêu đề, badge lệch tồn (`varianceBadge`), tooltip đối soát, giá trị lô hàng sang `formatCurrency` đa tiền tệ, trạng thái lô hàng đa ngôn ngữ trên cả Desktop Table và Mobile Card View |
| **Bảo Toàn Định Danh Kỹ Thuật & Barcode** | `WarehouseClient.tsx` | Giữ nguyên vẹn mã kho (`WH-TA-GVM`), mã vị trí kệ (`HN-A1-K3`), số lô (`LOT-xxx`) và mã SKU trên giao diện nhằm đảm bảo tính tương thích tuyệt đối với máy quét mã vạch và nhãn dán vật lý tại kho |
| **Bản Địa Hóa Xuất File CSV Tồn Kho** | `WarehouseClient.tsx` | Tự động dịch tiêu đề 14 cột CSV (`Stock Lot`, `Book Qty`, `On-hand Qty`...) và tên file xuất theo ngôn ngữ đang chọn của người dùng |
| **Đồng Bộ Thanh Điều Hướng Đáy Mobile & Alerts** | `WarehouseClient.tsx` | Dịch toàn bộ thanh dock điều hướng ngón tay cái và các thông báo nảy nổi/âm thanh nhắc nhặt hàng sang tiếng Anh khi kích hoạt EN |

#### Phase 14: Kiểm Kê Chọn Lọc (Spot Count) & Kế Hoạch Kiểm Kê Cuốn Chiếu Theo Tuần (Rolling Cycle Count Planner) (05/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Kiểm Kê Chọn Lọc / Đột Xuất (Selective SKU Spot Count)** | `actions.ts`, `StockCountClient.tsx` | Cho phép thủ kho/quản lý nhập hoặc chọn danh sách các mã SKU cụ thể cần kiểm tra (`skuCodes: string[]`). Hệ thống tự động truy vấn các `Product` tương ứng và chỉ sinh `StockCountLine` cho các mã được chọn, không tạo dư toàn kho |
| **Kế Hoạch Kiểm Kê Cuốn Chiếu Theo Tuần (Weekly Rolling Cycle Count Planner)** | `actions.ts`, `StockCountClient.tsx` | Chia nhỏ việc kiểm kê toàn bộ kho thành từng ngày theo chu kỳ 7, 14 hoặc 30 ngày để không làm gián đoạn việc xuất nhập bán hàng. Hàm `getCycleCountProgress(warehouseId, daysWindow)` tự động tính toán tiến độ hoàn thành (`% đã kiểm`), số mã đã kiểm trong chu kỳ, số mã còn lại, và số lượng đề xuất kiểm hàng ngày (`~N mã/ngày`) |
| **Thứ Tự Ưu Tiên Kiểm Kê Tồn Cao (High-Stock First)** | `actions.ts` | Danh sách các sản phẩm chưa kiểm kê được tự động sắp xếp theo tổng tồn kho giảm dần (`totalQty: desc`), giúp ưu tiên kiểm soát các mặt hàng có giá trị hoặc lượng hàng tồn lớn trước |
| **Modal Tạo Đợt Đếm Hàng Ngày 1-Click (Daily Batch Count Modal)** | `StockCountClient.tsx` | Nút `[⚡ Tạo Đợt Đếm Hôm Nay]` tự động mở modal với các nút chọn nhanh (`+ 5 mã đầu tồn cao nhất`, `+ 10 mã`, `+ 15 mã`, `Tất cả`), thanh tìm kiếm SKU/tên rượu, tùy chọn phân công nhân viên và chế độ Kiểm Kê Mù (Blind Count) |
| **Tối Ưu Giao Diện Responsive Desktop & Mobile** | `StockCountClient.tsx` | Bố cục thẻ tiến độ 4 chỉ số trực quan, thiết kế 2 cột phân đoạn linh hoạt (`flex-1 min-w-0 truncate`), tự động ẩn mã vị trí dài trên màn hình hẹp ($\le 390$px) để loại bỏ hoàn toàn hiện tượng tràn chữ/chồng lấn số lượng |

#### Phase 15: Nâng Cấp Công Thái Học Mobile & Tự Động Kích Hoạt Kiểm Kê Thực Địa (Mobile Location Counter Ergonomics & Auto-Start Logic) (05/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Tự Động Kích Hoạt Phiếu Khi Đếm Dòng Đầu Tiên** | `stock-count/actions.ts` (`countStockLine`) | Tự động thăng cấp trạng thái phiếu từ `DRAFT` sang `IN_PROGRESS` ngay khi thủ kho bấm lưu số lượng đếm dòng đầu tiên trên điện thoại, xóa bỏ triệt để lỗi chặn thao tác yêu cầu quản lý bấm bắt đầu thủ công trước |
| **Bàn Phím Số Chuyên Dụng Một Tay (Numeric Numpad)** | `MobileLocationCounter.tsx`, `AddUnlistedModal.tsx` | Thiết lập `inputMode="numeric"`, `pattern="[0-9]*"` và `onFocus={select()}` cho toàn bộ ô nhập số thùng, chai lẻ, vintage. Trình duyệt iPhone/Android tự động mở bàn phím số to rõ, hỗ trợ gõ nhanh bằng 1 tay trong kho |
| **Triệt Tiêu Triệt Để Lỗi iOS Safari Tự Động Phóng To** | `MobileLocationCounter.tsx`, `AddUnlistedModal.tsx` | Nâng cấp toàn bộ ô tìm kiếm và ô nhập số từ `text-xs` (12px) lên `text-base sm:text-xs` (16px trên viewport mobile), ngăn chặn hoàn toàn việc Safari trên iPhone tự zoom to màn hình làm biến dạng layout |
| **Nút Chọn Nhanh Khớp Tồn Sổ 1-Chạm (`[✓ Khớp tồn sổ]`)** | `MobileLocationCounter.tsx` | Bổ sung nút 1-chạm tự động điền đủ số thùng và chai lẻ theo tồn sổ sách (khi không bật chế độ kiểm kê mù), giúp thủ kho tiết kiệm thời gian với các kệ nguyên đai nguyên kiện |
| **Tích Hợp Phím Enter Máy Quét Mã Vạch & Âm Báo Haptic** | `MobileLocationCounter.tsx` | Ô tìm kiếm nhanh tự động xử lý sự kiện `Enter` từ máy quét barcode Bluetooth/USB: phát âm bíp Web Audio, rung xúc giác haptic feedback (`navigator.vibrate`), chuyển trực tiếp tới chai tìm thấy và xóa trắng ô tìm kiếm để sẵn sàng cho lần quét tiếp theo |
| **Chống Che Khuất Cuộn & Hỗ Trợ Safe-Area iPhone** | `MobileLocationCounter.tsx` | Tăng khoảng đệm chân trang lên `pb-36 sm:pb-28` giúp các nút Chuyển chai và Chốt khu vực không bao giờ bị dock che lấp; bổ sung `pb-[max(0.5rem,env(safe-area-inset-bottom))]` tương thích hoàn hảo thanh Home bar của iPhone |
#### Phase 16: Tái Cấu Trúc Tab Phân Luồng Kiểm Kê & Tối Giản Trải Nghiệm (Dedicated Sessions vs Cycle Count Navigation) (06/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Tách Biệt 2 Tab Phân Luồng Chuyên Trách** | `StockCountClient.tsx` | Tách biệt màn hình kiểm kê thành 2 Tab rõ ràng: Tab 1 "Phiếu Kiểm Kê" (`SESSIONS`) tập trung tra cứu lịch sử, trạng thái, in ấn biên bản; Tab 2 "Kế Hoạch Cuốn Chiếu" (`CYCLE_PLAN`) tập trung theo dõi tiến độ chu kỳ 7/14/30 ngày và khởi chạy đợt đếm hàng ngày |
| **Thanh Lọc SKU & Vị Trí Trong Kế Hoạch Cuốn Chiếu** | `StockCountClient.tsx`, `actions.ts` | Bổ sung thanh tìm kiếm SKU / tên rượu trực tiếp trong bảng cuốn chiếu; cập nhật `getCycleCountProgress` trả về đầy đủ vị trí kệ (`locations`), niên vụ (`vintage`) và tồn kho (`totalQty`) cho cả danh sách đã kiểm và chưa kiểm |
#### Phase 17: Wizard Khởi Tạo Kiểm Kê 2 Bước Phân Định 4 Hình Thức & Bốc Mẫu Ngẫu Nhiên (2-Step Creation Wizard & Random Sampling) (06/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Modal Wizard 2 Bước Chọn Hình Thức Kiểm Kê** | `StockCountClient.tsx` | Thay thế form tạo phiếu dồn ứ bằng luồng Wizard 2 bước: Bước 1 hiển thị 4 Card trực quan (*Toàn Bộ Kho*, *1 Phần / Khu Vực Kệ*, *Ngẫu Nhiên / Đột Xuất*, *Cuốn Chiếu Hàng Ngày*); Bước 2 mở form cấu hình chuyên biệt chỉ chứa các trường cần thiết của loại đó |
| **API Bốc Mẫu Ngẫu Nhiên (`getRandomSampleSkus`)** | `actions.ts` | Truy vấn các lô hàng `StockLot` có tồn khả dụng (`qtyAvailable > 0`) tại kho được chọn, xáo trộn ngẫu nhiên và bốc ra N mã SKU (5, 10, 15, 20 mã) |
| **Giao Diện Xem Trước & Loại Trừ Mã Bốc Mẫu** | `StockCountClient.tsx` | Hiển thị danh sách mã vừa bốc kèm niên vụ, tồn kho khả dụng; cho phép thủ kho bấm nút "Bốc bộ mã khác" hoặc bấm `✕` để xóa bớt mã không mong muốn trước khi tạo phiếu |
| **Cấu Hình Chuyên Biệt Từng Loại & Nút Quay Lại** | `StockCountClient.tsx` | Kiểm kê toàn kho hiển thị banner xác nhận phạm vi 100%; Kiểm kê 1 phần hiển thị lọc Zone và loại vang; Kiểm kê cuốn chiếu tích hợp tiến độ % tuần; có nút `[← Chọn lại hình thức]` quay lại bước 1 linh hoạt |

#### Phase 18: Tùy Chọn Mã SKU Cuốn Chiếu, Báo Cáo Chênh Lệch Đối Soát & Tùy Biến Khoảng Ngày (Custom SKU Selection, Variance Report & Date Range Filter) (06/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Chọn Mã SKU Linh Hoạt Cho Kiểm Kê Cuốn Chiếu** | `StockCountClient.tsx` | Cho phép thủ kho xem toàn bộ danh mục sản phẩm chưa kiểm kê, tìm kiếm theo mã SKU/tên rượu/vị trí kệ, tick/untick từng mã độc lập vào danh sách kiểm đếm; cung cấp các nút chọn nhanh (`Đề xuất ~N mã hôm nay`, `Top 5, 10, 20 tồn cao`, `Chọn tất cả`, `Bỏ chọn hết`) và huy hiệu đếm số lượng mã đã chọn |
| **Báo Cáo Kiểm Kê & Chênh Lệch Trong Kỳ (Variance Report)** | `StockCountClient.tsx`, `MobileLocationCounter.tsx`, `actions.ts` | Tích hợp bảng "Báo Cáo Các Đợt Kiểm Kê & Chênh Lệch Trong Kỳ" ngay trong tab Cuốn Chiếu, hiển thị số mã SKU, trạng thái, huy hiệu lệch tồn (`✓ Khớp 100% (0 chai)` hoặc `⚠️ Lệch X chai`); nút `[📊 Báo Cáo Chênh Lệch]` mở ngay Biên bản đối soát A4 (`PrintableAuditReport`) chi tiết tồn sổ, thực tế, giá trị lệch VNĐ và nút duyệt điều chỉnh kế toán; bổ sung nút mở báo cáo A4 trực tiếp từ màn hình đếm di động |
| **Tính Toán Tiến Độ Theo Khoảng Ngày Tùy Chọn** | `actions.ts`, `StockCountClient.tsx` | Nâng cấp hàm `getCycleCountProgress(warehouseId, daysWindow, startDateStr, endDateStr)` hỗ trợ chọn ngày bắt đầu (`cycleDateFrom`) và ngày kết thúc (`cycleDateTo`) linh hoạt; tự động tính toán số ngày chu kỳ, tiến độ kiểm kê, số lượng đề xuất hàng ngày và lọc chính xác các đợt kiểm kê diễn ra trong khoảng thời gian đã chọn |

#### Phase 19: Nâng Cấp Quản Lý Niên Vụ Trong Kiểm Kê & Khấu Trừ Đa Lô FIFO (Vintage-Aware Stock Count & Multi-Lot FIFO) (07/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Thêm Trường Niên Vụ (`vintage`) Vào `StockCountLine`** | `prisma/schema.prisma` | Bổ sung cột `vintage Int?` vào model `StockCountLine`, đảm bảo mỗi dòng kiểm đếm đại diện cho một cặp chính xác `(Vị trí kệ, SKU, Niên vụ)`, phân định rõ ràng các niên vụ khác nhau của cùng 1 nhãn rượu |
| **Gộp Nhóm & Tổng Hợp Tồn Theo Niên Vụ** | `actions.ts` (`createStockCountSessionExtended`) | Thay vì lặp đẩy từng lô gây trùng lặp, hệ thống sử dụng Map tổng hợp theo key `${loc.id}_${lot.productId}_${vintage}`, gộp số tồn khả dụng `qtyAvailable` chính xác theo từng năm niên vụ |
| **Khấu Trừ Hao Hụt Đa Lô Tuân Thủ Niên Vụ (FIFO)** | `actions.ts` (`approveAndCreateAdjustment`) | Khi phát hiện hao hụt, thuật toán lọc đúng các lô `StockLot` có cùng `vintage` và duyệt trừ tuần tự theo ngày nhập `receivedDate: 'asc'` cho đến khi bù đủ 100% số lượng chênh lệch; khi thừa hàng, tạo lô mới mang đúng niên vụ tương ứng |
| **Hiển Thị & Tìm Kiếm Niên Vụ Trên Mobile Counter** | `MobileLocationCounter.tsx` | Hiển thị huy hiệu Niên vụ `🍇 Vintage: 2018` to rõ trên cả chế độ Đếm tập trung (Focus) và Danh sách (List); thanh tìm kiếm nhanh hỗ trợ gõ năm niên vụ hoặc quét mã vạch nội bộ `SKU-VINTAGE` nhảy trực tiếp tới đúng dòng sản phẩm |

#### Phase 20: Tối Ưu Hóa Trực Quan & Công Thái Học Màn Hình Kiểm Kê Di Động (Mobile Ergonomic Cockpit & Quick-Count Chips) (08/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Công Thái Học Vùng Ngón Tay Cái (Thumb-Zone Ergonomics)** | `MobileLocationCounter.tsx` | Nâng toàn bộ nút bấm cảm ứng lên kích thước chuẩn $\ge 48\text{px}$ (`min-h-[48px]`), bo góc lớn `rounded-2xl` hỗ trợ thao tác bằng 1 tay khi đứng tại kệ kho hẹp; font số hiển thị 32px font-black không cần zoom |
| **Bảng Điều Khiển Kép Thùng & Chai Kèm Chip Thêm Nhanh** | `MobileLocationCounter.tsx` | Tách biệt 2 khoang điều khiển trực quan 📦 SỐ THÙNG và 🍾 CHAI LẺ; tích hợp các chip chạm 1 lần cộng dồn số lượng lớn (`+1, +2, +5, +10` Thùng và `+1, +2, +3, +5` Chai lẻ) giúp kiểm đếm hàng chục thùng rượu trong vài giây |
| **Phím Nhanh Kệ Trống & Khớp Tồn Sổ** | `MobileLocationCounter.tsx` | Nút `[0 Kệ Trống (0 chai)]` ghi nhận nhanh khi ô kệ rỗng; nút `[✓ Khớp tồn sổ]` điền tự động số lượng sổ sách chỉ với 1 chạm (tự động khóa bảo mật khi ở chế độ Kiểm Kê Mù) |
| **Bảng Đối Soát Trực Quan & Chip Lý Do Chênh Lệch 1 Chạm** | `MobileLocationCounter.tsx` | Banner buồng lái hiển thị công thức quy đổi `[X Thùng × upc] + [Y Chai lẻ] = Tổng chai`, tự động tính chênh lệch thời gian thực; hiển thị ngay bộ chip phân loại lý do (`Vỡ hỏng`, `Nhầm SKU`, `Chưa ghi DO/GR`, `Thất thoát`) chạm chọn tức thì |
| **Nút Nhảy Nhanh Tới Mã Chưa Đếm (Smart Jump)** | `MobileLocationCounter.tsx` | Nút `⚡ Tiếp theo chưa đếm (còn N mã)` tự động quét và chuyển thẳng tới dòng sản phẩm chưa có số lượng thực tế, loại bỏ thao tác bấm next hàng chục lần |
| **Bộ Lọc Nhanh 4 Trạng Thái Trong Danh Sách** | `MobileLocationCounter.tsx` | Chế độ Danh Sách (List) hỗ trợ 4 tab bộ lọc chuyên dụng: `Tất cả`, `Chưa đếm` (ưu tiên kiểm kê), `Khớp` và `Lệch` (ưu tiên rà soát kiểm toán tại hiện trường) |
| **Hệ Thống Âm Thanh & Rung Phản Hồi Tactile** | `MobileLocationCounter.tsx` | Tổng hợp âm tần số chuẩn Web AudioContext (tiếng click nhẹ khi chạm nút, hợp âm kép C5-G5 khi lưu thành công, âm cảnh báo khi phát hiện lệch) kết hợp rung Haptic navigator.vibrate |

#### Phase 21: Quản Lý Master Data & Kho Vật Phẩm Tiếp Thị POSM Độc Lập (09/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Master Data POSM Riêng Biệt (`PosmProduct`)** | `prisma/schema.prisma`, `actions-posm.ts` | Bảng dữ liệu độc lập cho vật phẩm quảng cáo, ly rượu, khui sommelier, decanter, hộp quà và kệ trưng bày, hoàn toàn không bị trộn lẫn với danh mục rượu thương mại (`Product`) và không làm sai lệch tồn kho/báo cáo thuế TTĐB |
| **Phân Loại & Thuộc Tính Chuyên Biệt (`PosmCategory`)** | `schema.prisma`, `PosmInventoryTab.tsx` | Quản lý 5 nhóm danh mục: `GLASSWARE_TOOLS`, `DISPLAY_STAND`, `PACKAGING_GIFT`, `MARKETING_COLLATERAL`, `OTHER`, theo dõi đơn vị tính riêng, thương hiệu/hãng rượu tài trợ, giá vốn ước tính và ngưỡng cảnh báo chạm đáy |
| **Nghiệp Vụ Nhập/Xuất Kho POSM Độc Lập (`PosmTransaction`)** | `schema.prisma`, `actions-posm.ts` | Tự động sinh số phiếu atomic `PIR-YYYY-XXXX` (Nhập) và `PIO-YYYY-XXXX` (Xuất); hỗ trợ lập 1 phiếu xuất nhiều vật phẩm POSM dùng chung `docNo`, gắn pháp nhân công ty (`legalEntityId`), và các lý do: mua mới, hãng tài trợ, hoàn trả sự kiện, cấp phát Sales/PG thị trường, trang bị HORECA, quà tặng CTKM đơn hàng, hư hỏng/bể vỡ |
| **Kiểm Soát Tồn Kho & Cảnh Báo Xuất Âm Thông Minh** | `actions-posm.ts`, `PosmInventoryTab.tsx` | Hiển thị cảnh báo màu vàng khi số lượng xuất lớn hơn tồn thực tế nhưng vẫn cho phép thủ kho xác nhận xuất trước và nhập kho bù sau theo đúng thực tế vận hành tại sự kiện |
| **Tích Hợp Giao Diện Trực Quan Phân Hệ WMS** | `WarehouseClient.tsx`, `PosmInventoryTab.tsx`, `i18n.ts` | Tích hợp thành Tab chuyên biệt "Vật Phẩm POSM" trong WMS, hỗ trợ thẻ chức năng trên Menu Grid, Sub-tab Master Data, Sổ Nhật ký giao dịch và bộ chỉ số KPI giá trị tồn kho dự toán |
| **Biểu Mẫu & Phiếu Xuất Kho POSM In Ấn (`Printable Voucher`)** | `PosmInventoryTab.tsx`, `posm-print-template.ts`, `/api/export/posm-voucher`, `actions-posm.ts` | Mẫu phiếu xuất kho chuẩn 02-VT (TT 200/2014/TT-BTC) kiêm biên bản bàn giao cấp phát; hỗ trợ chọn 1 trong 2 pháp nhân công ty (`TA` Thắng Ân / `LC` `CÔNG TY TNHH HẦM RƯỢU LY'S`), in nhiều dòng POSM trên cùng 1 phiếu, khối chữ ký gồm Người lập / Người nhận / Thủ kho / Kế toán, mở trang in A4 độc lập qua `/api/export/posm-voucher` kèm fallback offscreen iframe full-A4 |

#### Phase 22: Kiểm Tra Định Kỳ & Sổ Theo Dõi Nhiệt Độ Độ Ẩm Kho (Warehouse Inspection Checklist, Live Watermarked Camera & Offline Draft Sync) (11/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Mô Hình Dữ Liệu Kiểm Tra Kho (`WarehouseInspection`, `Item`, `Photo`)** | `prisma/schema.prisma` | Bổ sung 3 models và 4 enums (`WarehouseInspectionType`, `WarehouseInspectionStatus`, `InspectionShift`, `InspectionResult`) hỗ trợ 2 loại phiếu: Sổ nhiệt ẩm 12h và Phiếu kiểm tra định kỳ T2/T5 |
| **Backend Server Actions (`actions-inspection.ts`)** | `actions-inspection.ts` | Triển khai các actions: `getWarehouseInspectionsAction`, `getWarehouseInspectionDetailAction`, `createWarehouseInspectionAction`, `approveWarehouseInspectionAction`, `syncOfflineWarehouseInspectionsAction`, `exportWarehouseInspectionsExcelAction` |
| **Đánh Giá Tự Động & Bắn Cảnh Báo Telegram** | `actions-inspection.ts` | Nhiệt độ vượt ngưỡng an toàn (>22°C) hoặc tiêu chí FAILED sẽ tự động kích hoạt trạng thái `PENDING_APPROVAL`, đánh dấu `hasIssues: true` và gửi tin nhắn cảnh báo khẩn cấp qua Telegram Bot |
| **Camera HTML5 Chụp Ảnh Đóng Dấu Bản Quyền (TimeMark Watermark)** | `LiveCameraInspectionModal.tsx` | Chụp ảnh hiện trường tích hợp watermark trực tiếp lên Canvas: Tên kho, Ngày giờ thực tế, Tọa độ GPS, Tên nhân viên và Hạng mục kiểm tra. Tự sinh thumbnail tối ưu (~25KB) chống phình cơ sở dữ liệu |
| **Hàng Đợi Lưu Trữ Offline Trong Kho Kín (`localStorage Queue`)** | `InspectionTab.tsx`, `actions-inspection.ts` | Cơ chế lưu nháp offline `WAREHOUSE_INSPECTION_OFFLINE_DRAFTS_V1` khi nhân viên kiểm tra trong hầm kín mất sóng 4G/WiFi; hỗ trợ tự động và bấm tay đồng bộ khi có mạng |
| **Xuất Excel Chuẩn Form 5.3-A & Phiếu Kiểm Tra Kho Thanh Trì** | `actions-inspection.ts` | Xuất file Excel bằng `ExcelJS` với định dạng chuẩn khớp 100% với form mẫu doanh nghiệp (`So_Theo_Doi_Nhiet_Do_Do_Am.xlsx` và `So_Kiem_Tra_Dinh_Ky_Kho_Thanh_Tri.xlsx`) |
| **Giao Diện Điều Hành & Biểu Đồ Xu Hướng 4 Phân Vùng** | `InspectionTab.tsx`, `WarehouseClient.tsx`, `i18n.ts` | Tab kiểm tra kho gồm 4 chế độ: Sổ nhiệt ẩm 12h, Phiếu định kỳ T2 & T5, Sự cố & Phê duyệt quản lý, và Biểu đồ xu hướng nhiệt/ẩm (Recharts) trực quan |

#### Phase 23: Tinh Gọn Cấu Trúc Menu & Phân Nhóm 4 Trụ Cột Vận Hành WMS (WMS IA Streamlining, 4 Business Categories & Mobile Clutter Removal) (11/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Hợp Nhất 13 Modules Về 10 Trọng Tâm** | `WarehouseClient.tsx`, `TransfersTab.tsx`, `WarehouseMapTab.tsx` | Loại bỏ các module phân mảnh: Gộp *Gợi Ý Bổ Sung Tồn* (`replenishment`) thành sub-tab bên trong *Điều Chuyển Kho* (`transfer`); Gộp *Bảng Danh Sách Vị Trí* (`locations`) thành chế độ xem bên trong *Sơ Đồ Kho 2D* (`map`); Gộp *Hàng Biệt Trữ / Cách Ly* (`quarantine`) thành sub-tab bên trong *Tồn Kho* (`inventory`) |
| **Phân Nhóm 4 Trụ Cột Nghiệp Vụ Chuẩn B2B ERP** | `WarehouseClient.tsx` | Tổ chức lưới chức năng thành 4 nhóm danh mục có chỉ số đếm rõ ràng: 1. *Vận Hành Xuất Nhập* (Nhập GR, Xuất DO, Điều chuyển, Kiểm kê); 2. *Không Gian & Vị Trí* (Sơ đồ kho 2D & Vị trí); 3. *Quản Lý Tồn Kho* (Tồn kho & Cách ly, Hàng mẫu, POSM); 4. *Kiểm Định & Báo Cáo* (Kiểm tra kho & Sổ nhiệt ẩm, Báo cáo NXT) |
| **Tối Giản Thanh Điều Hướng Header** | `WarehouseClient.tsx` | Chỉ hiển thị chuông thông báo âm thanh khi ở Menu tổng hoặc phân hệ Xuất kho DO; ẩn nút `+ Tạo kho mới` khi đang thao tác trong workspace chi tiết và chuyển về `variant="secondary"` tránh tranh chấp sự chú ý |
| **Loại Bỏ Hoàn Toàn Bottom Bar Trên Di Động** | `WarehouseClient.tsx` | Xóa thanh điều hướng cố định 60px dưới đáy màn hình trên mobile, giải phóng 100% không gian hiển thị cho bảng biểu và form nhập liệu; việc điều hướng được tích hợp trực tiếp qua dropdown phân hệ và nút quay lại menu ở thanh tiêu đề trên |

#### Phase 24: Tính Năng Phân Công Ca Kiểm Tra Kho & Cảnh Báo Quá Hạn Ca (Inspection Assignment, Reassignment & Overdue Telegram Alerts) (11/10/2026)

| Tính năng / Cải tiến | File | Chi tiết |
|---|---|---|
| **Mở Rộng Schema Phân Công & Quá Hạn** | `prisma/schema.prisma` | Bổ sung trạng thái `ASSIGNED` và `OVERDUE` vào enum `WarehouseInspectionStatus`; thêm quan hệ `assignedById`, `assignedBy`, `assignedAt`, `dueDate` vào model `WarehouseInspection` và liên kết quan hệ `inspectionsAssigned` vào model `User` |
| **Server Actions Phân Công & Reassign (`actions-inspection.ts`)** | `actions-inspection.ts` | Triển khai: `getWarehouseStaffUsersAction` (lấy danh sách nhân viên), `assignWarehouseInspectionAction` (phân công mới hoặc phân công lại kèm gửi tin nhắn Telegram Bot), `sendInspectionOverdueAlertAction` (bắn cảnh báo Telegram khẩn cấp cho ca quá hạn) |
| **Bảo Vệ Phân Quyền Thực Hiện (Edge Case 2)** | `actions-inspection.ts`, `InspectionTab.tsx` | Khóa quyền thao tác: Chỉ nhân viên được phân công (`inspectorId === user.id`) hoặc Quản lý kho/Admin (`checkIsManager(user)`) mới có quyền thực hiện và lưu phiếu kiểm tra. Ngăn chặn nhân viên khác can thiệp |
| **Cơ Chế Tự Động Chuyển Trạng Thái Quá Hạn (Auto-Overdue)** | `actions-inspection.ts` | Khi truy vấn danh sách, hệ thống tự động kiểm tra và chuyển các phiếu `ASSIGNED` có `dueDate < now()` sang trạng thái `OVERDUE` một cách nhất quán |
| **Giao Diện Phân Công & Quản Lý Ca Kiểm Tra** | `InspectionTab.tsx` | Nút `[+ Phân công kiểm tra]` cho Quản lý; Modal phân công linh hoạt loại kiểm tra, ngày, ca, thời hạn, nhân viên và ghi chú chỉ đạo; Sub-tab chuyên biệt "Phân Công" hiển thị danh sách ca chờ thực hiện; bộ lọc "Được giao cho tôi" và dropdown lọc theo nhân viên |
| **Hệ Thống Thông Báo Nhắc Nhở Telegram Bot** | `actions-inspection.ts` | Tự động định dạng tin nhắn Telegram HTML báo phân công ca mới với đầy đủ thông tin kho, loại ca, người thực hiện, thời hạn và chỉ đạo của quản lý; nút `[Nhắc Telegram]` gửi cảnh báo nhắc nhở khẩn cấp khi ca bị quá hạn |

### Chi tiết GR Variance Report

```
getGRVarianceReport(filters?: { warehouseId?, dateFrom?, dateTo? })
→ Per GR: grNo, poNo, supplier, lines[]
→ Per line: product, qtyOrdered, qtyReceived, variance, variancePct
→ Status: OK | SHORT | SURPLUS
→ hasIssues flag cho quick filter
```

*Last updated: 2026-10-11 | Wine ERP v12.7 — Warehouse Inspection Staff Assignment, Role Protection & Overdue Alerts*







## Kiểm kê nhanh showroom (trang công khai `/kiem-ke`)

Công cụ tạm để nhân viên showroom đếm hàng trên điện thoại, **không cần đăng nhập** (`/kiem-ke` nằm trong `publicPaths` của `src/middleware.ts`).

- **Code**: `src/app/kiem-ke/` — `page.tsx` (SSR dữ liệu ban đầu), `ShowroomCountClient.tsx` (UI mobile), `actions.ts` (server actions), `logic.ts` (hàm thuần: kiểm tra input, gộp tổng, xuất CSV). Test: `test/business/kiem-ke.test.ts`.
- **Dữ liệu**: 3 bảng độc lập `showroom_count_spots`, `showroom_count_items`, `showroom_count_entries` — **không** nối Product/StockLot/StockCountSession và không sinh phiếu điều chỉnh. Tạo bảng: `npx prisma db execute --file prisma/sql/create_showroom_count_tables.sql`; nạp vị trí + danh mục (172 dòng rượu mã+vintage, 38 POSM, 16 vị trí từ `Phieu kiem hang.xlsx`): `prisma/sql/seed_showroom_count.sql` (ON CONFLICT DO NOTHING, chạy lại an toàn).
- **Luồng**: nhập tên người kiểm (lưu localStorage) → chọn vị trí (Tầng 1 / Tầng 2 / Hàng mẫu / POSM) → đếm bằng −/+ hoặc gõ số, tự lưu sau 0,8s; để trống = chưa đếm, 0 = đã kiểm không có hàng. "+ vintage khác" tạo `ShowroomCountItem.isExtra` (hiện ở mọi vị trí). Trang tự tải lại dữ liệu mỗi 10s để nhiều người đếm cùng lúc. **Mỗi người giữ số riêng** (unique spot + item + countedBy): hai người cùng đếm một vị trí không ghi đè nhau, tổng vị trí = cộng các người; dòng rượu hiện cảnh báo "Người khác đã đếm ở đây" để tránh đếm trùng. Màn đang mở nằm trên URL (`?v=count&s=t1-1`, `?v=sum&m=people`) nên F5 quay lại đúng chỗ; tên người kiểm lưu localStorage. **Reload không mất số**: số vừa gõ chưa kịp lưu (chờ 0,8s) hoặc lưu lỗi được giữ trong localStorage `kk_pending` và tự gửi lại sau khi tải lại; khi ẩn/đóng trang thì lưu ngay, trình duyệt hỏi lại nếu còn số đang lưu. Tầng 1 có thêm kệ "Phòng trong T1 - kệ cạnh tủ lạnh (dưới)" (`t1-7`, `prisma/sql/add_showroom_spot_t1_ke_duoi_tu_lanh.sql`); kệ cũ đổi tên "(trên)" và giữ số đã đếm.
- **Kiểm lại lần 2**: mỗi dòng đã có số có nút "☐ Kiểm lại: đúng N" — chỉ người **khác** người đếm mới tích được (bảng `showroom_count_checks`, unique spot + item, lưu `qtyAtCheck`). Nếu tổng bị sửa sau khi tích, dấu chuyển thành "Số đã đổi sau khi … kiểm lại" và không còn tính là đã kiểm lại. Lọc "Chưa kiểm lại" trong màn đếm; tiến độ kiểm lại hiện ở thẻ vị trí, tiêu đề vị trí, Tổng hợp và cột "Kiểm lại bởi" trong CSV. Tạo bảng: `prisma/sql/add_showroom_count_checks.sql`.
- **Ghi chú**: mỗi dòng có "+ Ghi chú" (Sửa/Xoá ghi chú của mình), cuối màn đếm có "Ghi chú chung cho vị trí này". Bảng `showroom_count_notes` (unique spot + item + writtenBy; itemId = '' là ghi chú cả vị trí), tách khỏi số đếm nên ghi được cả dòng chưa có số; tối đa 500 ký tự. Bản đang gõ giữ ở localStorage `kk_note|người|vị trí|mã` tới khi lưu xong, reload thì ô ghi chú tự mở lại. Xem ở Tổng hợp → "Ghi chú (n)" và mục GHI CHÚ trong CSV. Tạo bảng: `prisma/sql/add_showroom_count_notes.sql`.
- **Biên bản kiểm kê**: `/kiem-ke/bien-ban?g=<khu vực>` (công khai như /kiem-ke) — biên bản in được theo từng khu vực: thông tin chung, tổng hợp theo vị trí, chi tiết mỗi vị trí một cột, dòng chưa kiểm lại + ghi chú, bảng chữ ký (người kiểm kê, người kiểm lại, thủ kho, kế toán, giám đốc). Nút "In / Lưu PDF" (A4 dọc, chữ nhỏ, chữ ký xếp 4 cột). Mở từ Tổng hợp → "Biên bản Tầng 1/2/…". Số liệu dựng bởi `buildGroupReport()` trong `logic.ts`, giờ hiển thị theo Asia/Ho_Chi_Minh.
- **Nhập Số thùng + Chai lẻ cho Tầng 2 & Tab Quy cách & AI**: cụm nhập **Số thùng** (`cases`) + **Chai lẻ** (`loose`) + **Tổng chai** chỉ bật cho các vị trí thuộc nhóm `Tầng 2` (`isCaseSpot(spot)`). Tại màn kiểm kê, nhãn quy cách (`Thùng 6` / `Thùng 12`) chỉ hiển thị để tra cứu (không cho bấm sửa trực tiếp trên màn đếm để tránh thao tác nhầm). Toàn bộ cấu hình quy cách đóng gói (`6c/thùng` hoặc `12c/thùng`) được đặt riêng tại **Tab "Quy cách & AI"** (`?v=pack`), hỗ trợ lọc theo Thùng 12 / Thùng 6, tìm kiếm nhanh theo mã/tên và tự động tính lại tổng chai cho các dòng đã đếm ở Tầng 2 khi thay đổi quy cách (`prisma/sql/add_showroom_packaging_2026-11-07.sql`).
- **Tích hợp Gemini AI & Cài đặt API Key tại `/kiem-ke`**:
  1. **Cài đặt Gemini API Key (`AiKeySetupCard`)**: Đặt tại đầu tab **Quy cách & AI** (và mở nhanh qua nút `Setup Key` / `AI sẵn sàng` ngay trên màn đếm hoặc màn rà soát). Cho phép dán Gemini API Key (`AIza...`), kiểm tra kết nối trực tiếp tới `gemini-2.5-flash` và lưu mã hóa AES-256-GCM vào bảng `ai_api_keys` (`provider = 'gemini'`) kèm `localStorage` fallback (`kk_ai_key`) để mọi điện thoại kiểm kê dùng chung sau khi cấu hình 1 lần.
  2. **AI Nhập bằng giọng nói theo Vị trí (`parseShowroomVoiceWithAi`)**: Nút **"Nói để nhập theo vị trí"** (trên cả màn hình ngoài `Chọn vị trí` lẫn bên trong từng kệ) thu giọng nói tiếng Việt (`SpeechRecognition` `vi-VN` hoặc gõ nhanh), tự động nhận diện cả **Tên vị trí/kệ** người dùng đọc (vd: *"Kệ hàng lẻ 2 chai L10039, khu vực cửa sổ 3 thùng L10042"*) hoặc cho phép chọn vị trí đích từ dropdown `Điền vào vị trí`, hỗ trợ 2 chế độ **`+ Cộng dồn`** và **`= Ghi đè`**.
  3. **AI Chụp kệ hàng lẻ → Liệt kê danh sách chai (`identifyShowroomWineImageWithAi`)**: Khi đứng ở **`Kệ hàng lẻ`** (`t2-4`), **`Kệ cạnh hàng lẻ`** (`t2-8`) hoặc bất kỳ kệ nào có nhiều chai lẻ xếp cạnh nhau, bấm **"Chụp kệ hàng lẻ (Liệt kê DS)"**: AI quét toàn bộ các chai rượu xuất hiện trong bức ảnh từ trái sang phải, đối chiếu danh mục và **liệt kê ra danh sách đầy đủ từng mã SKU + niên vụ + số lượng chai lẻ đếm được**. Hỗ trợ chụp thêm nhiều góc kệ khác để gộp chung vào danh sách, chỉnh sửa nhanh `- / +` số chai lẻ trên từng dòng và bấm **"Cộng tất cả / Ghi tất cả vào vị trí"** chỉ với 1 chạm.
  4. **AI Rà soát số liệu kiểm kê (`auditAnomalies` + `auditShowroomWithAi`)**: Mục **"Rà soát"** trong tab Tổng hợp tự động cảnh báo các dòng có 2 người cùng nhập số tại 1 kệ chưa kiểm lại (nguy cơ cộng đôi), dòng nhập chai lẻ bất thường ở Tầng 2 hoặc số lượng lớn chưa kiểm chéo, đồng thời tích hợp nút **"Phân tích chuyên sâu bằng AI"** sinh báo cáo kiểm toán trước khi in biên bản ký.
- **Tổng hợp**: theo rượu (tổng + theo tầng + từng vị trí), theo vị trí, **theo người kiểm** (ai đếm gì, ở đâu, lúc nào — để đối chiếu lại), "Chưa thấy", POSM (tính riêng, không cộng vào số chai); tải CSV mỗi vị trí một cột như phiếu giấy, kèm phần "Chi tiết theo người kiểm". Cập nhật 01/11/2026: `prisma/sql/update_showroom_count_2026-11-01.sql` (đổi unique theo người, thêm L10004 2016, vintage L10040/41/42/44, tên L80001–L80006 theo bảng products).
- **Giới hạn**: không có xoá/làm đợt mới trên giao diện (tránh người ngoài xoá dữ liệu) — muốn làm đợt mới thì xoá `showroom_count_entries` bằng SQL. Ai có link đều ghi được số.
