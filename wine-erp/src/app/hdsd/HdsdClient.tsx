'use client'

import { useState, useEffect, useMemo } from 'react'
import {
    BookOpen,
    Copy,
    Check,
    Printer,
    PackageCheck,
    ArrowLeftRight,
    ShoppingCart,
    Truck,
    Handshake,
    FileSpreadsheet,
    AlertTriangle,
    ShieldCheck,
    ZoomIn,
    X,
    ChevronRight,
    Layers,
    ExternalLink,
    PlayCircle,
    Film,
    Search,
    LayoutDashboard,
    Database,
    Settings,
    Menu,
    ChevronLeft,
    ChevronDown,
    ChevronUp,
} from 'lucide-react'

export interface PublicVideoGuide {
    id: string
    screenKey: string
    screenLabel: string
    title: string
    description: string | null
    streamUrl: string
    fileName: string
    durationSec: number | null
    sortOrder: number
}

type ViewMode = 'modules' | 'flow'
type RoleKey = 'ALL' | 'PURCHASING' | 'WAREHOUSE' | 'SALES' | 'FINANCE'

interface RoleOption {
    key: RoleKey
    label: string
    shortDesc: string
}

interface ScreenshotItem {
    src: string
    caption: string
    alt: string
}

interface StepItem {
    stepNo: string
    title: string
    actor: string
    screenPath: string
    details: string[]
    callout?: {
        type: 'warning' | 'tip' | 'danger'
        title: string
        text: string
    }
}

interface StageSection {
    id: string
    number: string
    title: string
    subtitle: string
    routeLabel: string
    roles: RoleKey[]
    roleBadges: string[]
    iconName: 'po' | 'transfer' | 'sales' | 'do' | 'consignment' | 'invoice'
    summary: string
    videoFileNames?: string[]
    steps: StepItem[]
    screenshots: ScreenshotItem[]
}

interface ModuleReferenceTable {
    title: string
    subtitle: string
    columns: string[]
    rows: string[][]
}

interface ModuleGuideSection {
    key: string
    extraScreenKeys?: string[]
    code: string
    title: string
    subtitle: string
    routeLabel: string
    roleBadges: string[]
    iconName: 'overview' | 'master' | 'procurement' | 'sales' | 'warehouse' | 'finance' | 'system'
    summary: string
    steps: StepItem[]
    referenceTable?: ModuleReferenceTable
    screenshots: ScreenshotItem[]
}

const PUBLIC_SHARE_URL = 'https://www.lyscellars.io.vn/hdsd'

const ROLE_OPTIONS: RoleOption[] = [
    { key: 'ALL', label: 'Tất cả vai trò', shortDesc: 'Xem toàn bộ 6 giai đoạn từ PO đến NXT' },
    { key: 'PURCHASING', label: 'Thu Mua', shortDesc: 'Lập & duyệt PO, theo dõi lô nhập khẩu' },
    { key: 'WAREHOUSE', label: 'Thủ Kho', shortDesc: 'Nhập GR, chuyển kho nội bộ, xuất DO, nhận hoàn TH-' },
    { key: 'SALES', label: 'Sales & Sale Admin', shortDesc: 'Đơn Thương Mại / Ký Gửi / Tasting, hoàn hàng & tất toán' },
    { key: 'FINANCE', label: 'Kế Toán', shortDesc: 'Xuất hóa đơn VAT VNPT, đối soát NXT & giá vốn' },
]

const RACI_ROWS = [
    {
        stage: '1. Nhập Kho (PO → GR)',
        purchasing: 'R / A (Tạo & gửi duyệt PO)',
        sales: 'I (Theo dõi hàng về)',
        warehouse: 'R (Kiểm đếm & chốt GR)',
        finance: 'C (Đối chiếu giá nhập & VAT)',
    },
    {
        stage: '2. Chuyển Kho Nội Bộ (TO)',
        purchasing: 'I',
        sales: 'C (Đề xuất điều hàng Showroom)',
        warehouse: 'R / A (Xuất WH-TA-TT → nhận GVM/SR)',
        finance: 'I',
    },
    {
        stage: '3. Đơn Hàng & Duyệt (SO)',
        purchasing: '—',
        sales: 'R / A (Lên đơn & Sale Admin duyệt 1 bước)',
        warehouse: 'I (Chờ lệnh DO)',
        finance: 'C (Kiểm tra hạn mức công nợ)',
    },
    {
        stage: '4. Xuất Kho Giao Hàng (DO)',
        purchasing: '—',
        sales: 'I (Theo dõi trạng thái giao)',
        warehouse: 'R / A (Nhặt hàng FIFO/FEFO & xuất DO)',
        finance: 'I',
    },
    {
        stage: '5. Ký Gửi & Hoàn Hàng (CSG)',
        purchasing: '—',
        sales: 'R (Lập lệnh hoàn TH- & chốt bán)',
        warehouse: 'R (Đếm chai trả & nhập lại kho)',
        finance: 'A (Đối soát đơn bán từ ký gửi)',
    },
    {
        stage: '6. Hóa Đơn VNPT & NXT',
        purchasing: 'I',
        sales: 'C (Xác nhận khách nhận HĐ)',
        warehouse: 'R (Chốt số liệu kiểm kê cuối kỳ)',
        finance: 'R / A (Phát hành HĐĐT & khóa sổ NXT)',
    },
]

const SCREENSHOTS = {
    po: {
        src: '/hdsd/screenshots/01-po-procurement.png',
        caption: 'Danh sách Đơn Đặt Hàng (PO) theo dõi trạng thái duyệt & tiến độ về kho',
        alt: 'Danh sách PO tại phân hệ Thu Mua',
    },
    gr: {
        src: '/hdsd/screenshots/02-wms-gr.png',
        caption: 'Phiếu Nhập Kho (GR) liên kết trực tiếp mã PO gốc về kho đích',
        alt: 'Phiếu nhập kho GR tại phân hệ Kho Vận',
    },
    transfers: {
        src: '/hdsd/screenshots/03-wms-transfers.png',
        caption: 'Quản lý Lệnh Chuyển Kho Nội Bộ (TO) giữa Thường Tín, GVM và Showroom',
        alt: 'Màn hình Chuyển Kho Nội Bộ',
    },
    salesUnified: {
        src: '/hdsd/screenshots/04-sales-unified.png',
        caption: 'Danh sách Đơn Hàng tập trung với bộ lọc nhanh Tất cả / Thương Mại / Ký Gửi / Tasting',
        alt: 'Danh sách đơn hàng tập trung tại Sales',
    },
    salesDrawer: {
        src: '/hdsd/screenshots/05-sales-create-drawer.png',
        caption: 'Drawer tạo đơn hàng mới cho phép chọn rõ 3 loại đơn ngay từ đầu',
        alt: 'Drawer tạo đơn hàng mới với 3 loại đơn',
    },
    do: {
        src: '/hdsd/screenshots/06-wms-do.png',
        caption: 'Quản lý Lệnh Giao Hàng (DO) xuất từ kho bán hàng & theo dõi trạng thái giao',
        alt: 'Màn hình Lệnh Giao Hàng DO',
    },
    csgOverview: {
        src: '/hdsd/screenshots/07-csg-overview.png',
        caption: 'Màn hình Ký Gửi theo dõi tồn tại kho khách, đối soát bán & lệnh hoàn TH-',
        alt: 'Tổng quan phân hệ Ký Gửi',
    },
    csgReturn: {
        src: '/hdsd/screenshots/08-csg-return-modal.png',
        caption: 'Modal Tạo Lệnh Hoàn Hàng Ký Gửi (TH-) chọn kho ký gửi khách & kho đích',
        alt: 'Modal tạo lệnh hoàn hàng ký gửi',
    },
    invoiceGuard: {
        src: '/hdsd/screenshots/09-sales-invoice-guard.png',
        caption: 'Cơ chế khóa chặn xuất hóa đơn trực tiếp trên Đơn Ký Gửi trong Drawer chi tiết',
        alt: 'Cơ chế khóa chặn xuất hóa đơn trên đơn ký gửi',
    },
    nxt: {
        src: '/hdsd/screenshots/10-wms-inventory-nxt.png',
        caption: 'Báo Cáo Nhập Xuất Tồn Kho (NXT) đối soát Tồn Đầu Kỳ, Nhập, Xuất và Tồn Cuối Kỳ',
        alt: 'Báo cáo Nhập Xuất Tồn NXT',
    },
    proposalsList: {
        src: '/hdsd/screenshots/11-proposals-list.png',
        caption: 'Danh sách Tờ Trình — Đề Xuất theo dõi trạng thái duyệt 3 cấp (TP → KT → CEO)',
        alt: 'Màn hình danh sách Tờ Trình — Đề Xuất',
    },
    proposalsCreate: {
        src: '/hdsd/screenshots/12-proposals-create-modal.png',
        caption: 'Drawer Tạo Tờ Trình Mới cho phép chọn phân loại (18 loại chuẩn) & mức ưu tiên',
        alt: 'Drawer tạo tờ trình mới',
    },
    paymentRequests: {
        src: '/hdsd/screenshots/13-payment-requests-list.png',
        caption: 'Quản lý Đề Nghị Thanh Toán đa cấp theo hạng mục chi phí & ngân sách',
        alt: 'Màn hình Đề Nghị Thanh Toán và Ngân Sách',
    },
    mdmProducts: {
        src: '/hdsd/screenshots/14-mdm-products.png',
        caption: 'Danh mục Sản Phẩm (SKU Rượu) theo dõi giá buôn/lẻ, ABV, tồn kho & Tasting Note',
        alt: 'Màn hình Danh mục Sản phẩm',
    },
    mdmCustomers: {
        src: '/hdsd/screenshots/15-mdm-customers.png',
        caption: 'Danh sách Khách Hàng hỗ trợ phân cấp Công ty mẹ — Chi nhánh con & hạn mức công nợ',
        alt: 'Màn hình Danh mục Khách hàng',
    },
    salesPriceList: {
        src: '/hdsd/screenshots/16-sales-price-list.png',
        caption: 'Quản lý Bảng Giá niêm yết, giá theo kênh phân phối (HORECA / Wholesale / VIP) & SKU chưa có giá',
        alt: 'Màn hình Bảng Giá',
    },
    salesMargin: {
        src: '/hdsd/screenshots/17-sales-margin.png',
        caption: 'Công cụ Check Margin đối chiếu giá bán dự kiến với giá vốn (COGS) và tỷ suất GP%',
        alt: 'Màn hình Check Margin',
    },
    wmsOverview: {
        src: '/hdsd/screenshots/18-wms-overview.png',
        caption: 'Tổng quan Kho Vận (WMS) theo dõi tồn kho thực tế, hàng đặt chỗ & vị trí kệ thân thiện',
        alt: 'Màn hình Tổng quan Kho Vận',
    },
    financeArAp: {
        src: '/hdsd/screenshots/19-finance-ar-ap.png',
        caption: 'Quản lý Công Nợ Phải Thu (AR), Phải Trả (AP), Đối Soát Hóa Đơn & Sao Kê Ngân Hàng',
        alt: 'Màn hình Công nợ & Kế toán',
    },
    sysSettings: {
        src: '/hdsd/screenshots/20-sys-settings-rbac.png',
        caption: 'Cài đặt Hệ thống, Tài khoản nhân sự, Phân quyền RBAC & Ma trận phê duyệt',
        alt: 'Màn hình Cài đặt & Phân quyền hệ thống',
    },
}

const MODULE_SECTIONS: ModuleGuideSection[] = [
    {
        key: 'overview',
        code: 'OVW / APR',
        title: 'Tổng Quan & Tờ Trình — Phê Duyệt (18 Loại)',
        subtitle: 'Hướng dẫn đầy đủ 3 nhóm Tờ trình, luồng duyệt 3 cấp (TP → Kế Toán → CEO) & xử lý trả lại',
        routeLabel: '/dashboard → /dashboard/proposals',
        roleBadges: ['CEO / BOD', 'Trưởng Phòng', 'Kế Toán', 'Sales'],
        iconName: 'overview',
        summary:
            'Phân hệ Tờ Trình — Đề Xuất (/dashboard/proposals) là cổng trình duyệt điện tử cho toàn bộ 18 loại đề xuất nghiệp vụ (Giá & KM, Rượu mẫu Tasting / Trade Visit, Ngân sách, Hợp đồng & Hành chính) trước khi kích hoạt chính sách giá hoặc xuất hàng.',
        steps: [
            {
                stepNo: '1',
                title: 'Chọn Đúng Loại Tờ Trình Trong 3 Nhóm Nghiệp Vụ (18 Loại)',
                actor: 'Sales / Người Đề Xuất',
                screenPath: 'Tổng Quan → Tờ Trình → + Tạo Tờ Trình',
                details: [
                    'Nhóm A — Cơ chế Giá & Khuyến Mãi (Level 2 → 4): Chọn PRICE_ADJUSTMENT (Level 2: Giảm % toàn kho cho khách), SPECIAL_PRICE (Level 3: Giá riêng từng chai/SKU), hoặc PROMOTION_CAMPAIGN (Level 4: CTKM Mua X Tặng Y).',
                    'Nhóm B — Rượu Mẫu, Tasting, Sự Kiện & Đào Tạo: Chọn TASTING (Thử rượu / Hàng mẫu), TRADE_VISIT (Thăm nhiều điểm khách hàng — hỗ trợ tạo hàng loạt Draft SO sau duyệt), INTERNAL_TRAINING (Đào tạo nội bộ), hoặc SPECIAL_EVENT (Sự kiện).',
                    'Nhóm C — Ngân Sách, Hợp Đồng & Hành Chính (11 loại): Xin ngân sách, Mua sắm TSCĐ (CAPEX), NCC mới, Sản phẩm mới, Thay đổi quy trình, Tuyển dụng, Lịch thanh toán, Gia hạn giấy phép, Ký hợp đồng, Xóa nợ khó đòi, Khác.',
                ],
                callout: {
                    type: 'tip',
                    title: 'Phân biệt nhanh Tờ Trình TASTING vs TRADE_VISIT vs Đề Nghị Thanh Toán',
                    text: 'Xin xuất chai rượu mẫu đi thử hoặc tổ chức tiệc/sự kiện: tạo Tờ Trình (TASTING / TRADE_VISIT / SPECIAL_EVENT). Yêu cầu chuyển khoản tiền hàng NCC, thuế NK hoặc tạm ứng chi tiền mặt: tạo tại Đề Nghị Thanh Toán (/dashboard/payment-requests).',
                },
            },
            {
                stepNo: '2',
                title: 'Điền Thông Tin, Mức Ưu Tiên & Gửi Trình Duyệt',
                actor: 'Người Tạo Tờ Trình',
                screenPath: 'Drawer Tạo Tờ Trình Mới',
                details: [
                    'Chọn đúng Loại Tờ Trình và Mức độ ưu tiên (Thấp / Bình thường / Cao / Khẩn cấp), nhập Tiêu đề (hỗ trợ song ngữ Việt - Anh), Nội dung chi tiết, Lý do & Kết quả kỳ vọng.',
                    'Với tờ trình Giá / Tasting / Trade Visit: chọn Khách hàng và danh sách SKU rượu đính kèm ngay trong form; với tờ trình Ngân sách: nhập Giá trị đề xuất (VNĐ) & Hạn xử lý.',
                    'Bấm "Lưu Bản Nháp" nếu cần bổ sung thêm số liệu, hoặc bấm "Gửi Trình" để đẩy tờ trình vào hàng chờ phê duyệt.',
                ],
            },
            {
                stepNo: '3',
                title: 'Luồng Phê Duyệt 3 Cấp (TP → Kế Toán → CEO) & Xử Lý Trả Lại',
                actor: 'Trưởng Phòng (L1) → Kế Toán (L2) → CEO (L3)',
                screenPath: 'Danh Sách Tờ Trình → Nút Duyệt / Trả Lại / Từ Chối',
                details: [
                    'Sau khi gửi, tờ trình đi tuần tự theo ma trận cấp duyệt mặc định của từng loại: Đã trình (SUBMITTED) → TP Duyệt (APPROVED_L1) → KT Duyệt (APPROVED_L2) → CEO Duyệt (APPROVED).',
                    'Trạng thái "Chờ bạn duyệt" màu vàng giúp từng cấp lọc ngay tờ trình đến lượt mình xử lý để bấm Duyệt nhanh.',
                    'Nếu bị Trả lại (RETURNED) kèm ghi chú yêu cầu chỉnh sửa: Người tạo mở lại chính tờ trình đó để sửa và gửi trình lại từ đầu (KHÔNG cần tạo tờ trình mới trùng mã). Nếu bị Từ chối (REJECTED), hồ sơ kết thúc.',
                ],
                callout: {
                    type: 'warning',
                    title: 'Lưu ý sửa tờ trình bị Trả lại',
                    text: 'Chỉ các tờ trình ở trạng thái Bản nháp (DRAFT) hoặc Trả lại (RETURNED) mới được phép chỉnh sửa nội dung. Tờ trình đã duyệt cần hủy/lập tờ trình điều chỉnh bổ sung.',
                },
            },
            {
                stepNo: '4',
                title: 'Kích Hoạt Chính Sách & Tạo Đơn Hàng Sau Khi CEO Duyệt',
                actor: 'Hệ Thống & Sales / Sale Admin',
                screenPath: 'Chi Tiết Tờ Trình Đã Duyệt → Bán Hàng (SO)',
                details: [
                    'Tờ trình Cơ chế Giá (Level 2/3/4) sau khi CEO Duyệt sẽ ghi nhận mức giá ưu đãi để áp dụng khi lên Đơn Bán Hàng (SO).',
                    'Tờ trình TASTING / TRADE_VISIT sau khi CEO Duyệt cho phép khởi tạo trực tiếp Đơn Tasting hoặc sinh hàng loạt Draft SO theo từng khách hàng để Kho xuất Lệnh Giao Hàng (DO).',
                ],
            },
        ],
        referenceTable: {
            title: 'Ma Trận 18 Loại Tờ Trình & Tuyến Phê Duyệt Mặc Định',
            subtitle: 'Tra cứu nhanh phân nhóm loại tờ trình và các cấp duyệt tương ứng trên hệ thống',
            columns: ['Nhóm Tờ Trình', 'Các Loại Cụ Thể', 'Cấp Duyệt Mặc Định', 'Kết Quả Sau Khi Duyệt'],
            rows: [
                [
                    'Cơ chế Giá & KM (Level 2–4)',
                    'Giá KH giảm % toàn kho (PRICE_ADJUSTMENT), Giá riêng từng mã (SPECIAL_PRICE), CTKM (PROMOTION_CAMPAIGN)',
                    'L1 (TP) → L2 (KT) → L3 (CEO)',
                    'Ghi nhận chính sách giá/KM áp dụng lên SO',
                ],
                [
                    'Rượu Mẫu, Tasting & Sự Kiện',
                    'Tasting thử rượu (TASTING), Trade Visit (TRADE_VISIT), Đào tạo nội bộ (INTERNAL_TRAINING), Sự kiện (SPECIAL_EVENT)',
                    'L1 (TP) → L2 (KT) → L3 (CEO)',
                    'Mở khóa tạo Đơn Tasting / Draft SO xuất kho mẫu',
                ],
                [
                    'Ngân Sách & Đầu Tư Tài Sản',
                    'Xin ngân sách (BUDGET_REQUEST), Mua sắm TSCĐ (CAPITAL_EXPENDITURE)',
                    'L1 (TP) → L2 (KT) → L3 (CEO)',
                    'Phê duyệt hạn mức chi, làm căn cứ Đề nghị TT',
                ],
                [
                    'Thương Mại, Nhân Sự & Vận Hành',
                    'NCC mới, Sản phẩm mới, Tuyển dụng, Khác',
                    'L1 (TP Mua hàng/BP) → L3 (CEO)',
                    'Cho phép mở mã NCC/SKU mới hoặc tuyển dụng',
                ],
                [
                    'Hợp Đồng, Pháp Lý & Tài Chính',
                    'Lịch thanh toán, Gia hạn giấy phép, Ký hợp đồng, Xóa nợ khó đòi',
                    'L2 (KT Trưởng) → L3 (CEO)',
                    'Xác nhận hiệu lực pháp lý / xử lý công nợ',
                ],
                [
                    'Thay Đổi Quy Trình Hệ Thống',
                    'Thay đổi quy trình / chính sách nội bộ (POLICY_CHANGE)',
                    'L3 (Trực tiếp CEO duyệt)',
                    'Ban hành áp dụng SOP / quy trình mới',
                ],
            ],
        },
        screenshots: [
            { ...SCREENSHOTS.proposalsList, caption: 'Hình 1.1: Danh sách Tờ Trình — Đề Xuất với badge chờ duyệt & trạng thái 3 cấp' },
            { ...SCREENSHOTS.proposalsCreate, caption: 'Hình 1.2: Drawer Tạo Tờ Trình Mới chọn loại tờ trình & mức ưu tiên' },
        ],
    },
    {
        key: 'master-data',
        extraScreenKeys: ['crm'],
        code: 'MDM / CRM',
        title: 'Danh Mục Sản Phẩm, Khách Hàng & Hợp Đồng',
        subtitle: 'Chuẩn hóa dữ liệu gốc SKU rượu, hồ sơ Khách hàng mẹ/con và kênh phân phối',
        routeLabel: '/dashboard/products & /dashboard/customers',
        roleBadges: ['Dữ Liệu Gốc', 'Sales', 'Kế Toán'],
        iconName: 'master',
        summary:
            'Dữ liệu danh mục sạch là nền tảng để lên đơn, kiểm tra margin và xuất hóa đơn VAT chính xác. Mọi SKU rượu và khách hàng (bao gồm chuỗi công ty mẹ — chi nhánh con) đều quản lý tập trung tại đây.',
        steps: [
            {
                stepNo: '1',
                title: 'Quản Lý Danh Mục Sản Phẩm (SKU Rượu) & Tasting Note',
                actor: 'Thu Mua / Quản Lý Danh Mục',
                screenPath: 'Danh Mục → Sản Phẩm (/dashboard/products)',
                details: [
                    'Tra cứu nhanh theo tên rượu, mã SKU, nhà sản xuất, quốc gia, loại vang (Đỏ/Trắng/Rosé) hoặc trạng thái còn/hết hàng.',
                    'Bấm "+ Thêm Sản Phẩm" để tạo SKU mới: nhập đủ tên thương mại, tên xuất hóa đơn (theo hồ sơ Tự Công Bố), dung tích (750ml/1500ml), nồng độ cồn (ABV%), quy cách thùng (6/12 chai) và thuế suất GTGT (8% hoặc 10%).',
                    'Chuyển sang tab "Quản lý Tasting Note & Hồ sơ" để cập nhật mô tả hương vị, ảnh chai rượu và tài liệu Tự Công Bố phục vụ Sales gửi khách.',
                ],
            },
            {
                stepNo: '2',
                title: 'Quản Lý Nhà Cung Cấp & Pháp Nhân Nội Bộ',
                actor: 'Thu Mua / Kế Toán',
                screenPath: 'Danh Mục → Nhà Cung Cấp (/dashboard/suppliers)',
                details: [
                    'Lưu trữ hồ sơ Nhà cung cấp nước ngoài (Winery / Négociant / Forwarder) kèm đồng tiền thanh toán mặc định (USD / EUR / AUD) và điều khoản Incoterms.',
                    'Khi phát sinh giao dịch mua bán nội bộ giữa 2 công ty (Ly\'s Cellar mua lại hàng từ Thắng Ân), đảm bảo đã khai báo Thắng Ân trong danh sách Nhà Cung Cấp của hệ thống.',
                ],
            },
            {
                stepNo: '3',
                title: 'Tạo Hồ Sơ Khách Hàng & Liên Kết Chuỗi Chi Nhánh Con',
                actor: 'Sales / Kế Toán Công Nợ',
                screenPath: 'Danh Mục → Khách Hàng (/dashboard/customers)',
                details: [
                    'Nhập chính xác Tên pháp lý, Mã Số Thuế (MST), địa chỉ xuất hóa đơn, Kênh bán (HORECA / Wholesale / VIP / Direct) và Hạn mức tín dụng (Credit Limit).',
                    'Với chuỗi nhà hàng/khách sạn nhiều điểm bán: tạo Khách Hàng Mẹ (COMPANY) giữ MST & công nợ tổng, sau đó gắn các Chi Nhánh Con (BRANCH) làm điểm giao nhận riêng.',
                    'Với khách hàng nội bộ Ly\'s Cellar (khi Thắng Ân xuất bán cho LYS), kiểm tra đúng MST và địa chỉ của Ly\'s Cellar để xuất hóa đơn VAT chuẩn.',
                ],
                callout: {
                    type: 'tip',
                    title: 'Lưu ý xuất hóa đơn & thu tiền cho chuỗi chi nhánh',
                    text: 'Giao hàng có thể tách theo từng địa chỉ chi nhánh con trên Lệnh Giao Hàng (DO), nhưng hóa đơn VAT và đối soát công nợ sẽ tự động quy về đúng pháp nhân công ty mẹ (dùng tab "Thu Tiền Cty Mẹ" trong Tài Chính).',
                },
            },
            {
                stepNo: '4',
                title: 'Quản Lý Hợp Đồng Nguyên Tắc & Điều Khoản Thương Mại',
                actor: 'Sales / Kế Toán / Pháp Lý',
                screenPath: 'Danh Mục → Hợp Đồng (/dashboard/contracts)',
                details: [
                    'Tạo hợp đồng khung theo năm với khách hàng HORECA hoặc đại lý: đính kèm file PDF đã ký, thời hạn hiệu lực, hạn mức công nợ và điều khoản thanh toán (NET30 / NET60).',
                    'Liên kết hợp đồng vào Đơn Bán Hàng (SO) để hệ thống tự động kế thừa điều khoản thanh toán và theo dõi doanh số lũy kế theo hợp đồng.',
                ],
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.mdmProducts, caption: 'Hình 2.1: Danh mục Sản Phẩm (SKU Rượu) theo dõi tồn kho, giá buôn/lẻ và tab Tasting Note' },
            { ...SCREENSHOTS.mdmCustomers, caption: 'Hình 2.2: Quản lý Khách Hàng phân cấp Công ty mẹ — Chi nhánh con & hạn mức công nợ' },
        ],
    },
    {
        key: 'procurement',
        code: 'PRC / GR',
        title: 'Mua Hàng (PO), Lô Hàng & Nhập Kho Đầu Vào',
        subtitle: 'Tạo & duyệt Đơn Đặt Hàng (PO) làm chứng từ gốc trước khi Kho lập Phiếu Nhập Kho (GR)',
        routeLabel: '/dashboard/procurement → /dashboard/warehouse',
        roleBadges: ['Thu Mua', 'Thủ Kho', 'Kế Toán'],
        iconName: 'procurement',
        summary:
            'Mọi lô hàng nhập khẩu hoặc mua nội địa đều bắt buộc đi từ Đơn Đặt Hàng (PO) đã duyệt. Hệ thống khóa không cho Thủ kho tạo Phiếu Nhập Kho (GR) nếu PO còn ở trạng thái Nháp.',
        steps: [
            {
                stepNo: '1',
                title: 'Lập & Duyệt Đơn Đặt Hàng (PO) Theo Đúng Pháp Nhân',
                actor: 'Thu Mua',
                screenPath: 'Mua Hàng → Đơn Mua Hàng (/dashboard/procurement)',
                details: [
                    'Bấm "+ Tạo PO Mới", chọn Pháp Nhân mua hàng (Thắng Ân TA cho hàng nhập khẩu trực tiếp hoặc Ly\'s Cellar LC cho đơn mua nội bộ/mua lại từ Thắng Ân).',
                    'Chọn Nhà cung cấp, đồng tiền thanh toán (USD / EUR / AUD / VND), tỷ giá quy đổi, điều khoản Incoterms (EXW / FOB / CIF) và danh sách SKU kèm số lượng đặt.',
                    'Kiểm tra đơn giá nhập, bấm "Gửi Duyệt" để Trưởng bộ phận / CEO phê duyệt chuyển PO sang trạng thái Đã Duyệt (APPROVED), mở khóa cho Thủ Kho nhận hàng.',
                ],
                callout: {
                    type: 'warning',
                    title: 'Điểm kiểm tra bắt buộc khi hàng về kho',
                    text: 'Nếu Thủ kho báo không chọn được mã PO trong màn hình tạo GR, Thu Mua kiểm tra lại PO đã được bấm Duyệt hay vẫn đang là Nháp (DRAFT).',
                },
            },
            {
                stepNo: '2',
                title: 'Theo Dõi Lô Hàng Nhập Khẩu (Shipment) & Tờ Khai Hải Quan',
                actor: 'Thu Mua / Xuất Nhập Khẩu',
                screenPath: 'Mua Hàng → Lô Hàng (/dashboard/shipments & /declarations)',
                details: [
                    'Gắn mã PO vào Lô Hàng (Shipment / Container) để cập nhật số Bill of Lading (B/L), tàu/chuyến bay, ETA dự kiến và tiến độ thông quan.',
                    'Lưu số Tờ Khai Hải Quan (Declaration No) và các chứng từ CO/CQ phục vụ đối soát thuế và kiểm tra nguồn gốc xuất xứ.',
                ],
            },
            {
                stepNo: '3',
                title: 'Phân Bổ Giá Vốn Thực Tế (Landed Cost) & Tem Rượu',
                actor: 'Kế Toán Giá Thành / Thu Mua',
                screenPath: 'Mua Hàng → Tính Giá Vốn (/dashboard/costing) & Tem Rượu (/dashboard/stamps)',
                details: [
                    'Tạo chiến dịch phân bổ chi phí (Landed Cost) cho lô hàng: nhập Thuế nhập khẩu, Thuế Tiêu Thụ Đặc Biệt (SCT), cước tàu, phí kho bãi/lưu cont để hệ thống tính ra giá vốn đơn vị thực tế (Unit Landed Cost) cho từng chai.',
                    'Đăng ký dải Tem Rượu Nhập Khẩu đã mua và ghi nhận số tem đã dán lên từng lô hàng (WineStampUsage) trước khi xuất bán.',
                ],
            },
            {
                stepNo: '4',
                title: 'Kiểm Đếm & Lập Phiếu Nhập Kho (GR)',
                actor: 'Thủ Kho',
                screenPath: 'Kho Vận → Phiếu Nhập Kho (GR) (/dashboard/warehouse)',
                details: [
                    'Vào tab Nhập Kho (GR), chọn mã PO đã duyệt, chỉ định kho đích (mặc định Kho Thường Tín WH-TA-TT cho hàng nguyên cont của Thắng Ân, hoặc WH-LYS-SR cho đơn mua của LYS).',
                    'Nhập số lượng thực nhận, niên vụ (Vintage), chọn vị trí kệ lưu trữ và bấm "Xác Nhận Nhập Kho". Hệ thống tự động tạo lô StockLot gắn ownerEntityId theo pháp nhân của PO.',
                ],
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.po, caption: 'Hình 3.1: Danh sách Đơn Mua Hàng (PO) theo dõi trạng thái duyệt' },
            { ...SCREENSHOTS.gr, caption: 'Hình 3.2: Phiếu Nhập Kho (GR) liên kết mã PO gốc về kho đích' },
        ],
    },
    {
        key: 'sales',
        code: 'SLS / PRC',
        title: 'Bán Hàng, Bảng Giá, Check Margin & Báo Giá',
        subtitle: 'Quản lý tập trung Đơn Thương Mại / Ký Gửi / Tasting, cấu hình giá & kiểm soát lợi nhuận',
        routeLabel: '/dashboard/sales • /price-list • /margin',
        roleBadges: ['Sales', 'Sale Admin', 'Quản Lý'],
        iconName: 'sales',
        summary:
            'Toàn bộ nghiệp vụ bán hàng từ thiết lập Bảng giá theo kênh, Đề xuất giá đặc biệt, Kiểm tra Margin trước khi chốt giá cho đến lên Đơn hàng tập trung (Thương Mại / Ký Gửi / Tasting) và duyệt 1 bước.',
        steps: [
            {
                stepNo: '1',
                title: 'Thiết Lập Bảng Giá, Giá Kênh Bán & Giá Đặc Biệt',
                actor: 'Sale Admin / Quản Lý Kinh Doanh',
                screenPath: 'Bán Hàng → Bảng Giá (/dashboard/price-list)',
                details: [
                    'Cập nhật giá niêm yết nhanh qua Drawer, sửa trực tiếp trên lưới hoặc import file Excel bảng giá hàng loạt.',
                    'Cấu hình Bảng Giá Theo Kênh (HORECA / Wholesale / VIP) và rà soát tab SKU chưa có giá.',
                    'Với thỏa thuận riêng cho từng khách VIP: lập Đề Xuất Giá Đặc Biệt theo SKU và gửi duyệt có thời hạn hiệu lực.',
                ],
            },
            {
                stepNo: '2',
                title: 'Lập Báo Giá (Quotation) & Kiểm Tra Margin Trước Khi Chốt',
                actor: 'Sales & Sale Admin',
                screenPath: 'Bán Hàng → Báo Giá (/dashboard/quotations) & Check Margin (/dashboard/margin)',
                details: [
                    'Dùng công cụ Check Margin (/dashboard/margin) để nhập danh sách SKU và mức giá/chiết khấu dự kiến, đối chiếu trực tiếp với giá vốn (COGS) và tỷ suất lợi nhuận gộp (GP%) mục tiêu.',
                    'Tạo Báo Giá (/dashboard/quotations) gửi khách hàng (xuất file Excel/PDF chuẩn). Khi khách xác nhận, bấm "Chuyển thành Đơn Hàng (SO)" để giữ nguyên toàn bộ SKU và đơn giá đã báo.',
                ],
            },
            {
                stepNo: '3',
                title: 'Lên Đơn Hàng Tập Trung (SO) & Duyệt 1 Bước',
                actor: 'Sales & Sale Admin',
                screenPath: 'Bán Hàng → Đơn Bán Hàng (/dashboard/sales)',
                details: [
                    'Tại danh sách Đơn Bán Hàng tập trung, lọc nhanh theo 4 pill: Tất cả | Thương Mại | Ký Gửi | Tasting.',
                    'Khi bấm "+ Tạo Đơn Mới", chọn chính xác Loại đơn (Đơn Thương Mại STANDARD / Đơn Ký Gửi CONSIGNMENT / Đơn Tasting TASTING), chọn Pháp Nhân xuất tuyến (TA hoặc LC), Khách hàng và Kênh bán.',
                    'Thêm SKU, kiểm tra hạn mức công nợ & giá sàn tối thiểu, lưu Nháp hoặc gửi Sale Admin bấm "Duyệt Đơn" (1 bước) để đẩy sang Kho xuất DO.',
                ],
                callout: {
                    type: 'tip',
                    title: 'Phân tách Đơn Ký Gửi & Đơn Thương Mại ngay từ lúc tạo',
                    text: 'Đơn Ký Gửi gắn nhãn màu hổ phách trên danh sách chung, có nút "Chốt Ký Gửi" nhanh và bị khóa xuất hóa đơn trực tiếp để tránh xuất sai VAT.',
                },
            },
            {
                stepNo: '4',
                title: 'Chỉnh Sửa Đơn Nháp, Đánh Dấu Miễn Hóa Đơn VAT & Đồng Bộ VNPT',
                actor: 'Sale Admin / Kế Toán',
                screenPath: 'Chi Tiết Đơn Hàng (/dashboard/sales)',
                details: [
                    'Với đơn ở trạng thái Nháp (DRAFT), bấm "Sửa Đơn" để điều chỉnh khách hàng, kênh bán, pháp nhân, chiết khấu hoặc số lượng SKU trước khi duyệt.',
                    'Với khách lẻ không lấy hóa đơn hoặc tiêu dùng nội bộ: dùng nút "Miễn Hóa Đơn VAT" (nhập rõ lý do) để loại đơn khỏi danh sách chờ xuất VNPT.',
                ],
            },
            {
                stepNo: '5',
                title: 'Giao Dịch Mua Bán Nội Bộ Đa Pháp Nhân (Thắng Ân Xuất Bán Cho LYS)',
                actor: 'Sales / Kế Toán (TA) & Thu Mua / Thủ Kho (LC)',
                screenPath: 'Bán Hàng (SO) → Xuất Kho (DO) & Mua Hàng (PO) → Nhập Kho (GR)',
                details: [
                    'Nguyên tắc pháp nhân: Hàng nhập khẩu thuộc sở hữu Thắng Ân (TA) không thể xuất bán trực tiếp dưới đơn hàng của Ly\'s Cellar (LC). Hệ thống sẽ chặn xuất kho (DO) nếu pháp nhân lô hàng khác pháp nhân đơn hàng.',
                    'Phía Thắng Ân (Bên bán TA): Tạo Đơn Bán Hàng (STANDARD SO) chọn pháp nhân Thắng Ân, khách hàng là Ly\'s Cellar → Thủ Kho tạo DO xuất từ kho bán hàng Thắng Ân (WH-TA-GVM) → Kế Toán lập ARInvoice / xuất hóa đơn VAT VNPT.',
                    'Phía Ly\'s Cellar (Bên mua LC): Tạo Đơn Mua Hàng (PO) chọn pháp nhân Ly\'s Cellar, nhà cung cấp là Thắng Ân → Thủ Kho lập Phiếu Nhập Kho (GR) vào kho LYS (WH-LYS-SR) để sinh lô tồn kho mới mang ownerEntityId = LC → Kế Toán ghi nhận APInvoice đối trừ công nợ với TA.',
                ],
                callout: {
                    type: 'danger',
                    title: 'Không dùng Chuyển Kho Nội Bộ (TO) thay cho giao dịch mua bán TA → LYS',
                    text: 'Phiếu Chuyển Kho (TO) chỉ thay đổi vị trí vật lý và GIỮ NGUYÊN chủ sở hữu pháp nhân của lô hàng (vẫn là TA), không phát sinh doanh thu hay công nợ. Nếu chỉ chuyển kho bằng TO, LYS vẫn không thể xuất DO bán hàng cho khách.',
                },
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.salesPriceList, caption: 'Hình 4.1: Thiết lập Bảng Giá niêm yết & giá bán theo kênh (HORECA / Wholesale / VIP)' },
            { ...SCREENSHOTS.salesMargin, caption: 'Hình 4.2: Công cụ Check Margin đối chiếu giá bán dự kiến với giá vốn COGS & tỷ suất GP%' },
            { ...SCREENSHOTS.salesUnified, caption: 'Hình 4.3: Danh sách Đơn Hàng tập trung phân biệt Thương Mại / Ký Gửi / Tasting' },
            { ...SCREENSHOTS.salesDrawer, caption: 'Hình 4.4: Drawer Tạo Đơn Mới chọn rõ 3 loại đơn ngay ở bước đầu' },
            { ...SCREENSHOTS.invoiceGuard, caption: 'Hình 4.5: Banner khóa xuất hóa đơn trực tiếp trên Đơn Ký Gửi' },
        ],
    },
    {
        key: 'warehouse',
        code: 'WMS / CSG',
        title: 'Kho Vận, Chuyển Kho, Xuất Giao & Ký Gửi (CSG)',
        subtitle: 'Điều chuyển WH-TA-TT → GVM/Showroom, xuất DO FIFO/FEFO, ký gửi dài/ngắn hạn & hoàn hàng TH-',
        routeLabel: '/dashboard/transfers • /warehouse • /consignment',
        roleBadges: ['Thủ Kho', 'Sales (Ký Gửi)', 'Điều Phối'],
        iconName: 'warehouse',
        summary:
            'Bao trọn quy trình vận hành kho vật lý và kho ký gửi khách hàng: điều chuyển hàng nội bộ, xuất kho giao khách (DO), xuất ký gửi không hóa đơn, tất toán 1 chạm và thu hồi kiểm đếm qua phiếu TH-.',
        steps: [
            {
                stepNo: '1',
                title: 'Tra Cứu Tồn Kho Thực Tế, Hàng Giữ Chỗ & Vị Trí Kệ Thân Thiện',
                actor: 'Thủ Kho & Sales',
                screenPath: 'Kho Vận → Tổng Quan Tồn Kho (/dashboard/warehouse)',
                details: [
                    'Xem tồn kho tách bạch theo từng kho vật lý: Kho Thường Tín (WH-TA-TT), Kho Thắng Ân GVM (WH-TA-GVM), Kho Showroom LYS (WH-LYS-SR) và các Kho Ký Gửi Khách Hàng (WH-CSG-...).',
                    'Theo dõi 3 chỉ số trên mỗi SKU: Tồn Vật Lý, Đang Giữ Chỗ (Reserved bởi SO/DO chưa xuất) và Tồn Khả Dụng (Available) để báo giá/lên đơn chính xác.',
                    'Hệ thống hiển thị tên vị trí kệ tiếng Việt thân thiện (ví dụ: Kệ hàng lẻ, Khu vực cửa sổ) giúp Thủ Kho tìm chai nhanh không cần nhớ mã kỹ thuật.',
                ],
            },
            {
                stepNo: '2',
                title: 'Chuyển Kho Nội Bộ (TO): Từ WH-TA-TT Sang Kho Giao Bán',
                actor: 'Thủ Kho',
                screenPath: 'Kho Vận → Chuyển Kho (/dashboard/transfers)',
                details: [
                    'Tạo Lệnh Chuyển Kho (TO) từ Kho Thường Tín (WH-TA-TT) đến Kho Thắng Ân GVM (WH-TA-GVM) hoặc Showroom (WH-LYS-SR), chọn đúng SKU, niên vụ và số lượng.',
                    'Thủ kho xuất hàng theo Pick List gợi ý FIFO, sau đó Thủ kho nhận kiểm đếm thực tế và bấm "Xác Nhận Nhận Hàng" để tồn kho dịch chuyển chính thức.',
                ],
                callout: {
                    type: 'danger',
                    title: 'Quy tắc cứng: Không xuất DO trực tiếp từ WH-TA-TT',
                    text: 'Kho Thường Tín chỉ dùng lưu trữ và chuyển nội bộ. Mọi Lệnh Giao Hàng (DO) cho khách đều phải xuất từ WH-TA-GVM hoặc WH-LYS-SR.',
                },
            },
            {
                stepNo: '3',
                title: 'Xuất Kho Giao Hàng (DO) Theo Lô FIFO/FEFO & Khớp Pháp Nhân',
                actor: 'Thủ Kho',
                screenPath: 'Kho Vận → Xuất Kho (DO) (/dashboard/warehouse)',
                details: [
                    'Mở tab Lệnh Giao Hàng (DO), chọn mã SO đã duyệt và đảm bảo khớp đúng pháp nhân kho (TA xuất từ WH-TA-GVM, LC xuất từ WH-LYS-SR).',
                    'Nhặt hàng theo vị trí kệ gợi ý FIFO/FEFO (hỗ trợ tách lấy từ nhiều vị trí kệ nếu 1 kệ không đủ), in Phiếu Xuất Kho (PDF) kèm giao hàng.',
                    'Khi giao xong bấm "Đã Giao Hàng" (DELIVERED) để trừ tồn vật lý & sinh bút toán giá vốn COGS; với Đơn Ký Gửi (CONSIGNMENT), hệ thống tự động cộng tồn vào Kho Ký Gửi Khách Hàng (WH-CSG-...).',
                ],
            },
            {
                stepNo: '4',
                title: 'Ký Gửi Dài Hạn / Ngắn Hạn (1–5 Ngày): Tất Toán & Hoàn Hàng TH-',
                actor: 'Sales lập lệnh → Thủ Kho đếm nhận',
                screenPath: 'Ký Gửi (/dashboard/consignment) hoặc nút Chốt Ký Gửi trên SO',
                details: [
                    'Khi kết thúc sự kiện (1–5 ngày) hoặc chốt kỳ ký gửi: bấm "Chốt Ký Gửi / Tất Toán" → nhập số chai khách ĐÃ BÁN để hệ thống tự sinh 01 STANDARD SO (kèm giá vốn COGS) cho Kế Toán xuất hóa đơn.',
                    'Với số chai khách KHÔNG DÙNG hết: bấm "Tạo Lệnh Hoàn Hàng" tạo phiếu TH-xxxxxx → Thủ kho kiểm đếm thực nhận và bấm "Xác Nhận Nhập Kho".',
                ],
                callout: {
                    type: 'danger',
                    title: 'Xử lý chai vỡ/hỏng & màn hình hoàn hàng chuẩn',
                    text: '1) Nếu hàng hoàn về có chai bị vỡ hoặc hỏng tem: CỨ NHẬP TẤT CẢ VỀ KHO TRƯỚC qua phiếu TH- để chốt chứng từ hoàn, sau đó lập phiếu Hủy/Hao hụt riêng tại Kho.\n2) Không dùng /dashboard/returns (Trả hàng sau hóa đơn) để hoàn hàng ký gửi.',
                },
            },
            {
                stepNo: '5',
                title: 'Kiểm Kê Chu Kỳ (Stock Count) & Điều Chỉnh Sai Lệch',
                actor: 'Thủ Kho & Kế Toán / CEO',
                screenPath: 'Kho Vận → Kiểm Kê Kho (/dashboard/stock-count)',
                details: [
                    'Tạo phiên kiểm kê theo kho (ví dụ Showroom cuối tháng hoặc Thường Tín hàng quý), nhập số lượng đếm thực tế cho từng SKU/vị trí.',
                    'Hệ thống tự tính chênh lệch thừa/thiếu; sau khi Kế Toán / CEO duyệt phiên kiểm kê, tồn kho khả dụng (qty_available) mới được điều chỉnh bù trừ chính thức.',
                ],
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.wmsOverview, caption: 'Hình 5.1: Tổng quan Tồn Kho theo từng kho vật lý & vị trí kệ thân thiện' },
            { ...SCREENSHOTS.transfers, caption: 'Hình 5.2: Điều chuyển tồn kho giữa Thường Tín, GVM và Showroom' },
            { ...SCREENSHOTS.do, caption: 'Hình 5.3: Lệnh Giao Hàng (DO) xuất theo SO đã duyệt' },
            { ...SCREENSHOTS.csgOverview, caption: 'Hình 5.4: Tổng quan Kho Ký Gửi & đối soát tiêu thụ' },
            { ...SCREENSHOTS.csgReturn, caption: 'Hình 5.5: Tạo Lệnh Hoàn Hàng Ký Gửi (TH-) cho Thủ Kho kiểm đếm' },
        ],
    },
    {
        key: 'finance',
        code: 'FIN / PR / NXT',
        title: 'Tài Chính, Đề Nghị Thanh Toán, Hóa Đơn VAT & NXT',
        subtitle: 'Lập & duyệt Đề nghị thanh toán đa cấp, chặn xuất HĐ sai trên ký gửi & khóa sổ NXT',
        routeLabel: '/dashboard/payment-requests • /sales • /warehouse (NXT)',
        roleBadges: ['Kế Toán', 'Trưởng Phòng', 'CEO / BOD', 'Thủ Kho'],
        iconName: 'finance',
        summary:
            'Quản lý trọn vẹn quy trình đề nghị thanh toán chi phí/tiền hàng (gắn chứng từ Cloudflare R2 & ngân sách), kiểm soát xuất hóa đơn điện tử VNPT đúng trên Đơn Thương Mại (STANDARD SO) và đối soát sổ Nhập Xuất Tồn cuối kỳ.',
        steps: [
            {
                stepNo: '1',
                title: 'Lập & Duyệt Đề Nghị Thanh Toán (Payment Request)',
                actor: 'Nhân Sự Đề Xuất → TP (C1) → Kế Toán (C2) → CEO (C3)',
                screenPath: 'Tài Chính → Đề Nghị Thanh Toán (/dashboard/payment-requests)',
                details: [
                    'Bấm "+ Lập Đề Nghị Mới", chọn đúng Nhóm Chi Phí (Tiền hàng NCC / Thuế NK & Logistics / Vận hành & Kho bãi / Tasting & Marketing / Tạm ứng - Hoàn ứng / Chi phí khác) và Đơn vị thụ hưởng.',
                    'Kiểm tra thông tin Số tài khoản ngân hàng thụ hưởng, chọn pháp nhân chi (TA / LC), tải chứng từ PDF/ảnh hóa đơn lên Cloudflare R2 (tối đa 25MB).',
                    'Phiếu đi theo luồng: Bản Nháp → Chờ TP Duyệt (C1) → Chờ Kế Toán (C2) → Chờ CEO (C3) → Đã Duyệt (Chờ Chi) → Đã Giải Ngân; hỗ trợ in mẫu đối chiếu A4 hoặc in phôi mẫu trắng.',
                ],
            },
            {
                stepNo: '2',
                title: 'Quản Lý Công Nợ Phải Thu (AR), Ghi Thu & Thu Tiền Công Ty Mẹ',
                actor: 'Kế Toán Công Nợ',
                screenPath: 'Tài Chính → Công Nợ & Kế Toán (/dashboard/finance)',
                details: [
                    'Tại tab "Phải Thu (AR)", theo dõi toàn bộ hóa đơn chưa thu/quá hạn theo từng khách hàng và bấm "Ghi Thu" khi nhận được thanh toán.',
                    'Dùng tab "AR Aging" để kiểm soát tuổi nợ (1–30 ngày, 31–60 ngày, >90 ngày) và tab "Thu Tiền Cty Mẹ" để gạch nợ gộp cho chuỗi nhiều nhà hàng chi nhánh con.',
                ],
            },
            {
                stepNo: '3',
                title: 'Quản Lý Công Nợ Phải Trả (AP), Đối Soát Hóa Đơn & Sao Kê Ngân Hàng',
                actor: 'Kế Toán Thanh Toán',
                screenPath: 'Tài Chính → Phải Trả (AP) / Sao Kê NH (/dashboard/finance)',
                details: [
                    'Theo dõi công nợ Phải Trả (AP) cho Nhà cung cấp nước ngoài, đơn vị vận chuyển và giao dịch mua hàng nội bộ giữa LYS ↔ Thắng Ân.',
                    'Import file sao kê ngân hàng vào tab "Sao Kê NH" để hệ thống đối chiếu tự động giao dịch tiền vào/tiền ra với hóa đơn AR/AP.',
                ],
            },
            {
                stepNo: '4',
                title: 'Xuất Hóa Đơn Điện Tử VNPT Trên STANDARD SO & Cảnh Báo Kỳ Thuế',
                actor: 'Kế Toán',
                screenPath: 'Bán Hàng → Chi tiết Đơn Hàng (STANDARD)',
                details: [
                    'Đơn Ký Gửi gốc tự động bị hệ thống khóa chặn xuất hóa đơn trực tiếp để tránh kê khai sai doanh thu/thuế.',
                    'Sau khi Sales chốt ký gửi tạo thành 01 STANDARD SO mới (đã gắn sẵn giá vốn FIFO từ kho ký gửi), Kế toán kiểm tra MST, lưu ý cảnh báo lệch ngày/kỳ kê khai thuế (NĐ 123 & NĐ 70) và bấm đẩy nháp / phát hành hóa đơn VNPT.',
                ],
            },
            {
                stepNo: '5',
                title: 'Đối Soát Báo Cáo Nhập Xuất Tồn (NXT) Định Kỳ',
                actor: 'Kế Toán & Thủ Kho',
                screenPath: 'Kho Vận → Báo Cáo NXT',
                details: [
                    'Lọc báo cáo NXT theo kho (WH-TA-TT, WH-TA-GVM, WH-LYS-SR, Kho Ký Gửi) và kỳ đối chiếu.',
                    'Kiểm tra cân đối Tồn Đầu Kỳ + Nhập (GR/TH-/TO nhập) - Xuất (DO/TO xuất) = Tồn Cuối Kỳ cùng giá vốn bình quân.',
                ],
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.financeArAp, caption: 'Hình 6.1: Màn hình Công Nợ Phải Thu (AR), Phải Trả (AP), AR Aging & Sao Kê Ngân Hàng' },
            { ...SCREENSHOTS.paymentRequests, caption: 'Hình 6.2: Màn hình Đề Nghị Thanh Toán & kiểm soát ngân sách theo hạng mục' },
            { ...SCREENSHOTS.invoiceGuard, caption: 'Hình 6.3: Khóa chặn xuất hóa đơn trực tiếp trên Đơn Ký Gửi' },
            { ...SCREENSHOTS.nxt, caption: 'Hình 6.4: Báo cáo Nhập Xuất Tồn (NXT) cập nhật thời gian thực' },
        ],
    },
    {
        key: 'system',
        code: 'SYS / RBAC',
        title: 'Nhân Sự, Tài Khoản & Phân Quyền Hệ Thống (RBAC)',
        subtitle: 'Quản lý tài khoản người dùng, phân quyền vai trò chi tiết và ma trận phê duyệt',
        routeLabel: '/dashboard/settings & /dashboard/audit-log',
        roleBadges: ['Admin / IT', 'CEO / BOD', 'HR'],
        iconName: 'system',
        summary:
            'Đảm bảo bảo mật dữ liệu doanh nghiệp bằng việc cấp đúng quyền xem giá vốn/margin, quyền duyệt đơn hàng, cấu hình thông tin 2 pháp nhân (TA / LC) và theo dõi nhật ký thao tác toàn hệ thống.',
        steps: [
            {
                stepNo: '1',
                title: 'Tạo Tài Khoản & Gán Vai Trò Nhân Sự',
                actor: 'Admin Hệ Thống / HR',
                screenPath: 'Hệ Thống → Cài Đặt Hệ Thống (/dashboard/settings)',
                details: [
                    'Thêm tài khoản nhân viên mới với email nội bộ và gán vào nhóm vai trò tương ứng (Sales Rep, Sales Manager, Sale Admin, Thủ Kho, Thu Mua, Kế Toán, Operation Manager).',
                    'Khóa/vô hiệu hóa ngay quyền truy cập khi nhân sự nghỉ việc hoặc thay đổi vị trí.',
                ],
            },
            {
                stepNo: '2',
                title: 'Cấu Hình Phân Quyền (RBAC) & Ma Trận Phê Duyệt',
                actor: 'Admin Hệ Thống / CEO',
                screenPath: 'Hệ Thống → Cài Đặt → Phân Quyền & Ma Trận Duyệt (/dashboard/settings)',
                details: [
                    'Tích chọn chi tiết quyền Xem / Tạo / Sửa / Duyệt trên từng phân hệ chức năng (ví dụ chỉ Sale Admin, Kế Toán, CEO mới được xem Giá vốn COGS & Check Margin).',
                    'Thiết lập ngưỡng giá trị hoặc điều kiện chuyển cấp phê duyệt trong Ma trận duyệt tự động cho Tờ Trình, PO, SO và Đề Nghị Thanh Toán.',
                ],
            },
            {
                stepNo: '3',
                title: 'Quản Lý Pháp Nhân (TA / LC) & Nhật Ký Kiểm Toán (Audit Log)',
                actor: 'Admin Hệ Thống / CEO',
                screenPath: 'Hệ Thống → Pháp Nhân & Nhật Ký Hệ Thống (/dashboard/audit-log)',
                details: [
                    'Cập nhật thông tin MST, địa chỉ, tài khoản ngân hàng của 2 pháp nhân Thắng Ân (TA) và Ly\'s Cellar (LC) để đồng bộ lên mẫu in PDF và hóa đơn điện tử VNPT.',
                    'Tra cứu Nhật Ký Kiểm Toán (/dashboard/audit-log) để kiểm tra lịch sử ai đã tạo, sửa, duyệt hoặc xóa chứng từ theo thời gian thực.',
                ],
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.sysSettings, caption: 'Hình 7.1: Quản lý Tài Khoản, Phân Quyền RBAC & Cấu Hình Hệ Thống' },
        ],
    },
]

const STAGES: StageSection[] = [
    {
        id: 'stage-1',
        number: 'Giai đoạn 01',
        title: 'Đặt Hàng Nhập Khẩu (PO) & Nhập Kho (GR)',
        subtitle: 'Tạo đơn đặt hàng nhà cung cấp làm chứng từ gốc trước khi hàng cập kho',
        routeLabel: '/dashboard/procurement → /dashboard/warehouse',
        roles: ['PURCHASING', 'WAREHOUSE', 'FINANCE'],
        roleBadges: ['Thu Mua', 'Thủ Kho', 'Kế Toán'],
        iconName: 'po',
        summary:
            'Mọi lô hàng nhập về kho đều bắt buộc xuất phát từ một Đơn đặt hàng (Purchase Order - PO) đã duyệt. Thủ kho không thể tự tạo Phiếu nhập kho (GR) nếu chưa có PO hợp lệ.',
        steps: [
            {
                stepNo: '1.1',
                title: 'Tạo & Phê Duyệt Đơn Đặt Hàng (PO)',
                actor: 'Thu Mua',
                screenPath: 'Thu Mua → Đơn Đặt Hàng (PO)',
                details: [
                    'Vào phân hệ Thu Mua (/dashboard/procurement), bấm "Tạo PO Mới".',
                    'Chọn Nhà cung cấp, loại tiền tệ (USD / EUR / AUD / VND), danh sách SKU rượu và số lượng đặt.',
                    'Gửi duyệt PO để chuyển trạng thái sang "Đã Duyệt / Đang Giao" — lúc này hệ thống mới mở khóa cho Thủ kho chọn PO để nhập hàng.',
                ],
                callout: {
                    type: 'warning',
                    title: 'Lưu ý thực tế khi hàng cập kho',
                    text: 'Nếu kho báo không tìm thấy PO trong màn hình tạo Phiếu Nhập Kho (GR), Thu Mua cần kiểm tra xem PO đã được bấm "Duyệt" hay còn ở trạng thái "Nháp".',
                },
            },
            {
                stepNo: '1.2',
                title: 'Tạo Phiếu Nhập Kho (GR) Từ PO Đã Duyệt',
                actor: 'Thủ Kho',
                screenPath: 'Kho Vận (WMS) → Phiếu Nhập Kho (GR)',
                details: [
                    'Vào Kho Vận (/dashboard/warehouse), chọn tab Phiếu Nhập Kho (GR) và bấm "Tạo Phiếu Nhập Kho".',
                    'Chọn đúng mã PO đã duyệt, chọn Kho nhập đích (thường là Kho Thường Tín WH-TA-TT đối với hàng nhập khẩu nguyên cont).',
                    'Nhập thực tế số chai nhận được, số lô (Batch/Lot) và xác nhận nhập kho. Tồn kho sẵn sàng sẽ cộng ngay vào kho đích.',
                ],
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.po, caption: 'Hình 1.1: Danh sách Đơn Đặt Hàng (PO) theo dõi trạng thái duyệt & tiến độ về kho' },
            { ...SCREENSHOTS.gr, caption: 'Hình 1.2: Phiếu Nhập Kho (GR) liên kết trực tiếp mã PO gốc về kho đích' },
        ],
    },
    {
        id: 'stage-2',
        number: 'Giai đoạn 02',
        title: 'Chuyển Kho Nội Bộ (Transfer Order)',
        subtitle: 'Điều chuyển tồn kho từ Kho Tổng Thường Tín (WH-TA-TT) sang kho giao hàng',
        routeLabel: '/dashboard/transfers',
        roles: ['WAREHOUSE', 'SALES'],
        roleBadges: ['Thủ Kho', 'Sales (theo dõi)'],
        iconName: 'transfer',
        summary:
            'Kho Thường Tín (WH-TA-TT) là kho lưu trữ bảo quản nhiệt độ tiêu chuẩn, chỉ phục vụ lưu kho và điều chuyển nội bộ — không xuất giao trực tiếp cho khách hàng.',
        videoFileNames: ['transfer-tutorial.mp4'],
        steps: [
            {
                stepNo: '2.1',
                title: 'Tạo Lệnh Chuyển Kho (TO)',
                actor: 'Thủ Kho',
                screenPath: 'Kho Vận → Chuyển Kho Nội Bộ',
                details: [
                    'Truy cập /dashboard/transfers, bấm "Tạo Lệnh Chuyển Kho".',
                    'Chọn Kho nguồn: WH-TA-TT (Kho Thường Tín) → Kho đích: WH-TA-GVM (Kho Thắng Ân GVM) hoặc WH-LYS-SR (Showroom LYS).',
                    'Chọn từng SKU và số lượng chai cần điều chuyển, sau đó xác nhận Xuất Chuyển Kho.',
                ],
                callout: {
                    type: 'danger',
                    title: 'Quy tắc cứng về kho xuất bán',
                    text: 'TUYỆT ĐỐI KHÔNG xuất Lệnh Giao Hàng (DO) trực tiếp từ WH-TA-TT. Hàng phải được chuyển về WH-TA-GVM hoặc WH-LYS-SR trước khi giao khách.',
                },
            },
            {
                stepNo: '2.2',
                title: 'Nhận Hàng Tại Kho Đích & Xác Nhận Hoàn Tất',
                actor: 'Thủ Kho nhận',
                screenPath: 'Kho Vận → Chuyển Kho Nội Bộ',
                details: [
                    'Khi xe vận chuyển đến GVM hoặc Showroom, thủ kho nhận kiểm đếm lại số chai.',
                    'Bấm "Xác Nhận Nhận Hàng" trên phiếu TO — tồn kho tự động trừ khỏi WH-TA-TT và cộng vào kho đích.',
                ],
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.transfers, caption: 'Hình 2.1: Quản lý các lệnh Chuyển Kho Nội Bộ (TO) giữa Thường Tín, GVM và Showroom' },
        ],
    },
    {
        id: 'stage-3',
        number: 'Giai đoạn 03',
        title: 'Quản Lý Đơn Hàng Tập Trung & Phê Duyệt',
        subtitle: 'Tạo Đơn Thương Mại, Đơn Ký Gửi hoặc Đơn Tasting trên cùng một màn hình thống nhất',
        routeLabel: '/dashboard/sales',
        roles: ['SALES', 'FINANCE'],
        roleBadges: ['Sales', 'Sale Admin', 'Kế Toán'],
        iconName: 'sales',
        summary:
            'Toàn bộ đơn bán hàng bình thường (Thương Mại), đơn xuất ký gửi (Ký Gửi) và đơn Tasting được tập trung tại một màn hình quản lý danh sách duy nhất để dễ lọc, kiểm soát trạng thái và xử lý nhanh.',
        videoFileNames: ['order-tutorial.mp4'],
        steps: [
            {
                stepNo: '3.1',
                title: 'Phân Biệt Nhanh 3 Loại Đơn Trên Danh Sách Tập Trung',
                actor: 'Sales & Sale Admin',
                screenPath: 'Bán Hàng → Đơn Bán Hàng (SO)',
                details: [
                    'Sử dụng thanh bộ lọc nhanh ngay đầu bảng: Tất cả | Thương Mại | Ký Gửi | Tasting.',
                    'Các đơn ký gửi có badge nhãn "Ký Gửi" màu hổ phách giúp phân biệt tức thì với đơn Thương Mại và đơn Tasting (Không thu tiền).',
                    'Với đơn ký gửi đã giao hàng, nút thao tác nhanh "Chốt Ký Gửi" hiển thị trực tiếp ở cột Thao tác (hoặc ngay trong Drawer chi tiết đơn).',
                ],
            },
            {
                stepNo: '3.2',
                title: 'Tạo Đơn Hàng Mới (Chọn Đúng Loại Đơn) & Duyệt 1 Bước',
                actor: 'Sales / Sale Admin',
                screenPath: 'Bán Hàng → + Tạo Đơn Mới',
                details: [
                    'Bấm "+ Tạo Đơn Mới", chọn chính xác Loại đơn hàng ở đầu form: Đơn Thương Mại (STANDARD), Đơn Ký Gửi (CONSIGNMENT) hoặc Đơn Tasting (TASTING).',
                    'Chọn Khách hàng, Kênh bán (HORECA / Wholesale / VIP Direct), sản phẩm và mức chiết khấu.',
                    'Sale Admin thực hiện Duyệt 1 bước (Single-step Approval) để đẩy đơn sang trạng thái Đã Duyệt, sẵn sàng cho Kho tạo DO.',
                ],
                callout: {
                    type: 'tip',
                    title: 'Phân biệt nhanh Ký Gửi vs Thương Mại',
                    text: 'Nếu khách gửi hàng đi sự kiện, thử rượu hoặc đặt tủ trưng bày (chưa chốt mua đứt 100%), BẮT BUỘC chọn "Đơn Ký Gửi". Nếu tạo nhầm sang Đơn Thương Mại, hệ thống sẽ ghi nhận công nợ và cho xuất hóa đơn sai bản chất.',
                },
            },
            {
                stepNo: '3.3',
                title: 'Trường Hợp Đặc Biệt: Thắng Ân (TA) Xuất Bán Nội Bộ Cho Ly\'s Cellar (LC)',
                actor: 'Sales / Kế Toán (TA) & Thu Mua / Thủ Kho (LC)',
                screenPath: 'Bán Hàng (SO) + Xuất Kho (DO) & Mua Hàng (PO) + Nhập Kho (GR)',
                details: [
                    'Khi Ly\'s Cellar cần lấy hàng từ Thắng Ân để xuất bán B2B/B2C, phải thực hiện đủ 2 đầu giao dịch mua - bán giữa 2 pháp nhân (không dùng Phiếu Chuyển Kho TO vì TO không đổi chủ sở hữu pháp nhân của lô hàng).',
                    'Đầu bán (Thắng Ân - TA): Tạo STANDARD SO (Pháp nhân: Thắng Ân, Khách hàng: Ly\'s Cellar) → Duyệt SO → Tạo DO xuất từ kho WH-TA-GVM → Phát hành hóa đơn ARInvoice / VNPT.',
                    'Đầu mua (Ly\'s Cellar - LC): Tạo PO (Pháp nhân: Ly\'s Cellar, NCC: Thắng Ân) → Duyệt PO → Tạo GR nhập vào kho WH-LYS-SR để tạo lô StockLot mang pháp nhân LC → Ghi nhận APInvoice đối trừ công nợ nội bộ.',
                ],
                callout: {
                    type: 'warning',
                    title: 'Lưu ý khóa kiểm soát pháp nhân khi xuất kho',
                    text: 'WMS luôn kiểm tra khớp 3 yếu tố: Pháp nhân SO = Pháp nhân Kho xuất = Chủ sở hữu lô hàng (ownerEntityId). Chỉ sau khi LYS hoàn tất GR nhập kho từ PO, lô hàng mới mang pháp nhân LC để xuất bán ra ngoài.',
                },
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.salesPriceList, caption: 'Hình 3.1: Bảng Giá niêm yết & giá bán theo từng kênh phân phối' },
            { ...SCREENSHOTS.salesMargin, caption: 'Hình 3.2: Công cụ Check Margin kiểm tra lợi nhuận gộp trước khi chốt đơn' },
            { ...SCREENSHOTS.salesUnified, caption: 'Hình 3.3: Danh sách Đơn Hàng tập trung với bộ lọc nhanh Tất cả / Thương Mại / Ký Gửi / Tasting' },
            { ...SCREENSHOTS.salesDrawer, caption: 'Hình 3.4: Drawer tạo mới cho phép chọn rõ 3 loại đơn ngay từ đầu' },
        ],
    },
    {
        id: 'stage-4',
        number: 'Giai đoạn 04',
        title: 'Xuất Kho Giao Hàng (DO)',
        subtitle: 'Tạo Lệnh Giao Hàng từ SO đã duyệt theo đúng pháp nhân & nguyên tắc FIFO/FEFO',
        routeLabel: '/dashboard/warehouse',
        roles: ['WAREHOUSE', 'SALES'],
        roleBadges: ['Thủ Kho', 'Sales (theo dõi)'],
        iconName: 'do',
        summary:
            'Kho thực hiện xuất hàng dựa trên Đơn Bán Hàng (SO) đã duyệt. Hệ thống tự động kiểm tra tồn kho thực tế và ghi nhận xuất theo lô cũ trước (FIFO/FEFO).',
        steps: [
            {
                stepNo: '4.1',
                title: 'Kiểm Tra Pháp Nhân (TA vs LC) & Chọn Kho Xuất',
                actor: 'Thủ Kho',
                screenPath: 'Kho Vận (WMS) → Xuất Kho (DO)',
                details: [
                    'Vào tab Lệnh Giao Hàng (DO) tại /dashboard/warehouse, chọn "Tạo Lệnh Giao Hàng" từ mã SO đã duyệt.',
                    'Đảm bảo khớp đúng kho của pháp nhân đơn hàng (Kho Thắng Ân WH-TA-GVM hoặc Showroom WH-LYS-SR).',
                    'Với Đơn Ký Gửi (CONSIGNMENT), khi Thủ Kho bấm Xác Nhận Xuất Kho, hệ thống tự động trừ tồn kho vật lý và cộng ngay số lượng đó vào "Kho Ký Gửi Khách Hàng" (WH-CSG-...).',
                ],
                callout: {
                    type: 'warning',
                    title: 'Đồng bộ Ký Gửi tự động',
                    text: 'Chỉ cần Thủ Kho chốt "Đã Xuất Kho" trên DO của đơn Ký Gửi, lô hàng sẽ tự động ghi nhận vào Kho Ký Gửi theo đúng khách hàng mà không cần Sales nhập tay lại.',
                },
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.wmsOverview, caption: 'Hình 4.1: Tổng quan Tồn Kho & Vị trí kệ thân thiện trước khi nhặt hàng xuất kho' },
            { ...SCREENSHOTS.do, caption: 'Hình 4.2: Quản lý Lệnh Giao Hàng (DO) xuất từ kho bán hàng & theo dõi trạng thái giao' },
        ],
    },
    {
        id: 'stage-5',
        number: 'Giai đoạn 05',
        title: 'Ký Gửi Dài Hạn, Ngắn Hạn (1–5 Ngày) & Hoàn Hàng',
        subtitle: 'Quy trình chuẩn cho cả Ký Gửi Dài Hạn & Ngắn Hạn: Chốt Bán 1 chạm + Hoàn Kho TH-',
        routeLabel: '/dashboard/consignment & /dashboard/sales',
        roles: ['SALES', 'WAREHOUSE', 'FINANCE'],
        roleBadges: ['Sales', 'Thủ Kho', 'Kế Toán'],
        iconName: 'consignment',
        summary:
            'Sau khi xuất hàng ký gửi (dù dài hạn hay ngắn hạn 1–5 ngày sự kiện), Sales xử lý phần hàng đã tiêu thụ và phần hàng dư mang về ngay trên cùng luồng đối soát ký gửi — KHÔNG dùng màn hình Trả Hàng Thương Mại.',
        videoFileNames: ['consignment-tutorial.mp4'],
        steps: [
            {
                stepNo: '5.1',
                title: 'Kịch Bản A — Ký Gửi Ngắn Hạn (1–5 Ngày) hoặc Tất Toán 1 Chạm',
                actor: 'Sales',
                screenPath: 'Bán Hàng (nút Chốt Ký Gửi) hoặc Ký Gửi (/dashboard/consignment)',
                details: [
                    'Mở cửa sổ "Tất Toán & Hoàn Hàng Ký Gửi" từ nút "Chốt Ký Gửi" trên đơn hàng hoặc trong phân hệ Ký Gửi.',
                    'Nhập Số chai khách ĐÃ DÙNG / BÁN cho từng SKU → Hệ thống tự động tạo 01 Đơn Bán Hàng Thương Mại (STANDARD SO) từ Kho Ký Gửi kèm đầy đủ Giá vốn (COGS) để Kế Toán xuất hóa đơn VAT.',
                    'Số chai khách KHÔNG DÙNG hết → Đánh dấu hoàn về kho hoặc lập Lệnh Hoàn Hàng (TH-) cho Thủ Kho kiểm đếm nhập lại.',
                ],
            },
            {
                stepNo: '5.2',
                title: 'Kịch Bản B — Lập Lệnh Hoàn Hàng Ký Gửi (TH-) & Kho Kiểm Đếm',
                actor: 'Sales lập lệnh → Thủ Kho nhận',
                screenPath: 'Ký Gửi → Tạo Lệnh Hoàn Hàng',
                details: [
                    'Bước 1 (Sales): Bấm "Tạo Lệnh Hoàn Hàng", chọn Kho Ký Gửi của khách, chọn Kho đích nhận về (WH-TA-GVM hoặc WH-LYS-SR), nhập số lượng trả cho từng SKU → Tạo phiếu mã TH-xxxxxx.',
                    'Bước 2 (Thủ Kho): Khi shipper mang hàng về kho, Thủ Kho mở phiếu TH-, kiểm đếm thực tế từng chai (nhập số lượng thực nhận) và bấm "Xác Nhận Nhập Kho". Tồn kho ký gửi trừ xuống và tồn kho bán tăng lại ngay lập tức.',
                ],
                callout: {
                    type: 'danger',
                    title: 'Quy tắc xử lý chai vỡ/hỏng & màn hình hoàn hàng',
                    text: '1) Nếu phát hiện chai bị vỡ hoặc hỏng tem khi hoàn về: CỨ NHẬP TẤT CẢ VỀ KHO TRƯỚC qua phiếu TH- để khớp chứng từ hoàn; sau đó lập phiếu Hủy/Hao hụt (Write-off) riêng tại Kho.\n2) TUYỆT ĐỐI KHÔNG dùng màn hình /dashboard/returns (Trả hàng sau xuất hóa đơn) để hoàn hàng ký gửi.',
                },
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.csgOverview, caption: 'Hình 5.1: Màn hình Ký Gửi theo dõi tồn tại kho khách, đối soát bán & lệnh hoàn TH-' },
            { ...SCREENSHOTS.csgReturn, caption: 'Hình 5.2: Modal Tạo Lệnh Hoàn Hàng Ký Gửi (TH-) chọn kho ký gửi khách & kho đích' },
        ],
    },
    {
        id: 'stage-6',
        number: 'Giai đoạn 06',
        title: 'Xuất Hóa Đơn VAT (VNPT) & Báo Cáo Nhập Xuất Tồn (NXT)',
        subtitle: 'Cơ chế khóa chặn xuất hóa đơn sai trên đơn ký gửi & đối soát tồn kho cuối kỳ',
        routeLabel: '/dashboard/sales & /dashboard/warehouse',
        roles: ['FINANCE', 'SALES', 'WAREHOUSE'],
        roleBadges: ['Kế Toán', 'Sales', 'Thủ Kho'],
        iconName: 'invoice',
        summary:
            'Hệ thống tự động chặn không cho phát hành hóa đơn VAT trên Đơn Ký Gửi gốc để tránh xuất trùng thuế. Hóa đơn chỉ được xuất trên Đơn Bán Hàng (STANDARD SO) phát sinh sau khi đã chốt ký gửi hoặc đơn Thương Mại chuẩn.',
        steps: [
            {
                stepNo: '6.1',
                title: 'Kiểm Soát Chặn Hóa Đơn Trên Đơn Ký Gửi',
                actor: 'Kế Toán & Sales',
                screenPath: 'Chi tiết Đơn Hàng (/dashboard/sales)',
                details: [
                    'Khi mở chi tiết một Đơn Ký Gửi (CONSIGNMENT), hệ thống hiển thị banner khóa cảnh báo: "Đơn Hàng Ký Gửi — Không Xuất Hóa Đơn Trực Tiếp".',
                    'Để xuất hóa đơn VAT cho phần rượu khách đã tiêu thụ, mở Đơn Thương Mại (STANDARD SO) vừa được sinh ra từ bước Tất Toán Ký Gửi (Hình 5.1).',
                    'Trên STANDARD SO, Kế Toán kiểm tra thông tin MST khách hàng, bấm phát hành hóa đơn điện tử VNPT và đồng bộ trạng thái đã xuất.',
                ],
                callout: {
                    type: 'tip',
                    title: 'Giá vốn (COGS) chuẩn trên đơn chốt ký gửi',
                    text: 'Hệ thống đã tự động lấy giá vốn FIFO từ chính lô hàng ký gửi để gắn vào Đơn Thương Mại mới tạo, đảm bảo báo cáo Lợi Nhuận Gộp (GP) khớp chính xác theo từng hóa đơn.',
                },
            },
            {
                stepNo: '6.2',
                title: 'Đối Soát Báo Cáo Nhập Xuất Tồn (NXT)',
                actor: 'Thủ Kho & Kế Toán',
                screenPath: 'Kho Vận (WMS) → Báo Cáo NXT',
                details: [
                    'Cuối tuần hoặc cuối tháng, truy cập Kho Vận → Báo Cáo Nhập Xuất Tồn (NXT).',
                    'Lọc theo từng Kho (WH-TA-TT, WH-TA-GVM, WH-LYS-SR, Kho Ký Gửi) và khoảng ngày để kiểm tra Tồn Đầu Kỳ + Nhập - Xuất = Tồn Cuối Kỳ.',
                    'Mọi phiếu GR, TO, DO, TH- đều phản ánh theo thời gian thực trên sổ NXT.',
                ],
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.invoiceGuard, caption: 'Hình 6.1: Cơ chế khóa chặn xuất hóa đơn trực tiếp trên Đơn Ký Gửi trong Drawer chi tiết' },
            { ...SCREENSHOTS.financeArAp, caption: 'Hình 6.2: Quản lý Công Nợ Phải Thu (AR), Phải Trả (AP) & Đối Soát Sao Kê' },
            { ...SCREENSHOTS.nxt, caption: 'Hình 6.3: Báo Cáo Nhập Xuất Tồn Kho (NXT) đối soát Tồn Đầu Kỳ, Nhập, Xuất và Tồn Cuối Kỳ' },
        ],
    },
]

const GOLDEN_RULES = [
    {
        code: 'RULE-01',
        title: 'Bắt buộc có PO đã duyệt trước khi tạo GR',
        desc: 'Thủ kho chỉ tạo được Phiếu Nhập Kho (GR) từ các PO đã qua bước phê duyệt tại /dashboard/procurement.',
    },
    {
        code: 'RULE-02',
        title: 'Kho Thường Tín (WH-TA-TT) chỉ chuyển nội bộ',
        desc: 'Không xuất DO giao khách trực tiếp từ WH-TA-TT. Phải tạo Lệnh Chuyển Kho (TO) về WH-TA-GVM hoặc WH-LYS-SR.',
    },
    {
        code: 'RULE-03',
        title: 'Chọn đúng Loại Đơn ngay khi tạo SO',
        desc: 'Phân tách rõ Đơn Thương Mại, Đơn Ký Gửi và Đơn Tasting ngay từ form tạo mới để không sai lệch công nợ & hóa đơn.',
    },
    {
        code: 'RULE-04',
        title: 'Không xuất hóa đơn trên Đơn Ký Gửi gốc',
        desc: 'Luôn thực hiện "Chốt Ký Gửi / Tất Toán" để hệ thống tạo STANDARD SO kèm giá vốn rồi mới xuất hóa đơn VNPT.',
    },
    {
        code: 'RULE-05',
        title: 'Hoàn ký gửi dùng phiếu TH-, không dùng /dashboard/returns',
        desc: 'Tạo lệnh hoàn TH- trong phân hệ Ký Gửi; Thủ kho kiểm đếm thực nhận và bấm xác nhận nhập lại kho.',
    },
    {
        code: 'RULE-06',
        title: 'Chai vỡ/hỏng vẫn nhập về kho trước',
        desc: 'Khi hàng ký gửi hoàn về có chai vỡ, vẫn nhập đủ về kho qua TH- để chốt chứng từ rồi mới làm phiếu hủy riêng.',
    },
]

const TROUBLESHOOTING = [
    {
        symptom: 'Thủ kho báo không thấy PO khi tạo Phiếu Nhập Kho (GR)',
        cause: 'PO đang ở trạng thái Nháp / Chờ duyệt, chưa được Thu Mua hoặc quản lý bấm Duyệt.',
        action: 'Thu Mua vào /dashboard/procurement kiểm tra và chuyển PO sang trạng thái Đã Duyệt.',
    },
    {
        symptom: 'Không thấy nút xuất hóa đơn VNPT trong chi tiết Đơn Hàng',
        cause: 'Đơn đang là loại Ký Gửi (CONSIGNMENT) — hệ thống cố tình khóa chặn để tránh xuất hóa đơn sai.',
        action: 'Bấm "Chốt Ký Gửi" để tất toán phần khách dùng thành 1 STANDARD SO mới rồi xuất hóa đơn trên SO đó.',
    },
    {
        symptom: 'Số lượng hoàn ký gửi có chai bị vỡ khi vận chuyển về',
        cause: 'Rủi ro vận chuyển thực tế khi thu hồi hàng sự kiện / ngắn hạn.',
        action: 'Thủ kho vẫn nhập đủ số chai về kho qua phiếu TH-, sau đó tạo phiếu Hao hụt / Vỡ hỏng riêng trong Kho.',
    },
    {
        symptom: 'Không tạo được Lệnh Giao Hàng (DO) vì báo thiếu tồn kho',
        cause: 'Hàng còn nằm ở Kho Thường Tín (WH-TA-TT) hoặc kho khác pháp nhân.',
        action: 'Tạo Lệnh Chuyển Kho (TO) tại /dashboard/transfers từ WH-TA-TT sang WH-TA-GVM / WH-LYS-SR và xác nhận nhận.',
    },
]

function formatDuration(sec: number | null): string {
    if (!sec || sec <= 0) return '00:00'
    const mins = Math.floor(sec / 60)
    const secs = sec % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function StageIcon({ name }: { name: StageSection['iconName'] }) {
    const cls = 'text-[#0E7490]'
    switch (name) {
        case 'po':
            return <PackageCheck size={16} className={cls} aria-hidden />
        case 'transfer':
            return <ArrowLeftRight size={16} className={cls} aria-hidden />
        case 'sales':
            return <ShoppingCart size={16} className={cls} aria-hidden />
        case 'do':
            return <Truck size={16} className={cls} aria-hidden />
        case 'consignment':
            return <Handshake size={16} className={cls} aria-hidden />
        case 'invoice':
            return <FileSpreadsheet size={16} className={cls} aria-hidden />
    }
}

function ModuleIcon({ name }: { name: ModuleGuideSection['iconName'] }) {
    const cls = 'text-[#0E7490]'
    switch (name) {
        case 'overview':
            return <LayoutDashboard size={16} className={cls} aria-hidden />
        case 'master':
            return <Database size={16} className={cls} aria-hidden />
        case 'procurement':
            return <PackageCheck size={16} className={cls} aria-hidden />
        case 'sales':
            return <ShoppingCart size={16} className={cls} aria-hidden />
        case 'warehouse':
            return <Truck size={16} className={cls} aria-hidden />
        case 'finance':
            return <FileSpreadsheet size={16} className={cls} aria-hidden />
        case 'system':
            return <Settings size={16} className={cls} aria-hidden />
    }
}

const SIDEBAR_SHORT_LABELS: Record<string, string> = {
    overview: 'Tờ Trình & Phê Duyệt',
    'master-data': 'Danh Mục & Khách Hàng',
    procurement: 'Mua Hàng & Nhập Kho',
    sales: 'Bán Hàng, Giá & Margin',
    warehouse: 'Kho Vận & Ký Gửi',
    finance: 'Tài Chính & Thanh Toán',
    system: 'Tài Khoản & Phân Quyền',
}

function ModuleVideoPlayer({
    videos,
    heading = 'Video hướng dẫn',
}: {
    videos: PublicVideoGuide[]
    heading?: string
}) {
    const [selectedId, setSelectedId] = useState<string>(videos[0]?.id ?? '')

    useEffect(() => {
        if (videos.length === 0) {
            setSelectedId('')
            return
        }
        if (!videos.some((v) => v.id === selectedId)) {
            setSelectedId(videos[0].id)
        }
    }, [videos, selectedId])

    const activeVideo = useMemo(
        () => videos.find((v) => v.id === selectedId) ?? videos[0] ?? null,
        [videos, selectedId]
    )

    if (!activeVideo) return null

    return (
        <div className="space-y-3">
            {heading && (
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#0F172A]">{heading}</h3>
                    <span className="text-xs text-[#64748B]">
                        {videos.length} clip{activeVideo.durationSec ? ` · ${formatDuration(activeVideo.durationSec)}` : ''}
                    </span>
                </div>
            )}

            <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#0F172A]">
                <video
                    key={activeVideo.id}
                    src={activeVideo.streamUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="aspect-video w-full bg-[#0F172A]"
                />
            </div>

            <div>
                <div className="text-sm font-semibold text-[#0F172A]">{activeVideo.title}</div>
                {activeVideo.description && (
                    <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">{activeVideo.description}</p>
                )}
            </div>

            {videos.length > 1 && (
                <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                    {videos.map((v, idx) => {
                        const isActive = v.id === activeVideo.id
                        return (
                            <button
                                key={v.id}
                                type="button"
                                onClick={() => setSelectedId(v.id)}
                                className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition cursor-pointer ${
                                    isActive
                                        ? 'bg-white font-semibold text-[#0E7490]'
                                        : 'text-[#334155] hover:bg-white/70 hover:text-[#0F172A]'
                                }`}
                            >
                                <span className="flex min-w-0 items-center gap-2.5">
                                    <span
                                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                                            isActive
                                                ? 'bg-[#0E7490] text-white'
                                                : 'bg-[#E2E8F0] text-[#475569]'
                                        }`}
                                    >
                                        {idx + 1}
                                    </span>
                                    <span className="truncate">{v.title}</span>
                                </span>
                                {v.durationSec ? (
                                    <span className="shrink-0 font-mono text-[11px] text-[#64748B]">
                                        {formatDuration(v.durationSec)}
                                    </span>
                                ) : null}
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

function CollapsibleStageVideo({ videos }: { videos: PublicVideoGuide[] }) {
    const [open, setOpen] = useState(false)
    if (videos.length === 0) return null
    const first = videos[0]

    return (
        <div className="pt-1">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0E7490] transition hover:border-[#0E7490] hover:bg-white cursor-pointer"
            >
                <PlayCircle size={14} aria-hidden />
                <span>
                    {open ? 'Thu gọn clip minh họa' : `Xem clip minh họa: ${first.title}`}
                </span>
                {first.durationSec ? (
                    <span className="font-mono text-[11px] text-[#64748B]">
                        ({formatDuration(first.durationSec)})
                    </span>
                ) : null}
                {open ? <ChevronUp size={13} aria-hidden /> : <ChevronDown size={13} aria-hidden />}
            </button>
            {open && (
                <div className="mt-3">
                    <ModuleVideoPlayer videos={videos} heading="" />
                </div>
            )}
        </div>
    )
}

function StepsTimeline({ steps }: { steps: StepItem[] }) {
    return (
        <div className="space-y-6">
            {steps.map((step, idx) => (
                <div key={step.stepNo} className="relative flex gap-4">
                    <div className="flex flex-col items-center">
                        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#0E7490] px-1.5 text-[11px] font-semibold text-white">
                            {step.stepNo}
                        </span>
                        {idx < steps.length - 1 && (
                            <div className="mt-2 w-px flex-1 bg-[#E2E8F0]" aria-hidden />
                        )}
                    </div>

                    <div className="min-w-0 flex-1 pb-2">
                        <h4 className="text-sm font-semibold text-[#0F172A] sm:text-base">{step.title}</h4>
                        <div className="mt-0.5 text-xs text-[#64748B]">
                            Phụ trách: {step.actor} · {step.screenPath}
                        </div>

                        <ul className="mt-2.5 space-y-1.5 text-sm leading-relaxed text-[#334155]">
                            {step.details.map((line, i) => (
                                <li key={i} className="flex items-start gap-2">
                                    <ChevronRight
                                        size={14}
                                        className="mt-1 shrink-0 text-[#0891B2]"
                                        aria-hidden
                                    />
                                    <span>{line}</span>
                                </li>
                            ))}
                        </ul>

                        {step.callout && (
                            <div
                                className={`mt-3 rounded-r-md border-l-2 px-3.5 py-2.5 text-xs leading-relaxed ${
                                    step.callout.type === 'danger'
                                        ? 'border-[#B91C1C] bg-[#FEF2F2]/70 text-[#991B1B]'
                                        : step.callout.type === 'warning'
                                        ? 'border-[#B45309] bg-[#FFFBEB]/80 text-[#92400E]'
                                        : 'border-[#0E7490] bg-[#F0F9FF]/80 text-[#075985]'
                                }`}
                            >
                                <div className="flex items-center gap-1.5 font-semibold">
                                    <AlertTriangle size={13} aria-hidden />
                                    <span>{step.callout.title}</span>
                                </div>
                                <p className="mt-1 whitespace-pre-line">{step.callout.text}</p>
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>
    )
}

function ScreenshotsGrid({
    screenshots,
    onZoom,
}: {
    screenshots: ScreenshotItem[]
    onZoom: (shot: ScreenshotItem) => void
}) {
    if (screenshots.length === 0) return null
    return (
        <div
            className={`grid gap-4 ${
                screenshots.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
        >
            {screenshots.map((shot) => (
                <figure
                    key={shot.src}
                    className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]"
                >
                    <button
                        type="button"
                        onClick={() => onZoom(shot)}
                        className="group relative block w-full overflow-hidden bg-white text-left cursor-zoom-in"
                        title="Bấm để phóng to ảnh"
                    >
                        <img
                            src={shot.src}
                            alt={shot.alt}
                            loading="lazy"
                            className="h-auto w-full object-cover transition duration-200 group-hover:scale-[1.01]"
                        />
                        <span className="no-print absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-md bg-[#0F172A]/80 px-2 py-1 text-[11px] font-medium text-white opacity-90 transition group-hover:bg-[#0E7490]">
                            <ZoomIn size={12} aria-hidden />
                            <span>Phóng to</span>
                        </span>
                    </button>
                    <figcaption className="border-t border-[#E2E8F0] px-3 py-2 text-xs text-[#475569]">
                        {shot.caption}
                    </figcaption>
                </figure>
            ))}
        </div>
    )
}

export function HdsdClient({ videos }: { videos: PublicVideoGuide[] }) {
    const [activePage, setActivePage] = useState<string>('flow')
    const [searchQuery, setSearchQuery] = useState<string>('')
    const [selectedRole, setSelectedRole] = useState<RoleKey>('ALL')
    const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false)
    const [copied, setCopied] = useState(false)
    const [lightbox, setLightbox] = useState<ScreenshotItem | null>(null)

    useEffect(() => {
        if (!lightbox) return
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setLightbox(null)
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [lightbox])

    const moduleVideosMap = useMemo(() => {
        const map = new Map<string, PublicVideoGuide[]>()
        for (const mod of MODULE_SECTIONS) {
            const keys = new Set([mod.key, ...(mod.extraScreenKeys ?? [])])
            map.set(
                mod.key,
                videos.filter((v) => keys.has(v.screenKey))
            )
        }
        return map
    }, [videos])

    const customExtraVideos = useMemo(() => {
        const knownKeys = new Set<string>()
        for (const mod of MODULE_SECTIONS) {
            knownKeys.add(mod.key)
            for (const k of mod.extraScreenKeys ?? []) knownKeys.add(k)
        }
        return videos.filter((v) => !knownKeys.has(v.screenKey))
    }, [videos])

    const pageOrder = useMemo(() => {
        const keys = ['flow', ...MODULE_SECTIONS.map((m) => m.key)]
        if (customExtraVideos.length > 0) keys.push('custom-clips')
        return keys
    }, [customExtraVideos.length])

    const getPageLabel = (key: string) => {
        if (key === 'flow') return 'Luồng Xuyên Suốt (PO → NXT)'
        if (key === 'custom-clips') return 'Clip Bổ Sung Khác'
        return SIDEBAR_SHORT_LABELS[key] || MODULE_SECTIONS.find((m) => m.key === key)?.title || key
    }

    const searchResults = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()
        if (!q) return []

        const results: Array<{
            id: string
            pageKey: string
            anchorId?: string
            title: string
            context: string
        }> = []

        for (const mod of MODULE_SECTIONS) {
            const vids = moduleVideosMap.get(mod.key) ?? []
            const hay = [
                mod.title,
                mod.subtitle,
                mod.summary,
                mod.routeLabel,
                ...mod.steps.flatMap((s) => [s.title, s.actor, s.screenPath, ...s.details]),
                ...(mod.referenceTable ? [mod.referenceTable.title, ...mod.referenceTable.rows.flat()] : []),
                ...vids.flatMap((v) => [v.title, v.description ?? '']),
            ]
                .join(' ')
                .toLowerCase()
            if (hay.includes(q)) {
                results.push({
                    id: `mod-${mod.key}`,
                    pageKey: mod.key,
                    title: getPageLabel(mod.key),
                    context: `Phân hệ · ${vids.length} clip`,
                })
            }
        }

        for (const stage of STAGES) {
            const hay = [
                stage.title,
                stage.subtitle,
                stage.summary,
                ...stage.steps.flatMap((s) => [s.title, s.actor, ...s.details]),
            ]
                .join(' ')
                .toLowerCase()
            if (hay.includes(q)) {
                results.push({
                    id: `stage-${stage.id}`,
                    pageKey: 'flow',
                    anchorId: stage.id,
                    title: stage.title,
                    context: `Luồng tổng thể · ${stage.number}`,
                })
            }
        }

        return results
    }, [searchQuery, moduleVideosMap])

    const navigateTo = (pageKey: string, anchorId?: string) => {
        setActivePage(pageKey)
        setMobileMenuOpen(false)
        if (anchorId) {
            setTimeout(() => {
                document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }, 60)
        } else {
            window.scrollTo({ top: 0, behavior: 'instant' })
        }
    }

    const activeModule = useMemo(
        () => MODULE_SECTIONS.find((m) => m.key === activePage) ?? null,
        [activePage]
    )

    const visibleStages = useMemo(() => {
        if (selectedRole === 'ALL') return STAGES
        return STAGES.filter((s) => s.roles.includes(selectedRole))
    }, [selectedRole])

    const currentIndex = pageOrder.indexOf(activePage)
    const prevKey = currentIndex > 0 ? pageOrder[currentIndex - 1] : null
    const nextKey = currentIndex >= 0 && currentIndex < pageOrder.length - 1 ? pageOrder[currentIndex + 1] : null

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(PUBLIC_SHARE_URL)
            setCopied(true)
            setTimeout(() => setCopied(false), 2200)
        } catch {
            window.prompt('Sao chép liên kết HDSD bên dưới:', PUBLIC_SHARE_URL)
        }
    }

    const renderSidebarNav = () => (
        <div className="flex h-full flex-col px-3 py-4">
            {/* Search Box */}
            <div className="relative mb-4">
                <Search
                    size={14}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#64748B]"
                    aria-hidden
                />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tờ trình, ký gửi, VNPT..."
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white py-1.5 pr-8 pl-8 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0E7490] focus:outline-none"
                />
                {searchQuery && (
                    <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                        aria-label="Xóa tìm kiếm"
                    >
                        <X size={13} aria-hidden />
                    </button>
                )}
            </div>

            {searchQuery.trim() ? (
                <div className="flex-1 space-y-1 overflow-y-auto">
                    <div className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                        Kết quả ({searchResults.length})
                    </div>
                    {searchResults.length === 0 ? (
                        <p className="px-2 py-3 text-xs text-[#64748B]">
                            Không tìm thấy mục phù hợp.
                        </p>
                    ) : (
                        searchResults.map((res) => (
                            <button
                                key={res.id}
                                type="button"
                                onClick={() => {
                                    navigateTo(res.pageKey, res.anchorId)
                                    setSearchQuery('')
                                }}
                                className="flex w-full flex-col rounded-md px-2.5 py-2 text-left transition hover:bg-white cursor-pointer"
                            >
                                <span className="text-xs font-medium text-[#0F172A]">{res.title}</span>
                                <span className="mt-0.5 text-[11px] text-[#64748B]">{res.context}</span>
                            </button>
                        ))
                    )}
                </div>
            ) : (
                <nav className="flex-1 space-y-5 overflow-y-auto">
                    <div>
                        <div className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                            Tổng Quan Quy Trình
                        </div>
                        <button
                            type="button"
                            onClick={() => navigateTo('flow')}
                            className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                                activePage === 'flow'
                                    ? 'border-l-2 border-[#0E7490] bg-white font-semibold text-[#0E7490] shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
                                    : 'text-[#475569] hover:bg-white/60 hover:text-[#0F172A]'
                            }`}
                        >
                            <Layers size={14} aria-hidden />
                            <span className="truncate">Luồng Xuyên Suốt (PO → NXT)</span>
                        </button>
                    </div>

                    <div>
                        <div className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                            Theo Từng Phân Hệ ({MODULE_SECTIONS.length})
                        </div>
                        <div className="space-y-0.5">
                            {MODULE_SECTIONS.map((mod) => {
                                const isActive = activePage === mod.key
                                const vCount = (moduleVideosMap.get(mod.key) ?? []).length
                                return (
                                    <button
                                        key={mod.key}
                                        type="button"
                                        onClick={() => navigateTo(mod.key)}
                                        className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                                            isActive
                                                ? 'border-l-2 border-[#0E7490] bg-white font-semibold text-[#0E7490] shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
                                                : 'text-[#475569] hover:bg-white/60 hover:text-[#0F172A]'
                                        }`}
                                    >
                                        <span className="flex min-w-0 items-center gap-2.5">
                                            <ModuleIcon name={mod.iconName} />
                                            <span className="truncate">{SIDEBAR_SHORT_LABELS[mod.key] || mod.title}</span>
                                        </span>
                                        {vCount > 0 && (
                                            <span className="shrink-0 text-[11px] font-normal text-[#64748B]">
                                                {vCount} clip
                                            </span>
                                        )}
                                    </button>
                                )
                            })}

                            {customExtraVideos.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => navigateTo('custom-clips')}
                                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                                        activePage === 'custom-clips'
                                            ? 'border-l-2 border-[#0E7490] bg-white font-semibold text-[#0E7490] shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
                                            : 'text-[#475569] hover:bg-white/60 hover:text-[#0F172A]'
                                    }`}
                                >
                                    <span className="flex min-w-0 items-center gap-2.5">
                                        <Film size={15} className="text-[#0E7490]" aria-hidden />
                                        <span className="truncate">Clip Bổ Sung Khác</span>
                                    </span>
                                    <span className="shrink-0 text-[11px] font-normal text-[#64748B]">
                                        {customExtraVideos.length} clip
                                    </span>
                                </button>
                            )}
                        </div>
                    </div>
                </nav>
            )}

            <div className="mt-4 border-t border-[#E2E8F0] pt-3 px-2 text-[11px] text-[#64748B]">
                <div>{MODULE_SECTIONS.length} phân hệ · {videos.length} clip · 13 ảnh</div>
                <div className="mt-0.5 font-mono text-[10px] text-[#94A3B8]">lyscellars.io.vn/hdsd</div>
            </div>
        </div>
    )

    return (
        <div className="min-h-screen bg-white text-[#0F172A] selection:bg-[#CFFAFE] selection:text-[#0E7490]">
            <style>{`
                @media print {
                    .no-print {
                        display: none !important;
                    }
                    body {
                        background: #ffffff !important;
                    }
                }
            `}</style>

            {/* Slim Sticky Top Header */}
            <header className="sticky top-0 z-30 h-14 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-xs no-print">
                <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E2E8F0] text-[#475569] lg:hidden cursor-pointer"
                            aria-label="Mở menu danh mục"
                        >
                            <Menu size={16} aria-hidden />
                        </button>
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#0E7490] text-white">
                            <BookOpen size={14} aria-hidden />
                        </div>
                        <span className="text-xs font-bold tracking-wider text-[#0E7490] uppercase">
                            LYS CELLARS
                        </span>
                        <span className="hidden text-[#CBD5E1] sm:inline">/</span>
                        <h1 className="hidden truncate text-sm font-medium text-[#334155] sm:block">
                            Hướng Dẫn Sử Dụng ERP
                        </h1>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={handleCopyLink}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] transition hover:border-[#0E7490] hover:text-[#0E7490] cursor-pointer"
                        >
                            {copied ? (
                                <Check size={13} className="text-[#15803D]" aria-hidden />
                            ) : (
                                <Copy size={13} aria-hidden />
                            )}
                            <span className="hidden sm:inline">{copied ? 'Đã sao chép' : 'Copy link'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] transition hover:border-[#0E7490] hover:text-[#0E7490] cursor-pointer"
                        >
                            <Printer size={13} aria-hidden />
                            <span className="hidden sm:inline">In PDF</span>
                        </button>

                        <a
                            href="/dashboard/guides"
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#0E7490] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#155E75]"
                        >
                            <span>Mở ERP</span>
                            <ExternalLink size={12} aria-hidden />
                        </a>
                    </div>
                </div>
            </header>

            {/* Mobile Drawer Overlay */}
            {mobileMenuOpen && (
                <div className="fixed inset-0 z-40 flex lg:hidden no-print">
                    <div
                        className="fixed inset-0 bg-[#0F172A]/40"
                        onClick={() => setMobileMenuOpen(false)}
                    />
                    <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[#E2E8F0] bg-[#F8FAFC]">
                        <div className="flex h-14 items-center justify-between border-b border-[#E2E8F0] bg-white px-4">
                            <span className="text-xs font-bold tracking-wider text-[#0E7490] uppercase">
                                Danh Mục HDSD
                            </span>
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen(false)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
                                aria-label="Đóng menu"
                            >
                                <X size={16} aria-hidden />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto">{renderSidebarNav()}</div>
                    </aside>
                </div>
            )}

            {/* 2-Pane Documentation Shell */}
            <div className="flex min-h-[calc(100vh-3.5rem)]">
                {/* Desktop Left Sidebar */}
                <aside className="hidden w-72 shrink-0 border-r border-[#E2E8F0] bg-[#F8FAFC] lg:sticky lg:top-14 lg:block lg:h-[calc(100vh-3.5rem)] lg:overflow-y-auto no-print">
                    {renderSidebarNav()}
                </aside>

                {/* Main Editorial Reading Canvas */}
                <main className="min-w-0 flex-1 bg-white">
                    <div className="mx-auto max-w-4xl px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
                        {/* ACTIVE PAGE: MODULE DETAIL */}
                        {activeModule && (
                            <article className="space-y-8">
                                <header className="space-y-2.5">
                                    <div className="font-mono text-xs text-[#0E7490]">
                                        Phân hệ · {activeModule.routeLabel}
                                    </div>
                                    <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                                        {activeModule.title}
                                    </h2>
                                    <p className="text-sm leading-relaxed text-[#475569]">
                                        {activeModule.summary}
                                    </p>
                                    <div className="pt-1 text-xs text-[#64748B]">
                                        Phụ trách: {activeModule.roleBadges.join(', ')} ·{' '}
                                        {(moduleVideosMap.get(activeModule.key) ?? []).length} clip ·{' '}
                                        {activeModule.screenshots.length} ảnh
                                    </div>
                                </header>

                                {/* Video Section (only if videos exist) */}
                                {(moduleVideosMap.get(activeModule.key) ?? []).length > 0 && (
                                    <section className="border-t border-[#E2E8F0] pt-7">
                                        <ModuleVideoPlayer
                                            videos={moduleVideosMap.get(activeModule.key) ?? []}
                                            heading="Video hướng dẫn"
                                        />
                                    </section>
                                )}

                                {/* Steps Timeline */}
                                <section className="space-y-4 border-t border-[#E2E8F0] pt-7">
                                    <h3 className="text-base font-semibold text-[#0F172A]">
                                        Các bước thao tác chuẩn
                                    </h3>
                                    <StepsTimeline steps={activeModule.steps} />
                                </section>

                                {/* Reference Table */}
                                {activeModule.referenceTable && (
                                    <section className="space-y-3 border-t border-[#E2E8F0] pt-7">
                                        <div>
                                            <h3 className="text-base font-semibold text-[#0F172A]">
                                                {activeModule.referenceTable.title}
                                            </h3>
                                            <p className="mt-0.5 text-xs text-[#64748B]">
                                                {activeModule.referenceTable.subtitle}
                                            </p>
                                        </div>
                                        <div className="overflow-x-auto border-y border-[#E2E8F0]">
                                            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                                                <thead>
                                                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]">
                                                        {activeModule.referenceTable.columns.map((col) => (
                                                            <th key={col} className="px-3.5 py-2.5 font-semibold">
                                                                {col}
                                                            </th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-[#E2E8F0] text-[#334155]">
                                                    {activeModule.referenceTable.rows.map((row, rIdx) => (
                                                        <tr key={rIdx} className="hover:bg-[#F8FAFC]">
                                                            {row.map((cell, cIdx) => (
                                                                <td
                                                                    key={cIdx}
                                                                    className={`px-3.5 py-2.5 align-top ${
                                                                        cIdx === 0
                                                                            ? 'font-semibold text-[#0F172A]'
                                                                            : cIdx === 2
                                                                            ? 'font-medium text-[#0E7490]'
                                                                            : ''
                                                                    }`}
                                                                >
                                                                    {cell}
                                                                </td>
                                                            ))}
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </section>
                                )}

                                {/* Screenshots */}
                                {activeModule.screenshots.length > 0 && (
                                    <section className="space-y-3 border-t border-[#E2E8F0] pt-7">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-base font-semibold text-[#0F172A]">
                                                Ảnh màn hình thực tế
                                            </h3>
                                            <span className="text-xs text-[#64748B]">Bấm vào ảnh để phóng to</span>
                                        </div>
                                        <ScreenshotsGrid
                                            screenshots={activeModule.screenshots}
                                            onZoom={setLightbox}
                                        />
                                    </section>
                                )}

                                {(moduleVideosMap.get(activeModule.key) ?? []).length === 0 && (
                                    <p className="text-xs text-[#64748B]">
                                        Lưu ý: Phân hệ này sử dụng tài liệu từng bước và ảnh chụp thực tế; clip mới tải lên trong /dashboard/guides sẽ tự động hiển thị tại đây.
                                    </p>
                                )}
                            </article>
                        )}

                        {/* ACTIVE PAGE: CUSTOM CLIPS */}
                        {activePage === 'custom-clips' && customExtraVideos.length > 0 && (
                            <article className="space-y-6">
                                <header className="space-y-2">
                                    <div className="font-mono text-xs text-[#0E7490]">Tài nguyên bổ sung</div>
                                    <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">
                                        Clip Hướng Dẫn Bổ Sung Khác
                                    </h2>
                                    <p className="text-sm text-[#475569]">
                                        Các video được tải lên từ màn hình tùy chỉnh trong /dashboard/guides.
                                    </p>
                                </header>
                                <div className="border-t border-[#E2E8F0] pt-6">
                                    <ModuleVideoPlayer videos={customExtraVideos} heading="" />
                                </div>
                            </article>
                        )}

                        {/* ACTIVE PAGE: END-TO-END FLOW */}
                        {activePage === 'flow' && (
                            <article className="space-y-8">
                                <header className="space-y-3">
                                    <div className="font-mono text-xs text-[#0E7490]">
                                        Quy trình tổng thể · 6 Giai đoạn
                                    </div>
                                    <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                                        Luồng Xuyên Suốt: PO → GR → TO → SO → DO → CSG → VNPT
                                    </h2>
                                    <p className="text-sm leading-relaxed text-[#475569]">
                                        Hướng dẫn liên hoàn từ lúc đặt hàng nhà cung cấp, nhập/chuyển kho, lên đơn &amp; ký gửi đến khi xuất hóa đơn VNPT và đối soát NXT. Dữ liệu nhạy cảm trong ảnh đã được ẩn danh.
                                    </p>

                                    {/* Clean Role Filter Strip */}
                                    <div className="flex flex-wrap items-center gap-1.5 pt-2 no-print">
                                        <span className="mr-1 text-xs font-medium text-[#64748B]">Vai trò:</span>
                                        {ROLE_OPTIONS.map((role) => {
                                            const active = selectedRole === role.key
                                            return (
                                                <button
                                                    key={role.key}
                                                    type="button"
                                                    onClick={() => setSelectedRole(role.key)}
                                                    className={`rounded-md px-2.5 py-1 text-xs transition cursor-pointer ${
                                                        active
                                                            ? 'bg-[#0E7490] font-semibold text-white'
                                                            : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                                                    }`}
                                                >
                                                    {role.label}
                                                </button>
                                            )
                                        })}
                                    </div>
                                </header>

                                {/* Clean 6-Step Horizontal Flow Stepper */}
                                <section className="space-y-3 border-t border-[#E2E8F0] pt-6">
                                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                                        {STAGES.map((stage, idx) => (
                                            <a
                                                key={stage.id}
                                                href={`#${stage.id}`}
                                                className="group rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-3 transition hover:border-[#0E7490] hover:bg-white"
                                            >
                                                <div className="flex items-center justify-between text-[11px] font-semibold text-[#0E7490]">
                                                    <span>0{idx + 1}</span>
                                                    <StageIcon name={stage.iconName} />
                                                </div>
                                                <div className="mt-1.5 line-clamp-2 text-xs font-medium text-[#0F172A] group-hover:text-[#0E7490]">
                                                    {stage.title}
                                                </div>
                                            </a>
                                        ))}
                                    </div>

                                    <p className="border-l-2 border-[#B45309] bg-[#FFFBEB]/60 py-2 pl-3 text-xs leading-relaxed text-[#92400E]">
                                        <strong>Nhánh rẽ Ký Gửi (1–5 ngày &amp; dài hạn):</strong> Đơn Ký Gửi xuất DO vào Kho Ký Gửi Khách → Khi chốt bán bấm{' '}
                                        <strong>Tất Toán 1 chạm</strong> (tạo 01 STANDARD SO kèm Giá vốn để xuất VNPT) → Hàng thừa về lập phiếu{' '}
                                        <strong>TH-</strong> cho Thủ kho kiểm đếm nhận lại.
                                    </p>
                                </section>

                                {/* Vertical Stages separated cleanly by hairlines */}
                                {visibleStages.map((stage) => {
                                    const stageVideos = stage.videoFileNames?.length
                                        ? videos.filter((v) => stage.videoFileNames!.includes(v.fileName))
                                        : []
                                    return (
                                        <section
                                            key={stage.id}
                                            id={stage.id}
                                            className="scroll-mt-20 space-y-5 border-t border-[#E2E8F0] pt-8"
                                        >
                                            <div className="space-y-1.5">
                                                <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                                                    <span className="font-semibold text-[#0E7490]">{stage.number}</span>
                                                    <span>·</span>
                                                    <code className="font-mono text-[11px]">{stage.routeLabel}</code>
                                                    <span>·</span>
                                                    <span>{stage.roleBadges.join(', ')}</span>
                                                </div>
                                                <h3 className="text-lg font-bold text-[#0F172A] sm:text-xl">
                                                    {stage.title}
                                                </h3>
                                                <p className="text-sm leading-relaxed text-[#475569]">{stage.summary}</p>
                                                <CollapsibleStageVideo videos={stageVideos} />
                                            </div>

                                            <StepsTimeline steps={stage.steps} />

                                            <ScreenshotsGrid
                                                screenshots={stage.screenshots}
                                                onZoom={setLightbox}
                                            />
                                        </section>
                                    )
                                })}

                                {/* RACI Matrix */}
                                <section id="raci-matrix" className="scroll-mt-20 space-y-3 border-t border-[#E2E8F0] pt-8">
                                    <div>
                                        <h3 className="text-lg font-bold text-[#0F172A]">
                                            Bảng Phân Công Trách Nhiệm (RACI)
                                        </h3>
                                        <p className="mt-0.5 text-xs text-[#64748B]">
                                            R = Thực hiện · A = Duyệt / Chịu trách nhiệm cuối · C = Phối hợp · I = Được thông báo
                                        </p>
                                    </div>
                                    <div className="overflow-x-auto border-y border-[#E2E8F0]">
                                        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                                            <thead>
                                                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]">
                                                    <th className="px-3.5 py-2.5 font-semibold">Giai đoạn</th>
                                                    <th className="px-3.5 py-2.5 font-semibold">Thu Mua</th>
                                                    <th className="px-3.5 py-2.5 font-semibold">Sales / Sale Admin</th>
                                                    <th className="px-3.5 py-2.5 font-semibold">Thủ Kho</th>
                                                    <th className="px-3.5 py-2.5 font-semibold">Kế Toán</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#E2E8F0] text-[#334155]">
                                                {RACI_ROWS.map((row) => (
                                                    <tr key={row.stage} className="hover:bg-[#F8FAFC]">
                                                        <td className="px-3.5 py-2.5 font-semibold text-[#0F172A]">
                                                            {row.stage}
                                                        </td>
                                                        <td className="px-3.5 py-2.5">{row.purchasing}</td>
                                                        <td className="px-3.5 py-2.5">{row.sales}</td>
                                                        <td className="px-3.5 py-2.5">{row.warehouse}</td>
                                                        <td className="px-3.5 py-2.5">{row.finance}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </section>

                                {/* Golden Rules & Troubleshooting */}
                                <section id="golden-rules" className="scroll-mt-20 space-y-6 border-t border-[#E2E8F0] pt-8">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <ShieldCheck size={16} className="text-[#15803D]" aria-hidden />
                                            <h3 className="text-lg font-bold text-[#0F172A]">
                                                6 Quy Tắc Vàng Bắt Buộc Ghi Nhớ
                                            </h3>
                                        </div>
                                        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            {GOLDEN_RULES.map((rule) => (
                                                <div
                                                    key={rule.code}
                                                    className="border-l-2 border-[#15803D] py-1 pl-3"
                                                >
                                                    <div className="font-mono text-[11px] font-semibold text-[#15803D]">
                                                        {rule.code}
                                                    </div>
                                                    <h4 className="mt-0.5 text-sm font-semibold text-[#0F172A]">
                                                        {rule.title}
                                                    </h4>
                                                    <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                                                        {rule.desc}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-3 border-t border-[#E2E8F0] pt-6">
                                        <h3 className="text-base font-bold text-[#0F172A]">
                                            Xử Lý Nhanh Tình Huống Thường Gặp
                                        </h3>
                                        <div className="overflow-x-auto border-y border-[#E2E8F0]">
                                            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                                                <thead>
                                                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]">
                                                        <th className="px-3.5 py-2.5 font-semibold">Tình huống</th>
                                                        <th className="px-3.5 py-2.5 font-semibold">Nguyên nhân</th>
                                                        <th className="px-3.5 py-2.5 font-semibold">Cách xử lý chuẩn</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-[#E2E8F0] text-[#334155]">
                                                    {TROUBLESHOOTING.map((item) => (
                                                        <tr key={item.symptom} className="hover:bg-[#F8FAFC]">
                                                            <td className="px-3.5 py-2.5 font-semibold text-[#0F172A]">
                                                                {item.symptom}
                                                            </td>
                                                            <td className="px-3.5 py-2.5">{item.cause}</td>
                                                            <td className="px-3.5 py-2.5 font-medium text-[#0E7490]">
                                                                {item.action}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </section>
                            </article>
                        )}

                        {/* Prev / Next Navigation Footer */}
                        <nav
                            aria-label="Điều hướng trang"
                            className="mt-12 flex items-center justify-between gap-4 border-t border-[#E2E8F0] pt-6 no-print"
                        >
                            {prevKey ? (
                                <button
                                    type="button"
                                    onClick={() => navigateTo(prevKey)}
                                    className="group flex items-center gap-2 text-left cursor-pointer"
                                >
                                    <ChevronLeft
                                        size={16}
                                        className="text-[#64748B] transition group-hover:-translate-x-0.5 group-hover:text-[#0E7490]"
                                        aria-hidden
                                    />
                                    <div>
                                        <div className="text-[11px] text-[#64748B]">Trang trước</div>
                                        <div className="text-xs font-semibold text-[#0F172A] group-hover:text-[#0E7490]">
                                            {getPageLabel(prevKey)}
                                        </div>
                                    </div>
                                </button>
                            ) : (
                                <div />
                            )}

                            {nextKey && (
                                <button
                                    type="button"
                                    onClick={() => navigateTo(nextKey)}
                                    className="group flex items-center gap-2 text-right cursor-pointer"
                                >
                                    <div>
                                        <div className="text-[11px] text-[#64748B]">Tiếp theo</div>
                                        <div className="text-xs font-semibold text-[#0F172A] group-hover:text-[#0E7490]">
                                            {getPageLabel(nextKey)}
                                        </div>
                                    </div>
                                    <ChevronRight
                                        size={16}
                                        className="text-[#64748B] transition group-hover:translate-x-0.5 group-hover:text-[#0E7490]"
                                        aria-hidden
                                    />
                                </button>
                            )}
                        </nav>
                    </div>
                </main>
            </div>

            {/* Screenshot Lightbox Modal */}
            {lightbox && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={lightbox.caption}
                    onClick={() => setLightbox(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/85 p-4 backdrop-blur-xs no-print"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-[#334155] bg-white shadow-2xl"
                    >
                        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
                            <span className="text-xs font-semibold text-[#0F172A] sm:text-sm">
                                {lightbox.caption}
                            </span>
                            <button
                                type="button"
                                onClick={() => setLightbox(null)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] transition hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer"
                                aria-label="Đóng ảnh phóng to"
                            >
                                <X size={16} aria-hidden />
                            </button>
                        </div>
                        <div className="overflow-auto bg-[#F8FAFC] p-3">
                            <img
                                src={lightbox.src}
                                alt={lightbox.alt}
                                className="mx-auto h-auto max-h-[80vh] w-auto rounded border border-[#CBD5E1]"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
