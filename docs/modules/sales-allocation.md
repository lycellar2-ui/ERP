# SLS — Sales & Allocation (Bán Hàng & Phân Bổ Hạn Mức)

Phân hệ Sales quản lý toàn bộ chu trình bán hàng từ Báo giá → Đặt hàng → Xuất kho → Giao hàng → Thu tiền. Nổi bật nhất là **Allocation Engine** — cơ chế kiểm soát phân bổ quota cho rượu vang khan hiếm, tính năng mà không phần mềm ERP thông thường nào có sẵn.

---

## 1. Chu Trình Bán Hàng (Sales Order Lifecycle)

```
QUOTATION (Báo giá)
     ↓  [KH đồng ý]
SALES ORDER — DRAFT
     ↓  [Tạo xong, gửi duyệt]
SALES ORDER — PENDING APPROVAL  ←──── Approval Workflow (nếu vượt ngưỡng)
     ↓  [Duyệt xong]
SALES ORDER — CONFIRMED
     ↓  [Kho nhặt hàng]
DELIVERY ORDER (DO)
     ↓  [Shipper giao, E-POD]
DELIVERED
     ↓  [Kế toán bấm "Xuất / Gắn Hóa Đơn VAT" trên Drawer chi tiết SO]
INVOICED
     ↓  [KH thanh toán]
PAID / CLOSED
```

> **Hóa Đơn Công Nợ (AR)**: Trên Drawer chi tiết đơn hàng (`SalesClient.tsx`), Kế toán/Admin có thể nhấp trực tiếp nút **`+ Xuất / Gắn Hóa Đơn VAT`** để tự động sinh mã hóa đơn hệ thống (`VAT-SO-xxxxxx`) hoặc điền mã Hóa đơn điện tử VAT (từ MISA/VNPT/Viettel). Đơn hàng sẽ tự động chuyển trạng thái sang **`INVOICED`** và ghi nhận vào sổ công nợ AR.
> Ngoài ra, hệ thống hỗ trợ **✏️ Chỉnh sửa mã số hóa đơn** bất kỳ lúc nào nếu nhập sai/đổi số HĐ điện tử, và **❌ Gỡ bỏ/Hủy gán hóa đơn** (khi chưa phát sinh thanh toán) để tự động hoàn trả trạng thái đơn hàng (`CONFIRMED` hoặc `DELIVERED`).
>
> **Nghiệp Vụ Không Xuất Hóa Đơn VAT (`isInvoiceExempt`)**:
> - **Phân quyền thao tác (RBAC)**: CHỈ CÓ **Kế toán** (`KE_TOAN`, `ACCOUNTANT`, `TAX:WRITE`, `FIN:WRITE`) và **Admin** (`ADMIN`, `CEO`, `DIRECTOR`, `SYS:ADMIN`) mới có quyền bấm nút đánh dấu hoặc hủy miễn hóa đơn. Sales Rep / Sales Admin không được phép tự ý thay đổi.
> - **Bảo toàn 100% VAT & Doanh số**: Đơn hàng không xuất hóa đơn nhưng **giá bán và tổng thanh toán vẫn giữ nguyên và tính đủ 100% thuế VAT** (`totalAmount`, `vatAmount`), tuyệt đối không giảm trừ giá hay miễn trừ thuế làm sai lệch tổng doanh thu.
> - **Phân tách doanh thu trên báo cáo**: Tách biệt rõ ràng trên Quick Stats & Collapsible Grid giữa **Tổng Doanh Thu** (đủ VAT), **Doanh Thu Có HĐ**, **Doanh Thu Không Xuất HĐ**, và bộ lọc trạng thái hóa đơn (`invoiceFilter`: Tất cả / Có HĐ / Không HĐ / Chưa xuất HĐ).
> - **Tiến trình đơn hàng**: Khi đơn hàng miễn HĐ hoàn thành giao (`DELIVERED`), tiến trình Stepper tự động hiển thị mốc `Miễn HĐ` thay cho `INVOICED`. Kế toán/Admin có thể xác nhận thu tiền (`Xác Nhận Thu Tiền - PAID`) trực tiếp mà không bắt buộc phải tạo `ARInvoice`. Hệ thống đồng thời khóa chức năng xuất HĐ nếu đơn đang được đánh dấu miễn HĐ.
>
> **Quy Trình Kế Toán Duyệt Đơn & Ghi Đè Pháp Nhân Xuất Hóa Đơn (`accountingApproveSO`)**:
> - **Cơ chế 2 lớp an toàn (Two-Tier Approval Gate)**: Khi đơn ở trạng thái `PENDING_ACCOUNTING`, Kế toán hoặc Quản trị viên (`KE_TOAN`, `ACCOUNTANT`, `CEO`, `ADMIN`) mở popup duyệt để xác nhận hoặc điều chỉnh Pháp nhân xuất hóa đơn (`legalEntityId`).
> - **Bắt buộc xác nhận khi đổi pháp nhân**: Nếu Kế toán chọn pháp nhân khác với pháp nhân ban đầu do Sales chỉ định khi tạo đơn, hệ thống hiển thị cảnh báo thời gian thực và chuyển tiếp qua màn hình Xác Nhận Thay Đổi Pháp Nhân (Confirmation View) so sánh trực quan (Diff Cards) giữa pháp nhân ban đầu và pháp nhân mới, lưu ý các ảnh hưởng đến Hóa đơn VAT, xuất kho và hạch toán kế toán. Người dùng bắt buộc phải xác nhận tại màn hình này trước khi hệ thống commit cập nhật và chuyển sang `CONFIRMED`. Nếu không đổi pháp nhân, hệ thống cho phép duyệt tức thì, tránh thao tác thừa.

---

## 2. Báo Giá (Quotation) — Professional System

### Tạo & Quản lý
- Tạo Quotation gửi cho KH trước khi chốt đơn
- Chọn KH → Hệ thống tự load bảng giá đúng kênh (HORECA / Đại lý / VIP)
- Thêm dòng sản phẩm → Sử dụng **Quick Product Picker Modal** hỗ trợ tìm kiếm, lọc theo nước & loại vang, hiển thị tồn kho thực tế và giá wholesale.
- Tính toán **Biên lợi nhuận gộp (Profit Margin %)** và phần trăm chênh lệch với giá wholesale thời gian thực, có cảnh báo đỏ nếu giá bán thấp hơn giá vốn.
- Quotation có Ngày hết hạn (Expiry Date) — sau ngày này giá không còn hiệu lực
- Chuyển Quotation → SO chỉ 1 click
- Duplicate quotation — clone + 30 ngày hạn mới
- Auto-expire: DRAFT/SENT quá validUntil → EXPIRED

### Gửi Báo Giá (Multi-channel Delivery)
- **📧 Email**: Gửi HTML email chuyên nghiệp qua Resend + Telegram notification
- **🔗 Copy Link Zalo/WhatsApp**: Copy public URL → paste vào tin nhắn
- **🖨️ In/Tải PDF**: Mở tab dạng web → browser Print/Save PDF

### PDF Export (3 Styles)
- **Professional** (nền trắng) — tối ưu cho in giấy
- **Elegant** (dark theme) — gửi digital, KH cao cấp
- Nội dung: Logo + header công ty, MST, ảnh sản phẩm (hiển thị dạng **nằm ngang - landscape** với tỷ lệ `contain` hoàn hảo không móp méo), thông tin wine (vintage, appellation, awards, tasting notes), VAT tách riêng 10%, chiết khấu, điều khoản.
- Định dạng xuất bản: Hỗ trợ tự động gom nhóm sản phẩm theo **Nhà Cung Cấp + Quốc Gia** trước khi hiển thị trên các tài liệu PDF chuyên nghiệp.

### Public Quotation Viewer
- **URL**: `/verify/quotation/[publicToken]` — KH xem trực tuyến không cần login
- **View Tracking**: viewCount, firstViewedAt, lastViewedAt → Sale thấy badge 👁️ trên list
- **Accept/Reject online**: KH bấm chấp nhận/từ chối + nhập lý do

### Schema Additions
- `publicToken` (UUID) — unique public URL
- `customerEmail`, `customerPhone` — contact info for delivery
- `companyName`, `contactPerson` — display on PDF
- `sentAt`, `sentMethod` — tracking khi gửi (EMAIL/LINK/PRINT)
- `viewCount`, `firstViewedAt`, `lastViewedAt` — view tracking
- `rejectedReason` — lý do KH từ chối
- `deliveryTerms`, `vatIncluded`, `pdfStyle` — PDF customization

---

## 3. Sales Order (Đơn Hàng Bán)

### A. Tạo Sales Order
| Trường | Mô tả |
|---|---|
| `so_number` | Số đơn tự sinh |
| `customer_id` | Khách hàng (Bắt buộc — liên kết CRM) |
| `linked_contract` | Hợp đồng khung (nếu có — từ CNT module) |
| `order_date` | Ngày đặt hàng |
| `requested_delivery_date` | Ngày KH yêu cầu giao |
| `shipping_address` | Địa chỉ giao (chọn từ danh sách multi-address của KH) |
| `payment_term` | Kế thừa từ KH, có thể override |
| `currency` | VND (mặc định) |
| `sales_rep` | Nhân viên Sales tạo đơn |
| `channel` | HORECA / WHOLESALE / VIP_RETAIL |
| `notes` | Ghi chú đặc biệt (Giao vào buổi sáng, cần xe lạnh...) |

### B. Dòng Sản Phẩm (SO Lines)
| Trường | Mô tả |
|---|---|
| `sku` | Sản phẩm |
# SLS — Sales & Allocation (Bán Hàng & Phân Bổ Hạn Mức)

Phân hệ Sales quản lý toàn bộ chu trình bán hàng từ Báo giá → Đặt hàng → Xuất kho → Giao hàng → Thu tiền. Nổi bật nhất là **Allocation Engine** — cơ chế kiểm soát phân bổ quota cho rượu vang khan hiếm, tính năng mà không phần mềm ERP thông thường nào có sẵn.

---

## 1. Chu Trình Bán Hàng (Sales Order Lifecycle)

```
QUOTATION (Báo giá)
     ↓  [KH đồng ý]
SALES ORDER — DRAFT
     ↓  [Tạo xong, gửi duyệt]
SALES ORDER — PENDING APPROVAL  ←──── Approval Workflow (nếu vượt ngưỡng)
     ↓  [Duyệt xong]
SALES ORDER — CONFIRMED
     ↓  [Kho nhặt hàng]
DELIVERY ORDER (DO)
     ↓  [Shipper giao, E-POD]
DELIVERED
     ↓  [Kế toán bấm "Xuất / Gắn Hóa Đơn VAT" trên Drawer chi tiết SO]
INVOICED
     ↓  [KH thanh toán]
PAID / CLOSED
```

> **Hóa Đơn Công Nợ (AR)**: Trên Drawer chi tiết đơn hàng (`SalesClient.tsx`), Kế toán/Admin có thể nhấp trực tiếp nút **`+ Xuất / Gắn Hóa Đơn VAT`** để tự động sinh mã hóa đơn hệ thống (`VAT-SO-xxxxxx`) hoặc điền mã Hóa đơn điện tử VAT (từ MISA/VNPT/Viettel). Đơn hàng sẽ tự động chuyển trạng thái sang **`INVOICED`** và ghi nhận vào sổ công nợ AR.

---

## 2. Báo Giá (Quotation) — Professional System

### Tạo & Quản lý
- Tạo Quotation gửi cho KH trước khi chốt đơn
- Chọn KH → Hệ thống tự load bảng giá đúng kênh (HORECA / Đại lý / VIP)
- Thêm dòng sản phẩm → Sử dụng **Quick Product Picker Modal** hỗ trợ tìm kiếm, lọc theo nước & loại vang, hiển thị tồn kho thực tế và giá wholesale.
- Tính toán **Biên lợi nhuận gộp (Profit Margin %)** và phần trăm chênh lệch với giá wholesale thời gian thực, có cảnh báo đỏ nếu giá bán thấp hơn giá vốn.
- Quotation có Ngày hết hạn (Expiry Date) — sau ngày này giá không còn hiệu lực
- Chuyển Quotation → SO chỉ 1 click
- Duplicate quotation — clone + 30 ngày hạn mới
- Auto-expire: DRAFT/SENT quá validUntil → EXPIRED

### Gửi Báo Giá (Multi-channel Delivery)
- **Email**: Gửi HTML email chuyên nghiệp qua Resend + Telegram notification
- **Copy Link Zalo/WhatsApp**: Copy public URL → paste vào tin nhắn
- **In/Tải PDF**: Mở tab dạng web → browser Print/Save PDF khổ A4

### PDF Export (2 Luxury Styles)
- **Professional** (Bản trắng Alabaster) — tối ưu cho in ấn khổ A4 và gửi hồ sơ thương mại chính thức.
- **Elegant / Sommelier Slate** (Bản tối hầm vang cao cấp) — định dạng số gửi qua iPad/Email cho khách hàng Private Client / VVIP.
- **Tiêu chuẩn thiết kế Fine Wine**:
  - Typography: Sử dụng cặp font kinh điển `Cormorant Garamond` (tiêu đề, tên vang, nhà sản xuất) và `Inter` (thông số kỹ thuật, số liệu tabular).
  - Nhận diện thương hiệu: Header Deep Navy Slate (`#0B1924`) viền chỉ vàng dual gold hairlines (`#C5A059`), biểu tượng gia huy LY's Cellars, MST và địa chỉ trụ sở Pasteur Q.1.
  - Mã QR Tra Cứu Tự Động (Dynamic Scannable QR): Tự động bắt đúng `origin` (localhost, staging, production domain) để tạo QR độ phân giải cao 160x160 cho phép quét trực tiếp từ điện thoại.
  - Phân nhóm Maison & Terroir: Tự động gom nhóm sản phẩm theo **Nhà Sản Xuất + Vùng/Quốc Gia**.
  - Chi tiết sản phẩm: Tên vang, Vintage, Appellation, Phân hạng (`Grand Cru Classé en 1855`, `DOCG`, `Premier Cru`), giải thưởng (`Robert Parker`, `Decanter`), ghi chú thử nếm Sommelier.
  - Thẻ thông tin thanh toán: Tài khoản Vietcombank chính thức của công ty và cú pháp chuyển khoản.
  - Tiêu chuẩn dịch vụ 4 trụ cột Cellar Master: 100% Chính ngạch CO/CQ, Kho lạnh 14-16°C & 70% độ ẩm, Giao xe thùng lạnh chuyên dụng, Bảo hiểm nút bần đổi mới (sử dụng icon SVG vector thanh lịch, chuẩn B2B Luxury).
  - **Khối Chữ Ký & Con Dấu Pháp Nhân (Executive Signature & Seal Block)**: Cung cấp 2 cột ký duyệt chính thức (**Đại diện Khách Hàng** và **Công ty TNHH LY's Cellars - Ban Giám Đốc Phê Duyệt & Đóng Dấu**) đáp ứng tính pháp lý và độ trang trọng thương mại.

### Public Quotation Viewer
- **URL**: `/verify/quotation/[publicToken]` — Khách hàng xem trực tuyến không cần login qua token mã hóa an toàn.
- **Không gian thẩm mỹ Fine Wine Salon**: Nền Alabaster thanh lịch (`#FDFCF9`), thẻ thông tin viền chỉ vàng, loại bỏ hoàn toàn các mảng tương phản lỗi.
- **Quy trình giao dịch VIP 4 bước**: Stepper trực quan dẫn lối từ Khởi tạo → Duyệt & ký tên → Niêm phong hầm vang → Giao nhận xe chuyên dụng.
- **Grand Cru Dossier Modal**: Khách bấm vào ảnh chai vang để mở popup hồ sơ Sommelier chi tiết (ảnh lớn sắc nét, giống nho, quy cách chai, nồng độ cồn, nhiệt độ phục vụ, tầng hương Aromas, cấu trúc vị giác Palate, ẩm thực đề xuất, giải thưởng quốc tế).
- **Tiện ích liên hệ & thanh toán**: Nút gọi tư vấn và nhắn Zalo trực tiếp với chuyên viên phụ trách; thông tin chuyển khoản Vietcombank với nút sao chép STK nhanh 1-chạm.
- **View Tracking**: viewCount, firstViewedAt, lastViewedAt → Sale thấy badge trên danh sách.
- **Phê duyệt trực tuyến**: Nút ký duyệt phong cách con dấu sáp (Executive Seal CTA) và form phản hồi / từ chối lịch thiệp, tự động revalidate cache hệ thống ngay khi thao tác.
- **Empty State Guard**: Hiển thị thông báo thẩm mỹ khi danh mục báo giá chưa có dòng sản phẩm.

### Schema Additions
- `publicToken` (UUID) — unique public URL
- `customerEmail`, `customerPhone` — contact info for delivery
- `companyName`, `contactPerson` — display on PDF
- `sentAt`, `sentMethod` — tracking khi gửi (EMAIL/LINK/PRINT)
- `viewCount`, `firstViewedAt`, `lastViewedAt` — view tracking
- `rejectedReason` — lý do KH từ chối
- `deliveryTerms`, `vatIncluded`, `pdfStyle` — PDF customization

---

## 3. Sales Order (Đơn Hàng Bán)

### A. Tạo Sales Order
| Trường | Mô tả |
|---|---|
| `so_number` | Số đơn tự sinh |
| `customer_id` | Khách hàng (Bắt buộc — liên kết CRM) |
| `linked_contract` | Hợp đồng khung (nếu có — từ CNT module) |
| `order_date` | Ngày đặt hàng |
| `requested_delivery_date` | Ngày KH yêu cầu giao |
| `shipping_address` | Địa chỉ giao (chọn từ danh sách multi-address của KH) |
| `payment_term` | Kế thừa từ KH, có thể override |
| `currency` | VND (mặc định) |
| `sales_rep` | Nhân viên Sales tạo đơn |
| `channel` | HORECA / WHOLESALE / VIP_RETAIL |
| `legal_entity` | Pháp nhân xuất tuyến (Thắng Ân `TA` hoặc Lys Cellar `LC`). Hệ thống tự động kiểm tra và hiển thị tồn kho bán hàng (`salesStockByEntity` tại các kho `allowSales: true`) của đúng pháp nhân đã chọn thay vì tính gộp hoặc lấy tồn của Thắng Ân |
| `notes` | Ghi chú đặc biệt (Giao vào buổi sáng, cần xe lạnh...) |

### B. Dòng Sản Phẩm (SO Lines)
| Trường | Mô tả |
|---|---|
| `sku` | Sản phẩm |
| `qty_ordered` | Số lượng (Tính theo thùng/OWC hoặc chai) |
| `unit_price` | Đơn giá (Từ bảng giá phù hợp) |
| `line_discount_%` | Chiết khấu dòng (%) |
| `allocation_check` | ✅ Đủ quota / ⚠️ Vượt quota / ❌ Hết quota |
| `available_stock` | Tồn kho khả dụng real-time |

### C. Kiểm Soát Tự Động Khi Tạo SO
1. **Credit Check:** `Công nợ hiện tại + Giá trị SO này > Credit Limit` → Cảnh báo / Block (miễn trừ đối với đơn Tasting 0 VNĐ)
2. **Stock Check:** Tồn kho Available < Số đặt → Cảnh báo lấy thiếu
3. **Allocation Check:** SKU có Allocation Campaign → Kiểm tra Quota (xem mục 5)

### D. Nghiệp Vụ Đơn Hàng Tasting (Thử Rượu / Ko Thu Tiền)
- **Loại đơn hàng (`orderType`)**: `STANDARD` (Đơn thương mại), `TASTING` (Đơn nếm thử/Tasting), `SAMPLE` (Đơn hàng mẫu).
- **Cơ chế không thu tiền (0 VNĐ)**: Tự động điều chỉnh đơn giá dòng sản phẩm = 0 VNĐ, tổng tiền đơn hàng = 0 VNĐ, điều khoản thanh toán tự động gán `TASTING - Không thu tiền`.
- **Phụ trách theo Sales Rep**: Đơn do Sales Rep trực tiếp lập và theo dõi cấp phát hàng mẫu cho khách hàng.
- **Liên kết Tờ Trình Tasting (Proposal)**: Gắn kết nối trực tiếp với Tờ trình Tasting đã được duyệt (`proposalId`), tự động kiểm tra trích yếu và trích dẫn số Tờ trình trên chứng từ xuất kho.
- **Nhận diện & Bản in**: Hiển thị Badge `🍷 Tasting` trên danh sách, bộ lọc loại đơn hàng, chi tiết SO và phiếu in tiêu đề **"ĐƠN HÀNG TASTING / PHIẾU XUẤT HÀNG MẪU (KHÔNG THU TIỀN)"**.

### E. Giao Diện Di Động & Trải Nghiệm Công Thái Học (Mobile Ergonomics — BUG-130)
- **Triệt tiêu 100% Auto-Zoom Viewport**: Toàn bộ ô tìm kiếm khách hàng, tìm sản phẩm và các trường nhập liệu trong `CreateSODrawer` và `EditSODrawer` áp dụng `text-base sm:text-xs` hoặc `text-base sm:text-sm` (cỡ chữ 16px trên mobile screens < 640px) kết hợp `viewport: { width: 'device-width', initialScale: 1, maximumScale: 1 }` trong `src/app/layout.tsx`. Ngăn chặn hoàn toàn hiện tượng iOS Safari và Android Chrome tự phóng to (zoom in) khi người dùng gõ phím.
- **Khắc phục Touch Race Condition trên Dropdown**: Chuyển các phần tử dropdown item sang `onPointerDown={(e) => { e.preventDefault(); ... }}` ngăn sự kiện `onBlur` đóng menu sớm trước khi người dùng kịp chạm chọn khách hàng / sản phẩm.
- **Mobile Card View Chuyên Biệt**: Tự động chuyển đổi dạng hiển thị (Desktop table vs Mobile cards) trên cả màn hình tạo mới (`CreateSODrawer`) và sửa đơn (`EditSODrawer`), loại bỏ hoàn toàn tình trạng bảng bị tràn ngang trên điện thoại.
- **Bộ Stepper Tăng/Giảm Số Lượng Bằng Ngón Tay Cái**:
  - Nút bấm `[-]` và `[+]` kích thước chạm tối thiểu 36x36px.
  - Ô nhập số lượng ở giữa tích hợp `inputMode="numeric"`, `pattern="[0-9]*"` mở ngay bàn phím số lớn trên điện thoại.
  - Phím tắt bán hàng theo thùng rượu vang: `+6` (1 thùng 6 chai) và `+12` (2 thùng 12 chai) giúp nhân viên kinh doanh lên đơn siêu nhanh chỉ với 1 cú chạm.

4. **Single VAT Enforcement:** Mỗi Đơn hàng Bán (SO) và Báo Giá (QTN) bắt buộc áp dụng **duy nhất 1 mức thuế suất VAT** trên toàn bộ các dòng sản phẩm để đảm bảo tính hợp lệ của Hóa đơn điện tử GTGT. Khi đổi VAT dòng bất kỳ, hệ thống tự động đồng bộ tất cả các dòng còn lại.
5. **Approval Trigger:** SO > Ngưỡng giá trị hoặc Chiết khấu > X% → Tự động send Approval Workflow

### D. Bộ Lọc & Quản Lý Đơn Hàng Tách Biệt Nghiệp Vụ (SO Status vs Delivery Status vs Invoice Status)
- **Tách biệt Đơn Hàng — Giao Hàng — Hóa Đơn**: Màn hình danh sách đơn hàng được phân tách thành các cột riêng biệt giúp người dùng bao quát trạng thái toàn diện ngay trên bảng mà không cần phải mở từng đơn:
  - **Cột Số Hóa Đơn (Invoice No)**: Hiển thị mã số hóa đơn VAT đã gán/xuất từ hệ thống hoặc hóa đơn điện tử (ví dụ `VAT123`). Nếu đơn chưa xuất hóa đơn thì để trống.
  - **Cột Trạng Thái Đơn (Order Status)**: Thể hiện quy trình duyệt / phê duyệt (`Nháp`, `Chờ Sale Admin duyệt`, `Chờ CEO duyệt`, `Chờ KT duyệt`, `Đã Xác Nhận`, `Huỷ`).
  - **Cột Giao Hàng (Delivery Status)**: Thể hiện tiến độ thực xuất của phân hệ Kho (WMS) độc lập:
    - 🟢 **Đã Giao**: Toàn bộ số lượng đặt đã được xuất kho / hoàn tất giao hàng.
    - 🔵 **Giao 1 phần**: Đã xuất 1 phần hàng kèm tỷ lệ số lượng (ví dụ `Giao 1 phần (2/6)`).
    - 🟡 **Đang soạn**: Đang trong quá trình nhặt hàng / đóng gói (Lệnh DO dạng DRAFT/PICKING/PACKED).
    - ⚪ **Chưa giao**: Chưa có bất kỳ phiếu xuất kho nào.
- **Bộ lọc Kỳ Thời Gian MISA (Date Period Filter)**: Cho phép lọc nhanh đơn hàng theo các preset thời gian tiêu chuẩn: *Tất cả thời gian, Hôm nay, Hôm qua, Tuần này, Tuần trước, Tháng này, Tháng trước, Quý này (Q1-Q4), Quý trước, Năm nay, Năm trước, Tùy chỉnh*.
- **Bộ lọc đa chiều (Advanced Filters)**: Tìm kiếm số SO / tên KH / mã KH / số Hóa đơn, Lọc theo Trạng thái (Tabs), Sales phụ trách, Kênh phân phối, Pháp nhân, Kho xuất, Điều khoản công nợ và Cảnh báo cần xử lý.

### F. Sắp Xếp Theo Thời Gian Tạo & Hiển Thị Đơn Mới Tức Thì & Nâng Cấp Clone Đơn Hàng
- **Sắp xếp chuẩn thời gian (`createdAt desc`)**: Màn hình quản lý đơn hàng hiển thị mặc định các đơn hàng theo thời gian tạo mới nhất lên đầu tiên (truy vấn SQL với `ORDER BY so."createdAt" DESC, so.id DESC`).
- **Hiển thị ngay đơn vừa tạo ở đầu danh sách**: Sau khi tạo đơn từ `CreateSODrawer`, hệ thống tự động xóa bộ lọc tìm kiếm, đưa về trang 1 với sắp xếp thời gian tạo mới nhất, invalidate query cache và mở ngay drawer chi tiết của đơn vừa tạo ở dòng đầu tiên của bảng.
- **Nâng cấp tính năng Clone Đơn Hàng (Chỉnh sửa trước khi tạo)**: Khi nhấn nút **Clone** trên bất kỳ đơn hàng nào, hệ thống bật popup xác nhận. Sau khi xác nhận, toàn bộ dữ liệu đơn cũ (Khách hàng, Kênh bán, Pháp nhân, Chiết khấu, Địa chỉ, Sản phẩm, Số lượng, Đơn giá) sẽ được nạp trực tiếp vào `CreateSODrawer` cho phép người dùng thoải mái chỉnh sửa, thêm/xóa mã hàng, thay đổi số lượng/đơn giá y như tạo đơn mới trước khi lưu.

### E. Chiết Khấu 2 Cấp
- **Chiết khấu dòng (Line Discount):** Áp dụng cho từng SKU riêng lẻ
- **Chiết khấu tổng đơn (Order Discount):** Giảm thêm % trên tổng giá trị SO
- **Tổng Chiết Khấu vượt ngưỡng cài sẵn** → Bắt buộc qua Approval Workflow

---

## 4. Return & Credit Note (Hàng Trả Về)

Khi KH trả hàng hoặc phát sinh điều chỉnh:
1. Tạo **Return Order** liên kết SO gốc
2. WMS nhận hàng trả về → Nhập vào Quarantine Zone kiểm tra
3. Nếu hàng còn tốt → Nhập lại kho thường (Stock restored)
4. Kế toán tạo **Credit Note** → Trừ nợ AR của KH

---

## 5. Allocation Engine — Cốt Lõi Ngành Rượu Cao Cấp

### A. Tại Sao Cần Allocation?
Grand Cru, Premier Cru, En Primeur... là các loại rượu được sản xuất với số lượng rất giới hạn. Nhà nhập khẩu được NCC phân bổ số lượng nhất định. Doanh nghiệp phải kiểm soát chặt ai được mua bao nhiêu để:
- Tránh 1 đại lý ôm hết hàng
- Ưu tiên cho KH VIP, KH trung thành
- Giữ hàng cho các kênh chiến lược (HORECA flagship)

### B. Tạo Allocation Campaign
Admin / Sales Manager tạo Campaign:
| Trường | Mô tả |
|---|---|
| `campaign_name` | Tên chiến dịch (Rothschild Lafite 2019 Launch) |
| `sku` | SKU cụ thể |
| `total_qty` | Tổng số lượng được phân bổ trong Campaign |
| `start_date / end_date` | Thời gian hiệu lực của Campaign |
| `allocation_unit` | Thùng (Case) hay Chai (Bottle) |

### C. Gán Quota (Allocation Quota)
Từ Campaign, phân bổ quota chi tiết:
- **Per Sales Rep:** Sales Rep A được bán tối đa 10 thùng
- **Per Customer:** KH Park Hyatt được mua tối đa 5 thùng
- **Per Channel:** Kênh HORECA tổng 50 thùng, kênh Đại lý tổng 30 thùng

### D. Matrix View (Giao Diện Ma Trận)
Bảng tổng quan dạng Spreadsheet:

| SKU | Sales Rep A | Sales Rep B | Sales Rep C | TOTAL |
|---|---|---|---|---|
| Lafite 2019 | Allocated: 10 / Sold: 6 / **Remaining: 4** | 8 / 8 / **0** | 15 / 3 / **12** | 33/17/16 |

Màu sắc: Xanh (Còn nhiều) → Vàng (Sắp hết) → Đỏ (Hết quota)

### E. Kiểm Soát Khi Tạo SO
- Khi SO chọn SKU thuộc Allocation Campaign → Tự động trừ vào Quota của Sales Rep đó
- Vượt Quota → **Cảnh báo + Block** hoặc **Cho qua nhưng bắt buộc CEO Approve**
- Sau khi SO Cancelled → Quota được hoàn lại

### F. Lịch Sử Allocation
- Xem toàn bộ các Campaign trước (Phân tích: KH nào hay mua Vintage nổi tiếng)
- Export Excel để báo cáo NCC về tình hình phân phối

---

## 6. Price Management (Quản Lý Giá Bán)

- **Tự động chọn bảng giá** dựa trên kênh của khách hàng
- **Override giá thủ công** có Approval nếu giảm quá ngưỡng
- **Giá theo thời gian:** Bảng giá có effective date — Từ ngày X áp dụng bảng giá mới
- **Price History:** Lịch sử giá bán của từng SKU qua các thời kỳ

---

## 7. Database Design

```
SalesQuotation { quo_no, customer_id, expiry, status, total_amount, public_token, view_count, sent_at, sent_method, customer_email, vat_included, pdf_style, delivery_terms }
SalesQuotationLine { quotation_id, product_id, qty, unit_price, discount }
SalesOrder { so_no, customer_id, contract_id, status, payment_term, channel, sales_rep_id }
SalesOrderLine { so_id, sku, qty, unit_price, discount, allocation_campaign_id }
AllocationCampaign { camp_no, sku, total_qty, start_date, end_date, unit }
AllocationQuota { campaign_id, type[rep/customer/channel], target_id, qty_allocated, qty_sold }
AllocationLog { quota_id, so_id, qty_used, action[USE/RELEASE], timestamp }
ReturnOrder { return_no, original_so_id, status, reason }
ReturnOrderLine { return_id, sku, qty_returned, qty_restocked, condition }
CreditNote { cn_no, return_id, customer_id, amount, status }
```

---

## 8. Implementation Status (Trạng Thái Triển Khai)

> Cập nhật 08/03/2026 21:40 — **Hoàn thiện 99%**

### ✅ Đã triển khai

| Tính năng | File code | Ghi chú |
|---|---|---|
| Sales Order CRUD | `sales/actions.ts`, `SalesClient.tsx` | Tạo, xem, xác nhận, hủy SO |
| CreateSODrawer | `CreateSODrawer.tsx` | Full drawer: chọn KH, kênh, sản phẩm, check tồn kho |
| **EditSODrawer** | `EditSODrawer.tsx` | Sửa DRAFT SO: KH, kênh, sản phẩm, discount |
| **Sales Rep Auth** | `page.tsx` → `SalesClient` | Sales rep từ auth context (không còn hardcode) |
| **Discount Approval** | `actions.ts:confirmSalesOrder` | CK > 15% → PENDING_APPROVAL + audit log |
| **FIFO Pick Suggestion** | `actions.ts:suggestPickListForSO` | Gợi ý pick list FIFO cho SO confirmed |
| Credit Limit Check | `createSalesOrder` | Check công nợ + SO mới vs credit limit |
| Allocation Engine | `actions.ts` | Campaign + quota per rep/customer/channel |
| Price List auto-load | `getProductPricesForChannel` | Load giá theo kênh KH |
| **Quotation CRUD** | `quotations/actions.ts` | ✅ Tạo, sửa DRAFT, xóa, status transitions |
| **Quotation UI** | `QuotationClient.tsx` | ✅ List + 5 stat cards + search/filter + detail drawer |
| **Send Drawer** | `QuotationClient.tsx` | ✅ 3 kênh: Email, Copy Link Zalo, In PDF |
| **PDF Export** | `api/export/quotation-pdf/route.ts` | ✅ 2 styles (Professional/Elegant), ảnh SP, wine info, VAT |
| **Public Viewer** | `verify/quotation/[token]/` | ✅ KH xem online, accept/reject, view tracking |
| **View Tracking** | `actions.ts`, `QuotationClient.tsx` | ✅ Badge 👁️, viewCount, firstViewedAt |
| **Email Notification** | `lib/notifications.ts` | ✅ Branded HTML email via Resend + Telegram |
| Convert to SO | `actions.ts:convertToSO` | ✅ 1-click tạo SO từ QT, copy lines |
| Duplicate Quotation | `actions.ts:duplicateQuotation` | ✅ Clone + 30 ngày hạn mới |
| Auto-expire | `actions.ts:autoExpireQuotations` | ✅ DRAFT/SENT quá hạn → EXPIRED |
| Export Excel QT | `actions.ts:exportQuotationExcel` | ✅ File báo giá Excel |
| **CEO Approve SO** | `approveSalesOrder` | ✅ Nút "✓ Duyệt" cho PENDING_APPROVAL |
| **CEO Reject SO** | `rejectSalesOrder` | ✅ Nút "✗ Từ Chối" cho PENDING_APPROVAL |

#### 🆕 Session 8 — Refactor & Enhancement (08/03/2026)

**Segregation of Duties (SoD) — Event-Driven Status:**

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Xoá nút advance status thủ công** | `SalesClient.tsx` | Sale admin KHÔNG tự nhấn "→ Đã Giao", "→ Thu Tiền" |
| **Event-driven SO status: DO → SO** | `warehouse/actions-do.ts` | `confirmDeliveryOrder` → auto set `PARTIALLY_DELIVERED` / `DELIVERED` |
| **Event-driven SO status: Payment → SO** | `finance/actions.ts` | `recordARPayment` → auto set `PAID` khi invoice fully paid |
| **Audit logging cho status changes** | `sales/actions.ts` | Mọi thay đổi status đều ghi AuditLog |

**Enhanced SO UI:**

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Quick Filter Tabs** | `SalesClient.tsx` | Tabs ngang: Tất cả / Nháp / Chờ Duyệt / Đã XN / Đã Giao... với badge count |
| **Sortable Columns** | `SalesClient.tsx` + `actions.ts` | Click header Số SO / Doanh Số / Ngày Tạo để sort ↑↓ |
| **Date Range Filter** | `SalesClient.tsx` + `actions.ts` | DatePicker "Từ ngày → Đến ngày" |
| **SO Detail Drawer 4 Tabs** | `SalesClient.tsx` | Tổng Quan / Sản Phẩm / Giao Hàng & Tài Chính / Lịch Sử |
| **Status Progress Stepper** | `SalesClient.tsx` | Thanh tiến trình Draft → Confirm → Deliver → Invoice → Paid |
| **Audit Timeline** | `actions.ts:getSOTimeline` | Tab Lịch Sử — query AuditLog, hiển thị timeline |
| **Clone / Duplicate SO** | `actions.ts:cloneSalesOrder` | Nút Clone trong drawer → DRAFT mới với cùng lines |
| **Export CSV** | `actions.ts:exportSalesOrdersCSV` | Nút "Excel" → download CSV với filter hiện tại |
| **Status Counts API** | `actions.ts:getSOStatusCounts` | `groupBy status` cho quick filter tabs |

**Role-Based Margin Visibility:**

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Phân quyền xem Margin** | `SalesClient.tsx`, `page.tsx` | Chỉ `CEO`, `KE_TOAN`, `SALES_MGR` xem Giá Vốn, Lãi Gộp, Biên % |
| **Sale Admin/Rep: ẩn margin** | `SalesClient.tsx` | Hiển thị "🔒 Chỉ Ban Giám Đốc" thay cho cột COGS/Margin |
| **Negative Margin Warning** | `SalesClient.tsx` | Chỉ CEO/Finance thấy cảnh báo biên âm |

#### 🆕 Session 9 — Quotation Upgrades (30/05/2026)

**Advanced Quotation (Quotation Upgrades):**

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Quick Product Picker Modal** | `QuotationClient.tsx` | Chọn nhanh nhiều sản phẩm bằng modal, lọc theo quốc gia/loại vang, hiển thị tồn kho và giá bán wholesale |
| **Pricing & Margin Control** | `QuotationClient.tsx` | Tính toán lãi gộp và biên lợi nhuận thời gian thực dựa trên giá wholesale, cảnh báo đỏ nếu giá báo thấp hơn giá vốn |
| **Landscape Horizontal Images** | `QuotationClient.tsx`, `QuotationPublicView.tsx`, `route.ts` (PDF) | Ảnh sản phẩm được bo viền và thiết kế ngang (`contain` fit), tránh việc méo mó nhãn chai rượu vang |
| **Supplier & Country Grouping** | `actions.ts`, `QuotationPublicView.tsx`, `route.ts` (PDF) | Gộp nhóm tự động theo Nhà Cung Cấp + Quốc gia trước khi hiển thị chi tiết sản phẩm trên Link HTML, PDF A4, và Excel |
| **Show/Hide Quantity Option** | `QuotationClient.tsx`, `QuotationPublicView.tsx`, `route.ts` (PDF), `actions.ts` (Excel) | Báo giá mặc định ẩn số lượng (ẩn cột SL), có tùy chọn hộp kiểm hiển thị số lượng theo nhu cầu |

#### 🆕 Session 10 — Multi-Entity Selection & Order Approvals (15/07/2026)

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Multi-Legal Entity Setup** | `CreateSODrawer.tsx` | Chọn pháp nhân (Thắng Ân / Ly's Cellar) và gán tài khoản ngân hàng tương ứng khi tạo đơn |
| **Warehouse-to-Entity Filter** | `SalesClient.tsx` | Phê duyệt đơn hàng chỉ hiển thị kho xuất trực thuộc pháp nhân của đơn hàng đó |
| **Asynchronous detail fetch** | `SalesClient.tsx` | Mở xem chi tiết đơn hàng tức thì nhờ tải song song Margin và Lịch sử sau |
| **Print Invoice dynamic info** | `print/page.tsx` | Tự động điền tài khoản ngân hàng và thông tin pháp nhân động từ DB khi in hóa đơn |

#### 🆕 Session 11 — High Performance & Caching (16/07/2026)

| Tính năng | File code | Ghi chú |
|---|---|---|
| **TanStack Caching & Hydration** | `SalesClient.tsx`, `QuotationClient.tsx` | Chuyển đổi list sang React Query kết hợp hydrate dữ liệu từ Server Component |
| **LocalStorage Cache Persist** | `query-client.tsx` | Tự động đồng bộ cache xuống localStorage (24h) để render ngay lập tức lúc mở app |
| **Sidebar Hover Prefetching** | `Sidebar.tsx` | Di chuột qua menu tự động prefetch dữ liệu ngầm trước khi click |
| **Optimistic UI Status Changes** | `SalesClient.tsx` | Xác nhận/Hủy đơn cập nhật giao diện ngay lập tức mà không chặn người dùng |
| **Supabase Realtime Sync** | `SalesClient.tsx` | Tự động lắng nghe thay đổi DB của bảng `sales_orders` để invalidate cache ngầm |

### ❌ Chưa triển khai

| Tính năng | Ưu tiên |
|---|---|
- **Nâng cấp tính năng Clone Đơn Hàng (Chỉnh sửa trước khi tạo)**: Khi nhấn nút **Clone** trên bất kỳ đơn hàng nào, hệ thống bật popup xác nhận. Sau khi xác nhận, toàn bộ dữ liệu đơn cũ (Khách hàng, Kênh bán, Pháp nhân, Chiết khấu, Địa chỉ, Sản phẩm, Số lượng, Đơn giá) sẽ được nạp trực tiếp vào `CreateSODrawer` cho phép người dùng thoải mái chỉnh sửa, thêm/xóa mã hàng, thay đổi số lượng/đơn giá y như tạo đơn mới trước khi lưu.

### E. Chiết Khấu 2 Cấp
- **Chiết khấu dòng (Line Discount):** Áp dụng cho từng SKU riêng lẻ
- **Chiết khấu tổng đơn (Order Discount):** Giảm thêm % trên tổng giá trị SO
- **Tổng Chiết Khấu vượt ngưỡng cài sẵn** → Bắt buộc qua Approval Workflow

---

## 4. Return & Credit Note (Hàng Trả Về)

Khi KH trả hàng hoặc phát sinh điều chỉnh:
1. Tạo **Return Order** liên kết SO gốc
2. WMS nhận hàng trả về → Nhập vào Quarantine Zone kiểm tra
3. Nếu hàng còn tốt → Nhập lại kho thường (Stock restored)
4. Kế toán tạo **Credit Note** → Trừ nợ AR của KH

---

## 5. Allocation Engine — Cốt Lõi Ngành Rượu Cao Cấp

### A. Tại Sao Cần Allocation?
Grand Cru, Premier Cru, En Primeur... là các loại rượu được sản xuất với số lượng rất giới hạn. Nhà nhập khẩu được NCC phân bổ số lượng nhất định. Doanh nghiệp phải kiểm soát chặt ai được mua bao nhiêu để:
- Tránh 1 đại lý ôm hết hàng
- Ưu tiên cho KH VIP, KH trung thành
- Giữ hàng cho các kênh chiến lược (HORECA flagship)

### B. Tạo Allocation Campaign
Admin / Sales Manager tạo Campaign:
| Trường | Mô tả |
|---|---|
| `campaign_name` | Tên chiến dịch (Rothschild Lafite 2019 Launch) |
| `sku` | SKU cụ thể |
| `total_qty` | Tổng số lượng được phân bổ trong Campaign |
| `start_date / end_date` | Thời gian hiệu lực của Campaign |
| `allocation_unit` | Thùng (Case) hay Chai (Bottle) |

### C. Gán Quota (Allocation Quota)
Từ Campaign, phân bổ quota chi tiết:
- **Per Sales Rep:** Sales Rep A được bán tối đa 10 thùng
- **Per Customer:** KH Park Hyatt được mua tối đa 5 thùng
- **Per Channel:** Kênh HORECA tổng 50 thùng, kênh Đại lý tổng 30 thùng

### D. Matrix View (Giao Diện Ma Trận)
Bảng tổng quan dạng Spreadsheet:

| SKU | Sales Rep A | Sales Rep B | Sales Rep C | TOTAL |
|---|---|---|---|---|
| Lafite 2019 | Allocated: 10 / Sold: 6 / **Remaining: 4** | 8 / 8 / **0** | 15 / 3 / **12** | 33/17/16 |

Màu sắc: Xanh (Còn nhiều) → Vàng (Sắp hết) → Đỏ (Hết quota)

### E. Kiểm Soát Khi Tạo SO
- Khi SO chọn SKU thuộc Allocation Campaign → Tự động trừ vào Quota của Sales Rep đó
- Vượt Quota → **Cảnh báo + Block** hoặc **Cho qua nhưng bắt buộc CEO Approve**
- Sau khi SO Cancelled → Quota được hoàn lại

### F. Lịch Sử Allocation
- Xem toàn bộ các Campaign trước (Phân tích: KH nào hay mua Vintage nổi tiếng)
- Export Excel để báo cáo NCC về tình hình phân phối

---

## 6. Price Management (Quản Lý Giá Bán)

- **Tự động chọn bảng giá** dựa trên kênh của khách hàng
- **Override giá thủ công** có Approval nếu giảm quá ngưỡng
- **Giá theo thời gian:** Bảng giá có effective date — Từ ngày X áp dụng bảng giá mới
- **Price History:** Lịch sử giá bán của từng SKU qua các thời kỳ

---

## 7. Database Design

```
SalesQuotation { quo_no, customer_id, expiry, status, total_amount, public_token, view_count, sent_at, sent_method, customer_email, vat_included, pdf_style, delivery_terms }
SalesQuotationLine { quotation_id, product_id, qty, unit_price, discount }
SalesOrder { so_no, customer_id, contract_id, status, payment_term, channel, sales_rep_id }
SalesOrderLine { so_id, sku, qty, unit_price, discount, allocation_campaign_id }
AllocationCampaign { camp_no, sku, total_qty, start_date, end_date, unit }
AllocationQuota { campaign_id, type[rep/customer/channel], target_id, qty_allocated, qty_sold }
AllocationLog { quota_id, so_id, qty_used, action[USE/RELEASE], timestamp }
ReturnOrder { return_no, original_so_id, status, reason }
ReturnOrderLine { return_id, sku, qty_returned, qty_restocked, condition }
CreditNote { cn_no, return_id, customer_id, amount, status }
```

---

## 8. Implementation Status (Trạng Thái Triển Khai)

> Cập nhật 08/03/2026 21:40 — **Hoàn thiện 99%**

### ✅ Đã triển khai

| Tính năng | File code | Ghi chú |
|---|---|---|
| Sales Order CRUD | `sales/actions.ts`, `SalesClient.tsx` | Tạo, xem, xác nhận, hủy SO |
| CreateSODrawer | `CreateSODrawer.tsx` | Full drawer: chọn KH, kênh, sản phẩm, check tồn kho |
| **EditSODrawer** | `EditSODrawer.tsx` | Sửa DRAFT SO: KH, kênh, sản phẩm, discount |
| **Sales Rep Auth** | `page.tsx` → `SalesClient` | Sales rep từ auth context (không còn hardcode) |
| **Discount Approval** | `actions.ts:confirmSalesOrder` | CK > 15% → PENDING_APPROVAL + audit log |
| **FIFO Pick Suggestion** | `actions.ts:suggestPickListForSO` | Gợi ý pick list FIFO cho SO confirmed |
| Credit Limit Check | `createSalesOrder` | Check công nợ + SO mới vs credit limit |
| Allocation Engine | `actions.ts` | Campaign + quota per rep/customer/channel |
| Price List auto-load | `getProductPricesForChannel` | Load giá theo kênh KH |
| **Quotation CRUD** | `quotations/actions.ts` | ✅ Tạo, sửa DRAFT, xóa, status transitions |
| **Quotation UI** | `QuotationClient.tsx` | ✅ List + 5 stat cards + search/filter + detail drawer |
| **Send Drawer** | `QuotationClient.tsx` | ✅ 3 kênh: Email, Copy Link Zalo, In PDF |
| **PDF Export** | `api/export/quotation-pdf/route.ts` | ✅ 2 styles (Professional/Elegant), ảnh SP, wine info, VAT |
| **Public Viewer** | `verify/quotation/[token]/` | ✅ KH xem online, accept/reject, view tracking |
| **View Tracking** | `actions.ts`, `QuotationClient.tsx` | ✅ Badge 👁️, viewCount, firstViewedAt |
| **Email Notification** | `lib/notifications.ts` | ✅ Branded HTML email via Resend + Telegram |
| Convert to SO | `actions.ts:convertToSO` | ✅ 1-click tạo SO từ QT, copy lines |
| Duplicate Quotation | `actions.ts:duplicateQuotation` | ✅ Clone + 30 ngày hạn mới |
| Auto-expire | `actions.ts:autoExpireQuotations` | ✅ DRAFT/SENT quá hạn → EXPIRED |
| Export Excel QT | `actions.ts:exportQuotationExcel` | ✅ File báo giá Excel |
| **CEO Approve SO** | `approveSalesOrder` | ✅ Nút "✓ Duyệt" cho PENDING_APPROVAL |
| **CEO Reject SO** | `rejectSalesOrder` | ✅ Nút "✗ Từ Chối" cho PENDING_APPROVAL |

#### 🆕 Session 8 — Refactor & Enhancement (08/03/2026)

**Segregation of Duties (SoD) — Event-Driven Status:**

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Xoá nút advance status thủ công** | `SalesClient.tsx` | Sale admin KHÔNG tự nhấn "→ Đã Giao", "→ Thu Tiền" |
| **Event-driven SO status: DO → SO** | `warehouse/actions-do.ts` | `confirmDeliveryOrder` → auto set `PARTIALLY_DELIVERED` / `DELIVERED` |
| **Event-driven SO status: Payment → SO** | `finance/actions.ts` | `recordARPayment` → auto set `PAID` khi invoice fully paid |
| **Audit logging cho status changes** | `sales/actions.ts` | Mọi thay đổi status đều ghi AuditLog |

**Enhanced SO UI:**

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Quick Filter Tabs** | `SalesClient.tsx` | Tabs ngang: Tất cả / Nháp / Chờ Duyệt / Đã XN / Đã Giao... với badge count |
| **Sortable Columns** | `SalesClient.tsx` + `actions.ts` | Click header Số SO / Doanh Số / Ngày Tạo để sort ↑↓ |
| **Date Range Filter** | `SalesClient.tsx` + `actions.ts` | DatePicker "Từ ngày → Đến ngày" |
| **SO Detail Drawer 4 Tabs** | `SalesClient.tsx` | Tổng Quan / Sản Phẩm / Giao Hàng & Tài Chính / Lịch Sử |
| **Status Progress Stepper** | `SalesClient.tsx` | Thanh tiến trình Draft → Confirm → Deliver → Invoice → Paid |
| **Audit Timeline** | `actions.ts:getSOTimeline` | Tab Lịch Sử — query AuditLog, hiển thị timeline |
| **Clone / Duplicate SO** | `actions.ts:cloneSalesOrder` | Nút Clone trong drawer → DRAFT mới với cùng lines |
| **Export CSV** | `actions.ts:exportSalesOrdersCSV` | Nút "Excel" → download CSV với filter hiện tại |
| **Status Counts API** | `actions.ts:getSOStatusCounts` | `groupBy status` cho quick filter tabs |

**Role-Based Margin Visibility:**

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Phân quyền xem Margin** | `SalesClient.tsx`, `page.tsx` | Chỉ `CEO`, `KE_TOAN`, `SALES_MGR` xem Giá Vốn, Lãi Gộp, Biên % |
| **Sale Admin/Rep: ẩn margin** | `SalesClient.tsx` | Hiển thị "🔒 Chỉ Ban Giám Đốc" thay cho cột COGS/Margin |
| **Negative Margin Warning** | `SalesClient.tsx` | Chỉ CEO/Finance thấy cảnh báo biên âm |

#### 🆕 Session 9 — Quotation Upgrades (30/05/2026)

**Advanced Quotation (Quotation Upgrades):**

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Quick Product Picker Modal** | `QuotationClient.tsx` | Chọn nhanh nhiều sản phẩm bằng modal, lọc theo quốc gia/loại vang, hiển thị tồn kho và giá bán wholesale |
| **Pricing & Margin Control** | `QuotationClient.tsx` | Tính toán lãi gộp và biên lợi nhuận thời gian thực dựa trên giá wholesale, cảnh báo đỏ nếu giá báo thấp hơn giá vốn |
| **Landscape Horizontal Images** | `QuotationClient.tsx`, `QuotationPublicView.tsx`, `route.ts` (PDF) | Ảnh sản phẩm được bo viền và thiết kế ngang (`contain` fit), tránh việc méo mó nhãn chai rượu vang |
| **Supplier & Country Grouping** | `actions.ts`, `QuotationPublicView.tsx`, `route.ts` (PDF) | Gộp nhóm tự động theo Nhà Cung Cấp + Quốc gia trước khi hiển thị chi tiết sản phẩm trên Link HTML, PDF A4, và Excel |
| **Show/Hide Quantity Option** | `QuotationClient.tsx`, `QuotationPublicView.tsx`, `route.ts` (PDF), `actions.ts` (Excel) | Báo giá mặc định ẩn số lượng (ẩn cột SL), có tùy chọn hộp kiểm hiển thị số lượng theo nhu cầu |

#### 🆕 Session 10 — Multi-Entity Selection & Order Approvals (15/07/2026)

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Multi-Legal Entity Setup** | `CreateSODrawer.tsx` | Chọn pháp nhân (Thắng Ân / Ly's Cellar) và gán tài khoản ngân hàng tương ứng khi tạo đơn |
| **Warehouse-to-Entity Filter** | `SalesClient.tsx` | Phê duyệt đơn hàng chỉ hiển thị kho xuất trực thuộc pháp nhân của đơn hàng đó |
| **Asynchronous detail fetch** | `SalesClient.tsx` | Mở xem chi tiết đơn hàng tức thì nhờ tải song song Margin và Lịch sử sau |
| **Print Invoice dynamic info** | `print/page.tsx` | Tự động điền tài khoản ngân hàng và thông tin pháp nhân động từ DB khi in hóa đơn |

#### 🆕 Session 11 — High Performance & Caching (16/07/2026)

| Tính năng | File code | Ghi chú |
|---|---|---|
| **TanStack Caching & Hydration** | `SalesClient.tsx`, `QuotationClient.tsx` | Chuyển đổi list sang React Query kết hợp hydrate dữ liệu từ Server Component |
| **LocalStorage Cache Persist** | `query-client.tsx` | Tự động đồng bộ cache xuống localStorage (24h) để render ngay lập tức lúc mở app |
| **Sidebar Hover Prefetching** | `Sidebar.tsx` | Di chuột qua menu tự động prefetch dữ liệu ngầm trước khi click |
| **Optimistic UI Status Changes** | `SalesClient.tsx` | Xác nhận/Hủy đơn cập nhật giao diện ngay lập tức mà không chặn người dùng |
| **Supabase Realtime Sync** | `SalesClient.tsx` | Tự động lắng nghe thay đổi DB của bảng `sales_orders` để invalidate cache ngầm |

### ❌ Chưa triển khai

| Tính năng | Ưu tiên |
|---|---|
| Return Order + Credit Note | 🟡 P2 |
| Dynamic SO threshold từ ApprovalConfig DB | 🟢 P3 |
| Shipment → PO status hook (IN_TRANSIT) | 🟡 P2 |
| RBAC middleware cho server actions | 🟡 P2 |

#### 🆕 Session 12 — Enhanced Progress Stepper & Timeline (16/07/2026)

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Stepper Nhãn Bước & Thời gian** | `SalesClient.tsx` | Thiết kế lại thanh tiến trình gồm 6 bước rõ ràng kèm nhãn mô tả: Tạo đơn, Duyệt đơn, Xác nhận, Giao hàng, Xuất HĐ, Thu tiền |
| **Ghi nhận Mốc thời gian** | `SalesClient.tsx` + `actions.ts:getSOTimeline` | Tự động phân tích mốc thời gian hoàn thành từng bước từ nhật ký hoạt động gộp (SO, DO, Invoice) |

#### 🆕 Session 14 — Zero-Lag Isolated Input & Multi-Branch Price Cloning (20/08/2026)

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Debounced Textarea & Input Component** | `DebouncedInput.tsx`, `CreateSODrawer.tsx`, `EditSODrawer.tsx`, `QuotationClient.tsx` | Cô lập state nội bộ (local state) cho các ô nhập mô tả/diễn giải và ghi chú đơn hàng, loại bỏ hiện tượng giật lag khi gõ văn bản và tương thích mượt mà 100% với bộ gõ tiếng Việt (Telex/VNI) |
| **Sao Chép / Áp Dụng Giá Cho Các Cơ Sở Khác** | `CustomerRulesTab.tsx`, `customer-rules-actions.ts:cloneCustomerPriceRules`, `customer-rules-actions.ts:getCustomerRelatedBranches` | Hỗ trợ nhân bản / sao chép chính sách giá đặc biệt từ một khách hàng nguồn sang nhiều chi nhánh / cơ sở khác cùng chuỗi thương hiệu hoặc công ty mẹ với 1 cú click |
| **Áp Dụng Cơ Chế Giá Đa Chi Nhánh Trong Tờ Trình** | `ProposalsClient.tsx`, `proposals/actions.ts:syncProposalToCustomerPriceRules` | Cho phép tích chọn áp dụng đồng thời cơ chế giá đề xuất cho các cơ sở con / cơ sở liên kết, tự động đồng bộ giá sang toàn bộ các cơ sở khi tờ trình được duyệt |

#### 🚀 Session 15 - Tích hợp Đẩy Hóa Đơn Nháp & Đồng Bộ Số HĐ, Mã CQT, Link PDF Từ VNPT e-Invoice (16/09/2026)

Tích hợp trực tiếp Web Service VNPT e-Invoice 2 chiều (Chuẩn tài liệu V5 Webservice theo Thông tư 78/2021/TT-BTC & Nghị định 70/2025/NĐ-CP):

| Tính năng | File code | Ghi chú |
|---|---|---|
| **VNPT Types & Models** | `src/lib/vnpt/types.ts` | Khai báo các interface `VnptConfig`, `InvoicePayload`, `InvoiceItem` (hỗ trợ `itemType` TT78 `1`/`2`), `VnptCallResult`, `VnptDraftMetadata`, `VnptSyncResult`, `InvoiceDateWarning`. |
| **Đa Pháp Nhân (Thắng Ân vs Ly's Cellar)** | `src/lib/vnpt/vnpt-client.ts:getVnptConfigForEntity` | Tách biệt cấu hình tài khoản, mẫu số và ký hiệu theo pháp nhân đơn hàng: Thắng Ân (`TA`: C26TTA / 1/001) và Ly's Cellar (`LC`: C26TLY / 1/001). Đã kết nối và xác thực thành công cả 2 pháp nhân trên Web Service VNPT production. |
| **XML Builder & Calculator TT78 / NĐ70** | `src/lib/vnpt/xml-builder.ts` | Cung cấp `calculateVnptInvoiceTotals` (tách ngược VAT kênh `RETAIL`/`DIRECT_INDIVIDUAL`/`POS`, gộp `orderDiscount`, phân loại `<TChat>2</TChat>` hàng mẫu `0đ`) và `buildVnptDraftInvoiceXml` (giữ thập phân `<DGia>`, cân bằng làm tròn nguyên `<HHDVu>`–`<LTSuat>`–`<TToan>`, xuất ghi chú `<TTKhac>`, escape XML, đọc tiền bằng chữ `readVndMoneyToWords`). |
| **VNPT SOAP Web Service Client** | `src/lib/vnpt/vnpt-client.ts` | Giao tiếp ASMX SOAP 1.1 / 1.2 đa cổng:<br>• `PublishService.asmx` -> `ImportInvByPattern` (đẩy nháp), `deleteInvoiceByFkey` (xóa nháp), `GetMCCQThueByFkeysNoXMLSign` (lấy số hóa đơn chính thức `SHDon`, mẫu số `KHMSHDon`, ký hiệu `KHHDon`, mã cơ quan thuế `MCCQThue`, trạng thái thuế `TThai`)<br>• `PortalService.asmx` -> `GetLinkInvViewFkey` (lấy link PDF gốc `LinkPDF`, link tra cứu `LinkView`, file `LinkXML`) & `GetFullInvViewByDateByFkey` (lấy thời gian ký số thật `PublishDate` -> `publishedAt` và người ký `PublishBy` -> `publishedBy`). Sửa `parseVnptResponse` hỗ trợ FKey chứa dấu gạch ngang và mã lỗi `ERR:23`. |
| **Server Actions VNPT** | `src/app/dashboard/sales/actions-vnpt.ts` | • `uploadDraftInvoiceToVnpt(soId)`: Kiểm tra RBAC, chặn đơn chưa duyệt (`DRAFT`/`PENDING_*`/`CANCELLED`) và đơn miễn HĐ (`isInvoiceExempt`); tự phục hồi `ERR:13` bằng cách kiểm tra chữ ký trước khi nâng phiên bản FKey (`_V2.._V10`); ưu tiên pháp nhân Công ty mẹ (`parent.taxId`, `parent.vatCompanyName`, chỉ lấy `parent.vatAddress || parent.addresses[0].address` không fallback sang địa chỉ con khi có Công ty mẹ) và gán tên chi nhánh con vào `<HVTNMHang>`.<br>• `deleteDraftInvoiceFromVnpt(soId)`: Kiểm tra RBAC, hủy nháp trên portal VNPT (hoặc dọn nháp cục bộ kèm cảnh báo nếu TT78 trả `ERR:5`).<br>• `syncVnptInvoiceForOrder(soId)`: Kéo số HĐ chính thức, mã CQT và link PDF từ VNPT, cập nhật `ARInvoice` và tự động chuyển trạng thái `SalesOrder` sang `INVOICED`.<br>• `getVnptDraftInfo(soId)`: Truy vấn trạng thái nháp vs phát hành. |
| **Xuất Excel VNPT** | `src/app/dashboard/sales/actions.ts:exportVnptInvoiceExcel` | Dùng chung `calculateVnptInvoiceTotals` (đồng bộ tách thuế kênh lẻ, `orderDiscount`, tên chuẩn TCB) và hình thức thanh toán `Chuyển khoản/Tiền mặt`. |
| **Cảnh Báo Ngày Lập HĐ (NĐ 123 & NĐ 70)** | `src/lib/vnpt/date-utils.ts`, `src/app/dashboard/sales/SalesClient.tsx` | Kiểm tra ngày tạo đơn vs ngày xuất HĐ hôm nay. Nếu lệch tháng (khác kỳ kê khai thuế GTGT), bật cảnh báo mức `DANGER` kèm trích dẫn Điều 9 NĐ 123/2020/NĐ-CP và Điều 24 NĐ 125/2020/NĐ-CP. Nếu lệch > 2 ngày bật cảnh báo mức `WARNING`. Kế toán bắt buộc phải rà soát xác nhận trước khi đẩy nháp. |
| **Cronjob Đồng Bộ Tự Động VNPT** | `src/app/api/cron/sync-vnpt/route.ts` | Endpoint quét tối đa 50 hóa đơn nháp, tự động gọi VNPT lấy số HĐ chính thức, mã CQT, link PDF cho cả 2 pháp nhân TA & LC, chuyển trạng thái `SalesOrder` sang `INVOICED`, ghi Audit Log và làm mới cache (hỗ trợ `?diag=true` kiểm tra thông cổng). |
| **Ánh Xạ Tên Hóa Đơn Tự Công Bố (25.07)** | `src/lib/vnpt/product-invoice-names.ts`, `Product.invoiceName` | Ưu tiên lấy tên xuất hóa đơn cấu hình trực tiếp trên sản phẩm (`Product.invoiceName`, chỉnh sửa trên `ProductDrawer`), sau đó fallback sang bảng ánh xạ 169 SKU chuẩn theo hồ sơ Tự Công Bố (`L10035`/`L10036` VAT 8% là `Nước uống không cồn...`), và cuối cùng là `productName` kèm tiền tố TCB theo `wineType`. |
#### 🚀 Session 16 — Trung Tâm Quản Lý Cơ Chế Giá & Bảng Giá Đặc Biệt Khách Hàng (23/09/2026)

Tập trung hóa toàn bộ phân hệ quản lý giá khách hàng trực tiếp trên `/dashboard/price-list` (Tab `🏢 Cơ Chế & Giá Khách Hàng`):

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Cơ Chế Định Giá Động Mặc Định (Toàn Kho)** | `prisma/schema.prisma` (`basePriceType`, `defaultDiscountPct`), `customer-rules-actions.ts:resolveCustomerProductPrice` | Cho phép cấu hình cơ chế giá mặc định theo từng khách hàng (VD: Bảng giá Buôn `WHOLESALE -10%` hoặc Lẻ `RETAIL -5%`). Khi công ty nhập thêm bất kỳ chai vang mới nào về kho, hệ thống **tự động áp dụng giá theo công thức** `[Giá Gốc] × (1 - defaultDiscountPct)` mà không cần cài đặt thủ công từng chai. |
| **Ma Trận Khách Hàng & 4 Thẻ KPI Điều Hành** | `CustomerRulesTab.tsx`, `customer-rules-actions.ts:getCustomerPricingMasterOverview` | Hiển thị bảng tổng quan toàn bộ khách hàng kèm Kênh, Cơ chế giá mặc định toàn kho, Tình trạng giá đặc biệt (số lượng chai và preview tên chai kèm giá). Đi kèm 4 thẻ KPI: Tổng Khách Hàng, Khách Có Chiết Khấu Riêng, Khách Có Giá Đặc Biệt, Đề Xuất Chờ Duyệt. |
| **Dual-View Switcher (2 Chế Độ Xem)** | `CustomerRulesTab.tsx` | Chuyển đổi linh hoạt giữa: (1) `Theo Khách Hàng (Tổng Quan Cơ Chế & Giá)` phục vụ quản lý & sales và (2) `Toàn Bộ Quy Tắc (Audit & Duyệt Deal)` phục vụ Ban Giám Đốc rà soát, duyệt/từ chối tờ trình deal. |
| **Slide-out Drawer So Sánh Giá Chi Tiết** | `CustomerRulesTab.tsx`, `customer-rules-actions.ts:getCustomerSpecialPriceDetail` | Drawer trượt từ bên phải hiển thị danh mục toàn bộ chai giá đặc biệt của khách hàng, đối chiếu Giá Niêm Yết vs Giá Thỏa Thuận, tỷ lệ Tiết Kiệm (%), Thời hạn hiệu lực và Người duyệt. |
#### 🌐 Session 17 — Song Ngữ Toàn Diện Anh - Việt Cho Phân Hệ Sales Orders (04/10/2026)

Triển khai hoàn tất Phase 2 theo kế hoạch chuẩn hóa song ngữ toàn hệ thống (`system-wide-bilingual-plan.md`):

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Từ Điển Song Ngữ Sales Orders** | `src/app/dashboard/sales/i18n.ts` | Khai báo từ điển `SALES_I18N` (vi/en) chi tiết cho toàn bộ module: tiêu đề trang, 6 KPI cards, các tab trạng thái SO, 14 cột bảng desktop & mobile cards, bộ lọc nâng cao, drawer chi tiết, modal thanh toán/kế toán/VNPT, form tạo SO (`createDrawer`) và form sửa SO (`editDrawer`). Cung cấp các helpers chuyển ngữ `getSOStatusLabel`, `getSOChannelLabel`, `getPriceBadgeLabelByLocale`. |
| **Giao Diện Danh Sách & Chi Tiết SO** | `src/app/dashboard/sales/SalesClient.tsx` | Chuyển đổi song ngữ 100% không làm thay đổi URL (`/sales` giữ nguyên). Tích hợp `useAppLocale()` tự động render theo ngôn ngữ đang chọn từ Navbar. Hỗ trợ hiển thị tiền tệ thông minh: `1.000.000 ₫` (VI) vs `1,000,000 VND` (EN). |
| **Drawer Tạo Đơn Bán Hàng & Tasting** | `src/app/dashboard/sales/CreateSODrawer.tsx` | Bản địa hóa toàn bộ quy trình lên đơn: phân tách đơn Thương Mại vs Tasting, liên kết Tờ trình tasting, tìm kiếm khách hàng autocomplete, địa chỉ giao hàng, banner hạn mức tín dụng & cảnh báo công nợ AR, bảng dòng sản phẩm, bóc tách VAT đa thuế suất, và popup xem trước phiếu in (Print Preview Modal). |
| **Drawer Chỉnh Sửa Đơn Nháp (Edit SO)** | `src/app/dashboard/sales/EditSODrawer.tsx` | Chuyển ngữ toàn diện màn hình sửa đơn: trạng thái DRAFT, lựa chọn khách hàng, kênh bán, hạn thanh toán, pháp nhân xuất tuyến, badge nguồn giá (Campaign, Fixed Price, Channel Base), bảng tổng hợp tài chính và thông báo toast. |

#### Session 18 — Tinh Gọn Giao Diện Quản Lý Bảng Giá (`/dashboard/price-list`) (18/10/2026)

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Gộp gọn 2 Tab chính & Đưa Ánh Xạ Kênh vào Modal** | `PriceListClient.tsx`, `ChannelMappingTab.tsx` | Rút gọn thanh điều hướng chính về 2 tab phẳng: `Bảng Giá Niêm Yết (Theo Kênh)` và `Giá & Chiết Khấu Theo Khách Hàng`. Đưa `Cấu Hình Ánh Xạ Kênh Giá` vào nút `Cấu Hình Kênh Giá` (Modal) trên thanh công cụ. |
| **Tìm Kiếm Nhanh & Sửa Giá Trực Tiếp Trên Dòng (Inline Price Edit)** | `PriceListClient.tsx` | Loại bỏ 4 thẻ đếm số lượng bảng giá dư thừa ở đầu trang; tự động mở bảng giá đầu tiên khi vào trang; bổ sung ô tìm kiếm SKU/Tên rượu ngay trong bảng chi tiết giá và cho phép bấm trực tiếp vào đơn giá để sửa nhanh trên dòng (`Enter` để lưu). |
| **Thanh Lọc Tích Hợp KPI & All-in-One Customer Pricing Drawer** | `CustomerRulesTab.tsx` | Loại bỏ tab con lồng trong tab cha và hợp nhất 4 thẻ KPI vào các nút lọc nhanh (`Tất cả khách hàng`, `Có giá riêng theo chai`, `Chiết khấu mặc định`, `Chờ duyệt`). Làm sạch các nút chồng chéo trên từng dòng khách hàng (`Đổi`, `Xem Giá Riêng`, `+ Deal`), gom toàn bộ thao tác đổi cơ chế mặc định toàn kho và thêm/sao chép giá riêng theo chai vào chung một Drawer cấu hình duy nhất. |

#### Session 19 — Kiến Trúc Thang Giá 4 Tầng (4-Level Pricing Hierarchy) & Tách Biệt Luồng Duyệt Cơ Chế Giá Toàn Kho (Level 2) (18/10/2026)

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Thang Ưu Tiên Giá 4 Tầng (`Level 4 -> 3 -> 2 -> 1`)** | `customer-rules-actions.ts:resolveCustomerProductPrice`, `getCustomerResolvedPrices` | Định chuẩn thứ tự ưu tiên giải quyết giá tự động:<br>• **Level 4 (Cao nhất)**: CTKM Chiến dịch (`PROMOTION_CAMPAIGN`).<br>• **Level 3**: Giá đặc biệt theo từng SKU (`CustomerPriceRule`: `SPECIAL_PRICE`, `FIXED_PRICE`, `FIXED_DISCOUNT`).<br>• **Level 2**: Cơ chế giá toàn kho của khách hàng (giảm `%` toàn bộ mã hàng + bảng giá gốc `basePriceType`).<br>• **Level 1 (Nền)**: Giá niêm yết theo kênh (`CHANNEL_BASE` / `RETAIL_FALLBACK`). |
| **Tách Biệt 2 Luồng Tờ Trình Độc Lập: Level 2 (`PRICE_ADJUSTMENT`) & Level 3 (`SPECIAL_PRICE`)** | `proposals/constants.ts`, `proposals/actions.ts`, `ProposalsClient.tsx`, `approval-matrix/constants.ts`, `CustomerRulesTab.tsx` | Tách thành 2 loại tờ trình riêng biệt trên cả danh sách Tờ Trình (`/dashboard/proposals`), Ma Trận Phân Quyền (`/dashboard/settings/approval-matrix`) và thanh công cụ Quản Lý Giá Khách Hàng (`/dashboard/price-list`): `PRICE_ADJUSTMENT` (Tờ trình Cơ chế giá khách hàng — Level 2) và `SPECIAL_PRICE` (Tờ trình Giá đặc biệt theo mã — Level 3). |
| **Thời Hạn Hiệu Lực (`startDate` - `endDate`) & Kế Thừa Công Ty Mẹ -> Chi Nhánh Con** | `customer-rules-actions.ts:resolveEffectiveLevel2Policy`, `proposals/actions.ts` | Lưu trữ cấu hình Level 2 kèm thời hạn hiệu lực tại `ApprovalConfig` (`pricing.policy_l2.<customerId>`). Khi hết hạn `endDate`, hệ thống tự động hạ về Level 1 (Giá theo kênh). Nếu chi nhánh con (`parentId`) chưa có cơ chế Level 2 riêng đang hiệu lực, hệ thống tự động kế thừa cơ chế Level 2 đang hiệu lực từ Công ty mẹ. |
| **Zero-Downtime Active Policy (Bảo Toàn Giá Cũ Khi Chờ Duyệt)** | `customer-rules-actions.ts`, `CustomerRulesTab.tsx` | Khi khách hàng đang có cơ chế Level 2 đã duyệt (VD: giảm 5%) và Sales trình đề xuất mới (VD: giảm 10%), hệ thống giữ nguyên mức 5% đang hiệu lực cho mọi đơn hàng/báo giá cho đến khi tờ trình mới hoàn tất đủ 3 bước duyệt của CEO. |

#### Session 20 — Nghiệp Vụ Đơn Hàng Ký Gửi (`CONSIGNMENT`) & Chống Gãy Trang In A4 Đơn Dài (09/11/2026)

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Loại Đơn Hàng Ký Gửi (`CONSIGNMENT`)** | `prisma/schema.prisma`, `CreateSODrawer.tsx`, `EditSODrawer.tsx`, `SalesClient.tsx`, `sales/actions.ts` | Bổ sung `CONSIGNMENT` vào `SOType`. Cho phép tạo Đơn Ký Gửi từ cả `/dashboard/sales` và `/dashboard/consignment` với đầy đủ thông tin khách hàng (như Theodore), tự động áp giá bán/chiết khấu/VAT theo cơ chế khách hàng, tự động tạo Kho Ký Gửi (`WH-CSG-[Mã KH]`) và Hợp đồng ký gửi. Không tính vào doanh thu thương mại hay hạn mức công nợ AR khi chưa quyết toán bán. |
| **Luân Chuyển Tồn Kho Ký Gửi Khi Giao DO** | `warehouse/actions.ts` (`transferDOLinesToConsignmentWarehouse`) | Khi xác nhận giao hàng (`confirmDeliveryOrder` / `markDODelivered`) cho đơn `CONSIGNMENT`, tự động chuyển các lô hàng (`StockLot`) sang Kho Ký Gửi của khách hàng và cộng `ConsignmentStock` thay vì hạch toán giá vốn `Nợ 632 / Có 156`. |
| **In Đơn Ký Gửi & Chống Gãy Trang A4 Đơn Dài** | `sales/print/page.tsx`, `PrintableConsignmentDispatch.tsx`, `PrintableConsignmentCount.tsx` | Hiển thị tiêu đề `ĐƠN HÀNG KÝ GỬI`, mặc định in đầy đủ đơn giá/chiết khấu/VAT kèm nút `Hiện đơn giá / Ẩn đơn giá` trên thanh công cụ in. Khắc phục triệt để lỗi gãy trang khi in đơn nhiều dòng sản phẩm (`thead { display: table-header-group }`, `tr { break-inside: avoid }`, `.print-keep-together { break-inside: avoid }`). |

#### Session 21 — Rút Gọn Luồng Duyệt Đơn Bán Hàng (`Sale Admin Duyệt → Chờ Kho Xuất`) & Bỏ Bước Kế Toán Duyệt (10/11/2026)

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Loại bỏ bước Kế Toán Duyệt (`PENDING_ACCOUNTING`)** | `src/app/dashboard/sales/actions.ts`, `SalesClient.tsx`, `i18n.ts` | Khi `Sale Admin` (hoặc `Sales Manager` / `CEO`) duyệt đơn hàng (`approveSalesOrder` — bao gồm chọn kho xuất `warehouseId` và niên vụ `vintage`), đơn hàng chuyển thẳng sang trạng thái **`CONFIRMED` (`Đã Duyệt / Chờ Kho Xuất`)** và gửi thông báo ngay cho `Thủ Kho` (`notifySOConfirmed`) để xuất kho mà không cần chờ Kế Toán duyệt. |
| **Duyệt trực tiếp 1-bước cho `Sale Admin` từ trạng thái Nháp (`DRAFT`)** | `SalesClient.tsx`, `sales/actions.ts` | Khi `Sale Admin` tạo đơn mới (`DRAFT`) hoặc xem đơn nháp, hiển thị nút **`Duyệt`** ngay trên dòng/thẻ đơn nháp để `Sale Admin` chọn kho xuất & vintage và duyệt thẳng sang `CONFIRMED`. Đã migrate toàn bộ 10 đơn hàng đang kẹt ở `PENDING_ACCOUNTING` trên Supabase sang `CONFIRMED`. |

#### Session 22 — Tích Hợp Tạo Đơn Xuất Mẫu Từ Tờ Trình Trade Visit Đa Khách Hàng (`TRADE_VISIT`) (19/11/2026)

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Tạo Hàng Loạt Đơn Nháp 0 VNĐ (`createBulkTradeVisitDraftSOs`)** | `src/app/dashboard/sales/actions.ts`, `ProposalsClient.tsx` | Từ Tờ trình Trade Visit đã duyệt, tạo hàng loạt đơn nháp (`orderType: 'TASTING'`, `unitPrice: 0`, `priceSource: 'TASTING_FREE'`, `paymentTerm: 'TASTING - Không thu tiền'`) cho toàn bộ khách hàng chưa có đơn SO hợp lệ (idempotent, tự động bỏ qua khách đã lên đơn). |
| **Nạp Danh Mục Rượu Theo Từng Khách Hàng (`getProposalWithItemsForSO`)** | `src/app/dashboard/sales/actions.ts`, `CreateSODrawer.tsx` | Hỗ trợ tham số `targetCustomerId` để tự động phân giải và nạp đúng danh mục SKU + số lượng chai riêng của từng khách hàng trong Tờ trình `TRADE_VISIT`, đồng thời bảo toàn đơn giá 0 VNĐ khi `loadPrices` chạy hoặc khi đổi khách hàng trên `CreateSODrawer`. |

#### Session 23 — Hợp Nhất & Phân Biệt Đơn Ký Gửi Trên Danh Sách Đơn Bán (`/dashboard/sales`) (01/12/2026)

| Tính năng | File code | Ghi chú |
|---|---|---|
| **Thanh Lọc Nhanh Theo Loại Đơn (`Tất cả \| Thương Mại \| Ký Gửi \| Tasting`)** | `SalesClient.tsx` | Đưa bộ lọc loại đơn (`orderTypeFilter`) lên ngay thanh công cụ chính bên cạnh ô tìm kiếm, đồng bộ 2 chiều với bộ lọc nâng cao. |
| **Nhận Diện Đơn Chốt Ký Gửi (`Chốt Ký Gửi` / `CSG Billed`)** | `sales/actions.ts`, `SalesClient.tsx` | `getSalesOrders` truy vấn thêm `warehouse_type`, tự động gắn `isConsignmentSettlement` và hiển thị badge xanh lá `Chốt Ký Gửi` cho đơn `STANDARD` xuất từ kho `CONSIGNMENT`. |
| **Tất Toán Ký Gửi Trực Tiếp Trong Drawer Chi Tiết (`/dashboard/sales`)** | `SalesClient.tsx`, `SettleConsignmentOrderModal.tsx` | Khi mở ngăn chi tiết đơn `CONSIGNMENT` đã giao hàng (`DELIVERED` / `PARTIALLY_DELIVERED`), hiển thị nút `Tất Toán / Hoàn Hàng` mở thẳng `SettleConsignmentOrderModal`; sau khi tạo đơn bán mới tự động chuyển ngăn chi tiết sang đơn mới để Kế toán xuất hóa đơn VNPT. |

*Last updated: 2026-12-01 | Wine ERP v12.60*


