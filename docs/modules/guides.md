# Module: Video Guides (Hướng Dẫn Sử Dụng Theo Màn Hình)

- **Code:** `GDE`
- **Route:** `/dashboard/guides`
- **Sidebar Placement:** Chân Sidebar (phía trên cụm `Ngôn ngữ` / `Đăng Xuất`)
- **Storage:** Cloudflare R2 (`video-guides/{screenKey}/{timestamp}_{safeName}`)
- **Database Model:** `VideoGuide` (`video_guides`)

## Tính Năng Chính
1. **Chia theo từng màn hình ERP:**
   - Hỗ trợ 8 nhóm màn hình chuẩn (`overview`, `master-data`, `procurement`, `sales`, `crm`, `warehouse`, `finance`, `system`) và cho phép tạo tên màn hình tùy chỉnh.
   - Bộ lọc tìm kiếm nhanh theo tiêu đề, mô tả, tên màn hình.
2. **Xem video trực tiếp từ Cloudflare R2:**
   - Trình phát HTML5 `<video>` tích hợp ngay trên trang cùng danh sách phát theo màn hình.
   - Endpoint `/api/r2-file/[...path]` tự động redirect `302` sang Presigned GET URL (hoặc `R2_PUBLIC_DOMAIN`) cho file video và `Range` request, hỗ trợ tua/seek mượt mà không buffer qua server Next.js.
3. **Upload & Quản lý (Phân quyền Admin/CEO/BOD/Assistant):**
   - Upload trực tiếp từ trình duyệt lên Cloudflare R2 bằng Presigned PUT URL (`getVideoGuidePresignedUploadUrl`, tối đa 500MB, định dạng MP4/WebM/MOV/M4V/OGG) kèm thanh tiến trình % và tự động đọc thời lượng video.
   - Chỉnh sửa tiêu đề, mô tả, màn hình, thứ tự hiển thị, trạng thái ẩn/hiện và xóa đồng bộ trên R2 + PostgreSQL.
4. **Trang HDSD Full Luồng & Từng Phân Hệ Công Khai (`/hdsd` — `https://www.lyscellars.io.vn/hdsd`):**
   - Route công khai (`publicPaths` trong `src/middleware.ts`, `robots: noindex, nofollow`), đọc trực tiếp các bản ghi `VideoGuide` (`isPublished: true`) từ PostgreSQL (`force-dynamic`) và phát video qua `/api/r2-file/video-guides/*` (cho phép bypass auth duy nhất prefix `video-guides/` kèm chặn `..` traversal trong `middleware.ts`).
   - Hỗ trợ **2 chế độ xem dạng Tab**:
     - **Tab 1 — Theo Từng Phân Hệ (`7` phân hệ):** `Tổng Quan & Tờ Trình (18 loại)` (2 clip + bảng ma trận 18 loại tờ trình/tuyến duyệt 3 cấp `TP → KT → CEO` + 2 ảnh `/dashboard/proposals`), `Danh Mục & Hợp Đồng` (3 clip), `Mua Hàng & Lô Hàng` (PO→GR + 2 ảnh), `Bán Hàng & Báo Giá` (5 clip + 3 ảnh), `Kho Vận & Logistics` (2 clip + 4 ảnh), `Tài Chính, Đề Nghị Thanh Toán, VAT & NXT` (3 ảnh gồm `/dashboard/payment-requests` + VNPT Guard + NXT), `Nhân Sự & RBAC` (2 clip) — tổng cộng **14 clip hướng dẫn** đồng bộ với Cloudflare R2 + bảng `video_guides`, kèm ô tìm kiếm, playlist phát inline, checklist các bước chuẩn và **13 ảnh thực tế** bấm phóng to.
     - **Tab 2 — Luồng Xuyên Suốt (`PO → GR → TO → SO → DO → CSG → VNPT/NXT`):** Gồm sơ đồ 6 giai đoạn, bộ lọc theo vai trò (`Thu Mua`, `Thủ Kho`, `Sales & Sale Admin`, `Kế Toán`), video minh họa nhúng trong giai đoạn 2/3/5, ảnh chụp ẩn danh lưu tại `wine-erp/public/hdsd/screenshots/` (`01`..`13`), bảng phân quyền RACI, 6 Quy Tắc Vàng và ma trận xử lý sự cố.
   - Đồng bộ dữ liệu tức thì khi Admin thêm/sửa/xóa clip tại `/dashboard/guides` (`revalidatePath('/hdsd')`), kèm nút mở nhanh `HDSD Full Luồng (/hdsd)` và `Copy Link HDSD` trên thanh tiêu đề của `/dashboard/guides`.
