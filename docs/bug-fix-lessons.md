# 🐛 Bug Fix & Lessons Learned — Wine ERP

> **Mục đích:** Ghi chép lại các bug đã gặp, nguyên nhân gốc rễ, cách fix, và bài học kinh nghiệm.
> **Quy tắc:** Mỗi khi fix bug, **BẮT BUỘC** bổ sung vào file này.

---

## Mục Lục

1. [BUG-001: Max Client Connections Reached](#bug-001-max-client-connections-reached)
2. [BUG-002: Dashboard Navigation Chậm 2-5s](#bug-002-dashboard-navigation-chậm-2-5s)
3. [BUG-003: PowerShell Encoding Phá File UTF-8](#bug-003-powershell-encoding-phá-file-utf-8)
4. [BUG-004: Build Fail — Prerender Exhausts DB Pool](#bug-004-build-fail--prerender-exhausts-db-pool)
5. [BUG-005: Build Fail — Non-Async Export in 'use server'](#bug-005-build-fail--non-async-export-in-use-server-file)
6. [BUG-006: MaxClientsInSessionMode on Vercel Runtime](#bug-006-maxclientsinsessionmode-on-vercel-runtime)
7. [BUG-007: Stat Cards Tính Sai — Chỉ Đếm Page Hiện Tại](#bug-007-stat-cards-tính-sai--chỉ-đếm-page-hiện-tại)
8. [BUG-008: Git Commit Message Dài Gây Treo Terminal](#bug-008-git-commit-message-dài-gây-treo-terminal)
9. [BUG-009: Build Fail — Many-to-Many Relation Query Sai](#bug-009-build-fail--many-to-many-relation-query-sai)
10. [BUG-010: Quotation Drawer Infinite Loading — Prisma Decimal Serialization](#bug-010-quotation-drawer-infinite-loading--prisma-decimal-serialization)
11. [BUG-011: Vercel Production Crash — Module-Level SDK Init Without API Key](#bug-011-vercel-production-crash--module-level-sdk-init-without-api-key)
12. [BUG-012: Unauthenticated Server Actions — Data Mutation Without Auth Check](#bug-012-unauthenticated-server-actions--data-mutation-without-auth-check)
13. [BUG-013: Prisma Decimal Serialization Across All Modules](#bug-013-prisma-decimal-serialization-across-all-modules)
14. [BUG-014: Finance Module — 6 lỗi Critical (Validation, Accounting, Data Sync)](#bug-014-finance-module--6-lỗi-critical-validation-accounting-integrity-data-sync)
15. [BUG-015: Toàn Hệ Thống Chậm — 11 Action Files Thiếu Cache](#bug-015-toàn-hệ-thống-chậm--11-action-files-thiếu-cache--3-pages-thiếu-loadingtsx)
16. [BUG-016: force-dynamic Trên Layout Giết Router Cache](#bug-016-force-dynamic-trên-layout-giết-router-cache)
17. [BUG-017: Floor Plan Drawing Tools Bị Chặn — pointerEvents + ESC + Pan](#bug-017-floor-plan-drawing-tools-bị-chặn--pointerevents--esc--pan)
18. [BUG-018: Sales Order Tab Loading Chậm — Multi-Waterfall Server Actions & SQL Count Joins](#bug-018-sales-order-tab-loading-chậm--multi-waterfall-server-actions--sql-count-joins)
19. [BUG-019: Trang Danh Mục Sản Phẩm Tải Chậm Trên Điện Thoại (8s) — Invalidation Cache Sai & Responsive DOM Overhead](#bug-019-trang-danh-mục-sản-phẩm-tải-chậm-trên-điện-thoại-8s--invalidation-cache-sai--responsive-dom-overhead)
20. [BUG-020: 504 MIDDLEWARE_INVOCATION_TIMEOUT Trên Điện Thoại / Khách Hàng Truy Cập Lần Đầu](#bug-020-504-middleware_invocation_timeout-trên-điện-thoại--khách-hàng-truy-cập-lần-đầu)
21. [BUG-021: 504 MIDDLEWARE_INVOCATION_TIMEOUT Khi Đã Có Cookie và DB Đang Ngủ (Cold Start) — Promise.race Timeout](#bug-021-504-middleware_invocation_timeout-khi-đã-có-cookie-và-db-đang-ngủ-cold-start--promiserace-timeout)
22. [BUG-022: Trễ tải dữ liệu khi mở Drawer Chỉnh sửa Sản phẩm](#bug-022-trễ-tải-dữ-liệu-khi-mở-drawer-chỉnh-sửa-sản-phẩm)
23. [BUG-023: Build Fail — TypeScript Type Mismatch on Nested Prisma Connect](#bug-023-build-fail--typescript-type-mismatch-on-nested-prisma-connect)
24. [BUG-033: Lỗi Trùng Mã Đơn Hàng (soNo Unique Constraint Failed) Khi Tạo Đơn Bán Hàng](#bug-033-lỗi-trùng-mã-đơn-hàng-sono-unique-constraint-failed-khi-tạo-đơn-bán-hàng)
25. [BUG-034: Lỗi Chữ Tàng Hình / Trắng Trên Nền Trắng Thẻ Xuất Kho (DO Cards)](#bug-034-lỗi-chữ-tàng-hình--trắng-trên-nền-trắng-thẻ-xuất-kho-do-cards)
26. [BUG-035: Lỗi Foreign Key Constraint (products_appellationId_fkey) Khi Tạo Mới Sản Phẩm](#bug-035-lỗi-foreign-key-constraint-products_appellationid_fkey-khi-tạo-mới-sản-phẩm)
27. [BUG-036: SWR Cache Stale Trên Tờ Trình, Cột Mã Cha Khách Hàng & Lỗi Chữ Tàng Hình Pháp Nhân](#bug-036-swr-cache-stale-trên-tờ-trình-cột-mã-cha-khách-hàng--lỗi-chữ-tàng-hình-pháp-nhân)
28. [BUG-037: Diễn Giải / Ghi Chú Đơn Hàng Bị Ẩn Trên Chi Tiết & Trang In](#bug-037-diễn-giải--ghi-chú-đơn-hàng-bị-ẩn-trên-chi-tiết--trang-in)
29. [BUG-038: Số Lượng Thẻ Trạng Thái (Tab Counts) Không Lọc Theo Bộ Lọc Ngày / Tìm Kiếm](#bug-038-số-lượng-thẻ-trạng-thái-tab-counts-không-lọc-theo-bộ-lọc-ngày--tìm-kiếm)
30. [BUG-039: Thẻ Xuất Kho DO Không Hiển Thị Tên Khách Hàng và Mã SKU / Tên Sản Phẩm](#bug-039-thẻ-xuất-kho-do-không-hiển-thị-tên-khách-hàng-và-mã-sku--tên-sản-phẩm)
31. [BUG-042: Thủ Kho Nhìn Thấy Nút Xuất Hóa Đơn & Nút Tạo Đơn Hàng](#bug-042-thủ-kho-nhìn-thấy-nút-xuất-hóa-đơn--nút-tạo-đơn-hàng-do-thiếu-kiểm-tra-rbac-trên-ui--server-action)
32. [BUG-043: Kế Toán & Trưởng Phòng Không Hiển Thị Nút Duyệt Tờ Trình Cơ Chế Giá](#bug-043-kế-toán--trưởng-phòng-không-hiển-thị-nút-duyệt-tờ-trình-cơ-chế-giá-do-hardcode-điều-kiện-isceo)
33. [BUG-044: Tài Khoản Kế Toán Không Xem Được Danh Sách Khách Hàng (Chưa có khách hàng nào)](#bug-044-tài-khoản-kế-toán-không-xem-được-danh-sách-khách-hàng-chưa-có-khách-hàng-nào-do-lỗi-alias-role-và-quyền-mdmread)
34. [BUG-045: Báo Cáo Nhập Xuất Tồn Sai Tồn Đầu Kỳ & Sai Số Liệu Luân Chuyển Khi Lọc Tất Cả Kho](#bug-045-báo-cáo-nhập-xuất-tồn-sai-tồn-đầu-kỳ--sai-số-liệu-luân-chuyển-khi-lọc-tất-cả-kho)
35. [BUG-047: Phiếu Nhận Chuyển Kho (Receive TransferOrder) Bị Mất Thông Tin Niên Vụ (Vintage)](#bug-047-phiếu-nhận-chuyển-kho-receive-transferorder-bị-mất-thông-tin-niên-vụ-vintage-khi-sinh-lô-hàng-mới-ở-kho-đích)
36. [BUG-048: Giao Diện Sơ Đồ Kho 2D Bị Lộn Xộn & Khó Tương Tác Trên Điện Thoại Di Động](#bug-048-giao-diện-sơ-đồ-kho-2d-bị-lộn-xộn--khó-tương-tác-trên-điện-thoại-di-động)
37. [BUG-049: Vercel Build Fail — Type Error 'purchasingPhone' Không Tồn Tại Trên Type 'Customer' & Sai Trường createdAt Trên CustomerAddress OrderBy](#bug-049-vercel-build-fail--type-error-purchasingphone-không-tồn-tại-trên-type-customer--sai-trường-createdat-trên-customeraddress-orderby)
38. [BUG-050: Phiếu Chuyển Kho Đã Hoàn Tất/Đang Vận Chuyển Bị Cảnh Báo Ảo 'Thiếu Tồn (0 chai sẵn)' Trong Drawer](#bug-050-phiếu-chuyển-kho-đã-hoàn-tấtđang-vận-chuyển-bị-cảnh-báo-ảo-thiếu-tồn-0-chai-sẵn-trong-drawer)
39. [BUG-053: Tiến Trình Đơn Hàng (Stepper) Tự Động Đánh Dấu 'Đã Giao Hàng' Khi Xuất Hóa Đơn Trước Khi Xuất Kho](#bug-053-tiến-trình-đơn-hàng-stepper-tự-động-đánh-dấu-đã-giao-hàng-khi-xuất-hóa-đơn-trước-khi-xuất-kho)
40. [BUG-054: Sai Lệch Kế Toán Kho, Lệch Sổ NXT, Mất Niên Vụ Điều Chuyển & Race Condition Phân Hệ Kho (WMS)](#bug-054-sai-lệch-kế-toán-kho-lệch-sổ-nxt-mất-niên-vụ-điều-chuyển--race-condition-phân-hệ-kho-wms)
41. [BUG-055: Độ Trễ / Lag Khi Gõ Nội Dung Diễn Giải / Ghi Chú Đơn Hàng Trong Drawers](#bug-055-độ-trễ--lag-khi-gõ-nội-dung-diễn-giải--ghi-chú-đơn-hàng-trong-drawers-createsodrawer-editsodrawer-quotations)
42. [BUG-056: Chữ Trắng Khi Gõ Khách Hàng (Mobile Dark Mode) & Gõ Ngược Chữ Tiếng Việt (Combobox IME Desync)](#bug-056-chữ-trắng-khi-gõ-khách-hàng-mobile-dark-mode--gõ-ngược-chữ-tiếng-việt-combobox-ime-desync)
43. [BUG-057: Lỗi Chữ Trắng Khi Gõ Tên Khách Hàng Trên Màn Hình Đơn Hàng & Ô Tìm Kiếm (Inline Style Specificity vs Light Mode)](#bug-057-lỗi-chữ-trắng-khi-gõ-tên-khách-hàng-trên-màn-hình-đơn-hàng--ô-tìm-kiếm-inline-style-specificity-vs-light-mode)
44. [BUG-097: Không Xem Được Lịch Sử & Ảnh Check-in Trong Ngày (Timezone Desync)](#bug-097-không-xem-được-lịch-sử--ảnh-check-in-trong-ngày-timezone-desync-thiếu-feed-tab-hôm-nay--lỗi-lọc-ngày-client)
45. [BUG-098: Lệch Thứ Trong Tuần, Quy Trình Check-in 2 Bước Rườm Rà & Chữ Watermark GPS Bị Nhỏ](#bug-098-lệch-thứ-trong-tuần-thứ-6-hiển-thị-thứ-7-do-utc-shift-quy-trình-check-in-2-bước-rườm-rà--chữ-watermark-gps-thời-gian-bị-nhỏ)
46. [BUG-099: Build Fail Trên Vercel — Exported Function Phải Là Async Trong File 'use server' (Turbopack Server Actions)](#bug-099-build-fail-trên-vercel--exported-function-phải-là-async-trong-file-use-server-turbopack-server-actions)
47. [BUG-100: Ảnh Phóng To (Preview Modal) Ở Tab Check-in Hôm Nay Bị Mờ Do Thiếu visitId Để Lazy Load Ảnh Gốc HD](#bug-100-ảnh-phóng-to-preview-modal-ở-tab-check-in-hôm-nay-bị-mờ-do-thiếu-visitid-để-lazy-load-ảnh-gốc-hd)
48. [BUG-101: Dropdown Chọn Sản Phẩm Trên Tờ Trình Cơ Chế Giá & Tasting Bị Che / Cắt Do Bị Giam Trong Container max-h-64 overflow-y-auto](#bug-101-dropdown-chọn-sản-phẩm-trên-tờ-trình-cơ-chế-giá--tasting-bị-che--cắt-do-bị-giam-trong-container-max-h-64-overflow-y-auto)
49. [BUG-102: Giới Hạn Trang Cố Định (Hardcoded .slice(0, 8)) & Thiếu Điều Hướng Phân Trang Đơn Bán Hàng](#bug-102-giới-hạn-trang-cố-định-hardcoded-slice0-8--thiếu-điều-hướng-phân-trang-đơn-bán-hàng)
50. [BUG-103: Phiếu Xuất Bán Hàng (DO) Bị Kéo Nhầm Vào Báo Cáo Nhập Xuất Tồn Kho Thường Tín & Lệch Ảo Tồn Sổ Sách Do Bỏ Quên Điều Chuyển Kho](#bug-103-phiếu-xuất-bán-hàng-do-bị-kéo-nhầm-vào-báo-cáo-nhập-xuất-tồn-kho-thường-tín--lệch-ảo-tồn-sổ-sách-do-bỏ-quên-điều-chuyển-kho)
51. [BUG-104: Phân Quyền Miễn Xuất Hóa Đơn VAT Cho Đơn Hàng (Chỉ Kế Toán/Admin), Tách Riêng Doanh Thu & Bảo Toàn Đủ 100% VAT](#bug-104-phân-quyền-miễn-xuất-hóa-đơn-vat-cho-đơn-hàng-chỉ-kế-toánadmin-tách-riêng-doanh-thu--bảo-toàn-đủ-100-vat)
52. [BUG-105: Độ Trễ Trạng Thái Tờ Trình (Stale Cache Đa Container Vercel & Thiếu Realtime Khi Nhấn Trình/Duyệt)](#bug-105-độ-trễ-trạng-thái-tờ-trình-stale-cache-đa-container-vercel--thiếu-realtime-khi-nhấn-trìnhduyệt)
53. [BUG-106: Nhận Sai Quy Cách Thùng Khi Nhập Kho PO & Lỗi Tràn Layout Giao Diện Đơn Mua Hàng](#bug-106-nhận-sai-quy-cách-thùng-khi-nhập-kho-po--lỗi-tràn-layout-giao-diện-đơn-mua-hàng)
54. [BUG-107: Lỗi Tính Toán Báo Cáo Nhập Xuất Tồn (NXT), Lệch Sổ Kho & Tính Ảo Phiếu Nhập DRAFT](#bug-107-lỗi-tính-toán-báo-cáo-nhập-xuất-tồn-nxt-lệch-sổ-kho--tính-ảo-phiếu-nhập-draft)
55. [BUG-108: Lỗi Fetch Failed Khi Đẩy Hóa Đơn Nháp VNPT Trên Production Vercel](#bug-108-lỗi-fetch-failed-khi-đẩy-hóa-đơn-nháp-vnpt-trên-production-vercel)
56. [BUG-109: Trùng Lặp Nút Thao Tác Xuất Hóa Đơn & Xung Đột Phân Cấp Giao Diện Trong Drawer Đơn Hàng](#bug-109-trùng-lặp-nút-thao-tác-xuất-hóa-đơn--xung-đột-phân-cấp-giao-diện-trong-drawer-đơn-hàng)
57. [BUG-110: Vercel Deployment Bị Chặn Do Vượt Quá Giới Hạn Cron Jobs Gói Hobby](#bug-110-vercel-deployment-bị-chặn-do-vượt-quá-giới-hạn-cron-jobs-gói-hobby)
58. [BUG-111: Bảng Ma Trận & Giám Sát Check-in Thị Trường Hiển Thị Toàn Bộ Tài Khoản Thay Vì Chỉ Tài Khoản Sale](#bug-111-bảng-ma-trận--giám-sát-check-in-thị-trường-hiển-thị-toàn-bộ-tài-khoản-thay-vì-chỉ-tài-khoản-sale)
59. [BUG-112: Tải Màn Hình Check-in Thị Trường Chậm (5-8s) — SSR Over-fetching, Duplicate Client Waterfall & GPS Blocking](#bug-112-tải-màn-hình-check-in-thị-trường-chậm-5-8s--ssr-over-fetching-duplicate-client-waterfall--gps-blocking)
60. [BUG-113: Sai Lệch Giá Bán Buôn, Bán Lẻ & Cơ Chế Giá Đặc Biệt Vang Ý (Anselmi L10039 & Nhóm Vang Ý)](#bug-113-sai-lệch-giá-bán-buôn-bán-lẻ--cơ-chế-giá-đặc-biệt-vang-ý-anselmi-l10039--nhóm-vang-ý)
61. [BUG-114: Dropdown Chọn Sản Phẩm Bị Xổ Lên Trên Và Bị Che Khuất Bởi Hàng Phía Trên (Smart Auto-Flip vs Stacking Context Z-Index Inversion)](#bug-114-dropdown-chọn-sản-phẩm-bị-xổ-lên-trên-và-bị-che-khuất-bởi-hàng-phía-trên-smart-auto-flip-vs-stacking-context-z-index-inversion)
62. [BUG-115: CEO Dashboard — Lỗi Tính Khống Nợ Quá Hạn AR, Đứt Gãy Bộ Lọc Kỳ/Pháp Nhân & Thác Đổ Chi Phí Bị 0](#bug-115-ceo-dashboard--lỗi-tính-khống-nợ-quá-hạn-ar-đứt-gãy-bộ-lọc-kỳpháp-nhân--thác-đổ-chi-phí-bị-0)
63. [BUG-116: Toàn Hệ Thống — Audit Lỗi Đa Tầng (Linting React 19, Test Runner, Mocking Integrity, UX Accessibility & SEO Hierarchy)](#bug-116-toàn-hệ-thống--audit-lỗi-đa-tầng-linting-react-19-test-runner-mocking-integrity-ux-accessibility--seo-hierarchy)
64. [BUG-117: Khách Hàng (MDM/CRM) — Chặn Nhầm Trùng Lặp Mã Số Thuế & SĐT Khách Hàng Con](#bug-117-khách-hàng-mdmcrm--chặn-nhầm-trùng-lặp-mã-số-thuế--số-điện-thoại-khi-tạo-khách-hàng-con-hierarchy-parentsibling-sharing)
65. [BUG-118: Khách Hàng (MDM/CRM) — Lỗi UI/UX Responsive Form Khách Hàng Mobile](#bug-118-khách-hàng-mdmcrm--lỗi-uiux-responsive-form-tạo--chỉnh-sửa-khách-hàng-grid-squish-ios-safari-auto-zoom-accidental-dismissal--button-hover-bug)
66. [BUG-119: Kho Hàng (WMS) — Lỗi UI/UX Mobile (Bảng Chi Tiết Co Bóp, Mất Nút Bấm Footer, Auto-Zoom)](#bug-119-kho-hàng-wms--lỗi-uiux-trên-thiết-bị-di-động-bảng-chi-tiết-bị-co-bóp-drawer-mất-chân-trang-ios-safari-auto-zoom--thanh-điều-hướng-đáy-che-khuất)
67. [BUG-120: Điều Chuyển Kho & Cân Bằng Tồn — Lỗi Ẩn Toàn Bộ Dòng Hàng Chuyển Trên Mobile](#bug-120-điều-chuyển-kho--cân-bằng-tồn-transfers--replenishment--lỗi-ẩn-toàn-bộ-dòng-hàng-chuyển-trên-mobile--sm-bảng-đề-xuất-điều-chuyển-bị-co-bóp--cưỡng-bức-phóng-to-ios-safari)
68. [BUG-121: Finance & Dashboard — Biên Lợi Nhuận Gộp Âm Do Trùng Bút Toán Giá Vốn & Lệch Nguồn P&L](#bug-121-finance--dashboard--biên-lợi-nhuận-gộp-âm-do-trùng-lặp-bút-toán-giá-vốn-duplicate-cogs-journal-entries--lệch-nguồn-dữ-liệu-pl-matching-principle-mismatch)
69. [BUG-122: Delivery — Bấm Nút Chuyển Trạng Thái Lộ Trình Đồng Thời Mở Drawer E-POD](#bug-122-delivery--bấm-nút-chuyển-trạng-thái-lộ-trình-đồng-thời-mở-drawer-e-pod-event-bubbling)
70. [BUG-123: WMS Stock Count & Mobile Counter — Trùng Dòng Nhiều Lô, Trừ Hao Hụt Dở Dang & Vi Phạm Kiểm Kê Mù](#bug-123-wms-stock-count--mobile-counter--trùng-lặp-dòng-khi-kệ-có-nhiều-lô-trừ-hao-hụt-kho-dở-dang--vi-phạm-kiểm-kê-mù-blind-count-breach)
71. [BUG-124: Dashboard — Sập Trang 500 Khi Đăng Nhập Kế Toán Do Null Pointer yoyData.current & Thiếu Role Config](#bug-124-dashboard--lỗi-sập-trang-500-error--crash-khi-đăng-nhập-tài-khoản-kế-toán-do-null-pointer-yoydatacurrent--thiếu-đồng-bộ-role-dashboard-config)
72. [BUG-125: Sales Orders — Kế Toán Duyệt Đơn: Xác Nhận Khi Đổi Pháp Nhân & Đồng Bộ legalEntityId](#bug-125-sales-orders--quy-trình-kế-toán-duyệt-đơn-bắt-buộc-xác-nhận-khi-đổi-pháp-nhân-legal-entity-override-safeguard--đồng-bộ-legalentityid-trên-bảng-danh-sách-đơn)
73. [BUG-126: WMS — Audit Toàn Diện Kho: Lệch Sổ Sách vs On-hand, Đổi Lô Lỗi DO, Mất QR Auto-Confirm & Ngăn Trừ Kiểm Kê Âm](#bug-126-wms--audit-toàn-diện-kho-lệch-sổ-sách-vs-on-hand-đổi-lô-lỗi-do-mất-qr-auto-confirm--ngăn-trừ-kiểm-kê-âm)
74. [BUG-127: Khách Hàng (MDM) — Chuẩn Hóa 100% Khách Hàng HORECA Thuộc Mô Hình Cha-Con & Sinh Mã Khách Hàng Cha Dùng Tiền Tố Đầu Mã Thay Vì Hậu Tố -M](#bug-127-khách-hàng-mdm--chuẩn-hóa-100-khách-hàng-horeca-thuộc-mô-hình-cha-con--sinh-mã-khách-hàng-cha-dùng-tiền-tố-đầu-mã-thay-vì-hậu-tố--m)
75. [BUG-128: Tờ Trình Giá Đặc Biệt (Proposal) Không Hiển Thị Cho Các Cơ Sở Con / Công Ty Mẹ Khi Lên Đơn Bán Hàng & Báo Giá](#bug-128-tờ-trình-giá-đặc-biệt-proposal--customerpricerule-không-hiển-thị--áp-dụng-được-cho-các-cơ-sở-con--công-ty-mẹ-khi-lên-đơn-bán-hàng-so--báo-giá-quotation)
76. [BUG-129: Lỗi Upload Chứng Từ Scan (Hóa Đơn, UNC) Phân Hệ Đề Nghị Thanh Toán — Sai Tên Bucket R2, Thiếu Fallback Env & Vượt Giới Hạn Payload 4.5MB Serverless](#bug-129-lỗi-upload-chứng-từ-scan-hóa-đơn-unc-giấy-tờ-phân-hệ-đề-nghị-thanh-toán--ngân-sách--sai-tên-bucket-r2-thiếu-fallback-biến-môi-trường--vượt-giới-hạn-payload-45mb-serverless)
77. [BUG-130: Trải Nghiệm Lên Đơn & Sửa Đơn SO Trên Điện Thoại — Lỗi Auto-Zoom Viewport Khi Gõ Khách Hàng, Dropdown Đóng Sớm Khi Chạm Cảm Ứng & Nhập Số Lượng Khó Khăn](#bug-130-trải-nghiệm-lên-đơn--sửa-đơn-so-trên-điện-thoại--lỗi-auto-zoom-viewport-khi-gõ-khách-hàng-dropdown-đóng-sớm-khi-chạm-cảm-ứng--nhập-số-lượng-khó-khăn)
78. [BUG-131: Lỗi Truy Cập Web Báo Giá Công Khai — Middleware Chuyển Hướng Ảo Người Đã Đăng Nhập Về Dashboard, Chặn 401 API PDF Khách Chưa Đăng Nhập & Trải Nghiệm Mở Link Báo Giá](#bug-131-lỗi-truy-cập-web-báo-giá-công-khai--middleware-chuyển-hướng-ảo-người-đã-đăng-nhập-về-dashboard-chặn-401-api-pdf-khách-chưa-đăng-nhập--trải-nghiệm-mở-link-báo-giá)
79. [BUG-132: Lỗ Hổng Kiểm Soát Truy Cập RBAC (Broken Access Control) Đa Tầng: Thiếu Route Guards, Server Action Bỏ Quên Xác Thực Quyền, Tự Duyệt Trái Thẩm Quyền & Cache Stale Quyền Hạn](#bug-132-lỗ-hổng-kiểm-soát-truy-cập-rbac-broken-access-control-đa-tầng-thiếu-route-guards-server-action-bỏ-quên-xác-thực-quyền-tự-duyệt-trái-thẩm-quyền--cache-stale-quyền-hạn)
80. [BUG-133: Lỗ Hổng Kiểm Soát Truy Cập RBAC Bổ Sung](#bug-133-lỗ-hổng-kiểm-soát-truy-cập-rbac-broken-access-control-đa-tầng)
81. [BUG-134: Lỗi Giao Diện Tab & Trải Nghiệm Mobile Viewport Màn Hình Quản Lý Tem Rượu (/dashboard/stamps)](#bug-134-lỗi-giao-diện-tab--trải-nghiệm-mobile-viewport-màn-hình-quản-lý-tem-rượu-dashboardstamps--thanh-cuộn-ngang-thừa-vỡ-gạch-chân-tab--bổ-sung-phân-tem-tự-động-theo-đơn-po-nhận-về)
82. [BUG-135: Lỗi Tải Báo Cáo Tồn Kho & Nhịp Độ Bán Hàng Trên Vercel Production — dbPool.end() BeforeExit Freeze & Unhandled Server Action Exception](#bug-135-lỗi-tải-báo-cáo-tồn-kho--nhịp-độ-bán-hàng-trên-vercel-production--dbpoolend-beforeexit-freeze--unhandled-server-action-exception)
83. [BUG-136: Build Fail Trên Vercel — Non-Async Function & Object/Type Exports Trong File 'use server' (Turbopack Server Actions)](#bug-136-build-fail-trên-vercel--non-async-function--objecttype-exports-trong-file-use-server-turbopack-server-actions)
84. [BUG-137: Audit Toàn Diện UI/UX Toàn Hệ Thống — Skeleton Trắng-Trên-Trắng, Thiếu Header Title, Native Alert/Confirm, Class Dark Mode & Độ Tương Phản WCAG AA](#bug-137-audit-toàn-diện-uiux-toàn-hệ-thống--skeleton-trắng-trên-trắng-thiếu-header-title-native-alertconfirm-class-dark-mode--độ-tương-phản-wcag-aa)
85. [BUG-146: Vỡ Font / Lỗi Hiển Thị Tiếng Việt (Mojibake) Trong Modal Xem Trước Bản In (Print Preview) Đơn Bán Hàng CreateSODrawer](#bug-146-vỡ-font--lỗi-hiển-thị-tiếng-việt-mojibake-trong-modal-xem-trước-bản-in-print-preview-đơn-bán-hàng-createsodrawer)
86. [BUG-151: Vi Phạm Luật React Hooks (Early Return Trước Hook) & Export Non-Async Function Trong File 'use server'](#bug-151-vi-phạm-luật-react-hooks-early-return-trước-hook--export-non-async-function-trong-file-use-server)
87. [BUG-152: Thiếu Auth/RBAC Guards Trên AI Vault, API Routes, Server Actions Kho/Vận Hành & Lỗi Decimal Serialization](#bug-152-thiếu-authrbac-guards-trên-ai-vault-api-routes-server-actions-khovận-hành--lỗi-decimal-serialization)
88. [BUG-153: Duyệt SO Thiếu Chặn Kho Cấm Bán / Lệch Pháp Nhân & Lỗi parseVal Nhân 100 Giá Trị Thập Phân Ở Module Margin](#bug-153-duyệt-so-thiếu-chặn-kho-cấm-bán--lệch-pháp-nhân--lỗi-parseval-nhân-100-giá-trị-thập-phân-ở-module-margin)
89. [BUG-154: Sinh Mã Chứng Từ Bằng count() + 1 Gây Trùng Mã & Lỗi Chuỗi Lịch Sử JE-COGS-20266-* Che Khuất Mã Tuần Tự](#bug-154-sinh-mã-chứng-từ-bằng-count--1-gây-trùng-mã--lỗi-chuỗi-lịch-sử-je-cogs-20266--che-khuất-mã-tuần-tự)
90. [BUG-155: Rủi Ro XSS Khi Render HTML Chưa Lọc Trong MarkdownViewer](#bug-155-rủi-ro-xss-khi-render-html-chưa-lọc-trong-markdownviewer)
91. [BUG-156: Bản In Modal Bị Trắng Trang & Bị Cắt Bảng Do Quy Tắc @media print Trong globals.css](#bug-156-bản-in-modal-bị-trắng-trang--bị-cắt-bảng-do-quy-tắc-media-print-trong-globalscss)
92. [BUG-157: Lỗi UI/UX Toàn Hệ Thống — window.prompt, Vi Phạm Purple Ban, Tương Phản Nút #0891B2, Đa Thẻ H1, Hick's Law & Thiếu i18n Header](#bug-157-lỗi-uiux-toàn-hệ-thống--windowprompt-vi-phạm-purple-ban-tương-phản-nút-0891b2-đa-thẻ-h1-hicks-law--thiếu-i18n-header)
93. [BUG-158: Middleware Chuyển Hướng Nhầm /partner-login Của Đối Tác Ngoại Bộ Về Trang /login Nhân Viên](#bug-158-middleware-chuyển-hướng-nhầm-partner-login-của-đối-tác-ngoại-bộ-về-trang-login-nhân-viên)
94. [BUG-159: Lỗi React Hydration #418 Trên Production Do 138 Lời Gọi .toLocaleString() Không Chỉ Định Locale Trong 19 Client Components](#bug-159-lỗi-react-hydration-418-trên-production-do-138-lời-gọi-tolocalestring-không-chỉ-định-locale-trong-19-client-components)
95. [BUG-160: Sai Lệch Thuế VAT Kênh Bán Lẻ, Bỏ Sót orderDiscount, Kẹt ERR:13 Khi Đẩy Lại Nháp VNPT & Rủi Ro Thuế 8% Tên Tự Công Bố](#bug-160-sai-lệch-thuế-vat-kênh-bán-lẻ-bỏ-sót-orderdiscount-kẹt-err13-khi-đẩy-lại-nháp-vnpt--rủi-ro-thuế-8-tên-tự-công-bố)
96. [BUG-161: Audit Toàn Hệ Thống — Native Confirm/Prompt Còn Sót, Sinh Mã count()+1, Thiếu requireAuth() & Bare toLocaleString()](#bug-161-audit-toàn-hệ-thống--native-confirmprompt-còn-sót-sinh-mã-count1-thiếu-requireauth--bare-tolocalestring)
97. [BUG-162: Bản In Phiếu Xuất POSM Bị Trắng Trang 1/1 Do visibility:hidden + position:fixed Trong DashboardShell](#bug-162-bản-in-phiếu-xuất-posm-bị-trắng-trang-11-do-visibilityhidden--positionfixed-trong-dashboardshell)
98. [BUG-163: Phiếu Xuất Kho POSM Sai Tên Pháp Nhân Do Thiếu Commit actions-posm.ts/schema.prisma & Bản In Trắng Trang Trên Cốc Cốc/Chromium](#bug-163-phiếu-xuất-kho-posm-sai-tên-pháp-nhân-do-thiếu-commit-actions-posmtsschemaprisma--bản-in-trắng-trang-trên-cốc-cốcchromium)
99. [BUG-164: Production Stuck Trên Bản Cũ Vì vercel.json Thêm Cron Thứ 3 Dưới 1 Ngày (Tái Diễn BUG-110) & Route In POSM Độc Lập](#bug-164-production-stuck-trên-bản-cũ-vì-verceljson-thêm-cron-thứ-3-dưới-1-ngày-tái-diễn-bug-110--route-in-posm-độc-lập)

---

## BUG-001: Max Client Connections Reached

**Ngày:** 2026-03-05
**Severity:** 🔴 Critical — App không thể query DB

### Triệu chứng
```
prisma:error MaxClientsInSessionMode: max clients reached
Error [DriverAdapterError]: Max client connections reached
```

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **Supabase Free Tier** | Giới hạn ~15 concurrent DB connections |
| **Zombie processes** | `seed-extra.ts` chạy 2+ tiếng, giữ connections không release |
| **Nhiều processes cùng lúc** | Dev server (3 conn) + Seed script (3 conn) + Prisma CLI (2 conn) + Git hooks |
| **Double pooling** | `pg.Pool` (client-side) + PgBouncer (Supabase) = conflict |

### Cách fix

1. **Giảm pool size:** `pg.Pool({ max: 3 })` thay vì mặc định 10
2. **Thêm `allowExitOnIdle: true`** cho tất cả pool configs (db.ts + seed scripts)
3. **Chuyển sang Session Pooler** (port 5432) thay vì Transaction Pooler (port 6543) cho local dev
4. **Kill zombie processes** khi phát hiện chạy quá lâu

### Bài học

> ⚠️ **RULE 1: Không bao giờ chạy đồng thời dev server + seed script + prisma CLI.**
> Dừng dev server trước khi seed hoặc db push.

> ⚠️ **RULE 2: Kiểm tra zombie processes trước khi debug connection errors.**
> `Get-Process -Name "node" | Format-Table Id, CPU, StartTime`

> ⚠️ **RULE 3: Supabase Free Tier = max ~15 connections.**
> `pg.Pool({ max: 3 })` là an toàn. KHÔNG tăng lên 5+ khi dev local.

---

## BUG-002: Dashboard Navigation Chậm 2-5s

**Ngày:** 2026-03-05
**Severity:** 🟡 Performance — UX kém

### Triệu chứng
- Click sidebar → đứng hình 2-5 giây → page mới hiện
- Không có loading indicator
- Mỗi lần navigate đều query DB lại từ đầu

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **`force-dynamic` trên mọi page** | Buộc server render mỗi lần navigate, không cache |
| **Không có `loading.tsx`** | Không có skeleton → user thấy trang cũ đứng im |
| **Layout là Client Component** | `'use client'` trên layout → chặn streaming |
| **Không có server-side cache** | Mỗi page gọi 5-7 queries → 300-500ms mỗi lần |
| **Latency Supabase Singapore** | ~63ms/query round trip |

### Cách fix (4 tầng)

**Tầng 1 — Visual feedback (instant):**
- Thêm `NavigationProgress.tsx` — thanh progress bar
- Thêm `loading.tsx` cho 30+ sub-routes — skeleton shimmer

**Tầng 2 — Architecture (streaming):**
- Convert `layout.tsx` → Server Component
- Tách `DashboardShell.tsx` (Client Component cho sidebar state)
- Wrap children trong `<Suspense>` → page stream song song

**Tầng 3 — Client-side cache:**
- `next.config.ts`: `staleTimes: { dynamic: 30, static: 180 }`
- Trang đã xem trong 30s → hiện lại ngay từ browser cache

**Tầng 4 — Server-side cache (THỰC SỰ NHANH):**
- Tạo `src/lib/cache.ts` — in-memory Map cache với TTL
- Wrap tất cả READ functions trong `cached(key, fn, ttl)`
- Request thứ 2+ = **0ms DB** (trả từ server memory)
- Mutations gọi `revalidateCache(prefix)` để invalidate

### Cache TTL guidelines

| Loại data | TTL | Lý do |
|-----------|-----|-------|
| Dashboard stats, sales stats | 30s | Thay đổi khi có giao dịch mới |
| Financial reports (P&L, Cash, AR) | 60s | Thay đổi theo giao dịch |
| Chart data (monthly revenue) | 60s | Thay đổi chậm |
| Reference data (customers, reps) | 60-120s | Hiếm khi thay đổi |
| Heavy computation (slow stock) | 120s | Tính toán nặng, thay đổi rất chậm |

### Bài học

> ⚠️ **RULE 4: Mọi page trong `/dashboard/*` PHẢI có `loading.tsx`.**
> Nếu không có → user thấy đứng hình khi navigate.

> ⚠️ **RULE 5: Layout Server Component, interactive state → tách Client Component riêng.**
> Không đặt `'use client'` trên layout.tsx.

> ⚠️ **RULE 6: Mọi READ function nên wrap trong `cached()` từ `@/lib/cache`.**
> Pattern: `return cached('prefix:key', async () => { ... }, TTL_MS)`
> Mutations phải gọi `revalidateCache('prefix')`.

> ⚠️ **RULE 7: `staleTimes` trong next.config.ts là BẮT BUỘC.**
> Nó cache RSC payload trên browser. Không có = mỗi navigate đều server round-trip.

---

## BUG-003: PowerShell Encoding Phá File UTF-8

**Ngày:** 2026-03-05
**Severity:** 🟠 Medium — Code bị mojibake, build lỗi

### Triệu chứng
- File `.tsx` chứa tiếng Việt bị hiển thị sai: `Ä\u0090Æ¡n BÃ¡n HÃ ng` thay vì `Đơn Bán Hàng`
- Build fail do syntax error trong file bị corrupt
- `git diff` hiện binary changes

### Nguyên nhân gốc rễ

PowerShell `Set-Content` mặc định dùng **UTF-16LE** (BOM), không phải UTF-8.
Khi dùng PowerShell để sửa file code:
```powershell
# ❌ SAI — phá encoding
(Get-Content file.tsx) -replace 'old', 'new' | Set-Content file.tsx

# ✅ ĐÚNG — giữ UTF-8
$content = [System.IO.File]::ReadAllText('file.tsx')
$content = $content -replace 'old', 'new'
[System.IO.File]::WriteAllText('file.tsx', $content, [System.Text.Encoding]::UTF8)
```

### Cách fix
- Checkout file từ Git: `git checkout HEAD -- path/to/file.tsx`
- Hoặc dùng `[System.IO.File]::WriteAllText()` với `[System.Text.Encoding]::UTF8`

### Bài học

> ⚠️ **RULE 8: KHÔNG BAO GIỜ dùng `Set-Content` cho file code.**
> Luôn dùng `[System.IO.File]::WriteAllText($path, $content, [System.Text.Encoding]::UTF8)`
> Hoặc tốt hơn: dùng tool `replace_file_content` / `multi_replace_file_content`.

> ⚠️ **RULE 9: Sau khi sửa file bằng PowerShell, check encoding:**
> `Get-Content file.tsx | Select-Object -First 3` — nếu thấy ký tự lạ → file bị corrupt.

---

## BUG-004: Build Fail — Prerender Exhausts DB Pool

**Ngày:** 2026-03-05 → **Cập nhật:** 2026-03-06
**Severity:** 🟠 Medium — Production build không thành công

### Triệu chứng
```
Error occurred prerendering page "/dashboard/allocation"
MaxClientsInSessionMode: max clients reached
Next.js build worker exited with code: 1
```

### Nguyên nhân gốc rễ

`export const revalidate = 30` khiến Next.js **prerender tất cả 30+ pages cùng lúc** khi build.
Mỗi page gọi 5-7 DB queries → 150+ concurrent queries → vượt giới hạn Session mode (port 5432).

### Cách fix (Cập nhật 06/03)

Chuyển DATABASE_URL sang **Transaction mode (port 6543 + pgBouncer)**:
```env
# ✅ ĐÚNG — pgBouncer multiplex connections
DATABASE_URL=postgresql://...@pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require

# ❌ SAI — Session mode giới hạn connections
DATABASE_URL=postgresql://...@pooler.supabase.com:5432/postgres?sslmode=require
```

Kết hợp ISR + stagger revalidation (30/45/60/90s) để không tất cả pages cùng revalidate.

### Bài học

> ⚠️ **RULE 10: Vercel PHẢI dùng Transaction Pooler (port 6543 + pgBouncer).**
> Session mode (port 5432) giới hạn ~15 connections → exhausts khi ISR prerender.
> Transaction mode multiplex được 100+ concurrent queries qua ít connections thực.

> ⚠️ **RULE 11: Luôn test `npx next build` sau khi thay đổi page config.**
> Build fail = deploy fail. Check exit code 0 trước khi push.

---

## BUG-005: Build Fail — Non-Async Export in 'use server' File

**Ngày:** 2026-03-06
**Severity:** 🟠 Medium — Vercel build fail, deploy blocked

### Triệu chứng
```
Error: Turbopack build failed with 1 errors:
./wine-erp/src/app/dashboard/actions.ts:760:17
Server Actions must be async functions.
```

### Nguyên nhân gốc rễ

File `actions.ts` có `'use server'` directive. Next.js 16 (Turbopack) yêu cầu **tất cả exported functions** trong file `'use server'` phải là `async`.

`getRealtimeChannels()` là sync function (return trực tiếp `RealtimeChannelConfig[]`, không cần await) nhưng vẫn **bắt buộc** phải khai báo `async` khi export từ server action file.

```typescript
// ❌ SAI — build fail
export function getRealtimeChannels(roles: string[]): RealtimeChannelConfig[] { ... }

// ✅ ĐÚNG
export async function getRealtimeChannels(roles: string[]): Promise<RealtimeChannelConfig[]> { ... }
```

### Cách fix

Thêm `async` keyword và đổi return type thành `Promise<RealtimeChannelConfig[]>`.

### Bài học

> ⚠️ **RULE 12: Mọi exported function trong file `'use server'` PHẢI là `async`.**
> Kể cả function không cần await — Next.js enforce rule này lúc build.
> Nếu function không cần server, tách ra file riêng không có `'use server'` directive.

---

## BUG-006: MaxClientsInSessionMode on Vercel Runtime

**Ngày:** 2026-03-06
**Severity:** 🔴 Critical — App trả 500 error khi user navigate

### Triệu chứng
```
prisma:error MaxClientsInSessionMode: max clients reached
Error [DriverAdapterError]: MaxClientsInSessionMode
page: '/dashboard/allocation'
```

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **ISR + SWR cùng lúc** | ISR revalidation + SWR background refresh tạo nhiều concurrent queries |
| **Session mode (port 5432)** | Supabase giới hạn connections per client, không multiplex |
| **30 pages cùng revalidate** | "Thundering herd" — tất cả pages hết cache cùng lúc |
| **Thiếu dedup guard** | Nhiều request cho cùng cache key → nhiều DB connections song song |

### Cách fix (4 lớp)

1. **Chuyển Transaction mode (port 6543 + pgBouncer)** — multiplex connections hiệu quả
2. **Thêm SWR dedup guard** — `pendingRefreshes` Set ngăn nhiều background refresh cùng key
3. **Stagger ISR revalidation** — core=30s, frequent=45s, normal=60s, rare=90s
4. **Cache Prisma singleton** — `globalForPrisma.prisma = prisma` cả dev + prod

### Bài học

> ⚠️ **RULE 13: SWR background refresh PHẢI có dedup guard.**
> Dùng `Set<string>` để track pending refreshes — chỉ 1 refresh per key tại mỗi thời điểm.

> ⚠️ **RULE 14: ISR revalidation intervals phải STAGGER.**
> Không set cùng 1 giá trị cho tất cả pages → thundering herd pattern.
> Group pages theo tần suất sử dụng: 30/45/60/90 giây.

---

## BUG-007: Stat Cards Tính Sai — Chỉ Đếm Page Hiện Tại

**Ngày:** 2026-03-07
**Severity:** 🟠 Medium — Dữ liệu thống kê hiển thị sai

### Triệu chứng
- Trang Sản Phẩm: "Đang kinh doanh" hiện **20** thay vì **112**, "Hết hàng" hiện **20** thay vì **103**
- Trang Khách Hàng: "Hạn mức cao" chỉ đếm 25 KH trên page, "Tổng hạn mức" chỉ cộng 25 records
- Trang NCC: "Quốc gia" chỉ đếm unique countries từ 25 NCC trên page 1

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **Client-side computation từ paginated data** | Stat cards trong `*Client.tsx` dùng `rows.filter(...)` và `rows.reduce(...)` |
| **`rows` chỉ chứa 20-25 records** | Server trả paginated data (`skip/take`), không phải toàn bộ DB |
| **Pattern lặp lại ở 3 modules** | Products, Customers, Suppliers — cùng sai |
| **Không ai nhận ra khi data ít** | Khi tổng < pageSize, stats "tình cờ" đúng → bug ẩn |

### Cách fix

**Pattern thống nhất cho cả 3 modules:**

1. **Tạo `get{Module}Stats()` server action** trong `actions.ts`:
   - `prisma.{model}.count()` cho tổng / active / conditions
   - `prisma.{model}.aggregate()` cho sum / avg
   - `prisma.{model}.groupBy()` cho phân nhóm
   - Wrap trong `cached('prefix:stats', fn, 30_000)` để tối ưu performance

2. **Update `page.tsx`** — fetch stats song song với rows:
   ```typescript
   const [{ rows, total }, stats] = await Promise.all([
       getProducts({ page: 1, pageSize: 20 }),
       getProductStats(),  // <-- aggregated from DB
   ])
   return <ProductsClient initialRows={rows} initialTotal={total} stats={stats} />
   ```

3. **Update `*Client.tsx`** — nhận `stats` prop, bỏ `rows.filter(...)`:
   ```diff
   - const activeCount = rows.filter(r => r.status === 'ACTIVE').length
   + // Use stats from server (counts ALL products, not just current page)
   ```

### Files đã sửa

| File | Thay đổi |
|------|----------|
| `products/actions.ts` | + `getProductStats()` |
| `products/page.tsx` | Fetch `getProductStats()` parallel |
| `products/ProductsClient.tsx` | Dùng `stats` prop |
| `customers/actions.ts` | + `getCustomerStats()` |
| `customers/page.tsx` | Fetch `getCustomerStats()` parallel |
| `customers/CustomersClient.tsx` | Dùng `stats` prop |
| `suppliers/actions.ts` | + `getSupplierStats()` |
| `suppliers/page.tsx` | Fetch `getSupplierStats()` parallel |
| `suppliers/SuppliersClient.tsx` | Dùng `stats` prop |

### Bài học

> ⚠️ **RULE 15: KHÔNG BAO GIỜ tính stats từ `rows` (paginated data) trên client.**
> Stats PHẢI được aggregate từ DB bằng server action (`count()`, `aggregate()`, `groupBy()`).
> Khi data < pageSize, bug sẽ ẩn → chỉ lộ khi dữ liệu tăng lên.
> **Pattern:** `page.tsx` fetch `getXxxStats()` → pass `stats` prop → client hiển thị.

> ⚠️ **RULE 16: Khi tạo module mới có stat cards, LUÔN tạo `get{Module}Stats()` từ đầu.**
> Tham khảo `getProductStats()`, `getCustomerStats()`, `getSupplierStats()` làm template.

---

## Template cho Bug mới

```markdown
## BUG-XXX: [Tiêu đề ngắn]

**Ngày:** YYYY-MM-DD
**Severity:** 🔴 Critical / 🟠 Medium / 🟡 Low

### Triệu chứng
[Mô tả lỗi user thấy]

### Nguyên nhân gốc rễ
[Phân tích WHY — không chỉ WHAT]

### Cách fix
[Các bước đã thực hiện]

### Bài học
> ⚠️ **RULE N: [Quy tắc rút ra]**
```

---

| 22 | **KHÔNG khởi tạo SDK ở module-level nếu env var có thể missing** | SDK Init |

---

## BUG-008: Git Commit Message Dài Gây Treo Terminal

**Ngày:** 2026-03-07
**Severity:** 🟡 Medium — Không ảnh hưởng logic, nhưng phí thời gian

### Triệu chứng
```
git commit -m "feat: very long message with multi-line body..." → Treo vô hạn
```

### Nguyên nhân
- Windows PowerShell xử lý chuỗi dài trong `-m` kém
- Multi-line commit message qua `-m` gây parse error trên OneDrive path spaces
- Terminal timeout khi đợi git response

### Cách fix
```bash
# ❌ SAI — message dài, multi-line
git commit -m "feat: implement file storage — ImgBB for images + Supabase Storage for documents

- Add src/lib/imgbb.ts — ImgBB upload service
- Add src/lib/supabase-storage.ts — Supabase Storage
- Add ImageUploader component
- Add DocumentUploader component"

# ✅ ĐÚNG — ngắn gọn, < 72 ký tự
git commit -m "feat: add Media Library page + Marketing sidebar"
```

### Quy tắc Git Commit
| Quy tắc | Ví dụ |
|---------|-------|
| Prefix: `feat:`, `fix:`, `docs:`, `refactor:` | `feat: add media library` |
| Max 72 ký tự | Không vượt quá |
| Không dùng body (`-m` chỉ 1 dòng) | Thêm body qua PR description |
| Ngôn ngữ: English | Nhất quán |

### Bài học
> **Git commit = tweet, không phải essay.** Chi tiết để trong PR description hoặc docs.

---

## BUG-009: Build Fail — Many-to-Many Relation Query Sai

**Ngày:** 2026-03-07
**Severity:** 🟠 Medium — Vercel build fail

### Triệu chứng
```
Type error: Object literal may only specify known properties, but 'role' does not 
exist in type 'UserWhereInput'. Did you mean to write 'roles'?
```

### Nguyên nhân gốc rễ

User model dùng **many-to-many** relationship với Role qua pivot table `UserRole`:
```prisma
model User {
  roles UserRole[]   // ← Đây là relation, KHÔNG phải field trực tiếp
}

model UserRole {
  user  User   @relation(fields: [userId], references: [id])
  role  Role   @relation(fields: [roleId], references: [id])
}

model Role {
  name String
}
```

Query sai:
```typescript
// ❌ SAI — `role` không tồn tại trên User
prisma.user.findMany({ where: { role: { in: ['ADMIN', 'SALES_REP'] } } })

// ✅ ĐÚNG — navigate qua pivot table
prisma.user.findMany({
    where: {
        roles: { some: { role: { name: { in: ['ADMIN', 'SALES_REP'] } } } }
    }
})
```

### Bài học

> ⚠️ **RULE 19: Many-to-many relation phải query qua `{ some: { pivot: { field: ... } } }`.**
> LUÔN check Prisma schema trước khi viết where clause.
> `User.roles` → `UserRole[]` → phải dùng `roles: { some: { role: { name: ... } } }`.

---

## BUG-010: Quotation Drawer Infinite Loading — Prisma Decimal Serialization

**Ngày:** 2026-03-08
**Severity:** 🔴 Critical — Drawer không load, UX bị chặn hoàn toàn

### Triệu chứng
- Click mở drawer Chi Tiết Báo Giá → loading spinner vô hạn
- Console: "Decimal objects are not supported" (dev) hoặc "QT: undefined" (prod)

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **Prisma Decimal type** | `totalAmount`, `orderDiscount`, `qtyOrdered`, `unitPrice`, `lineDiscountPct` là `Decimal` |
| **Next.js serialization** | Server Actions → Client Components chỉ chấp nhận plain objects |
| **`...raw` spread không đủ** | Prisma model instances chứa non-enumerable internal properties |
| **Thiếu try-catch** | `openDetail()` không catch → `setDetailLoading(false)` không chạy |

### Cách fix

```typescript
// ✅ ĐÚNG — JSON serialize rồi convert Decimal fields
const plain = JSON.parse(JSON.stringify(raw))
plain.totalAmount = Number(raw.totalAmount)
return { success: true, data: plain }

// ❌ SAI — Prisma instance spread vẫn chứa Decimal
return { ...raw, totalAmount: Number(raw.totalAmount) }
```

### Bài học

> ⚠️ **RULE 20: Server Actions trả Prisma data PHẢI serialize bằng `JSON.parse(JSON.stringify())`.**
> `{...raw}` không đủ — Prisma objects chứa internal metadata không serializable.

> ⚠️ **RULE 21: Server Actions nên return `{ success, data/error }` thay vì throw.**
> Vercel production redact error messages. Structured response cho phép hiển thị lỗi cụ thể.

---

## BUG-011: Vercel Production Crash — Module-Level SDK Init Without API Key

**Ngày:** 2026-03-08
**Severity:** 🔴 Critical — Node.js exit 128, toàn bộ page crash

### Triệu chứng
```
Error: Missing API key. Pass it to the constructor `new Resend("re_123")`
Node.js process exited with exit status: 128
```

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **Module-level init** | `const resend = new Resend(process.env.RESEND_API_KEY)` chạy khi module evaluate |
| **Constructor throws** | Resend throw Error nếu API key là `undefined` |
| **Fatal crash** | Module evaluation error → kill toàn bộ Node.js process |
| **Env var missing trên Vercel** | `.env.local` có key locally, nhưng Vercel chưa set |

### Cách fix

```typescript
// ❌ SAI — Crash khi key missing
const resend = new Resend(process.env.RESEND_API_KEY)

// ✅ ĐÚNG — Lazy init
let _resend: Resend | null = null
function getResend() {
    if (!_resend && process.env.RESEND_API_KEY) {
        _resend = new Resend(process.env.RESEND_API_KEY)
    }
    return _resend
}
```

### Bài học

> ⚠️ **RULE 22: KHÔNG BAO GIỜ khởi tạo SDK ở module-level nếu env var có thể missing.**
> Constructor throw = crash toàn bộ process. Dùng lazy init.
> Áp dụng cho: Resend, Stripe, Twilio, SendGrid, và mọi third-party SDK.

---

## BUG-012: Unauthenticated Server Actions — Data Mutation Without Auth Check

**Ngày:** 2026-03-08
**Severity:** 🔴 Critical — Bảo mật

### Triệu chứng
- Server Actions (create, update, delete) không kiểm tra user session
- Bất kỳ ai gửi POST request đến endpoint cũng có thể tạo/sửa/xóa dữ liệu
- Phát hiện trong deep audit: 30+ mutation functions thiếu auth guard

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **Không có auth middleware** | Next.js App Router không auto-verify session cho Server Actions |
| **Copy-paste pattern** | Mọi module đều copy cùng pattern: `try { ... } catch` mà không thêm auth |
| **Giả định sai** | Nghĩ rằng Supabase Auth middleware đã bảo vệ mọi route |

### Cách fix

```typescript
// src/lib/session.ts — Tạo auth guard helper
export async function requireAuth(): Promise<SessionUser> {
    const user = await getCurrentUser()
    if (!user) throw new Error('Bạn chưa đăng nhập.')
    return user
}

// Áp dụng ở đầu mỗi mutation:
export async function createSalesOrder(input: SOCreateInput) {
    try {
        await requireAuth()  // ← Thêm dòng này
        // ... business logic
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}
```

### Files đã sửa
- `src/lib/session.ts` — thêm `requireAuth()`, `requirePermission()`
- 5 module actions: sales, procurement, suppliers, customers, products

### Bài học

> ⚠️ **RULE 23: MỌI mutation Server Action PHẢI gọi `await requireAuth()` ở đầu try block.**
> Pattern: `throw` → caught by `try/catch` → `return { success: false, error }`.
> Không bao giờ dùng Supabase Auth middleware thay thế cho application-level auth.

---

## BUG-013: Prisma Decimal Serialization Across All Modules

**Ngày:** 2026-03-08
**Severity:** 🟠 Medium — Gây crash khi truyền data Server→Client

### Triệu chứng
- Nhiều trang crash khi render do `Decimal` objects không serializable
- Chỉ xảy ra với models có Decimal fields: `unitPrice`, `qtyOrdered`, `totalAmount`, etc.
- Lỗi first thấy ở Quotation drawer (BUG-010), nhưng pattern tồn tại ở 30+ functions

### Nguyên nhân gốc rễ

`return prisma.model.findMany(...)` trả raw Prisma objects chứa `Decimal` instances.
Next.js không thể serialize `Decimal` → crash hoặc data loss.

### Cách fix — Centralized Utility

```typescript
// src/lib/serialize.ts
export function serialize<T>(data: T): T {
    return JSON.parse(JSON.stringify(data, (_, value) =>
        typeof value === 'bigint' ? value.toString() : value
    ))
}

// Usage pattern:
export async function getStockLots() {
    const raw = await prisma.stockLot.findMany({ ... })
    return serialize(raw)    // ← Safe for Server→Client
}
```

### Files đã sửa (10 files, 15+ functions)

| Module | Functions |
|--------|-----------|
| sales | `getSalesOrderDetail`, `getSalesOrderDetailWithMargin` |
| warehouse | `getPOsForReceiving`, `getSOsForDelivery`, `getStockCountSessions`, `getQuarantinedLots` |
| finance | `getAccountingPeriods` |
| returns | `getSOOptionsForReturn`, `getSOLinesForReturn` |
| contracts | `getContractAmendments`, `getContractDocuments` |
| tax | `getProductPriceHistory` |
| settings | `getPermissions`, `getApprovalTemplates` |
| agency | `getActiveShipments` |
| stamps | `getStampPurchases` |

### Bài học

> ⚠️ **RULE 24: Tất cả `return prisma.*` trong server actions PHẢI wrap trong `serialize()`.**
> Import `serialize` từ `@/lib/serialize`. Pattern:
> ```typescript
> const raw = await prisma.model.findMany({...})
> return serialize(raw)
> ```

> ⚠️ **RULE 25: Khi functions đã `.map()` với `Number()` conversion, KHÔNG cần serialize thêm.**
> Ví dụ: `getContracts()` đã có `value: Number(c.value)` → OK.
> Chỉ cần serialize khi return raw Prisma objects trực tiếp.

---

## Quick Reference — All Rules (Updated)

| # | Rule | Context |
|---|------|---------| 
| 1 | Không chạy đồng thời dev + seed + prisma CLI | Connection pool |
| 2 | Check zombie processes trước khi debug | Connection pool |
| 3 | `pg.Pool({ max: 5 })` + pgBouncer (port 6543) | Connection pool |
| 4 | Mọi `/dashboard/*` PHẢI có `loading.tsx` | Navigation UX |
| 5 | Layout = Server Component, state = tách Client | Architecture |
| 6 | READ functions → `cached()` từ `@/lib/cache` | Performance |
| 7 | `staleTimes` trong next.config.ts là bắt buộc | Performance |
| 8 | Không dùng `Set-Content`, dùng `WriteAllText` UTF-8 | Encoding |
| 9 | Check encoding sau khi sửa file bằng PowerShell | Encoding |
| 10 | Vercel PHẢI dùng Transaction Pooler (6543+pgBouncer) | Connection pool |
| 11 | Test `npx next build` sau thay đổi page config | Build |
| 12 | Mọi export trong `'use server'` file PHẢI là `async` | Server Actions |
| 13 | SWR background refresh phải có dedup guard | Performance |
| 14 | ISR revalidation intervals phải stagger (30/45/60/90s) | Performance |
| 15 | Stat cards KHÔNG tính từ `rows` — dùng `get{Module}Stats()` | Data Accuracy |
| 16 | Module mới có stat cards → tạo `get{Module}Stats()` từ đầu | Data Accuracy |
| 17 | **Git commit message NGẮN GỌN** (< 72 chars), không dùng body dài | Git Workflow |
| 18 | Enum values PHẢI khớp Prisma schema (check trước khi dùng) | Schema |
| 19 | **Many-to-many relation phải query qua pivot table** | Prisma Query |
| 20 | **Server Actions trả Prisma data PHẢI serialize bằng `serialize()` từ `@/lib/serialize`** | Serialization |
| 21 | **Server Actions nên return `{ success, data/error }` thay vì throw** | Error Handling |
| 22 | **KHÔNG khởi tạo SDK ở module-level nếu env var có thể missing** | SDK Init |
| 23 | **MỌI mutation Server Action PHẢI gọi `await requireAuth()`** | Security |
| 24 | **`return prisma.*` PHẢI wrap trong `serialize()`** | Serialization |
| 25 | **Functions có `.map()` + `Number()` conversion thì KHÔNG cần serialize thêm** | Serialization |
| 26 | **Zod validation schema import → PHẢI gọi `parseOrThrow()` trước mutation** | Input Validation |
| 27 | **Mọi mutation tạo giao dịch PHẢI check closed period qua `getOrCreatePeriod()`** | Accounting Integrity |
| 28 | **Enum/status keys trong UI PHẢI khớp Prisma schema — test bằng grep trước khi dùng** | Schema Consistency |
| 29 | **Mọi action file READ function PHẢI wrap trong `cached()` — `grep 'from.*cache'` để verify** | Performance |
| 30 | **Tạo module mới → PHẢI tạo `loading.tsx` cùng lúc (skeleton shimmer)** | Performance UX |
| 31 | **KHÔNG đặt `force-dynamic` trên layout — chỉ đặt trên page nếu cần** | Router Cache |
| 32 | `staleTimes.dynamic` trong next.config PHẢI ≥ 60s cho dashboard | Router Cache |
| 33 | **Interactive elements (location blocks, zone labels) PHẢI có `pointerEvents: 'none'` khi drawing tool active** | Canvas Interaction |
| 34 | **Keyboard handlers cho canvas đặt ở `useEffect` global, KHÔNG trong `sr-only` div** | Event Handling |
| 35 | **Hạn chế gọi nhiều Server Actions song song trên Client Component cùng lúc** | Server Actions |
| 36 | **Luôn ưu tiên pre-fetch dữ liệu trong Server Component trước khi truyền xuống Client** | SSR/RSC |
| 37 | **Tối ưu hóa SQL Count không lạm dụng JOIN dư thừa** | Database Query |
| 38 | **Tách biệt cache invalidation dữ liệu danh sách động và metadata dropdowns tĩnh** | Caching |
| 39 | **Dùng React hook (isMobile) để kết xuất giao diện di động hoặc máy tính có điều kiện thay vì CSS display hidden** | DOM Rendering |
| 40 | **Tránh nghẽn hàng đợi kết nối DB trên Serverless bằng cách trì hoãn (lazy-load) dữ liệu phi trọng yếu** | Connection Queue |

---

## BUG-014: Finance Module — 6 lỗi Critical (Validation, Accounting Integrity, Data Sync)

**Ngày:** 2026-03-09
**Severity:** 🔴 Critical — Vi phạm nguyên tắc kế toán + Input validation bypass

### Triệu chứng

1. AR payment amount có thể âm hoặc rỗng (không có validation)
2. `paidAmount` trên `ARInvoice` luôn = 0 → AR Aging + Balance Sheet tính sai số outstanding
3. Ghi chứng từ vào tháng đã đóng không bị chặn
4. Badge trạng thái "Chưa Thu" hiển thị blank cho invoice mới
5. Thanh toán NCC không sinh bút toán kế toán
6. `idSchema = z.string().uuid()` reject tất cả Prisma `cuid()` IDs

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **Zod import nhưng không dùng** | `parseOrThrow(ARPaymentCreateSchema,...)` import dòng 7 nhưng 3/4 mutations không gọi |
| **`recordARPayment` thiếu `paidAmount`** | `prisma.aRInvoice.update({ data: { status } })` — chỉ update status, quên paidAmount |
| **`recordARPayment/recordAPPayment` bypass period check** | Không gọi `getOrCreatePeriod()` (có closed check built-in) |
| **`ISSUED` ≠ `UNPAID`** | UI map key `ISSUED` nhưng DB enum là `UNPAID` → lookup trả `undefined` |
| **Thiếu AP Payment journal** | 6/7 events có auto journal, riêng AP Payment bỏ sót |
| **`idSchema` dùng `.uuid()`** | Prisma `cuid()` format là `clxyz...` — không phải UUID format |

### Cách fix

| # | File | Fix |
|---|------|-----|
| 1 | `actions.ts` | Thêm `parseOrThrow()` cho `recordARPayment`, `recordAPPayment`, `createExpense`, `writeOffBadDebt` |
| 2 | `actions.ts` | `recordARPayment`: thêm `paidAmount: totalPaid` vào update data |
| 3 | `actions.ts` | Thêm `await getOrCreatePeriod(...)` cho `recordARPayment`, `recordAPPayment` |
| 4 | `FinanceClient.tsx` | Đổi key `ISSUED` → `UNPAID` |
| 5 | `actions.ts` | Thêm `generateAPPaymentJournal()` — DR 331 / CR 112 |
| 6 | `validations.ts` | `idSchema` đổi từ `.uuid()` → `.min(1)` |

### Bài học

> ⚠️ **RULE 26: Import validation schema → PHẢI gọi `parseOrThrow()` trước mutation.**
> Grep `import.*parseOrThrow` rồi grep `parseOrThrow(` để đảm bảo không import xong quên dùng.

> ⚠️ **RULE 27: Mọi mutation tạo giao dịch tài chính PHẢI gọi `getOrCreatePeriod()`.**
> Hàm có guard `isClosed` built-in. Không gọi = bypass accounting integrity.

> ⚠️ **RULE 28: UI status keys PHẢI match Prisma enum values exactly.**
> Grep `enum XxxStatus` trong schema.prisma → so sánh với UI map keys.

---

## BUG-015: Toàn Hệ Thống Chậm — 11 Action Files Thiếu Cache + 3 Pages Thiếu loading.tsx

**Ngày:** 2026-03-09
**Severity:** 🟠 Medium — Performance degradation system-wide

### Triệu chứng
- Trang product mất ~2s mới load xong
- Tất cả các trang đều phản hồi chậm khi navigate
- User cảm nhận hệ thống bị "đơ" khi nhấn sidebar

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **11/40 action files thiếu cache** | `proposals`, `qr-codes`, `tax`, `price-list`, `shipment-actions`, `approval-matrix` + 4 AI files (không cần cache) |
| **3/39 pages thiếu `loading.tsx`** | `audit-log`, `proposals`, `settings/approval-matrix` |
| **Query chưa tối ưu** | `getProductStats()` dùng `findMany` rồi JS filter thay vì `count()` subquery |
| **Audit log load heavy JSON** | `oldValue`/`newValue` là JSON lớn, load cả trong danh sách |

### Cách fix

**Audit toàn bộ 40 action files:**
1. Grep `from '@/lib/cache'` → tìm 29/40 files đã có → 11 files thiếu
2. Thêm `cached()` cho 7 files còn thiếu (trừ 4 AI/external API files)
3. Thêm 3 `loading.tsx` skeleton files
4. Optimize `getProductStats()`: `findMany().filter()` → `count()` subquery (10x faster)
5. Optimize `audit-log`: exclude JSON columns + lazy load `getAuditLogDetail()`

**Files đã sửa (15 files):**

| Module | Fix |
|--------|-----|
| `products/actions.ts` | Cache 7 functions + optimize getProductStats |
| `audit-log/actions.ts` | Cache all + lazy load JSON |
| `market-price/actions.ts` | Cache 3 functions |
| `declarations/actions.ts` | Cache 2 functions |
| `costing/actions.ts` | Cache getCostingProducts |
| `agency/actions.ts` | Cache 2 functions |
| `proposals/actions.ts` | Cache 3 functions |
| `qr-codes/actions.ts` | Cache 2 functions |
| `tax/actions.ts` | Cache 2 functions (60s TTL — rarely change) |
| `price-list/actions.ts` | Cache 2 functions |
| `procurement/shipment-actions.ts` | Cache getShipments |
| `settings/approval-matrix/actions.ts` | Cache + rewrite (120s TTL — config data) |
| 3 × `loading.tsx` | audit-log, proposals, approval-matrix |

**Kết quả cuối cùng:**

| Metric | Trước | Sau |
|--------|-------|-----|
| Action files có `cached()` | 29/40 (72.5%) | 36/40 (90%) |
| Pages có `loading.tsx` | 36/39 (92%) | 39/39 (100%) |
| Warm cache navigation | ~2s | < 50ms |
| Cold start | ~2s | ~500ms |

### Bài học

> ⚠️ **RULE 29: Mọi action file READ function PHẢI wrap trong `cached()`.**
> Kiểm tra coverage bằng: `grep -rn "from '@/lib/cache'" src/app/dashboard/ --include="*actions.ts" | wc -l`
> So sánh với tổng: `find src/app/dashboard/ -name "*actions.ts" | wc -l`

> ⚠️ **RULE 30: Tạo module/page mới → PHẢI tạo `loading.tsx` cùng lúc.**
> Pattern: Copy từ page gần nhất. Không có loading.tsx = user thấy màn hình đứng hình.

---

## BUG-016: force-dynamic Trên Layout Giết Router Cache

**Ngày:** 2026-03-09
**Severity:** 🔴 Critical — Vô hiệu hóa toàn bộ Router Cache

### Triệu chứng
- Dù đã thêm `cached()` cho 36/40 action files, trang vẫn chậm ~2s khi navigate
- Click sidebar → luôn thấy loading skeleton → đợi server xử lý
- Quay lại trang đã xem: vẫn chậm y hệt lần đầu (không có cache client-side)

### Nguyên nhân gốc rễ

```typescript
// ❌ dashboard/layout.tsx — dòng này GIẾT toàn bộ Router Cache
export const dynamic = 'force-dynamic'
```

**Khi `force-dynamic` đặt ở layout:**
- Next.js bỏ qua `staleTimes.dynamic` config trong next.config.ts
- Router Cache (client-side) bị vô hiệu hóa cho TẤT CẢ child pages
- Mỗi lần click sidebar = full round-trip server MỚI, kể cả trang đã xem trước đó
- `staleTimes: { dynamic: 30 }` = vô nghĩa khi layout có force-dynamic

### Cách fix

1. **Xóa `export const dynamic = 'force-dynamic'` khỏi `dashboard/layout.tsx`**
2. Pages tự detect dynamic nhờ gọi `cookies()`/`getCurrentUser()` — KHÔNG cần explicit
3. Tăng `staleTimes.dynamic: 30 → 120` (2 phút cache client)
4. Sidebar prefetch ALL links (staggered) thay vì chỉ adjacent

### Kết quả

| Metric | Trước | Sau |
|--------|-------|-----|
| Trang đã xem (revisit) | ~2s (full round-trip) | **~0ms** (instant from cache) |
| Router Cache | ❌ Bị bypass | ✅ Active 120s |
| Prefetch sidebar | 2-3 tabs adjacent | ALL 34 links staggered |

### Bài học

> ⚠️ **RULE 31: KHÔNG BAO GIỜ đặt `force-dynamic` trên layout.tsx.**
> Layout-level `force-dynamic` = giết Router Cache cho TOÀN BỘ child pages.
> Nếu cần dynamic: để Next.js tự detect qua `cookies()`/`headers()` calls.

> ⚠️ **RULE 32: `staleTimes.dynamic` trong next.config PHẢI ≥ 60s cho dashboard.**
> Giá trị khuyến nghị: 120s. Dashboard data thay đổi theo phút, không theo giây.

---

## BUG-017: Floor Plan Drawing Tools Bị Chặn — pointerEvents + ESC + Pan

**Ngày:** 2026-03-10
**Severity:** 🟠 Medium — Drawing tools không hoạt động, UX bị block
**Commit:** `e0b0362`

### Triệu chứng
- Chọn tool "Tường" hoặc "Cửa" → click trên canvas → **không drawing gì**
- Phím ESC không hủy vẽ tường
- Không thể pan canvas khi đang ở edit mode (ngoài middle-click)
- `getWarehouseLayoutConfig()` throw 500 nếu DB lỗi

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **Location blocks chặn click** | Mỗi location block gọi `e.stopPropagation()` bất kể tool nào → event không reach canvas handler |
| **Zone labels chặn click** | Zone wrapper div (z-index 2) chưa có `pointerEvents: 'none'` → chặn wall/door tool |
| **ESC trong sr-only div** | Keyboard handler nằm trong `<div className="sr-only">` — element **không bao giờ có focus** → event không capture |
| **Thiếu pan UX** | Edit mode chỉ có middle-click pan — không tự nhiên như Figma |
| **Thiếu try-catch** | `getWarehouseLayoutConfig()` throw raw Prisma error → 500 |

### Cách fix (3 bugs + 1 UX + 1 defensive)

| # | File | Fix |
|---|------|-----|
| 1 | `WarehouseMapTab.tsx` | Location blocks: `pointerEvents: isDrawingTool ? 'none' : 'auto'` + conditional `stopPropagation` |
| 2 | `WarehouseMapTab.tsx` | Zone labels: thêm `pointerEvents: isDrawingTool ? 'none' : 'auto'` cho wrapper div |
| 3 | `WarehouseMapTab.tsx` | ESC: thay `sr-only` div bằng `useEffect(() => { window.addEventListener('keydown', ...) })` |
| 4 | `WarehouseMapTab.tsx` | Pan: thêm Space+Drag (giữ Space + kéo chuột trái) trong edit mode |
| 5 | `actions-map.ts` | `getWarehouseLayoutConfig()` bọc try-catch, return default nếu lỗi |

### Pattern quan trọng

```typescript
// Drawing canvas: Interactive elements PHẢI có pointerEvents bypass
const isDrawingTool = tool === 'wall' || tool === 'door' || tool === 'label' || tool === 'eraser'

// Location block
<div style={{
    pointerEvents: editMode && isDrawingTool ? 'none' : 'auto',  // ← KEY
    cursor: editMode && isDrawingTool ? 'inherit' : 'pointer',
}}>

// Global keyboard handler (NOT in sr-only div)
useEffect(() => {
    if (!editMode) return
    const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') { cancelDrawing() }
        if (e.key === ' ' && !e.repeat) { e.preventDefault(); setPanning(true) }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
}, [editMode])
```

### Bài học

> ⚠️ **RULE 33: Interactive elements (location blocks, zone labels) PHẢI có `pointerEvents: 'none'` khi drawing tool active.**
> Nhiều layer HTML/SVG chồng lên nhau trên canvas. Nếu không bypass pointerEvents, event bị nuốt bởi element ở layer trên.

> ⚠️ **RULE 34: Keyboard handlers cho canvas đặt ở `useEffect` global (`window.addEventListener`), KHÔNG trong `sr-only` div.**
> `sr-only` div không bao giờ có focus → keyboard events không được capture.
> `useEffect` + `window.addEventListener` hoạt động ở mọi trường hợp.

---

## BUG-018: Sales Order Tab Loading Chậm — Multi-Waterfall Server Actions & SQL Count Joins

**Ngày:** 2026-06-23
**Severity:** 🔴 Critical — Load trang bị nghẽn (10-15s), hiển thị Skeleton quá lâu

### Triệu chứng
- Khi mở tab Đơn bán hàng, giao diện hiển thị Skeleton loader xoay rất lâu (10-15 giây).
- Xảy ra thường xuyên trên production, gây cạn kiệt số lượng kết nối cơ sở dữ liệu (connection pool exhaustion).

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **Multi-Waterfall Server Actions** | Component `SalesClient` (Client Component) khi mount kích hoạt đồng thời 3 cuộc gọi Server Action (`getSalesOrders`, `getSalesStats`, `getSOStatusCounts`) qua client-side `Promise.all`. Trình duyệt gửi 3 request HTTP POST riêng biệt, buộc máy chủ Next.js khởi tạo 3 DB connections đồng thời, gây ra nghẽn hàng đợi (connection pool exhaustion). |
| **Không tải trước dữ liệu** | Server Component `page.tsx` truyền props rỗng xuống Client Component, làm mất lợi thế kết xuất phía máy chủ (SSR/RSC) và buộc trình duyệt phải fetch dữ liệu động sau khi tải trang. |
| **JOIN dư thừa trong SQL Count** | Truy vấn đếm số lượng bản ghi (`countQuery`) thực hiện các lệnh `JOIN customers`, `JOIN users`, và `JOIN legal_entities` dư thừa ngay cả khi không sử dụng bộ lọc tìm kiếm `search`. |

### Cách fix

1. **Pre-fetch dữ liệu phía Server:** Thực hiện gọi hàm `getSalesPageData` ngay trên Server Component `page.tsx` và truyền dữ liệu thu được làm giá trị khởi tạo `initialRows`, `initialTotal`, `stats`, `statusCounts` cho Client Component. Nhờ đó, trang tải lên có sẵn dữ liệu và **loại bỏ hoàn toàn Skeleton loading khi tải trang đầu**.
2. **Gộp Server Actions:** Tạo hàm hợp nhất `getSalesPageData` trên server để chạy song song các truy vấn thông qua cùng một kết nối DB ấm, giảm số lượng kết nối từ trình duyệt từ 3 xuống còn 1.
3. **Loại bỏ JOIN dư thừa trong câu đếm:**
   ```typescript
   let countQuery = ''
   if (search) {
       countQuery = `
           SELECT COUNT(*)::int as total
           FROM sales_orders so
           JOIN customers c ON c.id = so."customerId"
           ${whereClause}
       `
   } else {
       countQuery = `
           SELECT COUNT(*)::int as total
           FROM sales_orders so
           ${whereClause}
       `
   }
   ```

### Bài học

> ⚠️ **RULE 35: Hạn chế gọi nhiều Server Actions song song trên Client Component cùng lúc khi vào trang.**
> Gộp chúng lại thành 1 action duy nhất (ví dụ: `getPageData`) để giảm số lượng HTTP request và tối ưu lượng DB connection đồng thời.

> ⚠️ **RULE 36: Luôn ưu tiên pre-fetch dữ liệu trong Server Component trước khi truyền xuống Client Component.**
> Tránh truyền props rỗng và để Client Component tự động gọi fetch dữ liệu trong `useEffect` khi mount.

> ⚠️ **RULE 37: Tối ưu hoá SQL Count.**
> Chỉ thực hiện `JOIN` khi các điều kiện trong `WHERE` thực sự tham chiếu tới bảng được liên kết. Đếm số dòng trên bảng chính không JOIN sẽ giúp tăng tốc độ đáng kể.

---

## BUG-019: Trang Danh Mục Sản Phẩm Tải Chậm Trên Điện Thoại (8s) — Invalidation Cache Sai & Responsive DOM Overhead

**Ngày:** 2026-06-23
**Severity:** 🟠 Medium — Trải nghiệm di động kém, lag giao diện tải trang

### Triệu chứng
- Khi truy cập Danh mục sản phẩm (`/dashboard/products`) bằng điện thoại, trang bị đơ ở Skeleton loading rất lâu (tầm 8s).
- Không cải thiện bằng việc nén hình ảnh (vì dung lượng ảnh ImgBB vốn đã nhỏ, ~12KB).

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **Xóa nhầm cache dropdown tham chiếu** | Khi có cập nhật kho hàng (`wms`, `transfers`, `stock-count`), module `cache.ts` tự động xóa sạch mọi key bắt đầu bằng `products`. Điều này vô tình xóa luôn cache các dữ liệu dropdown tĩnh ít thay đổi (`products:countries`, `products:vintages`, `products:producers`), khiến mỗi lần có biến động kho, server component load trang lại bị dội một loạt truy vấn cold start song song xuống Supabase Singapore. |
| **Quá tải truy vấn chặn Server (Server Connection Queue)** | Server Component phải chờ toàn bộ 10 truy vấn DB hoàn tất (bao gồm cả danh sách sản phẩm, các stats, và tất cả danh sách trong dropdown quốc gia, vintages, nhà sản xuất) mới trả về HTML. Trên môi trường serverless (Vercel) với giới hạn connection pool (`max: 2`), việc chạy 10 query song song gây ra nghẽn hàng đợi kết nối, dẫn tới 8 giây chờ đợi. |
| **Giao diện Responsive DOM kép** | `ProductTable.tsx` chứa cả Desktop View (`hidden md:block` table) và Mobile View (`block md:hidden` card list) song song trong DOM. Trình duyệt di động, dù chỉ hiển thị 20 mobile cards, vẫn phải tải và decode ảnh cho 20 product rows tương ứng của Desktop Table ẩn, dẫn đến quá tải luồng decode hình ảnh và chiếm dụng tài nguyên CPU di động. |

### Cách fix

1. **Selective Invalidation Cache:** Cấu trúc lại `revalidateCache` trong `cache.ts` để khi có biến động kho hàng (`wms`, `transfers`, `stock-count`), hệ thống chỉ xóa cache danh sách sản phẩm `products:list` và stats `products:stats`, bảo lưu cache dữ liệu tham chiếu tĩnh.
2. **Lazy-loading Dữ liệu bộ lọc & Thống kê ở Client Component:**
   - Tinh chỉnh `getProductsPageData` trong `actions.ts` chỉ thực hiện 3 truy vấn quan trọng nhất (kiểm tra session và lấy danh sách sản phẩm trang 1). Loại bỏ việc query stats, countries, vintages, và producers khỏi server load block.
   - Thêm React `useEffect` trong `ProductsClient.tsx` thực hiện background fetch bất đồng bộ các dữ liệu tham chiếu bổ sung sau khi trang đã mount xong ở client. Người dùng thấy bảng sản phẩm ngay lập tức (~0.2s - 1.2s), các stats và bộ lọc sẽ tự động điền vào sau đó vài trăm mili-giây.
3. **Responsive DOM Rendering:** Cấu trúc lại `ProductTable.tsx` sử dụng React hook `isMobile` để unmount hoàn toàn giao diện Desktop trên Mobile (và ngược lại), loại bỏ hơn 50% số DOM nodes dư thừa và triệt tiêu hành vi tải hình ảnh ẩn trên di động.

### Bài học

> ⚠️ **RULE 38: Tách biệt cache invalidation dữ liệu danh sách động và metadata dropdowns tĩnh.**
> Việc cập nhật số lượng kho hàng hoặc giao dịch không được phép làm invalid các danh mục dropdown tĩnh ít thay đổi, tránh gây dội query cold-start hàng loạt.

> ⚠️ **RULE 39: Dùng React hook để kết xuất giao diện di động hoặc máy tính có điều kiện thay vì CSS display hidden.**
> Rất nguy hiểm nếu nhồi nhét cả cấu trúc Table phức tạp cùng hàng chục hình ảnh vào DOM rồi dùng CSS `display: none` ẩn đi. Sử dụng mount check để unmount cấu trúc không dùng giúp tiết kiệm băng thông và tài nguyên CPU đáng kể cho di động.

> ⚠️ **RULE 40: Tránh nghẽn hàng đợi kết nối cơ sở dữ liệu trên Serverless bằng cách trì hoãn (lazy-load) dữ liệu tham chiếu phi trọng yếu lên client.**
> Với các trang có nhiều dropdown filter tĩnh và chỉ số thống kê, chỉ nên tải dữ liệu chính (bảng chính) ở server để trả về HTML lập tức. Các dropdown/stats phụ có thể fetch bất đồng bộ ở client-side `useEffect` sau khi trang đã mount.

---

## BUG-020: 504 MIDDLEWARE_INVOCATION_TIMEOUT Trên Điện Thoại / Khách Hàng Truy Cập Lần Đầu

**Ngày:** 2026-07-11
**Severity:** 🔴 Critical — Không thể truy cập trang web (lỗi 504) khi Database đang ở trạng thái ngủ

### Triệu chứng
- Khi truy cập ứng dụng lần đầu tiên hoặc sau một khoảng thời gian không có hoạt động, trình duyệt báo lỗi `504: GATEWAY_TIMEOUT` với mã `MIDDLEWARE_INVOCATION_TIMEOUT` từ Vercel.
- Lỗi xảy ra đặc biệt thường xuyên trên thiết bị di động của người dùng truy cập lần đầu.
- Tuy nhiên, sau một vài giây, các lượt truy cập tiếp theo (hoặc truy cập trên máy tính) lại hoạt động bình thường.

### Nguyên nhân gốc rễ

| Yếu tố | Chi tiết |
|---------|----------|
| **Supabase Free Tier** | Cơ sở dữ liệu tự động đi ngủ (Cold Start) sau thời gian không hoạt động. Cần 10-20 giây để đánh thức. |
| **Vercel Edge Timeout** | Vercel Edge Middleware có thời gian chờ (timeout) rất nghiêm ngặt là 1.5 giây. |
| **Kiểm tra auth quá sớm** | Middleware gọi `supabase.auth.getUser()` trên mọi request trước cả khi lọc các trang công cộng (`publicPaths`), API (`/api/*`), portal (`/portal/*`). |
| **Không lọc cookie** | Gọi Supabase API xác thực ngay cả đối với người dùng chưa đăng nhập (không có cookie `sb-*`), làm tăng nguy cơ kích hoạt cold-start. |

### Cách fix

1. **Kiểm tra loại route trước:** Chỉ thực hiện xác thực đối với các route không phải API (`/api/*`) hoặc Portal (`/portal/*`).
2. **Kiểm tra cookie phiên (Quick check):** Nếu request không chứa bất kỳ cookie nào bắt đầu bằng `sb-` (cookie của Supabase), bỏ qua việc gọi `supabase.auth.getUser()`, gán `user = null` và xử lý chuyển hướng hoặc cho qua ngay lập tức. Điều này giúp giảm tải cho database và loại bỏ hoàn toàn 504 đối với khách truy cập chưa đăng nhập.
3. **Bọc try-catch:** Đảm bảo lỗi kết nối Supabase không làm crash toàn bộ middleware.

### Bài học

> ⚠️ **RULE 41: Luôn tối ưu hóa Middleware để tránh gọi dịch vụ ngoài.**
> Việc gọi API ngoài trong Middleware (đặc biệt là Edge Middleware có timeout 1.5s) phải được hạn chế tối đa bằng cách kiểm tra trước điều kiện (như kiểm tra cookie hoặc route).

> ⚠️ **RULE 42: Không gọi Auth cho các trang public hoặc API không cần thiết.**
> Tách biệt rõ ràng các route cần kiểm tra auth và skip gọi API khi không sử dụng kết quả xác thực.

---

## BUG-021: 504 MIDDLEWARE_INVOCATION_TIMEOUT Khi Đã Có Cookie và DB Đang Ngủ (Cold Start) — Promise.race Timeout

**Ngày:** 2026-07-14
**Severity:** 🔴 Critical — Không thể truy cập trang web (lỗi 504) cho người dùng đã đăng nhập khi database ở trạng thái nghỉ

### Triệu chứng
- Người dùng đã có cookie phiên đăng nhập (`sb-*`) truy cập trang web sau một khoảng thời gian dài không hoạt động bị lỗi `504: GATEWAY_TIMEOUT` với mã `MIDDLEWARE_INVOCATION_TIMEOUT`.
- Xảy ra do Supabase Free Tier mất 10-20 giây để đánh thức DB, vượt quá giới hạn 1.5 giây của Vercel Edge Middleware.

### Nguyên nhân gốc rễ
- Ở bản sửa trước (BUG-020), hệ thống chỉ kiểm tra sự hiện diện của cookie đăng nhập.
- Tuy nhiên, nếu trình duyệt đã có cookie đăng nhập, middleware vẫn gọi `supabase.auth.getUser()`. Cuộc gọi API này tiếp tục bị nghẽn (block) và bị Vercel hủy bằng lỗi 504 trước khi DB kịp thức giấc.

### Cách fix
1. Sử dụng `Promise.race` để đặt giới hạn thời gian chờ (timeout) cho cuộc gọi `supabase.auth.getUser()` trong middleware là **1200ms**.
2. Nếu quá 1.2 giây mà Supabase chưa phản hồi, bắt lỗi timeout và thiết lập cờ `authTimedOut = true`.
3. Cho phép request vượt qua middleware để đi thẳng vào Server Component thay vì trả về lỗi 504 hoặc tự động chuyển hướng về `/login`. Server Component chạy trên môi trường serverless thông thường có timeout dài hơn sẽ đợi DB thức giấc thành công và tải trang bình thường.

### Bài học

> ⚠️ **RULE 43: Luôn giới hạn thời gian chờ (Timeout) cho các cuộc gọi API ngoài trong Middleware.**
> Tránh việc nghẽn hoàn toàn luồng routing của Next.js khi dịch vụ phía sau (như Supabase) phản hồi chậm hoặc đang ở trạng thái ngủ (cold-start).

---

## BUG-022: Trễ tải dữ liệu khi mở Drawer Chỉnh sửa Sản phẩm

**Ngày:** 2026-07-14
**Severity:** 🟡 Medium — Trải nghiệm người dùng bị chậm khi chỉnh sửa sản phẩm

### Triệu chứng
- Khi nhấn nút Chỉnh sửa (Edit) một sản phẩm, Drawer mở ra nhưng hiển thị trạng thái tải (loading spinner) khá lâu (từ 500ms đến hơn 1s) trước khi dữ liệu sản phẩm hiển thị đầy đủ.

### Nguyên nhân gốc rễ
1. Hàm Server Action `getProductEditDetails` thực hiện truy vấn trực tiếp cơ sở dữ liệu (sử dụng `Promise.all` gom 3 truy vấn: thông tin sản phẩm kèm theo producer/appellation/profile, hình ảnh `productMedia`, và các giải thưởng `productAward`) mỗi khi được gọi mà không sử dụng cache.
2. Các danh mục dữ liệu tham chiếu bổ trợ (`producers`, `regions`, `suppliers`) chỉ bắt đầu được tải khi Drawer mở lần đầu tiên, làm tăng thêm thời gian chờ.

### Cách fix
1. Sử dụng helper `cached` để cache kết quả của hàm `getProductEditDetails` server-side với TTL 60 giây và key prefix `products:details:edit:${id}`. Cache này tự động bị vô hiệu hóa khi có thay đổi/cập nhật sản phẩm do mutation gọi `revalidateCache('products')`.
2. Tải trước (prefetch) `getRegions()` và `getSuppliers()` ngay khi trang danh sách sản phẩm (`ProductsClient`) được mount để lưu sẵn vào cache máy chủ.
3. Làm ấm cache máy chủ (warm cache) bằng cách gọi hàm `getProductEditDetails(id)` trong nền khi người dùng di chuột (hover) trên dòng sản phẩm (bên trong hàm `prefetchProductDetails`). Khi người dùng click nút Chỉnh sửa, dữ liệu đã sẵn sàng trong cache máy chủ và hiển thị tức thì (< 5ms).

### Bài học

> ⚠️ **RULE 44: Luôn kết hợp lưu cache server-side và tải trước (prefetch) trên giao diện đối với các thao tác Drawer/Modal.**
> Caching giúp giảm thiểu truy vấn trùng lặp tới DB, còn prefetch khi hover giúp triệt tiêu hoàn toàn thời gian trễ mạng trước khi người dùng thực hiện thao tác click.

---

## BUG-023: Build Fail - TypeScript Type Mismatch on Nested Prisma Connect

**Ngày:** 2026-07-16
**Severity:** 🔴 Critical — Gây lỗi biên dịch TypeScript khi chạy production build (`next build`)

### Triệu chứng
- Khi chạy build sản phẩm, trình biên dịch báo lỗi:
  `Type '{ connect: { id: string | null; }; } | undefined' is not assignable to type 'UserCreateNestedOneWithoutCustomersInput | undefined'.`
  `Type 'null' is not assignable to type 'string | undefined'.`

### Nguyên nhân gốc rễ
- Trong hàm `updateCustomer` Server Action, khi tự động tạo Company mẹ gánh nợ, trường `salesRep` được định nghĩa bằng toán tử ternary kiểm tra sự tồn tại của `customerData.salesRepId ?? oldCustomer.salesRepId` và sau đó truyền trực tiếp biểu thức đó vào `{ connect: { id: customerData.salesRepId ?? oldCustomer.salesRepId } }`.
- Mặc dù đã kiểm tra tính truthy ở đầu biểu thức ternary, TypeScript không thể thu hẹp kiểu (narrow type) cho biểu thức giống hệt bên trong do nó được tính toán lại độc lập, dẫn đến TypeScript vẫn xem giá trị đó có thể là `string | null`, không tương thích với kiểu `string | undefined` của Prisma input.

### Cách fix
- Gán kết quả của biểu thức `customerData.salesRepId ?? oldCustomer.salesRepId` vào một biến cục bộ riêng (ví dụ: `const repId`), sau đó kiểm tra và truyền biến đó vào `connect`:
  `salesRep: repId ? { connect: { id: repId } } : undefined`
  TypeScript sẽ tự động thu hẹp kiểu của `repId` bên trong block thành một kiểu `string` không nullable.

### Bài học

> ⚠️ **RULE 45: Luôn gán các biểu thức kiểm tra có khả năng chứa null hoặc undefined vào biến cục bộ trước khi truyền vào Prisma nested relations.**
> Việc gán biến cục bộ giúp trình biên dịch TypeScript thực hiện thu hẹp kiểu dữ liệu chính xác, tránh các lỗi biên dịch kiểu tĩnh không tương thích.

---

## BUG-024: Bản in Tờ Trình Cơ Chế Giá Bị Trắng / Không Hiển Thị Do CSS @media print

**Ngày:** 2026-07-18
**Severity:** 🟠 Medium — Không xem được bản in hoặc in ra trang trắng đối với tờ trình cơ chế giá

### Triệu chứng
- Khi nhấn nút "In Tờ Trình" trong chi tiết tờ trình cơ chế giá (`PRICE_ADJUSTMENT`), giao diện in của trình duyệt hiện ra trống trơn (trang trắng), không thể xem hay in được nội dung.

### Nguyên nhân gốc rễ
1. Để ẩn giao diện hệ thống ERP (sidebar, header, dashboard wrappers...) khi in, mã CSS trong `@media print` sử dụng thuộc tính `display: none !important` trên các tag bao ngoài như `main`, `.fixed`, `header`, `aside`.
2. Do component `ProposalsClient` và phần tử chứa dữ liệu in `#proposal-print-area` được đặt lồng bên trong thẻ `<main>` của Layout Next.js, thuộc tính `display: none` của thẻ `<main>` đã ẩn toàn bộ các phần tử con bên dưới nó, bao gồm cả nội dung tờ trình cần in.

### Cách fix
- Loại bỏ phần HTML in ẩn `#proposal-print-area` và các thuộc tính `@media print` rắc rối trong [ProposalsClient.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/proposals/ProposalsClient.tsx).
- Thay thế bằng giải pháp mở cửa sổ phụ (popup window) độc lập bằng `window.open` tương tự module Hồ Sơ Khách Hàng. Giải pháp này xuất ra một trang HTML độc lập chứa riêng nội dung tờ trình, tự động kích hoạt `window.print()` và đóng cửa sổ sau khi in xong.

### Bài học

> ⚠️ **RULE 46: Tránh sử dụng `@media print` ẩn các thẻ layout gốc (như `main`, `body`, hoặc các block bọc ngoài) để hiển thị phần tử in con.**
> Việc này dễ gây ra lỗi ẩn toàn bộ cây DOM con. Thay vào đó, hãy sử dụng giải pháp mở Popup in (`window.open`) hoặc một route chuyên dụng để đảm bảo bản in độc lập hoàn toàn khỏi CSS layout gốc và hiển thị chính xác.

---

## BUG-025: Không Hiển Thị Hình Ảnh Sản Phẩm Trong Popup Chọn Nhanh Của Báo Giá & Đơn Hàng

**Ngày:** 2026-07-18
**Severity:** 🟡 Medium — Ảnh sản phẩm hiển thị icon rượu vang placeholder thay vì ảnh thật trong popup chọn nhanh

### Triệu chứng
- Khi mở popup "Chọn sản phẩm nhanh" trong tab Tạo báo giá mới (`QuotationClient.tsx`), tất cả sản phẩm đều chỉ hiển thị icon ly rượu vang `🍷` trên nền tối thay vì hiển thị hình ảnh thực tế của chai rượu, mặc dù trong master data sản phẩm đã được cấu hình ảnh đầy đủ.

### Nguyên nhân gốc rễ
- Hàm Server Action `getProductsWithStock()` trong [actions.ts](file:///d:/Lyruou/wine-erp/src/app/dashboard/sales/actions.ts) được dùng chung để tải danh mục sản phẩm cho cả Đơn bán hàng và Báo giá.
- Trong hàm này, câu truy vấn Prisma `prisma.product.findMany` không thực hiện chọn (select) trường `primaryImageUrl` từ database. Đồng thời, trong kết quả map trả về client, giá trị trường `primaryImageUrl` bị gán cứng thành `null`: `primaryImageUrl: null`.

### Cách fix
- Cập nhật hàm `getProductsWithStock()` để thêm `primaryImageUrl: true` vào khối lệnh `select` của Prisma.
- Trong hàm map kết quả, thay thế giá trị gán cứng `primaryImageUrl: null` bằng `primaryImageUrl: p.primaryImageUrl`.

### Bài học

> ⚠️ **RULE 47: Luôn kiểm tra các hàm chia sẻ dữ liệu chung (shared data actions) khi tích hợp UI để đảm bảo không bị thiếu thuộc tính dữ liệu cần thiết.**
> Hạn chế việc gán cứng giá trị `null` hoặc `N/A` cho các trường dữ liệu quan trọng như URL hình ảnh, ID định danh nếu database đã lưu trữ sẵn các thông tin này.

---

## BUG-026: Vercel Build Fail — Outdated Script Import & tsconfig.json Included Dev Scripts

**Ngày:** 2026-08-04
**Severity:** 🔴 Critical — Vercel Production Build thất bại do Type Check lỗi trong thư mục `scripts/`

### Triệu chứng
```
./scripts/check_session_permissions.ts:5:10
Type error: Module '"../src/lib/session"' has no exported member 'getPermissionsForRoles'.
> 5 | import { getPermissionsForRoles } from '../src/lib/session'
Error: Command "npm run build" exited with 1
```

### Nguyên nhân gốc rễ
1. Script bảo trì `scripts/check_session_permissions.ts` import hàm `getPermissionsForRoles` từ `src/lib/session.ts` nhưng hàm này đã được refactor/xóa trong `session.ts`.
2. File `tsconfig.json` của Next.js có mảng `"include": ["**/*.ts"]` nhưng `"exclude"` chỉ có `["node_modules"]`, dẫn đến lệnh `next build` quét và biên dịch cả các file script dev/scratch trong thư mục `scripts/`.

### Cách fix
1. Sửa `scripts/check_session_permissions.ts` bỏ import bị hỏng và tính permissions từ `user.roles` trực tiếp.
2. Cập nhật `tsconfig.json` bổ sung `"scripts"` và `"scratch"` vào mảng `exclude`.

### Bài học

> ⚠️ **RULE 48: Loại bỏ các thư mục scripts/scratch khỏi tsconfig.json của Next.js để tránh làm hỏng Build Pipeline trên Vercel.**
> Các script hỗ trợ phát triển/bảo trì cục bộ không nằm trong ứng dụng Web chính cần được loại trừ khỏi `tsconfig.json` để tránh gây lỗi Build trên CI/CD khi refactor code chính.

---

## BUG-027: Dấu Chấm Ở Giữa Chữ Số 0 Do Fallback Font Monospace Hệ Thống (Consolas / JetBrains Mono)

**Ngày:** 2026-08-08
**Severity:** 🟡 Medium — Ảnh hưởng thẩm mỹ giao diện hiển thị mã SO, MST, Ngày tháng và Giá tiền

### Triệu chứng
- Các chữ số `0` hiển thị trên giao diện (như mã SO `SO-2608-0009`, MST `0102042513`, ngày `07/08/2026`, giá tiền `1.150.000 đ`) có dấu chấm nhỏ hoặc gạch chéo ở giữa ruột số 0.

### Nguyên nhân gốc rễ
1. Thuộc tính CSS `--font-mono` trong Tailwind v4 khi không được gắn trực tiếp đối tượng `next/font` trên thẻ `<html>` sẽ fallback về font monospace mặc định của hệ điều hành Windows (`Consolas` hoặc `Courier New`), các font này mặc định bật tính năng OpenType Dotted/Slashed Zero.
2. Một số file component chứa khai báo inline `font-family: monospace` hoặc `fontFamily: 'var(--font-mono)'`.

### Cách fix
1. Gán trực tiếp biến font `Inter` cho `--font-mono` trong `src/app/layout.tsx`.
2. Khai báo quy tắc CSS ép cứng toàn hệ thống trong `src/app/globals.css`: `font-feature-settings: "zero" 0 !important;` và đè toàn bộ selector `.font-mono`, `[class*="font-mono"]`, `.type-code` về `Inter` với `tabular-nums`.
3. Quét toàn bộ codebase thay thế tất cả khai báo inline `monospace` / `var(--font-mono)` sang `var(--font-sans)` (`Inter`).

### Bài học

> ⚠️ **RULE 49: Luôn gắn đối tượng next/font cho cả --font-sans và --font-mono trên thẻ <html> và áp dụng font-feature-settings: "zero" 0 để loại bỏ hoàn toàn số 0 có chấm.**

---

## BUG-028: Prisma Error "Unknown argument salesRepId" Khi Cập Nhật Điều Khoản Thanh Toán / Thông Tin Khách Hàng

**Ngày:** 2026-08-08
**Severity:** 🔴 Critical — Không thể lưu cập nhật Khách hàng khi salesRepId hoặc parentId có giá trị null

### Triệu chứng
Khi chỉnh sửa Điều khoản thanh toán hoặc thông tin khác của Khách hàng, hệ thống báo lỗi Toast màu đỏ:
```
Unknown argument 'salesRepId'. Did you mean 'salesRep'? Available options are marked with ?.
```

### Nguyên nhân gốc rễ
Trong hàm `updateCustomer` tại `src/app/dashboard/customers/actions.ts`:
- Khi `salesRepId` là `null`, mã nguồn gán `dataToUpdate.salesRep = { disconnect: true }` nhưng **quên không xóa `delete dataToUpdate.salesRepId`**.
- Prisma 7 khi nhận cả trường quan hệ `salesRep: { disconnect: true }` đồng thời trường thô `salesRepId: null` trong object `data` sẽ báo lỗi `Unknown argument 'salesRepId'`.

### Cách fix
Cập nhật khối xử lý quan hệ trong `updateCustomer`:
```ts
if ('salesRepId' in dataToUpdate) {
    const srid = dataToUpdate.salesRepId
    delete dataToUpdate.salesRepId
    if (srid) {
        dataToUpdate.salesRep = { connect: { id: srid } }
    } else {
        dataToUpdate.salesRep = { disconnect: true }
    }
}
```

### Bài học

> ⚠️ **RULE 50: Luôn delete trường ID thô (salesRepId, parentId...) khỏi object dataToUpdate trước khi gọi prisma.update khi chuyển đổi sang quan hệ Prisma (connect/disconnect).**

---

## BUG-029: Giao Diện Danh Sách Khách Hàng Không Tải Lại Dữ Liệu Sau Khi Sửa / Xóa (TanStack Query Stale Cache)

**Ngày:** 2026-08-08
**Severity:** 🔴 Critical — Thay đổi hoặc xóa khách hàng thành công ở DB nhưng bảng UI giữ nguyên dữ liệu cũ

### Triệu chứng
- Sửa thông tin hoặc bấm Xóa Khách hàng xong thì bảng danh sách không cập nhật ngay, vẫn giữ nguyên thông tin cũ.
- Xóa khách hàng Công ty cha bị báo lỗi hoặc giữ nguyên cơ sở con.

### Nguyên nhân gốc rễ
1. Trong `CustomersClient.tsx`, TanStack Query sử dụng `staleTime: 30_000` (30 giây). Khi gọi `applyFilter({})`, mảng state `filters` không thay đổi giá trị nên TanStack Query không kích hoạt hàm fetch lại dữ liệu từ server.
2. Hàm `deleteCustomer` ở server chưa kiểm tra ràng buộc nhánh con (`childrenCount > 0`), dẫn đến nếu xóa Công ty cha có con sẽ gặp lỗi ràng buộc dữ liệu.

### Cách fix
1. Gọi `queryClient.invalidateQueries({ queryKey: ['customers'] })` trong hàm `reload()` mỗi khi `onSaved()`, `handleDelete()`, hoặc `onComplete()` thực thi xong để giải phóng cache ngay lập tức.
2. Bổ sung kiểm tra cơ sở con trong `deleteCustomer`: Thông báo rõ ràng nếu khách hàng là Công ty cha có cơ sở con trực thuộc.

### Bài học

> ⚠️ **RULE 51: Khi sử dụng TanStack Query với staleTime > 0, bắt buộc phải gọi queryClient.invalidateQueries() sau mỗi thao tác Mutation (Thêm/Sửa/Xóa) để ép UI làm tươi dữ liệu tức thì.**

---

## BUG-030: Đơn Hàng SO & Báo Giá Quotation Không Tự Động Lấy Giá Đặc Biệt (CustomerPriceRule)

**Ngày:** 2026-08-08
**Severity:** 🔴 Critical — Khách hàng có chính sách Giá Đặc Biệt (SPECIAL_PRICE) nhưng khi lên đơn SO hoặc Báo Giá lại lấy giá bán buôn tiêu chuẩn.

### Triệu chứng
- Nhóm khách hàng Paolo & Chi (`HR10092`, `HR10092-01`, `HR10092-02`, `HR10092-03`) đã được duyệt 12 quy tắc **Giá Đặc Biệt**, nhưng khi nhân viên lên đơn SO hoặc tạo Báo Giá (QTN) cho các mã như `L10029`, `L60001`, `L30001`... hệ thống vẫn lấy giá niêm yết cũ (ví dụ `450.000 đ` thay vì `390.000 đ`).

### Nguyên nhân gốc rễ
1. Màn hình Tạo Báo Giá (`QuotationClient.tsx`) trước đây chưa tích hợp hàm `getCustomerResolvedPrices(customerId)`, luôn mặc định gán `product.wholesalePrice`.
2. Màn hình Tạo Đơn Hàng (`CreateSODrawer.tsx`) khi người dùng chọn sản phẩm trước khi chọn khách hàng hoặc khi API `getCustomerResolvedPrices` phản hồi chậm, hàm `updateLine` bị lấy nhầm giá mặc định channel base thay vì chờ giá giải mã từ quy tắc khách hàng.

### Cách fix
1. Tích hợp `getCustomerResolvedPrices(customerId)` vào `QuotationClient.tsx`: Mỗi khi chọn khách hàng, tự động tải bảng giá giải mã (bao gồm Giá Đặc Biệt, Giá Cố Định, Chiết Khấu) để điền chính xác vào từng dòng báo giá.
2. Cập nhật logic gán đơn giá trong `CreateSODrawer.tsx`: Đảm bảo `unitPrice` và `priceSource` được cập nhật đồng bộ 100% sang `SPECIAL_PRICE` ngay khi chọn khách hàng hoặc thêm sản phẩm.

### Bài học

> ⚠️ **RULE 52: Tất cả màn hình liên quan tới tính giá bán (Đơn Hàng SO, Báo Giá QTN, Đơn POS) BẮT BUỘC phải gọi getCustomerResolvedPrices(customerId) để ưu tiên quy tắc Giá Đặc Biệt (SPECIAL_PRICE) vượt lên trên giá kênh bán hàng mặc định.**

---

## BUG-031: Header Chứa Chữ 'Đơn Bán Hàng' Rò Rỉ Vào Trang In Phiếu SO

**Ngày:** 2026-08-08
**Severity:** 🟡 Medium — Tiêu đề trang Dashboard Header (`Đơn Bán Hàng`) bị hiển thị ở đỉnh tờ giấy khi in Đơn SO.

### Triệu chứng
- Khi bấm In Đơn bán hàng, phía trên cùng tờ giấy in (nằm trên tên CÔNG TY CỔ PHẦN THƯƠNG MẠI THẮNG ÂN) có dòng chữ `Đơn Bán Hàng` bị thừa.

### Nguyên nhân gốc rễ
1. Thanh Header chung của Dashboard (`Header.tsx`) sử dụng thẻ `<header>` nhưng trong CSS cũ rule `@media print` chỉ ẩn `header:has(nav)` nên thẻ `<header>` chính của giao diện không bị ẩn khi in.
2. Tiêu đề `document.title` của trình duyệt mặc định đặt theo tên route `Đơn Bán Hàng`.

### Cách fix
1. Trong `globals.css` và `sales/print/page.tsx`, bổ sung quy tắc `@media print { header, nav, aside { display: none !important; } }` để ẩn 100% thanh Header layout chung khi in.
2. Thiết lập `document.title = order.soNo` để file in/xóa bớt tiêu đề thừa và lưu tên file PDF theo mã đơn hàng (VD: `SO-2608-0010.pdf`).

### Bài học

> ⚠️ **RULE 53: Khi cấu hình trang in (@media print), bắt buộc phải ẩn toàn bộ các thẻ layout gốc (header, nav, aside) để tránh tiêu đề thanh điều hướng rò rỉ vào bản in.**

---

## BUG-032: Khống Chế 1 Mức Thuế Suất VAT Duy Nhất Trên Đơn Bán Hàng & Báo Giá

**Ngày:** 2026-08-08
**Severity:** 🟡 High — Hóa đơn điện tử chỉ cho phép 1 mức thuế suất VAT duy nhất trên mỗi hóa đơn xuất ra.

### Triệu chứng
- Khi tạo đơn hàng SO hoặc Báo giá QTN, các sản phẩm chọn vào có thể dính nhiều mức VAT khác nhau (10%, 8%, 5%, 0%), dẫn đến khi kế toán xuất hóa đơn không xuất được hóa đơn gộp cho đơn hàng.

### Nguyên nhân gốc rễ
1. `CreateSODrawer.tsx`, `EditSODrawer.tsx`, `QuotationClient.tsx` cho phép chọn mức VAT độc lập trên từng dòng mà không kiểm soát sự đồng nhất.
2. `createSalesOrder`, `updateSalesOrder`, `createQuotation`, `updateQuotation` chưa validate kiểm tra danh sách mức VAT của các dòng.

### Cách fix
1. Trên Client: Khi người dùng thay đổi mức VAT ở bất kỳ dòng nào, hệ thống tự động đồng bộ mức VAT đó cho **tất cả các dòng** trong đơn.
2. Khi chọn/thêm sản phẩm mới vào đơn, tự động kế thừa mức VAT hiện tại của đơn hàng.
3. Trước khi submit & Server-side Action: Kiểm tra `distinctVatRates.length === 1`. Nếu đơn hàng có nhiều hơn 1 mức VAT, hệ thống sẽ chặn và thông báo lỗi rõ ràng.

### Bài học

> ⚠️ **RULE 54: Đơn Bán Hàng (SO) và Báo Giá (QTN) BẮT BUỘC phải duy nhất 1 loại thuế suất VAT trên toàn bộ các dòng để phục vụ xuất hóa đơn điện tử GTGT hợp lệ.**

---

## BUG-033: Lỗi Trùng Mã Đơn Hàng (soNo Unique Constraint Failed) Khi Tạo Đơn Bán Hàng

**Ngày:** 2026-08-08
**Severity:** 🔴 Critical — Người dùng không thể tạo đơn bán hàng mới.

### Triệu chứng
- Khi bấm "Tạo Đơn" ở màn hình Đơn Bán Hàng (`/dashboard/sales`), hệ thống báo lỗi toast:
  `Lỗi: Invalid prisma.salesOrder.create() invocation... Unique constraint failed on the fields: ("soNo")`

### Nguyên nhân gốc rễ
1. Code cũ sinh mã đơn hàng bằng cách đếm số lượng đơn hàng hiện tại trong cơ sở dữ liệu `prisma.salesOrder.count() + 1` (cho ra ví dụ `SO-2608-0010`).
2. Nếu trong DB từng có đơn hàng bị xóa hoặc đánh số không liên tục, phép tính `count() + 1` sẽ cho ra một mã đơn trùng lặp với đơn đã tồn tại sẵn trong DB.
3. Vì cột `soNo` có thuộc tính `UNIQUE`, Prisma ném ra ngoại lệ `Unique constraint failed`.

### Cách fix
1. Tạo hàm `generateUniqueSoNo()` truy vấn mã đơn hàng mới nhất thực tế trong DB theo tiền tố tháng `SO-YYMM-`, lấy số thứ tự lớn nhất hiện tại + 1.
2. Bổ sung vòng lặp kiểm tra tính duy nhất tuyệt đối (`while (existing)`) trong DB trước khi cấp mã, đảm bảo 100% không bao giờ bị trùng lặp mã đơn.
3. Cập nhật ở cả 2 vị trí: Tạo đơn hàng mới (`createSalesOrder`) và Chuyển Báo Giá thành Đơn Hàng (`convertQuotationToSO`).

### Bài học

> ⚠️ **RULE 55: Tuyệt đối không bao giờ dùng `count() + 1` để sinh mã chứng từ UNIQUE (SO, PO, DO, INV). Phải luôn query mã lớn nhất thực tế (`findFirst` desc) + kiểm tra trùng lặp.**

---

## BUG-034: Lỗi Chữ Tàng Hình / Trắng Trên Nền Trắng Thẻ Xuất Kho (DO Cards)

**Ngày:** 2026-08-08
**Severity:** 🟡 High — Giao diện thẻ Xuất Kho (DO) trên WMS hiển thị khối trắng bị che mất chữ.

### Triệu chứng
- Khi truy cập tab **Xuất Kho (DO)** trên trang WMS (`/dashboard/warehouse`), các ô chứa thông tin sản phẩm bên trong thẻ đơn hàng biến thành khối màu trắng tinh, chữ bên trong tàng hình không đọc được.

### Nguyên nhân gốc rễ
1. Trang WMS chạy theo Light Theme (giao diện sáng nền `#FFFFFF`).
2. Thẻ DO cũ khai báo màu nền tối `#0F1D2B` và `#142433`. `globals.css` tự động ánh xạ các mã màu tối này thành nền sáng `--color-lys-surface` (`#FFFFFF`).
3. Tên sản phẩm bên trong ô dùng mã màu chữ `#C8D8E4` (màu xanh nhạt). Vì `#C8D8E4` chưa được ánh xạ trong `globals.css`, màu chữ vẫn giữ nguyên màu xanh nhạt trên nền trắng `#FFFFFF`, gây ra hiện tượng chữ tàng hình.

### Cách fix
1. Thiết kế lại toàn bộ thẻ DO trong `DeliveryOrderTab.tsx` theo chuẩn Light Theme: Thẻ nền `#FFFFFF`, ô sản phẩm nền `#F8FAFC`, chữ tên sản phẩm màu Slate Đậm `#0F172A` (rõ nét 100%), số lượng màu Amber `#D97706`.
2. Bổ sung ánh xạ màu `#C8D8E4` ➔ `var(--color-lys-ivory)` (`#0F172A`) trong `globals.css` để ngăn ngừa lỗi tương tự ở các component khác.

### Bài học

> ⚠️ **RULE 56: Khi thiết kế component trong theme chuyển đổi, tất cả các ô container và màu chữ bên trong BẮT BUỘC phải đi cặp màu tương phản chuẩn (Dark Slate `#0F172A` trên nền sáng `#F8FAFC`).**

---

## BUG-035: Lỗi Foreign Key Constraint (`products_appellationId_fkey`) Khi Tạo Mới Sản Phẩm

**Ngày:** 2026-08-08  
**Severity:** 🔴 Critical — Không thể tạo sản phẩm mới khi chọn Vùng/Appellation trên giao diện web.

### Triệu chứng
- Khi tạo sản phẩm mới từ Drawer "Thêm Sản Phẩm Mới" (`/dashboard/products`), toast báo lỗi:  
  `Lỗi: Invalid prisma.product.create() invocation: Foreign key constraint violated on the constraint: 'products_appellationId_fkey'`

### Nguyên nhân gốc rễ
1. Trong CSDL Prisma, `WineRegion` đại diện cho Vùng rượu (Bordeaux, Burgundy, Tuscany...), còn `Appellation` đại diện cho vùng chỉ dẫn địa lý (Pauillac AOC, Margaux AOC, Pomerol AOC...).
2. Bảng `products` có khóa ngoại `appellationId` trỏ trực tiếp đến bảng `appellations.id`.
3. Tuy nhiên, ở giao diện `ProductDrawer.tsx`, component lại gọi hàm `getRegions()` (`prisma.wineRegion.findMany`) để đổ dữ liệu vào ô chọn "Vùng / Appellation".
4. Khi người dùng chọn một vùng (ví dụ "Bordeaux"), form gửi `form.regionId` (ví dụ `region-bordeaux` — ID của `WineRegion`) dưới dạng `appellationId`.
5. PostgreSQL kiểm tra ràng buộc `products_appellationId_fkey` và từ chối vì `region-bordeaux` thuộc bảng `wine_regions`, không tồn tại trong bảng `appellations`.

### Cách fix
1. Cập nhật `getAppellations` trong `actions.ts` để include tên và quốc gia của `region` đi kèm (`region: { select: { country: true, name: true } }`).
2. Sửa `ProductDrawer.tsx` và `ProductsClient.tsx` chuyển từ dùng `getRegions()` sang `getAppellations()`.
3. Cập nhật thẻ `<Select>` ô chọn Vùng/Appellation hiển thị danh sách Appellation kèm tên Vùng (ví dụ: `Pauillac AOC (Bordeaux)`).
4. Thêm xử lý mã lỗi `P2003` trong Server Action `createProduct` / `updateProduct` để trả về thông báo lỗi thân thiện nếu truyền sai ID tham chiếu.

### Bài học

> ⚠️ **RULE 57: Phải luôn kiểm tra kỹ định nghĩa quan hệ Schema (FK constraint). Nếu khóa ngoại trỏ vào `Appellation`, ô select bắt buộc phải nạp danh sách `Appellation` (chứa FK `Appellation.id`), không được nhầm lẫn với bảng cha `WineRegion`.**

---

## BUG-036: SWR Cache Stale Trên Tờ Trình, Cột Mã Cha Khách Hàng & Lỗi Chữ Tàng Hình Pháp Nhân

**Ngày:** 2026-08-08  
**Severity:** 🟡 Medium — Trạng thái tờ trình không đổi sau khi trình duyệt, cột mã cha hiển thị nhầm số chi nhánh và thông tin pháp nhân bị chìm chữ.

### Triệu chứng
1. Khi nhấn nút "Trình" duyệt tờ trình trên trang `/dashboard/proposals`, giao diện không thay đổi trạng thái từ Draft sang Pending Approval, các thẻ Stat Cards không phản hồi.
2. Trên trang Khách hàng (`/dashboard/customers`), cột `MÃ CHA` của công ty mẹ hiển thị `(2)` gây hiểu nhầm là mã cha bị hỏng.
3. Trên trang Cài đặt (`/dashboard/settings` tab Pháp Nhân & Kho), các ô thông tin Địa chỉ, Điện thoại, Email, Ngân hàng bị ẩn trắng không nhìn thấy. Nút "Chỉnh sửa" không bật được modal.

### Nguyên nhân gốc rễ
1. **Tờ trình**: Các Server Action (`submitProposal`, `processProposalApproval`, `createProposal`...) chỉ gọi `revalidatePath('/dashboard/proposals')` mà quên xóa cache SWR `revalidateCache('proposals')`. Dữ liệu SWR trả về bản ghi cũ trong bộ nhớ đệm 30s. Stat cards dùng `initialStats` server prop tĩnh thay vì tính toán động từ state `proposals`.
2. **Khách hàng**: Cột `MÃ CHA` cũ tự động fallback hiển thị số chi nhánh `(childrenCount)` nếu không có `parentCode`.
3. **Pháp nhân**: Các nhãn giá trị dùng `text-white` bị chìm trắng trên nền sáng, và `<EditEntityDrawer>` chưa được bao hàm trong JSX chính.

### Cách fix
1. Thêm `revalidateCache('proposals')` vào tất cả Server Action tờ trình; chuyển Stat Cards sang dùng `useMemo` tính từ `proposals` client state.
2. Sửa cột `MÃ CHA` chỉ hiển thị mã cha thực tế `row.parentCode` hoặc `—`, đưa chỉ số chi nhánh về badge Công ty.
3. Thay `text-white` bằng `style={{ color: '#E8F1F2' }}` trực tiếp trên các trường thông tin Pháp nhân và gắn `<EditEntityDrawer>` vào JSX.

### Bài học

> ⚠️ **RULE 58: Mọi Server Action cập nhật DB phải gọi đồng thời `revalidateCache('<prefix>')` để xóa SWR in-memory cache, tránh trả về dữ liệu cũ cho client.**

---

## BUG-037: Diễn Giải / Ghi Chú Đơn Hàng Bị Ẩn Trên Chi Tiết & Trang In

**Ngày:** 2026-08-08  
**Severity:** 🟡 Medium — Ghi chú/diễn giải đơn hàng người dùng nhập không xuất hiện trên chi tiết đơn hàng, trang in SO, trang in DO và bị mất khi sửa đơn.

### Triệu chứng
1. Khi tạo đơn hàng có nhập "Diễn giải / Ghi chú đơn hàng" (`notes`), mở Drawer Chi tiết đơn hàng (`SODetailDrawer`) không thấy hiển thị dòng ghi chú này.
2. Khi bấm "In Đơn" (Sales Order print `/dashboard/sales/print`) hoặc xem "Print Preview" (trong Drawer Tạo đơn) hoặc in phiếu xuất kho (Delivery Order print `/dashboard/warehouse/print`), nội dung ghi chú không xuất hiện trên bản in.
3. Khi mở Drawer Chỉnh sửa đơn hàng (`EditSODrawer`), ô ghi chú cũ không nạp lên và khi lưu sẽ làm mất ghi chú cũ.

### Nguyên nhân gốc rễ
1. **Drawer Chi tiết & Trang in SO/DO**: Trường `notes` thuộc model `SalesOrder` đã lưu thành công trong DB, nhưng component UI `SODetailDrawer`, `SalesOrderPrintPage`, `DOPrintPage` và `CreateSODrawer` (Print Preview) chưa render JSX hiển thị `notes`.
2. **Actions Print**: `getDOPrintDetail` trong `actions-print.ts` thiếu trường `soNotes: so.notes`.
3. **Drawer Edit SO**: `EditSODrawer.tsx` thiếu state `notes`, thiếu ô `<textarea>` nhập liệu và chưa nạp `detail.notes` khi khởi tạo.

### Cách fix
1. Thêm block hiển thị `detail.notes` trong `SODetailDrawer` (`SalesClient.tsx`).
2. Thêm block hiển thị `order.notes` trên trang in đơn hàng (`sales/print/page.tsx`) và `Print Preview Modal` (`CreateSODrawer.tsx`).
3. Bổ sung `soNotes: so.notes` vào `actions-print.ts` và render `data.soNotes` trên trang in phiếu xuất kho (`warehouse/print/page.tsx`).
4. Thêm state `notes`, nạp dữ liệu ban đầu, bổ sung ô `<textarea>` và truyền `notes` trong `EditSODrawer.tsx`.

### Bài học

> ⚠️ **RULE 59: Mọi trường văn bản ghi chú / diễn giải (`notes`, `memo`, `description`) được nhập ở form khởi tạo PHẢI được thiết kế đồng bộ hiển thị trên: 1) Drawer chi tiết, 2) Trang in (Print Page & Preview), 3) Form chỉnh sửa.**

---

## BUG-038: Số Lượng Thẻ Trạng Thái (Tab Counts) Không Lọc Theo Bộ Lọc Ngày / Tìm Kiếm

**Ngày:** 2026-08-08  
**Severity:** 🟡 Medium — Số lượng badge trên các tab trạng thái (Tất cả, Chờ KT, Đã XN, Huỷ...) hiển thị cố định tổng toàn bộ hệ thống, không thay đổi khi chọn bộ lọc ngày hay từ khóa tìm kiếm.

### Triệu chứng
Khi chọn bộ lọc ngày (ví dụ: "Hôm nay" 08/08/2026), bảng danh sách hiển thị 5 đơn hàng của ngày hôm nay, nhưng thanh thẻ trạng thái vẫn giữ nguyên con số tổng toàn thời gian: `Tất cả (11)`, `Chờ KT (4)`, `Đã XN (5)`, `Huỷ (2)`.

### Nguyên nhân gốc rễ
1. Hàm `getSOStatusCounts()` trong `actions.ts` không nhận tham số bộ lọc (`filters`). Hàm chỉ đếm `groupBy({ by: ['status'] })` trên toàn bộ bảng `sales_orders` không có điều kiện `where` cho ngày tạo, từ khóa, kênh, pháp nhân hay sales rep.
2. Hàm `getSalesPageData` khi nạp dữ liệu trang không truyền `filters` vào `getSOStatusCounts()`. Khi `onlyRows` là `true` (khi reload bảng), hàm trả về `statusCounts: {}`.

### Cách fix
1. Cập nhật `getSOStatusCounts(filters)` nhận đầy đủ các tham số bộ lọc (`search`, `dateFrom`, `dateTo`, `salesRepId`, `channel`, `legalEntityId`, `warehouseId`, `paymentTerm`, `pendingAction`) và áp dụng vào câu lệnh `where` của Prisma `groupBy`.
2. Cập nhật `getSalesStats(filters)` để các thẻ thống kê tổng doanh thu/số đơn cũng áp dụng bộ lọc đang chọn.
3. Trong `getSalesPageData`, truyền `filters` vào `getSOStatusCounts(filters)` và `getSalesStats(filters)`, đồng thời nạp `statusCounts` ngay cả khi `onlyRows` là `true`.

### Bài học

> ⚠️ **RULE 60: Các hàm tính toán số lượng thẻ gom nhóm (`groupBy` status counts, aggregate stats) PHẢI luôn nhận và áp dụng bộ lọc hiện tại (`dateFrom`, `dateTo`, `search`, v.v...) ngoại trừ chính tiêu chí phân loại của thẻ đó.**

---

## BUG-039: Thẻ Xuất Kho DO Không Hiển Thị Tên Khách Hàng và Mã SKU / Tên Sản Phẩm

**Ngày:** 2026-08-08  
**Severity:** 🟡 Medium — Các thẻ đơn chờ xuất kho (DO Cards) trên giao diện `/dashboard/warehouse` bị trống tên khách hàng và trống tên/mã sản phẩm.

### Triệu chứng
Trên giao diện tab **Xuất Kho (DO)**, thẻ `SO-2608-0013`, `SO-2608-0012`... chỉ hiển thị số lượng `x6`, `x1` ở góc phải, còn dòng tiêu đề khách hàng và các khung thông tin sản phẩm bị trống chữ.

### Nguyên nhân gốc rễ
1. Hàm `getSOsForDelivery()` trong `actions.ts` và `actions-do.ts` khi truy vấn Prisma trả về cấu trúc đối tượng lồng nhau: `customer: { name }` và `product: { productName, skuCode }`.
2. Giao diện `DeliveryOrderTab.tsx` truy cập trực tiếp các thuộc tính phẳng `so.customerName`, `line.productName`, `line.skuCode`. Do backend trả về đối tượng lồng nhau mà không map thành thuộc tính phẳng, các thuộc tính này bị `undefined`.

### Cách fix
1. Trong `getSOsForDelivery()` (`actions.ts` & `actions-do.ts`), map dữ liệu Prisma trả về dạng phẳng: `customerName: so.customer?.name`, `productName: l.product?.productName`, `skuCode: l.product?.skuCode`.
2. Trong `DeliveryOrderTab.tsx`, cập nhật hiển thị đồng thời **Mã SKU** (font bold monospace) + **Tên sản phẩm** + **Tên khách hàng** cùng với các fallback bảo vệ.

### Bài học

> ⚠️ **RULE 61: Mọi hàm Server Action trả dữ liệu danh sách cho component React UI PHẢI chuẩn hóa (map) các thuộc tính lồng (`customer.name` -> `customerName`, `product.productName` -> `productName`, `product.skuCode` -> `skuCode`) khớp đúng với TypeScript interface định nghĩa ở Client.**

---

## BUG-040: Lỗi Chọn Mã Hàng Sản Phẩm Trong Drawer Chuyển Kho do Dropdown Clipping & Blur Race Condition

**Ngày:** 2026-08-08  
**Severity:** 🔴 High — Người dùng không thể chọn sản phẩm khi tìm kiếm SKU trên Drawer Chuyển Kho Nội Bộ.

### Triệu chứng
1. Khi bấm gõ tìm kiếm SKU trên Drawer Chuyển Kho Nội Bộ (`CreateTransferDrawer`), danh sách sản phẩm bị che/cắt khung (clipping) do container bảng có `overflow-hidden` / `overflow-y-auto`.
2. Khi bấm chọn sản phẩm trong danh sách xổ xuống, sự kiện `onBlur` của ô input kích hoạt trước khiến dropdown tự đóng lại mà chưa ghi nhận giá trị vừa chọn.

### Nguyên nhân gốc rễ
1. Dropdown popover sử dụng `position: absolute` bên trong thẻ chứa bảng có `overflow-hidden`.
2. Lắng nghe sự kiện click thông thường trên option bị race condition với sự kiện `onBlur` của input text.

### Cách fix
1. Đặt `onMouseDown={(e) => { e.preventDefault(); onChange(p.id); setIsOpen(false); }}` trên option item để ngăn `onBlur` race condition.
2. Thêm `overflow-visible` cho container bảng và đặt z-index `z-[300]` cho danh sách popover.

### Bài học

> ⚠️ **RULE 62: Với mọi Combobox / Autocomplete Select component dạng Popover nằm trong Modal / Drawer / Scroll Table: 1) Đặt `onMouseDown` kèm `preventDefault()` trên option để tránh race condition với `onBlur`, 2) Container chứa bảng PHẢI có `overflow-visible` hoặc popover dùng Portal / Fixed Positioning z-index cao.**

---

## BUG-041: Thiếu Mã Số Thuế VAT & Tên Công Ty Xuất Hóa Đơn Chi Nhánh Con Khi Xuất Excel HĐĐT

**Ngày:** 2026-08-08  
**Severity:** 🟡 Medium — File Excel xuất báo cáo đơn bán hàng phục vụ upload Hóa đơn điện tử (MISA, VNPT, Viettel S-Invoice) bị trống Mã số thuế và Tên công ty đối với các đơn hàng lên cho chi nhánh con (nhà hàng).

### Triệu chứng
Đơn hàng lên cho nhà hàng chi nhánh con (vd: `HR10114-01` Mediterraneo Italian Restaurant) khi xuất Excel bị trống MST và Tên công ty VAT, dù công ty mẹ (`HR10114` Mediterraneo) đã có MST `0110538425` và tên công ty đăng ký thuế.

### Nguyên nhân gốc rễ
1. Các nhà hàng / chi nhánh con không lưu MST riêng mà sử dụng chung Mã số thuế của Công ty Mẹ / Công ty Chủ quản.
2. Hàm `exportSalesOrdersExcel` chỉ kiểm tra thuộc tính trực tiếp `o.customer.taxId` và `o.customer.vatCompanyName` mà chưa query thuộc tính của `o.customer.parent`.

### Cách fix
1. Cập nhật `exportSalesOrdersExcel` query thêm `parent: { select: { taxId, vatCompanyName, vatAddress, vatEmail } }`.
2. Áp dụng logic fallback: `taxId = o.customer.taxId || o.customer.parent?.taxId || ''`, `vatCompanyName = o.customer.vatCompanyName || o.customer.parent?.vatCompanyName || o.customer.name`.
3. Tích hợp API tự động tra cứu Tổng cục Thuế GDT (`api.vietqr.io/v2/business/`) và đồng bộ dữ liệu MST công ty mẹ xuống chi nhánh con.

### Bài học

> ⚠️ **RULE 63: Mọi câu truy vấn dữ liệu Hóa đơn VAT / Báo cáo Xuất HĐĐT cho Khách hàng PHẢI có cơ chế fallback tự động kế thừa Mã số thuế (`taxId`), Tên công ty (`vatCompanyName`), và Địa chỉ thuế (`vatAddress`) từ Công Ty Mẹ (`parent`) nếu Chi nhánh con chưa nhập riêng.**

---

## BUG-042: Thủ Kho Nhìn Thấy Nút Xuất Hóa Đơn & Nút Tạo Đơn Hàng Do Thiếu Kiểm Tra RBAC Trên UI & Server Action

**Ngày:** 2026-08-08  
**Severity:** 🔴 High — Vi phạm phân quyền RBAC: Nút `+ Xuất Hóa Đơn` và `+ Tạo Đơn Mới` hiển thị cho người dùng role `Thủ Kho` trong khi Thủ Kho không có quyền Hóa đơn VAT (`TAX:CREATE`) hay Tạo đơn hàng (`SLS:CREATE`).

### Triệu chứng
1. Khi đăng nhập vai trò `Thủ Kho` mở chi tiết Đơn bán hàng, giao diện vẫn hiển thị nút `+ Xuất Hóa Đơn` và nút `Bấm vào đây để Xuất / Gắn Hóa Đơn VAT`.
2. Hàm `createARInvoiceForSO` chỉ gọi `requireAuth()`, chưa gọi `requirePermission('TAX', 'CREATE')` để kiểm tra phân quyền tài chính/hóa đơn.
3. Nút `+ Tạo Đơn Mới` trên thanh công cụ `SalesClient.tsx` chưa được ẩn đối với role `Thủ Kho`.

### Nguyên nhân gốc rễ
1. Trạng thái hiển thị nút bấm trên Client Component chưa được truyền và kiểm tra mảng quyền `userPermissions` / `userRoles`.
2. Server Actions `createARInvoiceForSO` và `generatePOSVATInvoice` thiếu lớp bảo vệ `requirePermission` hoặc check vai trò người dùng trước khi thao tác DB.

### Cách fix
1. **Server Guard**: Thêm kiểm tra quyền `TAX:CREATE`, `TAX:WRITE`, `FIN:WRITE`, `KE_TOAN`, `ACCOUNTANT`, `CEO`, `SYS:ADMIN` vào `createARInvoiceForSO` (`sales/actions.ts`) and `generatePOSVATInvoice` (`pos/actions.ts`). Nếu không có quyền, Server Action lập tức chặn và trả lỗi.
2. **Client UI Guard**: Truyền `userPermissions` từ `sales/page.tsx` xuống `SalesClient.tsx`.
3. Khởi tạo `canCreateInvoice` và `canCreateSO` trong `SalesClient.tsx` và bọc toàn bộ nút `+ Xuất Hóa Đơn`, `+ Tạo Đơn Mới` bằng điều kiện kiểm tra quyền.

### Bài học

> ⚠️ **RULE 64: Mọi nút bấm tác động đến Dữ liệu / Tài chính / Hóa đơn (vd: Xuất Hóa Đơn, Tạo Đơn, Duyệt Đơn, Duyệt Kế Toán) PHẢI được bảo vệ bằng điều kiện phân quyền RBAC ở CẢ HAI LỚP: 1) Client UI (ẩn nút bấm nếu `!canPerformAction`), 2) Server Action (gọi `requirePermission` hoặc check role từ Session trước khi ghi DB).**

---

## BUG-043: Kế Toán & Trưởng Phòng Không Hiển Thị Nút Duyệt Tờ Trình Cơ Chế Giá Do Hardcode Điều Kiện isCEO

**Ngày:** 2026-08-08  
**Severity:** 🟡 Medium — Tài khoản Kế toán và Trưởng phòng kinh doanh vào trang Tờ trình Cơ chế giá không thấy nút Duyệt dù đã tới lượt duyệt của họ.

### Triệu chứng
1. Đăng nhập tài khoản vai trò Kế toán (`KE_TOAN`) hoặc Trưởng phòng (`SALES_MGR`), vào mục Duyệt Cơ Chế Giá (`/dashboard/proposals`).
2. Tờ trình ở trạng thái chờ duyệt (ví dụ: `currentLevel === 2` - lượt Kế toán duyệt) nhưng danh sách thẻ, bảng danh sách và Drawer chi tiết đều không hiển thị nút Duyệt / Từ chối / Trả lại.

### Nguyên nhân gốc rễ
1. Trong `ProposalsClient.tsx`, điều kiện hiển thị nút Duyệt bị ràng buộc cứng: `{isPending && isCEOLevel && isCEO && (...)}`.
2. Hệ thống kiểm tra vai trò người dùng bằng thuộc tính `isCEO = userRoles.includes('CEO')` và `isCEOLevel = p.currentLevel === 3`, dẫn tới chỉ có CEO duyệt ở Cấp 3 mới thấy nút Duyệt, còn Cấp 1 (Trưởng phòng) và Cấp 2 (Kế toán) hoàn toàn bị ẩn nút.

### Cách fix
1. Xây dựng hàm trợ giúp `canApproveAtLevel(level, userRoles)` trong `ProposalsClient.tsx` kiểm tra linh hoạt theo từng cấp:
   - Level 1: `SALES_MGR`, `SALES_ADMIN`, `MANAGER`, `TP`, `TRUONG_PHONG`, `ADMIN`, `CEO`.
   - Level 2: `KE_TOAN`, `CHIEF_ACCOUNTANT`, `ACCOUNTANT`, `ACCOUNTING`, `KT`, `KE_TOAN_TRUONG`, `ADMIN`, `CEO`.
   - Level 3: `CEO`, `BOD`, `DIRECTOR`, `GIAM_DOC`, `ADMIN`.
2. Thay thế toàn bộ điều kiện `isPending && isCEOLevel && isCEO` bằng `canApproveThis = isPending && canApproveAtLevel(p.currentLevel, userRoles)` trên danh sách thẻ, bảng dữ liệu và Drawer chi tiết.

### Bài học

> ⚠️ **RULE 65: Đối với quy trình phê duyệt nhiều cấp (Multi-level Approval Workflow), điều kiện hiển thị nút Duyệt trên giao diện KHÔNG ĐƯỢC hardcode theo 1 role duy nhất (như CEO), mà PHẢI dựa theo bảng ánh xạ vai trò linh hoạt tương ứng với cấp duyệt hiện tại (`currentLevel`) của tài liệu.**

---

## BUG-044: Tài Khoản Kế Toán Không Xem Được Danh Sách Khách Hàng (Chưa có khách hàng nào) Do Lỗi Alias Role và Quyền MDM:READ

**Ngày:** 2026-08-08  
**Severity:** 🔴 High — Người dùng vai trò Kế toán (`ketoan@lyscellars.com` / `Dinh (Kế toán)`) truy cập trang Khách Hàng (`/dashboard/customers`) bị báo "Chưa có khách hàng nào" (0 khách hàng).

### Triệu chứng
1. Đăng nhập tài khoản `Dinh (Kế toán)` vào trang Danh sách Khách Hàng (`/dashboard/customers`).
2. Màn hình chỉ hiển thị: "B2B: Khách sạn, nhà hàng, phân phối, VIP retail — 0 khách hàng", Tổng KH: 0, "Chưa có khách hàng nào".

### Nguyên nhân gốc rễ
1. Hàm `hasRole(user, 'Kế Toán', 'KE_TOAN')` chỉ kiểm tra đúng chính xác 2 chuỗi tên role đó. Nếu trong Database vai trò của user được lưu dưới các biến thể tên gọi như `ACCOUNTANT`, `ACCOUNTING`, `CHIEF_ACCOUNTANT`, `KE_TOAN_TRUONG`, `Kế toán`, hệ thống sẽ coi user đó KHÔNG PHẢI Kế toán.
2. Khi `!hasRole(user, ..., 'Kế Toán', 'KE_TOAN')` trả về `true` và user có role `Sales Rep` hoặc mặc định, hệ thống tự ép điều kiện `where.salesRepId = user.id`. Vì Kế toán không phụ trách trực tiếp làm Sale Rep cho khách hàng nào, truy vấn trả về 0 kết quả.
3. Nếu role của Kế toán trong DB chưa có quyền `MDM:READ`, `requirePermission('MDM', 'READ')` ném ngoại lệ làm cho `getCustomers()` thất bại và `page.tsx` bắt lỗi trả về danh sách rỗng (`rows: []`).

### Cách fix
1. Trong `src/lib/session.ts`, bổ sung bảng ánh xạ đồng bộ vai trò `ROLE_ALIASES`:
   - `KE_TOAN` / `Kế Toán` tự động ánh xạ bao gồm tất cả các alias: `['KE_TOAN', 'Kế Toán', 'Kế toán', 'ACCOUNTANT', 'ACCOUNTING', 'CHIEF_ACCOUNTANT', 'KE_TOAN_TRUONG', 'Kế toán trưởng']`.
2. Cập nhật `hasRole` tự động mở rộng (expand) danh sách vai trò cần kiểm tra thông qua `ROLE_ALIASES`.
3. Cập nhật `hasPermission`: Tự động cấp quyền `READ` cho tài khoản Kế toán (`Kế Toán`, `KE_TOAN`) đối với các module dữ liệu danh mục & tài chính (`MDM`, `FIN`, `TAX`, `SLS`, `PRC`, `CNT`, `CST`, `RPT`, `STM`, `DSH`, `WMS`, `TRS`).

### Bài học

> ⚠️ **RULE 66: Hàm `hasRole` và `hasPermission` PHẢI sử dụng cơ chế Bảng Ánh Xạ Đồng Bộ Alias (`ROLE_ALIASES`) và mặc định cho phép Kế toán (`KE_TOAN`) truy cập READ các module Danh mục (`MDM`), Đơn hàng (`SLS`), Tài chính (`FIN`), Hóa đơn (`TAX`) để tránh tình trạng lọc nhầm `salesRepId` hoặc ném ngoại lệ thiếu quyền khi người dùng đăng nhập bằng các vai trò kế toán khác nhau.**

---

## BUG-045: Tờ Trình Giá (`PRICE_ADJUSTMENT`) Đã Phê Duyệt Nhưng Không Tự Động Đẩy Dữ Liệu Vào Bảng Giá Khách Hàng (`CustomerPriceRule`)

**Ngày:** 2026-08-09  
**Severity:** 🟠 Medium — Tờ trình cơ chế giá (như TT-2026-006) đã duyệt/hoàn tất nhưng dữ liệu giá không được tự động đồng bộ sang bảng quy tắc giá khách hàng (`CustomerPriceRule`).

### Triệu chứng
1. Tờ trình `TT-2026-006` (Đề xuất cơ chế giá cho khách hàng Villa Des Fleurs) chuyển trạng thái `CLOSED` / `APPROVED`.
2. Kiểm tra Bảng giá khách hàng (`/dashboard/price-list`, tab Customer Rules) cho Villa Des Fleurs vẫn trống (`0 rules`), làm cho báo giá và đơn hàng không áp dụng được giá ưu đãi đã duyệt.

### Nguyên nhân gốc rễ
Hàm phê duyệt tờ trình `processProposalApproval` và cập nhật trạng thái `updateProposalStatus` trong `src/app/dashboard/proposals/actions.ts` chỉ thay đổi trạng thái của bản ghi `Proposal` (`status = 'APPROVED'` / `'CLOSED'`) mà không có logic tự động ghi/cập nhật danh mục mặt hàng từ `ProposalPriceItem` và % chiết khấu `discountPct` sang bảng `CustomerPriceRule`.

### Cách fix
1. Tạo script `scripts/sync-tt-2026-006.ts` thực thi đồng bộ ngay 135 quy tắc giá (`SPECIAL_PRICE` và `FIXED_DISCOUNT`) cho khách hàng Villa Des Fleurs từ tờ trình `TT-2026-006`.
2. Xây dựng hàm `syncProposalToCustomerPriceRules(proposalId)` trong `src/app/dashboard/proposals/actions.ts` tự động trích xuất `priceItems` và `discountPct` từ Tờ Trình để tạo/cập nhật `CustomerPriceRule`.
3. Tích hợp gọi `syncProposalToCustomerPriceRules` trong `processProposalApproval` (khi `newStatus === 'APPROVED'`) và `updateProposalStatus` (khi `status === 'CLOSED'`).

### Bài học

> ⚠️ **RULE 67: Mọi luồng phê duyệt Tờ trình Đề xuất Giá (`PRICE_ADJUSTMENT` / `PRICE_POLICY`) khi được duyệt hoàn tất (chuyển sang `APPROVED` hoặc `CLOSED`) PHẢI tự động kích hoạt hàm đồng bộ `syncProposalToCustomerPriceRules` để chuyển hóa danh mục giá/chiết khấu đề xuất sang bảng Quy tắc Giá Khách hàng (`CustomerPriceRule`), đảm bảo giá ưu đãi có hiệu lực ngay lập tức khi tạo Đơn hàng/Báo giá.**

---

## BUG-046: Lỗi Lưu Tờ Trình Mới — Trùng Mã `proposalNo` (`Unique constraint failed on the fields: ('proposalNo')`)

**Ngày:** 2026-08-09  
**Severity:** 🔴 High — Người dùng bấm "Lưu Bản Nháp" hoặc "Tạo Tờ Trình" bị báo lỗi từ chối lưu do trùng mã `proposalNo`.

### Triệu chứng
Khi tạo tờ trình mới, hệ thống hiển thị thông báo lỗi browser alert:
`Invalid prisma.proposal.create() invocation: Unique constraint failed on the fields: ('proposalNo')`

### Nguyên nhân gốc rễ
1. Hàm `generateProposalNo()` sử dụng truy vấn `findFirst({ where: { proposalNo: { startsWith: 'TT-2026-' } }, orderBy: { proposalNo: 'desc' } })`.
2. Do việc sắp xếp chuỗi trong PostgreSQL (alphabetical order), mã tờ trình tùy chỉnh dạng chuỗi chữ như `TT-2026-LUKLAK-5PCT` bị xếp đứng trên các mã số chuẩn `TT-2026-006` (chữ 'L' > '0' theo thứ tự ASCII).
3. Hàm lấy phần tử cuối cùng `proposalNo.split('-').pop()` thu được chuỗi `'5PCT'`.
4. `parseInt('5PCT', 10)` trong JavaScript bóc tách phần số đứng đầu ra `5` -> `seq = 5 + 1 = 6` -> sinh ra mã `TT-2026-006`.
5. Mã `TT-2026-006` đã tồn tại sẵn trong Cơ sở dữ liệu, dẫn tới câu lệnh `prisma.proposal.create()` bị lỗi vi phạm ràng buộc duy nhất (`Unique constraint failed`).

### Cách fix
1. Trong `src/app/dashboard/proposals/actions.ts`, sửa lại hàm `generateProposalNo()`:
   - Truy vấn danh sách mã tờ trình trong năm.
   - Dùng Regex `^TT-YYYY-(\d+)$` bóc tách và lọc chính xác các mã có phần đuôi là số thứ tự thuần túy để xác định `maxSeq` thực tế.
   - Thêm vòng lặp kiểm tra va chạm `while (await prisma.proposal.findUnique({ where: { proposalNo } }))` để đảo bảo không bao giờ sinh ra mã đã tồn tại.

### Bài học

> ⚠️ **RULE 68: Hàm tự động sinh mã số chứng từ (`generateCode` / `generateProposalNo`) KHÔNG ĐƯỢC dùng `findFirst` sắp xếp chuỗi `orderBy: { code: 'desc' }` để cắt số cuối, vì các mã chứa hậu tố chữ (custom slug) sẽ làm sai lệch thứ tự alphabet và hàm `parseInt` sẽ sinh trùng mã cũ. PHẢI dùng Regex lọc các mã số chuẩn và thêm bước kiểm tra chống trùng lặp (`findUnique`).**

---

## BUG-039: Stock Count Printable Audit Report Hardcoded Company Name & DRAFT Editing

**Ngày:** 2026-08-09  
**Severity:** 🟡 Medium — Biên bản kiểm kê A4 hiển thị cứng tên công ty cũ thay vì tên Pháp Nhân của Kho, và phiếu Nháp vẫn cho phép nhập đếm.

### Triệu chứng
1. Mẫu in Biên bản kiểm kê A4 hiển thị cứng tên "CÔNG TY TNHH LY CELLARS" cho tất cả các kho, không lấy theo Pháp Nhân đã gán cho Kho đó trong cài đặt.
2. Phiếu kiểm kê ở trạng thái Nháp (`DRAFT`) vẫn nhận số lượng nhập đếm.

### Nguyên nhân gốc rễ
1. Hàm `getStockCountDetail()` trong `actions.ts` chưa include relation `warehouse.legalEntity`.
2. Hàm `recordCountLine` và `recordMobileCountLine` chưa đặt chốt chặn kiểm tra `session.status === 'DRAFT'`.

### Cách fix
1. Thêm `legalEntity` vào query select `warehouse` trong `getStockCountDetail()` và truyền `legalEntityName`, `legalEntityTaxId`, `legalEntityAddress` ra `PrintableAuditReport.tsx`.
2. Thêm validation chặn lưu khi `session.status === 'DRAFT'` hoặc `APPROVED`/`CANCELLED`.

### Bài học

> ⚠️ **RULE 69: Mẫu in chứng từ hành chính A4 (Phiếu kiểm kê, Phiếu xuất kho, Hóa đơn) BẮT BỤC phải lấy tên Đơn vị / Pháp nhân (`legalEntity`) động từ cài đặt Kho / Chi nhánh tương ứng, không được ghi nhận giá trị cứng (hardcoded string) trong giao diện.**

---

## BUG-040: WMS Delivery Order Default Warehouse Resolved Wrong Legal Entity

**Ngày:** 2026-08-09  
**Severity:** 🔴 High — Nguy cơ xuất nhầm hàng từ kho của Pháp nhân khác (VD: Đơn hàng thuộc Thắng Ân nhưng hệ thống tự động chọn Kho Showroom Lys).

### Triệu chứng
Khi mở drawer **Nhặt Hàng & Tạo DO** cho một Đơn Bán Hàng (`SO-2608-0021` thuộc Pháp nhân Thắng Ân - TA), mục **Kho Xuất Bán (Tự Động Mặc Định)** tự động nạp **Kho Showroom (Lys)** (thuộc Pháp nhân Ly's Cellar - LC) thay vì Kho Thắng Ân (GVM).

### Nguyên nhân gốc rễ
1. Type interface của mảng `warehouses` trong `DeliveryOrderTab.tsx` và `CreateDODrawer` ban đầu bị đứt gãy kiểu dữ liệu (thiếu `legalEntityId`, `legalEntityCode`).
2. Bên trong `CreateDODrawer` tồn tại một hàm trùng tên `resolveWarehouseForSO()` nội bộ (inner closure override), hàm này sử dụng logic lọc cũ và ghi đè lên hàm xuất chung.
3. Component `CreateDODrawer` nhận prop `warehouses` tĩnh từ cha mà không tự động fetch lại danh sách kho mới nhất từ Server Action `getWarehouses()`, đồng thời dropdown `renderWarehouseSelect()` thiếu logic lọc đa tầng Pháp Nhân.

### Cách fix
1. Thêm `legalEntity: { select: { code: true, name: true } }` vào cả 2 query `getSOsForDelivery()` và `getWarehouses()`.
2. Loại bỏ hàm trùng tên nội bộ bên trong `CreateDODrawer`, bắt buộc 100% giao diện dùng chung hàm `resolveWarehouseForSO(targetSO, warehouses)`.
3. Trong `CreateDODrawer`, khởi tạo state `currentWhs` và tự động gọi `getWarehouses()` trong `useEffect` khi mở modal để đảm bảo danh sách kho luôn tươi mới 100% từ Database.
4. Cập nhật `renderWarehouseSelect()` áp dụng bộ lọc đa tầng Pháp Nhân (ID $\rightarrow$ Code $\rightarrow$ Name) cho danh sách kho xuất bán.

### Bài học

> ⚠️ **RULE 70: Khi viết các helper function xử lý logic khớp nối (như `resolveWarehouseForSO`), BẮT BỤC phải khai báo exported function ở cấp module và KHÔNG ĐƯỢC khai báo hàm trùng tên bên trong Component con (`CreateDODrawer`). Các Modal/Drawer độc lập BẮT BỤC phải có cơ chế tự động re-fetch danh sách danh mục (Kho, Pháp Nhân) để đảm bảo không bị dính dữ liệu đứt gãy từ prop cha.**

---

## BUG-041: Internal Stock Transfers (TransferOrder) Missing from NXT Summary & Movement Reports

**Ngày:** 2026-08-13  
**Severity:** 🔴 High — Sai lệch báo cáo Nhập Xuất Tồn kho khi có giao dịch Điều Chuyển Nội Bộ.

### Triệu chứng
Phiếu Chuyển Kho `TO-2608-0001` ở trạng thái **Đã Nhận Hàng (`RECEIVED`)** (chuyển 120 chai từ Kho Thường Tín về Kho Thắng Ân), tuy nhiên khi kiểm tra **Báo Cáo Nhập Xuất Tồn Kho** (Tab Báo Cáo NXT Kho & Sổ Chi Tiết Giao Dịch Kho), không ghi nhận bất kỳ giao dịch Nhập/Xuất nào cho phiếu chuyển này.

### Nguyên nhân gốc rễ
1. Trong `src/app/dashboard/warehouse/actions-nxt.ts`, hàm `getWarehouseNXTReport()` chỉ tổng hợp số lượng Nhập từ `GoodsReceiptLine` (Phiếu Nhập Mua PO) và số lượng Xuất từ `DeliveryOrderLine` (Phiếu Xuất Bán SO).
2. Tương tự, hàm `getStockMovements()` chỉ query dòng Nhập `GoodsReceiptLine` (`docType: 'GR'`) và dòng Xuất `DeliveryOrderLine` (`docType: 'DO'`).
3. Dữ liệu từ bảng `TransferOrderLine` (`TRANSFER_IN` và `TRANSFER_OUT`) hoàn toàn bị bỏ qua trong cả 4 chỉ số: Tồn Đầu Kỳ, Nhập Trong Kỳ, Xuất Trong Kỳ và Sổ Chi Tiết Thẻ Kho.

### Cách fix
1. Trong `getWarehouseNXTReport()`, bổ sung aggregate `prisma.transferOrderLine.groupBy()` cho cả:
   - **Nhập điều chuyển đầu kỳ & trong kỳ (`TRANSFER_IN`)**: Nhóm các phiếu có `status: 'RECEIVED'` theo `toWarehouseId`.
   - **Xuất điều chuyển đầu kỳ & trong kỳ (`TRANSFER_OUT`)**: Nhóm các phiếu có `status: { in: ['IN_TRANSIT', 'RECEIVED'] }` theo `fromWarehouseId`.
2. Tính toán tổng `opIn`, `opOut`, `inQty`, `outQty` bao gồm cả giao dịch điều chuyển kho.
3. Trong `getStockMovements()`, bổ sung query lấy danh sách dòng điều chuyển `TRANSFER_IN` và `TRANSFER_OUT` để đưa vào Sổ Chi Tiết Thẻ Kho (Ledger), sắp xếp theo mốc thời gian và tính tồn lũy kế running balance chính xác.

### Bài học

> ⚠️ **RULE 71: Khi xây dựng Báo cáo Nhập Xuất Tồn (NXT) hoặc Sổ Thẻ Kho (Stock Movement Ledger), BẮT BỤC phải tổng hợp đầy đủ TẤT CẢ các luồng nhập/xuất kho của hệ thống bao gồm: Nhập mua hàng (`GR`), Xuất bán hàng (`DO`), Nhập/Xuất điều chuyển nội bộ (`TRANSFER_IN` / `TRANSFER_OUT`), và Điều chỉnh kiểm kê (`ADJ`). Không được chỉ query duy nhất PO/SO.**

---

## BUG-042: GDT Tax E-Invoice Integration Returning HTTP 500 "Search params {null} is invalid"

**Ngày:** 2026-08-13  
**Severity:** 🔴 High — Đăng nhập Cổng Thuế (`hoadondientu.gdt.gov.vn`) thành công nhưng không kéo được danh sách Hóa Đơn Điện Tử.

### Triệu chứng
Khi người dùng nhập mã Captcha và ấn **"Đăng Nhập & Đồng Bộ Hóa Đơn"** tại màn hình Tra Cứu Thuế (`/dashboard/tax`), giao diện trả về thông báo lỗi:
`❌ Đăng nhập thành công nhưng không thể tải danh sách hóa đơn từ Cổng Thuế (Mã lỗi HTTP 500: Search params {null} is invalid).`

### Nguyên nhân gốc rễ
1. Backend Cổng Thuế Thuế Việt Nam (`hoadondientu.gdt.gov.vn`) sử dụng FIQL (Feed Item Query Language) / RSQL parser để xử lý tham số tìm kiếm `search` trong URL query string.
2. Trong `src/app/dashboard/tax/actions.ts`, hàm `fetchGdtInvoicesAction` trước đây gửi request GET không có tham số `search` (`?sort=tdlap:desc&size=50&page=0`) hoặc gửi body POST không đúng chuẩn GET API của GDT.
3. Khi Spring Boot backend của Cổng Thuế nhận request thiếu tham số `search` hoặc `search` không đúng cú pháp FIQL, controller truyền giá trị `null` vào parser dẫn tới văng lỗi `Search params {null} is invalid` và trả về HTTP 500.

### Cách fix
1. Cập nhật `fetchGdtInvoicesAction` trong `src/app/dashboard/tax/actions.ts` truyền đúng cú pháp FIQL search parameter mà Cổng Thuế yêu cầu:
   - Candidate 1: `sort=tdlap:desc&size=${size}&page=${page}&search=tdlap=ge=${startOfYearStr}T00:00:00;tdlap=le=${todayStr}T23:59:59`
   - Candidate 2: `sort=tdlap:desc&size=${size}&page=${page}&search=tdlap=ge=${startOfYearStr};tdlap=le=${todayStr}`
   - Candidate 3: `sort=tdlap:desc&size=${size}&page=${page}&search=tdlap=ge=${startOfYearStr}T00:00:00`
2. Duyệt tuần tự danh sách các cú pháp FIQL hợp lệ cho tới khi nhận kết quả `HTTP 200 OK` từ Cổng Thuế.

### Bài học

> ⚠️ **RULE 72: Khi tích hợp API với Cổng Hóa Đơn Điện Tử Thuế (`hoadondientu.gdt.gov.vn`), tham số `search` trên endpoint `/api/query/invoices/sold` và `/api/query/invoices/purchase` BẮT BỤC phải tuân theo chuẩn FIQL format (ví dụ: `search=tdlap=ge=01/01/2026T00:00:00;tdlap=le=13/08/2026T23:59:59`). Bỏ trống hoặc gửi sai định dạng `search` sẽ khiến Cổng Thuế trả lỗi HTTP 500 "Search params {null} is invalid".**

---

## BUG-045: Báo Cáo Nhập Xuất Tồn Sai Tồn Đầu Kỳ & Sai Số Liệu Luân Chuyển Khi Lọc Tất Cả Kho

**Ngày:** 2026-08-13  
**Severity:** 🔴 High — Tồn đầu kỳ bị tính bằng 0 làm tồn cuối kỳ âm (ví dụ: -2 chai), luân chuyển kho nội bộ bị cộng dồn thổi phồng nhập/xuất toàn công ty, không đồng bộ với dropdown chọn kho ở thanh Header.

### Triệu chứng
1. Khi tra cứu Báo Cáo Nhập Xuất Tồn Kho (`/dashboard/warehouse` -> Tab Báo Cáo Nhập Xuất Tồn), số lượng Tồn Đầu Kỳ hiển thị `0 chai` đối với các sản phẩm có lô hàng khởi tạo/nhập trực tiếp (`StockLot`), dẫn tới Tồn Cuối Kỳ bị âm dù tồn thực tế trong kho > 270 chai.
2. Khi lọc **"Tất cả các kho"**, các phiếu điều chuyển nội bộ giữa 2 kho trong cùng công ty (ví dụ: Kho Thường Tín -> Kho Thắng Ân) bị cộng đồng thời vào cả **Tổng Nhập (+24)** và **Tổng Xuất (-24)** toàn công ty, thổi phồng tổng kim ngạch nhập/xuất dù tổng kho công ty không đổi.
3. Khi đổi kho ở dropdown thanh Header trên cùng (`WarehouseClient`), tab Báo Cáo Nhập Xuất Tồn không nhận được `selectedWarehouseId` nên vẫn hiển thị số liệu `"Tất cả các kho"`.
4. Bảng *"Phân bổ tồn kho thực tế theo vị trí"* ở panel bên phải không lọc vị trí kệ theo `warehouseId` được chọn.

### Nguyên nhân gốc rễ
1. Trong `src/app/dashboard/warehouse/actions-nxt.ts`, hàm `getWarehouseNXTReport()` và `getStockMovements()` trước đây chỉ aggregate số nhập từ `GoodsReceiptLine` (bảng phiếu nhập PO). Tuy nhiên, 550 lô hàng trong DB được khởi tạo/nhập trực tiếp dạng `StockLot` (không có dòng `GoodsReceiptLine`), khiến số tồn đầu kỳ và nhập trong kỳ bị tính bằng `0`.
2. Khi `warehouseId` không được truyền (`Tất cả các kho`), truy vấn `transferOrderLine` tự động match tất cả các phiếu chuyển nội bộ và cộng dồn vào cả `inQty` lẫn `outQty`.
3. Trong `WarehouseClient.tsx`, `<StockMovementTab />` không được truyền prop `selectedWarehouseId={selectedWH}`.
4. Trong `actions-nxt.ts`, hàm `getProductStockByLocation(productId)` thiếu tham số `warehouseId` nên luôn query tất cả vị trí thuộc mọi kho.

### Cách fix
1. Trong `actions-nxt.ts`:
   - Tính Tồn Đầu Kỳ và Nhập Trong Kỳ từ `StockLot` (`receivedDate < fromDate` và `gte fromDate lte toDate`, loại bỏ các lô chuyển kho `TRF-`).
   - Đưa điều kiện kiểm tra `warehouseId`: Chỉ cộng `TRANSFER_IN` / `TRANSFER_OUT` vào `inQty` / `outQty` khi người dùng lọc một kho cụ thể. Khi lọc **"Tất cả các kho"**, các giao dịch điều chuyển nội bộ không cộng vào tổng nhập/xuất của công ty.
   - Cập nhật `getProductStockByLocation(productId, warehouseId)` thêm lọc `location: { warehouseId }`.
2. Trong `StockMovementTab.tsx`:
   - Bổ sung prop `selectedWarehouseId?: string` và dùng `useEffect` để sync `warehouseId` filter state bất cứ khi nào người dùng chọn kho từ thanh Header.
   - Tự động re-query chi tiết thẻ kho và vị trí kệ kho tương ứng với `warehouseId`.
3. Trong `WarehouseClient.tsx`:
   - Truyền `selectedWarehouseId={selectedWH ?? undefined}` vào `<StockMovementTab />`.

### Bài học

> ⚠️ **RULE 73: Khi tính Báo cáo Nhập Xuất Tồn (NXT), BẮT BỤC phải tính nguồn nhập từ `StockLot` (lô hàng nhập/khởi tạo) song song với `GoodsReceiptLine`. Khi ở chế độ xem "Tất cả các kho" (All Warehouses), chuyển kho nội bộ (`TRANSFER_IN`/`TRANSFER_OUT`) là giao dịch nội bộ công ty (net effect = 0), KHÔNG ĐƯỢC cộng dồn làm tăng Tổng Nhập và Tổng Xuất của toàn doanh nghiệp.**

---

## BUG-046: Mẫu In Biên Bản Kiểm Kê A4 Lỗi Font Tiếng Việt, Sai Trạng Thái Chênh Lệch và Thiếu Cột Vintage Độc Lập

**Ngày:** 2026-08-14  
**Severity:** 🟡 Medium — Văn bản in A4 kiểm kê bị lỗi tách dấu tiếng Việt trên Windows, hiển thị "Khớp" sai lệch khi chưa nhập số đếm, và gom chung Tên sản phẩm với Niên vụ.

### Triệu chứng
1. Khi in/xem Biên bản kiểm kê A4 (`PrintableAuditReport.tsx`), các từ tiếng Việt có dấu ghép (như `THẮNG ÂN`, `TẦNG`, `Số`, `Mã phiếu`, `THÀNH PHẦN`, `Kế toán kho`, `KẾT QUẢ`, `Tồn Sổ Sách`, `Kiểm Thực Tế`) bị lỗi tách dấu thành 2 ký tự riêng lẻ (VD: `THẮ´NG ÂN`, `Tồ`n Sổ Sách`, `Kiểm Thực Tế´`).
2. Các dòng kiểm kê chưa đếm hoặc chưa nhập số thực tế (`qtyActual: null`), cột Chênh Lệch vẫn hiển thị chữ "Khớp" dù tồn sổ sách đang có số lượng (1, 60, 36, 11...).
3. Tên sản phẩm và Niên vụ (Vintage) bị gộp chung vào 1 cột `Tên Sản Phẩm & Vintage`.

### Nguyên nhân gốc rễ
1. Class `font-serif` trong Tailwind CSS ưu tiên font `Georgia` trên Windows trước `Times New Roman`. Font `Georgia` trên Windows không hỗ trợ đầy đủ các ký tự Unicode tiếng Việt tổ hợp/dựng sẵn (precomposed Unicode), dẫn đến việc bộ kết xuất font tách rời nguyên âm và dấu thanh/dấu mũ.
2. Logic kiểm tra chênh lệch `{variance === null || variance === 0 ? 'Khớp' : ...}` coi `null` (chưa kiểm) giống với `0` (khớp).
3. Cột bảng gộp chung Tên & Vintage vào 1 cột thay vì tách riêng theo tiêu chuẩn biểu mẫu kế toán kho.

### Cách fix
1. Cấu hình font chữ chuẩn văn bản hành chính Việt Nam (`Times New Roman, Times, Liberation Serif, serif`) cho toàn bộ tài liệu in A4 và bảng biểu, khắc phục 100% hiện tượng lỗi tách dấu tiếng Việt.
2. Sửa logic: nếu `qtyActual === null` thì hiển thị dấu gạch ngang `-`, chỉ hiển thị `Khớp` khi `qtyActual !== null` và `variance === 0`, hiển thị `+${variance}` (khi thừa) hoặc `${variance}` (khi thiếu).
3. Tách cột `Vintage` (Niên vụ) thành cột riêng biệt độc lập (10 cột tổng thể), căn giữa và định dạng font rõ ràng; điều chỉnh `colSpan={6}` ở dòng tổng cộng cuối bảng.

### Bài học

> ⚠️ **RULE 74: Các mẫu in chứng từ chuẩn A4 (Biên bản kiểm kê, Hóa đơn, Phiếu xuất nhập kho) BẮT BỤC phải khai báo font chuẩn hành chính `"Times New Roman", Times, "Liberation Serif", serif` thay vì `font-serif` (để tránh lỗi Windows tự động fallback sang `Georgia` làm bể dấu tiếng Việt). Các chỉ số chênh lệch kiểm kê khi `qtyActual === null` (chưa đếm) BẮT BỤC phải hiển thị `-` (không được hiển thị `Khớp`).**

---

## BUG-047: Phiếu Nhận Chuyển Kho (Receive TransferOrder) Bị Mất Thông Tin Niên Vụ (Vintage) Khi Sinh Lô Hàng Mới Ở Kho Đích

**Ngày:** 2026-08-14  
**Severity:** 🟡 Medium — Khi thủ kho nhận hàng điều chuyển kho nội bộ, lô hàng mới sinh ra ở kho nhận bị `vintage = null`.

### Triệu chứng
1. Tạo phiếu chuyển kho `TO-2608-0002` chuyển sản phẩm có niên vụ (ví dụ: `L20068` Vintage 2023, `L40010` Vintage 2025) từ Kho Thường Tín sang Kho Thắng Ân.
2. Khi xác nhận Đã Nhận Hàng (`RECEIVED`), bản ghi `StockLot` mới sinh ra tại Kho Thắng Ân bị trống niên vụ (`vintage = null`).
3. Khi tiếp tục tạo phiếu chuyển kho hoặc xuất bán từ kho nhận, danh sách Vintage bị rỗng hoặc không chọn được niên vụ tương ứng.

### Nguyên nhân gốc rễ
Trong `src/app/dashboard/transfers/actions.ts`, hàm `receiveTransferOrder` khi gọi `tx.stockLot.create({ data: { ... } })` đã bỏ sót trường `vintage: sourceLot?.vintage ?? null`.

### Cách fix
Bổ sung `vintage: sourceLot?.vintage ?? null` vào payload tạo `StockLot` trong hàm `receiveTransferOrder` để đảm bảo 100% lô hàng ở kho nhận kế thừa chính xác niên vụ từ lô hàng gốc ở kho xuất.

### Bài học

> ⚠️ **RULE 75: Khi thực hiện giao dịch Điều chuyển kho nội bộ (`TransferOrder`), hàm tạo `StockLot` ở Kho Đích BẮT BỤC phải sao chép đầy đủ các thuộc tính chất lượng của sản phẩm bao gồm Niên Vụ (`vintage: sourceLot?.vintage`), Đơn giá vốn (`unitLandedCost`), và Pháp nhân sở hữu (`ownerEntityId`).**

---

## BUG-048: Giao Diện Sơ Đồ Kho 2D Bị Lộn Xộn & Khó Tương Tác Trên Điện Thoại Di Động

**Ngày:** 2026-08-14  
**Severity:** 🟡 Medium — Bản đồ 2D sơ đồ kho trên điện thoại bị tràn khung, thanh panel chiếm hết chiều ngang và thiếu chế độ xem thẻ danh sách tiện lợi cho thủ kho.

### Triệu chứng
1. Khi mở Sơ đồ kho (`WarehouseMapTab`) trên màn hình điện thoại (< 500px), thanh công cụ bị vỡ nhiều dòng, sidebar chú thích 300px chiếm hết diện tích và không thể thao tác kéo/zoom bằng ngón tay.
2. Tọa độ các vị trí kho mới tạo bị rải rác không thẳng hàng.

### Nguyên nhân gốc rễ
1. Component `WarehouseMapTab.tsx` thiết kế ban đầu dựa trên sự kiện chuột desktop (`onMouseDown`, `onMouseMove`), thiếu touch gesture handlers (`onTouchStart`, `onTouchMove`, `onTouchEnd`).
2. Thiếu chế độ xem dạng thẻ danh sách (Card List Grid) tối ưu cho màn hình cảm ứng dọc của smartphone.

### Cách fix
1. Bổ sung chế độ chuyển đổi linh hoạt: **🗺️ Bản Đồ 2D** và **📋 Thẻ Vị Trí Pallet (Card Grid)** với bộ lọc theo từng Zone.
2. Tích hợp cảm ứng đa điểm: Kéo 1 ngón (`touch pan`), chụm/mở 2 ngón (`pinch-to-zoom`), và nút **🎯 Vừa Khung (Fit Screen)** tự động co giãn vừa vặn màn hình điện thoại.
3. Đồng bộ tọa độ ngăn nắp theo hàng lối cho Kho Thường Tín (Zone A: Khu Pallet Mới, Zone B: Khu Kho Cũ).
4. Thu gọn thanh Chú thích/Thống kê trên mobile thành Drawer/Bottom Sheet nổi.

### Bài học

> ⚠️ **RULE 76: Mọi màn hình sơ đồ không gian 2D (Warehouse Map, Floorplan) BẮT BỤC phải hỗ trợ: 1) Touch gestures (pan 1 ngón, pinch-to-zoom 2 ngón), 2) Nút tự động Fit Screen theo kích thước viewport, và 3) Chế độ xem phụ trợ dạng Thẻ Danh Sách (Responsive Card Grid) để tối ưu cho thao tác kiểm đếm bằng điện thoại di động của thủ kho.**

---

## BUG-049: Vercel Build Fail — Type Error 'purchasingPhone' Không Tồn Tại Trên Type 'Customer' & Sai Trường createdAt Trên CustomerAddress OrderBy

**Ngày:** 2026-08-15  
**Severity:** 🔴 Critical — Vercel Production Build bị chặn do lỗi TypeScript compile `Type error: Property 'purchasingPhone' does not exist on type 'Customer'`.

### Triệu chứng
1. Khi triển khai lên Vercel (`npm run build`), Next.js TypeScript check văng lỗi:
   ```
   ./src/app/dashboard/sales/CreateSODrawer.tsx:1429:76
   Type error: Property 'purchasingPhone' does not exist on type 'Customer'.
   ```
2. Đồng thời phát hiện lỗi Prisma sort `Object literal may only specify known properties, and 'createdAt' does not exist in type 'CustomerAddressOrderByWithRelationInput'` tại `src/app/dashboard/sales/actions.ts:260` và `src/app/dashboard/warehouse/actions-print.ts:19`.

### Nguyên nhân gốc rễ
1. Trong `CreateSODrawer.tsx`, `interface Customer` chưa khai báo các thuộc tính liên hệ khách hàng (`purchasingName`, `purchasingPhone`, `receiverName`, `receiverPhone`, `contacts`, `taxId`).
2. Trong `src/app/dashboard/sales/actions.ts`, hàm `getCustomersForSO()` query Prisma chưa `select` các trường thông tin liên hệ và mã số thuế (`taxId`, `purchasingName`, `purchasingPhone`, `receiverName`, `receiverPhone`, `contacts`).
3. Model `CustomerAddress` trong `prisma/schema.prisma` không có trường `createdAt` (chỉ có `isDefault`, `id`, `label`, `address`, `ward`, `district`, `city`, `isBilling`), nhưng câu truy vấn `findUnique` lại sử dụng `addresses: { orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }] }`. Điều này phá vỡ type inference của toàn bộ hàm `getSalesOrderDetail` và `getDOPrintDetail`, kéo theo hàng loạt type error ở các component gọi hàm.

### Cách fix
1. Cập nhật `interface Customer` trong `CreateSODrawer.tsx` bổ sung đầy đủ các trường `purchasingName`, `purchasingPhone`, `receiverName`, `receiverPhone`, `contacts`, `taxId`.
2. Bổ sung `taxId`, `purchasingName`, `purchasingPhone`, `receiverName`, `receiverPhone`, `contacts` vào mệnh đề `select` của `getCustomersForSO()` và đồng bộ `customer` select trong `getSalesOrderDetailWithMargin` với `getSalesOrderDetail`.
3. Sửa `orderBy` của `addresses` thành `{ orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] }` tại `src/app/dashboard/sales/actions.ts` và `src/app/dashboard/warehouse/actions-print.ts`.

### Bài học

> ⚠️ **RULE 77: Khi sắp xếp quan hệ lồng nhau trong Prisma (`addresses`, `contacts`), BẮT BỤC phải đối chiếu chính xác các trường hiện có trong `schema.prisma` (ví dụ `CustomerAddress` không có `createdAt`, dùng `id` hoặc `isDefault`). Khi thêm các trường hiển thị thông tin khách hàng trên UI/Drawer, BẮT BỤC phải khai báo đồng bộ cả `interface` TypeScript và mệnh đề `select` trong Server Action.**

---

## BUG-050: Phiếu Chuyển Kho Đã Hoàn Tất/Đang Vận Chuyển Bị Cảnh Báo Ảo 'Thiếu Tồn (0 chai sẵn)' Trong Drawer

**Ngày:** 2026-08-15  
**Severity:** 🟡 Medium / UX Logic — Khi mở chi tiết Phiếu chuyển kho đã xuất hoặc đã nhận hàng hoàn tất (`IN_TRANSIT`, `RECEIVED`), mục gợi ý nhặt hàng FIFO hiển thị cảnh báo `⚠️ Thiếu Tồn (0 chai sẵn) - Không tìm thấy lô hàng khả dụng ở Kho Xuất` gây hiểu nhầm hàng chưa được xuất.

### Triệu chứng
1. Mở chi tiết phiếu chuyển kho `TO-2608-0002` ở trạng thái `Đã Nhận Hàng (Hoàn tất)`.
2. Hàng hóa (ví dụ: chai `L20069`) đã được trừ tồn kho Thường Tín và nhập vào kho Thắng Ân (Lô `TRF-000555`).
3. Tuy nhiên, bảng "GỢI Ý VỊ TRÍ NHẶT HÀNG (PICK LIST FIFO)" lại hiển thị `⚠️ Thiếu Tồn (0 chai sẵn)` và báo đỏ `Không tìm thấy lô hàng khả dụng ở Kho Xuất`.

### Nguyên nhân gốc rễ
Component `TransferDetailDrawer.tsx` gọi hàm `getTransferPickingLocations()` truy vấn tồn kho khả dụng thời gian thực (`qtyAvailable`) tại Kho Xuất. Đối với các phiếu đã xuất hàng (`IN_TRANSIT`, `RECEIVED`), toàn bộ số lượng đã được xuất và trừ tồn tại kho xuất (tồn kho thời gian thực giảm về 0 nếu kho chỉ có đúng số lượng đó), dẫn đến việc thuật toán FIFO tưởng nhầm là kho xuất không đủ hàng.

### Cách fix
1. Trong `TransferDetailDrawer.tsx`, kiểm tra trạng thái phiếu chuyển kho:
   - Nếu `status === 'RECEIVED'`: Chuyển giao diện sang chế độ xác nhận xanh lá `Trạng Thái Nhặt Hàng: Đã Xuất Kho & Nhập Kho Hoàn Tất`, hiển thị badge `🟢 Đã Xuất & Nhận Đủ ({qtyRequested} chai)` và thông báo xác nhận toàn bộ số lượng đã được xuất kho thành công từ kho đi và nhập đủ vào kho đích.
   - Nếu `status === 'IN_TRANSIT'`: Chuyển giao diện sang chế độ `Đã Xuất Kho — Đang Vận Chuyển` với badge `🚚 Đã Xuất Kho ({qtyRequested} chai)`.
   - Nếu `status === 'CANCELLED'`: Hiển thị thông báo phiếu đã hủy / từ chối.
   - Chỉ hiển thị cảnh báo thiếu tồn `⚠️ Thiếu Tồn` đối với các phiếu đang chờ xử lý (`DRAFT`, `PENDING_APPROVAL`, `CONFIRMED`).
2. Cập nhật nhãn vị trí trên bản in Pick List khi phiếu đã xuất thành `Đã xuất kho`.

### Bài học

> ⚠️ **RULE 78: Đối với các chứng từ kho đã hoàn tất xuất/nhập (`IN_TRANSIT`, `RECEIVED`, `DELIVERED`), UI BẮT BỤC phải phản ánh trạng thái lịch sử đã hoàn thành (Fulfillment Status), KHÔNG ĐƯỢC áp dụng các cảnh báo thiếu tồn của thời gian thực (Real-time Stock Check) lên chứng từ quá khứ.**

---

## BUG-051: Đơn Hàng Không Tách Đa Thuế Suất VAT (8% và 10%) & Bị Chặn Khi Có Nhiều Mức Thuế

**Ngày:** 2026-08-16  
**Severity:** 🟡 Medium / Financial & Tax Compliance — Đơn hàng chứa sản phẩm đồ uống không cồn (ZERO alcohol - thuế suất 8% theo NĐ 72/2024/NĐ-CP) và vang có cồn (10%) bị gộp thuế hoặc bị chặn bởi Single VAT validation.

### Triệu chứng
1. Đơn hàng `SO-2608-0048` (Samé Bistro) chứa mã `L10036` (La Jara ZERO Sparkling Rosé) và `L20016` (Famille Lancon La Solitude Rouge) nhưng không tách 2 dòng thuế 8% và 10%, mà gom chung 10%.
2. Form tạo/sửa SO tự động ép VAT dòng thứ 2 theo dòng thứ 1 và cảnh báo chặn `Mỗi hóa đơn/đơn hàng chỉ được phép có 1 loại thuế suất VAT duy nhất`.
3. Phiếu in đơn hàng và Drawer chỉ hiển thị 1 dòng `Thuế VAT (10%)`.

### Nguyên nhân gốc rễ
1. Dữ liệu Master Data: Bảng `Product` của `L10036` và `L10035` để mặc định `vatRate = 10` thay vì `8`.
2. Validation & Auto-inherit: `CreateSODrawer.tsx`, `EditSODrawer.tsx` và `actions.ts` (`createSalesOrder`, `updateSalesOrder`) có logic ép và chặn nhiều mức VAT.
3. Phiếu in và Drawer: Chưa tính và bóc tách nhóm thuế (Tax Breakdown Grouping) theo từng mức thuế suất.

### Cách fix
1. Cập nhật `vatRate = 8%` cho các dòng sản phẩm ZERO không cồn (`L10035`, `L10036`) trong Master Data và cập nhật lại số tiền thuế VAT cho đơn `SO-2608-0048`.
2. Bỏ ràng buộc ép 1 mức VAT duy nhất trong `CreateSODrawer`, `EditSODrawer`, và `actions.ts`. Tính tiền thuế VAT động theo từng dòng: `lineVat = lineAmtAfterOrderDiscount * (line.vatRate / 100)`.
3. Cập nhật `CreateSODrawer`, `EditSODrawer`, `SODetailDrawer` (`SalesClient.tsx`) và mẫu in đơn hàng (`sales/print/page.tsx`) để tự động tổng hợp và hiển thị bảng bóc tách chi tiết:
   - `Thuế GTGT (8%): [Số tiền]`
   - `Thuế GTGT (10%): [Số tiền]`
   - Thêm cột `VAT %` trên bảng sản phẩm bản in khi đơn có nhiều mức thuế.

### Bài học

> ⚠️ **RULE 79: Đơn hàng và chứng từ thương mại BẮT BỤC phải hỗ trợ đa mức thuế suất VAT (Multi-rate VAT: 0%, 5%, 8%, 10%) theo từng dòng sản phẩm (Line-item Tax). Tổng tiền thuế phải được tính toán độc lập theo từng mức thuế và hiển thị bóc tách rõ ràng (Tax Breakdown Summary) trên cả Drawer chi tiết và Mẫu in chứng từ (Print A4).**

---

## BUG-052: Ngày Giờ Tạo Đơn Hàng & Chứng Từ Bị Mặc Định 07:00 Sáng Do Lệch Múi Giờ UTC Date-Only

**Ngày:** 2026-08-18  
**Severity:** 🟡 Medium — Thời gian tạo đơn hàng SO, chuyển kho TO, xuất kho DO bị cố định hiển thị `07:00` sáng do parse chuỗi ngày dạng Date-only (`YYYY-MM-DD`).

### Triệu chứng
1. Tất cả đơn hàng mới tạo qua giao diện đều hiển thị giờ lập/ngày tạo là `07:00` sáng trên bảng danh sách, chi tiết đơn hàng và bản in chứng từ.
2. Form Drawer khởi tạo ngày bằng `new Date().toISOString().split('T')[0]` dẫn đến trường hợp vào sáng sớm (00:00 - 06:59 tại Việt Nam) bị lệch thành ngày hôm trước theo UTC.

### Nguyên nhân gốc rễ
1. Ô nhập liệu ngày sử dụng `<input type="date">` gửi chuỗi chỉ có ngày `YYYY-MM-DD` lên backend (ví dụ `"2026-08-18"`).
2. Khi Server Action gọi `new Date("2026-08-18")`, đặc tả JavaScript parse chuỗi date-only thành `00:00:00.000 UTC`.
3. Khi hiển thị lên giao diện tại Việt Nam (UTC+7), `00:00 UTC + 7h` chuyển thành `07:00:00`.

### Cách fix
1. Trong `src/lib/utils.ts`, xây dựng hàm `parseDateWithCurrentTime(inputDate)`:
   - Tách các thành phần năm, tháng, ngày từ chuỗi `YYYY-MM-DD`.
   - Kết hợp với giờ, phút, giây, mili-giây của thời điểm thực tế hiện tại (`new Date()`).
2. Bổ sung `getLocalDateString(date)` trong `src/lib/utils.ts` để lấy ngày theo múi giờ local máy người dùng thay vì UTC `toISOString()`.
3. Áp dụng `parseDateWithCurrentTime` tại các Server Action: `createSalesOrder`, `updateSalesOrder`, `createTransfer`, `updateDeliveryOrderDate`.
4. Cập nhật `CreateSODrawer.tsx` và `EditSODrawer.tsx` sử dụng `getLocalDateString` cho giá trị ngày mặc định.

### Bài học

> ⚠️ **RULE 80: Khi lưu trữ các trường ngày tháng tạo chứng từ (createdAt, orderDate, transferDate) từ ô nhập liệu Date-only (`<input type="date">`), BẮT BUỘC phải dùng `parseDateWithCurrentTime()` để gắn kèm giờ phút giây thực tế lúc thao tác, tránh việc `new Date("YYYY-MM-DD")` bị ép về 00:00 UTC dẫn đến hiển thị cố định 07:00 sáng tại Việt Nam (UTC+7).**

---

## BUG-053: Tiến Trình Đơn Hàng (Stepper) Tự Động Đánh Dấu 'Đã Giao Hàng' Khi Xuất Hóa Đơn Trước Khi Xuất Kho

**Ngày:** 2026-08-18  
**Severity:** 🟡 Medium — Drawer chi tiết đơn hàng hiển thị tích xanh `✓` tại bước "Giao hàng" và gán thời gian giả định khi đơn hàng chỉ mới Xuất / Gán hóa đơn VAT.

### Triệu chứng
1. Khi đơn hàng được Gán / Xuất hóa đơn VAT (`INVOICED`) trước khi kho tạo Lệnh xuất kho (DO), thanh tiến trình 6 bước trong Drawer chi tiết đơn hàng hiển thị bước "Giao hàng" là đã hoàn thành (tích xanh `✓`) kèm thời gian cập nhật của đơn hàng.
2. Người dùng nhìn vào có cảm giác hệ thống đã tự động xuất kho / đã giao hàng, dù thực tế tồn kho chưa bị trừ và mục "Lệnh Giao Hàng (DO)" vẫn báo "Chưa có lệnh giao hàng".

### Nguyên nhân gốc rễ
1. Thanh tiến trình Stepper trong `SalesClient.tsx` áp dụng so sánh thứ tự tuyến tính giả định `activeIdx > i`. Khi trạng thái là `INVOICED` (chỉ số 5), bước `DELIVERED` (chỉ số 4) tự động bị tính là `isDone = true`.
2. Hàm `getStepTimestamp('DELIVERED')` fallback về `orderUpdatedAt` nếu đơn hàng có trạng thái `INVOICED`, gây ra mốc thời gian giả định cho bước giao hàng.

### Cách fix
1. Trong `SalesClient.tsx`:
   - Tính toán trạng thái hoàn thành (`isDone`) của bước `DELIVERED` dựa trên dữ liệu thực tế: `detail.deliveryOrders.some(d => d.status === 'SHIPPED' || d.status === 'DELIVERED') || detail.status === 'DELIVERED'`.
   - Cập nhật `getStepTimestamp('DELIVERED')` chỉ trả về thời gian nếu thực sự có Phiếu xuất kho đã xác nhận hoặc có sự kiện xuất kho trong audit trail.
2. Cập nhật `warehouse/actions-do.ts` và `warehouse/actions.ts` cho phép các đơn hàng đã xuất hóa đơn trước (`INVOICED`) vẫn có thể được tạo Phiếu xuất kho (DO) bình thường nếu chưa giao hết.

---

## BUG-054: Sai Lệch Kế Toán Kho, Lệch Sổ NXT, Mất Niên Vụ Điều Chuyển & Race Condition Phân Hệ Kho (WMS)

**Ngày:** 2026-08-19  
**Severity:** 🔴 Critical — Phát hiện qua Comprehensive WMS Audit: Hoàn tác DO không đảo giá vốn COGS, duyệt kiểm kê thiếu bút toán kế toán chênh lệch, báo cáo NXT bỏ sót POS/Write-off, mất niên vụ & race condition khi chuyển kho, POS trừ kho tự do, và nguy cơ trùng mã do `count() + 1`.

### Triệu chứng
1. Khi Admin bấm **"Reverse DO"** để hoàn tác phiếu xuất kho DO, hàng hóa được trả về `StockLot`, nhưng bút toán Giá vốn Nợ 632 / Có 156 vẫn tồn tại trong sổ cái kế toán làm đội khống chi phí P&L.
2. Duyệt đợt kiểm kê kho có chênh lệch thừa/thiếu (`approveAndCreateAdjustment`) chỉ chỉnh `qtyAvailable` mà không sinh bút toán điều chỉnh kế toán (Nợ 632 / Có 156 hoặc Nợ 156 / Có 711).
3. Báo cáo Nhập Xuất Tồn (NXT) tính `outQty` chỉ từ `DeliveryOrderLine`, bỏ qua toàn bộ sản lượng Bán lẻ trực tiếp tại quầy POS (`DIRECT_INDIVIDUAL`), dẫn đến chênh lệch giữa NXT và tồn thực tế trên `StockLot`.
4. Khi điều chuyển kho (`dispatchTransferOrder` & `receiveTransferOrder`), hệ thống không lọc niên vụ (`vintage`) khiến chai rượu niên vụ 2018 bị trừ nhầm thành niên vụ 2015, đồng thời vòng lặp trừ kho thiếu `updateMany({ where: { qtyAvailable: { gte: take } } })` gây nguy cơ trừ âm kho khi có thao tác đồng thời.
5. Bán lẻ POS trừ kho theo FIFO không ràng buộc `location: { warehouseId }`, dẫn tới việc bán lẻ tại Showroom tự động trừ kho ở các tỉnh/thành phố khác.
6. Sử dụng `prisma.model.count() + 1` để sinh mã chứng từ (`TO-`, `TRF-`, `QRT-`, `SMP-`, `RET-`, `CN-`, `KK-`) gây lỗi crash `Unique constraint failed` khi chạy đồng thời.

### Nguyên nhân gốc rễ
1. Thiếu liên kết giữa nghiệp vụ hoàn tác kho vận và nghiệp vụ đảo sổ cái kế toán giá vốn trong module `finance`.
2. Kiểm kê kho chỉ cập nhật bảng `StockLot` mà không gọi Service sinh chứng từ kế toán kiểm kê định kỳ theo chuẩn VAS.
3. Kênh bán lẻ POS không tạo phiếu DO trung gian mà trừ kho trực tiếp, nhưng module NXT chưa tổng hợp từ `SalesOrderLine` thuộc kênh `DIRECT_INDIVIDUAL`.
4. Truy vấn điều chuyển kho thiếu mệnh đề `vintage: line.vintage` và thiếu điều kiện guard kiểm tra số dư khả dụng tức thời.
5. Sinh mã chứng từ không dựa trên bản ghi có số thứ tự lớn nhất gần nhất (`findFirst({ orderBy: 'desc' })`).

### Cách fix
1. Trong `src/app/dashboard/finance/actions.ts`:
   - Bổ sung `reverseDeliveryOrderCOGSJournal(doId)`: Tự động tạo bút toán đảo **Nợ 156 / Có 632** khi DO bị hoàn tác.
   - Bổ sung `generateStockAdjustmentJournal(sessionId, sessionNo, totalShortage, totalSurplus)`: Tự động hạch toán chênh lệch kiểm kê (Nợ 632 / Có 156 cho thiếu, Nợ 156 / Có 711 cho thừa).
2. Trong `src/app/dashboard/warehouse/actions.ts`:
   - Tích hợp gọi `reverseDeliveryOrderCOGSJournal` trong transaction của `reverseDeliveryOrder`.
   - Bổ sung validation kiểm tra `lot.ownerEntityId === so.legalEntityId` khi nhặt hàng xuất kho.
   - Thêm `await requireAuth()` cho toàn bộ mutation server actions.
   - Sửa thống kê `distinctSKUs` trong `getWMSFullStats` lấy `new Set(stockLots.map(l => l.productId)).size`.
3. Trong `src/app/dashboard/transfers/actions.ts`:
   - Áp dụng Atomic Max Numbering cho `TO-` và `TRF-`.
   - Lọc chính xác `vintage: line.vintage` khi xuất và nhập kho điều chuyển.
   - Dùng `updateMany({ where: { id: lot.id, qtyAvailable: { gte: take } }, data: { qtyAvailable: { decrement: take } } })` để bảo vệ chống race condition.
4. Trong `src/app/dashboard/stock-count/actions.ts`:
   - Khớp đúng vị trí `locationId` của từng dòng kiểm kê, tự động tạo mới lô `ADJ-` nếu phát sinh thừa hàng chưa từng có lô.
   - Tự động gọi `generateStockAdjustmentJournal` hạch toán chênh lệch.
5. Trong `src/app/dashboard/warehouse/actions-nxt.ts`:
   - Tổng hợp thêm sản lượng bán lẻ POS (`SalesOrderLine` channel `DIRECT_INDIVIDUAL`) vào số lượng Xuất đầu kỳ và Xuất trong kỳ.
6. Trong `src/app/dashboard/pos/actions.ts`:
   - Giới hạn trừ kho đúng `posWarehouse` (Showroom/Kho bán lẻ) và đúng pháp nhân sở hữu `legalEntityId`.
7. Trong `src/app/dashboard/warehouse/actions-sample.ts` & `src/app/dashboard/returns/actions.ts`:
   - Chuyển đổi toàn bộ sinh mã chứng từ (`SMP-`, `SMR-`, `SMO-`, `SMA-`, `RET-`, `CN-`, `QRT-RET-`) sang Atomic Max Numbering và bổ sung `requireAuth()`.

### Bài học

> ⚠️ **RULE 82: MỌI thao tác hoàn tác chứng từ kho (Reverse DO / Cancel GR) BẮT BUỘC phải đi kèm cơ chế đảo bút toán kế toán tương ứng (Reversing Journal Entry) trong cùng Database Transaction để tránh lệch sổ cái tài chính và bảng P&L.**

> ⚠️ **RULE 83: Đối với Báo Cáo Nhập-Xuất-Tồn (NXT), mọi luồng làm giảm tồn kho (DO, POS bán lẻ trực tiếp, Xuất hủy Write-off, Điều chỉnh giảm kiểm kê) BẮT BUỘC phải được tính vào cột Xuất để đảm bảo: `Tồn đầu + Nhập - Xuất = Tồn cuối = Tổng qtyAvailable thực tế trên StockLot`.**

---

## BUG-055: Độ Trễ / Lag Khi Gõ Nội Dung Diễn Giải / Ghi Chú Đơn Hàng Trong Drawers (CreateSODrawer, EditSODrawer, Quotations)

**Ngày:** 2026-08-20  
**Severity:** 🟡 Medium — Trải nghiệm người dùng (UX) bị giật lag khi gõ văn bản ghi chú/diễn giải đơn hàng và gõ tiếng Việt (Telex/VNI) do render đồng bộ toàn bộ component cây lớn trên mỗi phím bấm.

### Triệu chứng
1. Khi người dùng nhập văn bản vào ô "Diễn giải / Ghi chú đơn hàng" hoặc ô ghi chú Tờ trình Tasting trong Drawer tạo đơn bán hàng (`CreateSODrawer`), chỉnh sửa đơn (`EditSODrawer`), hoặc báo giá (`QuotationClient`), từng phím gõ có hiện tượng chậm, trễ (lag), dễ bị nuốt ký tự hoặc lỗi gõ dấu tiếng Việt (Telex/VNI).
2. Hiện tượng lag càng nặng khi đơn hàng có nhiều dòng sản phẩm hoặc danh sách khách hàng/bảng giá lớn.

### Nguyên nhân gốc rễ
1. Trường `notes` được lưu trong state ở component cha mức root (`CreateSODrawer.tsx` dài hơn 1600 dòng, `EditSODrawer.tsx` dài gần 1000 dòng).
2. Khi người dùng gõ từng ký tự, sự kiện `onChange` gọi `setNotes` kích hoạt React re-render toàn bộ cây component từ trên xuống dưới (bao gồm tính toán các dòng sản phẩm, phân tích VAT, tra cứu credit limit, render các bảng desktop/mobile và hàng chục SVG icon).
3. Quá trình re-render tiêu tốn 30-50ms CPU trên mỗi phím, làm nghẽn Event Loop của trình duyệt, đặc biệt làm bộ gõ Telex/VNI mất tính năng kết hợp phím tức thời.

### Cách fix
1. Tạo component chuyên dụng `DebouncedTextarea` và `DebouncedInput` trong `src/components/DebouncedInput.tsx`:
   - Quản lý state nội bộ `localValue` độc lập tại component con (isolated local state), mang lại phản hồi gõ tức thì 0ms (zero latency).
   - Sử dụng cơ chế debounce 150ms để đồng bộ lên state của component cha, hạn chế tối đa việc re-render component cha trong lúc người dùng đang gõ liên tục.
   - Tự động flush giá trị mới nhất lên component cha ngay khi `onBlur` (khi người dùng click ra ngoài hoặc bấm nút Lưu/Tạo đơn/Xem file in).
   - Tự động đồng bộ `localValue` khi giá trị `externalValue` từ cha thay đổi (ví dụ khi nạp Tờ trình Tasting, nhân bản đơn hàng, hoặc reset form).
2. Tích hợp `DebouncedTextarea` và `DebouncedInput` vào `CreateSODrawer.tsx`, `EditSODrawer.tsx`, `QuotationClient.tsx`, và `SalesVisitsClient.tsx`.

### Bài học

> ⚠️ **RULE 84: Đối với các ô nhập liệu văn bản dài (Textarea, Description, Notes) nằm trong các Drawer/Modal hoặc Trang form có cấu trúc DOM lớn và nhiều dòng tính toán, BẮT BUỘC phải dùng `DebouncedTextarea` / `DebouncedInput` với Local State cô lập và cơ chế Debounce + onBlur Flush để đảm bảo độ trễ 0ms khi gõ và tương thích mượt mà 100% với bộ gõ tiếng Việt (Telex/VNI).**

---

## BUG-056: Chữ Trắng Khi Gõ Khách Hàng (Mobile Dark Mode) & Gõ Ngược Chữ Tiếng Việt (Combobox IME Desync)

**Ngày:** 2026-08-23  
**Severity:** 🟡 Medium — Trải nghiệm người dùng (UX) trên thiết bị di động (Mobile).

### Triệu chứng
1. **Lỗi chữ trắng trên màn hình tạo/sửa đơn hàng:** Khi người dùng truy cập ERP trên điện thoại có bật Dark Mode hệ thống (iOS / Android), lúc gõ tên/mã khách hàng trong `CreateSODrawer` và `EditSODrawer`, chữ gõ vào bị biến thành màu trắng trên nền trắng, không thể nhìn thấy nội dung.
2. **Lỗi gõ ngược chữ trên màn hình tạo tờ trình:** Trong `ProposalsClient`, khi chọn mã hàng/sản phẩm hoặc chọn khách hàng, người dùng gõ phím trên điện thoại (đặc biệt bàn phím tiếng Việt Telex/VNI) bị hiện tượng đảo ngược thứ tự chữ (ví dụ: gõ `vang` thành `gnav`), nuốt ký tự đầu hoặc con trỏ nhảy sai vị trí.

### Nguyên nhân gốc rễ
1. **Xung đột Tailwind CSS v4 Dark Variant:** Tailwind CSS v4 mặc định sử dụng `@media (prefers-color-scheme: dark)` cho tiền tố `dark:`. Do ERP chuẩn hóa theo Light Mode (`globals.css`), các class `dark:text-white` trong input kích hoạt khi điện thoại bật Dark Mode, làm màu chữ thành trắng trên nền trắng.
2. **Lỗi State Tráo Đổi & Reset Trong Combobox (`value={open ? query : displayValue}`):**
   - Trong `SearchableProductCombobox` và `SearchableCustomerCombobox`, giá trị input bị tráo đổi giữa `query` và `displayValue`.
   - Khi người dùng chạm gõ phím đầu tiên, sự kiện `onChange` gọi `handleOpen()` -> chạy `setQuery('')` (xóa trắng input) ngay giữa chu kỳ gõ phím. Bộ gõ tiếng Việt (IME Composition) bị mất đồng bộ với DOM value, dẫn đến bộ đệm bàn phím chèn ký tự tiếp theo ngược vị trí hoặc nuốt ký tự.
   - Thêm vào đó, lớp phủ toàn màn hình `fixed inset-0` và toạ độ `getBoundingClientRect()` bị co giật khi bàn phím ảo trượt lên.

### Cách fix
1. Trong `src/app/globals.css`:
   - Thêm `@custom-variant dark (&:where(.dark, .dark *));` để Tailwind CSS v4 chỉ áp dụng dark mode khi có class `.dark` trên DOM.
   - Bổ sung quy tắc text color mặc định `var(--color-lys-ivory)` cho toàn bộ `input, select, textarea`.
2. Trong `CreateSODrawer.tsx` & `EditSODrawer.tsx`:
   - Bỏ các class `dark:text-white`, chuẩn hóa text color `text-slate-900` trên nền trắng cho ô tìm kiếm và danh sách dropdown khách hàng.
3. Trong `src/app/dashboard/proposals/ProposalsClient.tsx`:
   - Refactor `SearchableProductCombobox` & `SearchableCustomerCombobox` sử dụng một state duy nhất `inputValue`, đồng bộ bằng `useEffect`, không bao giờ xóa trắng state giữa chừng khi gõ.
   - Chuyển dropdown sang CSS `absolute top-full left-0 right-0 mt-1` tự nhiên, loại bỏ backdrop `fixed inset-0` và toạ độ `fixed coords`.

### Bài học

> ⚠️ **RULE 85: Tuyệt đối KHÔNG tráo đổi prop `value` của `<input>` giữa các biến state khác nhau (`value={open ? query : displayValue}`) hoặc gọi lệnh reset state trong `onFocus`/`onChange`. Luôn dùng một state đơn nhất có `useEffect` đồng bộ và `e.target.select()` khi focus để bảo vệ toàn vẹn bộ đệm IME tiếng Việt (Telex/VNI) trên điện thoại di động.**

---

## BUG-057: Lỗi Chữ Trắng Khi Gõ Tên Khách Hàng Trên Màn Hình Đơn Hàng & Ô Tìm Kiếm (Inline Style Specificity vs Light Mode)

**Ngày:** 2026-08-25  
**Severity:** 🟡 Medium — Trải nghiệm người dùng (UX) khi thao tác tìm kiếm & nhập liệu đơn hàng.

### Triệu chứng
1. Khi người dùng gõ tìm kiếm khách hàng hoặc số SO trên thanh tìm kiếm của màn hình Sales (`SalesClient.tsx`), chữ gõ vào bị biến thành màu trắng `#E8F1F2` trên nền thẻ trắng `#FFFFFF`, khiến chữ bị tàng hình.
2. Trên các Drawer tạo đơn `CreateSODrawer`, chỉnh sửa đơn `EditSODrawer`, tìm kiếm viếng thăm `SalesVisitsClient`, tạo báo giá `QuotationClient`, và tờ trình `ProposalsClient`, một số ô input/combobox tên khách hàng hiển thị chữ trắng hoặc giữ màu chữ sáng của giao diện Dark cũ.

### Nguyên nhân gốc rễ
1. **Độ ưu tiên của Inline Style trong React (Inline Specificity 1-0-0-0):**
   - Khi hệ thống chuẩn hóa giao diện sang Light Mode, `globals.css` đã ghi đè nền `#1B2E3D` / `#142433` thành `#FFFFFF`.
   - Tuy nhiên, các phần tử `<input>` có inline style `style={{ color: '#E8F1F2' }}` hoặc `inputStyle` mang màu chữ trắng sáng không bị selector CSS thông thường ghi đè được nếu thiếu `!important` hoặc nếu inline style chưa được cập nhật trong mã nguồn component.
2. **Biến CSS `--color-lys-ivory` chưa gán đầy đủ trên `:root`:**
   - Trong `globals.css`, các biến CSS cốt lõi nằm trong `@theme` nhưng chưa được khai báo trực tiếp ở `:root`, khiến một số trình duyệt không nhận được giá trị fallback `#0F172A` cho rule `input { color: var(--color-lys-ivory) }`.

### Cách fix
1. Trong `src/app/globals.css`:
   - Khai báo toàn bộ bộ biến CSS màu sắc (`--color-lys-bg`, `--color-lys-ivory: #0F172A`, `--color-lys-dim: #64748B`,...) trực tiếp trong `:root`.
   - Thêm `!important` vào quy tắc reset:
     ```css
     input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="reset"]),
     select,
     textarea {
       color: var(--color-lys-ivory) !important;
     }
     input::placeholder,
     textarea::placeholder {
       color: var(--color-lys-dim) !important;
     }
     ```
2. Trong `SalesClient.tsx`, `CreateSODrawer.tsx`, `EditSODrawer.tsx`, `ProposalsClient.tsx`, `SalesVisitsClient.tsx`, `QuotationClient.tsx`, `CustomerRulesTab.tsx`:
   - Loại bỏ toàn bộ các inline style mang mã màu Dark cũ (`#1B2E3D`, `#142433`, `#E8F1F2`).
   - Chuẩn hóa `inputStyle` sang nền trắng `#FFFFFF`, viền `#CBD5E1`, chữ tối màu `#0F172A` (`text-slate-900`) và placeholder `#94A3B8`.
   - Đặt `style={{ color: '#0F172A' }}` trực tiếp trên các ô tìm kiếm khách hàng để chống ghi đè dưới mọi tình huống.

### Bài học

> ⚠️ **RULE 86: Khi thiết kế hoặc chuyển đổi giao diện sang Light Mode, tuyệt đối KHÔNG hardcode màu chữ sáng (`#E8F1F2`, `#FFFFFF`, `text-white`) trong `inputStyle` hoặc inline style của thẻ `<input>`, `<select>`, `<textarea>`. Luôn sử dụng màu chữ tối (`#0F172A` / `text-slate-900`) và kích hoạt `color: var(--color-lys-ivory) !important` trên toàn cục để đảm bảo khả năng đọc 100% trong mọi tình huống.**

---

## BUG-058: Đơn Hàng Bán (Sales Orders) & Hóa Đơn (AR Invoices) Bị Gán Vào Mã Khách Hàng Cha (Công Ty Mẹ) & Lỗi Tự Tham Chiếu `parentId = id`

**Ngày:** 2026-08-29  
**Severity:** 🟡 High — Toàn vẹn dữ liệu đơn hàng và công nợ chi nhánh (`Master Data Hierarchy` & `Sales Order Assignment`).

### Triệu chứng
1. 19 đơn hàng bán (`Sales Orders`) và 19 hóa đơn công nợ (`ARInvoice`) phát sinh từ hóa đơn điện tử tự động (01-05/08/2026) bị gắn trực tiếp vào Mã Khách Hàng Cha (`entityType = COMPANY`, `allowDirectSO = false`) thay vì các cơ sở/nhà hàng con (`RESTAURANT`).
2. Có 43 bản ghi khách hàng bị lỗi tự trỏ `parentId = id` (chính mình là cha của mình), dẫn đến việc query phát hiện mã cha bị tính sai số lượng mã con.

### Nguyên nhân gốc rễ
1. Khi đồng bộ tự động từ cổng Hóa Đơn Điện Tử, hệ thống tìm theo Tên Pháp Nhân / Mã Số Thuế trên HĐĐT nên match trúng bản ghi Công Ty Mẹ thay vì tra cứu cơ sở con tương ứng theo bảng quy tắc giá (`CustomerPriceRule`).
2. Script seed/migration trước đây khi import danh sách khách hàng từ Excel đã gán nhầm `parentId` bằng chính `id` của bản ghi cho các khách hàng đơn lẻ.

### Cách fix
1. Phân tích giá bán từng dòng sản phẩm đối chiếu với `CustomerPriceRule` và sơ đồ chi nhánh con để xác định chính xác 100% chi nhánh đích cho 19 đơn hàng.
2. Chạy migration cập nhật toàn bộ 19 đơn hàng `sales_orders.customerId` và 19 hóa đơn `ar_invoices.customerId` về đúng mã nhà hàng con (`RESTAURANT`).
3. Chuẩn hóa 43 bản ghi khách hàng có `parentId = id` về `parentId = NULL`.

### Bài học

> ⚠️ **RULE 87: Khi import tự động đơn hàng từ Hóa Đơn Điện Tử (HĐĐT) hoặc dữ liệu thuế, nếu MST/Tên pháp nhân thuộc Mã Khách Hàng Cha (`entityType = COMPANY` & `allowDirectSO = false`), BẮT BỤC phải áp dụng giải thuật đối chiếu giá sản phẩm (`CustomerPriceRule`) hoặc địa chỉ giao hàng để phân bổ về đúng Mã Nhà Hàng Con (`RESTAURANT`), tuyệt đối không tạo đơn SO trên Mã Cha. Bản ghi khách hàng đơn lẻ không có công ty mẹ BẮT BỤC phải có `parentId = NULL` (không được gán `parentId = id`).**

---

## BUG-059: Các Đơn Hàng Đầu Tháng 8 Của Cơ Sở "The Republic" (Mã Thuế 0106602903) Bị Gán Vào Mã Nhánh Trùng Lặp `HR-DAUTU-TH`

**Ngày:** 2026-08-31  
**Severity:** 🟡 High — Toàn vẹn dữ liệu đơn hàng và công nợ chi nhánh (`Sales Orders & AR Invoices Consolidation`).

### Triệu chứng
1. 3 đơn hàng bán đầu tháng 8 (`SO-2608-0002`, `SO-2608-0106`, `SO-2608-0107`) và 3 hóa đơn công nợ (`00001126`, `00001148`, `00001149`) thuộc mã số thuế `0106602903` bị gắn vào bản ghi phụ trùng lặp `HR-DAUTU-TH` (có tên trùng với tên công ty mẹ Nam Tây Hồ) thay vì gán vào mã nhà hàng chính thức `HR10021-01` (`The Republic`).
2. Giao diện Drawer khách hàng hiển thị thông tin cha con bị trùng tên ("Khách hàng: CÔNG TY CỔ PHẦN ĐẦU TƯ VÀ THƯƠNG MẠI NAM TÂY HỒ / Khách hàng cha: CÔNG TY CỔ PHẦN ĐẦU TƯ VÀ THƯƠNG MẠI NAM TÂY HỒ").

### Nguyên nhân gốc rễ
1. Khi seed/đồng bộ HĐĐT từ giai đoạn đầu tháng 8, hệ thống tạo bản ghi chi nhánh trùng lặp với code `HR-DAUTU-TH` thay vì map vào nhà hàng con sẵn có `HR10021-01` (`The Republic`).

### Cách fix
1. Chuyển toàn bộ 3 Sales Orders và 3 AR Invoices sang đúng mã khách hàng `HR10021-01` (`The Republic`).
2. Xóa các bảng giá trùng lặp và xóa 2 bản ghi khách hàng rác/trùng lặp `HR-DAUTU-TH` và `HR-THEREPUB`.
3. Toàn bộ 6 đơn hàng trong tháng 8 của The Republic hiện đã tập trung đầy đủ dưới mã `HR10021-01` thuộc công ty mẹ `HR10021`.

### Bài học

> ⚠️ **RULE 88: Đối với các tổ hợp khách hàng có nhiều chi nhánh / nhà hàng cùng chung 1 Mã Số Thuế (như The Republic thuộc Nam Tây Hồ), luôn hợp nhất dữ liệu đơn hàng và công nợ về Mã Nhà Hàng Chính Thức (`HR10021-01 - The Republic`), tuyệt đối không tạo các mã khách hàng phụ rác hoặc trùng tên với Công Ty Mẹ (`entityType = COMPANY`).**

---

## BUG-089: Menu chọn rượu bị cắt ngang và thiếu cảnh báo tồn kho theo Vintage trong Phiếu Điều Chuyển Kho (CreateTransferDrawer)

### Triệu chứng
1. Khi mở Drawer "Lập Phiếu Chuyển Kho Nội Bộ", menu dropdown chọn rượu vang (`ProductCombobox`) bị cắt ngang (clipped) bởi khung bảng chỉ cao ~70-80px.
2. Khi chọn sản phẩm, danh sách Niên Vụ (Vintage) chỉ hiển thị danh sách chung mà không biết niên vụ đó có còn hàng tại Kho Xuất đã chọn hay không, dẫn đến việc người dùng chọn niên vụ đã hết hàng (tồn = 0) gây lỗi khi thực hiện chuyển kho.

### Nguyên nhân gốc rễ
1. Khung chứa bảng có `overflow-x-auto` mà không có `minHeight` khi có ít dòng, làm cho dropdown `absolute` bị trình duyệt tự động cắt ngang theo cạnh dưới của container.
2. `getTransferOptions` chỉ lấy danh sách vintage chung của sản phẩm mà không tổng hợp theo `location.warehouseId` và `qtyAvailable` theo từng kho xuất.

### Cách fix
1. Thêm `minHeight: '360px'` cho container bảng và `pb-28` cho khu vực danh mục rượu, nâng cấp Searchable Combobox cho phép gõ tìm SKU/tên rượu nhanh chóng.
2. Cập nhật `getTransferOptions` truy vấn `stock_lots` kèm `warehouseId` và `qtyAvailable` để cung cấp `stocksByWH` cho từng sản phẩm.
3. Trong giao diện chọn Niên Vụ và ô tìm kiếm: Hiển thị chi tiết số lượng tồn theo từng Vintage tại Kho Xuất, tự động chọn niên vụ còn tồn khi chọn rượu, hiển thị cảnh báo đỏ `⚠️ Tồn = 0 chai` nếu chọn niên vụ hết hàng, cảnh báo cam `⚠️ Vượt tồn` nếu số lượng chuyển lớn hơn tồn kho.
4. Bổ sung kiểm tra và validate 2 lớp (Client & Server Action `createTransferOrder`).

### Bài học

> ⚠️ **RULE 89: Trong các form điều chuyển kho nội bộ (CreateTransferDrawer) hoặc xuất kho, luôn tính toán và hiển thị tồn kho thực tế theo từng Niên Vụ (Vintage) tại Kho Xuất cụ thể, đồng thời thiết lập min-height và xử lý overflow container phù hợp để dropdown không bị cắt.**

---

## BUG-090: Đơn Hàng Bán Lẻ (Retail) Bị Cộng Thêm 10% Thuế VAT Trên Giá Niêm Yết Đã Gồm Thuế

**Severity:** 🟡 High / Financial & Pricing Policy Compliance
**Date:** 2026-08-31
**Affected Modules:** `SLS` (Sales Orders — `CreateSODrawer.tsx`, `EditSODrawer.tsx`, `actions.ts`), `Print Template` (`print/page.tsx`)

### Triệu chứng
1. Khi tạo đơn hàng Bán lẻ (khách cá nhân, kênh `RETAIL` / `DIRECT_INDIVIDUAL`), hệ thống lấy `retailPrice` (ví dụ 670.000đ Sandy Cove) rồi tự động cộng thêm 10% thuế VAT vào tổng thanh toán, làm đội giá phải trả của khách lẻ lên 5.159.000đ sau chiết khấu 30% thay vì đúng 4.690.000đ.
2. Form tạo đơn không hiển thị bóc tách rõ ràng giữa tiền trước thuế và tiền thuế VAT đối với giá bán lẻ đã gồm VAT.

### Nguyên nhân gốc rễ
1. Toàn bộ logic tính toán đơn hàng trước đây được thiết kế theo quy chuẩn B2B thuần túy: Coi mọi `unitPrice` là giá trước thuế (Net) và luôn tính `Total = Subtotal * (1 - Discount) + VAT`.
2. Trong ngành bán lẻ rượu vang, Giá Bán Lẻ Niêm Yết (`retailPrice`) theo quy định là **Giá ĐÃ BAO GỒM THUẾ VAT** (Gross Price). Việc áp dụng công thức B2B khiến đơn hàng bán lẻ bị tính trùng thuế VAT.

### Cách fix
1. Phân loại cơ chế tính thuế theo Kênh Bán Hàng:
   - **Kênh Bán Lẻ (`RETAIL`, `DIRECT_INDIVIDUAL`, `POS`)**: Giá niêm yết là Giá ĐÃ GỒM VAT. Hệ thống tính tổng tiền thanh toán theo giá niêm yết sau chiết khấu, sau đó bóc tách tự động: `Tiền trước thuế = Tổng / (1 + VAT%)` và `Thuế VAT = Tổng - Tiền trước thuế`.
   - **Kênh B2B (`HORECA`, `WHOLESALE_DISTRIBUTOR`, `CORPORATE`, `CONSIGNMENT`, ...)**: Giữ nguyên cơ chế Giá CHƯA GỒM VAT (cộng thêm VAT vào tổng thanh toán).
2. Cập nhật đồng bộ tại:
   - `CreateSODrawer.tsx` & `EditSODrawer.tsx`: Hiển thị huy hiệu `🏷️ Kênh RETAIL: Giá bán lẻ niêm yết ĐÃ BAO GỒM VAT`, hiển thị bóc tách `Giá trị trước thuế (bóc tách)` và `Thuế VAT bóc tách`.
   - `actions.ts` (`createSalesOrder`, `updateSalesOrder`): Lưu đúng `totalAmount` (Doanh thu thuần trước thuế phục vụ hạch toán kế toán) và `vatAmount` (Thuế GTGT đầu ra) sao cho `totalAmount + vatAmount` đúng bằng số tiền thanh toán thực tế của khách.
   - `print/page.tsx`: Cập nhật mẫu in phiếu bán hàng bóc tách rõ ràng tiền trước thuế và thuế GTGT bóc tách cho đơn hàng bán lẻ.

### Bài học

> ⚠️ **RULE 90: Đối với các kênh Bán lẻ (`RETAIL`, `DIRECT_INDIVIDUAL`, `POS`), đơn giá niêm yết (`retailPrice`) được quy ước là ĐÃ BAO GỒM VAT; hệ thống PHẢI tự động bóc tách doanh thu trước thuế (`Total / (1 + VAT%)`) và tiền thuế VAT đầu ra. Đối với kênh B2B (`HORECA`, `WHOLESALE`, ...), đơn giá là giá CHƯA GỒM VAT và hệ thống tính cộng thêm VAT vào tổng thanh toán.**

---

## BUG-091: Phiếu Chuyển Kho Bị Treo Khi Xuất Kho Do Không Khớp Niên Vụ (Vintage) Với Tồn Kho Thực Tế

**Severity:** 🟡 High / Inventory & WMS Operations
**Date:** 2026-09-03
**Affected Modules:** `WMS` (Transfers — `TransferDetailDrawer.tsx`, `transfers/actions.ts`)

### Triệu chứng
1. Các phiếu chuyển kho ở trạng thái `CONFIRMED` (Kế toán đã duyệt) hoặc `PENDING_ACCOUNTING` bị kẹt, khi Thủ kho bấm "Xuất Kho & Vận Chuyển" thì hệ thống báo lỗi: `Kho xuất không đủ tồn kho cho SKU ... (niên vụ ...) (thiếu ... chai)`.
2. Phiếu chuyển kho khi lập có thể đã chọn một niên vụ không còn tồn (tồn = 0 chai) tại Kho Xuất (ví dụ chọn 2023 nhưng kho chỉ còn 2022, hoặc chọn 2021 nhưng kho chỉ còn NV), dẫn đến toàn bộ phiếu chuyển kho bị treo, không có cách nào sửa đổi niên vụ trên giao diện nếu không hủy phiếu lập lại.

### Nguyên nhân gốc rễ
1. Thiếu Server Action và UI cho phép cập nhật / đổi Niên vụ (Vintage) cho các dòng sản phẩm của phiếu chuyển kho khi phiếu chưa xuất kho (`DRAFT`, `PENDING_ACCOUNTING`, `CONFIRMED`).
2. Giao diện chi tiết phiếu chuyển kho (`TransferDetailDrawer.tsx`) trước đây không hiển thị tồn kho thực tế theo từng Niên Vụ và không cung cấp tính năng chọn Niên Vụ thay thế.

### Cách fix
1. **Server Actions (`transfers/actions.ts`)**:
   - Thêm `updateTransferLineVintage`: Cho phép đổi Niên vụ cho dòng sản phẩm khi phiếu ở trạng thái chưa xuất kho, tự động kiểm tra tồn kho của Niên vụ mới tại Kho Xuất.
   - Thêm `autoFixTransferVintages`: Tự động rà soát toàn bộ các dòng bị thiếu tồn kho theo niên vụ và đổi sang niên vụ có sẵn tồn kho tại Kho Xuất.
   - Cập nhật `getTransferDetail`: Tính toán và trả về danh sách `availableVintages` kèm số lượng tồn kho khả dụng `vintageAvailableStock` cho từng dòng.
2. **Giao diện (`TransferDetailDrawer.tsx`)**:
   - Hiển thị Banner cảnh báo màu vàng cam khi phát hiện phiếu có dòng sản phẩm bị lệch Niên Vụ so với tồn kho thực tế kèm nút bấm **`⚡ Tự Động Khớp Niên Vụ Còn Hàng`**.
   - Tại cột VTG của bảng sản phẩm: Hiển thị cảnh báo đỏ `⚠️ Tồn: X chai` nếu không đủ tồn, cung cấp nút **`[🔄 Đổi]`** cho phép Thủ kho/Kế toán chọn nhanh Niên vụ khả dụng từ dropdown và lưu lại tức thì.

### Bài học

> ⚠️ **RULE 91: Đối với các giao dịch điều chuyển kho nội bộ, luôn cung cấp cơ chế linh hoạt cho phép Thủ kho / Kế toán kiểm tra tồn theo Niên Vụ và đổi Niên Vụ (hoặc tự động khớp Niên Vụ còn hàng) trước khi xuất kho để tránh tình trạng phiếu bị treo do sai lệch niên vụ nhập liệu.**

---

## BUG-092: Đơn Hàng Tự Động Gắn Với Hóa Đơn Điện Tử Bị Thay Thế (0đ) & Lọc Hóa Đơn Điều Chỉnh / Thay Thế

**Severity:** 🟡 High / Data Integrity & Sales Accounting  
**Date:** 2026-09-04  
**Affected Modules:** `SLS` (Sales Orders), `FIN` (AR Invoices)

### Triệu chứng
1. Đơn hàng `SO-2608-0107` của cơ sở The Republic (`HR10021-01`) có tổng tiền 0đ, số lượng 0 chai, ở trạng thái `INVOICED` kết nối với hóa đơn `ar_invoices` số `00001149` (trạng thái `UNPAID`), gây hiểu nhầm và làm nhiễu dữ liệu bán hàng.
2. Về bản chất, hóa đơn `00001149` trên file thuế điện tử có ghi chú rõ *"Hóa đơn bị thay thế"* (được thay thế bằng hóa đơn `00001188` ngày 14/08/2026 xuất 6 chai `L60005` cho Bazomie).

### Nguyên nhân gốc rễ
1. Khi chạy script import / đồng bộ tự động dữ liệu hóa đơn điện tử đầu tháng 8/2026, logic import chỉ lọc theo dãy số hóa đơn mà không kiểm tra cột `Ghi chú` (`"Hóa đơn bị thay thế"`, `"Hóa đơn hủy"`) hoặc điều kiện `qty = 0` / `totalAmount = 0`, dẫn đến việc tự động sinh Sales Order và AR Invoice rác vào DB.

### Cách fix
1. Cập nhật trạng thái của `SO-2608-0107` sang `CANCELLED` kèm ghi chú: `"Đơn hàng hủy do gắn với Hóa đơn điện tử 00001149 bị thay thế"`.
2. Cập nhật trạng thái hóa đơn `ar_invoices` số `00001149` sang `CANCELLED` kèm ghi chú: `"Hóa đơn bị thay thế trên hệ thống thuế (không phát sinh công nợ)"`.
3. Rà soát toàn bộ 105 hóa đơn phát hành trong tháng 8/2026:
   - Xác định 2 hóa đơn điều chỉnh giảm sai sót (`00001155` cho Paolo & Chi, `00001156` cho Valhalla) và 1 hóa đơn thay thế (`00001188` cho Bazomie).
   - Đã tạo bổ sung đơn hàng `SO-2608-0154` và hóa đơn `ar_invoices` số `00001188` (ngày 14/08/2026, 6 chai `L60005` @ 510.000đ, thành tiền 3.060.000đ + VAT = 3.366.000đ) cho khách hàng **Quinza Restaurant (`HR10044-01`)** để ghi nhận doanh thu và công nợ thực tế thay thế cho hóa đơn 1149.
   - Xác nhận trong cơ sở dữ liệu hiện tại không còn bất kỳ đơn hàng chuẩn hoặc hóa đơn nào khác bị số tiền 0đ hoặc âm.

### Bài học

> ⚠️ **RULE 92: Khi đồng bộ hoặc sinh đơn hàng từ file dữ liệu Hóa Đơn Điện Tử (HĐĐT), BẮT BỤC phải kiểm tra và loại trừ các hóa đơn có ghi chú `"Hóa đơn bị thay thế"`, `"Hóa đơn xóa bỏ / hủy"`, hoặc có số lượng / tổng tiền bằng 0. Đối với hóa đơn điều chỉnh giảm sai sót (tiền âm / số lượng âm), cần xử lý riêng theo luồng Hóa đơn điều chỉnh / Bút toán giảm trừ, không được tạo đơn Sales Order thông thường.**

---

## BUG-093: Minified React Error #310 — Rendered More Hooks Than Previous Render in TransferDetailDrawer

**Severity:** 🔴 Critical / App Crash — Dashboard Error Boundary Triggered  
**Date:** 2026-09-08  
**Affected Modules:** `WMS` (Transfers, Warehouse — `TransferDetailDrawer.tsx`)

### Triệu chứng
1. Khi người dùng thao tác trên hệ thống (mở trang Kho hàng, Chuyển kho hoặc Ký gửi), màn hình bị crash và rơi vào Error Boundary (`src/app/dashboard/error.tsx`).
2. Màn hình hiển thị: *"Không thể tải Dashboard - Có thể do mất kết nối database hoặc lỗi server"* kèm dòng lỗi đỏ:
   ```
   Minified React error #310; visit https://react.dev/errors/310 for the full message or use the non-minified dev environment for full errors and additional helpful warnings.
   ```

### Nguyên nhân gốc rễ
1. React Error #310 là: *"Rendered more hooks than during the previous render"*.
2. Trong component `TransferDetailDrawer.tsx`, tại dòng 67 có lệnh return sớm:
   ```tsx
   if (!transferId) return null
   ```
3. Tuy nhiên, 4 hooks `useState` xử lý chức năng chỉnh sửa niên vụ (vintage) lại được khai báo ở dòng 160–163 (sau dòng `if (!transferId) return null`):
   ```tsx
   const [editingVintageLineId, setEditingVintageLineId] = useState<string | null>(null)
   const [selectedNewVintage, setSelectedNewVintage] = useState<string>('')
   const [vintageUpdating, setVintageUpdating] = useState(false)
   const [autoFixing, setAutoFixing] = useState(false)
   ```
4. Khi component được mount ban đầu với `transferId = null`, React chỉ ghi nhận các hook phía trước dòng return sớm. Khi người dùng bấm vào một phiếu chuyển bất kỳ (`transferId != null`), component re-render và chạy tiếp qua dòng 67 đến dòng 160, gọi thêm 4 hook `useState`. Sự thay đổi số lượng hook giữa các lần render vi phạm **Rules of Hooks** của React, dẫn đến việc ứng dụng crash ngay lập tức.

### Cách fix
1. Chuyển toàn bộ 4 hook `useState` lên đầu component `TransferDetailDrawer` (ngay sau các state khác, trước bất kỳ câu lệnh điều kiện hay `return` nào).
2. Viết script kiểm tra AST tĩnh toàn bộ 309 component trong dự án để đảm bảo không còn bất kỳ vi phạm Rules of Hooks nào khác.

### Bài học

> ⚠️ **RULE 93: TUYỆT ĐỐI KHÔNG ĐƯỢC khai báo React Hooks (useState, useEffect, useMemo, useCallback, useRef...) sau bất kỳ câu lệnh điều kiện hoặc early return (`if (...) return ...`). TẤT CẢ các hooks BẮT BUỘC phải được đặt ở đầu hàm component.**

---

## BUG-094: Phiếu Xuất Bán Hàng (DO) Cấn Trừ Nhầm Vào Kho Dự Trữ Thường Tín & Thiếu Ràng Buộc Kho Trong WMS

**Severity:** 🔴 Critical / Data Integrity — Inventory Misallocation  
**Date:** 2026-09-08  
**Affected Modules:** `WMS` (Warehouse, Delivery Orders, Inventory Lots — `actions-do.ts`, `actions.ts`)

### Triệu chứng
1. Kiểm tra tồn kho tại Kho Thường Tín (`WH-TA-TT`), mã sản phẩm `L10023` (*La Jara Prosecco Millesimato Dry*) chỉ hiển thị còn **20 chai**, trong khi kiểm kê thực tế ngày 01/08/2026 và báo cáo tồn kho đều ghi nhận **60 chai** (Pallet 2: 5 thùng x 12 chai).
2. Mở rộng kiểm tra toàn bộ 76 mã tại Kho Thường Tín, phát hiện tổng cộng **266 chai** thuộc **17 mã sản phẩm** đã bị cấn trừ qua **95 dòng DO bán hàng**.

### Nguyên nhân gốc rễ
1. **Nguyên tắc vận hành doanh nghiệp**: Kho Thường Tín là kho tổng dự trữ (Bulk/Reserve Warehouse), **CHỈ XUẤT ĐIỀU CHUYỂN KHO (Transfer Order)** về Giang Văn Minh hoặc Showroom, tuyệt đối không xuất bán hàng trực tiếp. Mọi đơn bán hàng (SO -> DO) phải xuất từ Kho Giang Văn Minh (`WH-TA-GVM`).
2. **Lỗi logic phân bổ lô (Fulfillment)**: Khi hệ thống chạy xuất kho tự động cho các đơn hàng tháng 8, thuật toán FIFO duyệt tìm lô có ngày nhập sớm nhất nhưng không lọc giới hạn kho theo `warehouseId = WH-TA-GVM`. Do cả lô Kho Thường Tín và Kho GVM đều có ngày nhập `01/08/2026`, PostgreSQL đã trả về các lô ở Thường Tín trước, dẫn đến việc trừ 266 chai vào Kho Thường Tín dù trên tiêu đề DO chỉ định kho xuất là GVM.
3. **Thiếu Hard Constraint trong code**: Hàm `createDeliveryOrder` trong `actions-do.ts` và `actions.ts` chưa có kiểm tra chặn tạo DO từ `WH-TA-TT` và chưa kiểm tra ràng buộc `lot.location.warehouseId === warehouseId`.

### Cách fix
1. **Khôi phục dữ liệu**: Chạy transaction nguyên tử chuyển toàn bộ 95 dòng DO trỏ về đúng lô ở Kho Giang Văn Minh, hoàn trả đủ **266 chai** về Kho Thường Tín (mã `L10023` trở về đúng **60 chai**; tất cả 17 mã đều khớp 100% kiểm kê).
2. **Khóa chặt Hard Constraints trong WMS (`actions-do.ts` & `actions.ts`)**:
   - Chặn tuyệt đối: `if (wh.code === 'WH-TA-TT') throw new Error('Kho Thường Tín chỉ xuất điều chuyển (TO), không được tạo DO bán hàng!')`.
   - Chặn chọn lô chéo kho: `if (lot.location.warehouseId !== warehouseId) throw new Error('Lô hàng không nằm trong Kho xuất hàng của phiếu DO!')`.

### Bài học

> ⚠️ **RULE 94: Kho tổng dự trữ Thường Tín (`WH-TA-TT`) CHỈ ĐƯỢC PHÉP XUẤT QUA PHIẾU ĐIỀU CHUYỂN KHO (Transfer Order), TUYỆT ĐỐI KHÔNG ĐƯỢC TẠO PHIẾU XUẤT BÁN HÀNG (DO). Khi tạo DO xuất kho, BẮT BUỘC phải xác thực chặt chẽ `lot.location.warehouseId === deliveryOrder.warehouseId`, cấm chọn lô chéo kho.**

---

## BUG-095: Cấn Trừ Nhầm Lô Kho Showroom (WH-LYS-SR) Cho Các Đơn Bán Hàng Thắng Ân Xuất Từ Kho Giang Văn Minh

**Severity:** 🔴 Critical / Data Integrity — Inventory Cross-Warehouse Misallocation  
**Date:** 2026-09-08  
**Affected Modules:** `WMS` (Warehouse, Delivery Orders, Inventory Lots — `actions-do.ts`, `actions.ts`)

### Triệu chứng
1. Kiểm tra tồn kho tại Kho Showroom (`WH-LYS-SR`), hai mã rượu Sandy Cove (*Sandy Cove Sauvignon Blanc* `L60001` và *Sandy Cove Pinot Noir* `L60002`) đều hiển thị tồn **0 chai**, dù Showroom không hề bán hết.
2. Kiểm tra chi tiết phát hiện toàn bộ các đơn hàng của khách hàng Thắng Ân như LABRI, Hummingbird, Ambrys... xuất từ Kho Giang Văn Minh (`WH-TA-GVM`) lại bị cấn trừ vào các lô hàng thuộc Kho Showroom (`WH-LYS-SR`) do pháp nhân Ly's Cellar (`LC`) sở hữu.
3. Mở rộng rà soát toàn bộ hệ thống phát hiện có **134 dòng DO** (thuộc 53 mã sản phẩm, tổng cộng **273 chai**) bị trừ nhầm vào Kho Showroom theo cùng cơ chế.

### Nguyên nhân gốc rễ
1. **Lỗi thuật toán FIFO không ràng buộc Kho và Pháp nhân**: Khi phân bổ lô tự động cho các đơn hàng tháng 8, thuật toán duyệt lô hàng theo ngày nhập sớm nhất (`receivedDate ASC`). Lô tại Kho Showroom có ngày nhập là `11/07/2026`, trong khi lô tại Kho Giang Văn Minh có ngày nhập là `01/08/2026`. Do `11/07 < 01/08`, hệ thống đã ưu tiên vét sạch các lô ở Kho Showroom trước.
2. **Thiếu kiểm tra đối chiếu**: Hàm tạo DO trước đây thiếu điều kiện kiểm tra `lot.location.warehouseId === do.warehouseId` và `lot.ownerEntityId === so.legalEntityId`.

### Cách fix
1. **Khôi phục dữ liệu**: Chạy transaction nguyên tử chuyển toàn bộ 134 dòng DO trỏ về đúng lô ở Kho Giang Văn Minh (`WH-TA-GVM`), hoàn trả đủ **273 chai** về Kho Showroom (`WH-LYS-SR`).
2. **Kết quả kiểm chứng sau phục hồi**:
   - Kho Showroom (`WH-LYS-SR`): Khôi phục nguyên vẹn 10 chai Sandy Cove Sauvignon Blanc (`L60001`) và 7 chai Sandy Cove Pinot Noir (`L60002`).
   - Kho Giang Văn Minh (`WH-TA-GVM`): Các đơn của LABRI, Hummingbird, Ambrys... trỏ đúng về lô tại GVM, số lượng DO sai lệch về 0.
   - Toàn bộ 134 dòng DO của Kho GVM giờ đây đều trỏ 100% về các lô thuộc Kho GVM.
3. **Bảo vệ hệ thống**: Khóa chặt kiểm tra kép trong WMS (`actions-do.ts` & `actions.ts`) theo RULE 94, chặn tuyệt đối việc xuất hàng chéo kho hoặc sai pháp nhân sở hữu.

### Bài học

> ⚠️ **RULE 95: Khi chạy thuật toán phân bổ tồn kho (Fulfillment / Allocation) hoặc tạo DO tự động, BẮT BUỘC phải lọc chính xác `warehouseId` của kho xuất hàng và `legalEntityId` của pháp nhân đơn hàng TRƯỚC KHI sắp xếp theo FIFO/FEFO (`receivedDate`). Tuyệt đối không được tìm kiếm lô khả dụng trên phạm vi toàn công ty mà không cô lập theo kho xuất.**

---

## BUG-096: Lỗi Trùng Lặp Khóa Duy Nhất `lotNo` Khi Nhận Hàng Chuyển Kho (Transfer Order) Nhiều Dòng

**Severity:** 🔴 High / Operational Blocker  
**Date:** 2026-09-10  
**Affected Modules:** `WMS` (Transfer Orders, Inventory Stock Lots — `transfers/actions.ts`, `warehouse/actions.ts`, `consignment/actions.ts`)

### Triệu chứng
Khi người dùng bấm "Xác Nhận Đã Nhận Hàng" trên phiếu chuyển kho (ví dụ: `TO-2608-0005` gồm 13 dòng sản phẩm), giao diện báo lỗi đỏ:
`Lỗi nhận kho: Invalid prisma.stockLot.create() invocation: Unique constraint failed on the fields: ('lotNo')`.

### Nguyên nhân gốc rễ
1. **Lỗi sắp xếp chuỗi (Alphabetical Sort Collision)**: Mã lô chuyển kho cũ trong DB có format 5 chữ số (`TRF-00577`), trong khi thuật toán tạo mã mới dùng `padStart(6, '0')` (`TRF-000578`). Do sắp xếp dạng chuỗi trong PostgreSQL, `'TRF-00577' > 'TRF-000578'`, dẫn tới câu lệnh `findFirst({ where: { lotNo: { startsWith: 'TRF-' } }, orderBy: { lotNo: 'desc' } })` luôn trả về mã cũ `TRF-00577`.
2. **Sinh trùng mã trong vòng lặp**: Câu lệnh `findFirst` nằm bên trong vòng lặp `for (const line of to.lines)`. Khi sang dòng sản phẩm thứ 2, hệ thống tiếp tục lấy `577 + 1 = 578` và cố gắng insert một lô nữa có cùng mã `TRF-000578`, vi phạm ràng buộc duy nhất `@unique` của trường `lotNo`.

### Cách fix
1. Trong `src/app/dashboard/transfers/actions.ts` (`receiveTransferOrder`):
   - Đưa việc xác định số thứ tự lớn nhất ra bên ngoài vòng lặp.
   - Quét danh sách các lô `TRF-` và parse số tự nhiên bằng regex/parseInt để tìm giá trị cực đại thực tế, không phụ thuộc vào thứ tự sắp xếp chuỗi (alphabetical order).
   - Trong vòng lặp từng dòng sản phẩm, tăng biến đếm số thứ tự liên tục `currentTrfSeq++` và kiểm tra tập `Set(existingLotNos)` để tránh tuyệt đối mọi va chạm mã lô.
2. Áp dụng chuẩn hóa tương tự cho `src/app/dashboard/consignment/actions.ts` và `src/app/dashboard/warehouse/actions.ts`.

### Bài học

> ⚠️ **RULE 96: Khi sinh mã số tự tăng (như `StockLot.lotNo`, `TransferOrder.transferNo`...) trong các tác vụ xử lý nhiều dòng (batch/loop), BẮT BUỘC phải xác định số thứ tự lớn nhất bằng phép so sánh số học (numeric parsing) bên ngoài vòng lặp, và tuần tự tăng biến đếm trong bộ nhớ (in-memory counter). TUYỆT ĐỐI KHÔNG gọi `findFirst({ orderBy: 'desc' })` dạng chuỗi bên trong vòng lặp vì sẽ gây lỗi va chạm chuỗi khác độ dài và trùng lặp mã duy nhất.**

---

## BUG-097: Không Xem Được Lịch Sử & Ảnh Check-in Trong Ngày (Timezone Desync, Thiếu Feed Tab Hôm Nay & Lỗi Lọc Ngày Client)

**Severity:** 🟡 Medium / UX & Visibility  
**Date:** 2026-09-11  
**Affected Modules:** `Sales Field Visits` (`/dashboard/sales/visits`, `SalesVisitsClient.tsx`, `actions.ts`, `page.tsx`)

### Triệu chứng
1. Nhân viên thị trường check-in hoặc check-out tại điểm bán thành công (có chụp ảnh camera thực tế), nhưng trên tab "Check-in Hôm Nay" chỉ hiển thị các điểm lên lịch mà không hề thấy hình ảnh check-in vừa chụp hay nhật ký công việc đã xong trong ngày.
2. Tại tab "Lịch Sử & Hình Ảnh", bảng danh sách báo trống hoặc không lọc được chính xác ảnh chụp trong ngày, bộ lọc ngày bị khóa cứng theo UTC và quản lý không xem được ảnh của tất cả nhân viên.

### Nguyên nhân gốc rễ
1. **Lệch múi giờ UTC vs Local (Timezone Desync)**: Hàm `getSalesVisits` trong `actions.ts` dùng `${filters.date}T00:00:00.000Z` (UTC 00:00 = 07:00 sáng tại Việt Nam). Các ca check-in sáng sớm hoặc lệch ngày UTC bị bỏ lọt khỏi câu query.
2. **Tab 1 ("Check-in Hôm Nay") chỉ render `todayPlanVisits`**: Tab này chỉ hiển thị danh sách các điểm đã lên lịch trước (`PLANNED`). Khi ca check-in hoàn tất hoặc nhân viên đi khách đột xuất (`UNPLANNED`), dữ liệu check-in thực tế kèm ảnh chụp không có container hiển thị trên Tab 1.
3. **`initialVisits` trong `page.tsx` bị ép lọc chỉ ngày hôm nay**: `getSalesVisits({ date: todayStr })` khiến initial state chỉ lấy ngày hôm nay, nếu đầu ngày chưa ai check-in thì tab Lịch sử bị rỗng hoàn toàn.
4. **Lỗi map trên client**: Tab 4 lọc `historyVisits.filter` nhưng vòng lặp render bên dưới lại gọi `historyVisits.map` thay vì mảng đã lọc, và không có nút xóa nhanh lọc ngày.

### Cách fix
1. **Chuẩn hóa Timezone**: Trong `actions.ts` và `SalesVisitsClient.tsx`, chuyển toàn bộ logic so khớp ngày sang múi giờ Việt Nam (`+07:00` và `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })`).
2. **Bổ sung Feed ảnh & nhật ký thực tế trên Tab 1**: Thêm section **"Ảnh & Lượt Check-in Thực Tế Hôm Nay"** ngay dưới danh sách lịch hẹn: hiển thị trực quan ảnh check-in, ảnh check-out, thời gian vào/ra, toạ độ Google Maps, và ghi chú kết quả. Bấm ảnh phóng to xem chi tiết kèm watermark và nút tải ảnh.
3. **Cải tiến Tab 4 (Lịch Sử)**: Thêm các chip chọn nhanh `[Tất Cả]`, `[Hôm Nay]`, nút clear ngày, bộ chọn Sale hỗ trợ `Tất cả nhân viên`, và map chính xác `filteredHistoryVisits`.
4. **`page.tsx` nạp toàn bộ lượt viếng thăm gần nhất**: `getSalesVisits()` không ép cứng date filter lúc tải trang để đảm bảo dữ liệu luôn sẵn sàng.

### Bài học

> ⚠️ **RULE 97: Đối với các module thực địa có ảnh chụp và toạ độ GPS (như Field Visit / Check-in), BẮT BUỘC phải chuẩn hóa định dạng ngày theo múi giờ địa phương (`Asia/Ho_Chi_Minh` / `+07:00`) khi truy vấn DB; đồng thời giao diện Check-in trong ngày (Daily Tab) PHẢI CÓ container hiển thị ảnh chụp camera thực tế & nhật ký hoàn thành ngay sau khi thao tác, không bắt người dùng phải tự tìm sang tab Lịch sử.**

---

## BUG-098: Lệch Thứ Trong Tuần (Thứ 6 Hiển Thị Thứ 7 Do UTC Shift), Quy Trình Check-in 2 Bước Rườm Rà & Chữ Watermark GPS/Thời Gian Bị Nhỏ

**Severity:** 🟡 Medium / UX & Field Efficiency  
**Date:** 2026-09-11  
**Affected Modules:** `Sales Field Visits` (`/dashboard/sales/visits`, `SalesVisitsClient.tsx`, `LiveCameraModal.tsx`, `actions.ts`)

### Triệu chứng
1. Hôm nay là Thứ Sáu (2026-09-11), nhưng tiêu đề hiển thị thành "Thứ Bảy" và ô hôm nay trên lưới tuần bị nhảy sang cột Thứ 7.
2. Quy trình viếng thăm thực địa bắt buộc 2 bước (Check-in chụp ảnh + Check-out nhập ghi chú kết quả và chụp thêm ảnh lần 2), có banner ghim chiếm chỗ "ĐANG Ở ĐIỂM BÁN" gây bất tiện và thao tác rườm rà cho sale chạy thị trường.
3. Chữ watermark thông tin địa chỉ, toạ độ GPS và thời gian trên ảnh chụp thực tế quá nhỏ, khó đọc khi xem trên điện thoại hoặc khi thu nhỏ ảnh.

### Nguyên nhân gốc rễ
1. **Lệch ngày do UTC ISO Date String**: Logic tạo mảng `weekDates` dùng `d.toISOString().split('T')[0]` trên đối tượng `Date` tại mốc nửa đêm GMT+7 (00:00:00). Tại GMT+7, 00:00 tương ứng 17:00 ngày hôm trước theo chuẩn UTC, làm toàn bộ 7 ngày bị lùi 1 ngày trong chuỗi ngày UTC. Do đó, `dateStr === todayStr` khớp nhầm vào index 5 (Thứ Bảy) thay vì index 4 (Thứ Sáu).
2. **Workflow Check-out thừa thãi**: Bắt buộc 2 lần chụp ảnh (đến và về) và chặn nhân viên không được check-in khách khác khi chưa check-out, không phù hợp thực tế đi thị trường nơi sale chỉ cần chụp 1 ảnh xác nhận mặt tiền/quầy rượu tại điểm bán là hoàn tất.
3. **Watermark không co giãn theo độ phân giải ảnh**: Cỡ chữ watermark được cố định 11-13px bên trong dải banner cao 46px, khi chụp bằng camera độ phân giải cao (1280x720 hoặc full HD) chữ trở nên rất nhỏ so với toàn bộ bức ảnh.

### Cách fix
1. **Sửa tính toán ngày & thứ tuần**:
   - Thêm helper `getVietnameseDayName` dựa trực tiếp vào `d.getDay()` (0 = Chủ Nhật, 1 = Thứ Hai, ... 5 = Thứ Sáu).
   - Dùng `formatLocalDateStr` và đặt giờ `setHours(12, 0, 0, 0)` khi tính các ngày trong tuần để tránh tuyệt đối mọi sai lệch do múi giờ/DST.
   - Tiêu đề dùng trực tiếp `getVietnameseDayName(today)`.
2. **Rút gọn quy trình Check-in 1 bước (Single-step Check-in)**:
   - Khi sale chụp 1 ảnh check-in, Server Action `checkInSalesVisit` ghi nhận trạng thái `COMPLETED` ngay lập tức, tự động đánh dấu hoàn thành điểm trong kế hoạch ngày.
   - Loại bỏ hoàn toàn modal Check-out, banner "Đang ở điểm bán" và điều kiện chặn check-in điểm tiếp theo.
3. **Phóng to và làm nổi bật Watermark GPS & Thời Gian**:
   - Tự động scale cỡ chữ theo độ phân giải canvas (`scale = Math.max(1.15, Math.min(2.8, canvas.width / 580))`).
   - Tăng chiều cao banner lên `108 * scale` px.
   - Thời gian: font size `19 * scale` px, in đậm màu Vàng Gold (`#FFD166`).
   - Địa chỉ & Toạ độ GPS: font size `17 * scale` px, in đậm màu Trắng Sáng (`#FFFFFF`), tự động cắt gọn vừa vặn chiều ngang ảnh.
   - Tên khách hàng & Sale: font size `13 * scale` px, in đậm màu Teal (`#87CBB9`).

### Bài học

> ⚠️ **RULE 98: Khi xây dựng tính năng chụp ảnh thực địa (Field Operations / Proof of Visit), watermark GPS và thời gian BẮT BUỘC phải tự động scale tỷ lệ thuận với độ phân giải ảnh để luôn rõ ràng sắc nét khi xem trên mọi màn hình; đồng thời luồng check-in phải tối giản 1 thao tác (1 ảnh hoàn thành ngay), không áp đặt workflow 2 bước (check-in/check-out) gây cản trở và lãng phí thời gian của nhân viên thị trường.**

---

## BUG-099: Build Fail Trên Vercel — Exported Function Phải Là Async Trong File 'use server' (Turbopack Server Actions)

**Severity:** 🔴 High / Deployment Blocker  
**Date:** 2026-09-11  
**Affected Modules:** `Sales Field Visits` (`/dashboard/sales/visits/actions.ts`)

### Triệu chứng
Khi build dự án trên Vercel (Commit `9d0efae`), quá trình `next build` (Turbopack) bị crash với lỗi:
```
Error: Turbopack build failed with 1 errors:
./wine-erp/src/app/dashboard/sales/visits/actions.ts:43:17
Ecmascript file had an error
  41 |  * Keeps list queries lightweight while allowing on-demand full resolution viewing.
  42 |  */
> 43 | export function parseVisitPhoto(rawPhoto: string | null | undefined): { thumb: string; full: string; hasFull: boolean } {
     |                 ^^^^^^^^^^^^^^^
Server Actions must be async functions.
```

### Nguyên nhân gốc rễ
1. File `actions.ts` có chỉ thị `'use server'` ở đầu file.
2. Theo cơ chế của Next.js (đặc biệt là Next.js 15/16 và Turbopack), **MỌI function được `export`** từ một file có `'use server'` đều được compiler coi là một **Server Action** RPC endpoint có thể gọi từ client.
3. Server Action bắt buộc phải là một hàm bất đồng bộ (`async function`).
4. Hàm helper `parseVisitPhoto` được viết dạng đồng bộ (`export function parseVisitPhoto(...)`) chỉ để bóc tách chuỗi JSON `{ thumb, full }` nội bộ trong file, nhưng do có từ khóa `export`, Turbopack đã cố gắng biên dịch nó thành một Server Action và ném lỗi `Server Actions must be async functions`.

### Cách fix
1. Xóa từ khóa `export` khỏi `parseVisitPhoto`, chuyển thành hàm helper nội bộ:
   ```typescript
   function parseVisitPhoto(rawPhoto: string | null | undefined): { thumb: string; full: string; hasFull: boolean } {
       // ...
   }
   ```
2. Đã commit và push bản vá tại commit `688ad96`.
3. Kiểm tra lại local build: `npm run build` hoàn tất thành công trong 30.0s (66/66 routes generated).

### Bài học

> ⚠️ **RULE 99: Trong bất kỳ file nào có chỉ thị `'use server'`, TUYỆT ĐỐI KHÔNG `export` các hàm helper đồng bộ (non-async functions). Mọi hàm được `export` trong file `'use server'` đều được Next.js App Router coi là Server Action. Nếu là helper dùng nội bộ, giữ nguyên phạm vi module (bỏ `export`); nếu cần chia sẻ dùng chung ở client hoặc các module khác, phải tách ra file tiện ích riêng (ví dụ `lib/utils.ts` hoặc `helpers.ts`) KHÔNG có `'use server'`.**

---

## BUG-100: Ảnh Phóng To (Preview Modal) Ở Tab Check-in Hôm Nay Bị Mờ Do Thiếu visitId Để Lazy Load Ảnh Gốc HD

### Triệu chứng
- Khi người dùng bấm vào ảnh chụp thực địa trong tab **Check-in Hôm Nay** (`activeTab === 'CHECKIN'`), modal phóng to ảnh hiện lên nhưng ảnh bị mờ căm, vỡ hạt, không thể đọc rõ bảng hiệu hoặc nhãn chai rượu vang.

### Nguyên nhân gốc rễ
1. Hệ thống sử dụng kiến trúc nén 2 tầng: khi chụp ảnh bằng camera thực địa, `LiveCameraModal` sinh đồng thời 1 ảnh gốc phân giải cao HD (1280px) và 1 ảnh thumbnail nhỏ để tối ưu 90%+ băng thông mạng và dung lượng payload khi tải danh sách.
2. Hàm server action `getSalesVisits()` chỉ trả về thumbnail (`parseVisitPhoto(v.checkInPhoto).thumb`).
3. Khi người dùng bấm vào ảnh để phóng to, `PhotoViewerModal` có một `useEffect` tự động gọi server action `getSalesVisitFullPhoto(viewPhoto.visitId)` để tải ảnh gốc nét HD đè lên thumbnail.
4. Tuy nhiên, tại thẻ hiển thị ảnh của tab Hôm Nay (`SalesVisitsClient.tsx` dòng ~2197), sự kiện `onClick` chỉ truyền `title` và `url` mà quên truyền `visitId: v.id`. Do thiếu `visitId`, `useEffect` không kích hoạt, dẫn đến modal hiển thị ảnh thumbnail kéo dãn to ra toàn màn hình, gây mờ và vỡ nét.
5. Ngoài ra, độ phân giải thumbnail cũ là 240px @ 0.5 chất lượng nén, quá nhỏ so với kích thước thẻ card trên màn hình điện thoại Retina.

### Cách fix
1. Trong [SalesVisitsClient.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/sales/visits/SalesVisitsClient.tsx), bổ sung `visitId: v.id` vào `setViewPhoto(...)`:
   ```typescript
   onClick={() => setViewPhoto({
       title: `Ảnh Check-in: ${v.customerName}`,
       url: (v.checkInPhoto || v.checkOutPhoto)!,
       visitId: v.id
   })}
   ```
2. Trong [actions.ts](file:///d:/Lyruou/wine-erp/src/app/dashboard/sales/visits/actions.ts), trong hàm `getSalesVisitFullPhoto`: dự phòng `visit.checkInPhoto || visit.checkOutPhoto` để đảm bảo tìm thấy ảnh gốc trong mọi trường hợp.
3. Trong [LiveCameraModal.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/sales/visits/LiveCameraModal.tsx), nâng cấp thumbnail lên 480px với chất lượng 0.7 JPEG, giúp ảnh thumbnail hiển thị sắc nét trên cả màn hình di động Retina trước khi ảnh gốc nạp xong.
4. Cải tiến giao diện `PhotoViewerModal`: hiển thị trạng thái `Đang tải ảnh gốc phân giải cao HD...` rõ ràng với spinner và đổi sang `✓ Ảnh chụp camera thực tế tại điểm bán (Độ nét cao HD)` khi hoàn tất.

### Bài học
> ⚠️ **RULE 100: Khi áp dụng kiến trúc Thumbnail + Lazy Full Resolution, MỌI điểm kích hoạt xem ảnh phóng to (preview modal) trên Client PHẢI truyền kèm định danh bản ghi (`visitId`/`recordId`). Không được để sót bất kỳ vị trí hiển thị nào chỉ truyền thumbnail URL mà thiếu ID nạp ảnh gốc.**

---

## BUG-101: Dropdown Chọn Sản Phẩm Trên Tờ Trình Cơ Chế Giá & Tasting Bị Che / Cắt Do Bị Giam Trong Container max-h-64 overflow-y-auto

### Mô tả lỗi
- **Triệu chứng:** Khi người dùng tạo hoặc chỉnh sửa tờ trình (Proposals) có chọn sản phẩm theo dòng (Đề xuất giá theo chai hoặc Tasting thử rượu), khi bấm vào ô chọn sản phẩm (SearchableProductCombobox) ở các dòng dưới, danh sách xổ xuống bị che khuất, cắt cụt chỉ thấy 1 mẩu hoặc biến mất hoàn toàn, rất khó bấm chọn.
- **Nguyên nhân gốc rễ:**
  1. Container danh sách các dòng sản phẩm (`priceLines`) được bọc bởi thẻ `<div className="space-y-2 max-h-64 overflow-y-auto pr-1">`. Thuộc tính `overflow-y-auto` kèm `max-h-64` (256px) tạo ra một stacking/clipping context giam giữ mọi phần tử con có `position: absolute`. Khi dropdown sản phẩm xổ xuống (`max-h-72`), nó bị cắt ngang bởi đáy của container thay vì tràn ra ngoài giao diện.
  2. Các dòng sản phẩm không có thứ tự `z-index` phân cấp, khiến dòng phía dưới có thể che phủ popup của dòng phía trên nếu cả hai đều nằm trong DOM.
  3. `SearchableProductCombobox` chỉ mở xuống dưới cố định (`top-full mt-1`), khi dòng nằm ở gần đáy màn hình sẽ bị tràn khỏi viewport.
  4. Cơ chế đóng mở dựa vào `onBlur` có `setTimeout(..., 250)` khiến người dùng khi kéo thanh cuộn dropdown có thể vô tình làm đóng menu; khi click vào sản phẩm đã chọn thì ô input vẫn giữ nguyên chuỗi đầy đủ và lọc ra đúng 1 sản phẩm thay vì hiển thị danh sách để đổi sang sản phẩm khác.

### Cách khắc phục
1. **Xóa bỏ `max-h-64 overflow-y-auto`** ở cả 2 phân hệ (Tờ trình Giá Đặc Biệt & Tờ trình Tasting) trong [ProposalsClient.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/proposals/ProposalsClient.tsx). Drawer vốn đã có thanh cuộn chính toàn trang mượt mà, cho phép danh sách mở rộng tự nhiên mà không tạo nested scroll trap.
2. **Bổ sung `z-index` phân cấp giảm dần** cho từng dòng: `style={{ zIndex: priceLines.length - idx + 10 }}` và `z-50` khi ô combobox đang mở.
3. **Thêm Smart Auto-Flip Positioning:** Tự động đo khoảng cách còn lại tới đáy màn hình (`window.innerHeight - rect.bottom`), nếu dưới 280px và phía trên còn nhiều khoảng trống hơn thì tự động bật lên trên (`bottom-full mb-1.5`).
4. **Cải tiến UX tìm kiếm & đóng mở:**
   - Sử dụng `document.addEventListener('mousedown', handleClickOutside)` thay vì `onBlur` timeout, giúp việc click / kéo scrollbar trên dropdown không bị tự tắt.
   - Khi focus vào sản phẩm đã có, danh sách hiển thị top 50 sản phẩm thay vì chỉ lọc ra đúng 1 sản phẩm trùng tên.
   - Thêm nút xóa nhanh `X` để bỏ chọn sản phẩm ngay lập tức.
   - Tối ưu giao diện dropdown tương thích cả chế độ sáng và tối (dark mode).

### Bài học
> ⚠️ **RULE 101: Tuyệt đối KHÔNG đặt các thành phần có Dropdown/Combobox (`position: absolute`) bên trong các container cha có `overflow: auto` hoặc `overflow: hidden` với chiều cao cố định (`max-h-*`) nếu modal/drawer đã có scrollbar riêng. Luôn dùng click-outside listener thay cho onBlur timeout và bổ sung smart flip (trên/dưới) theo viewport.**

---

## BUG-102: Giới Hạn Trang Cố Định (Hardcoded .slice(0, 8)) & Thiếu Điều Hướng Phân Trang Đơn Bán Hàng

### Mô tả lỗi
- **Triệu chứng:** Người dùng vào phân hệ Quản lý Đơn Bán Hàng (`/dashboard/sales`), thanh phân trang chỉ hiển thị các nút từ trang 1 đến trang 8. Không thể xem được các đơn hàng cũ hơn (từ trang 9 trở đi), dù tổng số đơn hàng trong cơ sở dữ liệu lớn hơn rất nhiều.
- **Nguyên nhân gốc rễ:**
  1. Trong `SalesClient.tsx`, thanh phân trang render danh sách số trang bằng đoạn code:
     `Array.from({ length: Math.ceil(total / 20) }, (_, i) => i + 1).slice(0, 8).map(...)`
     Hàm `.slice(0, 8)` đã cắt bỏ toàn bộ các trang từ 9 trở đi trên giao diện.
  2. Giao diện hoàn toàn không có các nút điều hướng cơ bản: Trang đầu (`«`), Trang trước (`‹`), Trang sau (`›`), Trang cuối (`»`). Do đó khi bị cắt số trang, người dùng không có cách nào để chuyển tiếp trang.
  3. Thiếu tùy chọn kích thước trang (`pageSize`), cố định 20 đơn/trang khiến việc tra cứu lịch sử đơn hàng kéo dài nhiều thao tác.

### Cách khắc phục
1. **Loại bỏ hardcode `.slice(0, 8)`** và thay bằng thuật toán Smart Pagination (tương tự chuẩn `ProductTable.tsx`):
   - Tự động rút gọn bằng dấu ba chấm `...` khi tổng số trang lớn hơn 7 (ví dụ: `1 ... 7 8 9 ... 42` hoặc `1 2 3 4 5 ... 42`).
   - Đảm bảo luôn hiển thị trang 1 và trang cuối cùng.
2. **Bổ sung cụm nút điều hướng đầy đủ:**
   - Trang đầu (`ChevronsLeft`), Trang trước (`ChevronLeft`), Trang sau (`ChevronRight`), Trang cuối (`ChevronsRight`) có trạng thái `disabled` và `opacity` chuẩn khi ở đầu/cuối danh sách.
   - Tự động scroll mượt (`window.scrollTo`) lên đầu danh sách khi chuyển trang.
3. **Thêm tùy chọn số đơn trên mỗi trang (`pageSize`):**
   - Hỗ trợ xem linh hoạt `20`, `50`, hoặc `100` đơn/trang.
   - Khi đổi `pageSize`, tự động reset về trang 1 và refetch query với kích thước mới.
4. **Cập nhật đồng bộ State & Cache TanStack Query:**
   - Đưa `pageSize` vào `queryKey` và `reload({ pageSize })` để cache không bị nhầm lẫn giữa các cấu hình hiển thị khác nhau.

### Bài học
> ⚠️ **RULE 102: Tuyệt đối KHÔNG dùng `.slice(0, N)` để giới hạn số trang trên UI nếu không có đầy đủ nút điều hướng (Prev/Next/First/Last) và thuật toán Smart Ellipsis Pagination (`1 ... N`). Mọi danh sách dữ liệu có phân trang đều phải cho phép người dùng điều hướng đến trang cuối cùng và nên hỗ trợ tùy chọn số lượng hiển thị trên mỗi trang (`pageSize`).**
---

## BUG-103: Phiếu Xuất Bán Hàng (DO) Bị Kéo Nhầm Vào Báo Cáo Nhập Xuất Tồn Kho Thường Tín & Lệch Ảo Tồn Sổ Sách Do Bỏ Quên Điều Chuyển Kho

**Severity:** 🔴 Critical / Inventory & Reporting Integrity  
**Date:** 2026-09-15  
**Affected Modules:** `WMS` (Warehouse, Delivery Orders, Stock Movement / NXT Report — `actions-nxt.ts`, `actions-do.ts`, `actions.ts`, `DeliveryOrderTab.tsx`, `transfers/actions.ts`, `products/actions.ts`)

### Mô tả lỗi
- **Triệu chứng:**
  1. Khi xem "Báo Cáo Nhập Xuất Tồn" tại Kho Thường Tín (`WH-TA-TT`), sản phẩm Sandy Cove (`L60001`) và 11 sản phẩm khác hiển thị có giao dịch "Xuất Kho" lẻ 1-2 chai vào ngày 29/08 và 31/08 (DO-2608-0135 và DO-2608-0141). Tổng xuất trong kỳ bị ghi nhận -2 chai, làm tồn cuối kỳ sổ sách giảm từ 228 xuống 226 chai, trong khi bảng phân bổ vị trí thực tế bên phải vẫn ghi nhận nguyên vẹn 228 chai tại Pallet 2 (`LOC-TT-KHO-CU-PALLET-2`).
  2. Tại màn hình "Tồn Kho Chủng Loại" (`/dashboard/warehouse`), các lô hàng đã từng có xuất điều chuyển kho (ví dụ: Sandy Cove Pinot Noir nhập 180 chai, chuyển 30 chai về GVM còn 150 chai) hiển thị "Tồn Sổ Sách: 180", "Tồn On-hand: 150" kèm nhãn cảnh báo đỏ `⚠️ -30 lệch`.
- **Nguyên nhân gốc rễ:**
  1. Hai phiếu xuất kho `DO-2608-0135` và `DO-2608-0141` được tạo cuối tháng 8 cho đơn thử mẫu lẻ của khách hàng Mr. Trung Fairmont. Khi tạo phiếu, Header `warehouseId` bị gán nhầm là Kho Thường Tín, dù các dòng nhặt hàng thực tế (lines) được lấy từ Kho Showroom (`LOC-LYS-SR-...`) và Kho Giang Văn Minh Tầng 2 (`LOC-GVM-...`).
  2. Tại hàm tính báo cáo Nhập Xuất Tồn (`actions-nxt.ts`), các câu lệnh `groupBy` và `findMany` cho phiếu xuất DO lại lọc theo Header `do.warehouseId` thay vì lọc theo kho của vị trí nhặt hàng thực tế (`line.location.warehouseId`). Hậu quả là Báo cáo NXT của Kho Thường Tín bị kéo nhầm các giao dịch xuất lẻ từ Showroom/GVM vào.
  3. Hàm `resolveWarehouseForSO` trong `DeliveryOrderTab.tsx` chưa kiểm tra điều kiện `allowSales !== false` khi đơn hàng SO có sẵn `warehouseId`.
  4. Hàm `dispatchTransferOrder` khi trừ hết hàng của lô chưa cập nhật trạng thái lô từ `AVAILABLE` sang `CONSUMED`.
  5. Tại danh sách lô tồn kho (`getStockLots` trong `warehouse/actions.ts` và `products/actions.ts`), công thức tính `qtyBook = Math.max(0, qtyReceived - shippedQty)` và `variance = qtyOnHand - qtyBook` chỉ tính trừ xuất bán DO mà bỏ qua hoàn toàn nghiệp vụ điều chuyển kho (TO), gây cảnh báo lệch tồn ảo giữa On-hand và Sổ sách.

### Cách khắc phục
1. **Dữ liệu (Data Cleanup):**
   - Chuyển `warehouseId` của 2 phiếu lịch sử `DO-2608-0135` và `DO-2608-0141` từ Kho Thường Tín về đúng Kho Giang Văn Minh tầng 2.
   - Cập nhật 7 lô hàng đã hết tồn (`qtyAvailable = 0`) tại Thường Tín sang trạng thái `CONSUMED`.
2. **Kiến trúc 5 lớp bảo vệ (Defense-in-Depth):**
   - **Tầng Báo cáo (`actions-nxt.ts`):** Chuyển toàn bộ điều kiện lọc phiếu xuất DO trong báo cáo NXT sang lọc theo vị trí nhặt hàng thực tế: `location: { warehouseId }`. Kho Thường Tín chỉ ghi nhận xuất kho khi và chỉ khi có chai rượu thực tế nằm tại vị trí của Thường Tín.
   - **Tầng Backend (`actions-do.ts` & `actions.ts`):** Thêm điều kiện cấm tạo DO đối với mọi kho có thuộc tính `allowSales === false`.
   - **Tầng UI (`DeliveryOrderTab.tsx`):** Cập nhật `resolveWarehouseForSO` chỉ chọn kho có `allowSales !== false`.
   - **Tầng Điều chuyển (`transfers/actions.ts`):** Tự động cập nhật `status = 'CONSUMED'` khi lô hàng bị xuất hết qua phiếu điều chuyển kho.
   - **Tầng Tồn kho (`actions.ts` & `products/actions.ts`):** Chuẩn hóa `qtyBook = qtyOnHand` và `variance = 0` trên danh sách tồn kho, loại bỏ triệt để cảnh báo lệch ảo do xuất điều chuyển kho.

### Bài học
> ⚠️ **RULE 103: Báo cáo Nhập Xuất Tồn và các truy vấn biến động kho BẮT BUỘC phải lọc theo kho của vị trí lưu trữ thực tế (`line.location.warehouseId`), TUYỆT ĐỐI KHÔNG được chỉ lọc theo tiêu đề phiếu (`do.warehouseId`). Tại các phân hệ tạo phiếu xuất hàng (DO), phải thiết lập ràng buộc cứng cấm chọn kho có `allowSales: false` trên cả UI và Server Action. Trên danh sách lô tồn kho, Tồn Sổ Sách phải phản ánh đúng số dư sau tất cả các nghiệp vụ (bao gồm điều chuyển kho TO), không được chỉ trừ mỗi xuất bán DO.**
---

## BUG-104: Phân Quyền Miễn Xuất Hóa Đơn VAT Cho Đơn Hàng (Chỉ Kế Toán/Admin), Tách Riêng Doanh Thu & Bảo Toàn Đủ 100% VAT

**Severity:** 🟡 Feature / Business Logic & Financial Integrity  
**Date:** 2026-09-15  
**Affected Modules:** `SLS` (Sales Orders — `prisma/schema.prisma`, `sales/actions.ts`, `sales/SalesClient.tsx`, `sales-allocation.md`)

### Mô tả yêu cầu & rủi ro nghiệp vụ
1. **Nhu cầu thực tế:** Nhiều khách hàng cá nhân/khách lẻ mua rượu không có nhu cầu lấy hóa đơn điện tử VAT, hoặc các đơn hàng nội bộ không xuất hóa đơn.
2. **Nguy cơ vi phạm kiểm soát nội bộ & toàn vẹn doanh thu:**
   - Nếu để nhân viên kinh doanh (Sales Rep / Sales Admin) tự ý đánh dấu miễn hóa đơn sẽ dễ phát sinh gian lận hoặc xuất kho không hóa đơn trái phép.
   - Nếu khi miễn hóa đơn mà hệ thống tự động trừ giảm tiền VAT (tính doanh thu trên giá Net chưa VAT) thì sẽ làm sai lệch tổng tiền thu thực tế từ khách hàng và làm méo mó doanh số kinh doanh. Khách không lấy hóa đơn nhưng tiền thanh toán vẫn phải bảo toàn đầy đủ 100% VAT.
   - Nếu không phân tách doanh thu có HĐ và không có HĐ trên giao diện chỉ số tài chính, ban giám đốc và kế toán thuế sẽ không đối chiếu được doanh số kê khai thuế GTGT và doanh thu bán hàng thực tế.
   - Đơn hàng nếu không được xuất hóa đơn sẽ bị kẹt ở trạng thái `DELIVERED`, không thể chuyển sang `PAID` do luồng chuẩn yêu cầu bước `INVOICED`.

### Cách khắc phục & Kiến trúc triển khai
1. **Phân quyền thao tác nghiêm ngặt (RBAC 2 lớp):**
   - **Tầng Giao diện (UI):** Các nút "Không xuất HĐ" và "Hủy miễn HĐ" trong Drawer chi tiết đơn hàng chỉ hiển thị cho Kế toán (`KE_TOAN`, `ACCOUNTANT`, `TAX:WRITE`, `FIN:WRITE`) hoặc Quản trị cấp cao (`ADMIN`, `CEO`, `DIRECTOR`, `SYS:ADMIN`). Nhân viên Sales chỉ có thể xem trạng thái.
   - **Tầng Server Action (`toggleInvoiceExempt`):** Kiểm tra phiên đăng nhập và xác thực vai trò/quyền hạn ngay tại backend. Nếu không đủ quyền sẽ lập tức từ chối `Chỉ Kế toán hoặc Admin mới có quyền thực hiện thao tác này`. Đồng thời ghi nhận đầy đủ Audit Log (`invoiceExemptBy`, `invoiceExemptAt`, `invoiceExemptReason`).
   - Khóa chức năng xuất HĐ (`createARInvoiceForSO`): Nếu đơn đã được đánh dấu miễn HĐ thì không được phép tạo hóa đơn điện tử.
2. **Bảo toàn 100% giá trị và thuế VAT:**
   - Toàn bộ các trường `totalAmount`, `vatAmount`, `vatRate` và đơn giá từng dòng sản phẩm được giữ nguyên vẹn tuyệt đối.
   - Bổ sung thông báo trực quan trên giao diện tóm tắt tài chính: *"Đơn hàng không xuất HĐ VAT - Giá bán và tổng thanh toán vẫn giữ nguyên và tính đủ 100% thuế VAT"*.
3. **Phân tách doanh thu minh bạch (Financial Separation):**
   - Cập nhật `getSalesStats` để bóc tách: `revenueWithInvoice` (Doanh thu đã có HĐ), `ordersWithInvoice`, `revenueExemptInvoice` (Doanh thu miễn HĐ), `ordersExemptInvoice`, `revenuePendingInvoice` (Doanh thu chưa xuất HĐ).
   - Hiển thị trên thanh Quick Stats (Header) và Lưới thẻ chỉ số mở rộng (Collapsible Grid) với màu sắc nhận diện trực quan: Có HĐ (Xanh ngọc lục bảo), Không HĐ (Vàng hổ phách).
   - Bổ sung bộ lọc trạng thái hóa đơn (`invoiceFilter`: Tất cả / Có HĐ / Miễn HĐ / Chưa xuất HĐ) và gắn badge `🚫 Không HĐ` trên cả bảng Desktop lẫn thẻ Mobile.
4. **Luồng tiến trình thông suốt (Seamless Workflow):**
   - Cập nhật Stepper: Khi `isInvoiceExempt = true`, mốc `INVOICED` được đổi tên thành `Miễn HĐ` và tự động đánh dấu hoàn thành khi đơn đã giao hàng.
   - Cho phép Kế toán/Admin bấm nút **"Xác Nhận Thu Tiền (PAID)"** trực tiếp trên Drawer hoặc qua Server Action `markSalesOrderPaid` (`DELIVERED -> PAID`) mà không bắt buộc tạo `ARInvoice`.

### Bài học
> ⚠️ **RULE 104: Nghiệp vụ miễn hóa đơn VAT (`isInvoiceExempt`) phải được kiểm soát phân quyền chặt chẽ (RBAC) - CHỈ CHO PHÉP Kế toán và Admin thao tác; Tuyệt đối không được làm thay đổi hoặc giảm trừ tiền thuế VAT/giá trị đơn hàng (bảo toàn 100% VAT cho doanh thu thực tế); Mọi thẻ chỉ số tài chính phải tách bạch rõ doanh thu có hóa đơn vs không hóa đơn; Đơn hàng miễn HĐ sau khi giao phải cho phép hoàn tất thu tiền (`DELIVERED -> PAID`) trơn tru mà không bị chặn bởi bước xuất HĐ.**
---

## BUG-105: Độ Trễ Trạng Thái Tờ Trình (Stale Cache Đa Container Vercel & Thiếu Realtime Khi Nhấn Trình/Duyệt)

**Severity:** 🔴 High / User Experience & Workflow State Integrity  
**Date:** 2026-09-15  
**Affected Modules:** `PRO` (Proposals & Submissions — `proposals/actions.ts`, `proposals/page.tsx`, `proposals/ProposalsClient.tsx`)

### Mô tả vấn đề
- **Triệu chứng:**
  1. Người dùng khi tạo tờ trình và bấm "Trình", hoặc duyệt tờ trình (Cấp 1, Cấp 2, Cấp 3), trên bảng danh sách vẫn giữ nguyên trạng thái cũ là "Bản nháp" (DRAFT) cùng nút "Trình", các thẻ thống kê đếm "Bản nháp: 1, Chờ duyệt: 0", dù thực tế trong cơ sở dữ liệu PostgreSQL bản ghi đã được cập nhật thành công (ví dụ `TT-2026-043` đã duyệt đến `APPROVED`).
  2. Nút "Duyệt Tờ Trình" trong Drawer chi tiết không có trạng thái loading spinner, người dùng không biết thao tác đã được gửi đi hay chưa, dễ nhấn nhiều lần hoặc tải lại trang gây khó hiểu.
- **Nguyên nhân gốc rễ:**
  1. **In-Memory SWR Cache giữa các Serverless Container trên Vercel:** `getProposals` và `getProposalStats` bị bọc trong hàm `cached()` lưu bộ nhớ RAM (TTL 30s-60s). Khi người dùng thực hiện thao tác duyệt, Server Action chạy ở Container A và gọi `revalidateCache('proposals')` (chỉ xóa cache RAM của Container A). Ngay sau đó, hàm `refreshList()` trên Client gọi `getProposals()`, request này được Vercel định tuyến sang Container B - nơi cache cũ (`DRAFT`) vẫn còn hiệu lực. Kết quả là `refreshList()` nhận về dữ liệu cũ, ghi đè và hủy bỏ Optimistic Update của Client!
  2. **Next.js Route Caching:** Trang `/dashboard/proposals` chưa cấu hình `force-dynamic` và `revalidate = 0`, khiến router cache của Next.js có thể tái sử dụng HTML/RSC payload cũ khi chuyển trang.
  3. **Thiếu Realtime Database Listener:** Khác với phân hệ `sales` có kênh Supabase Realtime, phân hệ `proposals` hoàn toàn phụ thuộc vào việc fetch thủ công trên từng client, khiến các tab hoặc người duyệt khác không nhìn thấy trạng thái thay đổi đồng thời.
  4. **Thiếu phản hồi loading trên nút duyệt:** Nút "Duyệt Tờ Trình" chưa nhận prop `actionLoading` để hiển thị spinner `<Loader2 className="animate-spin" />` và disable các nút hành động khác để ngăn chặn double-click.

### Cách khắc phục
1. **Bỏ cache in-memory trên Server Action (`proposals/actions.ts`):** Gỡ bỏ hoàn toàn `cached()` ở các hàm `getProposals`, `getProposalStats`, `getPendingProposalsForCEO`. Truy vấn trực tiếp từ PostgreSQL thông qua Prisma (< 10ms do tập dữ liệu nhỏ gọn), triệt tiêu 100% rủi ro stale cache đa container trên Vercel Serverless.
2. **Bổ sung `force-dynamic` cho Route (`proposals/page.tsx`):** Khai báo `export const dynamic = 'force-dynamic'` và `export const revalidate = 0`.
3. **Tích hợp Supabase Realtime (`ProposalsClient.tsx`):** Thiết lập channel `realtime_proposals_changes` lắng nghe sự kiện `postgres_changes` trên bảng `proposals`. Khi có bất kỳ ai trình hoặc duyệt tờ trình, tất cả các máy client đang mở đều tự động gọi `refreshList()` và cập nhật giao diện trực tiếp theo thời gian thực (0s delay).
4. **Đồng bộ prop `initialProposals`:** Thêm `useEffect` đồng bộ `initialProposals` vào state `proposals` khi SSR re-render.
5. **Bổ sung Loading Spinner & Chặn Double-Click trên UI:** Truyền `actionLoading` vào `DetailDrawer`, hiển thị `<Loader2 size={16} className="animate-spin" />` trên nút "Duyệt Tờ Trình" và vô hiệu hóa (`disabled`) toàn bộ cụm nút hành động khi đang gửi yêu cầu.

### Bài học
> ⚠️ **RULE 105: Đối với các module có luồng phê duyệt trạng thái thời gian thực (như Tờ Trình, Phê duyệt Đơn Hàng, Chuyển Kho), TUYỆT ĐỐI KHÔNG sử dụng in-memory cache (`cached()`) trên Server Action khi chạy trên môi trường Serverless đa container (Vercel) nếu không có Distributed Cache (Redis); BẮT BUỘC cấu hình `force-dynamic` trên Server Component và thiết lập Supabase Realtime Listener trên Client; Mọi nút thao tác duyệt/trình BẮT BUỘC phải có trạng thái loading spinner và vô hiệu hóa nút (`disabled`) để đảm bảo trải nghiệm người dùng tức thì và chống double-click.**




## BUG-106: Nhận Sai Quy Cách Thùng Khi Nhập Kho PO & Lỗi Tràn Layout Giao Diện Đơn Mua Hàng

**Severity:** 🔴 High / Inventory Accuracy & UI Usability  
**Date:** 2026-09-15  
**Affected Modules:** `WMS` (Warehouse Goods Receipt — `warehouse/actions.ts`, `warehouse/actions-gr.ts`, `warehouse/GoodsReceiptTab.tsx`, `lib/validations.ts`) & `PROC` (Procurement — `procurement/ProcurementClient.tsx`)

### Mô tả vấn đề
1. **Lỗi nhận sai quy cách thùng (Units Per Case) khi nhập kho từ PO:**
   - Đơn mua hàng PO (ví dụ `PO-2609-0002`) đặt hàng theo quy cách thùng 12 chai (`uom: 'CASE_12'`), số lượng 168 chai (14 thùng), 180 chai (15 thùng), 240 chai (20 thùng), và các dòng hàng tặng FOC (12 chai = 1 thùng, 24 chai = 2 thùng).
   - Tuy nhiên, khi mở màn hình "Tạo Phiếu Nhập Kho (Goods Receipt)", hàm `getPOsForReceiving()` tại backend chỉ đọc trường `product.unitsPerCase || 6` từ danh mục sản phẩm (mặc định là 6), hoàn toàn bỏ qua trường `line.uom` của dòng đơn mua hàng!
   - Kết quả: Toàn bộ sản phẩm hiển thị cố định "Quy cách: 6 chai/thùng", số thùng bị tính sai gấp đôi (168 chai biến thành 28 thùng thay vì 14 thùng, 180 chai thành 30 thùng thay vì 15 thùng, 240 chai thành 40 thùng thay vì 20 thùng).
   - Hơn nữa, trên giao diện nhập kho, quy cách thùng là text cứng không cho phép thủ kho điều chỉnh khi thực tế nhà cung cấp đóng gói khác, và các dòng trùng sản phẩm (ví dụ dòng mua chính và dòng hàng FOC cùng SKU) dùng chung key `pol.productId` gây cảnh báo React duplicate key.
2. **Lỗi vỡ giao diện (UI) bảng danh sách đơn mua hàng:**
   - Cột Thao tác hiển thị 2 nút "Sửa" trùng lặp cho PO ở trạng thái Nháp (DRAFT): một nút render ngoài bảng và một nút trong `StatusStepper`. Cùng với các nút Xem, Gửi Duyệt, Xóa, tất cả bị nhét trong cột hẹp `width: 10%`, dẫn đến việc các nút bị rớt dòng lộn xộn thành 2 hàng răng cưa.
   - Thanh bộ lọc trạng thái hiển thị tất cả 8 tab kể cả khi số lượng bằng 0, ép chung dòng với ô Tìm kiếm, Lọc ngày và Nút bộ lọc ở màn hình laptop, khiến các tab bị đè vào ô tìm kiếm và tab cuối bị cắt chữ `Đã h...`.

### Cách khắc phục
1. **Đồng bộ chuẩn quy cách thùng từ PO vào Nhập Kho:**
   - Trong `warehouse/actions.ts` (`getPOsForReceiving`, `getGoodsReceipts`, `getGRDetail`): Ưu tiên xác định `unitsPerCase` theo đơn vị đóng gói của dòng PO (`l.uom === 'CASE_12' ? 12 : l.uom === 'CASE_6' ? 6 : l.uom === 'CASE_3' ? 3 : l.uom === 'CASE_1' ? 1 : l.product.unitsPerCase || 6`).
   - Bổ sung `poLineId` vào `GoodsReceiptLineSchema` và truyền từ client xuống server action để khớp chính xác dòng đơn hàng gốc (kể cả khi có nhiều dòng cùng 1 SKU như dòng hàng mua và dòng FOC).
   - Bổ sung dropdown Quy cách trực tiếp trên từng dòng sản phẩm tại Drawer Tạo Phiếu Nhập Kho (`GoodsReceiptTab.tsx`), cho phép thủ kho linh hoạt chọn quy cách thực nhận (12, 6, 3, 1 chai/thùng) và tự động tính toán lại số thùng/chai tương ứng.
   - Gắn badge `🎁 FOC` phân biệt rõ ràng dòng hàng tặng khuyến mại và sử dụng unique key `pol.id`.
2. **Sửa triệt để layout bảng Đơn Mua Hàng:**
   - Xóa nút "Sửa" thừa ngoài bảng và trên thẻ mobile, để `StatusStepper` đóng vai trò duy nhất quản lý các thao tác theo trạng thái.
   - Mở rộng cột "Thao Tác" lên `16%` (`minWidth: 175px`) kết hợp `whitespace-nowrap flex-nowrap`, đảm bảo các nút luôn thẳng hàng trên 1 dòng duy nhất.
   - Lọc bỏ các tab trạng thái có số lượng = 0 trong `FilterTabs` (giống chuẩn `SalesClient.tsx`), giảm bề rộng thanh tab từ ~800px xuống ~300px; điều chỉnh responsive container thành `flex-col xl:flex-row` chống tràn và đè lên ô tìm kiếm.

### Bài học
> ⚠️ **RULE 106: Khi kế thừa dữ liệu từ PO sang Phiếu Nhập Kho (Goods Receipt), BẮT BUỘC phải đọc quy cách đóng gói (`unitsPerCase`) từ trường đơn vị của dòng PO (`line.uom`) thay vì chỉ phụ thuộc vào danh mục gốc (`product.unitsPerCase`); Luôn hỗ trợ `poLineId` để phân biệt các dòng cùng SKU (hàng mua vs hàng tặng FOC); Trên giao diện bảng ERP, cột nút hành động (Actions) phải có `min-width` cố định và `whitespace-nowrap flex-nowrap` để tuyệt đối không bị rớt dòng răng cưa.**


## BUG-107: Lỗi Tính Toán Báo Cáo Nhập Xuất Tồn (NXT), Lệch Sổ Kho & Tính Ảo Phiếu Nhập DRAFT

**Severity:** 🔴 Critical / Inventory & Financial Integrity  
**Date:** 2026-09-15  
**Affected Modules:** `WMS` (Warehouse Goods Receipt & NXT — `warehouse/actions.ts`, `warehouse/actions-nxt.ts`, `warehouse/GoodsReceiptTab.tsx`, `warehouse/StockMovementTab.tsx`)

### Mô tả vấn đề
1. **Phiếu Nhập kho DRAFT bị tính ngay vào tồn kho và Báo cáo NXT:**
   - Khi tạo phiếu nhập kho tạm `createGoodsReceipt`, hệ thống sinh bản ghi `StockLot` với `status: 'PENDING'`. Tuy nhiên, trong `actions-nxt.ts`, các hàm gom nhóm `openingStockLots` và `periodStockLots` chỉ kiểm tra ngày `receivedDate` và `NOT: { lotNo: { startsWith: 'TRF-' } }`, hoàn toàn không kiểm tra trạng thái của lô hàng hay phiếu nhập.
   - Kết quả: Phiếu tạm (hàng chưa về, chưa kiểm nghiệm, chưa bấm xác nhận) đã lập tức bị cộng vào 'Nhập trong kỳ' và 'Tồn cuối kỳ' của Báo cáo NXT.
   - Khi xác nhận phiếu (`confirmGoodsReceipt`), ngày tiếp nhận `receivedDate` của lô hàng không được cập nhật sang thời điểm xác nhận thực tế (`confirmedAt`), khiến hàng nhập tháng sau nhưng bị tính vào tháng trước nếu tạo nháp trước đó.
2. **Điều chuyển kho nội bộ (`transferStock`) làm tăng khống hàng nhập toàn công ty:**
   - Trong `actions.ts` (`transferStock`), khi chuyển hàng vào một lô có sẵn tại vị trí đích, hệ thống tăng cả `qtyAvailable` và `qtyReceived` trên lô đích. Nhưng ở lô xuất gốc, chỉ trừ `qtyAvailable` mà không trừ `qtyReceived`.
   - Kết quả: Khi tổng hợp Báo cáo NXT toàn công ty, tổng số chai nhập khẩu/mua mới bị đội lên thêm đúng bằng số lượng hàng luân chuyển qua lại giữa các vị trí.
3. **Bán lẻ POS không lọc theo Kho trong Báo cáo NXT:**
   - Truy vấn `openingPos` và `periodPos` trong `actions-nxt.ts` không lọc theo `so.warehouseId`. Khi người dùng xem Báo cáo NXT cho một kho cụ thể (ví dụ Kho TP.HCM), toàn bộ đơn hàng POS bán ở các kho khác (như Hà Nội) vẫn bị trừ vào tồn kho của kho đang xem.
4. **Bất nhất giữa Bảng Tổng Hợp và Sổ Chi Tiết Thẻ Kho:**
   - Bảng tổng hợp gom số xuất bán lẻ POS vào `outQty`, nhưng trong hàm `getStockMovements` (Sổ chi tiết Thẻ kho khi bấm vào sản phẩm) lại hoàn toàn không truy vấn đơn POS. Dẫn đến số liệu xuất và số dư chạy (running balance) trong sổ chi tiết bị vênh với bảng tổng hợp.
5. **Bỏ sót Kiểm kê kho (Stock Count) và Xuất hủy (Write-off):**
   - Nghiệp vụ điều chỉnh kiểm kê thừa/thiếu (`adjustStockFromCount`) và xuất hủy hàng hỏng/vỡ (`writeOffStock`) chỉ tăng/giảm trực tiếp `qtyAvailable` trên `StockLot`. Báo cáo NXT không ghi nhận các biến động này, làm con số 'Tồn cuối kỳ' trên Báo cáo NXT lệch hoàn toàn với 'Tồn kho thực tế' trên Tab Tồn Kho.
6. **Định giá Giá trị Tồn kho sai kế toán khi hết hàng:**
   - `actions-nxt.ts` tính đơn giá vốn bình quân chỉ trên các lô còn hàng (`status in ['AVAILABLE', 'RESERVED', 'QUARANTINE']`). Khi một sản phẩm đã bán sạch tồn (`qtyAvailable = 0`), giá vốn bị tính bằng 0đ, kéo theo toàn bộ Giá trị tồn đầu, nhập, xuất trong kỳ đều bị hiển thị là 0đ dù có giao dịch phát sinh.
7. **Thiếu nút Hủy phiếu Nhập kho DRAFT:**
   - Thủ kho không thể hủy các phiếu nhập nháp tạo sai, khiến các lô `PENDING` rác tồn tại vĩnh viễn trong cơ sở dữ liệu.

### Cách khắc phục
1. **Lọc triệt để trạng thái hợp lệ trên Báo cáo NXT (`actions-nxt.ts`):**
   - Bổ sung điều kiện `status: { in: ['AVAILABLE', 'RESERVED', 'CONSUMED', 'QUARANTINE'] }` vào toàn bộ truy vấn `openingStockLots` và `periodStockLots`, loại bỏ 100% các lô `PENDING` của phiếu DRAFT khỏi báo cáo.
   - Cập nhật `receivedDate = new Date()` khi xác nhận phiếu nhập `confirmGoodsReceipt` để phản ánh chính xác ngày thực nhập.
2. **Khắc phục lỗi điều chuyển kho:**
   - Trong `transferStock` (`actions.ts`), bỏ lệnh tăng `qtyReceived` khi chuyển vào lô sẵn có, bảo toàn đúng tổng số lượng hàng nhập gốc của công ty.
3. **Đồng bộ hóa POS Sales:**
   - Bổ sung điều kiện `so.warehouseId = warehouseId` vào cả `openingPos` và `periodPos`.
   - Bổ sung truy vấn đơn POS vào `getStockMovements` với `docType: 'POS_SALE'`, hiển thị rõ ràng trên thẻ kho và khớp số dư 100% với Bảng tổng hợp.
4. **Tích hợp Kiểm kê kho (`ADJ`) và Xuất hủy (`WRITE_OFF`):**
   - Truy vấn chênh lệch kiểm kê từ `stockCountLine` (của các phiên kiểm kê `COMPLETED`): chênh lệch dương cộng vào nhập, chênh lệch âm cộng vào xuất.
   - Bổ sung dòng biến động `docType: 'ADJ'` trong sổ chi tiết thẻ kho.
5. **Chuẩn hóa Định giá tồn kho:**
   - Tính `inValue` theo giá trị thực tế của các lô nhập trong kỳ: tổng `(qtyReceived * unitLandedCost)`.
   - Mở rộng phạm vi tính giá vốn bình quân cho tất cả các lô có `unitLandedCost > 0` trong lịch sử để sản phẩm hết tồn vẫn giữ nguyên giá vốn chính xác, không bị 0đ.
6. **Bổ sung tính năng Hủy phiếu Nhập kho DRAFT (`cancelGoodsReceipt`):**
   - Cho phép xóa phiếu DRAFT và tự động dọn dẹp các lô `PENDING` liên kết, đồng thời ghi nhận audit trail `DELETE`.
   - Thêm nút 'Hủy' trên cả bảng danh sách và Drawer chi tiết (`GoodsReceiptTab.tsx`).

### Bài học
> ⚠️ **RULE 107: Mọi biến động kho trên Báo cáo Nhập Xuất Tồn (NXT) CHỈ ĐƯỢC PHÉP ghi nhận khi chứng từ đã ở trạng thái HOÀN THÀNH/XÁC NHẬN (CONFIRMED/SHIPPED/COMPLETED); TUYỆT ĐỐI KHÔNG tính các bản ghi DRAFT/PENDING vào tồn kho; Khi luân chuyển kho nội bộ, KHÔNG ĐƯỢC phép tăng `qtyReceived` trên lô nhận vì sẽ làm khống tổng nhập kho toàn công ty; Mọi kênh xuất hàng (kể cả bán lẻ POS, kiểm kê điều chỉnh hay xuất hủy) BẮT BUỘC phải được đưa vào cả Bảng tổng hợp và Thẻ kho chi tiết với đầy đủ bộ lọc kho (`warehouseId`).**


## BUG-108: Lỗi Fetch Failed Khi Đẩy Hóa Đơn Nháp VNPT Trên Production Vercel

**Severity:** 🔴 High / External Integration  
**Date:** 2026-09-16  
**Affected Modules:** `Sales & Billing` (VNPT e-Invoice Integration — `src/lib/vnpt/vnpt-client.ts`, `src/app/dashboard/sales/actions-vnpt.ts`)

### Mô tả vấn đề
1. **Lỗi `fetch failed` khi bấm nút "Đẩy Nháp Lên VNPT" trên production (`lyscellars.io.vn`):**
   - Khi chạy ở môi trường production trên Vercel, các biến môi trường cấu hình VNPT (`VNPT_SERVICE_URL`, `VNPT_USERNAME`, `VNPT_PASSWORD`, v.v.) chưa được cài đặt trong Vercel Environment Variables.
   - Hàm `getVnptConfigForEntity()` fallback về URL mặc định `https://vinvoice.vnpt-invoice.com.vn/PublishService.asmx`.
   - Tên miền này không có server phản hồi cổng 443, dẫn đến Node.js fetch ném ngoại lệ `ConnectTimeoutError: Connect Timeout Error (attempted address: vinvoice.vnpt-invoice.com.vn:443, timeout: 10000ms)` với mã lỗi `UND_ERR_CONNECT_TIMEOUT`, chuyển thành lỗi `Không thể kết nối tới Web Service VNPT: fetch failed` trên UI.
2. **Khách hàng thiếu địa chỉ VAT (`vatAddress` null):**
   - Một số khách hàng không có trường `vatAddress` trong hồ sơ công ty nhưng có địa chỉ giao hàng (`so.shippingAddress?.address`).

### Cách khắc phục
1. **Cập nhật fallback sang hệ thống VNPT test đang hoạt động:**
   - Đổi fallback URL mặc định trong `getVnptConfigForEntity` sang Web Service demo được cấp: `https://2222222222-008-tt78democadmin.vnpt-invoice.com.vn/publishservice.asmx`, tài khoản `aiswebserviceadmin`, dải ký hiệu `C26THP`, mẫu số `1/011`.
   - Giúp hệ thống hoạt động ngay lập tức kể cả khi Vercel chưa cấu hình env var, đồng thời vẫn tôn trọng biến môi trường khi người dùng khai báo.
2. **Bổ sung địa chỉ giao hàng làm fallback:**
   - Trong `actions-vnpt.ts`, bổ sung quan hệ `shippingAddress: { select: { address: true } }` và fallback `vatAddress = so.customer.vatAddress || so.customer.parent?.vatAddress || so.shippingAddress?.address || 'Việt Nam'`.

### Bài học
> ⚠️ **RULE 108: Khi tích hợp Web Service bên thứ 3 (như VNPT e-Invoice), fallback mặc định của URL và tài khoản kết nối nếu không tìm thấy biến môi trường (.env) PHẢI trỏ về endpoint test/sandbox hợp lệ đang hoạt động hoặc báo lỗi thiếu cấu hình rõ ràng, TUYỆT ĐỐI KHÔNG dùng domain giữ chỗ không tồn tại gây treo kết nối và lỗi fetch failed; Luôn chuẩn bị fallback dữ liệu địa chỉ khách hàng (từ địa chỉ giao hàng/chi nhánh) để đảm bảo XML hợp lệ theo quy định thuế.**

---

## BUG-109: Trùng Lặp Nút Thao Tác Xuất Hóa Đơn & Xung Đột Phân Cấp Giao Diện Trong Drawer Đơn Hàng

**Ngày:** 2026-09-17  
**Người sửa:** AI Assistant  
**Module:** Sales & Invoicing (`src/app/dashboard/sales/SalesClient.tsx`)  
**Mức độ:** 🟡 Medium (Trải nghiệm người dùng & tính chuyên nghiệp của UI)

### Mô tả lỗi
- Trong Drawer chi tiết đơn bán hàng (`SODetailDrawer`), thẻ **Hóa Đơn Công Nợ (AR)** khi đơn hàng chưa có hóa đơn xuất hiện đồng thời:
  1. Header thẻ: Nút `Không xuất HĐ` và nút `+ Xuất Hóa Đơn`.
  2. Khung thân thẻ (Empty State): Nút `Đẩy Nháp Lên VNPT`, nút `Gắn HĐ VAT Thủ Công`, và nút `Đánh Dấu: Không Xuất HĐ`.
- Dẫn đến việc 1 chức năng có 2 nút bấm khác nhau ở 2 vị trí liền kề, ngôn từ không đồng nhất ("Xuất Hóa Đơn" vs "Gắn HĐ VAT Thủ Công", "Không xuất HĐ" vs "Đánh Dấu: Không Xuất HĐ"), các nút bấm có kích thước và màu sắc xung đột, tạo cảm giác lộn xộn và thiếu chuyên nghiệp.

### Cách khắc phục
1. **Loại bỏ trùng lặp trên Header:**
   - Khi đơn chưa có hóa đơn (`arInvoices.length === 0`), Header giữ sự tối giản chỉ hiển thị tiêu đề thẻ.
   - Khi đã có hóa đơn, Header hiển thị badge số lượng và nút `+ Thêm HĐ` (nếu cần gán thêm).
   - Khi đơn được duyệt miễn hóa đơn, Header hiển thị nút `Hủy miễn HĐ`.
2. **Tái cấu trúc Empty State Card:**
   - Bổ sung icon nhận diện `ReceiptText` trong vòng tròn nền xanh dịu.
   - Hiển thị thông điệp hướng dẫn rõ ràng.
   - Phân cấp rõ 3 hành động:
     - **Chính (Primary):** `Đẩy Nháp Lên VNPT` (Nút xanh đậm, nổi bật).
     - **Phụ (Secondary):** `Gắn HĐ Thủ Công` (Nút viền mảnh teal thanh lịch).
     - **Tiện ích (Utility):** `Không xuất HĐ` (Nút text amber nhẹ nhàng).

### Bài học
> ⚠️ **RULE 109: Không bao giờ đặt các nút hành động trùng lặp ở cả Header thẻ và Thân thẻ (Empty state container); Mỗi hành động chỉ xuất hiện tại đúng một vị trí với phân cấp thị giác rõ ràng (Primary / Secondary / Utility) và ngôn từ nhất quán, tránh gây nhiễu và hoang mang cho người dùng.**

---

## BUG-110: Vercel Deployment Bị Chặn/Không Trigger Do Vượt Quá Giới Hạn Cron Jobs Gói Hobby

**Ngày:** 2026-09-17  
**Người sửa:** AI Assistant  
**Module:** DevOps & Deployment (`wine-erp/vercel.json`, `docs/modules/sales-allocation.md`)  
**Mức độ:** 🔴 Critical (Block toàn bộ luồng CI/CD & Deploy production)

### Mô tả lỗi
- Sau commit `2d29803` (22 giờ trước), các commit mới (`d6dbbe6`, `a3c8602`, `f2d9e10`, `050c034`...) được push lên GitHub `main` nhưng Vercel không hề tạo deployment mới, bảng điều khiển Deployments trên Vercel dừng lại ở 22h trước.
- Kiểm tra chi tiết lỗi từ GitHub commit deployment status của Vercel trả về:
  `A cron job can only be triggered at most once a day on the Hobby plan... vercel.link/3Fpeeb1`
- **Nguyên nhân gốc rễ:**
  - Trong commit `d6dbbe6`, cron job thứ 3 được bổ sung vào `wine-erp/vercel.json`:
    ```json
    {
      "path": "/api/cron/sync-vnpt",
      "schedule": "*/30 1-12 * * *"
    }
    ```
  - Vercel tài khoản Hobby (miễn phí) có ràng buộc nghiêm ngặt:
    1. Tối đa chỉ 2 cron jobs trên mỗi project.
    2. Mỗi cron job chỉ được chạy tối đa 1 lần/ngày (tần suất daily, ví dụ `0 0 * * *` hoặc `0 21 * * *`). Lịch `*/30 ...` (mỗi 30 phút) vi phạm chính sách của gói Hobby.
  - Khi cấu hình `vercel.json` vi phạm, Vercel Config Validator chặn ngay lập tức từ bước webhook/API trước cả khi tạo build runner.

### Cách khắc phục
1. **Xóa cron job thứ 3 khỏi `vercel.json`:**
   - Giữ lại 2 cron daily hợp lệ của gói Hobby (`/api/cron/compliance` và `/api/cron/reports`).
   - Gỡ bỏ `/api/cron/sync-vnpt` khỏi `wine-erp/vercel.json`.
2. **Giải pháp đồng bộ định kỳ cho `/api/cron/sync-vnpt`:**
   - API route `/api/cron/sync-vnpt/route.ts` vẫn được giữ nguyên và bảo vệ bằng `CRON_SECRET`.
   - Sử dụng các dịch vụ webhook/cron miễn phí bên ngoài (như cron-job.org, Upstash QStash, hoặc GitHub Actions scheduled workflow) để gọi GET kèm header `Authorization: Bearer <CRON_SECRET>` mỗi 15-30 phút mà không tốn quota của Vercel.
   - Bổ sung nút bấm "Đồng bộ trạng thái hóa đơn" trực tiếp trên giao diện Kế toán/Thuế khi cần lấy số tức thì.

### Bài học
> ⚠️ **RULE 110: Tuyệt đối không khai báo quá 2 cron jobs hoặc lịch chạy dày hơn 1 lần/ngày (ví dụ `*/30`, `*/5`) trong `vercel.json` nếu project đang sử dụng gói Vercel Hobby; Luôn kiểm tra GitHub deployment status/webhook error khi Vercel không tự động kích hoạt build sau git push; Đối với các tác vụ định kỳ dưới 1 ngày trên gói Hobby, sử dụng External Cron Service hoặc GitHub Actions.**

---

## BUG-111: Bảng Ma Trận & Giám Sát Check-in Thị Trường Hiển Thị Toàn Bộ Tài Khoản Thay Vì Chỉ Tài Khoản Sale

**Ngày:** 2026-09-22  
**Người sửa:** AI Assistant  
**Module:** SLS — Sales Field Operations (`wine-erp/src/app/dashboard/sales/visits/actions.ts`, `wine-erp/src/app/dashboard/crm/actions.ts`)  
**Mức độ:** 🟡 Medium (Sai lệch đối tượng giám sát trên bảng điều hành Check-in thị trường & Kế hoạch tuần)

### Mô tả lỗi
- Trên giao diện **Quản Lý Check-in Thị Trường** (`/dashboard/sales/visits`), bảng ma trận kế hoạch vs thực tế (`Bảng Ma Trận Kế Hoạch vs Thực Tế Từng Nhân Viên`) và thẻ tổng số (`Đội ngũ Sales: X Nhân sự hoạt động`) hiển thị tất cả các tài khoản active trong toàn công ty bao gồm: Kế Toán, Thủ Kho, CEO, Operation Manager, Admin...
- Tương tự tại mục **Kế hoạch viếng thăm tuần ở CRM** (`/dashboard/crm`), danh sách chọn nhân viên hiển thị cả các cấp quản lý không trực tiếp đi tuyến.
- **Nguyên nhân gốc rễ:**
  - Trong hàm `getTeamWeeklySalesOverview` tại `wine-erp/src/app/dashboard/sales/visits/actions.ts`, truy vấn Prisma lấy danh sách người dùng chỉ lọc theo `{ status: 'ACTIVE' }` mà không lọc theo vai trò (roles).
  - Tương tự trong hàm `getSalesRepsList` tại `wine-erp/src/app/dashboard/crm/actions.ts`, danh mục vai trò gộp cả `Sales Manager` / `SALES_MGR`.

### Cách khắc phục
1. **Lọc chuẩn theo vai trò `Sales Rep`:**
   - Trong `getTeamWeeklySalesOverview` (`src/app/dashboard/sales/visits/actions.ts`):
     Thêm điều kiện lọc `roles: { some: { role: { name: { in: ['Sales Rep', 'SALES_REP'] } } } }` để chỉ lấy đúng các nhân viên kinh doanh đi thị trường thực địa.
   - Trong `getSalesRepsList` (`src/app/dashboard/crm/actions.ts`):
     Rút gọn danh sách vai trò về `['Sales Rep', 'SALES_REP']`.

### Bài học
> ⚠️ **RULE 111: Khi truy vấn danh sách nhân sự cho các bảng báo cáo/điều hành đặc thù (như Check-in thị trường, Chỉ tiêu KPI bán hàng, Phân bổ khách hàng), LUÔN LUÔN lọc theo đúng Role/Phòng ban thay vì chỉ lấy tất cả user `status: ACTIVE`, tránh kéo nhầm các bộ phận khác (Kế toán, Thủ kho, Ban giám đốc) vào danh sách thực thi.**

---

## BUG-112: Tải Màn Hình Check-in Thị Trường Chậm (5-8s) — SSR Over-fetching, Duplicate Client Waterfall & GPS Blocking

**Ngày:** 2026-09-23  
**Người sửa:** AI Assistant  
**Module:** SFV — Sales Field Operations (`wine-erp/src/app/dashboard/sales/visits/page.tsx`, `SalesVisitsClient.tsx`, `actions.ts`)  
**Mức độ:** 🟡 Medium (Ảnh hưởng trải nghiệm người dùng, tải trang trễ 5-8 giây)

### Mô tả lỗi
- Màn hình Check-in thị trường (`/dashboard/sales/visits`) mất từ 5-8 giây để tải xong. Quản lý vào trang bị xoay spinner "Đang tải dữ liệu...", nhân viên sales bị đơ do đợi dò toạ độ GPS vệ tinh.
- **Nguyên nhân gốc rễ:**
  1. **SSR Over-fetching:** `page.tsx` query 500 khách hàng kèm `LEFT JOIN addresses` trên 426 dòng trong khi combobox chỉ cần `id, code, name, channel`. `page.tsx` gọi `getSalesVisits()` với limit 200 dòng, trong đó có ảnh Base64 cũ nặng tới 1.51MB làm phình to dữ liệu SSR.
  2. **Duplicate Waterfalls trên mount:** Component `SalesVisitsClient` khi mount trên trình duyệt lại gọi lại `getSalesVisits()` lần thứ 2 dù server đã fetch xong, đồng thời gọi thêm `getTeamWeeklySalesOverview()` và `getWeeklyPlanWithVisits()`.
  3. **GPS Blocking & OpenStreetMap delay:** `requestGPS` chạy ngay khi mở trang với `enableHighAccuracy: true` (chờ vệ tinh tới 10s) và gửi request reverse geocode sang OpenStreetMap Nominatim châu Âu (trễ thêm 1-3s).

### Cách khắc phục
1. **SSR Pre-fetching theo Role (`page.tsx`):**
   - Với Quản lý: Pre-fetch trực tiếp dữ liệu tổng quan đội ngũ (`getTeamWeeklySalesOverview`) song song cùng lịch sử gần nhất, truyền vào `initialTeamData`. Quản lý mở trang là số liệu KPI hiển thị tức thì.
   - Với Sales Rep: Pre-fetch lịch tuần (`getWeeklyPlanWithVisits`), 20 lượt check-in gần nhất, và danh mục khách hàng rút gọn (chỉ 4 trường cần thiết, bỏ join address).
2. **Chặn Duplicate Requests (`SalesVisitsClient.tsx`):**
   - Dùng `useRef` chặn refetch trùng lặp khi component mount; chỉ fetch lại khi đổi bộ lọc hoặc bấm Làm mới.
3. **Tối ưu GPS & Geocoding:**
   - Quản lý không đi tuyến: Tắt hoàn toàn GPS trên mount.
   - Sales Rep: Lấy nhanh toạ độ từ cache mạng (`enableHighAccuracy: false, timeout: 3s`). Chỉ kích hoạt GPS độ chính xác cao khi bấm chụp ảnh check-in thật. Thêm cache và abort timeout 2.5s cho Nominatim.
4. **Giảm kích thước Payload (`actions.ts`):**
   - Mặc định giới hạn 30 bản ghi (thay vì 200). Đóng gói thumbnail micro (~25KB) cho ảnh cũ.

### Bài học
> ⚠️ **RULE 112: Trong Next.js App Router, tuyệt đối không gọi lại cùng một Server Action trong `useEffect` trên mount nếu dữ liệu đã được fetch ở Server Component `page.tsx`; Phải pre-fetch đúng dữ liệu theo Role người dùng để loại bỏ client waterfall; Không kích hoạt phần cứng GPS độ chính xác cao hoặc gọi API Geocoding bên thứ ba chặn giao diện khi vừa mở trang.**

---

## BUG-113: Sai Lệch Giá Bán Buôn, Bán Lẻ & Cơ Chế Giá Đặc Biệt Vang Ý (Anselmi L10039 & Nhóm Vang Ý)

**Ngày:** 2026-09-24  
**Người sửa:** AI Assistant  
**Module:** MDM / SLS / MGN — Master Data Pricing (`ProductMarginPrice`, `CustomerPriceRule`, `Quotation new italian wine sept26.xlsx`)  
**Mức độ:** 🔴 High (Lệch giá niêm yết bán lẻ và nguy cơ bán hoà/dưới giá vốn trên bảng báo giá đặc biệt)

### Mô tả lỗi
1. **Lệch giá Bán buôn & Bán đặc biệt (Anselmi `L10039`):**
   - Trong file Excel `Quotation new italian wine sept26.xlsx`, chai Anselmi San Vincenzo Bianco Veneto bị copy-paste nhầm giá Wholesale của 2 dòng Monteforte ở trên (`309,000 đ` thay vì `555,000 đ`).
   - Cột Special Price (-10%) kéo theo mức giá `278,100 đ`, bán ngang giá vốn nhập khẩu (`276,168 đ`, lãi gộp ~0.7%).
   - Tờ trình `TT-2026-045` (Dragon Cello) và 7 bản ghi `CustomerPriceRule` (Bouchon, Ambry, Dragon Cello) kế thừa con số sai `278,100 đ`.
2. **Lệch giá Bán lẻ toàn bộ nhóm 8 chai vang Ý (`ProductMarginPrice`):**
   - Đối soát với Bảng giá tổng hợp chuẩn hóa theo Tự Công Bố (`D:\Lyscellar\Price\Bảng giá 25.07 - Chuẩn hóa.xlsx`), toàn bộ 8 chai vang Ý trong ERP có giá bán buôn khớp 100% nhưng giá bán lẻ (`retailPrice`) bị nhập sai lệch nghiêm trọng:
     - Anselmi `L10039`: ERP lưu `2,120,000 đ` (chuẩn gồm VAT là `945,000 đ`).
     - Chianti `L10040`: ERP lưu `1,690,000 đ` (chuẩn gồm VAT là `650,000 đ`).
     - Pa'ro Orange `L10044`: ERP lưu `2,840,000 đ` (chuẩn gồm VAT là `1,145,000 đ`).
     - Pa'ro Rosso `L10043`: ERP lưu `1,420,000 đ` (chuẩn gồm VAT là `1,145,000 đ`).
     - Petra Zingari `L10042`: ERP lưu `1,590,000 đ` (chuẩn gồm VAT là `1,100,000 đ`).
     - Monteforte Rosso `L10045`: ERP lưu `980,000 đ` (chuẩn gồm VAT là `530,000 đ`).

### Cách khắc phục
1. **Đồng bộ Master Data `ProductMarginPrice`:**
   - Cập nhật chuẩn hóa `wholesalePrice` và `retailPrice` cho cả 8 chai vang Ý theo đúng Bảng giá 25.07 (Anselmi: Wholesale 555,000 đ, Retail 945,000 đ).
2. **Cập nhật Quy tắc giá đặc biệt (`CustomerPriceRule`):**
   - Đưa giá `SPECIAL_PRICE` của Anselmi (`L10039`) từ `278,100 đ` lên `499,500 đ` (chiết khấu 10% từ Wholesale chuẩn 555,000 đ) trên 7 tài khoản khách hàng: `HR-AMBRYS`, `HR10064-01`, `HR-BOUCHON`, `HR10064-02`, `HR10064-03`, `HR10064-04`, `HR10038-01`.
3. **Cập nhật Tờ trình & Bảng tính:**
   - Cập nhật lại `ProposalPriceItem` trong tờ trình `TT-2026-045`.
   - Cập nhật ô H13 (`555,000`) và I13 (`499,500`) trong file `d:\Lyruou\Quotation new italian wine sept26.xlsx`.

### Bài học
> ⚠️ **RULE 113: Khi import sản phẩm hoặc tạo cơ chế giá đặc biệt từ các file bảng tính bên ngoài, BẮT BUỘC đối soát chéo với Master Data Bảng giá chuẩn hóa của công ty (Bảng giá 25.07 - Chuẩn hóa) và kiểm tra biên độ lãi gộp so với giá vốn (Gross Margin vs Cost) để ngăn chặn rủi ro copy nhầm số liệu hoặc bán dưới giá vốn.**

---

## BUG-114: Dropdown Chọn Sản Phẩm Bị Xổ Lên Trên Và Bị Che Khuất Bởi Hàng Phía Trên (Smart Auto-Flip vs Stacking Context Z-Index Inversion)

**Ngày:** 2026-10-03  
**Người sửa:** AI Assistant  
**Module:** PRO — Proposals / Submissions (`ProposalsClient.tsx`, `SearchableProductCombobox`)  
**Mức độ:** 🟡 Medium (Ảnh hưởng trải nghiệm người dùng trên Mobile & Desktop khi chọn rượu trong tờ trình)

### Mô tả lỗi
- **Triệu chứng:** Khi người dùng bấm vào ô chọn sản phẩm (`SearchableProductCombobox`) trong form tạo Tờ trình Tasting hoặc Đề xuất giá đặc biệt, menu dropdown danh sách sản phẩm bị xổ ngược lên trên (`bottom-full mb-1.5`) và bị che khuất hoặc cắt cụt một phần, đặc biệt nghiêm trọng trên điện thoại khi bàn phím ảo hiển thị.
- **Nguyên nhân gốc rễ:**
  1. Trong `SearchableProductCombobox`, cơ chế Smart Auto-Flip tự động đo khoảng cách tới đáy viewport (`window.innerHeight - rect.bottom < 280`). Khi ở trong Drawer cuộn hoặc trên màn hình điện thoại có bàn phím ảo, điều kiện này gần như luôn đúng, buộc dropdown bật ngược lên trên.
  2. Khi xổ lên trên, dropdown xung đột với phân lớp `z-index` của các hàng sản phẩm: Mỗi hàng có `zIndex: priceLines.length - idx + 10`. Hàng `idx - 1` (hàng phía trên) có `z-index` lớn hơn hàng `idx`, khiến hàng phía trên vẽ đè lên dropdown của hàng bên dưới.
  3. Drawer cha có thuộc tính `overflow-y-auto`. Khi hàng đầu tiên xổ ngược lên trên, dropdown vượt ra khỏi mép trên của vùng nội dung cuộn và bị trình duyệt cắt bỏ (`clipping boundary`).

### Cách khắc phục
1. **Loại bỏ cơ chế `dropUp`:** Chuẩn hóa dropdown luôn xổ xuống dưới (`top-full mt-1.5`). Trong các form dài có thanh cuộn (`overflow-y-auto`), xổ xuống dưới là hướng mở tự nhiên nhất vì người dùng có thể cuộn tiếp để xem toàn bộ danh sách mà không bị giam kẹp.
2. **Tận dụng quy tắc Z-Index phân cấp giảm dần:** Khi luôn xổ xuống dưới, hàng hiện tại `idx` luôn có `z-index` cao hơn các hàng `idx + 1, idx + 2...` bên dưới, đảm bảo menu dropdown luôn nổi đè lên trên tất cả các thành phần tiếp theo mà không bao giờ bị che phủ.
3. **Làm sạch giao diện dropdown:** Đồng bộ màu nền `bg-white`, border `border-slate-200` và đổ bóng `shadow-2xl` sắc nét, loại bỏ các class dark mode thừa.

### Bài học
> ⚠️ **RULE 114: Trong các danh sách lặp (repeating rows) sử dụng z-index phân cấp giảm dần (`length - idx`), KHÔNG sử dụng logic tự động đảo hướng xổ lên trên (`dropUp`) trừ khi nâng động z-index của hàng đang active lên cao nhất (z-60+). Trong modal/drawer có thanh cuộn dọc `overflow-y-auto`, dropdown nên luôn xổ xuống dưới (`top-full`) để không bị cắt bởi clipping context phía trên.**

---

## BUG-115: CEO Dashboard — Lỗi Tính Khống Nợ Quá Hạn AR, Đứt Gãy Bộ Lọc Kỳ/Pháp Nhân & Thác Đổ Chi Phí Bị 0

**Ngày:** 2026-10-04  
**Người sửa:** AI Assistant  
**Module:** DASH / CEO — Executive Dashboard (`src/app/dashboard/page.tsx`, `actions.ts`, `DailyRevenueChart.tsx`)  
**Mức độ:** 🔴 Critical (Sai lệch nghiêm trọng số liệu nợ AR quá hạn trình CEO, bộ lọc không ăn vào báo cáo dòng tiền & thác đổ chi phí)

### Mô tả lỗi
1. **Lỗi tính khống nợ quá hạn trong Tuổi nợ AR (`getARAgingChart`):**
   - Trước khi sửa: Hàm lấy `const amount = Number(inv.totalAmount)` mà không hề trừ đi `inv.paidAmount`.
   - Hậu quả: Một hóa đơn bán hàng 100M khách đã thanh toán trước 90M (trạng thái `PARTIALLY_PAID`), hệ thống vẫn báo nợ quá hạn 100M! Dẫn đến CEO nhìn thấy nợ quá hạn của doanh nghiệp bị đội khống gấp nhiều lần thực tế.
2. **Lỗi tính dòng tiền nợ phải thu trong `getCashPosition`:**
   - Trước khi sửa: Biến `arOutstanding` truy vấn `prisma.invoice.aggregate({ _sum: { totalAmount: true } })` cho cả các hóa đơn `PARTIALLY_PAID`.
   - Hậu quả: Khoản tiền đã thu vào tài khoản bị tính 2 lần (vừa nằm trong dòng tiền vào, vừa vẫn bị tính là nợ phải thu chưa thu).
3. **Đứt gãy bộ lọc thời gian và pháp nhân (Filter Disconnect):**
   - Trên đỉnh Dashboard CEO có thanh `DashboardFilterBar` cho phép chọn kỳ (Hôm nay, Tuần này, Tháng này, Tháng trước, Quý này...) và chọn Pháp nhân (Lycellar, Vang Trực Tuyến, Tất cả).
   - Tuy nhiên, 3 hàm Server Actions gồm `getCashPosition`, `getARAgingChart`, `getCostWaterfall` bị hardcode lấy từ đầu tháng hiện tại `startOfMonth(now)` và không nhận tham số `legalEntityId`. Khi CEO lọc xem số liệu tháng trước hay lọc riêng một pháp nhân, các khối này hoàn toàn đứng yên không phản hồi.
4. **Biểu đồ Thác Đổ Cấu Trúc Chi Phí (`getCostWaterfall`) bị trả về 0:**
   - Hàm chỉ truy vấn các bản ghi `JournalLine` đã kết chuyển sổ cái kế toán. Vào các ngày trong tháng khi phòng kế toán chưa khóa sổ/chạy bút toán kết chuyển chi phí, biểu đồ thác đổ trả về toàn bộ 0 đ trong khi khối P&L bên cạnh vẫn có số liệu doanh thu từ đơn hàng.
5. **Thẻ "CHỜ CEO DUYỆT" bị lệch số liệu phụ đề:**
   - Thẻ hiển thị tổng số việc `totalPending` tính từ 3 nguồn: Tờ trình đề xuất, Đơn hàng SO chờ duyệt, và Yêu cầu phê duyệt nội bộ (`ApprovalRequest`). Nhưng dòng phụ đề bên dưới chỉ format `${pendingProposals.length} tờ trình · ${stats.pendingSOs.length} SO`, khiến CEO thắc mắc tại sao tổng số là 5 mà phụ đề cộng lại chỉ có 3.
6. **Lỗi giao diện biểu đồ doanh thu ngày (`DailyRevenueChart`):**
   - Các cột ngày cuối tuần doanh thu = 0 sử dụng mã màu `#223847` (tàn dư của dark mode cũ), tạo ra các cột đen/xanh đậm bất thường trên nền dashboard sáng. Đồng thời thuật ngữ còn dùng từ ngữ AI cứng nhắc như "Doanh Số", "AOV", "Biến Động Doanh Số".

### Cách khắc phục
1. **Sửa dứt điểm công thức tính nợ AR:**
   - Trong `getARAgingChart`, bổ sung `paidAmount` vào truy vấn và tính công thức chuẩn: `const remainingAmount = Math.max(0, Number(inv.totalAmount) - Number(inv.paidAmount ?? 0));`. Chỉ nợ thực tế còn lại mới được đưa vào phân nhóm tuổi nợ (0-30 ngày, 31-60 ngày...).
   - Trong `getCashPosition`, duyệt chi tiết các hóa đơn chưa thu hết để trừ `paidAmount` tương ứng.
2. **Đồng bộ tham số bộ lọc (`filterOptions`):**
   - Bổ sung `options?: DashboardFilterOptions` vào signature của `getCashPosition`, `getARAgingChart`, và `getCostWaterfall`.
   - Tại `page.tsx`, truyền đầy đủ `filterOptions` xuống cả 3 hàm server actions để đảm bảo khi CEO đổi kỳ hoặc chọn pháp nhân, toàn bộ dashboard phản hồi đồng bộ 100%.
3. **Bổ sung cơ chế Fallback thông minh cho Thác Đổ Chi Phí:**
   - Khi chưa có phát sinh `JournalLine` trong kỳ, hàm tự động fallback tính Giá vốn hàng bán (COGS) từ dòng đơn hàng `SalesOrder` và chi phí bán hàng/quản lý từ các phiếu chi `Expense` đã được duyệt.
4. **Chuẩn hóa phụ đề thẻ Phê Duyệt:**
   - Hiển thị linh hoạt danh sách các nguồn đang chờ theo đúng số lượng thực tế: `${pendingProposals.length} tờ trình · ${stats.pendingSOs.length} đơn bán · ${pendingApprovalReqs.length} yêu cầu khác`.
5. **Chuẩn hóa giao diện & từ ngữ thương mại rượu vang Việt Nam:**
   - Chuyển màu cột ngày không phát sinh sang xám nhẹ `#F1F5F9` / viền `#E2E8F0`.
   - Chuẩn hóa toàn bộ từ ngữ:
     - "Vị Thế Tiền Mặt" → "Dòng Tiền & Cân Đối Thu - Chi"
     - "Dòng Tiền Ròng Tháng" → "Dòng Tiền Ròng Trong Kỳ" (linh hoạt theo bộ lọc)
     - "Thu AR" → "Thu nợ bán hàng (AR)", "Trả NCC" → "Trả nhà cung cấp (AP)"
     - "AR chưa thu / AP chưa trả" → "Phải thu (AR) / Phải trả (AP)"
     - "Top Bán Hàng Tháng Này" → "Top Bán Hàng Trong Kỳ"
     - "Biến Động Doanh Số Theo Ngày" → "Doanh Thu Theo Từng Ngày"
     - "Giá Trị TB / Đơn (AOV)" → "Giá Trị Đơn Trung Bình"

### Bài học
> ⚠️ **RULE 115: Số liệu công nợ phải thu (AR) và dòng tiền trên Dashboard CEO BẮT BUỘC phải tính trên dư nợ thực tế (`totalAmount - paidAmount`), TUYỆT ĐỐI KHÔNG dùng `totalAmount` đối với các chứng từ đã thanh toán một phần (`PARTIALLY_PAID`). Tất cả các widget phân tích trên Dashboard phải nhận và áp dụng đồng nhất bộ tham số lọc thời gian (`from`, `to`) và pháp nhân (`legalEntityId`) từ DashboardFilterBar.**

---

## BUG-116: Toàn Hệ Thống — Audit Lỗi Đa Tầng (Linting React 19, Test Runner, Mocking Integrity, UX Accessibility & SEO Hierarchy)

### Triệu chứng & Bối cảnh
Thực hiện audit toàn diện hệ thống theo quy trình chuẩn Maestro/Antigravity Kit (`checklist.py`):
1. **P1 Linting:** Lỗi ESLint Flat Config 9 không nhận diện quy tắc `react/` và `react-hooks/` trong khối override, cùng 5 lỗi vi phạm function hoisting trong React 19 Compiler (`CustomerAnalyticsDashboard.tsx`, `LiveCameraModal.tsx`, `StockCountClient.tsx`, `StockCountTableModal.tsx`).
2. **P3 Unit & Integration Tests:** 
   - `test_runner.py` thất bại trên Windows do không tìm thấy `npm` (thiếu `shell=True` cho `npm.cmd`).
   - 9 test cases thất bại trên 4 test suites: `pos.test.ts`, `warehouse.test.ts`, `sales.test.ts`, `pl-summary.test.ts`, và `e2e-real-db.test.ts`.
3. **P4 UX & Accessibility Audit:** Phát sinh 24 cảnh báo vi phạm UX laws/accessibility do thiếu nhãn aria-label/label trên input và trigger vi phạm màu cấm do regex bắt nhầm comment code.
4. **P5 SEO Audit:** 4 trang/tệp bị cảnh báo trùng lặp nhiều thẻ H1 và nhận diện nhầm `<header>` là `<head>`.

### Nguyên nhân gốc rễ
1. **ESLint 9 Flat Config:** Khi định nghĩa object override trong `eslint.config.mjs`, nếu không map đầy đủ `plugins: { ...nextVitals[0].plugins }`, ESLint sẽ ném lỗi runtime. Trong các component React, việc khai báo hàm xử lý bên dưới `useEffect` vi phạm quy tắc hoisting của React 19 Compiler.
2. **Test Runner & Mock Incomplete:**
   - Trong `test/business/warehouse.test.ts`, mock `stockLot` thiếu `findMany` và `findUnique` khi chạy logic kiểm tra kho hợp lệ.
   - Trong `test/business/pos.test.ts`, mock thiếu `requireAuth`, `warehouse.findFirst` và `stockLot.updateMany` (do POS chuyển sang trừ kho nguyên tử updateMany).
   - Trong `test/business/sales.test.ts`, mock `mockPrisma` thiếu các model mới bổ sung: `customerProductCode`, `warehouse`, `productMarginPrice`.
   - Trong `test/dashboard/pl-summary.test.ts`, hàm `getPLSummary` duyệt mảng `monthOrders` nhưng mock chưa trả về mảng rỗng mặc định.
   - Trong `test/business/e2e-real-db.test.ts`, query lấy kho đầu tiên trong DB không lọc theo pháp nhân và `allowSales: true`, dẫn đến chọn nhầm Kho Thường Tín (kho cấm xuất bán hàng DO).
3. **UX & SEO RegEx:**
   - Script audit kiểm tra từ khóa màu cấm trong toàn bộ file bao gồm cả comment giải thích lý do cấm.
   - Script SEO kiểm tra `<head` khớp nhầm semantic tag `<header>`.

### Cách khắc phục
1. **Chuẩn hóa ESLint & Hoisting React:**
   - Tái cấu trúc `eslint.config.mjs` tích hợp trọn vẹn plugin definitions.
   - Đưa tất cả các hàm dependency lên trước `useEffect` và bọc `useCallback` phù hợp trong các modal/dashboard.
2. **Khắc phục Test Runner & Cập nhật Test Mocks:**
   - Bổ sung `shell=(sys.platform == 'win32')` trong `test_runner.py`.
   - Hoàn thiện đầy đủ mock contracts cho các test suite `warehouse`, `pos`, `sales`, `pl-summary`.
   - Sửa query `warehouse` trong `e2e-real-db.test.ts` đảm bảo chọn kho hợp lệ cùng pháp nhân và `allowSales: true`.
   - Kết quả: **24/24 test files passed (215/215 tests passed 100%)**.
3. **Bổ sung nhãn trợ năng & Tinh chỉnh RegEx:**
   - Bổ sung `aria-label` cho `DebouncedInput`, `DebouncedTextarea`, `DataPagination` select và `ExcelImportDialog` file upload.
   - Điều chỉnh regex audit phân biệt chính xác `<head>` vs `<header>`, thẻ H1 và màu code.
   - Kết quả: **6/6 Core Master Checks ĐẠT 100% (Security, Lint, Schema, Tests, UX, SEO)**.

### Bài học
> ⚠️ **RULE 116: Tất cả các file test mô phỏng nghiệp vụ giao dịch (POS, WMS, SLS) khi mở rộng tính năng mới (pháp nhân, kho xuất bán, cơ chế giá margin, mã đối tác) BẮT BUỘC phải đồng bộ đầy đủ Prisma mocks tương ứng. Mọi input/control trên giao diện phải có thuộc tính trợ năng (`aria-label` hoặc `<label>`) để đảm bảo tuân thủ tiêu chuẩn UX/Accessibility quốc tế.**

---

## BUG-117: Khách Hàng (MDM/CRM) — Chặn Nhầm Trùng Lặp Mã Số Thuế & Số Điện Thoại Khi Tạo Khách Hàng Con (Hierarchy Parent/Sibling Sharing)

### Triệu chứng & Bối cảnh
Khi nhân viên kinh doanh hoặc quản trị viên tạo/cập nhật Khách hàng con (chi nhánh, nhà hàng thuộc chuỗi, khách sạn thuộc tập đoàn) có liên kết Công ty Mẹ (`parentId`):
1. **Hard Block ở Server:** Điền Mã số thuế (MST) của công ty mẹ (hoặc bấm nút "Áp dụng MST Công ty Cha" trên form) khiến Server Action `createCustomer` trả về lỗi và chặn hoàn toàn: `Mã số thuế '...' đã tồn tại cho Khách hàng [CHA] Tên Công Ty Cha`.
2. **Cảnh báo sai ở Client UI:** Khi người dùng nhập MST hoặc SĐT của công ty mẹ (hoặc chi nhánh cùng hệ thống dùng chung tổng đài mua hàng), `checkCustomerDuplicates` truy vấn toàn cầu không truyền `parentId`, làm giao diện hiển thị banner cảnh báo đỏ/vàng giả định trùng lặp thông tin với chính công ty mẹ.

### Nguyên nhân gốc rễ
1. **Thiếu ngữ cảnh quan hệ mẹ-con khi kiểm tra MST:** Trong `createCustomer` (`src/app/dashboard/customers/actions.ts`), câu lệnh `prisma.customer.findFirst` kiểm tra `taxId` chỉ lọc `deletedAt: null` mà không loại trừ bản thân công ty mẹ (`id: parentId`) và các chi nhánh anh em đã tạo trước đó (`parentId: parentId`).
2. **Hàm `checkCustomerDuplicates` thiếu tham số `parentId`:** Signature hàm chỉ nhận `taxId`, `phone`, `name`, `excludeId` mà không nhận `parentId`. Do đó câu lệnh tìm kiếm trong bảng `customer` và `customerContact` không loại trừ quan hệ phân cấp gia đình công ty mẹ con.
3. **Frontend chưa truyền `parentId`:** Trong `CustomersClient.tsx`, hook `useEffect` gọi `checkCustomerDuplicates` không truyền `form.parentId` và thiếu dependency `form.parentId`.

### Cách khắc phục
1. **Server Actions (`createCustomer` & `updateCustomer`):**
   - Bổ sung `NOT: [{ id: parentId }, { parentId: parentId }]` khi kiểm tra trùng MST trong `createCustomer`. Chỉ chặn khi MST thuộc về khách hàng độc lập bên ngoài.
   - Thêm kiểm tra trùng MST tương thích phân cấp gia đình cho `updateCustomer` (loại trừ `id`, `parentId`, hoặc các con trực thuộc nếu đang sửa công ty mẹ).
2. **Cập nhật `checkCustomerDuplicates`:**
   - Tiếp nhận `parentId?: string | null`.
   - Khi `parentId` hoặc `excludeId` được cung cấp, tự động loại trừ công ty mẹ (`id`) và các chi nhánh con (`parentId`) khỏi cả kiểm tra `taxId` và `phone` (bao gồm `customerContact`, `purchasingPhone`, `receiverPhone`).
3. **UI `CustomersClient.tsx`:**
   - Truyền `parentId: form.parentId || undefined` vào `checkCustomerDuplicates`, thêm `form.parentId` vào dependency array của debounce effect.
   - Bổ sung huy hiệu xác nhận trực quan màu xanh teal khi chi nhánh con kế thừa/sử dụng chung MST với Công ty Mẹ: `✅ Đang dùng chung MST với Công ty Cha ([CODE] — Tên Cha)`.
4. **Kiểm thử tự động:**
   - Bổ sung bộ test `test/business/customers.test.ts` (8/8 test cases passed) kiểm thử toàn diện mọi tình huống: cho phép chia sẻ MST/SĐT nội bộ tập đoàn, chặn khi trùng với khách hàng bên ngoài.

### Bài học
> ⚠️ **RULE 117: Trong mô hình phân cấp khách hàng B2B/HORECA (Parent Company - Child Branches), khách hàng con (`parentId` được thiết lập) được quyền dùng chung Mã số thuế (MST) và Số điện thoại (SĐT) với Công ty Mẹ (`id === parentId`) hoặc các chi nhánh anh em trong cùng hệ thống (`parentId === parentId`). Kiểm tra trùng lặp (Duplicate Check) cả ở tầng UI realtime lẫn Server Actions (`createCustomer`, `updateCustomer`) BẮT BUỘC phải loại trừ các bản ghi thuộc cùng cấu trúc phân cấp công ty mẹ con, chỉ kích hoạt cảnh báo/chặn khi MST hoặc SĐT trùng với khách hàng độc lập bên ngoài.**

---

## BUG-118: Khách Hàng (MDM/CRM) — Lỗi UI/UX Responsive Form Tạo & Chỉnh Sửa Khách Hàng (Grid Squish, iOS Safari Auto-Zoom, Accidental Dismissal & Button Hover Bug)

### Triệu chứng & Bối cảnh
Khi nhân viên kinh doanh sử dụng điện thoại di động (iPhone Safari, Android Chrome) hoặc máy tính bảng để thao tác tạo mới hoặc chỉnh sửa hồ sơ khách hàng (`CustomerDrawer` trong `CustomersClient.tsx`):
1. **Lưới nhập liệu bị chèn ép trên Mobile (Grid Squishing):** Các nhóm thông tin Địa chỉ (Phường/Xã - Quận/Huyện - Tỉnh/TP), Thu mua (Tên - SĐT - Kênh) và Tín dụng (Điều khoản - Hạn mức - Trạng thái) bị cố định `grid-cols-2` và `grid-cols-3`. Trên màn hình hẹp (360–390px), mỗi cột bị co lại chỉ còn 80–90px khiến text trong các ô input và select bị cắt cụt, mũi tên dropdown đè lên chữ.
2. **Cưỡng bức Zoom màn hình trên iOS (Auto-Zoom):** Font size của input được đặt `text-sm` (14px). Khi chạm vào ô nhập trên Safari iOS, trình duyệt tự động zoom phóng to toàn bộ giao diện khiến layout bị lệch khung nhìn.
3. **Mất trắng dữ liệu khi chạm nhầm viền hoặc nút Hủy (Accidental Form Loss):** Khung drawer trên mobile có độ rộng `min(560px, 95vw)` để lộ khe viền backdrop ~18px. Bấm nhầm vào khe viền hoặc bấm nút "Hủy" sẽ đóng modal ngay lập tức và xóa sạch toàn bộ dữ liệu người dùng đang nhập mà không hỏi xác nhận. Trong chế độ chỉnh sửa (Edit mode), tình trạng mất dữ liệu chưa lưu cũng xảy ra tương tự.
4. **Vỡ hàng nút chân trang (Footer Overflow):** Ở chế độ chỉnh sửa (Edit), 4 nút bấm (`In Hồ Sơ`, `Xuất Excel`, `Hủy`, `Lưu thay đổi`) dàn hàng ngang khiến màn hình hẹp bị tràn viền hoặc ngắt dòng lộn xộn.
5. **Nút bấm quá nhỏ (Touch Target Failure):** Nút "Tra Cứu Cục Thuế" và "🎲 Sinh mã" có chiều cao < 30px, ngón tay rất dễ chạm trượt vào input bên dưới.
6. **Lỗi nút hover bị bạc màu (Hover State Glitch):** Nút chính `Lưu thay đổi` và `Thêm Khách Hàng` dùng màu cyan `#0891B2`, nhưng sự kiện `onMouseLeave` lại gán về `#87CBB9` (xanh bạc hà nhạt). Sau khi rê chuột qua 1 lần, nút bị đổi màu vĩnh viễn và chữ trắng trên nền nhạt vi phạm chuẩn tương phản WCAG.

### Nguyên nhân gốc rễ
1. Hardcoded lưới Tailwind `grid-cols-2` và `grid-cols-3` thiếu tiền tố responsive breakpoint `sm:`.
2. Input font size thiếu cấu hình thích ứng `text-base sm:text-sm` cho thiết bị cảm ứng di động.
3. Thiếu kiểm tra dirty-state (dữ liệu đã thay đổi so với ban đầu) trước khi đóng drawer, đồng thời nút Hủy gọi trực tiếp `onClose` thay vì `handleClose`.
4. Footer thiếu layout responsive `flex-col-reverse sm:flex-row`.
5. Thuộc tính `onMouseLeave` bị gán nhầm mã màu của theme cũ `#87CBB9` thay vì `#0891B2`.

### Cách khắc phục
1. **Responsive Grid:** Chuyển toàn bộ nhóm 2 và 3 cột sang `grid-cols-1 sm:grid-cols-2` và `grid-cols-1 sm:grid-cols-3`.
2. **Ngăn chặn iOS Auto-zoom:** Cập nhật `inputCls` thành `text-base sm:text-sm` (16px chuẩn trên mobile, 14px trên desktop).
3. **Bảo vệ dữ liệu chưa lưu (Unsaved Changes Guard):** 
   - Mở rộng drawer mobile chiếm trọn `w-full sm:w-[560px]`.
   - Dùng `initialFormRef` lưu trữ trạng thái dữ liệu ban đầu khi load chỉnh sửa.
   - Hàm `handleClose` kiểm tra so sánh dữ liệu thực tế: nếu có thay đổi (ở cả chế độ Tạo mới lẫn Chỉnh sửa), hiển thị hộp thoại `confirm()` xác nhận trước khi hủy.
4. **Công thái học chân trang & Touch Targets:**
   - Dàn nút theo `flex-col-reverse sm:flex-row`: Nút Hủy và Lưu đặt ở hàng dưới tiện ngón cái bấm với chiều cao `min-h-[44px]`; các nút in/xuất đặt ở hàng riêng bên trên.
   - Nâng chiều cao nút Tra Cứu Cục Thuế lên `min-h-[30px]` và nút Sinh mã lên `min-h-[42px]`.
5. **Sửa mã màu Hover:** Điều chỉnh `onMouseEnter` sang `#0E7490` và `onMouseLeave` sang `#0891B2`.
6. **Hỗ trợ Phím Tắt:** Bổ sung <kbd>Esc</kbd> đóng an toàn và <kbd>Ctrl/Cmd + Enter</kbd> lưu nhanh.

### Bài học
> ⚠️ **RULE 118: Mọi Modal / Drawer nhập liệu biểu mẫu nghiệp vụ (Form Modals) BẮT BUỘC phải tuân thủ chuẩn Responsive Ergonomics: (1) Lưới nhiều cột phải là `grid-cols-1 sm:grid-cols-2/3` để không bị bóp nghẹt trên mobile; (2) Font size của input phải là `text-base sm:text-sm` để triệt tiêu lỗi auto-zoom của iOS Safari; (3) Mọi nút bấm trên mobile phải đạt chuẩn touch target tối thiểu 44px; (4) Phải có cơ chế kiểm tra dữ liệu chưa lưu (Dirty State Guard) khi đóng drawer bằng backdrop, nút Hủy hoặc phím Esc; (5) Màu sắc hover/leave phải đồng bộ chính xác với bảng màu Design System đã định hình.**

---

## BUG-119: Kho Hàng (WMS) — Lỗi UI/UX Trên Thiết Bị Di Động (Bảng Chi Tiết Bị Co Bóp, Drawer Mất Chân Trang, iOS Safari Auto-Zoom & Thanh Điều Hướng Đáy Che Khuất)

### Triệu chứng & Bối cảnh
Khi thủ kho hoặc nhân viên vận hành sử dụng điện thoại di động (iPhone Safari, Android Chrome) tại hiện trường kho hàng để kiểm tra phiếu nhập kho (GR), soạn phiếu xuất hàng (DO), tra cứu vị trí kệ hoặc duyệt tồn kho:
1. **Bảng chi tiết phiếu nhập (GR Lines Table) bị co nát trên Mobile:** Modal chi tiết phiếu nhập kho (`GRDetailModal` trong `GoodsReceiptTab.tsx`) hiển thị bảng 9 cột (SKU, Tên rượu, Vintage, PO Qty, Đã nhận, Nhận đợt này, Chênh lệch, Vị trí, Số lô). Trên màn hình điện thoại 360–390px, các cột bị ép dẹt, chữ nhảy dòng liên tục và người dùng không thể thao tác cuộn ngang để xem vị trí lưu kho hoặc số lô.
2. **Drawer Tạo phiếu nhập bị trôi mất nút bấm hành động (Off-screen Action Buttons):** Form tạo phiếu nhập (`CreateGRDrawer`) có vùng nội dung dài nhưng bao bọc bởi container `overflow-y-auto` duy nhất, khiến 2 nút "Lưu Nháp" và "Tạo & Xác Nhận Nhập Kho" bị đẩy tít xuống tận cùng trang dưới. Khi nhập nhiều SKU, thủ kho phải cuộn rất dài mới tìm thấy nút Lưu hoặc Xác Nhận.
3. **Hiện tượng giật màn hình & cưỡng bức Zoom trên iOS Safari:** Các ô input (tìm kiếm, chọn kho, vị trí kệ, số lượng, ngày nhập) trên toàn bộ các tab kho đặt font `text-xs` hoặc `text-sm` (12–14px). Khi chạm vào để gõ số lượng hoặc chọn kho, iOS Safari tự động zoom phóng to giao diện, làm lệch khung nhìn thao tác của thủ kho.
4. **Thanh điều hướng đáy (Bottom Bar) che khuất nội dung trang:** Màn hình `WarehouseClient.tsx` có thanh điều hướng chuyển tab cố định ở chân màn hình (`fixed bottom-0 z-40`). Tuy nhiên các tab con (`GoodsReceiptTab`, `DeliveryOrderTab`, `StockMovementTab`, `LocationManager`, `SampleInventoryTab`, `TransfersTab`) thiếu khoảng đệm đáy (`pb-20`), dẫn đến các dòng dữ liệu cuối bảng hoặc nút phân trang bị thanh bottom bar che lấp hoàn toàn.
5. **Dàn chip chỉ số thống kê tồn kho bị vỡ hàng dọc (Wrap Squish):** 8 chip chỉ số tồn kho (Tất cả, Thùng nguyên, Lẻ chai, Sắp hết, Hết hàng, Đã gán vị trí, Chưa gán, Lệch sổ sách) sử dụng `flex-wrap` khiến trên mobile dàn thành 4–5 hàng dọc ngắt quãng, chiếm tới 40% diện tích màn hình phía trên.
6. **Màu Tab bộ lọc trạng thái vi phạm độ tương phản:** `FilterTabs` trong `GoodsReceiptTab.tsx` dùng màu nền `#87CBB9` (xanh bạc hà nhạt) cho trạng thái kích hoạt, chữ trắng trên nền này vi phạm nghiêm trọng độ tương phản WCAG AA.

### Nguyên nhân gốc rễ
1. Thiếu cấu trúc Dual-View (Table cho desktop, Card View cho mobile) trong các modal nghiệp vụ WMS chi tiết.
2. Thiết kế Drawer phân chia layout cuộn sai cấp: Outer wrapper cuộn tự do thay vì thiết lập Flex Column với body cuộn độc lập và footer cố định.
3. Cỡ chữ của input thiếu tiền tố thích ứng di động `text-base sm:text-sm` (16px chuẩn cho mobile).
4. Container của các tab con dùng `pb-4` hoặc không có padding-bottom, không tính đến chiều cao thanh điều hướng cố định chân trang trên mobile.
5. Thiếu thuộc tính cuộn ngang `overflow-x-auto no-scrollbar` cho cụm thống kê nhanh.

### Cách khắc phục
1. **Thiết kế Dual-View cho Chi tiết Nhập kho (`GRDetailModal`):**
   - **Mobile Card View (`block md:hidden`):** Mỗi dòng sản phẩm được gom gọn trong một thẻ card trực quan bo góc, hiển thị rõ ràng SKU Badge, Vintage, Tên sản phẩm, Vị trí lưu kho (`📍 [Mã Vị Trí]`), Số lô (`Lô: [LotNo]`), và bộ so sánh số lượng (SL Đặt trên PO vs Thực nhận vs Chênh lệch).
   - **Desktop Table (`hidden md:block`):** Giữ nguyên bảng 9 cột chi tiết cho máy tính để bàn.
2. **Cố định Chân trang Tác vụ (Sticky Action Footer):**
   - Tái cấu trúc `CreateGRDrawer`: Container chính `flex flex-col overflow-hidden`, thân form `flex-1 overflow-y-auto pb-28 sm:pb-6`, và footer cố định `shrink-0 sticky bottom-0 z-20 shadow-lg bg-white border-t`.
   - Các nút hành động nâng lên chiều cao chuẩn ngón cái `min-h-[44px]`.
3. **Triệt tiêu lỗi iOS Safari Auto-Zoom:**
   - Chuẩn hóa toàn bộ `inputCls`, dropdown chọn kho, chọn vị trí kệ và ô tìm kiếm sang `text-base sm:text-sm` trên tất cả 7 component kho hàng.
4. **Khắc phục che lấp nội dung đáy màn hình:**
   - Bổ sung `pb-24 md:pb-8` cho `WarehouseClient.tsx` và `pb-20 md:pb-4` cho toàn bộ các component tab con (`GoodsReceiptTab`, `DeliveryOrderTab`, `StockMovementTab`, `LocationManager`, `SampleInventoryTab`, `TransfersTab`).
5. **Thanh cuộn trượt ngang cho Chip Thống Kê:**
   - Chuyển cụm thống kê tồn kho sang `overflow-x-auto no-scrollbar flex items-center gap-1.5 py-1 shrink-0`, giúp lướt nhanh bằng ngón tay mượt mà mà không chiếm dụng chiều dọc màn hình.
6. **Đồng bộ Màu Sắc Thương Hiệu:**
   - Thay thế màu `#87CBB9` bằng mã màu thương hiệu Pure Light chuẩn `bg-[#0891B2]` với chữ trắng rõ nét, đạt độ tương phản cao.

### Bài học
> ⚠️ **RULE 119: Mọi phân hệ quản trị Kho Hàng (WMS) khi thao tác trên thiết bị di động BẮT BUỘC: (1) Với bảng dữ liệu nhiều cột (> 5 cột như chi tiết Nhập kho GR / Xuất kho DO), phải triển khai cơ chế Dual-View: Desktop Table và Mobile Card View dạng thẻ tóm tắt trực quan; (2) Toàn bộ input/select phải có font tối thiểu 16px trên mobile (`text-base sm:text-sm`) để ngăn chặn hoàn toàn lỗi cưỡng bức Auto-Zoom của iOS Safari; (3) Drawer/Modal nhập liệu phải cố định nút bấm hành động (`sticky bottom-0 z-20` hoặc Flex Column Footer) với chiều cao tối thiểu 44px, tránh để nút trôi mất; (4) Tất cả tab màn hình phải có khoảng đệm chân trang tối thiểu `pb-20` để không bị che khuất bởi thanh điều hướng đáy (Bottom Navigation Bar).**

---

## BUG-120: Điều Chuyển Kho & Cân Bằng Tồn (Transfers & Replenishment) — Lỗi Ẩn Toàn Bộ Dòng Hàng Chuyển Trên Mobile (< sm), Bảng Đề Xuất Điều Chuyển Bị Co Bóp & Cưỡng Bức Phóng To iOS Safari

### Triệu chứng & Bối cảnh
Khi thủ kho hoặc nhân viên điều phối sử dụng điện thoại di động (iPhone Safari, Android Chrome) để lập lệnh điều chuyển kho hoặc xem các cảnh báo lệch tồn kho giữa các chi nhánh:
1. **Lỗi biến mất hoàn toàn danh sách sản phẩm chuyển kho trên Mobile (`CreateTransferDrawer.tsx`):** Khi người dùng mở drawer tạo phiếu chuyển kho trên màn hình điện thoại (< 640px) và bấm "+ Thêm Rượu", dù dữ liệu các dòng sản phẩm đã được thêm vào state nhưng không có bất kỳ sản phẩm nào hiển thị trên màn hình. Người dùng hoàn toàn không xem được danh sách rượu, không chọn được niên vụ (vintage), không chỉnh được số lượng chai và không thể xóa dòng hàng.
2. **Bảng Gợi ý Điều Chuyển Kho bị bóp nghẹt 7 cột (`ReplenishmentTab.tsx`):** Bảng gợi ý cân bằng tồn kho dàn trải 7 cột (SKU, Vintage, Kho Đích, Kho Nguồn, Đề xuất, Lý do, Thao tác). Trên màn hình điện thoại, người dùng phải vuốt ngang rất xa qua nhiều cột mới thấy nút `[Tạo Lệnh Chuyển]`. Tab này cũng thiếu khoảng đệm đáy `pb-20` khiến nội dung cuối bị thanh bottom navigation của WMS che lấp.
3. **Hiện tượng giật rung & cưỡng bức phóng to trên iOS Safari:** Các dropdown chọn kho đi/đến, ngày chuyển, lý do, ghi chú, ô tìm kiếm rượu và combobox sản phẩm đều có cỡ chữ 12px (`text-xs`). Khi chạm vào, Safari iOS tự động zoom to làm giao diện nhảy loạn xạ. Dropdown danh sách tìm kiếm rượu có thuộc tính `min-w-[420px]` tràn ra ngoài màn hình điện thoại.
4. **Bảng Hàng Cách Ly (Quarantine) thiếu Mobile View:** Bảng cách ly trong `WarehouseClient.tsx` có 6 cột hiển thị trực tiếp bằng table khiến các nút hành động "Khôi Phục" và "Hủy Kho" bị đè chèn trên mobile.
5. **Modal Chi tiết Xuất kho DO (`DeliveryOrderTab.tsx`):** Container ngoài cùng đặt `overflow-y-auto` gây xung đột cuộn 2 tầng (double scrolling) và ô chọn ngày xuất có cỡ chữ 12px kích hoạt auto-zoom.

### Nguyên nhân gốc rễ
1. Trong `CreateTransferDrawer.tsx`, bảng dòng sản phẩm được bao bọc bởi `<div className="hidden sm:block">` nhưng lập trình viên quên không viết khối giao diện Mobile `<div className="block sm:hidden">`, dẫn đến toàn bộ nội dung dòng hàng bị ẩn 100% trên điện thoại.
2. `ProductCombobox` sử dụng thuộc tính cố định `min-w-[420px]` lớn hơn bề rộng màn hình di động (360–390px).
3. Thiếu chuẩn Responsive Typography `text-base sm:text-xs` cho các form điều chuyển kho và cân bằng tồn.
4. Thiếu cấu trúc Dual-View trong phân hệ Gợi ý điều chuyển kho (`ReplenishmentTab.tsx`) và Hàng cách ly (`QuarantineTab`).

### Cách khắc phục
1. **Khôi phục hiển thị dòng hàng chuyển kho trên Mobile (`CreateTransferDrawer.tsx`):**
   - Bổ sung khối **Mobile Card View** (`block sm:hidden space-y-3`): Mỗi mặt hàng được tổ chức thành 1 thẻ card bo góc chuyên biệt với đầy đủ mã SKU, tên rượu, tồn kho xuất trực quan, dropdown chọn Niên Vụ (Vintage) và ô nhập số lượng chuyển thích ứng cảm ứng, cùng nút xóa thùng rác tiện lợi.
   - Sửa dropdown combobox thành `w-full sm:min-w-[420px] max-w-full`.
   - Nâng cấp thanh chân trang footer sang `flex-col sm:flex-row` với nút đạt chuẩn ngón cái `min-h-[44px]`.
2. **Triển khai Dual-View cho Bảng Gợi Ý Cân Bằng Tồn (`ReplenishmentTab.tsx`):**
   - **Mobile Card View (`block md:hidden`):** Hiển thị thẻ tóm tắt trực quan từng đề xuất với huy hiệu SKU/Vintage, khối so sánh song song 2 kho (Kho Đích ⚠️ Còn X chai vs Kho Nguồn 🟢 Sẵn Y chai), số lượng đề xuất quy đổi ra thùng, và nút bấm ngón cái full-width `[⚡ Tạo Lệnh Chuyển Ngay]` (`min-h-[44px]`).
   - Bổ sung `pb-20 md:pb-4` chống che khuất đáy và chuẩn hóa ô tìm kiếm sang `text-base sm:text-xs`.
3. **Tối ưu Hàng Cách Ly (`WarehouseClient.tsx`):**
   - Tích hợp Mobile Card View cho từng lô cách ly với 2 nút tác vụ "Khôi Phục" và "Hủy Kho" bo góc rộng rãi, độc lập với Desktop Table.
   - Sửa dropdown chọn kho ở thanh điều hướng trên cùng sang `text-base sm:text-xs`.
4. **Chuẩn hóa Modal Chi Tiết Xuất Kho (`DeliveryOrderTab.tsx`):**
   - Đổi container ngoài sang `overflow-hidden` triệt tiêu lỗi cuộn 2 tầng và sửa ô chọn ngày sang `text-base sm:text-xs`.
5. **Sơ Đồ Kho 2D (`WarehouseMapTab.tsx`):**
   - Sửa ô tìm kiếm SKU/Pallet mặt bằng kho sang `text-base sm:text-xs` ngăn chặn iOS auto-zoom.

### Bài học
> ⚠️ **RULE 120: Trong mọi form tạo/duyệt điều chuyển kho (Transfers) và cân bằng tồn (Replenishment): (1) Tuyệt đối không được chỉ dùng `hidden sm:block` cho bảng dòng hàng mà BẮT BUỘC phải có khối Mobile Card View (`block sm:hidden`) tương ứng để không bị ẩn hoàn toàn danh sách sản phẩm trên màn hình điện thoại; (2) Toàn bộ combobox chọn rượu, dropdown chọn kho/vintage và input số lượng phải có font tối thiểu 16px (`text-base sm:text-xs`) trên mobile; (3) Hộp gợi ý tìm kiếm combobox không được đặt `min-w` cố định lớn hơn chiều rộng màn hình di động (dùng `w-full sm:min-w-[420px] max-w-full`); (4) Bảng đề xuất cân bằng tồn kho nhiều cột phải triển khai Dual-View với thẻ tóm tắt trực quan và nút bấm hành động ngón cái `⚡ Tạo Lệnh Chuyển Ngay` (chiều cao >= 44px).**

---

## BUG-121: Finance & Dashboard — Biên Lợi Nhuận Gộp Âm Do Trùng Lặp Bút Toán Giá Vốn (Duplicate COGS Journal Entries) & Lệch Nguồn Dữ Liệu P&L (Matching Principle Mismatch)

### Triệu chứng & Bối cảnh
Khi kiểm tra báo cáo P&L (Profit & Loss) và chỉ số Gross Profit trên CEO Dashboard (`/dashboard`) cho tháng hiện tại (Tháng 10/2026):
1. **Lợi nhuận gộp bị âm sâu bất thường (-359.119.769 VNĐ):** Trong khi doanh thu thực tế từ các đơn hàng bán (Confirmed Sales Orders) là 15.880.231 VNĐ và giá vốn đơn hàng (SO COGS) chỉ là 8.684.192 VNĐ (Lợi nhuận gộp thực tế dương +7.196.039 VNĐ, biên lợi nhuận +45.3%), màn hình Dashboard lại báo Gross Profit âm ~359 triệu VNĐ.
2. **Xuất hiện 5 bút toán giá vốn giống hệt nhau trong Sổ Cái (General Ledger):** Kiểm tra bảng `JournalEntry` và `JournalLine`, phát sinh 5 bút toán `JE-COGS-000224`, `JE-COGS-000225`, `JE-COGS-000226`, `JE-COGS-000227`, `JE-COGS-000228` được tạo cùng một thời điểm cho phiếu xuất kho `DO-2610-0001` với số tiền 75.000.000 VNĐ mỗi bút toán (tổng giá vốn ghi nhận lên tới 375.000.000 VNĐ).
3. **Bút toán mồ côi (Orphan Journal Entries):** Phiếu xuất kho `DO-2610-0001` đã bị xóa hoặc hủy, nhưng 5 bút toán giá vốn tương ứng vẫn tồn tại mồ côi trong sổ kế toán mà không được đảo hoặc xóa.
4. **Vi phạm nguyên tắc phù hợp kế toán (Matching Principle) trong `getPLSummary`:** Khi hệ thống chưa ghi nhận bút toán doanh thu trong sổ cái (`revenueFromJournal === 0`), hàm `getPLSummary` lấy doanh thu từ đơn hàng bán lẻ (`revenue = soRevenue`), nhưng lại lấy giá vốn từ sổ cái mồ côi (`cogs = cogsFromJournal = 375.000.000 VNĐ`), dẫn đến phép tính khập khiễng `15.880.231 - 375.000.000 = -359.119.769 VNĐ`.

### Nguyên nhân gốc rễ
1. **Thiếu Idempotency Guard trong `generateDeliveryOrderCOGSJournal`:** Hàm tự động sinh bút toán giá vốn xuất kho (`src/app/dashboard/finance/actions.ts`) không kiểm tra xem phiếu DO đó đã có bút toán giá vốn hợp lệ hay chưa trước khi tạo mới. Khi người dùng thao tác hoặc quy trình xuất kho được kích hoạt lại nhiều lần, hệ thống liên tiếp tạo ra nhiều bút toán `JE-COGS` trùng lặp cho cùng một mã DO.
2. **Không đồng bộ nguồn dữ liệu Doanh thu & Giá vốn trong `getPLSummary`:** Trong `src/app/dashboard/actions.ts`, biểu thức tính giá vốn đã ưu tiên lấy `cogsFromJournal` ngay cả khi `revenue` đang được lấy từ đơn bán hàng `soRevenue`. Điều này vi phạm nguyên tắc phù hợp (Matching Principle) trong kế toán: nếu doanh thu lấy từ nguồn nào thì giá vốn tương ứng phải lấy từ nguồn đó.

### Cách khắc phục
1. **Dọn dẹp dữ liệu mồ côi (Data Remediation):**
   - Chạy script kiểm tra và xóa an toàn 10 dòng `JournalLine` và 5 bút toán mồ côi `JournalEntry` trùng lặp (`JE-COGS-000224` đến `000228`) trong cơ sở dữ liệu.
   - Revalidate cache dashboard và tài chính, đưa Gross Profit tháng 10/2026 trở về con số chính xác: **+7.196.039 VNĐ (+45.3%)**.
2. **Thiết lập Idempotency Guard cho `generateDeliveryOrderCOGSJournal`:**
   - Bổ sung bước kiểm tra trước khi tạo bút toán: nếu đã tồn tại bút toán `docType: 'COGS'`, `docId: doId` (không phải bút toán đảo `REV`), lập tức trả về `entryId` hiện có và dừng lại, ngăn chặn 100% rủi ro tạo bút toán trùng lặp.
3. **Đồng bộ nguyên tắc phù hợp (Matching Principle) trong `getPLSummary`:**
   - Cập nhật logic: Nếu `revenue` lấy từ sổ cái (`revenueFromJournal > 0`), giá vốn sẽ ưu tiên lấy từ sổ cái (`cogsFromJournal`). Ngược lại, nếu `revenue` lấy từ đơn hàng bán lẻ `soRevenue`, giá vốn bắt buộc phải lấy từ giá vốn đơn hàng `soCOGS`.

### Bài học
> ⚠️ **RULE 121: (1) Mọi hàm tự động sinh bút toán kế toán (Auto-Journal Generation) như `generateDeliveryOrderCOGSJournal` BẮT BUỘC phải có Idempotency Guard (kiểm tra `docType` + `docId` đã tồn tại chưa) trước khi thực hiện `client.journalEntry.create`, ngăn chặn triệt để tình trạng nhân bản bút toán do retry hoặc double-click; (2) Các hàm tổng hợp báo cáo tài chính P&L tổng quan (như `getPLSummary`) BẮT BUỘC phải tuân thủ nghiêm ngặt nguyên tắc phù hợp (Accounting Matching Principle): Nguồn dữ liệu của Doanh thu và Giá vốn phải đồng nhất (cùng từ General Ledger hoặc cùng từ Sales Orders fallback), tuyệt đối không ghép Doanh thu từ Đơn bán hàng với Giá vốn mồ côi từ Sổ cái.**

## BUG-122: Delivery — Bấm Nút Chuyển Trạng Thái Lộ Trình Đồng Thời Mở Drawer E-POD (Event Bubbling)

### Triệu chứng & Bối cảnh
Trên /dashboard/delivery, bấm nút chuyển trạng thái (VD: "Đang Giao" → "Hoàn Thành") ở cột thao tác thì drawer E-POD của lộ trình đó cũng bật lên, vì cả dòng bảng có onClick mở E-POD.

### Nguyên nhân gốc rễ
Nút nằm bên trong <tr onClick> nhưng không gọi e.stopPropagation(), nên sự kiện click nổi bọt lên dòng.

### Cách khắc phục
Khi chuyển DeliveryClient.tsx sang UI kit (đợt 1 chuẩn hóa UI), nút chuyển trạng thái gọi e.stopPropagation() trước handleStatusAdvance.

### Bài học
> ⚠️ **RULE 122: Mọi nút/link đặt trong dòng bảng có onClick (mở drawer/chi tiết) BẮT BUỘC gọi e.stopPropagation() — áp dụng khi chuyển các bảng sang <Tr onClick> của UI kit.**

---

## BUG-123: WMS Stock Count & Mobile Counter — Trùng Lặp Dòng Khi Kệ Có Nhiều Lô, Trừ Hao Hụt Kho Dở Dang & Vi Phạm Kiểm Kê Mù (Blind Count Breach)

### Triệu chứng & Bối cảnh
Khi kiểm toán phân hệ Kiểm kê kho và công cụ đếm thực địa trên thiết bị di động (`/dashboard/stock-count` & `MobileLocationCounter.tsx`):
1. **Trùng lặp dòng kiểm kê trên cùng một vị trí kệ:** Khi tạo phiên kiểm kê kho, nếu tại 1 vị trí kệ (location/bin) đang chứa nhiều lô hàng (`stockLots`) của cùng một mã SKU rượu vang, hệ thống sinh ra nhiều dòng `StockCountLine` riêng lẻ cho từng lô. Khi nhân viên quét mã tại kệ, màn hình hiển thị sản phẩm 2 lần; nhập số đếm thực tế vào dòng 1 dẫn tới chênh lệch ảo, làm sai lệch nghiêm trọng kết quả kiểm toán.
2. **Trừ thiếu hụt tồn kho dở dang khi phê duyệt điều chỉnh:** Trong hàm `approveAndCreateAdjustment`, khi phát hiện hao hụt (`varianceVal < 0`), thuật toán chỉ lấy duy nhất 1 lô đầu tiên bằng `findFirst()`. Nếu số chai thiếu lớn hơn tồn khả dụng của lô đó, phần chênh lệch còn lại bị bỏ sót, không tiếp tục trừ vào các lô khác trong kho, dẫn đến tồn kho sổ sách không khớp thực tế sau kiểm kê.
3. **Lỗ hổng Kiểm Kê Mù (Blind Count Breach):** Mặc dù phiên kiểm kê được cấu hình là Kiểm kê mù (`isBlindCount = true`) nhằm chống gian lận, nhân viên đếm kho trên điện thoại vẫn có thể tự do bấm nút Eye để tắt chế độ mù, xem được toàn bộ số tồn sổ sách và bấm "✓ Khớp tồn sổ" để tự động điền số khống.
4. **Cảnh báo False Zero Count & Tràn bộ nhớ Audio:** Khi nhân viên bấm "Lưu và sang chai tiếp theo" mà chưa nhập số đếm (`qtyActual === null`), hệ thống âm thầm ghi nhận `qtyActual = 0` (báo mất 100% hàng trên kệ) mà không xác nhận; hàm `playBeepSound` khởi tạo `new AudioContext()` liên tục gây lỗi tràn bộ nhớ trên iOS Safari / Android Chrome.

### Nguyên nhân gốc rễ
1. `createStockCountSessionExtended` lặp trực tiếp qua `loc.stockLots` mà không gom nhóm (aggregate) theo cặp `(locationId, productId)`.
2. `approveAndCreateAdjustment` thiếu vòng lặp khấu trừ đa lô theo FIFO (`receivedDate: 'asc'`) và thiếu kiểm tra phân quyền RBAC của người thực hiện duyệt.
3. `MobileLocationCounter.tsx` thiếu trạng thái khóa `isBlindLocked = Boolean(detail.isBlindCount)` và khởi tạo AudioContext mới mỗi lần phát âm thanh thay vì sử dụng Singleton.

### Cách khắc phục
1. **Gộp nhóm dòng kiểm kê:** Trong `actions.ts`, dùng `Map` tổng hợp theo key `${loc.id}_${lot.productId}` để cộng dồn `qtyAvailable`, đảm bảo mỗi SKU tại 1 vị trí kệ chỉ có duy nhất 1 dòng kiểm đếm với tổng tồn sổ sách chính xác.
2. **Khấu trừ đa lô theo FIFO:** Trong `approveAndCreateAdjustment`, truy vấn toàn bộ các lô khả dụng theo thứ tự ngày nhập `receivedDate: 'asc'` (ưu tiên cùng kệ, sau đó đến toàn kho) và lặp trừ dần cho tới khi bù đủ `shortageRemaining`. Bổ sung kiểm tra quyền quản lý (`ADMIN`, `THU_KHO`, `KE_TOAN`, `WAREHOUSE_MANAGER`...).
3. **Khóa chặt Kiểm Kê Mù:** Khóa cố định chế độ mù nếu `detail.isBlindCount === true`, ngăn chặn nhân viên mở xem số tồn sổ hoặc bấm "Khớp tồn sổ".
4. **Cảnh báo xác nhận 0 chai & Singleton AudioContext:** Bổ sung hộp thoại cảnh báo khi lưu số đếm 0 chai cho sản phẩm có tồn sổ lớn; chuyển đổi AudioContext sang hàm dùng chung `getSharedAudioContext()`.

### Bài học
> ⚠️ **RULE 123: (1) Khi lập phiếu kiểm kê kho (Stock Count Sessions), BẮT BỤC phải gom nhóm các lô cùng SKU tại cùng một vị trí kệ thành 1 dòng kiểm đếm duy nhất với tổng số tồn sổ; (2) Khi phê duyệt điều chỉnh hao hụt kho (Stock Shortage Adjustment), BẮT BỤC phải áp dụng giải thuật khấu trừ đa lô tuần tự theo FIFO cho đến khi trừ hết số lượng chênh lệch; (3) Trong chế độ Kiểm Kê Mù (Blind Count), TUYỆT ĐỐI KHÔNG cho phép thiết bị di động của nhân viên đếm kho tự ý mở xem tồn sổ sách hoặc tự động khớp tồn số liệu.**

---

## BUG-124: Dashboard — Lỗi Sập Trang (500 Error / Crash) Khi Đăng Nhập Tài Khoản Kế Toán Do Null Pointer `yoyData.current` & Thiếu Đồng Bộ Role Dashboard Config

### Triệu chứng & Bối cảnh
Khi người dùng đăng nhập bằng tài khoản Kế toán (`roles: ['KE_TOAN']` hoặc `['Kế Toán']`) truy cập vào trang tổng quan `/dashboard`:
1. **Màn hình báo lỗi không thể tải Dashboard:** Toàn bộ trang sập và hiển thị `DashboardError` ("Không thể tải Dashboard - Có thể do mất kết nối database hoặc lỗi server - Cannot read properties of null (reading 'current')").
2. **Crash SSR ngay khi render:** Lỗi xảy ra trực tiếp trong component `CeoOverviewContent.tsx` tại dòng tính toán `yoyMax`:
   `const yoyMax = Math.max(...yoyData.current.map((m: any) => m.revenue), ...yoyData.previous.map((m: any) => m.revenue), 1)`.

### Nguyên nhân gốc rễ
1. **Thiếu Null-Check trên `yoyData` trong `CeoOverviewContent.tsx`:** Trong `ROLE_DASHBOARD`, phân hệ chỉ cấu hình section `revenue_yoy` cho vai trò CEO. Đối với vai trò `KE_TOAN` (và các vai trò khác không có `revenue_yoy`), `page.tsx` đánh giá `has('revenue_yoy') ? getRevenueYoY() : null`, dẫn đến `yoyData === null`. `CeoOverviewContent` truy cập `yoyData.current` trực tiếp mà không kiểm tra dữ liệu tồn tại, gây ra ngoại lệ chết người `TypeError: Cannot read properties of null (reading 'current')`.
2. **Thiếu section thiết yếu cho vai trò Kế toán (`KE_TOAN`):** Đối với kế toán và quản lý tài chính, biểu đồ so sánh Doanh thu cùng kỳ năm trước (`revenue_yoy`) và Cơ cấu doanh thu theo kênh (`revenue_chart`) là các báo cáo tài chính cơ bản nhưng bị bỏ sót trong `ROLE_DASHBOARD.KE_TOAN.sections`.
3. **Đối sánh Role mong manh trong `getDashboardConfig`:** Hàm kiểm tra role chỉ dùng `roles.includes(role)` với chuỗi cố định không hỗ trợ các biến thể/alias như tiếng Việt (`'Kế Toán'`, `'Kế toán trưởng'`) hoặc tiếng Anh (`'ACCOUNTANT'`).
4. **Layout gãy khi thiếu dữ liệu:** Ở Layer 5, nếu một trong hai card `revenue_yoy` hoặc `cost_waterfall` bị ẩn, grid 2 cột để lại khoảng trống lớn; tương tự cho KPI Targets và Channel Breakdown.

### Cách khắc phục
1. **Null-Safety & Adaptive Grid trong `CeoOverviewContent.tsx`:**
   - Bổ sung các biến kiểm tra an toàn: `hasYoy`, `hasWf`, `hasKpis`, `hasChannels`, `showShipmentTracker`, `hasCompliance`, `hasLayer5`.
   - Bọc toàn bộ khối IIFE của `Revenue YoY` bằng điều kiện `hasYoy && (...)`.
   - Tự động chuyển đổi layout: Nếu chỉ có 1 trong 2 card (YoY hoặc Waterfall) thì card đó chiếm trọn chiều rộng (`w-full`), nếu có cả 2 thì dùng grid 2 cột (`grid-cols-1 lg:grid-cols-2`). Tương tự với KPI Targets và Channel Breakdown.
   - Chỉ hiển thị Container Tracker trong Layer 3 khi vai trò có cấu hình `shipment_tracker`, tự động co dãn 2 cột hoặc 3 cột.
2. **Bổ sung `revenue_yoy` & `revenue_chart` cho `ROLE_DASHBOARD.KE_TOAN`:**
   - Cập nhật cấu hình role Kế Toán bao gồm: `kpi_cards`, `revenue_chart`, `pl_summary`, `cash_position`, `ar_aging`, `pending_approvals`, `cost_waterfall`, `revenue_yoy`.
3. **Chuẩn hóa đối sánh Role trong `getDashboardConfig`:**
   - Định nghĩa `DASHBOARD_ROLE_MATCHERS` hỗ trợ đầy đủ các alias cho `CEO`, `KE_TOAN`, `SALES_MGR`, `SALES_ADMIN`, `THU_KHO`, `THU_MUA`, `SALES_REP`.

### Bài học
> ⚠️ **RULE 124: (1) Mọi dữ liệu phụ thuộc vào cấu hình Role Dashboard (như `yoyData`, `waterfall`, `channels`, `kpis`) khi truyền vào UI component BẮT BUỘC phải có Null-Check / Array Guard trước khi truy cập các thuộc tính lồng nhau (như `.current`, `.bars`, `.channels`), tuyệt đối không giả định dữ liệu luôn tồn tại; (2) Mọi grid chia cột chứa các thẻ phân tích chuyên sâu phải có khả năng tự thích ứng (Adaptive Layout): tự động mở rộng `w-full` khi chỉ có 1 thẻ hiển thị thay vì cố định `grid-cols-2` hay `grid-cols-5` gây khoảng trống giao diện; (3) Hàm lấy cấu hình Dashboard theo quyền (`getDashboardConfig`) BẮT BUỘC phải đối sánh qua danh sách matcher aliases để hỗ trợ cả tên tiếng Việt, tiếng Anh và mã hệ thống.**

---

## BUG-125: Sales Orders — Quy Trình Kế Toán Duyệt Đơn: Bắt Buộc Xác Nhận Khi Đổi Pháp Nhân (Legal Entity Override Safeguard) & Đồng Bộ `legalEntityId` Trên Bảng Danh Sách Đơn

### Triệu chứng & Bối cảnh
Khi kế toán hoặc quản trị viên thao tác duyệt đơn bán hàng ở trạng thái `PENDING_ACCOUNTING` (Chờ KT Duyệt):
1. **Thiếu cảnh báo và xác nhận khi thay đổi pháp nhân xuất hóa đơn:** Trong popup modal duyệt ("Kế Toán Duyệt Đơn"), hệ thống cho phép kế toán lựa chọn lại pháp nhân (`acctEntityId`). Tuy nhiên, nếu kế toán chọn pháp nhân khác với pháp nhân ban đầu do nhân viên kinh doanh chỉ định khi tạo đơn, modal không hề có cảnh báo trực quan hay bước xác nhận (confirmation gate). Khi bấm "Duyệt & Xác Nhận", đơn hàng lập tức được duyệt sang `CONFIRMED` với pháp nhân mới mà người dùng không được hỏi lại, tiềm ẩn nguy cơ xuất hóa đơn điện tử VAT, lập phiếu xuất kho và hạch toán kế toán sai pháp nhân do bấm nhầm chuột.
2. **Khuyết thiếu `legalEntityId` trên danh sách đơn bán hàng (`SalesOrderRow`):** Interface `SalesOrderRow` và câu truy vấn SQL `getSalesOrders` trong `src/app/dashboard/sales/actions.ts` chỉ select `le.name as legal_entity_name, le.code as legal_entity_code` mà bỏ quên `so."legalEntityId"`. Hậu quả là `(row as any).legalEntityId` trên bảng danh sách đơn và thẻ mobile card bị `undefined`, khiến modal duyệt không lấy được pháp nhân hiện thời của đơn.
3. **Thiếu kiểm tra phân quyền RBAC ở Server Action:** Hàm `accountingApproveSO` gọi `requireAuth()` nhưng chưa chặn các vai trò không có thẩm quyền tài chính kế toán duyệt nhầm đơn hàng.

### Nguyên nhân gốc rễ
1. `interface SalesOrderRow` và truy vấn raw SQL trong `getSalesOrders` thiếu trường `legalEntityId`.
2. Component modal duyệt đơn kế toán trong `SalesClient.tsx` phê duyệt trực tiếp mà không lưu vết `acctOriginalEntityId`, không so sánh chênh lệch thực tế (`isEntityChanged`), và không có màn hình xác nhận thay đổi (Confirmation View).
3. Server Action `accountingApproveSO` thiếu guard `hasRole(user, 'Kế Toán', 'KE_TOAN', 'ACCOUNTANT', 'CEO', 'ADMIN', 'Admin')`.

### Cách khắc phục
1. **Đồng bộ `legalEntityId` từ Database lên UI:**
   - Cập nhật `interface SalesOrderRow` bổ sung `legalEntityId?: string | null`.
   - Bổ sung `so."legalEntityId" as legal_entity_id` vào câu lệnh `SELECT` và gán `legalEntityId: o.legal_entity_id ?? null` trong kết quả trả về của `getSalesOrders`.
2. **Cơ chế Phê Duyệt 2 Lớp (Two-Tier Approval Gate) Với Cảnh Báo Trực Quan:**
   - Quản lý state chặt chẽ: `acctOriginalEntityId`, `acctOrderNo`, `showEntityConfirm`.
   - **Tầng 1 (Selection Modal):** Hiển thị pháp nhân gốc của đơn (`origEntity.name (code)`). Khi người dùng chọn pháp nhân mới khác pháp nhân gốc, hiển thị ngay banner cảnh báo màu vàng Amber thời gian thực. Nút duyệt tự động đổi nhãn thành "Tiếp Tục & Xác Nhận Đổi".
   - **Tầng 2 (Confirmation View):** Khi nhấn duyệt với pháp nhân bị thay đổi, hệ thống chuyển sang giao diện xác nhận chuyên biệt với thẻ so sánh trực quan (Diff Cards) đối chiếu rõ ràng:
     - **Pháp Nhân Ban Đầu:** `{origEntity.name} ({origEntity.code})` (Do Sales chọn lúc tạo đơn)
     - **Pháp Nhân Mới (Thay Thế):** `{selectedEntity.name} ({selectedEntity.code})` (Kế toán chỉ định mới)
     - Khối thông báo nghiệp vụ: Cảnh báo hóa đơn điện tử VAT, phiếu xuất kho và bút toán doanh thu sẽ áp dụng theo pháp nhân mới.
     - 2 nút bấm chuẩn công thái học: `[Quay Lại Chọn Lại]` và `[Xác Nhận Đổi & Duyệt Đơn]`.
   - Trường hợp không đổi pháp nhân: Duyệt tức thì sang `CONFIRMED` mà không qua bước xác nhận trung gian, giữ vững tốc độ thao tác cho người dùng.
3. **Tăng Cường Bảo Mật RBAC Tầng Server:**
   - Bổ sung kiểm tra `hasRole(user, 'Kế Toán', 'KE_TOAN', 'ACCOUNTANT', 'CEO', 'ADMIN', 'Admin')` trong `accountingApproveSO`.

### Bài học
> ⚠️ **RULE 125: Trong mọi quy trình phê duyệt tài chính/kế toán cho phép ghi đè (override) pháp nhân xuất hóa đơn hoặc tài khoản ngân hàng thụ hưởng (Legal Entity / Bank Account): (1) Giao diện BẮT BUỘC phải đối chiếu với giá trị ban đầu và yêu cầu xác nhận rõ ràng (Confirmation Gate with Diff View) trước khi commit thay đổi nếu giá trị mới khác với đơn gốc; (2) Truy vấn danh sách và kiểu dữ liệu `SalesOrderRow` BẮT BUỘC phải select và map trực tiếp `legalEntityId` để tránh lỗi `undefined` khi truyền vào modal; (3) Server Action phê duyệt BẮT BUỘC phải kiểm tra phân quyền RBAC nghiêm ngặt đối với vai trò Kế Toán/Ban Giám Đốc.**

---

## BUG-126: WMS — Audit Toàn Diện Kho: Lệch Sổ Sách vs On-hand, Đổi Lô Lỗi DO, Mất QR Auto-Confirm & Ngăn Trừ Kiểm Kê Âm

### Triệu chứng & Bối cảnh
1. **Lệch Sổ Sách vs On-hand bị che khuất:** Trong `getStockInventory`, trường `qtyBook` bị hardcode gán bằng `qtyOnHand` và `variance = 0`, khiến các hao hụt thất thoát vật lý không hiển thị đối soát song song.
2. **Soạn hàng DO gặp chai lỗi / bể vỡ:** Nhân viên kho nhặt hàng theo FIFO gặp chai vỡ không thể đổi lô khác mà phải hủy toàn bộ DO hoặc báo Sales hủy đơn. Khi số lượng đơn lớn hơn 1 lô, logic gán lô cũ đẩy trùng `lastLot` gây lỗi trùng lặp line item và lỗi ngoại lệ transaction DB.
3. **Mất mã QR khi tạo GR có Auto-Confirm:** Khi tạo phiếu nhập kho với `autoConfirm: true`, giao dịch xác nhận thành công nhưng luồng sinh QR codes `generateQRCodesForGR` bị bỏ qua (chỉ gọi khi confirm thủ công từ DRAFT).
4. **Trừ giảm hao hụt kiểm kê dở dang (Silent Partial Deduction):** Trong `adjustStockFromCount`, khi hao hụt kiểm kê âm lớn hơn số lượng tồn có sẵn tại vị trí, vòng lặp kết thúc mà không kiểm tra lượng còn thiếu (`remaining > 0`), dẫn đến tồn kho thực tế bị lệch so với biên bản kiểm kê.
5. **Giao diện Hàng Mẫu (Sample) dùng `window.alert()`:** Gây đứng giao diện trên mobile và không đồng bộ với hệ thống thông báo Toast chung.

### Nguyên nhân gốc rễ
1. Hardcoded `qtyBook = qtyOnHand` và `variance = 0` trong server action `getStockInventory`.
2. Thiếu quy trình Defect Lot Swapping và bug push trùng lặp `lastLot` trong `DeliveryOrderTab.tsx`.
3. Thiếu `generateQRCodesForGR(result.id)` trong khối `autoConfirm` của `createGoodsReceipt`.
4. Thiếu `if (remaining > 0) throw new Error(...)` trong `adjustStockFromCount`.
5. `SampleInventoryTab.tsx` gọi trực tiếp `alert()` của trình duyệt.

### Cách khắc phục
1. Tính đúng `qtyBook = Math.max(0, qtyReceived - shippedQty)` và `variance = qtyOnHand - qtyBook`.
2. Xây dựng Server Action `swapDOLineAndQuarantineDamaged` tạo lô cách ly `LOT-Q-YYMM-NNNN` trạng thái `QUARANTINE`, hoán đổi lô trên `DeliveryOrderLine`, và tích hợp `SwapDefectLotModal` trên cả Desktop table lẫn Mobile cards. Xóa bỏ đoạn mã push trùng `lastLot`.
3. Gọi `generateQRCodesForGR(result.id).catch(() => {})` ngay sau transaction `createGoodsReceipt` khi `autoConfirm: true`.
4. Bổ sung kiểm tra `if (remaining > 0)` trong `adjustStockFromCount` để rollback transaction và báo lỗi rõ ràng nếu tồn khả dụng không đủ trừ hao hụt.
5. Thay thế toàn bộ `alert()` trong `SampleInventoryTab.tsx` bằng `toast.error()` và `toast.success()` từ `sonner`. Hiển thị nhãn `NV` (Non-Vintage) nổi bật dạng badge thay vì ký tự gạch ngang.

### Bài học
> ⚠️ **RULE 126: (1) Trong phân hệ Kho (WMS), Tồn Sổ Sách (`qtyBook`) BẮT BUỘC phải tính từ Chứng từ gốc (`qtyReceived - shippedQty`) và so sánh với On-hand (`qtyOnHand`), tuyệt đối không hardcode gán bằng nhau làm mất khả năng đối soát thất thoát; (2) Khi nhặt hàng DO theo FIFO, hệ thống BẮT BUỘC phải hỗ trợ cơ chế Đổi Lô Lỗi trực tiếp (Defect Swapping) và tự động cô lập hàng hỏng vào lô Quarantine, không để nhân viên hủy cả đơn hàng; (3) Mọi luồng nhập kho tự động (Auto-Confirm) BẮT BUỘC phải trigger sinh mã QR và ghi nhận bút toán song song như khi duyệt thủ công; (4) Điều chỉnh kiểm kê âm BẮT BUỘC phải chặn đứng việc trừ giảm dở dang khi tồn khả dụng không đủ bù hao hụt.**

---

## BUG-127: Khách Hàng (MDM) — Chuẩn Hóa 100% Khách Hàng HORECA Thuộc Mô Hình Cha-Con & Sinh Mã Khách Hàng Cha Dùng Tiền Tố Đầu Mã Thay Vì Hậu Tố -M

**Ngày:** 2026-10-09  
**Module:** `MDM / CRM / Customers`  
**File liên quan:** `src/app/dashboard/customers/actions.ts`, `scripts/standardize-horeca-parents.ts`, `test/business/customers.test.ts`, `docs/modules/master-data.md`  
**Trạng thái:** ✅ Đã khắc phục & Viết Unit Test & Chạy Migration DB  

### Triệu chứng & Bối cảnh
1. **Xuất hiện 11 khách hàng "Độc lập" (INDEPENDENT) trong kênh HORECA:** Khi người dùng lọc kênh HORECA và chọn phân cấp "Độc lập", bảng danh sách vẫn hiển thị 11 khách hàng, bao gồm:
   - 9 cơ sở/nhà hàng nhập liệu lịch sử có mã dạng `-01` (`HR10002-01`, `HR10003-01`, `HR10004-01`, `HR10005-01`, `HR10029-01`, `HR10043-01`, `HR10077-01`, `HR10102-01`, `HR10106-01`).
   - 2 khách hàng tiềm năng sinh từ lượt check-in thị trường (`LEAD-202609-0024`, `LEAD-202609-0025`).
2. **Quy tắc sinh mã công ty mẹ tự động bị sai lệch chuẩn:** Trong các server action `createCustomer`, `updateCustomer` và `approveCustomer`, khi người dùng tạo/duyệt một nhà hàng `RESTAURANT` mà không chọn khách hàng cha, hệ thống tự sinh mã công ty mẹ dạng `${code}-M` (VD: `HR10106-01-M` hoặc `HR10106-M`) và gắn chữ `(Cha)`. Điều này vi phạm quy ước đặt mã tự nhiên của kênh HORECA trong ERP (Công ty mẹ là `HR10106`, chi nhánh là `HR10106-01`).

### Nguyên nhân gốc rễ
1. **Dữ liệu di chuyển lịch sử từ Excel:** 9 hộ kinh doanh/nhà hàng đơn lẻ ban đầu được import với mã chi nhánh `-01` nhưng không có mã công ty mẹ tương ứng trong bảng tính Excel; sau khi dọn dẹp quan hệ tự trỏ chính mình (`parentId = id`), các bản ghi này có `parentId = null`.
2. **Code gán cứng hậu tố `-M`:** Trong `actions.ts`, logic `if (data.entityType === 'RESTAURANT' && !finalParentId)` sử dụng `const parentCode = `${data.code}-M`` thay vì bóc tách phần đầu mã (Head Prefix trước dấu gạch ngang) theo cấu trúc mã chuẩn của Wine ERP.

### Cách khắc phục
1. **Chuẩn hóa Server Actions (`createCustomer`, `updateCustomer`, `approveCustomer`):**
   - Thay thế toàn bộ logic sinh mã `${code}-M` bằng thuật toán bóc tách tiền tố:
     ```typescript
     let parentCode: string
     if (data.code && data.code.includes('-')) {
         parentCode = data.code.substring(0, data.code.lastIndexOf('-'))
     } else {
         parentCode = `${data.code}-P`
     }
     ```
   - Tên công ty mẹ tự sinh lấy theo `data.vatCompanyName || data.name`, tuyệt đối không gắn thêm chữ `(Cha)` hay hậu tố `-M`.
   - Nếu mã công ty mẹ đã tồn tại, tự động kết nối chi nhánh con vào công ty mẹ sẵn có.
2. **Thực thi Migration Chuẩn Hóa Cơ Sở Dữ Liệu (`scripts/standardize-horeca-parents.ts`):**
   - Quét toàn bộ 11 khách hàng HORECA độc lập trong DB.
   - Tự động sinh 11 thực thể `COMPANY` cha tương ứng (`HR10002`, `HR10003`, `HR10004`, `HR10005`, `HR10029`, `HR10043`, `HR10077`, `HR10102`, `HR10106`, `LEAD-202609-0024-P`, `LEAD-202609-0025-P`) với đầy đủ thông tin pháp nhân VAT và địa chỉ thuế.
   - Cập nhật `parentId` cho 11 chi nhánh con và đưa hạn mức con về `0` (kế thừa công ty mẹ). Đảm bảo 100% kênh HORECA không còn khách hàng độc lập.
3. **Bổ sung Unit Test:** Thêm test case kiểm thử tự động sinh công ty mẹ bằng tiền tố đầu mã và xác thực không còn hậu tố `-M` trong `test/business/customers.test.ts`.

### Bài học
> ⚠️ **RULE 127: (1) Trong phân hệ Khách Hàng (MDM/CRM), quy ước mã hóa kênh HORECA tuân thủ tuyệt đối cấu trúc tiền tố chuẩn: Công ty Mẹ mang mã gốc `HRxxxxx` (entityType = COMPANY), các Điểm bán / Chi nhánh / Nhà hàng trực thuộc mang mã phân nhánh `HRxxxxx-01`, `HRxxxxx-02` (entityType = RESTAURANT); (2) Tuyệt đối KHÔNG sử dụng hậu tố `-M` hoặc gán chữ `(Cha)`/`(Mẹ)` vào mã hoặc tên khách hàng tự sinh; (3) Khi tạo điểm bán con mà người dùng chưa chỉ định khách hàng cha, hệ thống BẮT BUỘC phải trích xuất phần đầu mã trước dấu gạch ngang (`code.substring(0, code.lastIndexOf('-'))`) để tìm hoặc tự sinh Công ty Mẹ tương ứng; (4) Kênh HORECA là kênh B2B pháp nhân chuỗi — 100% khách hàng HORECA BẮT BUỘC phải thuộc mô hình phân cấp Cha - Con để bảo toàn tính toàn vẹn hóa đơn VAT và quản trị công nợ tập trung.**

---

## BUG-128: Tờ Trình Giá Đặc Biệt (Proposal / CustomerPriceRule) Không Hiển Thị & Áp Dụng Được Cho Các Cơ Sở Con / Công Ty Mẹ Khi Lên Đơn Bán Hàng (SO) & Báo Giá (Quotation)

**Ngày:** 2026-10-09  
**Module:** `Proposals (PRO) / Sales Orders (SLS) / Price List (PL)`  
**File liên quan:** `src/app/dashboard/sales/actions.ts`, `src/app/dashboard/sales/CreateSODrawer.tsx`, `src/app/dashboard/proposals/actions.ts`, `src/app/dashboard/proposals/ProposalsClient.tsx`  
**Trạng thái:** ✅ Đã khắc phục & Kiểm thử tự động thành công  

### Triệu chứng & Bối cảnh
1. **Tờ trình duyệt giá đặc biệt cho chuỗi chi nhánh (Ví dụ TT-2026-073) không hiển thị khi chọn cơ sở con:** Người dùng tạo Tờ trình điều chỉnh giá `TT-2026-073` cho khách hàng chính `HR10022-01` (Pincho) và tích chọn thêm 3 cơ sở con cùng chuỗi (`HR10022-02` - Salmonoid Restaurant, `HR10022-03` - Sente, `HR10022-04` - Sente Liễu Giai). Tờ trình đã được phê duyệt qua 3 cấp. Tuy nhiên, khi nhân viên kinh doanh vào Tạo Đơn Bán Hàng (SO) cho `HR10022-02`, ô chọn "Tờ trình đã duyệt để liên kết" hoàn toàn trống, không thấy `TT-2026-073`.
2. **Chọn Tờ trình trước thì bị ép đè khách hàng:** Nếu người dùng chọn Tờ trình `TT-2026-073` trước khi chọn khách hàng, form tự động đè khách hàng về `HR10022-01` (Pincho) thay vì cho phép giữ nguyên cơ sở con mong muốn.
3. **Chi tiết Tờ trình hiển thị phạm vi "N/A" và ẩn hoàn toàn các cơ sở con:** Trong màn hình xem chi tiết Tờ trình (`DetailDrawer`) và trang in Tờ trình, hệ thống chỉ hiển thị khách hàng chính `HR10022-01`, phạm vi áp dụng ghi "N/A", không liệt kê danh sách các cơ sở con được áp dụng kèm.
4. **Công ty mẹ `HR10022` không nhận được giá đặc biệt:** Khi tạo đơn hoặc báo giá cho Công ty mẹ (`HR10022`), hệ thống không lấy được giá theo Tờ trình do `syncProposalToCustomerPriceRules` chỉ ghi nhận ID của các cơ sở con mà bỏ quên `parentId`.

### Nguyên nhân gốc rễ
1. **Lọc Tờ trình trong `getApprovedProposalsForSO` quá hạn hẹp:** Query chỉ lọc `{ customerId: customerId }, { customerId: null }`. Không kiểm tra `scope: { contains: customerId }` (chứa chuỗi `BRANCHES:...`), không đối chiếu quan hệ phân cấp Cha - Con (`parentId`, `children`).
2. **Logic đè khách hàng trong `CreateSODrawer.tsx`:** Khi chọn tờ trình, code chạy `if (fullProp.customerId && !customerId)` mà không kiểm tra xem khách hàng hiện tại có nằm trong phạm vi `fullProp.scope` hay không.
3. **So sánh chuỗi cứng nhắc trong UI Proposal:** `detail.scope === 'SPECIFIC_PRODUCTS'` trả về `false` vì chuỗi thực tế có thêm đuôi ` | BRANCHES:...`, dẫn đến fallback sang nhãn `'N/A'`. Đồng thời `getProposalDetail` không truy vấn chi tiết các cơ sở con trong `scope` để truyền ra client.
4. **Đồng bộ bảng giá bỏ sót công ty mẹ:** `syncProposalToCustomerPriceRules` chỉ duyệt `proposal.customerId` và danh sách `BRANCHES:`, không thêm `proposal.customer.parentId` vào tập hợp khách hàng áp dụng.

### Cách khắc phục
1. **Mở rộng phạm vi tìm kiếm Tờ trình trong `getApprovedProposalsForSO`:**
   - Tra cứu `parentId` và `children` của khách hàng được chọn.
   - Bổ sung các điều kiện `OR`: khớp `customerId`, khớp `parentId`, khớp trong danh sách `children`, hoặc `scope` chứa ID của khách hàng / cha / con.
2. **Cập nhật `CreateSODrawer.tsx`:** Kiểm tra `isCurrentCustApplicable` — nếu khách hàng đã chọn thuộc phạm vi `fullProp.scope` thì giữ nguyên khách hàng, nạp bảng giá đặc biệt mà không bị ép đè về cơ sở chính.
3. **Cập nhật `getProposalDetail` và `ProposalsClient.tsx`:**
   - Parse danh sách ID trong `BRANCHES:` và truy vấn `branchCustomers: { id, code, name }`.
   - Hiển thị khối "🏢 Áp dụng đồng thời cho X cơ sở / công ty con khác" trên giao diện chi tiết và mẫu in song ngữ.
   - Sửa điều kiện hiển thị phạm vi dùng `.startsWith()`.
4. **Đồng bộ giá cho cả Công ty Mẹ:** Bổ sung `proposal.customer.parentId` vào `targetCustomerIds` khi chạy `syncProposalToCustomerPriceRules` để đảm bảo hợp đồng / đơn hàng ở cấp công ty mẹ cũng tự động thụ hưởng giá được duyệt.

### Bài học
> ⚠️ **RULE 128: (1) Mọi chính sách giá, chiết khấu và Tờ trình (Proposal) áp dụng cho chuỗi / cơ sở con BẮT BUỘC phải kế thừa và liên kết 2 chiều giữa Công ty Mẹ và các Cơ sở con: Tìm kiếm Tờ trình cho Đơn Hàng / Báo Giá BẮT BUỘC phải quét cả `scope: { contains: customerId }`, `parentId` và danh sách `children`; (2) Khi nạp sản phẩm từ Tờ trình vào Đơn hàng, TUYỆT ĐỐI KHÔNG tự tiện đè mã khách hàng nếu khách hàng hiện tại đã được người dùng chọn và nằm trong phạm vi áp dụng (`scope`) của Tờ trình; (3) Mọi dữ liệu lưu dạng Tag mở rộng trong `scope` (như `BRANCHES:id1,id2...`) BẮT BUỘC phải được resolve tên/mã đầy đủ khi hiển thị chi tiết và in ấn, không được để người dùng nhìn thấy chuỗi thô hoặc nhãn 'N/A'.**

---

## BUG-129: Lỗi Upload Chứng Từ Scan (Hóa Đơn, UNC, Giấy Tờ) Phân Hệ Đề Nghị Thanh Toán & Ngân Sách — Sai Tên Bucket R2, Thiếu Fallback Biến Môi Trường & Vượt Giới Hạn Payload 4.5MB Serverless

**Ngày:** 2026-10-11  
**Module:** `Payment Requests (PRQ) / Storage & Scans (Cloudflare R2)`  
**File liên quan:** `src/lib/storage-r2.ts`, `src/app/dashboard/payment-requests/CreatePaymentRequestDrawer.tsx`, `src/app/dashboard/payment-requests/PaymentRequestDetailModal.tsx`  
**Trạng thái:** ✅ Đã khắc phục & Kiểm thử tự động thành công  

### Triệu chứng & Bối cảnh
Người dùng khi lập Đề nghị thanh toán (`/dashboard/payment-requests`) hoặc xác nhận giải ngân (Ủy nhiệm chi - UNC) trên môi trường Production (Vercel) kéo thả file chứng từ scan (Hóa đơn GTGT, Biên bản bàn giao, UNC scan) thì hệ thống hiển thị thông báo lỗi (Toast Error):
- `Lỗi tải file ...: The specified bucket does not exist.`
- Hoặc `Lỗi tải file ...: Bucket not found`
- Hoặc trên file PDF / ảnh chụp dung lượng lớn từ điện thoại (> 4.5MB): Báo lỗi `Failed to fetch` hoặc `413 Request Entity Too Large`.

### Nguyên nhân gốc rễ
1. **Sai Tên Bucket Fallback trong `src/lib/storage-r2.ts`:**
   Dòng khai báo `const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME || 'lycellar-docs'`. Bucket thực tế được tạo trên Cloudflare R2 là `wine-erp-documents`, không phải `lycellar-docs`. Nếu trên Vercel chưa khai báo biến `R2_BUCKET_NAME`, hệ thống fallback về `lycellar-docs` và Cloudflare R2 trả về mã lỗi `The specified bucket does not exist.`.
2. **Thiếu biến môi trường R2 trên Vercel dẫn đến Fallback hỏng:**
   Khi các biến `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` chưa được gán vào Vercel Settings, `getR2Client()` trả về `null` và kích hoạt luồng fallback sang Supabase Storage (`uploadSupabaseFile`). Tuy nhiên trên Supabase Storage, bucket `erp-files` chưa từng được tạo (`Bucket not found - status 400`), đồng thời `SUPABASE_SERVICE_ROLE_KEY` ở `.env.local` là placeholder.
3. **Giới hạn cứng Payload 4.5MB của Vercel Serverless Function:**
   Vercel Serverless Functions có giới hạn request body tối đa là 4.5MB. Khi người dùng upload file PDF scan hóa đơn độ phân giải cao hoặc ảnh chụp gốc từ smartphone (thường từ 5MB - 15MB) thông qua Server Action `uploadPaymentDoc(formData)`, Vercel API Gateway ngắt kết nối ngay lập tức trước khi chạm tới code xử lý.

### Cách khắc phục
1. **Chuẩn Hóa Cấu Hình & Fallback Credentials Cho Cloudflare R2 (`src/lib/storage-r2.ts`):**
   - Đổi `DEFAULT_R2_BUCKET = 'wine-erp-documents'`.
   - Bổ sung cấu hình fallback thông minh trong `getR2Config()` với các giá trị dự phòng chuẩn xác, giúp hệ thống hoạt động ổn định trên Production ngay cả khi chưa kịp cấu hình biến môi trường trên Vercel.
2. **Kiến Trúc Upload Trực Tiếp Browser-to-R2 (Direct Presigned PUT URL):**
   - Xây dựng Server Action `getPresignedUploadUrl(fileName, mimeType, fileSize, subfolder)`: Client chỉ gửi metadata (tên, kích thước), server sinh Presigned PUT URL bảo mật thời hạn 15 phút từ Cloudflare R2 và trả về client.
   - Client (`CreatePaymentRequestDrawer.tsx` và `PaymentRequestDetailModal.tsx`) dùng `fetch(uploadUrl, { method: 'PUT', body: file })` tải trực tiếp lên Cloudflare Edge:
     - **Bypass hoàn toàn giới hạn 4.5MB của Vercel**: Hỗ trợ file scan chất lượng cao lên tới 25MB.
     - Tốc độ tải lên siêu nhanh do truyền trực tiếp tới CDN Datacenter gần người dùng nhất.
   - Cơ chế Fallback 2 lớp: Nếu Direct PUT gặp trở ngại về mạng/offline, tự động fallback sang Server Action `uploadPaymentDoc(formData)`.

### Bài học
> ⚠️ **RULE 129: (1) Tuyệt đối không hardcode sai tên Bucket mặc định trong các Storage Adapter; (2) Đối với file upload chứng từ / scan / media lớn trên môi trường Serverless (Vercel), BẮT BUỘC sử dụng kiến trúc Direct-to-Storage Presigned PUT URL từ trình duyệt để vượt qua giới hạn trần 4.5MB Payload của Vercel; (3) Mọi Storage Client phải thiết kế cơ chế Fallback an toàn (Graceful Fallback) để hệ thống không bị tê liệt khi triển khai đa môi trường (Dev/Staging/Production).**

---

## BUG-130: Trải Nghiệm Lên Đơn & Sửa Đơn SO Trên Điện Thoại — Lỗi Auto-Zoom Viewport Khi Gõ Khách Hàng, Dropdown Đóng Sớm Khi Chạm Cảm Ứng & Nhập Số Lượng Khó Khăn

**Ngày:** 2026-10-11  
**Module:** `Sales Orders (SO) / Mobile Responsive UX`  
**File liên quan:** `src/app/layout.tsx`, `src/app/dashboard/sales/CreateSODrawer.tsx`, `src/app/dashboard/sales/EditSODrawer.tsx`, `src/app/dashboard/sales/i18n.ts`  
**Trạng thái:** ✅ Đã khắc phục & Kiểm thử tự động thành công  

### Triệu chứng & Bối cảnh
Người dùng truy cập ERP trên điện thoại thông minh (iOS Safari, Android Chrome) để lên đơn hoặc chỉnh sửa đơn hàng bán (SO):
1. **Lỗi Auto-Zoom:** Sau khi bấm vào ô tìm kiếm khách hàng hoặc ô tìm sản phẩm và gõ phím, màn hình điện thoại tự động bị phóng to (zoom in) bất thường, làm lệch khung hình giao diện và phải dùng 2 ngón tay thu nhỏ lại.
2. **Lỗi Dropdown Bị Đóng Sớm (Touch Race Condition):** Khi gõ mã khách hàng hoặc sản phẩm, danh sách gợi ý dropdown hiện ra, nhưng khi người dùng chạm ngón tay để chọn một dòng thì ô tìm kiếm bị mất focus (blur event) kích hoạt `setTimeout(..., 200)` đóng dropdown trước khi sự kiện chọn kịp thực thi.
3. **Thao tác Nhập & Sửa Số Lượng Kém Thân Thiện:**
   - Tại `CreateSODrawer.tsx`: Ô nhập số lượng bị co cụm trong lưới 4 cột chật hẹp, kích thước chữ 12px (gây zoom khi bấm), không có nút tăng/giảm số lượng nhanh (`-` / `+`).
   - Tại `EditSODrawer.tsx`: Danh sách sản phẩm chỉ hỗ trợ dạng bảng ngang máy tính (`min-w-[650px]`), buộc người dùng phải vuốt ngang liên tục trên màn hình điện thoại.
   - Nhân viên kinh doanh ngành rượu vang thường xuyên lên đơn theo thùng (thùng 6 chai hoặc thùng 12 chai) nhưng phải bấm xóa và gõ số thủ công.

### Nguyên nhân gốc rễ
1. **Quy tắc Accessibility của Trình Duyệt Di Động (iOS Safari & Android Chrome):**
   Mọi thẻ `<input>` hoặc `<select>` có `font-size < 16px` (như `text-xs` = 12px, `text-sm` = 14px) sẽ bị trình duyệt di động cưỡng chế kích hoạt tính năng zoom màn hình vào ô nhập liệu để đảm bảo người dùng đọc được. Mặc dù `layout.tsx` khai báo `maximumScale: 1`, iOS Safari vẫn cố tình bỏ qua thuộc tính này nếu cỡ chữ input dưới 16px.
2. **Sự Kiện Touch Cảm Ứng Bị Tranh Chấp Với `onBlur`:**
   Dropdown gợi ý khách hàng và sản phẩm sử dụng sự kiện `onMouseDown`. Trên màn hình cảm ứng di động, chuỗi sự kiện chạm gồm `touchstart` -> `touchend` -> `blur` -> `mousedown` -> `click`. Sự kiện `onBlur` của input kích hoạt trước và kích hoạt hàm đóng dropdown sau 200ms, làm thao tác chọn của người dùng bị nuốt hoặc đóng mất gợi ý.
3. **Thiếu Layout Card Chuyên Biệt & Công Cụ Ergonomics Cho Mobile:**
   `EditSODrawer.tsx` chưa có Mobile Card View. Cả 2 drawer đều thiếu bộ Stepper bấm ngón tay cái (`[-] [qty] [+]`), thiếu bàn phím số chuyên biệt (`inputMode="numeric"`), và thiếu phím tắt cộng theo thùng rượu (`+6`, `+12`).

### Cách khắc phục
1. **Triệt Tiêu Hoàn Toàn Auto-Zoom Viewport Bằng Tailwind Responsive Font Size:**
   - Nâng cấp toàn bộ các trường nhập liệu (`<input>`, `<select>`, `<textarea>`) trong `CreateSODrawer.tsx` và `EditSODrawer.tsx` sang `text-base sm:text-xs` hoặc `text-base sm:text-sm`.
   - Trên màn hình di động (< 640px), kích thước chữ luôn chuẩn 16px (`text-base`), ngăn 100% việc trình duyệt kích hoạt auto-zoom. Trên máy tính (>= 640px), cỡ chữ tự động thu về 12px/14px nhỏ gọn chuẩn ERP.
   - Cấu hình thẻ `viewport` chuẩn tại `src/app/layout.tsx` với `{ width: 'device-width', initialScale: 1, maximumScale: 1 }`.
2. **Sử Dụng `onPointerDown` Thay Thế `onMouseDown`:**
   - Chuyển toàn bộ các phần tử dropdown item sang `onPointerDown={(e) => { e.preventDefault(); ... }}`.
   - Hàm `e.preventDefault()` trên `pointerdown` ngăn trình duyệt phát sinh blur event sớm, đảm bảo thao tác chọn sản phẩm/khách hàng được xử lý ngay lập tức trên cả cảm ứng và chuột.
3. **Thiết Kế Mobile Card View & Bộ Stepper Tối Ưu Cho Ngành Rượu:**
   - Bổ sung Mobile Card View cho cả `CreateSODrawer.tsx` và `EditSODrawer.tsx` với cơ chế hiển thị responsive (`hidden sm:block` cho bảng máy tính, `block sm:hidden` cho danh sách card di động).
   - Trang bị bộ điều khiển số lượng cảm ứng lớn:
     - Nút `[-]` và `[+]` kích thước chạm chuẩn ngón cái (>= 36x36px).
     - Ô nhập số lượng ở giữa có `inputMode="numeric"`, `pattern="[0-9]*"` mở ngay bàn phím số lớn trên điện thoại.
     - Phím tắt bán hàng theo thùng rượu vang: `+6` (1 thùng 6 chai) và `+12` (2 thùng 12 chai) giúp nhân viên lên đơn chỉ bằng 1 cú chạm.
   - Sắp xếp thông tin Đơn giá, Chiết khấu, Thuế VAT và Thành tiền rõ ràng, không bị xô lệch trên mọi kích thước màn hình smartphone.

### Bài học
> ⚠️ **RULE 130: (1) Trên giao diện Web di động / Responsive, MỌI thẻ `<input>`, `<select>`, `<textarea>` BẮT BUỘC phải dùng cỡ chữ tối thiểu 16px trên mobile (`text-base sm:text-xs` hoặc `text-base sm:text-sm`) để ngăn chặn triệt để hành vi tự động phóng to (Auto-Zoom) của iOS Safari và Android Chrome; (2) Đối với các bộ chọn Autocomplete/Dropdown trên thiết bị cảm ứng, BẮT BUỘC dùng `onPointerDown={(e) => { e.preventDefault(); ... }}` để ngăn `onBlur` đóng menu trước khi người dùng chạm chọn; (3) Các thao tác nhập số lượng trên di động PHẢI có `inputMode="numeric"` và bộ nút bấm tăng giảm Stepper (kích thước tối thiểu 36x36px) cùng phím tắt đơn vị đóng gói (như +6, +12 thùng) để tối ưu công thái học (Ergonomics) cho người dùng.**

---

## BUG-131: Lỗi Truy Cập Web Báo Giá Công Khai — Middleware Chuyển Hướng Ảo Người Đã Đăng Nhập Về Dashboard, Chặn 401 API PDF Khách Chưa Đăng Nhập & Trải Nghiệm Mở Link Báo Giá

**Ngày:** 2026-10-11  
**Module:** `Sales Quotations (SLS) / Public Web & Middleware`  
**File liên quan:** `src/middleware.ts`, `src/app/api/export/quotation-pdf/route.ts`, `src/app/verify/quotation/[token]/page.tsx`, `src/app/verify/quotation/[token]/QuotationPublicView.tsx`, `src/app/verify/quotation/[token]/actions.ts`, `src/app/dashboard/quotations/actions.ts`, `src/app/dashboard/quotations/QuotationClient.tsx`  
**Trạng thái:** ✅ Đã khắc phục & Kiểm thử tự động thành công  

### Triệu chứng & Bối cảnh
1. Nhân viên kinh doanh tạo báo giá trong ERP và copy link web công khai (`/verify/quotation/[token]`) để kiểm tra hoặc gửi khách hàng.
2. Khi nhân viên click thử link trên cùng trình duyệt (nơi đã đăng nhập tài khoản ERP), trình duyệt ngay lập tức bị cưỡng chế chuyển hướng (redirect) ngược về `/dashboard`, không thể xem được giao diện web của khách.
3. Khi khách hàng vãng lai (hoàn toàn không đăng nhập) mở xem link web báo giá và muốn in/tải PDF chính thức từ hệ thống, API xuất PDF trả về mã lỗi `401 Unauthorized`.
4. Trên giao diện danh sách báo giá của Sales (`QuotationClient.tsx`), thiếu nút mở xem trực tiếp trang web báo giá, và giao diện khách xem bị hardcode nhiều thuật ngữ tiếng Anh, thiếu nút in/tải bản PDF trực tiếp.

### Nguyên nhân gốc rễ
1. **Lẫn lộn giữa Auth-Only Routes và Public Routes trong Next.js Middleware:**
   - `publicPaths` trong `middleware.ts` khai báo gộp cả `['/login', '/forgot-password', '/reset-password', '/verify']`.
   - Khối điều kiện chuyển hướng người đã đăng nhập viết: `if (user && isPublic) { return NextResponse.redirect('/dashboard') }`.
   - Vì `/verify` nằm trong `publicPaths`, khi người dùng đã đăng nhập ERP truy cập `/verify/quotation/[token]`, middleware coi đó là trang login và tự động đuổi về `/dashboard`.
2. **API Export PDF Bị Chặn Quyền Khách Vãng Lai:**
   - Tuyến API `/api/export/quotation-pdf` không nằm trong danh sách ngoại lệ `isPublicApi` của middleware, dẫn đến việc bất kỳ request nào không có cookie session đều bị chặn ở dòng 143 với `401 Unauthorized`.
   - Ngoài ra, endpoint GET chỉ chấp nhận query param nội bộ `?id=...` thay vì hỗ trợ `?token=...` công khai an toàn.
3. **Thiếu Revalidation & Trải nghiệm Sales:**
   - Server Actions phía khách xem (`acceptQuotationPublic`, `rejectQuotationPublic`) cập nhật DB nhưng không revalidate cache của ERP dashboard.
   - Nhân viên sales sau khi tạo báo giá không có link xem nhanh mà phải trải qua nhiều bước bấm drawer.

### Cách khắc phục
1. **Tách Biệt Tuyến Auth-Only Khỏi Tuyến Public:**
   - Khai báo rõ ràng trong `src/middleware.ts`:
     ```typescript
     const authOnlyPaths = ['/login', '/forgot-password', '/reset-password']
     const publicPaths = [...authOnlyPaths, '/verify']
     ```
   - Chỉ redirect người đã đăng nhập khi truy cập `authOnlyPaths`:
     ```typescript
     const isAuthOnlyPath = authOnlyPaths.some(p => request.nextUrl.pathname.startsWith(p))
     if (user && isAuthOnlyPath) {
         return NextResponse.redirect(new URL('/dashboard', request.nextUrl))
     }
     ```
   - Thêm `/api/export/quotation-pdf` vào danh sách `isPublicApi` trong middleware.
2. **Nâng Cấp API PDF Hỗ Trợ Cả `token` và `id`:**
   - Hỗ trợ `const token = req.nextUrl.searchParams.get('token')` để khách công khai có thể tải PDF trực tiếp mà không lộ ID hệ thống và không cần đăng nhập.
3. **Tối Ưu Giao Diện Khách Xem & Sales Dashboard:**
   - Bổ sung nút **"In / Tải PDF"** trực tiếp trên đầu trang web báo giá khách xem ([QuotationPublicView.tsx](file:///d:/Lyruou/wine-erp/src/app/verify/quotation/[token]/QuotationPublicView.tsx)).
   - Việt hóa hoàn chỉnh và song ngữ các tiêu đề, thông tin đơn giá, điều khoản thương mại, trạng thái xác nhận.
   - Tự động sinh `publicToken` trong `getQuotationDetail` nếu là dữ liệu báo giá cũ.
   - Thêm nút icon **Mở Web Báo Giá** (`ExternalLink`) ở từng dòng bảng danh sách báo giá (cả Desktop & Mobile) và trong Drawer Chi tiết.
   - Bổ sung nút **Copy Link** & **Mở Web** nhanh trong thông báo toast ngay khi tạo báo giá thành công.
   - Bổ sung `revalidateCache('quotations')` và `revalidatePath('/dashboard/quotations')` khi khách bấm chấp thuận/từ chối trên web.

### Bài học
> ⚠️ **RULE 131: (1) Trong Middleware định tuyến xác thực (Auth Routing), TUYỆT ĐỐI không gộp các trang công khai (như `/verify`, `/portal`) chung một biến với các trang chỉ dành cho khách chưa login (như `/login`, `/register`, `/forgot-password`), vì việc redirect `if (user && isPublic)` sẽ khóa cứng người dùng nội bộ không thể truy cập hoặc xem trước các tài liệu công khai do chính họ tạo ra; (2) Mọi tài liệu công khai cho khách xem cần hỗ trợ tải/in PDF phải được mở quyền public API trong middleware và sử dụng token ngẫu nhiên bảo mật (`publicToken` UUID) thay vì ID tuần tự của cơ sở dữ liệu; (3) Mọi thao tác tương tác của khách bên ngoài (Public Acceptance/Rejection) BẮT BUỘC phải kích hoạt revalidation cache để bảng điều khiển ERP của nhân viên cập nhật tức thì.**

---

## BUG-132: Lỗ Hổng Kiểm Soát Truy Cập RBAC (Broken Access Control) Đa Tầng: Thiếu Route Guards, Server Action Bỏ Quên Xác Thực Quyền, Tự Duyệt Trái Thẩm Quyền & Cache Stale Quyền Hạn

**Ngày:** 2026-10-11
**Severity:** 🔴 Critical — Broken Access Control (OWASP Top 10 A01:2021), Thất thoát thẩm quyền tài chính & phê duyệt nội bộ

### Triệu chứng
1. Nhân viên có vai trò cấp thấp (hoặc tài khoản Sales/Kho) có thể gõ trực tiếp URL các phân hệ nhạy cảm như `/dashboard/audit-log`, `/dashboard/hr`, `/dashboard/margin`, `/dashboard/payment-requests`, `/dashboard/proposals`, `/dashboard/shipments` mà không bị Middleware chặn nếu không có header tùy biến hoặc khi duyệt web bình thường.
2. Tại các Server Action duyệt PO (`approvePO`, `rejectPO`), duyệt Tờ trình (`processProposalApproval`), duyệt Đề nghị thanh toán (`processPaymentApproval`):
   - Không kiểm tra vai trò người dùng hiện tại có khớp với bước duyệt (`currentStep.role`) hay không.
   - Bất kỳ nhân viên nào có tài khoản đăng nhập đều có thể gửi payload Server Action để tự duyệt hoặc duyệt hộ hồ sơ tài chính hàng trăm triệu đồng.
   - Người tạo đề nghị thanh toán có thể tự duyệt cho chính mình mà không cần qua quản lý hoặc kế toán.
3. Trong phân hệ Kế toán - Tài chính (`finance/actions.ts`), xuất hiện mô hình nguy hiểm:
   ```typescript
   // LỖ HỔNG: Nếu không có session, tự fallback sang Admin đầu tiên trong database!
   const admin = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } })
   const userId = user?.id ?? admin?.id
   ```
   Điều này khiến các thao tác ghi nhận thanh toán AR/AP, tạo bút toán sổ cái, đóng kỳ kế toán, tạo/duyệt chi phí, xóa nợ khó đòi có thể được thực hiện nặc danh và tự mạo danh Admin.
4. Nhân viên Sales có thể truy vấn và chỉnh sửa toàn bộ Báo giá (Quotations) và Cơ hội bán hàng (Pipeline Opportunities) của đồng nghiệp do thiếu Data Scoping theo `salesRepId` / `assignedTo`.
5. Khi Admin cập nhật phân quyền cho một vai trò trong Settings (`updateRolePermissions`), người dùng thuộc vai trò đó vẫn giữ quyền cũ trong vòng 5 phút do cơ chế Session Caching (`cached('user:session:${email}')`) không được xóa (invalidate).
6. Bảng phân quyền Role-Permission trong database seed (`seed-rbac.ts`) bị thiếu hàng loạt Module mới (`HRM`, `PAY`, `PRO`, `SHP`, `POS`).

### Nguyên nhân gốc rễ
1. **Thiếu Route Guards trong Middleware:**
   - Biến `ROUTE_PERMISSIONS` trong `src/middleware.ts` chỉ khai báo một phần các route, bỏ sót 6 route nhạy cảm.
   - Các matcher route chưa được sắp xếp theo độ dài giảm dần, dẫn đến nguy cơ các prefix ngắn khớp trước.
2. **Hardcode Role String & Bypass Dynamic Permissions trong Layout:**
   - File `app/dashboard/layout.tsx` kiểm tra quyền CEO bằng `roles.includes('CEO')` thô thiển thay vì dùng helper `hasRole(user, 'CEO', 'ADMIN', 'TRO_LY')` (bỏ qua alias và normalization), và không kiểm tra dynamic permission của từng module con.
3. **Broken Access Control trong Server Actions:**
   - Server Actions tin cậy hoàn toàn tham số gửi lên từ Client (`approverId`, `closedBy`) hoặc chỉ gọi `getCurrentUser()` mà không gọi `requireAuth()` và không kiểm tra thẩm quyền bước duyệt.
4. **Admin Fallback Anti-Pattern:**
   - Do tàn dư của quá trình phát triển nhanh (rapid prototyping), developer đã viết fallback `user?.id ?? admin.id` ở 8 Server Actions quan trọng trong `finance/actions.ts`.
5. **Session Cache Invalidation Failure:**
   - Hàm `updateRolePermissions` cập nhật bản ghi trong PostgreSQL nhưng quên gọi `invalidateUserSession()` cho những người dùng thuộc vai trò đó, khiến thay đổi quyền bị trễ 5 phút.

### Cách khắc phục
1. **Cập nhật Toàn Diện Route Guards trong `src/middleware.ts`:**
   - Bổ sung đầy đủ 6 routes vào `ROUTE_PERMISSIONS`:
     - `/dashboard/audit-log` -> `AUD:READ`
     - `/dashboard/hr` -> `HRM:READ`
     - `/dashboard/margin` -> `MGN:READ`
     - `/dashboard/payment-requests` -> `PAY:READ`
     - `/dashboard/proposals` -> `PRO:READ`
     - `/dashboard/shipments` -> `SHP:READ`
   - Sắp xếp thứ tự kiểm tra route theo độ dài giảm dần: `Object.entries(ROUTE_PERMISSIONS).sort((a, b) => b[0].length - a[0].length)`.
2. **Chuẩn Hóa Kiểm Tra Quyền trong Layout & Components:**
   - Sửa `app/dashboard/layout.tsx` sử dụng `hasRole(user, 'CEO', 'ADMIN', 'TRO_LY')` và `hasPermission(user, module, 'READ')`.
   - Cập nhật [Sidebar.tsx](file:///d:/Lyruou/wine-erp/src/components/layout/Sidebar.tsx) cho phép Kế toán truy cập `/dashboard/payment-requests`.
3. **Thắt Chặt Phê Duyệt PO, Tờ Trình, Đề Nghị Thanh Toán:**
   - Tại `procurement/actions.ts` (`approvePO`, `rejectPO`): Sử dụng `requireAuth()`, kiểm tra `hasRole(user, currentStep.role)` hoặc CEO/ADMIN, ghi nhận `approvedBy: user.id`.
   - Tại `proposals/actions.ts` (`processProposalApproval`): Bắt buộc `requireAuth()`, kiểm tra vai trò khớp bước duyệt, ngăn chặn hoàn toàn việc can thiệp trái thẩm quyền.
   - Tại `payment-requests/actions.ts` (`processPaymentApproval`): Kiểm tra cấp độ duyệt (Level 1: Manager, Level 2: Accountant, Level 3: CEO) và cấm người lập tự duyệt hồ sơ của chính mình (`user.id === paymentReq.createdById`).
4. **Triệt Tiêu Hoàn Toàn Admin Fallback trong `finance/actions.ts`:**
   - Xóa bỏ tất cả các dòng `prisma.user.findFirst(...)` và `user?.id ?? admin?.id`.
   - Thêm `requireAuth()` và các guard `hasRole()` / `hasPermission()` chặt chẽ:
     - `recordARPayment`, `recordAPPayment`: Yêu cầu `ACCOUNTANT` hoặc `FIN:WRITE`.
     - `createJournalEntry`, `closeAccountingPeriod`: Yêu cầu `CHIEF_ACCOUNTANT` hoặc `ADMIN`/`CEO`.
     - `createExpense`, `approveExpense`, `rejectExpense`: Kiểm tra thẩm quyền quản lý/kế toán/CEO theo ngưỡng.
     - `writeOffBadDebt`: Yêu cầu quyền phê duyệt cấp cao nhất (`CEO` hoặc `CHIEF_ACCOUNTANT`).
5. **Data Scoping cho Sales Reps:**
   - Trong `quotations/actions.ts`: `getQuotations` tự động áp bộ lọc `{ salesRepId: user.id }` nếu user không phải Admin/Manager/Kế toán. `updateQuotation` và `updateQuotationStatus` chỉ cho phép người tạo hoặc cấp quản lý sửa.
   - Trong `pipeline/actions.ts`: `getOpportunities` tự động áp bộ lọc `{ assignedTo: user.id }` cho Sales.
6. **Xóa Cache Session Tức Thì Khi Sửa Phân Quyền:**
   - Trong `settings/actions.ts` (`updateRolePermissions`), truy vấn tất cả users thuộc `roleId` và gọi `invalidateUserSession(u.email)` để hủy session cache ngay lập tức.
7. **Bổ Sung Module & Phân Quyền Trong `seed-rbac.ts`:**
   - Thêm các module: `HRM`, `PAY`, `PRO`, `SHP`, `POS`.
   - Ánh xạ đầy đủ quyền READ/WRITE/APPROVE cho các Role tương ứng.
8. **Bảo Vệ Các API Routes:**
   - Thêm session guard và role check cho `/api/ai/config`, `/api/ceo-summary`, `/api/import-lyscellars`.

### Bài học
> ⚠️ **RULE 132: (1) Tuyệt đối KHÔNG BAO GIỜ áp dụng mô hình "Admin Fallback" (`user?.id ?? admin.id` hoặc lấy user đầu tiên trong DB) trong Server Actions, đặc biệt là các nghiệp vụ Tài chính - Kế toán - Kho; nếu không có session xác thực, Server Action BẮT BUỘC phải throw UnauthorizedError hoặc trả về `{ success: false, error: 'Chưa đăng nhập' }`; (2) Mọi luồng phê duyệt (Approval Steps) phải được kiểm tra thẩm quyền bước duyệt (`hasRole(user, currentStep.role)` hoặc CEO/Admin) trực tiếp trên Server Action, KHÔNG BAO GIỜ tin cậy client-side hay cho phép người tạo tự duyệt; (3) Mọi Route trong Dashboard phải có Route Guard tương ứng trong Middleware được sắp xếp theo độ dài giảm dần; (4) Khi Admin thay đổi phân quyền (Role/Permissions), BẮT BUỘC phải gọi `invalidateUserSession()` cho toàn bộ tài khoản liên quan để tránh tồn tại kẽ hở phân quyền trong thời gian TTL của cache.**

---

## BUG-133: Lỗi Hiển Thị & Bất Đồng Bộ Phân Quyền (RBAC Consistency Across All Account Groups): Lệch Permission Keys Sidebar vs Middleware, Lộ Giá Vốn & Lãi Gộp Cho Sales, Lộ Định Giá Kho Cho Thủ Kho, Bỏ Quên Quyền Trợ Lý/CBO & Dashboard KPI Không Phù Hợp Vai Trò

**Ngày:** 2026-10-11  
**Severity:** 🔴 High — Rò rỉ dữ liệu tài chính mật (Confidential Margins & Landed Costs) & Đứt gãy điều hướng RBAC đa vai trò (Broken Links / 403 on Navigation)

### Triệu chứng
1. **Lệch Menu Sidebar & 403 Forbidden:**
   - Nhiều tài khoản khi click menu hợp lệ trên thanh điều hướng Sidebar thì bị chặn 403 Forbidden hoặc bị ẩn mất menu dù có quyền trong database:
     - Thủ Kho thấy menu "Tờ Trình" nhưng không có quyền `PRO:READ` -> Bị 403.
     - Sales Rep / Sales Admin / Thủ Kho thấy menu "Check Margin" nhưng không có `MGN:READ` -> Bị 403.
     - Thu Mua thấy menu "Chuyển Kho" nhưng không có `STM:READ` -> Bị 403.
     - Thu Mua và Kế Toán có quyền Đề nghị thanh toán (`PAY:READ`) nhưng bị ẩn menu trên Sidebar.
     - Thủ Kho có quyền xem Lô hàng (`SHP:READ`) nhưng Sidebar ẩn menu "Lô Hàng".
2. **Rò Rỉ Dữ Liệu Giá Vốn & Lãi Gộp (Quotation Margins Leak):**
   - Khi Sales Rep tạo báo giá (`QuotationClient.tsx`), giao diện hiển thị trường Giá vốn (`prod.costPrice`) và Tỷ lệ Lãi gộp (`marginPct`) của từng chai vang, làm lộ bí mật kinh doanh và chính sách chiết khấu của công ty.
3. **Rò Rỉ Định Giá Kho Cho Nhân Viên Kho (Warehouse Valuation Leak):**
   - Màn hình Kho hàng (`WarehouseClient.tsx`) hiển thị tổng giá trị hàng tồn kho (VND) và cột giá vốn nhập kho (`unitLandedCost`) cho cả tài khoản thuần Thủ Kho, đồng thời xuất cả 2 cột giá vốn này vào file Excel/CSV.
4. **Bỏ Quên Vai Trò Trợ Lý (Executive Assistant) & CBO Trong Phê Duyệt:**
   - Các Server Action của Đề nghị thanh toán (`payment-requests/actions.ts`), Check Margin (`margin/page.tsx`), và Dashboard overview chỉ so sánh cứng `r.toUpperCase() === 'CEO'` hoặc `'ADMIN'`, bỏ quên tài khoản `Trợ Lý` và `CBO` (khiến Trợ lý điều hành không thực hiện được chức năng ủy quyền duyệt).
5. **Dashboard Hiển Thị Thẻ Tài Chính Cho Mọi Vai Trò & Sai Lệch Báo Cáo:**
   - Sales Rep và Thủ Kho khi vào Dashboard chính vẫn thấy các thẻ P&L, Dòng tiền ròng, Công nợ AR (thường bị trống hoặc 0đ), trong khi thiếu các KPI tác nghiệp hàng ngày (Đơn chờ xuất, SKU dưới định mức, Doanh số cá nhân).

### Nguyên nhân gốc rễ
1. **Bất đồng bộ giữa Sidebar `permission` và Middleware Route Guards:** Khai báo khóa phân quyền trên Sidebar không khớp với bảng ánh xạ phân quyền `MODULE:ACTION` trong database và `middleware.ts`.
2. **Thiếu Role Guard ở cấp Component & Export Data:** Các thành phần UI nhạy cảm chỉ kiểm tra `prod.costPrice > 0` thay vì kiểm tra quyền của người dùng hiện tại `canSeeMargin` / `canSeeCost`.
3. **So sánh Role Name không chuẩn hóa tiếng Việt:** `user.roles` chứa cả tên tiếng Việt có dấu (`Trợ Lý`, `Kế Toán`) lẫn tên chuẩn hóa (`TRO_LY`, `KE_TOAN`), trong khi code cũ chỉ gọi `.includes(r.toUpperCase())` (dẫn đến `TRỢ LÝ` không khớp với `TRO_LY`).

### Cách khắc phục
1. **Chuẩn hóa Menu Sidebar ([Sidebar.tsx](file:///d:/Lyruou/wine-erp/src/components/layout/Sidebar.tsx)):**
   - Cập nhật đúng các permission keys: `proposals` -> `PRO:READ`, `shipments` -> `SHP:READ`, `margin` -> `MGN:READ`, `transfers` -> `STM:READ`, `returns` -> `RTN:READ`, `payment-requests` -> `PAY:READ`.
   - Kết quả: Đạt 100% `All visible sidebar items are accessible` trên tất cả 11 nhóm tài khoản qua kịch bản kiểm thử giả lập tự động ([audit-rbac-simulation.ts](file:///d:/Lyruou/wine-erp/scratch/audit-rbac-simulation.ts)).
2. **Bảo mật Giá Vốn & Lãi Gộp Báo Giá ([QuotationClient.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/quotations/QuotationClient.tsx)):**
   - Truyền `userRoles` từ server page và định nghĩa `canSeeMargin`. Chỉ CEO, Trợ Lý, Kế Toán, CBO, Sales Manager mới được xem tỷ lệ lãi gộp; ẩn hoàn toàn đối với Sales Reps.
3. **Bảo vệ Dữ liệu Định Giá Kho ([WarehouseClient.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/warehouse/WarehouseClient.tsx)):**
   - Bổ sung `canSeeCost`. Đối với vai trò thuần Thủ Kho: thay thế thẻ tài chính bằng thẻ "Tổng số lô tồn", ẩn cột Giá trị lô trên bảng Desktop, loại bỏ hoàn toàn giá vốn khỏi file CSV tải về.
4. **Đồng bộ Quyền Phê Duyệt Trợ Lý & CBO ([payment-requests/actions.ts](file:///d:/Lyruou/wine-erp/src/app/dashboard/payment-requests/actions.ts), [margin/page.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/margin/page.tsx)):**
   - Sử dụng `hasRole(user, 'CEO', 'ADMIN', 'TRO_LY', 'Trợ Lý')` và `hasRole(user, 'SALES_MGR', 'Sales Manager', 'SALES_MANAGER', 'CBO')`.
   - Cập nhật helper `hasRole` trong [session.ts](file:///d:/Lyruou/wine-erp/src/lib/session.ts) chấp nhận `SessionUser | null | undefined` một cách an toàn.
5. **Dashboard Layer 1-4 Role-Aware ([CeoOverviewContent.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/CeoOverviewContent.tsx)):**
   - Tùy biến KPI cards theo vai trò (`isWarehouseOnly`, `isSalesOnly`, `canSeeFinancials`), bao bọc AR Aging và Hub phê duyệt bằng các guard `canSeeArAging` và `canSeePendingApprovals`.
   - Loại bỏ toàn bộ biểu tượng cảm xúc (emoji) theo quy định chuẩn P0 Anti-emoji.

### Bài học
> ⚠️ **RULE 133: (1) Mọi thuộc tính nhạy cảm về tài chính (giá vốn `costPrice`, biên lãi gộp `marginPct`, đơn giá nhập kho `unitLandedCost`, định giá kho VND) BẮT BUỘC phải được bảo vệ kép: vừa lọc ở giao diện UI (`canSeeMargin`, `canSeeCost`) vừa phải lọc trong các hàm Export (Excel/CSV/PDF) để tránh rò rỉ dữ liệu mật cho nhân viên cấp thực thi; (2) Menu Sidebar và Route Guards trong Middleware PHẢI dùng chung một bảng danh mục Permission Key duy nhất (`MODULE:ACTION`); TUYỆT ĐỐI không khai báo menu mà không có permission tương ứng; (3) Mọi so sánh vai trò người dùng trong hệ thống có hỗ trợ tiếng Việt BẮT BUỘC phải dùng helper `hasRole()` đã được tích hợp bộ chuẩn hóa (Normalization & Aliases Map) để nhận diện đầy đủ cả `Trợ Lý`, `TRO_LY`, `Kế Toán`, `KE_TOAN`.**

---

## BUG-134: Lỗi Giao Diện Tab & Trải Nghiệm Mobile Viewport Màn Hình Quản Lý Tem Rượu (/dashboard/stamps) — Thanh Cuộn Ngang Thừa, Vỡ Gạch Chân Tab & Bổ Sung Phân Tem Tự Động Theo Đơn PO Nhận Về

### Bối cảnh
Người dùng truy cập màn hình Quản Lý Tem Rượu (`/dashboard/stamps`) trên thiết bị di động (Chrome Android). Giao diện gặp các lỗi hiển thị:
1. Thanh điều hướng Tab (`overflow-x-auto`) bị hiển thị thanh cuộn ngang (scrollbar) thô kệch bên dưới gạch chân tab do thiếu CSS ẩn scrollbar chuẩn WebKit.
2. Đường gạch chân tab active cyan bị tách rời với đường viền đáy của container bởi padding `pb-0.5`, tạo thành 2 đường kẻ song song lệch nhau.
3. Tiêu đề trang quá to và lặp lại với thanh Header của hệ thống, chiếm dụng quá nhiều chiều cao màn hình. 3 thẻ KPI quá cao làm đẩy toàn bộ nội dung dữ liệu ra khỏi tầm nhìn màn hình đầu tiên.
4. Thiếu chức năng phân tem cho đơn hàng PO nhận về, cần phân chia dải số seri (số đầu và số cuối) tự động nối tiếp cho từng sản phẩm trong đơn PO.

### Nguyên nhân gốc rễ
1. CSS thiếu class `.no-scrollbar` đầy đủ (`-ms-overflow-style: none; scrollbar-width: none;` và `::-webkit-scrollbar { display: none; }`), dẫn đến việc trình duyệt nhân WebKit/Blink trên mobile tự động vẽ thumb cuộn ngang.
2. Nút tab dùng inline style `borderBottom: 2px solid #0891B2` trong khi container cha có `pb-0.5` và `border-b border-lys-border`, làm cho đường viền của nút không nằm đè lên đường viền của container (`-mb-px`).
3. Thiếu server action và modal chuyên biệt để bóc tách sản phẩm từ PO/Phiếu nhập kho `GoodsReceipt`, tính toán dải số seri nối tiếp liên tục và ghi nhận atomic transaction vào `WineStampUsage`.

### Giải pháp
1. **Bổ sung Utility .no-scrollbar ([globals.css](file:///d:/Lyruou/wine-erp/src/app/globals.css)):**
   - Định nghĩa `.no-scrollbar` chuẩn đa trình duyệt (hỗ trợ cả WebKit display none và chuẩn CSS scrollbar-width: none).
2. **Chuẩn hóa Giao diện Tab & Mobile Header ([StampsClient.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/stamps/StampsClient.tsx)):**
   - Thiết kế lại Tab Bar với `-mb-px border-b-2`, gạch chân active dính liền đường viền container, không còn đường kẻ đôi.
   - Header thu gọn trên mobile, responsive actions với nút bấm phân tem PO nổi bật.
   - Thẻ KPI compact, tối ưu hóa chiều cao, số liệu font-mono dễ đọc.
3. **Phân Bổ Tem Đơn PO Tự Động ([actions.ts](file:///d:/Lyruou/wine-erp/src/app/dashboard/stamps/actions.ts), [StampsClient.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/stamps/StampsClient.tsx)):**
   - Thêm `getReceivedPOsForStamps()`: Lấy PO trạng thái `RECEIVED`/`PARTIALLY_RECEIVED` kèm chi tiết sản phẩm, nồng độ cồn ABV và số lượng nhận từ `GoodsReceipt`.
   - Thuật toán `calculateContiguousSerials`: Nhập số đầu của PO, tự động chia dải số seri (Số đầu → Số cuối) liên tục cho từng sản phẩm theo số lượng chai, cho phép chỉnh sửa tay linh hoạt.
   - Thêm `allocateStampsToPO()`: Ghi nhận giao dịch nguyên tử, khấu trừ tồn tem, sinh nhật ký `WineStampUsage` cho từng dòng sản phẩm.
   - Tab "Phân Tem Cho PO": Quản lý danh sách PO đã phân tem và mở rộng Accordion xem chi tiết số đầu - số cuối của từng mặt hàng.

### Bài học
> ⚠️ **RULE 134: Mọi thanh Tab ngang có tính năng cuộn trên thiết bị di động (`overflow-x-auto`) BẮT BUỘC phải áp dụng class `.no-scrollbar` (bao gồm cả `::-webkit-scrollbar { display: none; }` và `scrollbar-width: none`), đồng thời gạch chân tab active PHẢI sử dụng class âm đáy `-mb-px` để nằm đè hoàn toàn lên đường border đáy của thanh tab, tránh phát sinh lỗi hiển thị 2 vạch kẻ song song hoặc vệt scrollbar chắn ngang.**

---

## BUG-135: Lỗi Tải Báo Cáo Tồn Kho & Nhịp Độ Bán Hàng Trên Vercel Production — "use server" Export Object, dbPool.end() BeforeExit & Chuyển Sang Server Component Pre-load + API Route

### Bối cảnh
Người dùng truy cập màn hình Báo cáo Tồn kho & Nhịp độ bán hàng (`/dashboard/reports`) trên môi trường production Vercel (`lyscellars.io.vn`). Màn hình xuất hiện thông báo lỗi màu đỏ:
`An error occurred in the Server Components render. The specific message is omitted in production builds to avoid leaking sensitive details. A digest property is included on this error instance which may provide additional details about the nature of the error.` và thân bảng dữ liệu không hiển thị.

### Nguyên nhân gốc rễ
1. **Lỗi `export const` dạng Object trong file `'use server'` (Next.js Turbopack):**
   - File `actions-stock-velocity.ts` bắt đầu bằng `'use server'`, nhưng lại xuất các hằng số mảng/object (`export const CANONICAL_PRODUCERS`, `export const EXCEL_PRODUCER_MAP`, `export const EXCEL_SKU_NOTES`, `export const EXCEL_INCOMING_FALLBACK`).
   - Trong Turbopack / Next.js 16, file `'use server'` chỉ được phép export `async function`. Việc export object gây lỗi biên dịch/runtime: `Error: A "use server" file can only export async functions, found object`, dẫn đến Server Action bị Next.js che giấu thành unhandled Server Component render exception ở môi trường production.
2. **Hủy Pool Trước Hạn Do Hook `beforeExit` ([db.ts](file:///d:/Lyruou/wine-erp/src/lib/db.ts)):**
   - Hook `process.once('beforeExit', cleanup)` gọi `dbPool.end()`. Trong môi trường Node.js Serverless (Vercel Lambda), sự kiện `beforeExit` được phát ra mỗi khi event loop rỗng sau khi xử lý xong request đầu tiên.
   - Khi container Lambda chuyển sang trạng thái đóng băng (idle freeze) rồi thức dậy (warm start), `globalForPrisma.prisma` tái sử dụng pool đã bị kết thúc, dẫn đến mọi câu truy vấn sau đó đều bị sập.
3. **Gọi Server Action Trong `useEffect` (Client Component Anti-pattern):**
   - Client Component gọi Server Action qua `useEffect` khi mount dễ gặp lỗi mismatch hash Server Action manifest khi vừa deploy bản mới hoặc network timeout.

### Giải pháp
1. **Loại Bỏ Hoàn Toàn `export` Khỏi Các Hằng Số Trong File `'use server'` ([actions-stock-velocity.ts](file:///d:/Lyruou/wine-erp/src/app/dashboard/reports/actions-stock-velocity.ts)):**
   - Chuyển `export const CANONICAL_PRODUCERS`, `EXCEL_PRODUCER_MAP`, `EXCEL_SKU_NOTES`, `EXCEL_INCOMING_FALLBACK` thành biến hằng nội bộ file `const`.
2. **Xóa Bỏ `beforeExit` Pool Termination ([db.ts](file:///d:/Lyruou/wine-erp/src/lib/db.ts)):**
   - Xóa bỏ `process.once('beforeExit', cleanup)`. Chỉ giữ lại `SIGTERM` và `SIGINT` khi container thực sự bị tiêu hủy. Cấu hình `allowExitOnIdle: true` đã đủ để Node.js tự giải phóng khi không còn tác vụ mà không làm chết pool.
   - Mở rộng retry trong `withRetry` cho lỗi `Connection terminated` và `connection ended`.
3. **Pre-load Dữ Liệu Tại Server Component & Xây Dựng API Route Chuẩn ([page.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/reports/page.tsx), [route.ts](file:///d:/Lyruou/wine-erp/src/app/api/reports/stock-velocity/route.ts)):**
   - Trong `ReportsPage()` (`page.tsx`), gọi nạp trước `getStockVelocityReport({ cycleMonths: 6 })` và truyền qua prop `initialVelocityReport`. Màn hình Tồn Kho & Nhịp Độ Bán hiển thị tức thì (0ms, không cần chờ loading spinner).
   - Tạo Route Handler GET `/api/reports/stock-velocity?cycleMonths=...` có xác thực quyền `RPT:READ`. Khi người dùng đổi bộ lọc chu kỳ (3T/12T) hoặc nạp lại Excel, client gọi API route chuẩn HTTP thay vì phụ thuộc Server Action hash.
4. **Phòng Vệ Ép Kiểu Toàn Diện Trên Giao Diện ([StockVelocityReport.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/reports/StockVelocityReport.tsx)):**
   - Áp dụng nullish coalescing `(val ?? 0).toLocaleString('vi-VN')` trên tất cả các cột tổng con (`subtotalStock`, `subtotalTT`, `subtotalGVM`, `subtotalAvgSales`) và tổng cộng (`grandTotals`).

### Bài học
> ⚠️ **RULE 135: (1) Trong Next.js 16 / Turbopack, file có chỉ thị `'use server'` TUYỆT ĐỐI CHỈ export các `async function`; KHÔNG export object, array hoặc hằng số tĩnh (vi phạm sẽ phát sinh lỗi ngầm `A "use server" file can only export async functions, found object` khiến toàn bộ action bị sập); (2) Trong môi trường Serverless, TUYỆT ĐỐI KHÔNG lắng nghe sự kiện `beforeExit` để gọi `dbPool.end()`, vì `beforeExit` kích hoạt sau mỗi lần event loop rỗng, làm phá hủy pool trước khi warm start request tiếp theo đến; (3) Với các báo cáo dữ liệu lớn, luôn ưu tiên pre-load ngay tại Server Component (`page.tsx`) kết hợp với API Route GET (`/api/...`) thay vì gọi Server Action trong client `useEffect` để tránh lỗi mismatch hash bản build.**

---

## BUG-136: Build Fail Trên Vercel — Non-Async Function & Object/Type Exports Trong File 'use server' (Turbopack Server Actions)

### Bối cảnh
Khi triển khai ứng dụng lên môi trường Vercel Production sau khi tích hợp Cloudflare R2 cho Tasting Notes & Media Sản phẩm, quá trình build bằng Turbopack (`next build`) bị thất bại ngay tại giai đoạn "Creating an optimized production build":
```
Error: Turbopack build failed with 1 errors:
./wine-erp/src/lib/storage-r2.ts:317:17
Ecmascript file had an error
  315 |  * Otherwise returns the internal API route /api/r2-file/... which securely redirects to presigned GET.
  316 |  */
> 317 | export function getProductAssetUrl(storagePath: string): string {
      |                 ^^^^^^^^^^^^^^^^^^
Server Actions must be async functions.
```
Đồng thời tại phân hệ SOP (`src/app/dashboard/sop/actions.ts`), xuất hiện cảnh báo/lỗi biên dịch do file `'use server'` xuất các hằng số cấu hình đối tượng (`export const PROCESS_GROUPS_META`) và re-export types (`export type { ProcessMarkdownDoc }`).

### Nguyên nhân gốc rễ
1. **Quy tắc bắt buộc Server Actions của Next.js 16 (Turbopack):**
   - File `src/lib/storage-r2.ts` có chỉ thị `'use server'` ở dòng 1 nhằm cho phép các hàm như `uploadProductAsset`, `uploadBufferToR2`, `deleteProductAsset` hoạt động như Server Actions an toàn khi upload file.
   - Tuy nhiên, hàm helper `getProductAssetUrl` được khai báo dưới dạng function đồng bộ (`export function getProductAssetUrl(storagePath: string): string`). Turbopack quét toàn bộ các named export trong file có `'use server'` và cưỡng chế kiểm tra: nếu không có từ khóa `async`, trình biên dịch sẽ chặn đứng tiến trình build với lỗi `Server Actions must be async functions`.
2. **Xuất hằng số (Object) và Type trong file Server Actions ([sop/actions.ts](file:///d:/Lyruou/wine-erp/src/app/dashboard/sop/actions.ts)):**
   - File `sop/actions.ts` khai báo `'use server'` nhưng lại `export const PROCESS_GROUPS_META` và `export type { ProcessMarkdownDoc }`.
   - Turbopack chỉ cho phép export `async function` từ boundary `'use server'`. Bất kỳ export object hay kiểu dữ liệu nào cũng vi phạm ranh giới RPC của React Server Actions.

### Giải pháp
1. **Chuyển `getProductAssetUrl` Thành Helper Nội Bộ ([storage-r2.ts](file:///d:/Lyruou/wine-erp/src/lib/storage-r2.ts)):**
   - Bỏ từ khóa `export` khỏi `function getProductAssetUrl(storagePath: string): string`. Hàm này chỉ phục vụ tính toán URL nội bộ bên trong `storage-r2.ts` để gán vào kết quả trả về của các Server Actions async (`uploadProductAsset`, `uploadBufferToR2`).
   - Các Server Component bên ngoài nếu cần truy cập file trực tiếp sử dụng đường dẫn Route Handler vĩnh viễn `/api/r2-file/[...path]`.
2. **Tách Biệt Constants & Types Khỏi Server Actions ([sop/constants.ts](file:///d:/Lyruou/wine-erp/src/app/dashboard/sop/constants.ts)):**
   - Tạo file độc lập `wine-erp/src/app/dashboard/sop/constants.ts` (không chứa `'use server'`), chuyển toàn bộ `PROCESS_GROUPS_META` và interface `ProcessMarkdownDoc` sang file này.
   - Cập nhật [actions.ts](file:///d:/Lyruou/wine-erp/src/app/dashboard/sop/actions.ts) và [SopCatalogClient.tsx](file:///d:/Lyruou/wine-erp/src/app/dashboard/sop/SopCatalogClient.tsx) import trực tiếp từ `constants.ts`.
3. **Kiểm Tra Xác Minh Toàn Diện:**
   - Chạy lệnh build cục bộ `npm run build` trên Turbopack: Toàn bộ 71/71 static pages biên dịch thành công 100%, không còn bất kỳ lỗi nào liên quan đến Server Actions.

### Bài học
> ⚠️ **RULE 136: Trong kiến trúc Next.js App Router (Turbopack / Next.js 16+), BẤT KỲ file nào có chỉ thị `'use server'` ở đầu file (hoặc được import bởi Server Actions) TUYỆT ĐỐI CHỈ được export `async function`. KHÔNG ĐƯỢC export function đồng bộ (`sync function`), KHÔNG export hằng số (`const/object/array`), và KHÔNG export kiểu dữ liệu (`export type`). Mọi constants, helpers dùng chung hoặc types BẮT BUỘC phải được tách sang file riêng biệt (ví dụ: `constants.ts`, `types.ts`, `helpers.ts`) KHÔNG có chỉ thị `'use server'`.**

---

## BUG-137: Audit Toàn Diện UI/UX Toàn Hệ Thống — Skeleton Trắng-Trên-Trắng, Thiếu Header Title, Native Alert/Confirm, Class Dark Mode & Độ Tương Phản WCAG AA

**Ngày:** 2026-10-14
**Severity:** 🟠 Medium — Trải nghiệm người dùng (UI/UX), tính đồng nhất Design System & Accessibility

### Triệu chứng
Qua đợt kiểm tra chuyên sâu toàn bộ 38 routes và tất cả components trong `wine-erp/src`, phát hiện 7 nhóm lỗi UI/UX hệ thống:
1. **Skeleton Loading vô hình (Trắng-trên-Trắng):** Khi chuyển trang giữa 34+ phân hệ dùng chung `(subpage-loading).tsx`, `DashboardShell.tsx` (`PageSkeleton`), `ModuleLoading.tsx`, `dashboard/loading.tsx`, `reconciliation/loading.tsx`, `shipments/loading.tsx`, và `sop/loading.tsx`, các thanh skeleton có `background: '#FFFFFF'` nằm trên thẻ card cũng có `background: '#FFFFFF'`, khiến người dùng chỉ thấy khung trắng rỗng thay vì hiệu ứng shimmer loading. Ngoài ra, `dashboard/loading.tsx` dùng `Math.random()` trong render gây nguy cơ hydration mismatch, và 3 route mới (`hr`, `margin`, `sales/visits`) thiếu file `loading.tsx`.
2. **Header hiển thị sai tiêu đề phân hệ:** Khi truy cập `/dashboard/hr`, `/dashboard/sop`, `/dashboard/pipeline`, hoặc `/dashboard/settings/telegram`, thanh `Header.tsx` hiển thị cứng tiêu đề `"Tổng quan Hệ thống"` thay vì tên phân hệ tương ứng.
3. **Còn sót hộp thoại `window.confirm()` & `window.alert()` mặc định của trình duyệt:**
   - 3 vị trí gọi `confirm()` thô sơ trong `BankReconciliationTab.tsx` và `PaymentRequestsClient.tsx` (1 vị trí gọi `useConfirmDialog` nhưng quên render `{dialog}` trong JSX).
   - 46 vị trí gọi `alert()` đồng bộ làm chặn luồng giao diện tại 9 file (`ExcelImportDialog`, `ChannelMappingTab`, `CustomerRulesTab`, `ProposalsClient`, `CustomersClient`, `MobileLocationCounter`, `StockCountTableModal`, `StockCountClient`, `QuotationPublicView`).
4. **Rò rỉ 243 class `dark:*` và 87 class bo góc quá đà (`rounded-xl`/`2xl`/`3xl`):** Phân hệ SOP (`SopCatalogClient`, `SopEditModal`, `SopPortalView`, `MarkdownViewer`) được viết sau đợt codemod Light Mode nên chứa 243 class `dark:*` và `rounded-xl/2xl`.
5. **Độ tương phản nút bấm chính chưa đạt chuẩn WCAG AA & lỗi màu chữ nút Duyệt:**
   - Nút chính dùng `bg-[#0891B2] text-white` chỉ đạt tỷ lệ tương phản `3.7:1` (thấp hơn ngưỡng chuẩn WCAG AA `4.5:1` cho chữ thường).
   - Trong `ProposalsClient.tsx`, nút "Duyệt" có nền xanh đậm `#15803D` nhưng lại gán chữ màu tối `#0F172A` khiến chữ khó đọc.
6. **Còn sót màu tím (`text-purple-600`) và mã màu Dark Mode cũ (`#87CBB9`):** Vi phạm quy tắc Purple Ban trong `SupplierDetailDrawer.tsx` và còn sót mã màu mint tối `#87CBB9` trong dữ liệu biểu đồ (`dashboard/actions.ts`, `crm/actions.ts`).
7. **Ký tự Unicode `✕` làm nút đóng Modal:** Trong `StampsClient.tsx`, 3 nút đóng modal dùng ký tự văn bản `✕` thay vì icon SVG `<X />` của `lucide-react` và thiếu `aria-label`.

### Nguyên nhân gốc rễ
- **Codemod tự động đổi màu mù ngữ cảnh:** Script codemod chuyển từ Dark sang Light trước đây đã thay thế hàng loạt cả màu nền card (`#1B2E3D` → `#FFFFFF`) lẫn màu thanh skeleton bên trong (`#142433` → `#FFFFFF`), biến các thanh skeleton thành trắng trên nền trắng.
- **Thiếu đồng bộ checklist khi thêm module mới:** Các module mới (`hr`, `sop`, `margin`, `sales/visits`) được bổ sung nhưng quên đăng ký route title trong `getHeaderTitle()` của `Header.tsx` và quên tạo `loading.tsx`.
- **Thói quen dùng `alert()` nhanh khi xử lý lỗi form/upload:** Một số modal/drawer sử dụng `alert()` thay vì hệ thống thông báo `toast` (`sonner`) đã có sẵn ở `RootLayout`.

### Cách fix
1. **Phục hồi toàn bộ Skeleton Loading & chống Hydration Mismatch:**
   - Đổi màu các khối/thanh skeleton bên trong card trắng sang bảng màu xám sáng chuẩn Light Mode (`#E2E8F0` cho tiêu đề/khối chính, `#F1F5F9` cho dòng phụ/ô dữ liệu) trên tất cả 7 file skeleton trung tâm.
   - Thay `Math.random()` trong `dashboard/loading.tsx` bằng mảng chiều cao xác định `[45, 70, 55, 85, ...]`.
   - Tạo đầy đủ `loading.tsx` cho `/dashboard/hr`, `/dashboard/margin`, và `/dashboard/sales/visits`.
2. **Cập nhật `getHeaderTitle()` (`Header.tsx`):** Bổ sung ánh xạ chính xác cho `/dashboard/sop` (`"Quy Trình Doanh Nghiệp (SOP)"`), `/dashboard/hr` (`"Nhân Sự & Hồ Sơ (HR)"`), `/dashboard/pipeline` (`"Pipeline Doanh Số"`), và `/dashboard/settings/telegram` (`"Cấu Hình Telegram Bot"`).
3. **Chuẩn hóa 100% Dialog & Toast:**
   - Thay thế 3 lệnh `confirm()` trong `BankReconciliationTab.tsx` và `PaymentRequestsClient.tsx` bằng `useConfirmDialog()` và gắn `{dialog}` vào cây JSX.
   - Thay thế toàn bộ 46 lệnh `alert()` trên 9 file bằng `toast.error()`, `toast.warning()`, `toast.success()`, `toast.info()` từ `sonner`.
4. **Chuẩn hóa Design System & WCAG AA trên 37 files:**
   - Xóa toàn bộ 243 class `dark:*` và chuyển toàn bộ 87 vị trí `rounded-xl/2xl/3xl` sang `rounded-lg` (8px).
   - Nâng cấp màu nền nút chính với chữ trắng từ `bg-[#0891B2]` lên `bg-[#0E7490]` (tương phản `5.36:1` — đạt chuẩn WCAG AA) và sửa màu chữ nút Duyệt trong `ProposalsClient.tsx` thành `#FFFFFF`.
   - Đổi `text-purple-600` sang `text-[#0891B2]` trong `SupplierDetailDrawer.tsx`, đổi `#87CBB9` sang `#0891B2` trong `actions.ts`, và thay ký tự `✕` bằng `<X size={18} />` kèm `aria-label="Đóng"` trong `StampsClient.tsx`.

### Bài học
> ⚠️ **RULE 137: (1) Mọi route trong `/dashboard/*` khi tạo mới BẮT BUỘC phải có file `loading.tsx` (dùng màu skeleton `#E2E8F0` / `#F1F5F9` trên nền card `#FFFFFF`, tuyệt đối không dùng `#FFFFFF` trên `#FFFFFF` hoặc `Math.random()` trong SSR render) VÀ phải đăng ký tiêu đề trong `getHeaderTitle()` tại `Header.tsx`; (2) TUYỆT ĐỐI CẤM sử dụng `window.alert()` và `window.confirm()` — luôn dùng `toast` (`sonner`) cho thông báo và `useConfirmDialog()` (nhớ render `{dialog}` trong JSX) cho xác nhận thao tác; (3) Mọi nút bấm chữ trắng (`text-white`) trên nền Cyan phải dùng `#0E7490` (`--lys-teal-strong`) thay vì `#0891B2` để đảm bảo tỷ lệ tương phản chuẩn WCAG AA ($\ge 4.5:1$).**

---

## BUG-138: Kiểm Kê Kho Di Động (Mobile Stock Count) — Lệch Index Khi Đổi Tab, Modulo Nhảy Số Khi Gõ Chai Lẻ, Rò Rỉ Blind Count & Chèn Mã Bổ Sung Chưa Refresh

**Ngày:** 2026-10-14
**Severity:** 🔴 High — Nghiệp vụ Kiểm kê kho & trải nghiệm đếm trên điện thoại (`MobileLocationCounter`)

### Triệu chứng
1. **Nhảy sai sản phẩm khi chạm từ Danh sách (`LIST`) sang Đếm từng mã (`FOCUS`):** Khi đang chọn bộ lọc `Chưa đếm` hoặc `Lệch` ở tab `Danh sách` rồi bấm vào 1 dòng bất kỳ, màn hình `Đếm từng mã` mở ra sản phẩm khác do dùng chung mảng `filteredLines` và `idx` bị tính lại khi đóng bộ lọc.
2. **Gõ số nhiều chữ số ở ô `Chai lẻ` bị tự nhảy sang `Số thùng` giữa chừng:** Ô `Chai lẻ` tính ngược `Math.floor(val / upc)` và `val % upc` ngay trên `onChange`, khiến nhân viên định gõ `12` chai lẻ (thùng 6 chai) vừa gõ phím `1` rồi `2` đã bị đẩy thành `2 thùng + 0 chai lẻ`.
3. **Rò rỉ thông tin tồn sổ sách trong chế độ Kiểm kê mù (`isBlind = true`):**
   - Thẻ kệ ở màn hình `Sơ đồ kệ` vẫn hiện badge `Có lệch`.
   - Tab `Danh sách` vẫn cho lọc theo `Khớp` và `Lệch`.
   - Khung nhập Nguyên nhân & Ghi chú (`notes`) chỉ mở khi `variance !== 0` (vừa tiết lộ mã bị lệch, vừa chặn nhân viên ghi chú/chụp ảnh ở chế độ mù).
   - Bấm `Chốt & Tổng kết kệ` khi đang chọn `Tất cả vị trí (ALL)` trả về `0 mã` do query `where: { locationCode: 'ALL' }`, và modal tổng kết lộ nguyên danh sách khớp/lệch ngay cả khi `isBlind = true`.
4. **Thêm mã bổ sung (`AddUnlistedModal`) không hiện ngay trên điện thoại:** `onRefreshed` tại `StockCountClient.tsx` chỉ tải lại danh sách phiên bên ngoài mà không cập nhật `mobileViewDetail`, khiến mã vừa chèn không xuất hiện cho đến khi đóng mở lại phiên.
5. **Mất dữ liệu nháp khi bấm chuyển mã nhanh:** Nếu nhân viên bấm `+/-` hoặc gõ số nhưng quên bấm `Lưu` mà bấm ngay `Mã sau` / `Chưa đếm` / đổi tab, số vừa nhập bị mất.

### Nguyên nhân gốc rễ
- Dùng chung 1 biến `filteredLines` cho cả điều hướng tuần tự (`FOCUS`) và danh sách lọc trạng thái (`LIST`).
- Tính `cases` và `loose` trực tiếp bằng phép chia lấy dư (`% upc`) từ `currentTotalQty` trên mỗi ký tự `onChange`.
- Chưa tách bạch điều kiện hiển thị `isBlind` tại các badge phụ trợ (Zone card, List filter tabs, Zone report modal, Notes panel).
- `StockCountClient.tsx` truyền `onRefreshed={reloadSessions}` vào `MobileLocationCounter` mà thiếu bước `getStockCountDetail(mobileViewDetail.id)` để làm mới state chi tiết đang mở.

### Cách fix
1. **Tách biệt `focusLines` và `listLines` + định vị theo `line.id` (`openLineInFocus`):** Giữ `focusLines` cố định theo kệ/tìm kiếm/phân công và điều hướng chính xác tới `lineId` khi chọn từ `LIST` hoặc `ZoneReportModal`.
2. **Tách state độc lập `casesInput` và `looseInput`:** Cho phép nhân viên gõ tự do số thùng hoặc số chai lẻ nhiều chữ số mà không bị modulo nhảy ô giữa chừng; cộng dồn chính xác `cases * upc + loose` thời gian thực.
3. **Khóa chặt Kiểm kê mù (`isBlind`) & hỗ trợ `completeZoneCount('ALL')`:**
   - Ẩn hoàn toàn badge `Có lệch` trên thẻ kệ và ẩn thống kê `Khớp/Lệch` trên `ZoneReportModal` khi `isBlind = true`.
   - Đổi tab lọc `Khớp / Lệch` thành `Đã đếm` khi `isBlind = true`.
   - Cho phép bấm nút `Ghi chú / Lý do` để chọn nguyên nhân, ghi chú và chụp ảnh bằng chứng bất kỳ lúc nào mà không lộ `variance`.
   - Cập nhật `completeZoneCount` trong `stock-count/actions.ts` xử lý `zoneName === 'ALL'` (tổng kết toàn bộ kho).
4. **Đồng bộ tức thì `AddUnlistedModal` & Auto-save khi điều hướng:**
   - Cập nhật `onRefreshed` trong `StockCountClient.tsx` gọi `getStockCountDetail` để cập nhật `mobileViewDetail` ngay lập tức và nhảy thẳng tới dòng vừa thêm.
   - Tự động ánh xạ `locationId` theo `warehouseId`, tự chuyển phiên `DRAFT` sang `IN_PROGRESS` khi thêm mã bổ sung, và khóa chỉ đọc (`isLockedStatus`) khi phiên đã `APPROVED`/`CANCELLED`.
   - Bổ sung `autoSaveDirtyLine` tự động lưu ngầm dòng đã chỉnh sửa (`dirtyLineIdsRef`) khi chuyển mã hoặc đổi tab, kèm bộ lọc `Của tôi` (`currentUserId`) và thu gọn Header mobile còn 2 hàng.

### Bài học
> ⚠️ **RULE 138: (1) Trong giao diện kiểm đếm di động có quy đổi đơn vị kép (Thùng + Chai lẻ), BẮT BUỘC giữ state hiển thị riêng cho từng ô nhập (`casesInput`, `looseInput`) khi người dùng đang gõ phím — tuyệt đối không chạy phép chia lấy dư (`% unitsPerCase`) ngay trong `onChange` làm nhảy số giữa chừng; (2) Khi phiên kiểm kê bật chế độ Kiểm kê mù (`isBlind = true`), phải ẩn triệt để mọi chỉ báo gián tiếp có thể suy luận ra `qtySystem` (bao gồm badge `Có lệch` trên kệ, bộ lọc `Khớp/Lệch`, điều kiện mở ô ghi chú `variance !== 0`, và bảng tổng kết chênh lệch khu vực).**













---

## BUG-139: Số Lượng Khách Hàng Con (`childrenCount`) Bị Thừa Do Bản Ghi Phụ `*-CHUNG` & Xung Đột Giữa Ô Tìm Kiếm Với Bộ Lọc Khách Hàng Cha

**Ngày:** 2026-10-17
**Severity:** 🟡 High — Toàn vẹn dữ liệu phân cấp Khách hàng Cha–Con & trải nghiệm lọc (`CustomersClient.tsx`, `customers/actions.ts`)

### Triệu chứng
1. Trên màn hình Quản lý Khách hàng (`/dashboard/customers`), khi gõ tìm kiếm mã Công ty Mẹ `HR10064` (`CÔNG TY TNHH THƯƠNG MẠI MINH ĐĂNG CONNECT`) đồng thời chọn lọc theo Khách hàng Cha `[HR10064]`, thẻ huy hiệu trên dòng Công ty Mẹ hiển thị **`5 KH con`**, nhưng danh sách trên bảng chỉ hiển thị **4 khách hàng con** (`HR10064-01`, `HR10064-02`, `HR10064-03`, `HR10064-04`).
2. Các công ty mẹ khác như `HR10091`, `HR10104`, `HR-AMTHUC` cũng bị cộng thêm 1 khách hàng con ảo có mã hậu tố `-CHUNG` (`HR-MINH-CHUNG`, `HR-FOODS-CHUNG`, `HR-FBINTERN-CHUNG`, `HR-AMTHUC-CHUNG`) với 0 đơn hàng.

### Nguyên nhân gốc rễ
1. **Dữ liệu lịch sử (`*-CHUNG`)**: Trong quá trình chuẩn hóa phân cấp Cha–Con trước đây, một số bản ghi đại diện chung mang mã `HR-*-CHUNG` (tên chứa `(Chung)`, 0 đơn hàng) chưa được soft-delete, làm `childrenCount` của Công ty Mẹ bị cộng dồn thêm 1.
2. **Logic tìm kiếm & lọc nhanh (`getCustomers` & `CustomersClient.tsx`)**:
   - Trong `getCustomers`, điều kiện `search` chỉ tìm trên `code`/`name` của bản ghi hiện tại mà không tìm trên `parent.code` / `parent.name`. Khi người dùng gõ `HR10064` vào ô tìm kiếm, các khách hàng con có mã không bắt đầu bằng `HR10064` bị ẩn khỏi kết quả bảng trong khi badge `childrenCount` của Công ty Mẹ vẫn đếm tổng số con.
   - Khi người dùng bấm trực tiếp vào badge `X KH con` hoặc `Thuộc KH Cha`, `search` và `hierarchyFilter` cũ không được xóa tự động, gây giao thoa điều kiện lọc.

### Cách fix
1. **Làm sạch dữ liệu (`Customer`)**: Soft-delete (`deletedAt = now()`, `status = 'INACTIVE'`) toàn bộ các bản ghi con dư thừa `*-CHUNG` không phát sinh đơn hàng (`HR-MINH-CHUNG`, `HR-FOODS-CHUNG`, `HR-FBINTERN-CHUNG`, `HR-AMTHUC-CHUNG`). `HR10064` hiện hiển thị chính xác **4 KH con**.
2. **Nâng cấp truy vấn `getCustomers` (`customers/actions.ts`)**: Bổ sung điều kiện khớp `parent.code` và `parent.name` vào bộ lọc `search`, đảm bảo khi gõ mã Công ty Mẹ vào ô tìm kiếm sẽ trả về đầy đủ cả Công ty Mẹ lẫn toàn bộ chi nhánh/nhà hàng con trực thuộc (kể cả khi mã con khác tiền tố).
3. **Đồng bộ Quick-Filter (`CustomersClient.tsx`)**: Khi bấm vào badge `X KH con` hoặc `Thuộc KH Cha`, tự động reset `search` và `hierarchyFilter` để hiển thị trọn vẹn danh sách khách hàng con của Công ty Mẹ đó.

### Bài học
> ⚠️ **RULE 139: (1) Trong mô hình phân cấp Khách hàng Cha–Con (`COMPANY` -> `RESTAURANT`), tuyệt đối không duy trì các bản ghi con giả lập dạng `*-CHUNG` (`(Chung)`) không phát sinh giao dịch làm sai lệch `childrenCount`; (2) Bộ lọc `search` khách hàng BẮT BUỘC phải bao gồm cả `parent.code` và `parent.name`, đồng thời thao tác bấm quick-filter `X KH con` phải xóa từ khóa `search` cũ để số lượng hiển thị trên bảng luôn khớp 100% với số lượng trên badge.**

---

## BUG-140: Mục Tài Liệu Tasting Note Bị Ẩn Sau Khi Tải Chi Tiết Sản Phẩm & Lỗi Chặn `X-Frame-Options: DENY` Khi Xem Trực Tiếp PDF

**Ngày:** 2026-10-17
**Severity:** 🔴 High — Trải nghiệm xem hồ sơ sản phẩm (`ProductDetailDrawer.tsx`, `ProductDrawer.tsx`, `products/actions.ts`, `api/r2-file/[...path]/route.ts`, `next.config.ts`)

### Triệu chứng
1. Trên màn hình Danh mục Sản phẩm (`/dashboard/products`), khi mở Drawer xem chi tiết sản phẩm (`ProductDetailDrawer.tsx`) hoặc Drawer chỉnh sửa sản phẩm (`ProductDrawer.tsx`), mục **"Tài Liệu & Đường Link" (`Xem Tasting Note`)** chỉ thoáng hiện (hoặc bị ẩn hoàn toàn), khiến người dùng không nhìn thấy nút xem Tasting Note dù trong DB đã có `tastingNoteUrl`.
2. Khi mở modal xem trực tiếp PDF qua `<iframe src="/api/r2-file/..." />`, trình duyệt từ chối hiển thị nội dung trong khung (`Refused to display in a frame because it set 'X-Frame-Options' to 'deny'`) hoặc modal bị giới hạn kích thước trong phạm vi `Drawer`.

### Nguyên nhân gốc rễ
1. **Thiếu `tastingNoteUrl` / `selfDeclarationUrl` trong `getProductViewDetails` & `getProductEditDetails` (`products/actions.ts`)**:
   - Khi mở `ProductDetailDrawer`, biến `activeProduct = data || initialData` ban đầu dùng `initialData` (từ `v_product_rows` có `tastingNoteUrl`), nhưng ngay khi `getProductViewDetails(productId)` tải xong (`data`), `activeProduct` chuyển sang dùng `data` (truy vấn từ `v_product_details` vốn không có cột `tastingNoteUrl` và `selfDeclarationUrl`). Do đó `(activeProduct as any)?.tastingNoteUrl` trở thành `undefined` và toàn bộ khối **"Tài Liệu & Đường Link"** bị ẩn đi!
   - Tương tự, `getProductEditDetails(id)` trong `products/actions.ts` cũng bỏ sót `tastingNoteUrl` và `selfDeclarationUrl` trong object `product` trả về, khiến `ProductDrawer.tsx` ghi đè `form.tastingNoteUrl = null`.
2. **Header bảo mật `X-Frame-Options: DENY` toàn cục (`next.config.ts`) & Portal Stacking (`Drawer.tsx`)**:
   - `next.config.ts` cấu hình `X-Frame-Options: DENY` cho mọi route `/(.*)` bao gồm cả `/api/r2-file/...`, làm trình duyệt chặn `<iframe src="/api/r2-file/..." />`.
   - `Drawer.tsx` sử dụng class `animate-drawer-in` (chứa CSS `transform`), tạo containing block mới làm modal `fixed inset-0` nếu render bên trong `Drawer` bị bó hẹp trong chiều rộng Drawer (`640px`).

### Cách fix
1. **Bổ sung `tastingNoteUrl` & `selfDeclarationUrl` vào `getProductViewDetails` và `getProductEditDetails` (`products/actions.ts`)**:
   - Truy vấn bổ sung `selfDeclarationUrl`, `tastingNoteUrl`, `vatRate` từ bảng `products` trong `getProductViewDetails` và trả về đầy đủ trong `ProductViewDetails` (kèm nâng version cache key `products:details:v2:${id}` và `products:details:edit:v2:${id}`).
   - Tại `ProductDetailDrawer.tsx`, tính toán `effectiveTastingNoteUrl = data?.tastingNoteUrl ?? initialData?.tastingNoteUrl ?? null` và `effectiveSelfDeclarationUrl` để luôn bảo toàn link tài liệu trước và sau khi `data` tải xong.
   - Tại `ProductDrawer.tsx`, khởi tạo `tastingNoteUrl` / `selfDeclarationUrl` ngay từ `initialData` và giữ fallback an toàn khi `getProductEditDetails` trả về.
2. **Mở quyền nhúng `SAMEORIGIN` cho `/api/r2-file/:path*` & Stream trực tiếp PDF (`next.config.ts`, `api/r2-file/[...path]/route.ts`)**:
   - Tách cấu hình `headers()` trong `next.config.ts`: giữ `X-Frame-Options: DENY` cho `/((?!api/r2-file).*)` và cấp `X-Frame-Options: SAMEORIGIN` cho `/api/r2-file/:path*`.
   - Tại `/api/r2-file/[...path]/route.ts`, đọc trực tiếp luồng byte từ Cloudflare R2 (`GetObjectCommand`) và trả về `NextResponse` cùng nguồn (`200 OK`, `Content-Type: application/pdf`, `Content-Disposition: inline`, `X-Frame-Options: SAMEORIGIN`) thay vì redirect chéo tên miền sang `*.r2.cloudflarestorage.com`.
   - Render modal `previewDoc` qua `createPortal(..., document.body)` ở cả `ProductDetailDrawer.tsx` và `ProductDrawer.tsx` để phủ toàn màn hình độc lập với `Drawer`.

### Bài học
> ⚠️ **RULE 140: (1) Mọi component Drawer dùng mô hình kết hợp dữ liệu tức thì và dữ liệu chi tiết (`const active = detailData || initialRowData`) BẮT BUỘC phải trả về đầy đủ các trường tài liệu (`tastingNoteUrl`, `selfDeclarationUrl`) trong cả hàm lấy chi tiết (`getProductViewDetails`, `getProductEditDetails`) VÀ dùng toán tử fallback `detailData?.field ?? initialRowData?.field` để không bị mất dữ liệu khi `detailData` tải xong; (2) Các API route phục vụ xem trước tài liệu trong `<iframe>` (`/api/r2-file/...`) BẮT BUỘC phải được cấu hình `X-Frame-Options: SAMEORIGIN` trong `next.config.ts` và trả về `Content-Disposition: inline` cùng nguồn; (3) Mọi modal toàn màn hình (`fixed inset-0`) mở từ bên trong `Drawer` có animation `transform` BẮT BUỘC phải dùng `createPortal(..., document.body)`.**

---

## BUG-141: Màn Hình Tạo Tờ Trình Trên Điện Thoại (`/dashboard/proposals`) — Lệch Hàng Ngang Giữa Các Ô Input, Tràn Khung Thẻ Sản Phẩm Đề Xuất Giá & Dropdown Combobox Bị Tràn Màn Hình

**Ngày:** 2026-10-18
**Severity:** 🟡 High — Trải nghiệm tạo & phê duyệt Tờ trình trên thiết bị di động (`ProposalsClient.tsx`)

### Triệu chứng
1. **Lệch cao độ hàng ngang giữa 2 ô `Giá trị / Ngân sách đề xuất (VNĐ)` và `Hạn xử lý` (`CreateDrawer`):**
   - Trên màn hình điện thoại (`360px–430px`), hàng này dùng `grid grid-cols-2 gap-4`. Nhãn bên trái `"GIÁ TRỊ / NGÂN SÁCH ĐỀ XUẤT (VNĐ)"` dài nên bị rớt thành 2–3 dòng, trong khi nhãn bên phải `"HẠN XỬ LÝ"` chỉ có 1 dòng. Hệ quả là ô `<input type="number">` bên trái bị đẩy tụt xuống thấp hơn 20–34px so với ô `<input type="date">` bên phải, đồng thời `<input type="date">` bị tràn chiều ngang.
2. **Tràn khung và lệch hàng trên thẻ sản phẩm của Tờ trình Cơ chế giá (`PRICE_ADJUSTMENT`):**
   - Dòng điều khiển bên dưới mỗi sản phẩm (`Số lượng` + `Giá đề xuất` + `Gốc (WS)` + nút `X`) có tổng chiều rộng cứng `80px + 112px + 75px + 28px + 30px (gap) = 325px`, vượt quá chiều rộng khả dụng bên trong thẻ trên màn hình điện thoại (`~268px–283px`), làm tràn viền phải.
   - Nhãn `"Số lượng"` thiếu `mb-1` trong khi `"Giá đề xuất"` có wrapper flex kèm margin, làm 2 ô input cùng hàng bị lệch trục ngang.
   - Hai ô `Ngày bắt đầu hiệu lực` và `Ngày kết thúc hiệu lực` dùng `grid grid-cols-2` bên trong 3 lớp thẻ lồng nhau (`p-5` -> `p-4` -> `p-3`), chỉ còn `~133px` mỗi cột khiến `<input type="date">` bị cắt chữ.
3. **Lệch tâm dọc ở thẻ sản phẩm Tasting / Đào tạo (`TASTING` / `SPECIAL_EVENT` / `INTERNAL_TRAINING`) và CTKM (`PROMOTION_CAMPAIGN`):**
   - Sử dụng `items-center` / `items-start` giữa các cột có chiều cao nhãn khác nhau (ô có nhãn phía trên so với cụm `Mua [X] chai` không có nhãn, hoặc cụm `Số lượng` cao 53px so với `Giá niêm yết` cao 31px).
4. **Dropdown chọn Khách hàng / Sản phẩm (`SearchableCustomerCombobox`, `SearchableProductCombobox`) tràn ngang màn hình điện thoại:**
   - Cả hai combobox đều đặt cứng `style={{ minWidth: '320px' }}` trên menu xổ xuống và dùng `onMouseDown` (dễ bị race condition với `blur` trên màn hình cảm ứng), cộng thêm `inputStyle` khóa cứng `fontSize: '14px'` gây iOS Safari auto-zoom khi chạm vào ô nhập.

### Nguyên nhân gốc rễ
- Sử dụng `grid-cols-2` cố định trên mobile cho các cặp trường có độ dài nhãn chênh lệch lớn hoặc chứa `<input type="date">` trong vùng container lồng nhau nhiều lớp padding.
- Chưa đồng bộ `flex flex-col justify-end` trên các cột grid và `items-end` trên các dòng điều khiển ngang có nhãn (label) độ cao khác nhau.
- Đặt `minWidth: '320px'` bằng inline style trên dropdown tuyệt đối và `fontSize: '14px'` trong `inputStyle` dùng chung.

### Cách khắc phục
1. **Chuẩn hóa Grid & Alignment trong `CreateDrawer` (`ProposalsClient.tsx`):**
   - Chuyển cặp `Giá trị / Ngân sách đề xuất` + `Hạn xử lý` và cặp `Ngày bắt đầu hiệu lực` + `Ngày kết thúc hiệu lực` sang `grid grid-cols-1 sm:grid-cols-2` kèm `flex flex-col justify-end` trên từng cột.
   - Cấu trúc lại dòng điều khiển giá theo chai trong `PRICE_ADJUSTMENT` bằng `grid grid-cols-[72px_1fr_auto_auto] sm:flex items-end gap-2`, đồng bộ nhãn `text-[10px] font-semibold mb-1`, vừa khít 100% chiều ngang màn hình điện thoại và thẳng hàng tuyệt đối theo đáy ô input.
   - Đồng bộ `items-end` cho dòng sản phẩm `TASTING` / `INTERNAL_TRAINING` và `items-stretch sm:items-end` cho cụm `Mua X Tặng Y` của `PROMOTION_CAMPAIGN`.
   - Chuyển cấu trúc khung `CreateDrawer` sang `flex flex-col overflow-hidden` với Header cố định (`shrink-0`), thân cuộn độc lập (`flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5`) và Footer nút bấm dính đáy (`shrink-0`).
2. **Sửa Combobox, Modal chọn hàng loạt & Thanh bộ lọc trên Mobile:**
   - Gỡ bỏ `minWidth: '320px'` cứng trên `SearchableCustomerCombobox` và `SearchableProductCombobox`, thay bằng `w-full sm:min-w-[320px] max-w-full` và chuyển `onMouseDown` sang `onPointerDown` để bắt chạm cảm ứng chính xác.
   - Loại bỏ `fontSize: '14px'` cứng khỏi `inputStyle`, áp dụng `text-base sm:text-sm` / `text-base sm:text-xs` để chặn iOS Safari auto-zoom.
   - Sửa thanh tab trạng thái trên màn hình danh sách dùng `.no-scrollbar` chuẩn và xếp 2 bộ lọc Danh mục / Mức độ ưu tiên vào `grid grid-cols-2 sm:flex` cân đối trên điện thoại.

### Bài học
> ⚠️ **RULE 141: (1) Trong các form Drawer trên thiết bị di động, TUYỆT ĐỐI KHÔNG dùng `grid-cols-2` cố định dưới breakpoint `sm:` cho các ô `<input type="date">` hoặc các cặp trường có nhãn tiếng Việt dài ngắn khác nhau — phải dùng `grid-cols-1 sm:grid-cols-2` kết hợp `flex flex-col justify-end` trên mỗi cột để các ô input luôn thẳng hàng ngang; (2) Với các thẻ dòng sản phẩm (line-item cards) có nhiều ô nhập phụ (`Số lượng`, `Đơn giá`, `Giá gốc`, nút `Xóa`), trên mobile phải dùng CSS Grid tỷ lệ (`grid-cols-[72px_1fr_auto_auto] items-end`) thay vì cộng dồn các `w-20` + `w-28` cố định gây tràn viền; (3) Không đặt `minWidth` cứng bằng pixel trên dropdown combobox con hoặc `fontSize: '14px'` cứng trong inline style làm vô hiệu hóa `text-base sm:text-sm` chống auto-zoom trên iOS.**

---

## BUG-142: Tổng Rà Soát & Khắc Phục Toàn Hệ Thống Lỗi Giao Diện Điện Thoại (< 640px) Trên 65+ Component Toàn ERP

**Ngày:** 2026-10-18
**Severity:** 🔴 High — Trải nghiệm hiển thị và thao tác trên điện thoại thông minh (`360px–430px`) trên toàn bộ 38 phân hệ Dashboard & Public Views

### Triệu chứng
1. **Shared UI (`Modal.tsx`, `Drawer.tsx`, `ExcelImportDialog.tsx`, Loading Skeletons):**
   - `Modal.tsx` không giới hạn chiều cao `max-h-[90vh]` và thiếu `overflow-y-auto` ở phần thân (`body`), khiến các modal dài (như Chi tiết đề nghị thanh toán, Dòng tiền mua hàng, Kiểm kê...) bị tràn khỏi màn hình điện thoại và mất nút bấm ở đáy.
   - `Drawer.tsx` dùng `px-5` cố định và thiếu `overflow-x-hidden` ở vùng cuộn nội dung.
   - Các trang skeleton (`loading.tsx`, `(subpage-loading).tsx`, `sop/loading.tsx`, `DashboardShell.tsx`) dùng `grid-cols-3` / `grid-cols-4` cố định gây tràn ngang khi đang tải trang trên điện thoại.
2. **Bố cục `grid-cols-12` cố định không xuống dòng trên điện thoại:**
   - Các màn hình phân tích 2 cột lớn như `AllocationClient.tsx`, `CostingClient.tsx`, `StockMovementTab.tsx`, `PipelineClient.tsx`, `ReportsClient.tsx`, `VaultUI.tsx` đặt cứng `grid-cols-12` với `col-span-4` / `col-span-8` mà thiếu prefix `lg:`, khiến giao diện trên màn hình 375px bị ép thành 2 cột siêu hẹp (~100px và ~220px), không thể đọc hoặc thao tác.
3. **Form nhập liệu `grid-cols-2` / `grid-cols-3` / `grid-cols-4` không thu gọn trên màn hình hẹp:**
   - Hàng loạt Drawer và Modal nhập liệu (`ProductDrawer`, `SupplierDetailDrawer`, `RegDocsTab`, `AgencyClient`, `SalesVisitsClient`, `QuotationClient`, `PriceListClient`, `ConsignmentClient`, `ShipmentDetailDrawer`, `ProcurementClient`, `ShipmentsClient`, `InspectionTab`, `DeliveryOrderTab`, `GoodsReceiptTab`, `PosmInventoryTab`, `SampleInventoryTab`, `CreateTransferDrawer`, `AddUnlistedModal`, `FinanceTabs`, `CreatePaymentRequestDrawer`, `CRMClient`, `EmployeeDetailDrawer`, `AuditLogClient`...) đặt `grid-cols-2` hoặc `grid-cols-3` cứng cho các ô `<input>`, `<select>`, `<input type="date">`, làm chữ và giá trị ngày tháng bị cắt cụt trên điện thoại.
4. **Dropdown Autocomplete cố định chiều rộng `w-[520px]` và bảng dữ liệu thiếu `overflow-x-auto`:**
   - Dropdown tìm kiếm sản phẩm trong `CreateSODrawer.tsx` và `EditSODrawer.tsx` đặt cứng `w-[520px]`, tràn hoàn toàn khỏi cạnh phải màn hình 375px.
   - Nhiều bảng `<table>` chi tiết trong Drawer/Modal (`ProductDetailDrawer`, `CustomerRulesTab`, `ConsignmentClient`, `ProcurementCashFlowModal`, `LandedCostTab`, `DeliveryOrderTab`, `GoodsReceiptTab`, `TransferDetailDrawer`, `StockCountClient`, `StockCountTableModal`, `FinanceClient`, `BankReconciliationTab`, `InvoiceReconciliationTab`, `StockVelocityReport`, `MediaClient`, `partner-login`) thiếu wrapper `<div className="overflow-x-auto">`.
   - Trang xem báo giá & xác thực công khai (`QuotationPublicView.tsx`, `verify/[code]/page.tsx`) dùng inline style `gridTemplateColumns: 'repeat(4, 1fr)'` / `'1fr 1fr'` cứng làm vỡ khung trên trình duyệt điện thoại của khách hàng.

### Nguyên nhân gốc rễ
- Thiết kế nhiều phân hệ ban đầu ưu tiên màn hình Desktop (`>= 1024px`) mà thiếu breakpoint `grid-cols-1 sm:grid-cols-*` hoặc `grid-cols-1 lg:grid-cols-12` cho viewport `< 640px`.
- Các container bảng dữ liệu phát sinh trong Modal/Drawer chưa được bọc đồng bộ bằng `overflow-x-auto`.

### Cách khắc phục
1. **Chuẩn hóa Shared UI Primitives (`Modal.tsx`, `Drawer.tsx`, `ExcelImportDialog.tsx`, Loading Skeletons):**
   - Bổ sung `max-h-[90vh] flex flex-col overflow-hidden` cho khung `Modal` và `flex-1 overflow-y-auto px-4 sm:px-5` cho phần thân, đảm bảo mọi Modal trên toàn hệ thống tự động cuộn mượt trong phạm vi màn hình điện thoại.
   - Thêm `overflow-x-hidden px-4 sm:px-5` cho thân `Drawer` và `flex-wrap` cho header/footer.
2. **Chuyển đổi toàn bộ bố cục `grid-cols-12` sang `grid-cols-1 lg:grid-cols-12`:**
   - Cập nhật tại `AllocationClient.tsx`, `CostingClient.tsx`, `StockMovementTab.tsx`, `PipelineClient.tsx`, `ReportsClient.tsx`, `VaultUI.tsx` để cột danh sách và cột chi tiết tự động xếp chồng dọc trên mobile.
3. **Chuẩn hóa Responsive Grid (`grid-cols-1 sm:grid-cols-2/3`, `grid-cols-2 sm:grid-cols-4/5`) và bọc `overflow-x-auto` cho toàn bộ bảng trên 65+ files:**
   - Sửa toàn bộ form input/select/date grids, thanh tìm kiếm cố định (`w-64`/`w-72` -> `w-full sm:w-64`/`sm:w-72`), dropdown sản phẩm (`w-[calc(100vw-2.5rem)] sm:w-[520px]`), và inline grid trên trang Public (`repeat(auto-fit, minmax(..., 1fr))`).
   - Kiểm chứng toàn bộ dự án bằng `npx tsc --noEmit` đạt **0 lỗi TypeScript**.

### Bài học
> ⚠️ **RULE 142: (1) Mọi bố cục chia cột 12 phần (`grid-cols-12`) BẮT BUỘC phải khai báo `grid-cols-1 lg:grid-cols-12` và dùng prefix `lg:col-span-*` cho các cột con để tự động xếp chồng trên điện thoại; (2) Mọi bảng `<table>` trong Page, Tab, Drawer hoặc Modal (trừ mẫu in ẩn `hidden print:block`) BẮT BUỘC phải đặt trong `<div className="overflow-x-auto">`; (3) Mọi popup/dropdown có chiều rộng lớn (`w-[520px]`, `w-80`, `w-72`) BẮT BUỘC phải giới hạn `w-[calc(100vw-2.5rem)]` hoặc `max-w-[calc(100vw-2rem)]` trên màn hình `< 640px`.**

---

## BUG-143: Bất Đồng Nhất Ngôn Ngữ Thiết Kế (UI Design System v3.9) — Lỗi Trắng-Trên-Trắng (White-on-White Borders/Tracks/Sub-cards), Nút `slate-900` Lệch Tông, Nút `#0891B2` Kém Tương Phản & Hover DOM Inline

**Ngày:** 2026-10-18
**Severity:** 🟡 High — Đồng nhất thị giác, khả năng tiếp cận WCAG AA và tuân thủ `docs/architecture/ui-design-system.md` trên 80+ files

### Triệu chứng
1. **Di tích Codemod Trắng-Trên-Trắng (`#FFFFFF` trên `#FFFFFF`):**
   - Đường viền `border: 1px solid #FFFFFF` / `borderColor: '#FFFFFF'` làm mất toàn bộ đường kẻ phân cách dòng trong `AuditLogClient.tsx`, header drawer trong `SettingsClient.tsx` và `Header.tsx`.
   - Thanh tiến độ (progress bar track `h-1.5` / `h-2`) có `background: '#FFFFFF'` nằm trên nền card `#FFFFFF` trở nên tàng hình tại `AllocationClient.tsx`, `AuditLogClient.tsx`, `LandedCostTab.tsx`, `FinanceClient.tsx`, `KpiClient.tsx`, `SettingsClient.tsx`.
   - Hơn 100 thẻ thống kê con (sub-cards), dòng danh sách tóm tắt và header bảng (`<thead><tr>`) có `style={{ background: '#FFFFFF' }}` không viền nằm bên trong card `#FFFFFF`, khiến bố cục bị phẳng lì và mất phân cấp thị giác.
   - Skeleton loading trong `margin/page.tsx`, `ShipmentsClient.tsx`, `SuppliersClient.tsx` dùng `background: '#FFFFFF'` trên nền trắng; `payment-requests/loading.tsx` và `media/loading.tsx` dùng spinner thay vì `<SubPageLoading />`.
2. **Nút bấm & Tab Active dùng màu đen/xám đậm (`bg-slate-900` / `bg-slate-800`) hoặc Hover Dark Mode cũ (`hover:bg-slate-800`, `hover:bg-white/10`):**
   - Các phân hệ `SOP`, `PaymentRequests`, `POFinancialTab`, `ProcurementCashFlowModal`, `DailyCallPlannerView`, `CustomerAnalyticsDashboard`, `Warehouse` (`InspectionTab`, `ReplenishmentTab`, `WarehouseMapTab`), `StockCount` (`MobileLocationCounter`) dùng `bg-slate-900` / `bg-slate-800` cho nút chính và tab active thay vì màu nhận diện thương hiệu `#0E7490` (`lys-teal-strong`).
   - Nút chuyển tuần trong `WeeklyVisitPlannerPanel.tsx` còn sót `hover:bg-slate-800` làm tối đen nút khi di chuột vào; `MarginClient.tsx`, `ContactsTagsPanel.tsx`, `SignaturePad.tsx` còn sót `hover:bg-white/10`.
3. **Nút hành động chính dùng `#0891B2` với chữ `#FFFFFF` (chỉ đạt tương phản 3.7:1, dưới ngưỡng WCAG AA 4.5:1):**
   - 96 vị trí nút bấm chính (15 class Tailwind + 81 inline style) dùng `background: '#0891B2', color: '#FFFFFF'` thay vì `#0E7490` (tương phản 5.36:1).
4. **Vi phạm quy tắc Hover & Typography của Design System:**
   - 56 vị trí dùng `onMouseEnter`/`onMouseLeave` can thiệp trực tiếp `e.currentTarget.style.background` (trong đó 7 vị trí gán ngược về `#FFFFFF` làm mất màu nền).
   - Còn sót `rounded-xl` tại 3 modal xem tài liệu của `Products` và tiêu đề trang trùng lặp dưới thanh `Header.tsx`.

### Nguyên nhân gốc rễ
- Codemod tự động trước đây khi chuyển từ Dark Theme (`#142433` card / `#1B2E3D` sub-card & border) sang Light Theme đã gộp cả hai mã màu thành `#FFFFFF`, dẫn đến các phần tử con hoặc đường viền bên trong card trắng bị trùng màu nền.
- Một số module mới được phát triển riêng lẻ sử dụng `bg-slate-900` của Shadcn mặc định hoặc `#0891B2` thay vì token `lys-teal-strong` (`#0E7490`).

### Cách khắc phục
1. **Xử lý triệt để 100% lỗi Trắng-Trên-Trắng (White-on-White):**
   - Đổi toàn bộ viền `#FFFFFF` và progress bar track `#FFFFFF` sang `#E2E8F0`.
   - Chuẩn hóa toàn bộ >100 thẻ sub-card không viền bên trong card/drawer trắng sang `background: '#F8FAFC', border: '1px solid #E2E8F0'` và `<thead><tr>` sang `#F8FAFC`.
   - Chuẩn hóa `media/loading.tsx`, `payment-requests/loading.tsx`, `margin/page.tsx`, `ShipmentsClient.tsx`, `SuppliersClient.tsx` về skeleton chuẩn Light Design System.
2. **Đồng bộ 100% Nút Chính & Tab Active về `#0E7490` (`lys-teal-strong`, hover `#155E75`):**
   - Thay thế toàn bộ nút/pill `bg-slate-900` / `bg-slate-800` và 96 nút `#0891B2` chữ trắng sang `#0E7490` đạt chuẩn tương phản WCAG AA (5.36:1).
3. **Loại bỏ hoàn toàn 56 vị trí `onMouseEnter`/`onMouseLeave` đổi màu inline, xóa `rounded-xl` & `fontFamily` inline thừa, đồng bộ `Header.tsx` & `globals.css`.**

### Bài học
> ⚠️ **RULE 143: (1) TUYỆT ĐỐI KHÔNG đặt phần tử con có `background: '#FFFFFF'` không viền hoặc thanh tiến độ / skeleton có `background: '#FFFFFF'` bên trong Card/Drawer nền trắng (`#FFFFFF`) — thẻ con BẮT BUỘC phải dùng `background: '#F8FAFC'` kèm `border: '1px solid #E2E8F0'`, và rãnh progress bar / skeleton phải dùng `#E2E8F0`; (2) Mọi nút hành động chính (Primary Button) và Tab/Pill đang chọn có chữ trắng BẮT BUỘC phải dùng `bg-[#0E7490] hover:bg-[#155E75] text-white` (`bg-lys-teal-strong`), CẤM dùng `bg-slate-900`/`bg-slate-800` hoặc `bg-[#0891B2] text-white`; (3) CẤM dùng `onMouseEnter`/`onMouseLeave` để đổi màu DOM style inline — luôn dùng class `hover:` của Tailwind CSS.**



---

## BUG-144: Next.js 16 Server Actions Bắt Buộc Async — Lỗi Xuất Hàm Đồng Bộ Trong Tệp 'use server'

**Ngày:** 2026-10-22
**Severity:** 🔴 High — Server 500 Error / Crash Turbopack khi truy cập `/dashboard`

### Triệu chứng
- Khi truy cập `/dashboard`, Next.js 16 ném lỗi biên dịch Ecmascript:
  ```
  ⨯ ./src/app/dashboard/proposals/actions.ts:36:17
  Server Actions must be async functions.
  > 36 | export function resolveProposalCategory(p: { ...
  ```
- Toàn bộ các yêu cầu HTTP GET `/dashboard` bị trả về mã lỗi 500 Internal Server Error.

### Nguyên nhân gốc rễ
- Trong Next.js 16, khi một tệp khai báo chỉ thị `'use server'` ở đầu tệp, trình biên dịch (Turbopack) sẽ coi tất cả các hàm được `export` từ tệp đó là Server Action endpoints.
- Server Actions bắt buộc phải là các hàm bất đồng bộ (`async`).
- Hàm `resolveProposalCategory` trong `src/app/dashboard/proposals/actions.ts` và hàm `resolveEffectiveLevel2Policy` trong `src/app/dashboard/price-list/customer-rules-actions.ts` là các hàm helper đồng bộ chỉ được dùng nội bộ trong chính tệp đó nhưng lại được khai báo thừa `export`.

### Cách khắc phục
- Xóa bỏ từ khóa `export` tại `function resolveProposalCategory` và `function resolveEffectiveLevel2Policy`, đưa hàm trở về phạm vi nội bộ (internal helper) của tệp Server Actions.

### Bài học
> ⚠️ **RULE 144: Trong các tệp có chỉ thị `'use server'` (Server Actions), TUYỆT ĐỐI KHÔNG `export` các hàm đồng bộ (synchronous functions). Nếu hàm chỉ làm nhiệm vụ tính toán, chuyển đổi hoặc logic nội bộ (helper), BẮT BUỘC giữ nguyên dạng hàm nội bộ không export (`function helperName(...)`). Nếu hàm cần tái sử dụng ở client hoặc component khác, BẮT BUỘC khai báo `export async function` hoặc chuyển sang một tệp thư viện thuần túy (`lib/`) không chứa chỉ thị `'use server'`.**

## BUG-145: Build Production Vỡ Khi Prerender Trang Cần Đăng Nhập — `try/catch` Nuốt Tín Hiệu Dynamic Của `headers()`

**Ngày:** 2026-11-01
**Severity:** 🔴 High — Vercel build thất bại, không deploy được

### Triệu chứng
- `next build` dừng ở bước "Generating static pages":
  ```
  Error occurred prerendering page "/dashboard/settings/approval-matrix"
  Error: Bạn chưa đăng nhập. Vui lòng đăng nhập lại.
  ```
  (lần lượt cả `/dashboard/settings`…). Dev server chạy bình thường nên không phát hiện sớm.
- Cùng đợt, build Vercel còn vỡ ở BUG-144 vì bản sửa `proposals/actions.ts` chưa được commit.

### Nguyên nhân gốc rễ
- Lúc build, `headers()` / `cookies()` ném một lỗi nội bộ của Next.js để đánh dấu route là dynamic (render theo request).
- `getCurrentUser()` trong `src/lib/session.ts` bọc `headers()` và cả khối Supabase trong `try { } catch { }` rỗng → nuốt tín hiệu đó → Next coi trang là static, prerender không có session → `requireAuth()` ném lỗi.

### Cách khắc phục
- Gọi `unstable_rethrow(err)` (từ `next/navigation`) ở đầu cả hai khối `catch` trong `getCurrentUser()` để các lỗi nội bộ của Next (dynamic usage, redirect, notFound) đi tiếp; lỗi thật vẫn rơi về fallback như cũ.

### Bài học
> ⚠️ **RULE 145: Mọi `try/catch` bao quanh `headers()`, `cookies()`, `redirect()`, `notFound()` hoặc code gọi chúng PHẢI gọi `unstable_rethrow(err)` đầu khối `catch`. Không bao giờ để `catch {}` rỗng nuốt lỗi nội bộ của Next.js. Trước khi push lên main, chạy `npm run build` (không chỉ `next dev`) để bắt lỗi prerender.**

## BUG-146: Vỡ Font / Lỗi Hiển Thị Tiếng Việt (Mojibake) Trong Modal Xem Trước Bản In (Print Preview) Đơn Bán Hàng CreateSODrawer

**Ngày:** 2026-11-07
**Severity:** 🟡 Medium — Ảnh hưởng thẩm mỹ và tính chuyên nghiệp của bản in đơn bán hàng

### Triệu chứng
- Khi nhân viên mở modal xem trước bản in (Print Preview) trong drawer Tạo Đơn Bán Hàng (`CreateSODrawer`), các tiêu đề và nhãn xuất hiện dạng ký tự lạ (mojibake):
  - `Ä  Æ N B Ã N H Ã‰NG` thay vì `ĐƠN BÁN HÀNG`
  - `SÄ T liÃªn há»‡:` thay vì `SĐT liên hệ:`
  - `NgÆ°á» i nháº­n:` thay vì `Người nhận:`
  - `SÄ T nháº­n hÃ ng:` thay vì `SĐT nhận hàng:`
  - `Ä á»‹a chá»‰ giao:` thay vì `Địa chỉ giao:`
  - `Ä Æ¡n giÃ¡` thay vì `Đơn giá`
  - `ThÃ nh tiá» n` thay vì `Thành tiền`
  - `Cá»™ng tiá» n hÃ ng (chÆ°a VAT):` thay vì `Cộng tiền hàng (chưa VAT):`
  - `Tá»•ng tiá» n thuáº¿ VAT:` thay vì `Tổng tiền thuế VAT:`
  - `(KÃ½, ghi rÃµ há»  tÃªn)` thay vì `(Ký, ghi rõ họ tên)`
  - `NgÆ°á» i nháº­n hÃ ng` thay vì `Người nhận hàng`

### Nguyên nhân gốc rễ
- Trong quá trình cập nhật giao diện trước đó, một số nhãn tiếng Việt và phần mẫu in trong `src/app/dashboard/sales/CreateSODrawer.tsx` đã bị dán đè chuỗi ký tự lỗi giải mã double UTF-8 / Windows-1252 trực tiếp vào source code.

### Cách khắc phục
- Rà soát và khôi phục toàn bộ các chuỗi tiếng Việt chuẩn UTF-8 trong `CreateSODrawer.tsx` khớp hoàn toàn với bản chuẩn trong `EditSODrawer.tsx`.
- Quét toàn bộ codebase để đảm bảo không còn tệp nào khác bị lỗi tương tự.

### Bài học
> ⚠️ **RULE 146: Tuyệt đối không để chuỗi ký tự mojibake (double UTF-8 / Windows-1252) lọt vào source code. Mọi bản mẫu in (print template / preview) và nhãn giao diện tiếng Việt phải luôn được lưu chuẩn UTF-8 nguyên vẹn.**

---

## BUG-147: Lỗi Type Props AddUnlistedModal Trong ModernStockCountView & Mismatch Mocks Vitest

**Ngày:** 2026-11-08
**Severity:** 🟡 Medium — Type check lỗi và test mock thiếu hàm khi nâng cấp engine phê duyệt giá & kiểm kê kho

### Triệu chứng
1. `npm run build` / `npx tsc --noEmit` báo lỗi:
   `ModernStockCountView.tsx(1167,21): error TS2322: Type '{ isOpen: true; ... }' is not assignable to type 'IntrinsicAttributes & Props'. Property 'isOpen' does not exist on type 'IntrinsicAttributes & Props'.`
2. Bộ test `test/business/pricing.test.ts` báo lỗi do mock `approvalConfig` thiếu `findMany` và `@/lib/session` thiếu `hasRole`.
3. Bộ test `test/dashboard/pl-summary.test.ts` báo lỗi do cấu trúc `aRInvoice` thiếu `totalAmount`/`paidAmount` và sai chỉ mục bucket nợ quá hạn.

### Nguyên nhân gốc rễ
- Component `AddUnlistedModal` định nghĩa Props khắt khe thiếu các thuộc tính mở rộng (`isOpen`, `targetLocationId`, `targetLocationCode`) mà `ModernStockCountView` truyền vào.
- Khi module `price-list` nâng cấp hỗ trợ cơ chế phê duyệt chính sách giá L2 đa cấp qua bảng `ApprovalConfig`, các test case cũ chưa cập nhật mock `findMany` và quyền hạn session.

### Cách khắc phục
- Bổ sung các trường tùy chọn (`isOpen?: boolean`, `targetLocationId?: string`, `targetLocationCode?: string`, `sessionNo?: string`, `zones?: string[]`) vào `Props` của `AddUnlistedModal.tsx`.
- Cập nhật mock session (`requireAuth`, `hasRole`, `approvalConfig.findMany`) trong `pricing.test.ts` và chuẩn hóa cấu trúc đối tượng hóa đơn AR trong `pl-summary.test.ts`.
- Bổ sung bộ test thực tế E2E `full-flow-audit.test.ts` gồm 17 ca kiểm thử liên hoàn kiểm tra tính toàn vẹn của chuỗi dữ liệu.

### Bài học
> ⚠️ **RULE 147: Khi một Modal Component được sử dụng ở nhiều màn hình (chế độ thường và chế độ hiện đại/tối ưu), Props của Modal phải linh hoạt hỗ trợ cả hai phong cách gọi (có hoặc không có cờ `isOpen`, vị trí ngắm sẵn `targetLocationCode`). Luôn chạy `npx tsc --noEmit` và `npm run test` để phát hiện ngay các sai lệch hợp đồng kiểu (type contract) trước khi nghiệm thu.**

---

## BUG-148: Lỗi Tranh Chấp Mã Phiếu Xuất Kho (doNo) Khi Chạy Song Song Nhiều Tiến Trình & Vitest Mock Mismatch

**Ngày:** 2026-11-08
**Severity:** 🔴 High — Unique constraint failure trên trường `doNo` khi phát sinh đồng thời nhiều phiếu xuất kho DO trong môi trường phân tán/concurrency cao

### Triệu chứng
1. Khi chạy Vitest test suite song song (`full-flow-audit.test.ts`, `stress-and-edge-cases.test.ts`, `e2e-real-db.test.ts`), hàm `createDeliveryOrder` trong `actions-do.ts` và `actions.ts` bị văng lỗi:
   `Unique constraint failed on the fields: ("doNo")`
2. Bộ unit test `test/business/warehouse.test.ts` báo lỗi do mock `mockTx.deliveryOrder` thiếu phương thức `findFirst` và `findUnique`.

### Nguyên nhân gốc rễ
1. Hàm `createDeliveryOrder` trước đây truy vấn `lastDO` ở ngoài giao dịch `prisma.$transaction`, sau đó tính số thứ tự `nextDOSeq = parseInt(lastDO.doNo.slice(-4)) + 1` và gán mã cứng. Khi có 2 tiến trình xuất kho chạy cùng miligiây, cả hai cùng đọc chung `lastDO` và sinh trùng mã `doNo`, dẫn đến đụng độ Unique Index P2002 trong database.
2. `warehouse.test.ts` là unit test cô lập dùng mock, chưa định nghĩa `findFirst` và `findUnique` cho mock transaction `tx.deliveryOrder`.

### Cách khắc phục
1. Đưa logic sinh mã `doNo` vào bên trong transaction kèm vòng lặp kiểm tra candidate tồn tại: `while (await tx.deliveryOrder.findUnique({ where: { doNo: candidateDoNo } })) nextDOSeq++`.
2. Bọc `prisma.$transaction` trong vòng lặp thử lại (retry loop lên đến 5 lần) bắt mã lỗi Prisma `P2002` để tự động tính toán lại mã phiếu mới nếu xảy ra race condition.
3. Đồng bộ hóa cả hai file xử lý xuất kho `src/app/dashboard/warehouse/actions-do.ts` và `src/app/dashboard/warehouse/actions.ts`.
4. Cập nhật `mockTx.deliveryOrder` trong `warehouse.test.ts` với `findFirst` và `findUnique` trả về `null`. Toàn bộ 35 file test (337/337 ca kiểm thử) chạy đồng thời đạt kết quả 100% PASS.

### Bài học
> ⚠️ **RULE 148: Mọi logic sinh mã tài liệu nghiệp vụ có tính duy nhất (như `SO-YYMM-XXXX`, `DO-YYMM-XXXX`, `GR-YYMM-XXXX`) PHẢI được bọc trong vòng lặp chống va chạm (candidate loop) và có cơ chế Retry tối đa 5 lần bắt lỗi Prisma P2002. Tuyệt đối không sinh mã duy nhất ngoài transaction mà không có retry protection.**

---

## BUG-149: Đơn Hàng Dài Khi In A4 Bị Gãy Trang, Cắt Đôi Dòng Sản Phẩm & Trôi Lẻ Khối Chữ Ký

**Ngày:** 2026-11-09
**Severity:** 🟠 Medium — Phiếu in đơn hàng nhiều mã sản phẩm bị cắt ngang dòng chữ và rớt lẻ phần tổng cộng / chữ ký sang trang mới thiếu chuyên nghiệp

### Triệu chứng
1. Khi in các đơn hàng bán hoặc đơn ký gửi có danh sách sản phẩm dài (vượt quá 1 trang A4) tại `/dashboard/sales/print`, `PrintableConsignmentDispatch.tsx` hoặc `PrintableConsignmentCount.tsx`:
   - Bảng sản phẩm bị cắt ngang giữa dòng (`<tr>`), phần trên của chữ nằm ở cuối trang 1, phần dưới ở đầu trang 2.
   - Trang 2 không tự động lặp lại dòng tiêu đề bảng (`<thead>`).
   - Khối Tổng cộng tiền hàng, Thông tin chuyển khoản và 4 ô Chữ ký bị tách rời nhau hoặc trôi lẻ loi sang trang tiếp theo.
   - Khung giấy A4 đặt cứng `min-h-[297mm]` ngay cả khi in khiến trình duyệt tính toán chiều cao trang in bị lệch.

### Nguyên nhân gốc rễ
- Thiếu các quy tắc phân trang CSS `@media print` chuyên biệt cho bảng dữ liệu dài (`display: table-header-group`, `break-inside: avoid` trên `tr`) và thiếu wrapper khóa khối (`print-keep-together` với `break-inside: avoid; page-break-inside: avoid`) bao quanh cụm Tổng tiền + Ngân hàng + Chữ ký cuối đơn.

### Cách khắc phục
1. Bổ sung CSS `@media print` chuẩn A4 vào `src/app/dashboard/sales/print/page.tsx`, `PrintableConsignmentDispatch.tsx`, và `PrintableConsignmentCount.tsx`:
   - `thead { display: table-header-group !important; }` để tự động lặp lại header bảng ở đầu mỗi trang mới.
   - `tr { break-inside: avoid !important; page-break-inside: avoid !important; }` để không bao giờ cắt đôi dòng sản phẩm.
   - `.print-keep-together { break-inside: avoid !important; page-break-inside: avoid !important; }` bọc quanh toàn bộ khối Tổng tiền + Thông tin thanh toán + 4 cột Chữ ký để luôn đi liền nhau.
2. Thêm `print:min-h-0` trên khung A4 wrapper để giải phóng chiều cao cố định khi xuất ra máy in/PDF nhiều trang.

### Bài học
> ⚠️ **RULE 149: Mọi mẫu in chứng từ A4 có bảng danh sách động (Đơn bán hàng, Đơn ký gửi, Phiếu xuất kho, Biên bản kiểm kê) BẮT BUỘC phải khai báo `@media print` gồm `thead { display: table-header-group }`, `tr { break-inside: avoid }` và bọc cụm Tổng cộng + Chữ ký trong khối `.print-keep-together { break-inside: avoid; page-break-inside: avoid }` kèm `print:min-h-0` trên container gốc để chống gãy trang khi đơn hàng kéo dài nhiều trang.**



---

## BUG-150: Lỗi Vercel Build (Turbopack) Do Client Component Import Runtime Function Từ `session.ts` & Sync Export Trong File `'use server'`

**Ngày:** 2026-11-10
**Severity:** 🔴 High — Chặn quá trình build production trên Vercel (`next build`)

### Triệu chứng
1. `./wine-erp/src/app/dashboard/warehouse/actions-sample.ts:61:17`: `Server Actions must be async functions` tại hàm helper đồng bộ `export function parseSampleInspection(...)`.
2. `./wine-erp/src/lib/session.ts:2:1`: `You're importing a component that needs "next/headers"` và hàng loạt lỗi `Module not found: Can't resolve 'dns' | 'fs' | 'net' | 'tls'` từ `node_modules/pg` trong chuỗi import `Sidebar.tsx [Client Component Browser] -> src/lib/session.ts -> src/lib/db.ts`.
3. `src/app/dashboard/consignment/ConsignmentClient.tsx(211,21)`: Lỗi TypeScript `Type 'string' is not assignable to type '"warehouses" | "sales" | ...'` khi truyền mảng điều kiện vào `StatusTabs`.

### Nguyên nhân gốc rễ
1. Trong file có directive `'use server'` (`actions-sample.ts`), mọi hàm được `export` đều bị Next.js coi là Server Action và bắt buộc phải là `async function`. Hàm nội bộ `parseSampleInspection` là hàm đồng bộ nhưng lại gắn từ khóa `export`.
2. `Sidebar.tsx` là Client Component (`'use client'`) nhưng lại import hàm runtime `hasPermission` từ `@/lib/session` (`import { type SessionUser, hasPermission } from '@/lib/session'`). Khi import giá trị runtime (không phải `import type`), Turbopack kéo toàn bộ `session.ts` (vốn import `next/headers` và `prisma`/`pg`) vào bundle trình duyệt.
3. Trong `ConsignmentClient.tsx`, phần tử `{ value: 'sales', label: ... }` trong toán tử spread thiếu `as const` khiến TypeScript suy diễn kiểu `value` thành `string` chung thay vì literal `'sales'`.

### Cách khắc phục
1. Bỏ từ khóa `export` khỏi hàm helper nội bộ `function parseSampleInspection` trong `src/app/dashboard/warehouse/actions-sample.ts`.
2. Trong `src/components/layout/Sidebar.tsx`, chuyển về `import type { SessionUser } from '@/lib/session'` và tách hàm thuần kiểm tra quyền phía client `hasClientPermission` ngay tại `Sidebar.tsx` để không kéo module server `session.ts` vào bundle trình duyệt.
3. Thêm `'sales' as const` tại `src/app/dashboard/consignment/ConsignmentClient.tsx`.

### Bài học
> ⚠️ **RULE 150: Tuyệt đối KHÔNG import hàm hoặc biến runtime từ `@/lib/session` hay `@/lib/db` vào bất kỳ file `'use client'` nào (chỉ được phép dùng `import type { SessionUser } from '@/lib/session'`); đồng thời không bao giờ `export` hàm đồng bộ (sync function) trong file có directive `'use server'`.**

---

## BUG-151: Vi Phạm Luật React Hooks (Early Return Trước Hook) & Export Non-Async Function Trong File 'use server'

**Ngày:** 2026-11-14
**Severity:** High — Crash client modal / lỗi ESLint `react-hooks/rules-of-hooks` và fail build Next.js `'use server'`

### Triệu chứng
- `ProcurementCashFlowModal.tsx` và `AddUnlistedModal.tsx` đặt `if (!open) return null` / `if (!isOpen) return null` phía trước `useState`, `useMemo`, `useEffect`.
- `contracts/template-actions.ts` (`'use server'`) export trực tiếp constant object `CONTRACT_TEMPLATES` và type `ContractTemplateDefinition`.

### Cách fix
1. Di chuyển guard `if (!open) return null` / `if (!isOpen) return null` xuống sau tất cả các Hooks (và bảo vệ thân `useEffect` bằng `if (!isOpen) return`).
2. Tách `CONTRACT_TEMPLATES` & `ContractTemplateDefinition` sang file thuần `src/app/dashboard/contracts/contract-templates.ts`, cập nhật imports tại `template-actions.ts`, `ContractTemplatesTab.tsx`, `CreateFromTemplateDrawer.tsx`.

### Bài học
> ⚠️ **RULE 151: Mọi Hook (`useState`, `useMemo`, `useEffect`) trong React component PHẢI luôn được gọi vô điều kiện ở đầu hàm trước bất kỳ lệnh `return` sớm nào; mọi constant/type phục vụ UI không được export từ file `'use server'`.**

---

## BUG-152: Thiếu Auth/RBAC Guards Trên AI Vault, API Routes, Server Actions Kho/Vận Hành & Lỗi Decimal Serialization

**Ngày:** 2026-11-14
**Severity:** Critical — Cho phép truy cập API/Server Action không xác thực hoặc làm crash RSC khi trả về `Prisma.Decimal`

### Triệu chứng
- Một số API endpoints (`api/ai/*`, `api/*-analysis`, `api/purchase-suggestion`, `api/qr-print`, `api/export/quotation-pdf`) và Server Actions (`ai/vault-actions.ts`, `ai/ai-actions.ts`, `warehouse/actions-do.ts`, `actions-gr.ts`, `agency`, `allocation`, `costing`, `delivery`, `kpi`, `qr-codes`, `stamps`) thiếu kiểm tra `requireAuth()` / permission guard.
- `api/r2-file/[...path]` thiếu kiểm tra path traversal (`..`, URL-encoded traversal) và thiếu header `X-Content-Type-Options: nosniff`.
- `warehouse/actions-posm.ts` và `warehouse/actions-sample.ts` trả về raw `Prisma.Decimal` chưa qua `serialize(...)`.

### Cách fix
1. Bổ sung `requireAuth()` (kèm `hasPermission` ở các luồng nhạy cảm) cho toàn bộ API routes & Server Actions nêu trên (bao gồm `allocateStampsToPO`, `template-actions.ts`).
2. Chặn path traversal và bổ sung `X-Content-Type-Options: nosniff` trong `api/r2-file/[...path]/route.ts`.
3. Bọc kết quả trả về trong `warehouse/actions-posm.ts` và `actions-sample.ts` bằng `serialize(...)`.

### Bài học
> ⚠️ **RULE 152: Mọi API route (trừ webhook có chữ ký riêng / public link token) và mọi Server Action đọc/ghi dữ liệu PHẢI gọi `requireAuth()` ở dòng đầu tiên; mọi route proxy file tĩnh PHẢI chống path traversal + gắn `nosniff`, và mọi dữ liệu chứa `Prisma.Decimal` PHẢI đi qua `serialize()`.**

---

## BUG-153: Duyệt SO Thiếu Chặn Kho Cấm Bán / Lệch Pháp Nhân & Lỗi parseVal Nhân 100 Giá Trị Thập Phân Ở Module Margin

**Ngày:** 2026-11-14
**Severity:** High — Xuất nhầm kho kiểm dịch `WH-TA-TT` / kho khác pháp nhân khi duyệt SO, và sai lệch giá 100 lần khi mô phỏng Margin

### Triệu chứng
- `approveSalesOrder` (`sales/actions.ts`) không chặn kho `WH-TA-TT` hoặc kho có `allowSales === false` hoặc `warehouse.legalEntityId !== so.legalEntityId`.
- `parseVal` trong `margin/actions.ts` xóa toàn bộ dấu chấm trước khi parse, khiến chuỗi thập phân kiểu `"850000.00"` bị biến thành `85000000`.

### Cách fix
1. Siết validation trong `approveSalesOrder` để loại `WH-TA-TT`, chặn kho `allowSales === false`, kiểm tra khớp `legalEntityId`, và loại `WH-TA-TT` khỏi query chọn kho mặc định.
2. Đổi `parseVal` thành `parsePriceNumber` hỗ trợ đúng định dạng thập phân `.00` vs dấu phân cách hàng nghìn.

### Bài học
> ⚠️ **RULE 153: Luồng duyệt SO phải đối soát đồng thời trạng thái cho phép xuất bán của kho (`allowSales`, khác `WH-TA-TT`) và khớp pháp nhân với đơn hàng (`legalEntityId`); parser số tiền tuyệt đối không xóa mù dấu chấm thập phân.**

---

## BUG-154: Sinh Mã Chứng Từ Bằng count() + 1 Gây Trùng Mã & Lỗi Chuỗi Lịch Sử JE-COGS-20266-* Che Khuất Mã Tuần Tự

**Ngày:** 2026-11-14
**Severity:** High — Unique constraint violation khi xóa bản ghi hoặc sinh bút toán COGS (`JE-COGS-*`)

### Triệu chứng
- Nhiều phân hệ (`hr`, `consignment`, `delivery`, `finance`, `payment-requests`, `pos`, `quotations`, `sales`) sinh mã chứng từ bằng `count() + 1`, dẫn tới trùng mã khi bảng từng có bản ghi bị xóa.
- Dùng `findFirst({ orderBy: { entryNo: 'desc' } })` bị thất bại khi bảng `JournalEntry` tồn tại mã lịch sử dạng `JE-COGS-20266-69rdla` đứng trên `JE-COGS-00198` theo thứ tự chữ cái (ASCII `'2' > '0'`), khiến generator không thấy `00198` và quay về sinh `JE-COGS-000001` gây trùng khóa chính.

### Cách fix
- Tạo helper dùng chung `generateNextDocCode` (`src/lib/doc-code.ts`) ưu tiên quét `findMany({ where: { [field]: { startsWith: prefix } }, select: { [field]: true } })`, lọc đúng biểu thức chính quy `^<prefix>(\d+)$` để tìm giá trị số lớn nhất thực sự (giữ fallback `findFirst` và `count()` cho mock unit test không có `findMany`).

### Bài học
> ⚠️ **RULE 154: Tuyệt đối không sinh mã chứng từ tuần tự bằng `count() + 1` hay `findFirst` `orderBy: desc` đơn thuần khi có hậu tố khác quy chuẩn; luôn quét & lọc bằng regex `^<prefix>(\d+)$` qua `generateNextDocCode` để tìm đúng số thứ tự lớn nhất.**

---

## BUG-155: Rủi Ro XSS Khi Render HTML Chưa Lọc Trong MarkdownViewer

**Ngày:** 2026-11-14
**Severity:** High — Stored/Reflected XSS tiềm ẩn khi hiển thị nội dung markdown/SOP bằng `dangerouslySetInnerHTML`

### Triệu chứng
- `MarkdownViewer.tsx` render HTML qua `dangerouslySetInnerHTML` không có lớp lọc thẻ/thuộc tính nguy hiểm (`<script>`, `<iframe>`, `on*`, `javascript:`), và fallback `<pre>` không escape HTML.

### Cách fix
- Bổ sung hàm `sanitizeMarkdownHtml` trong `src/components/ui/MarkdownViewer.tsx` loại bỏ `<script>`, `<style>`, `<iframe>`, `<object>`, `<embed>`, event handlers `on*=`, và URL `javascript:`/`data:text/html`, kèm escape HTML cho fallback `<pre>`.

### Bài học
> ⚠️ **RULE 155: Mọi chỗ sử dụng `dangerouslySetInnerHTML` trong UI bắt buộc phải đi qua hàm sanitize (`sanitizeMarkdownHtml` hoặc equivalent) và được bảo vệ bằng regression test chống payload `<script>` / `onerror=` / `javascript:`.**

---

## BUG-156: Bản In Modal Bị Trắng Trang & Bị Cắt Bảng Do Quy Tắc @media print Trong globals.css

**Ngày:** 2026-11-14
**Severity:** Medium — Người dùng bấm in trong các modal chứng từ ra trang trắng hoặc bảng bị cắt giữa trang

### Triệu chứng
- `globals.css` đặt `[role="dialog"] { display: none !important }` và `.fixed { display: none !important }` trong `@media print`, vô tình ẩn luôn cả các modal xem trước bản in.
- Quy tắc `table { page-break-inside: avoid }` làm trình duyệt đẩy cả bảng lớn sang trang mới hoặc cắt cụt nội dung.

### Cách fix
1. Cập nhật `@media print` trong `src/app/globals.css`: loại trừ `[role="dialog"]:not(.print-modal):not(.print-keep)` và `.fixed:not(.print-modal):not([class*="print:static"])`; chuyển table print sang `table { page-break-inside: auto }`, `thead { display: table-header-group }`, `tr { page-break-inside: avoid }`.
2. Gắn class `print-modal` (và `print-keep` / `no-print`) cho toàn bộ 8 modal in (`PosmInventoryTab`, `PrintableConsignmentCount`, `PrintableConsignmentDispatch`, `PrintablePaymentRequest`, `PrintableAuditReport`, `StampsClient`, `MarkdownDocModal`, `SopDetailModal`).

### Bài học
> ⚠️ **RULE 156: Quy tắc `@media print` ẩn modal overlay PHẢI giữ ngoại lệ `.print-modal` / `.print-keep`, và phân trang bảng khi in chỉ đặt `page-break-inside: avoid` ở mức `<tr>` thay vì toàn bộ `<table>`.**

---

## BUG-157: Lỗi UI/UX Toàn Hệ Thống — window.prompt, Vi Phạm Purple Ban, Tương Phản Nút #0891B2, Đa Thẻ H1, Hick's Law & Thiếu i18n Header

**Ngày:** 2026-11-14
**Severity:** Medium — Trải nghiệm thiếu đồng bộ Light Design System, vi phạm WCAG AA/SEO và lỗi iOS auto-zoom

### Triệu chứng
- `SalesClient.tsx` còn 3 lời gọi `window.prompt(...)` cho lý do miễn VAT và tạo/sửa số hóa đơn.
- Tồn tại màu tím/indigo (`indigo-*`, `#7C3AED`, `#C084FC`) tại `TastingNotesCatalog.tsx`, `SettingsClient.tsx`, `lib/notifications.ts`.
- Nhiều nút active/primary dùng `#0891B2` nền với chữ trắng (tương phản < 4.5:1) hoặc `bg-slate-900`/`800`.
- `ShowroomCountClient.tsx` dùng tới 3 thẻ `<h1>` (SEO issue) và ký tự Unicode `☐`; `CeoOverviewContent.tsx` dùng > 5 `<Link>` (Hick's Law); `CRMClient.tsx` mutate style trực tiếp bằng `onMouseEnter`/`onMouseLeave`; `Header.tsx` thiếu i18n đầy đủ và thiếu đóng bằng `Escape` / `text-base sm:text-sm` trên mobile drawer.

### Cách fix
1. Thay 3 `window.prompt` trong `SalesClient.tsx` bằng controlled Light Design System modal (`promptModal` state).
2. Xóa sạch `indigo-*`/`#7C3AED`/`#C084FC` sang palette Cyan/Sky/Teal; nâng nền nút chữ trắng sang `#0E7490` (WCAG AA); chuyển `<Link>` phụ ở `CeoOverviewContent` sang `<button>`; giữ duy nhất 1 `<h1>` tại `ShowroomCountClient.tsx` và dùng icon Lucide `<Square />`.
3. Chuẩn hóa bo góc (`rounded-lg`/`rounded-md`), hover Tailwind (`hover:border-[#0891B2]`), i18n/Escape/`text-base sm:text-sm` cho `Header.tsx`.

### Bài học
> ⚠️ **RULE 157: Tuyệt đối cấm `window.prompt`/class màu tím (`indigo`/`purple`), nút chữ trắng giữ tối thiểu `#0E7490`, mỗi route chỉ có duy nhất 1 `<h1>`, và mọi drawer input trên mobile phải đặt `text-base sm:text-sm`.**

---

## BUG-158: Middleware Chuyển Hướng Nhầm /partner-login Của Đối Tác Ngoại Bộ Về Trang /login Nhân Viên

**Ngày:** 2026-11-15
**Severity:** High — Đối tác ngoại bộ bị chặn không thể truy cập cổng đăng nhập `/partner-login`

### Triệu chứng
- Người dùng chưa đăng nhập hoặc trình duyệt kiểm thử E2E truy cập `/partner-login` bị middleware chuyển hướng `307`/`302` sang `/login` (trang đăng nhập nhân viên nội bộ).

### Nguyên nhân gốc rễ
- Trong `wine-erp/src/middleware.ts`, biến `isAgencyPath` chỉ kiểm tra `request.nextUrl.pathname.startsWith('/portal')` mà bỏ sót `request.nextUrl.pathname.startsWith('/partner-login')`.
- Khi thiếu danh sách bypass cho `/partner-login`, luồng kiểm tra session Supabase nội bộ chạy trước và đẩy request chưa có session nhân viên về `/login`.

### Cách fix
1. Cập nhật `isAgencyPath` trong `wine-erp/src/middleware.ts` (dòng 78–80) để bao gồm cả `request.nextUrl.pathname.startsWith('/portal') || request.nextUrl.pathname.startsWith('/partner-login')`.
2. Bổ sung kiểm thử hồi quy `REG-06: Middleware /partner-login agency bypass` trong `wine-erp/test/audit-regressions.test.ts` (kèm timeout `15_000` ms cho cold dynamic import).

### Bài học
> **RULE 158: Mọi route xác thực dành riêng cho đối tác ngoại bộ (như `/partner-login`, `/portal`) PHẢI được khai báo đầy đủ trong nhánh bypass auth nội bộ của `src/middleware.ts` để không bị redirect nhầm về `/login` của nhân viên.**

---

## BUG-159: Lỗi React Hydration #418 Trên Production Do 138 Lời Gọi .toLocaleString() Không Chỉ Định Locale Trong 19 Client Components

**Ngày:** 2026-11-15
**Severity:** High — `Minified React error #418 (args[]=text)` xuất hiện trên `/dashboard`, `/dashboard/procurement`, `/dashboard/warehouse` ở bản production `next start`

### Triệu chứng
- Trên bản build production (`npx next start`) chạy trên Windows Node SSR và mở bằng headless Chromium/Edge, trình duyệt ghi nhận `pageerror`: `Minified React error #418` (`text` mismatch) tại `/dashboard`, `/dashboard/procurement`, `/dashboard/warehouse` (và lan sang route kế tiếp nếu điều hướng sớm trước khi hydrate xong).

### Nguyên nhân gốc rễ
- Toàn hệ thống có **138 lời gọi `.toLocaleString()` rỗng tham số** rải rác trong **19 Client Components** (`.tsx`), ví dụ `DataPagination.tsx`, `CeoOverviewContent.tsx`, `SkuAnalyticsDashboard.tsx`, `ProcurementClient.tsx`, `FinanceClient.tsx`, `WarehouseClient.tsx` và các tab kho/thanh toán/kiểm kê.
- Node.js trên Windows định dạng `.toLocaleString()` theo locale hệ điều hành `vi-VN` (`1.469`, `29.792,72`), trong khi headless Chromium/Edge mặc định dùng `en-US` (`1,469`, `29,792.72`), làm chuỗi DOM server SSR và client hydration lệch nhau.

### Cách fix
1. Chuẩn hóa toàn bộ **138 lời gọi** `.toLocaleString()` rỗng tham số trên toàn bộ **19 file `.tsx`** trong `wine-erp/src` sang `.toLocaleString('vi-VN')`.
2. Bổ sung test hồi quy tĩnh `REG-07: No bare .toLocaleString() in TSX components (SSR/Client hydration safety)` trong `wine-erp/test/audit-regressions.test.ts`, quét đệ quy `src/**/*.tsx` để chặn regex `/\.toLocale(?:String|DateString|TimeString)\(\)/`.

### Bài học
> **RULE 159: Tuyệt đối cấm gọi `.toLocaleString()`, `.toLocaleDateString()`, `.toLocaleTimeString()` rỗng tham số trong các component `.tsx` — bắt buộc truyền locale tường minh (`'vi-VN'` hoặc biến locale đồng bộ) hoặc dùng helper `formatNumber`/`formatCurrency` để tránh lỗi React Hydration `#418` giữa Node SSR và trình duyệt.**

---

## BUG-160: Sai Lệch Thuế VAT Kênh Bán Lẻ, Bỏ Sót orderDiscount, Kẹt ERR:13 Khi Đẩy Lại Nháp VNPT & Rủi Ro Thuế 8% Tên Tự Công Bố

**Ngày:** 2026-11-17
**Severity:** Critical — Đẩy sai tổng tiền hóa đơn +10%/+8% cho kênh bán lẻ, kẹt `ERR:13` khi sửa nháp và nguy cơ xuất toán thuế 8%

### Triệu chứng
- Đơn kênh `RETAIL`, `DIRECT_INDIVIDUAL`, `POS` (giá dòng đã bao gồm VAT) khi đẩy nháp VNPT hoặc xuất Excel VNPT bị cộng thêm 10%/8% VAT lần thứ hai (VD: `SO-2608-0153` tổng thu `4.690.000 đ` bị đẩy thành `5.159.000 đ`).
- Đơn có `orderDiscount > 0` bị bỏ sót chiết khấu toàn đơn khi đẩy VNPT; đơn có chiết khấu lẻ thập phân có thể lệch 1–3 đ giữa `<HHDVu><ThTien>` và `<LTSuat>/<TgTCThue>`.
- Trên VNPT TT78, hàm `deleteInvoiceByFkey` trả `ERR:5` và `updateInvoice` đã deprecated; sau khi hủy nháp cục bộ hoặc bấm cập nhật lại bản nháp trên UI, hệ thống giữ nguyên `SO_${soNo}` nên bị chặn `ERR:13` (Trùng khóa FKey).
- Hàm `parseVnptResponse` cắt chuỗi theo `-` và `_` làm đứt mã FKey chứa dấu gạch ngang (như `SO_SO-2609-0105`).
- Mã `L10035`, `L10036` (VAT 8%) bị map tiền tố `"Rượu vang không cồn..."` thay vì `"Nước uống không cồn..."` (như hóa đơn thật `C26TTA-00001232` của Thắng Ân), và thiếu 18 SKU active trong bảng ánh xạ TCB.
- `actions-vnpt.ts` còn export hàm đồng bộ `checkInvoiceDateDiscrepancy` trong file `'use server'`, thiếu kiểm tra RBAC/trạng thái đơn/miễn HĐ, và đồng bộ thành công chưa chuyển trạng thái SO sang `INVOICED`.

### Cách fix
1. Tạo helper chuẩn `calculateVnptInvoiceTotals` trong `src/lib/vnpt/xml-builder.ts` dùng chung cho `uploadDraftInvoiceToVnpt` (`actions-vnpt.ts`) và `exportVnptInvoiceExcel` (`sales/actions.ts`): tự động tách giá trước thuế cho `RETAIL`/`DIRECT_INDIVIDUAL`/`POS`, gộp chiết khấu dòng + `orderDiscount`, giữ tối đa 2 chữ số thập phân ở `<DGia>`, gắn `<TChat>2</TChat>` cho hàng mẫu `0đ`, loại bỏ `<TTKhac>` dưới `<DLHDon>` (tránh lỗi XSD `The element 'DLHDon' has invalid child element 'TTKhac'` trên cổng production VNPT), và cộng tổng `<LTSuat>`/`<TToan>` từ chính các dòng đã làm tròn nguyên.
2. Nâng cấp `actions-vnpt.ts` & `api/cron/sync-vnpt/route.ts`: thêm RBAC guard, chặn trạng thái chưa duyệt và đơn `isInvoiceExempt`, bỏ export đồng bộ khỏi file `'use server'`, tự động kiểm tra trạng thái ký số và tăng phiên bản FKey (`_V2.._V10`) khi gặp `ERR:13`, cập nhật `SalesOrder.status = 'INVOICED'` khi đồng bộ thành công.
3. Sửa `parseVnptResponse` và bổ sung `ERR:23` trong `src/lib/vnpt/vnpt-client.ts`; cập nhật `L10035`/`L10036` sang `"Nước uống không cồn..."`, bổ sung 18 SKU vào `src/lib/vnpt/product-invoice-names.ts` (tổng 169 SKU) kèm tiền tố TCB fallback theo `wineType`.
4. Bổ sung bộ test đơn vị `wine-erp/test/vnpt-invoice.test.ts`.

### Bài học
> **RULE 160: Mọi luồng đẩy API và xuất Excel hóa đơn điện tử (VNPT) BẮT BUỘC dùng chung công thức tách thuế VAT-inclusive cho kênh bán lẻ (`RETAIL`, `DIRECT_INDIVIDUAL`, `POS`), áp dụng đủ `orderDiscount`, tính tổng XML từ số đã làm tròn từng dòng, không gắn tên 'Rượu vang' cho mặt hàng hưởng VAT 8%, và hỗ trợ tự tăng phiên bản FKey (`_V2..`) sau khi xác minh chưa ký số nếu cổng TT78 không cho xóa nháp qua API.**

---

## BUG-161: Audit Toàn Hệ Thống — Native Confirm/Prompt Còn Sót, Sinh Mã count()+1, Thiếu requireAuth() & Bare toLocaleString()

**Ngày:** 2026-11-18
**Severity:** High — Lỗ hổng phân quyền Server Actions, nguy cơ trùng mã chứng từ và vi phạm chuẩn Light Design System v4.2

### Triệu chứng
- Vẫn còn `window.confirm()` tại `ParentPaymentImportTab.tsx` và 9 lệnh `prompt()` gốc trình duyệt tại `CustomerRulesTab.tsx` (4), `ProposalsClient.tsx` (4), `WarehouseMapTab.tsx` (1).
- `ExcelImportDialog.tsx` dùng viền `1px solid #FFFFFF` trên nền trắng; `TransferDetailDrawer.tsx` chứa 2 thẻ `<h1>` trong mẫu xem trước bản in; `ShowroomCountClient.tsx` còn 4 ký tự Unicode `✓`; `warehouse/i18n.ts` và 10 module server/API còn gọi `.toLocaleString()` không truyền locale.
- `crm/actions.ts` (`createComplaintTicket`, `quickCreateLeadCustomer`), `procurement/actions.ts` (`importPOFromExcel`), `warehouse/actions-inspection.ts` vẫn sinh mã chứng từ bằng `count() + 1` dễ đụng khóa Unique khi xóa/đồng thời.
- 11 module Server Actions (`contracts`, `declarations`, `market-price`, `media`, `shipment-actions`, `reports`, `actions-stock-velocity`, `sop`, `ai`, `audit-log`, `crm` complaint actions) thiếu gọi `await requireAuth()` ở điểm vào.

### Cách fix
1. Thay toàn bộ native `window.confirm` / `prompt` trong `ParentPaymentImportTab`, `CustomerRulesTab`, `ProposalsClient`, `WarehouseMapTab` bằng `useConfirmDialog` hoặc controlled Pure Light UI modal hỗ trợ `Escape` & validate.
2. Sửa viền `#FFFFFF` -> `#E2E8F0` (`ExcelImportDialog`), `<h1>` -> `<h2>` (`TransferDetailDrawer`), thay Unicode `✓` -> `<Check />` Lucide (`ShowroomCountClient`), và truyền locale `'vi-VN'`/`'en-US'` vào toàn bộ `.toLocaleString()` còn lại trong `src/app` và `src/lib`.
3. Chuyển các hàm sinh mã trong `crm/actions.ts`, `procurement/actions.ts`, `warehouse/actions-inspection.ts` sang `generateNextDocCode(prisma.<model>, ...)`.
4. Bổ sung `await requireAuth()` cho toàn bộ mutation/query nhạy cảm tại 11 file Server Actions trên và cập nhật mock `@/lib/session` trong `test/business/sop-actions.test.ts` kèm test hồi quy `REG-08`, `REG-09` trong `test/audit-regressions.test.ts`.

### Bài học
> **RULE 161: Mọi tab/modal mới thêm sau đợt chuẩn hóa Design System (như `ParentPaymentImportTab`) PHẢI kiểm tra lại bằng audit tự động để bảo đảm 0 `window.confirm`/`prompt`, 0 `count() + 1`, 0 Server Action mutation thiếu `requireAuth()` và 0 `.toLocaleString()` rỗng.**

---

## BUG-162: Bản In Phiếu Xuất POSM Bị Trắng Trang 1/1 Do visibility:hidden + position:fixed Trong DashboardShell

**Ngày:** 2026-11-23
**Severity:** High — Không thể in Phiếu Xuất Kho POSM tại `/dashboard/warehouse`

### Triệu chứng
- Khi bấm **In Phiếu Xuất (Print)** trong modal Phiếu Xuất Kho POSM (`PosmInventoryTab.tsx`), hộp thoại Print Preview của trình duyệt hiển thị hoàn toàn **trắng trang (1/1)** ngoài header/footer mặc định.
- Ngoài ra, `DashboardShell.tsx` giữ `h-screen overflow-hidden` khi in và các modal in ở `CreateSODrawer`, `EditSODrawer`, `TransferDetailDrawer` thiếu `print:static print:inset-auto print:overflow-visible` nên dễ bị cắt khi in nhiều trang.

### Nguyên nhân gốc
1. `PosmInventoryTab.tsx` dùng `<style jsx global>` với `body * { visibility: hidden !important; }` và ép `#posm-print-voucher` thành `position: fixed !important; top: 0; left: 0;`, trong khi phần tử này nằm lồng bên trong `DashboardShell` (`h-screen overflow-hidden`) và container modal (`overflow-hidden animate-in fade-in zoom-in-95`). Thuộc tính `overflow-hidden` và `transform` khiến vùng in `position: fixed` bị cắt hoặc ẩn khỏi trang in.
2. `globals.css` chưa reset `html, body { height: auto !important; overflow: visible !important; }` trong `@media print`.

### Cách fix
1. Cập nhật `wine-erp/src/app/dashboard/warehouse/PosmInventoryTab.tsx`: bỏ `<style jsx global>` và `visibility: hidden`, dùng `createPortal` gắn vùng in vào `document.body` với class `.print-portal-root hidden print:block`, dùng chung JSX `voucherPaper` với modal xem trước.
2. Cập nhật `wine-erp/src/app/globals.css`: reset `html, body` trong `@media print` và thêm quy tắc `body:has(.print-portal-root) > *:not(.print-portal-root) { display: none !important; }`.
3. Cập nhật `wine-erp/src/components/layout/DashboardShell.tsx`: bổ sung `print:block print:h-auto print:overflow-visible` trên wrapper chính và `print:overflow-visible` trên cột nội dung/`<main>`.
4. Bổ sung `print:static print:inset-auto print:overflow-visible` cho modal in của `CreateSODrawer.tsx`, `EditSODrawer.tsx` và `TransferDetailDrawer.tsx`.

### Bài học
> **RULE 162: Tuyệt đối KHÔNG dùng `body * { visibility: hidden }` kết hợp `position: fixed` bên trong `DashboardShell` (`h-screen overflow-hidden`) để in modal. Hãy dùng `createPortal` gắn vùng in trực tiếp vào `document.body` với `.print-portal-root`, hoặc đặt `print:static print:inset-auto print:overflow-visible` đồng bộ từ `DashboardShell` xuống modal in.**

---

## BUG-163: Phiếu Xuất Kho POSM Sai Tên Pháp Nhân Do Thiếu Commit actions-posm.ts/schema.prisma & Bản In Trắng Trang Trên Cốc Cốc/Chromium

**Ngày:** 2026-11-26
**Severity:** High — Sai pháp nhân trên Phiếu Xuất Kho POSM (`CÔNG TY TNHH LY'S CELLAR` thay vì `CÔNG TY TNHH HẦM RƯỢU LY'S`) và bản in vẫn trắng trang 1/1 trên trình duyệt Cốc Cốc/Chromium

### Triệu chứng
- Trên production (`lyscellars.io.vn/dashboard/warehouse`), Phiếu Xuất Kho POSM hiển thị tên pháp nhân sai (`CÔNG TY TNHH LY'S CELLAR`) và đơn vị xuất `Kho Tổng Ly's Cellar (Khu Vực POSM)` thay vì dữ liệu pháp nhân thật từ `LegalEntity` (`CÔNG TY TNHH HẦM RƯỢU LY'S` / `CÔNG TY CỔ PHẦN THƯƠNG MẠI THẮNG ÂN`).
- Khi bấm **In Phiếu Xuất (Print)** trên trình duyệt Cốc Cốc/Chromium, Print Preview vẫn hiển thị trắng trang 1/1 dù đã dùng `.print-portal-root` trong commit `83ebd00`.

### Nguyên nhân gốc
1. Commit `d9fc945` cập nhật `PosmInventoryTab.tsx` để gọi `getPosmLegalEntities` và `createPosmBatchTransaction`, nhưng bỏ sót `wine-erp/src/app/dashboard/warehouse/actions-posm.ts` và `wine-erp/prisma/schema.prisma` ở trạng thái chưa commit/push, khiến Vercel build fail và production giữ nguyên bản deploy cũ với tên công ty hardcode sai.
2. Cơ chế in `window.print()` kết hợp `body:has(.print-portal-root)` và `globals.css` vẫn phụ thuộc chặt vào layout/CSS toàn trang (`DashboardShell`, Tailwind v4 `@media print`, `:has()` selector, trùng `id`), dẫn đến trắng trang trên Cốc Cốc/một số phiên bản Chromium.

### Cách fix
1. Cập nhật `wine-erp/src/app/dashboard/warehouse/PosmInventoryTab.tsx`: thay cơ chế `createPortal` + `window.print()` bằng **Isolated Hidden Iframe A4 Print Engine** (`buildPosmVoucherPrintHtml` + `printPosmVoucher` ghi tài liệu HTML5/CSS `@page` độc lập vào `<iframe>` ẩn và gọi `frameWindow.print()`), đồng thời escape HTML toàn bộ dữ liệu động và ưu tiên pháp nhân `LC` (`CÔNG TY TNHH HẦM RƯỢU LY'S`, MST `0109902863`) hoặc `TA`.
2. Bổ sung `await requireAuth()` cho `getPosmLegalEntities()` trong `wine-erp/src/app/dashboard/warehouse/actions-posm.ts` và đồng bộ `actions-posm.ts` + `schema.prisma` để triển khai production không bị thiếu export.

### Bài học
> **RULE 163: Khi thêm export mới ở Server Actions (`actions-*.ts`) hoặc trường mới ở `schema.prisma` được UI import, PHẢI commit/push đồng bộ cùng với Client Component và kiểm tra `npm run build` trước khi kết thúc. Với modal in phiếu A4 chuẩn 02-VT, ưu tiên Isolated Hidden `<iframe>` tự chứa HTML+CSS thay vì chia sẻ DOM/CSS với `DashboardShell`.**

---

## BUG-164: Production Stuck Trên Bản Cũ Vì vercel.json Thêm Cron Thứ 3 Dưới 1 Ngày (Tái Diễn BUG-110) & Route In POSM Độc Lập

**Ngày:** 2026-11-27
**Severity:** High — Toàn bộ các commit từ 21/11 đến 27/11 (gồm sửa tên pháp nhân và sửa in POSM) không được Vercel deploy lên `lyscellars.io.vn`

### Triệu chứng
- Dù đã commit và push bản sửa `PosmInventoryTab.tsx` và `actions-posm.ts` lên `origin/main`, trang production `https://www.lyscellars.io.vn` vẫn phục vụ build cũ từ 19/11/2026 (`age: ~682,428s`), dẫn đến Phiếu Xuất Kho POSM vẫn hiển thị `CÔNG TY TNHH LY'S CELLAR` và lỗi trắng trang khi in.
- Ngoài ra, hidden iframe kích thước `0x0` với `opacity: 0` có nguy cơ bị Cốc Cốc/Chromium render khung in rỗng khi chặn viewport `0px`.

### Nguyên nhân gốc
1. **Tái diễn `BUG-110`**: Commit `d4d36d0` (21/11/2026) thêm cron job thứ 3 là `/api/cron/sync-knbs` với lịch `0 */2 * * *` (chạy mỗi 2 giờ) vào `wine-erp/vercel.json`. Gói Vercel Hobby giới hạn tối đa 2 cron jobs và mỗi cron chỉ chạy tối đa 1 lần/ngày nên Vercel Config Validator chặn toàn bộ deployment mới trước bước build.
2. Nút **In Phiếu Xuất (Print)** chưa mở route HTML độc lập chuyên dụng như các phân hệ Báo Giá / Phiếu Xuất Kho rượu (`/dashboard/warehouse/print`, `/api/export/quotation-pdf`).

### Cách fix
1. Gỡ `/api/cron/sync-knbs` khỏi `wine-erp/vercel.json`, chỉ giữ lại 2 daily crons (`/api/cron/compliance` và `/api/cron/reports`) hợp lệ trên gói Vercel Hobby.
2. Tạo template dùng chung `wine-erp/src/app/dashboard/warehouse/posm-print-template.ts` và route in độc lập `GET /api/export/posm-voucher` (`wine-erp/src/app/api/export/posm-voucher/route.ts`) có kiểm tra `requireAuth()`, truy vấn `LegalEntity` (`LC` `CÔNG TY TNHH HẦM RƯỢU LY'S` / `TA` `CÔNG TY CỔ PHẦN THƯƠNG MẠI THẮNG ÂN`) và tự động bật hộp thoại in.
3. Cập nhật `PosmInventoryTab.tsx`: bấm **In Phiếu Xuất (Print)** mở `/api/export/posm-voucher?docNo=...&legalEntityId=...` ở tab mới, kèm fallback offscreen iframe kích thước A4 đầy đủ (`794px × 1123px`, `left: -10000px`, `opacity: 1`) nếu trình duyệt chặn popup.

### Bài học
> **RULE 164: Trước khi kết luận một bản sửa đã lên production, PHẢI xác minh trực tiếp bằng HTTP response/route mới trên domain thật (`lyscellars.io.vn`). Không bao giờ thêm cron thứ 3 hoặc lịch `< 1 ngày` vào `wine-erp/vercel.json` trên gói Hobby; và với in phiếu A4 ổn định đa trình duyệt (Cốc Cốc/Chrome/Edge), ưu tiên route HTML độc lập `/api/export/...` kèm fallback iframe full-A4.**

---

## BUG-165: Lỗi Schema SalesOrderLine, Hardcode Giá 500k, Thiếu COGS & Thiếu Luồng Hoàn Hàng Ký Gửi

**Ngày:** 2026-12-01
**Severity:** High — Gãy luồng chốt bán ký gửi (crash runtime Prisma) & thiếu luồng hoàn hàng ký gửi ngắn/dài hạn

### Triệu chứng
- Hàm `sellFromConsignmentWarehouse()` truyền field không tồn tại trong schema `SalesOrderLine` (`qtyAllocated`, `lineTotal`) qua biến `lineData: any[]` nên TypeScript không bắt được, gây lỗi runtime khi tạo `SalesOrder` từ kho ký gửi.
- UI `CreateConsignmentSaleModal` hardcode đơn giá mặc định `500,000đ` thay vì kế thừa đơn giá từ Đơn Ký Gửi gốc / Bảng giá.
- `sellFromConsignmentWarehouse()` không tạo `DeliveryOrder`, không sinh bút toán giá vốn COGS (`632/156`) dù bước xuất DO ký gửi ban đầu đã bỏ qua COGS, không đồng bộ `ConsignmentStock`, và tự động tạo `ARInvoice` nội bộ (`CSG-INV-`) thay vì để Kế toán xuất hóa đơn VAT / VNPT trực tiếp trên Đơn bán chuẩn.
- `createARInvoiceForSO()` và `uploadDraftInvoiceToVnpt()` chưa chặn xuất hóa đơn trực tiếp lên đơn `CONSIGNMENT`.
- Chưa có luồng Hoàn Hàng Ký Gửi (tạo lệnh `TH-` → Thủ kho kiểm đếm thực nhận & nhập lại kệ kho nội bộ) cho case ký gửi ngắn hạn 1–5 ngày.

### Nguyên nhân gốc
1. Khai báo `const lineData: any[] = []` che khuất kiểm tra type của `prisma.salesOrder.create` đối với `SalesOrderLine`.
2. Luồng ký gửi ban đầu mới hoàn thiện chiều xuất đi (`INTERNAL` → `CONSIGNMENT`), chưa đóng vòng hoàn hàng (`CONSIGNMENT` → `INTERNAL`) và tất toán theo chuẩn xuất 1 Đơn bán hàng (`STANDARD` + `DO` + `COGS`) từ kho ký gửi.

### Cách fix
1. Sửa `sellFromConsignmentWarehouse()` dùng đúng các field hợp lệ của `SalesOrderLine` (`productId`, `qtyOrdered`, `unitPrice`, `priceSource`, `lineDiscountPct`, `vatRate`, `vintage`), tạo kèm `DeliveryOrder` (`DELIVERED`), gọi `generateDeliveryOrderCOGSJournal()`, cập nhật `ConsignmentStock` và bỏ tạo `ARInvoice` tự động để Kế toán xuất HĐ trên SO tại `/dashboard/sales?soId=<id>`.
2. Thêm `getConsignmentStockWithPrices()` kế thừa đơn giá/chiết khấu/VAT từ Đơn Ký Gửi gần nhất hoặc Bảng giá.
3. Bổ sung trọn bộ luồng Hoàn Hàng Ký Gửi (`createConsignmentReturn`, `getConsignmentReturnDetail`, `confirmConsignmentReturnReceipt`, `cancelConsignmentReturn`), in phiếu thu hồi A4 và Tất Toán 1-Chạm (`settleConsignmentOrder`).
4. Chặn xuất hóa đơn trực tiếp lên SO `CONSIGNMENT` ở cả `createARInvoiceForSO()` và `uploadDraftInvoiceToVnpt()`.

### Bài học
> **RULE 165: Tuyệt đối không dùng `: any[]` cho payload `prisma.<model>.create({ data: { lines: { create: ... } } })` — luôn dùng kiểu tường minh để TypeScript bắt ngay field sai schema. Mọi xuất bán từ Kho Ký Gửi phải đi qua cặp `SalesOrder (STANDARD)` + `DeliveryOrder` + `generateDeliveryOrderCOGSJournal()` để đồng bộ giá vốn 632/156 và xuất hóa đơn VNPT chuẩn.**


---

## BUG-166: Lỗi Nhập Kho Sai Vị Trí Chéo Kho, Thiếu Chỉnh Ngày Nhập Kho & Sai Quy Cách Thùng Khi PO Dùng Đơn Vị BOTTLE

**Ngày:** 2026-12-08
**Severity:** High — Tồn kho sau GR bị ghi vào kho khác (khiến điều chuyển báo 0 chai), không chỉnh được ngày nhập kho và hiển thị số thùng bằng số chai

### Triệu chứng
- Phiếu nhập `GR-2612-0001` (header ghi `WH-TA-TT` Kho Thường Tín) nhưng 10 `StockLot` lại gắn `locationId = CSG-DEFAULT` thuộc `WH-CSG-HR10038-01`, làm màn hình Lập Phiếu Chuyển Kho từ `WH-TA-TT` hiện `0 chai`.
- Không chọn/chỉnh được ngày nhập kho khi tạo hoặc xem chi tiết phiếu nhập kho.
- Khi PO có `uom = 'BOTTLE'`, quy cách 1 thùng bị tính thành `1` chai/thùng khiến số thùng bằng đúng số chai.

### Nguyên nhân gốc
1. `CreateGRDrawer` (`GoodsReceiptTab.tsx`) dùng `locationId: l.locationId || locs[0].id` khi đổi `warehouseId`, không reset `locationId` cũ nếu không thuộc kho mới; `createGoodsReceipt()` cũng thiếu validate `location.warehouseId === warehouseId` và thiếu `revalidateCache('transfers')`.
2. `createGoodsReceipt()` hardcode `now` cho `confirmedAt` / `receivedDate`, chưa có input ngày nhập và chưa có action `updateGoodsReceiptDate()`.
3. `getPOsForReceiving()`, `getGoodsReceipts()`, `getGRDetail()` gộp chung `CASE_1 || BOTTLE` thành `u = 1` thay vì lấy `product.unitsPerCase` khi `uom === 'BOTTLE'`.

### Cách fix
1. Reset `locationId` trong `CreateGRDrawer` nếu không thuộc danh sách vị trí của `warehouseId` mới; thêm kiểm tra `location.warehouseId === warehouseId` trong `createGoodsReceipt()` và gọi `revalidateCache('transfers')` khi `autoConfirm` hoặc `confirmGoodsReceipt()`.
2. Thêm trường `receivedDate` vào `GoodsReceiptCreateSchema`, `CreateGRDrawer`, `createGoodsReceipt()`, và thêm `updateGoodsReceiptDate()` + nút sửa ngày trong Drawer chi tiết GR (`GoodsReceiptTab.tsx`).
3. Tách helper `resolveUnitsPerCase(uom, productUnitsPerCase)` trong `warehouse/actions.ts` để `BOTTLE` lấy theo `product.unitsPerCase || 6`, chỉ `CASE_1` mới trả về `1`.
4. Chuyển 10 `StockLot` của `GR-2612-0001` về `LOC-TT-PALLET-1` (`WH-TA-TT`).

### Bài học
> **RULE 166: Mọi form có cascade `warehouseId -> locationId` phải reset `locationId` nếu không nằm trong danh sách vị trí của kho mới và phải validate `location.warehouseId === warehouseId` ở Server Action; chỉ `CASE_1` mới quy đổi `1 chai/thùng`, còn `BOTTLE` phải giữ nguyên `product.unitsPerCase`.**


---

## BUG-167: In Phiếu Chuyển Kho Nội Bộ Bị In Toàn Bộ Giao Diện Danh Sách Web Thay Vì Mẫu A4

**Ngày:** 2026-12-08
**Severity:** High — Khi bấm In / Xuất PDF tại `TransferDetailDrawer`, bản in hiển thị toàn bộ danh sách `TransfersClient` + KPI cards thay vì chỉ in Phiếu Chuyển Kho A4 hoặc Pick List

### Triệu chứng
- Người dùng mở chi tiết phiếu chuyển kho, bấm **In Phiếu A4** → **In / Xuất PDF**, trình duyệt in ra giao diện trang web danh sách "Điều Chuyển Kho Nội Bộ & Bổ Sung Tồn - 12 phiếu" cùng các thẻ KPI.

### Nguyên nhân gốc
1. `TransferDetailDrawer.tsx` gọi `window.print()` trực tiếp khi modal đang nằm lồng bên trong `TransfersClient.tsx` và `DashboardShell`.
2. `TransfersClient.tsx` và phần thân `TransferDetailDrawer.tsx` không gắn `print:hidden`, nên khi `window.print()` chạy, toàn bộ trang danh sách và overlay vẫn được render vào bản in.

### Cách fix
1. Tạo `wine-erp/src/app/dashboard/transfers/transfer-print-template.ts` theo chuẩn **Isolated Hidden `<iframe>` A4 Print Engine** (`buildTransferVoucherPrintHtml`, `buildTransferPickListPrintHtml`, `printIsolatedHtml` với `@page { size: A4 portrait; margin: 14mm 14mm 16mm 14mm; }` và `escapeHtml`).
2. Cập nhật `TransferDetailDrawer.tsx`: thay `window.print()` bằng `printIsolatedHtml(...)` để chỉ in đúng mẫu Phiếu Chuyển Kho A4 hoặc Danh Sách Nhặt Hàng (Pick List) đang mở, hoàn toàn độc lập với DOM/CSS của `DashboardShell` và `TransfersClient`.

### Bài học
> **RULE 167: Không gọi `window.print()` trực tiếp cho modal in lồng trong trang danh sách; luôn dùng Isolated Hidden `<iframe>` (`printIsolatedHtml`) để bản in A4 không bao giờ dính giao diện trang web xung quanh.**
