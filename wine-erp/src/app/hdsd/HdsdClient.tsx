'use client'

import { useState, useEffect, useMemo } from 'react'
import {
    BookOpen,
    Copy,
    Check,
    Printer,
    ArrowRight,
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
    Users,
    CheckCircle2,
    ChevronRight,
    Info,
    Layers,
    ExternalLink,
    PlayCircle,
    Film,
    Search,
    LayoutDashboard,
    Database,
    Settings,
    Clock,
    Image as ImageIcon,
    ListChecks,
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
                title: 'Quản Lý Danh Mục Sản Phẩm (SKU Rượu)',
                actor: 'Thu Mua / Quản Lý Danh Mục',
                screenPath: 'Danh Mục → Sản Phẩm (/dashboard/products)',
                details: [
                    'Tra cứu nhanh theo mã SKU, tên chai rượu, nhà sản xuất, quốc gia hoặc vùng trồng nho.',
                    'Khi thêm SKU mới, nhập đầy đủ dung tích (750ml/1500ml), nồng độ cồn (ABV), quy cách thùng và thuế suất.',
                ],
            },
            {
                stepNo: '2',
                title: 'Tạo Hồ Sơ Khách Hàng & Liên Kết Chuỗi Chi Nhánh Con',
                actor: 'Sales / Kế Toán Công Nợ',
                screenPath: 'Danh Mục → Khách Hàng (/dashboard/customers)',
                details: [
                    'Nhập chính xác Tên pháp lý, Mã Số Thuế (MST), địa chỉ xuất hóa đơn, Kênh bán (HORECA / Wholesale / VIP) và hạn mức tín dụng.',
                    'Với chuỗi nhà hàng/khách sạn nhiều điểm bán: tạo Khách Hàng Mẹ giữ MST & công nợ tổng, sau đó gắn các Chi Nhánh Con làm điểm giao nhận riêng.',
                ],
                callout: {
                    type: 'tip',
                    title: 'Lưu ý xuất hóa đơn cho chuỗi chi nhánh',
                    text: 'Giao hàng có thể tách theo từng địa chỉ chi nhánh con trên Lệnh Giao Hàng (DO), nhưng hóa đơn VAT và đối soát công nợ sẽ tự động quy về đúng pháp nhân công ty mẹ.',
                },
            },
        ],
        screenshots: [],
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
                title: 'Lập & Duyệt Đơn Đặt Hàng (PO)',
                actor: 'Thu Mua',
                screenPath: 'Mua Hàng → Đơn Mua Hàng (/dashboard/procurement)',
                details: [
                    'Bấm "Tạo PO Mới", chọn Nhà cung cấp, đồng tiền thanh toán (USD / EUR / AUD / VND) và danh sách SKU.',
                    'Hoàn tất kiểm tra đơn giá nhập rồi bấm Gửi Duyệt / Phê Duyệt để PO chuyển trạng thái sẵn sàng nhận hàng.',
                ],
                callout: {
                    type: 'warning',
                    title: 'Điểm kiểm tra bắt buộc khi hàng về kho',
                    text: 'Nếu Thủ kho báo không chọn được mã PO trong màn hình tạo GR, Thu Mua kiểm tra lại PO đã được bấm Duyệt hay vẫn đang là Nháp.',
                },
            },
            {
                stepNo: '2',
                title: 'Kiểm Đếm & Lập Phiếu Nhập Kho (GR)',
                actor: 'Thủ Kho',
                screenPath: 'Kho Vận → Phiếu Nhập Kho (GR)',
                details: [
                    'Chọn mã PO đã duyệt, chỉ định kho đích (mặc định Kho Thường Tín WH-TA-TT cho hàng nguyên cont).',
                    'Nhập số lượng thực nhận, số lô (Batch/Lot) và xác nhận nhập kho để cộng tồn sẵn sàng ngay.',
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
                title: 'Kiểm Tra Margin & Lên Đơn Tập Trung (SO)',
                actor: 'Sales & Sale Admin',
                screenPath: 'Bán Hàng → Đơn Bán Hàng (/dashboard/sales)',
                details: [
                    'Dùng công cụ Check Margin để đối chiếu giá bán dự kiến với giá vốn (COGS) và tỷ suất GP% mục tiêu.',
                    'Tại danh sách Đơn Bán Hàng tập trung, lọc nhanh theo 4 pill: Tất cả | Thương Mại | Ký Gửi | Tasting.',
                    'Khi bấm "+ Tạo Đơn Mới", chọn chính xác Loại đơn (Đơn Thương Mại / Đơn Ký Gửi / Đơn Tasting), thêm SKU và để Sale Admin duyệt 1 bước.',
                ],
                callout: {
                    type: 'tip',
                    title: 'Phân tách Đơn Ký Gửi & Đơn Thương Mại ngay từ lúc tạo',
                    text: 'Đơn Ký Gửi gắn nhãn màu hổ phách trên danh sách chung, có nút "Chốt Ký Gửi" nhanh và bị khóa xuất hóa đơn trực tiếp để tránh xuất sai VAT.',
                },
            },
        ],
        screenshots: [
            { ...SCREENSHOTS.salesUnified, caption: 'Hình 4.1: Danh sách Đơn Hàng tập trung phân biệt Thương Mại / Ký Gửi / Tasting' },
            { ...SCREENSHOTS.salesDrawer, caption: 'Hình 4.2: Drawer Tạo Đơn Mới chọn rõ 3 loại đơn ngay ở bước đầu' },
            { ...SCREENSHOTS.invoiceGuard, caption: 'Hình 4.3: Banner khóa xuất hóa đơn trực tiếp trên Đơn Ký Gửi' },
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
                title: 'Chuyển Kho Nội Bộ (TO): Từ WH-TA-TT Sang Kho Giao Bán',
                actor: 'Thủ Kho',
                screenPath: 'Kho Vận → Chuyển Kho (/dashboard/transfers)',
                details: [
                    'Tạo Lệnh Chuyển Kho (TO) từ Kho Thường Tín (WH-TA-TT) đến Kho Thắng Ân GVM (WH-TA-GVM) hoặc Showroom (WH-LYS-SR).',
                    'Thủ kho nhận kiểm đếm thực tế và bấm "Xác Nhận Nhận Hàng" để tồn kho dịch chuyển chính thức.',
                ],
                callout: {
                    type: 'danger',
                    title: 'Quy tắc cứng: Không xuất DO trực tiếp từ WH-TA-TT',
                    text: 'Kho Thường Tín chỉ dùng lưu trữ và chuyển nội bộ. Mọi Lệnh Giao Hàng (DO) cho khách đều phải xuất từ WH-TA-GVM hoặc WH-LYS-SR.',
                },
            },
            {
                stepNo: '2',
                title: 'Xuất Kho Giao Hàng (DO) Theo Lô FIFO/FEFO',
                actor: 'Thủ Kho',
                screenPath: 'Kho Vận → Xuất Kho (DO)',
                details: [
                    'Mở tab Lệnh Giao Hàng (DO), chọn mã SO đã duyệt và đảm bảo khớp pháp nhân kho (TA / LC).',
                    'Với Đơn Ký Gửi (CONSIGNMENT), khi Thủ Kho chốt "Đã Xuất Kho", hệ thống tự động trừ kho vật lý và cộng tồn vào Kho Ký Gửi Khách Hàng (WH-CSG-...).',
                ],
            },
            {
                stepNo: '3',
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
        ],
        screenshots: [
            { ...SCREENSHOTS.transfers, caption: 'Hình 5.1: Điều chuyển tồn kho giữa Thường Tín, GVM và Showroom' },
            { ...SCREENSHOTS.do, caption: 'Hình 5.2: Lệnh Giao Hàng (DO) xuất theo SO đã duyệt' },
            { ...SCREENSHOTS.csgOverview, caption: 'Hình 5.3: Tổng quan Kho Ký Gửi & đối soát tiêu thụ' },
            { ...SCREENSHOTS.csgReturn, caption: 'Hình 5.4: Tạo Lệnh Hoàn Hàng Ký Gửi (TH-) cho Thủ Kho kiểm đếm' },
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
                title: 'Xuất Hóa Đơn Điện Tử VNPT Trên STANDARD SO',
                actor: 'Kế Toán',
                screenPath: 'Bán Hàng → Chi tiết Đơn Hàng (STANDARD)',
                details: [
                    'Đơn Ký Gửi gốc tự động bị hệ thống khóa chặn xuất hóa đơn trực tiếp để tránh kê khai sai doanh thu/thuế.',
                    'Sau khi Sales chốt ký gửi tạo thành 01 STANDARD SO mới (đã gắn sẵn giá vốn FIFO từ kho ký gửi), Kế toán kiểm tra MST và bấm phát hành hóa đơn VNPT.',
                ],
            },
            {
                stepNo: '3',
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
            { ...SCREENSHOTS.paymentRequests, caption: 'Hình 6.1: Màn hình Đề Nghị Thanh Toán & kiểm soát ngân sách theo hạng mục' },
            { ...SCREENSHOTS.invoiceGuard, caption: 'Hình 6.2: Khóa chặn xuất hóa đơn trực tiếp trên Đơn Ký Gửi' },
            { ...SCREENSHOTS.nxt, caption: 'Hình 6.3: Báo cáo Nhập Xuất Tồn (NXT) cập nhật thời gian thực' },
        ],
    },
    {
        key: 'system',
        code: 'SYS / RBAC',
        title: 'Nhân Sự, Tài Khoản & Phân Quyền Hệ Thống (RBAC)',
        subtitle: 'Quản lý tài khoản người dùng, phân quyền vai trò chi tiết và ma trận phê duyệt',
        routeLabel: '/dashboard/settings & /dashboard/users',
        roleBadges: ['Admin / IT', 'CEO / BOD', 'HR'],
        iconName: 'system',
        summary:
            'Đảm bảo bảo mật dữ liệu doanh nghiệp bằng việc cấp đúng quyền xem giá vốn/margin, quyền duyệt đơn hàng và cấu hình ma trận phê duyệt theo từng cấp bậc nhân sự.',
        steps: [
            {
                stepNo: '1',
                title: 'Tạo Tài Khoản & Gán Vai Trò Nhân Sự',
                actor: 'Admin Hệ Thống / HR',
                screenPath: 'Hệ Thống → Tài Khoản Người Dùng',
                details: [
                    'Thêm tài khoản nhân viên mới với email nội bộ và gán vào nhóm vai trò tương ứng (Sales, Sale Admin, Thủ Kho, Thu Mua, Kế Toán).',
                    'Khóa/vô hiệu hóa ngay quyền truy cập khi nhân sự nghỉ việc hoặc thay đổi vị trí.',
                ],
            },
            {
                stepNo: '2',
                title: 'Cấu Hình Phân Quyền (RBAC) & Ma Trận Phê Duyệt',
                actor: 'Admin Hệ Thống / CEO',
                screenPath: 'Hệ Thống → Phân Quyền & Ma Trận Duyệt',
                details: [
                    'Tích chọn chi tiết quyền Xem / Tạo / Sửa / Duyệt trên từng phân hệ chức năng (ví dụ chỉ Sale Admin/CEO mới xem được giá vốn COGS).',
                    'Thiết lập ngưỡng giá trị hoặc điều kiện chuyển cấp phê duyệt trong Ma trận duyệt tự động.',
                ],
            },
        ],
        screenshots: [],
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
        ],
        screenshots: [
            { ...SCREENSHOTS.salesUnified, caption: 'Hình 3.1: Danh sách Đơn Hàng tập trung với bộ lọc nhanh Tất cả / Thương Mại / Ký Gửi / Tasting' },
            { ...SCREENSHOTS.salesDrawer, caption: 'Hình 3.2: Drawer tạo mới cho phép chọn rõ 3 loại đơn ngay từ đầu' },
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
            { ...SCREENSHOTS.do, caption: 'Hình 4.1: Quản lý Lệnh Giao Hàng (DO) xuất từ kho bán hàng & theo dõi trạng thái giao' },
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
            { ...SCREENSHOTS.nxt, caption: 'Hình 6.2: Báo Cáo Nhập Xuất Tồn Kho (NXT) đối soát Tồn Đầu Kỳ, Nhập, Xuất và Tồn Cuối Kỳ' },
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

function ModuleVideoPlayer({
    videos,
    emptyHint,
    compact = false,
}: {
    videos: PublicVideoGuide[]
    emptyHint?: string
    compact?: boolean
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

    if (!activeVideo) {
        if (!emptyHint) return null
        return (
            <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#64748B]">
                <Film size={14} className="shrink-0 text-[#0891B2]" aria-hidden />
                <span>{emptyHint}</span>
            </div>
        )
    }

    return (
        <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 sm:p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <PlayCircle size={15} className="text-[#0E7490]" aria-hidden />
                    <span className="text-xs font-bold tracking-wide text-[#0F172A] uppercase">
                        {compact ? 'Clip Hướng Dẫn Liên Quan' : 'Clip Hướng Dẫn Thao Tác'}
                    </span>
                    <span className="rounded-full bg-[#ECFEFF] px-2 py-0.5 text-[11px] font-semibold text-[#0E7490]">
                        {videos.length} clip
                    </span>
                </div>
                {activeVideo.durationSec ? (
                    <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#475569]">
                        <Clock size={12} className="text-[#0891B2]" aria-hidden />
                        {formatDuration(activeVideo.durationSec)}
                    </span>
                ) : null}
            </div>

            <div className={`grid gap-4 ${videos.length > 1 ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'}`}>
                <div className={videos.length > 1 ? 'lg:col-span-7' : ''}>
                    <div className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-[#0F172A] shadow-xs">
                        <video
                            key={activeVideo.id}
                            src={activeVideo.streamUrl}
                            controls
                            playsInline
                            preload="metadata"
                            className="aspect-video w-full bg-[#0F172A]"
                        />
                    </div>
                    <div className="mt-2.5">
                        <div className="text-sm font-bold text-[#0F172A]">{activeVideo.title}</div>
                        {activeVideo.description && (
                            <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">
                                {activeVideo.description}
                            </p>
                        )}
                    </div>
                </div>

                {videos.length > 1 && (
                    <div className="flex flex-col lg:col-span-5">
                        <div className="mb-2 text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                            Danh sách clip trong phân hệ ({videos.length})
                        </div>
                        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                            {videos.map((v, idx) => {
                                const isActive = v.id === activeVideo.id
                                return (
                                    <button
                                        key={v.id}
                                        type="button"
                                        onClick={() => setSelectedId(v.id)}
                                        className={`flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left transition cursor-pointer ${
                                            isActive
                                                ? 'border-[#0E7490] bg-[#ECFEFF]/70 shadow-xs'
                                                : 'border-[#E2E8F0] bg-white hover:border-[#0891B2]'
                                        }`}
                                    >
                                        <span
                                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                                isActive
                                                    ? 'bg-[#0E7490] text-white'
                                                    : 'bg-[#F1F5F9] text-[#475569]'
                                            }`}
                                        >
                                            {idx + 1}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span
                                                    className={`truncate text-xs font-semibold ${
                                                        isActive ? 'text-[#0E7490]' : 'text-[#0F172A]'
                                                    }`}
                                                >
                                                    {v.title}
                                                </span>
                                                {v.durationSec ? (
                                                    <span className="shrink-0 font-mono text-[11px] text-[#64748B]">
                                                        {formatDuration(v.durationSec)}
                                                    </span>
                                                ) : null}
                                            </div>
                                            {v.description && (
                                                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#64748B]">
                                                    {v.description}
                                                </p>
                                            )}
                                        </div>
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export function HdsdClient({ videos }: { videos: PublicVideoGuide[] }) {
    const [viewMode, setViewMode] = useState<ViewMode>('modules')
    const [selectedModuleKey, setSelectedModuleKey] = useState<string>('ALL')
    const [moduleSearch, setModuleSearch] = useState<string>('')
    const [selectedRole, setSelectedRole] = useState<RoleKey>('ALL')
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

    const visibleModules = useMemo(() => {
        const q = moduleSearch.trim().toLowerCase()
        return MODULE_SECTIONS.filter((mod) => {
            if (selectedModuleKey !== 'ALL' && mod.key !== selectedModuleKey) return false
            if (!q) return true
            const vids = moduleVideosMap.get(mod.key) ?? []
            const hay = [
                mod.title,
                mod.subtitle,
                mod.summary,
                mod.code,
                mod.routeLabel,
                ...mod.roleBadges,
                ...mod.steps.flatMap((s) => [s.title, s.actor, s.screenPath, ...s.details]),
                ...(mod.referenceTable
                    ? [
                          mod.referenceTable.title,
                          mod.referenceTable.subtitle,
                          ...mod.referenceTable.rows.flat(),
                      ]
                    : []),
                ...vids.flatMap((v) => [v.title, v.description ?? '', v.fileName]),
            ]
                .join(' ')
                .toLowerCase()
            return hay.includes(q)
        })
    }, [selectedModuleKey, moduleSearch, moduleVideosMap])

    const visibleStages = useMemo(() => {
        if (selectedRole === 'ALL') return STAGES
        return STAGES.filter((s) => s.roles.includes(selectedRole))
    }, [selectedRole])

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(PUBLIC_SHARE_URL)
            setCopied(true)
            setTimeout(() => setCopied(false), 2200)
        } catch {
            window.prompt('Sao chép liên kết HDSD bên dưới:', PUBLIC_SHARE_URL)
        }
    }

    const handlePrint = () => {
        window.print()
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] selection:bg-[#CFFAFE] selection:text-[#0E7490]">
            <style>{`
                @media print {
                    .no-print {
                        display: none !important;
                    }
                    body {
                        background: #ffffff !important;
                    }
                    section {
                        break-inside: avoid;
                    }
                }
            `}</style>

            {/* Top Bar */}
            <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm no-print">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0E7490] text-white shadow-xs">
                            <BookOpen size={16} aria-hidden />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold tracking-wider text-[#0E7490] uppercase">
                                    LYS CELLARS ERP
                                </span>
                                <span className="inline-flex items-center rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-2 py-0.5 text-[11px] font-medium text-[#0369A1]">
                                    Public Guide
                                </span>
                            </div>
                            <h1 className="text-sm font-semibold text-[#0F172A] sm:text-base">
                                Trung Tâm Hướng Dẫn Sử Dụng: Clip, Hình Ảnh &amp; Các Bước Chuẩn
                            </h1>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={handleCopyLink}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] transition hover:border-[#0891B2] hover:text-[#0E7490] cursor-pointer"
                        >
                            {copied ? (
                                <Check size={14} className="text-[#15803D]" aria-hidden />
                            ) : (
                                <Copy size={14} aria-hidden />
                            )}
                            <span>{copied ? 'Đã sao chép link' : 'Sao chép link Zalo'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={handlePrint}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] transition hover:border-[#0891B2] hover:text-[#0E7490] cursor-pointer"
                        >
                            <Printer size={14} aria-hidden />
                            <span>In / Lưu PDF</span>
                        </button>

                        <a
                            href="/dashboard/guides"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E7490] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#155E75]"
                        >
                            <span>Mở Phần Mềm ERP</span>
                            <ExternalLink size={13} aria-hidden />
                        </a>
                    </div>
                </div>
            </header>

            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
                {/* Hero Banner + Dual-Tab View Switcher */}
                <section className="mb-6 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-7">
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                        <div className="max-w-3xl space-y-2">
                            <div className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#475569]">
                                <Layers size={13} className="text-[#0E7490]" aria-hidden />
                                <span>Tài liệu vận hành trực quan — Đồng bộ Clip + Ảnh Thực Tế + Checklist Từng Bước</span>
                            </div>
                            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
                                Hướng Dẫn Theo Từng Phân Hệ &amp; Luồng Xuyên Suốt PO → GR → SO → DO → CSG → VNPT
                            </h2>
                            <p className="text-sm leading-relaxed text-[#475569]">
                                Chọn chế độ xem theo <strong>từng phân hệ ERP</strong> (kèm danh sách clip hướng dẫn và các bước thao tác cụ thể) hoặc xem theo <strong>luồng nghiệp vụ xuyên suốt 6 giai đoạn</strong>. Toàn bộ dữ liệu khách hàng &amp; doanh số trong ảnh đều đã được ẩn danh bảo mật.
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:w-80 lg:shrink-0 lg:grid-cols-1">
                            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
                                <div className="text-[11px] font-medium text-[#64748B] uppercase">Link chia sẻ nhanh</div>
                                <div className="mt-0.5 truncate font-mono text-xs font-semibold text-[#0E7490]">
                                    lyscellars.io.vn/hdsd
                                </div>
                            </div>
                            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
                                <div className="text-[11px] font-medium text-[#64748B] uppercase">Kho tài nguyên hiện có</div>
                                <div className="mt-0.5 text-xs font-semibold text-[#0F172A]">
                                    7 Phân hệ • {videos.length} Video Clip • 13 Ảnh Thực Tế
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 2-Tab View Mode Switcher */}
                    <div className="mt-5 flex flex-col gap-4 border-t border-[#E2E8F0] pt-4 no-print">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-1">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('modules')}
                                    className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                                        viewMode === 'modules'
                                            ? 'bg-[#0E7490] text-white shadow-xs'
                                            : 'text-[#475569] hover:text-[#0F172A]'
                                    }`}
                                >
                                    <Film size={14} aria-hidden />
                                    <span>Theo Từng Phân Hệ ({MODULE_SECTIONS.length})</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('flow')}
                                    className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                                        viewMode === 'flow'
                                            ? 'bg-[#0E7490] text-white shadow-xs'
                                            : 'text-[#475569] hover:text-[#0F172A]'
                                    }`}
                                >
                                    <ArrowRight size={14} aria-hidden />
                                    <span>Luồng Xuyên Suốt (PO → NXT)</span>
                                </button>
                            </div>

                            {viewMode === 'modules' && (
                                <div className="relative w-full sm:w-72">
                                    <Search
                                        size={14}
                                        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#64748B]"
                                        aria-hidden
                                    />
                                    <input
                                        type="text"
                                        value={moduleSearch}
                                        onChange={(e) => setModuleSearch(e.target.value)}
                                        placeholder="Tìm phân hệ, tên clip, thao tác..."
                                        className="w-full rounded-lg border border-[#CBD5E1] bg-white py-1.5 pr-8 pl-8 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0E7490] focus:outline-none"
                                    />
                                    {moduleSearch && (
                                        <button
                                            type="button"
                                            onClick={() => setModuleSearch('')}
                                            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                                            aria-label="Xóa từ khóa"
                                        >
                                            <X size={13} aria-hidden />
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        {viewMode === 'modules' ? (
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSelectedModuleKey('ALL')}
                                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                                        selectedModuleKey === 'ALL'
                                            ? 'border-[#0E7490] bg-[#0E7490] text-white shadow-xs'
                                            : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#0891B2] hover:text-[#0E7490]'
                                    }`}
                                >
                                    Tất cả phân hệ ({MODULE_SECTIONS.length})
                                </button>
                                {MODULE_SECTIONS.map((mod) => {
                                    const active = selectedModuleKey === mod.key
                                    const vCount = (moduleVideosMap.get(mod.key) ?? []).length
                                    return (
                                        <button
                                            key={mod.key}
                                            type="button"
                                            onClick={() => setSelectedModuleKey(mod.key)}
                                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                                                active
                                                    ? 'border-[#0E7490] bg-[#0E7490] text-white shadow-xs'
                                                    : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#0891B2] hover:text-[#0E7490]'
                                            }`}
                                        >
                                            <span>{mod.title.split(',')[0].split('&')[0].trim()}</span>
                                            {vCount > 0 && (
                                                <span
                                                    className={`rounded px-1.5 py-0.2 text-[10px] font-semibold ${
                                                        active
                                                            ? 'bg-white/20 text-white'
                                                            : 'bg-[#ECFEFF] text-[#0E7490]'
                                                    }`}
                                                >
                                                    {vCount} clip
                                                </span>
                                            )}
                                        </button>
                                    )
                                })}
                            </div>
                        ) : (
                            <div>
                                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#334155]">
                                    <Users size={14} className="text-[#0E7490]" aria-hidden />
                                    <span>Lọc luồng theo vai trò của bạn:</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {ROLE_OPTIONS.map((role) => {
                                        const active = selectedRole === role.key
                                        return (
                                            <button
                                                key={role.key}
                                                type="button"
                                                onClick={() => setSelectedRole(role.key)}
                                                title={role.shortDesc}
                                                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                                                    active
                                                        ? 'border-[#0E7490] bg-[#0E7490] text-white shadow-xs'
                                                        : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#0891B2] hover:text-[#0E7490]'
                                                }`}
                                            >
                                                {role.label}
                                            </button>
                                        )
                                    })}
                                </div>
                                <p className="mt-2 text-xs text-[#64748B]">
                                    {ROLE_OPTIONS.find((r) => r.key === selectedRole)?.shortDesc}
                                </p>
                            </div>
                        )}
                    </div>
                </section>

                {/* TAB 1: MODULE-BY-MODULE VIEW */}
                {viewMode === 'modules' && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        {/* Left Sidebar */}
                        <aside className="hidden lg:col-span-3 lg:block no-print">
                            <div className="sticky top-20 space-y-4">
                                <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
                                    <div className="mb-2.5 text-xs font-bold tracking-wider text-[#64748B] uppercase">
                                        Danh Mục Phân Hệ
                                    </div>
                                    <nav className="space-y-1">
                                        {visibleModules.map((mod) => {
                                            const vCount = (moduleVideosMap.get(mod.key) ?? []).length
                                            const sCount = mod.screenshots.length
                                            return (
                                                <a
                                                    key={mod.key}
                                                    href={`#mod-${mod.key}`}
                                                    className="flex items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-xs text-[#334155] transition hover:bg-[#F1F5F9] hover:text-[#0E7490]"
                                                >
                                                    <div className="flex items-start gap-2">
                                                        <span className="mt-0.5 shrink-0">
                                                            <ModuleIcon name={mod.iconName} />
                                                        </span>
                                                        <span className="leading-snug font-medium">{mod.title}</span>
                                                    </div>
                                                    <div className="flex shrink-0 items-center gap-1 text-[10px]">
                                                        {vCount > 0 && (
                                                            <span className="rounded bg-[#ECFEFF] px-1.5 py-0.5 font-semibold text-[#0E7490]">
                                                                {vCount}V
                                                            </span>
                                                        )}
                                                        {sCount > 0 && (
                                                            <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-semibold text-[#475569]">
                                                                {sCount}A
                                                            </span>
                                                        )}
                                                    </div>
                                                </a>
                                            )
                                        })}
                                    </nav>
                                </div>

                                <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-4 text-xs text-[#0C4A6E]">
                                    <div className="flex items-center gap-1.5 font-semibold">
                                        <Info size={14} className="text-[#0284C7]" aria-hidden />
                                        <span>Xem toàn quy trình liên hoàn?</span>
                                    </div>
                                    <p className="mt-1.5 leading-relaxed text-[#0369A1]">
                                        Chuyển sang tab <strong>Luồng Xuyên Suốt (PO → NXT)</strong> phía trên để xem sơ đồ kết nối, bảng RACI và 6 Quy Tắc Vàng.
                                    </p>
                                </div>
                            </div>
                        </aside>

                        {/* Module Cards */}
                        <main className="space-y-6 lg:col-span-9">
                            {visibleModules.length === 0 ? (
                                <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center">
                                    <p className="text-sm font-semibold text-[#0F172A]">
                                        Không tìm thấy phân hệ hoặc clip phù hợp với &quot;{moduleSearch}&quot;
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setModuleSearch('')
                                            setSelectedModuleKey('ALL')
                                        }}
                                        className="mt-3 rounded-lg bg-[#0E7490] px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
                                    >
                                        Hiển thị lại tất cả
                                    </button>
                                </div>
                            ) : (
                                visibleModules.map((mod) => {
                                    const modVideos = moduleVideosMap.get(mod.key) ?? []
                                    return (
                                        <section
                                            key={mod.key}
                                            id={`mod-${mod.key}`}
                                            className="scroll-mt-20 space-y-5 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-6"
                                        >
                                            {/* Module Header */}
                                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                                                <div className="space-y-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#ECFEFF] px-2.5 py-1 text-xs font-bold text-[#0E7490]">
                                                            <ModuleIcon name={mod.iconName} />
                                                            <span>{mod.code}</span>
                                                        </span>
                                                        <code className="rounded bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                                                            {mod.routeLabel}
                                                        </code>
                                                        <span className="inline-flex items-center gap-1 rounded bg-[#F0FDF4] px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                                                            <Film size={11} aria-hidden />
                                                            {modVideos.length} clip
                                                        </span>
                                                        <span className="inline-flex items-center gap-1 rounded bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold text-[#475569] border border-[#E2E8F0]">
                                                            <ImageIcon size={11} aria-hidden />
                                                            {mod.screenshots.length} ảnh
                                                        </span>
                                                    </div>
                                                    <h3 className="text-lg font-bold text-[#0F172A] sm:text-xl">
                                                        {mod.title}
                                                    </h3>
                                                    <p className="text-xs text-[#64748B] sm:text-sm">{mod.subtitle}</p>
                                                </div>

                                                <div className="flex flex-wrap gap-1.5">
                                                    {mod.roleBadges.map((badge) => (
                                                        <span
                                                            key={badge}
                                                            className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#334155]"
                                                        >
                                                            {badge}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm leading-relaxed text-[#334155]">
                                                {mod.summary}
                                            </p>

                                            {/* Block A: Video Player + Playlist */}
                                            <ModuleVideoPlayer
                                                videos={modVideos}
                                                emptyHint="Phân hệ này hiện dùng tài liệu ảnh chụp & checklist bên dưới. Video quay mới tải lên trong /dashboard/guides sẽ tự động hiển thị tại đây."
                                            />

                                            {/* Block B: Standard Steps */}
                                            <div className="space-y-3">
                                                <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#334155] uppercase">
                                                    <ListChecks size={14} className="text-[#0E7490]" aria-hidden />
                                                    <span>Các Bước Thao Tác Chuẩn</span>
                                                </div>
                                                {mod.steps.map((step) => (
                                                    <div
                                                        key={step.stepNo}
                                                        className="rounded-lg border border-[#E2E8F0] bg-white p-4"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div className="flex items-center gap-2.5">
                                                                <span className="flex h-6 min-w-7 items-center justify-center rounded bg-[#0E7490] px-1.5 text-xs font-bold text-white">
                                                                    {step.stepNo}
                                                                </span>
                                                                <h4 className="text-sm font-bold text-[#0F172A] sm:text-base">
                                                                    {step.title}
                                                                </h4>
                                                            </div>
                                                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                                                <span className="rounded bg-[#F1F5F9] px-2 py-0.5 font-medium text-[#334155]">
                                                                    Phụ trách: {step.actor}
                                                                </span>
                                                                <span className="rounded border border-[#E2E8F0] px-2 py-0.5 text-[#64748B]">
                                                                    {step.screenPath}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <ul className="mt-3 space-y-2 pl-1 text-sm text-[#334155]">
                                                            {step.details.map((line, i) => (
                                                                <li key={i} className="flex items-start gap-2 leading-relaxed">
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
                                                                className={`mt-3 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
                                                                    step.callout.type === 'danger'
                                                                        ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                                                                        : step.callout.type === 'warning'
                                                                        ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                                                                        : 'border-[#BAE6FD] bg-[#F0F9FF] text-[#075985]'
                                                                }`}
                                                            >
                                                                <div className="flex items-center gap-1.5 font-bold">
                                                                    <AlertTriangle size={13} aria-hidden />
                                                                    <span>{step.callout.title}</span>
                                                                </div>
                                                                <p className="mt-1 whitespace-pre-line">{step.callout.text}</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Reference Table (if present) */}
                                            {mod.referenceTable && (
                                                <div className="space-y-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                                                    <div>
                                                        <h4 className="text-sm font-bold text-[#0F172A]">
                                                            {mod.referenceTable.title}
                                                        </h4>
                                                        <p className="mt-0.5 text-xs text-[#64748B]">
                                                            {mod.referenceTable.subtitle}
                                                        </p>
                                                    </div>
                                                    <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white">
                                                        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                                                            <thead>
                                                                <tr className="border-b border-[#E2E8F0] bg-[#F1F5F9] text-[#334155]">
                                                                    {mod.referenceTable.columns.map((col) => (
                                                                        <th key={col} className="px-3 py-2 font-semibold">
                                                                            {col}
                                                                        </th>
                                                                    ))}
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-[#E2E8F0] text-[#334155]">
                                                                {mod.referenceTable.rows.map((row, rIdx) => (
                                                                    <tr key={rIdx} className="hover:bg-[#F8FAFC]">
                                                                        {row.map((cell, cIdx) => (
                                                                            <td
                                                                                key={cIdx}
                                                                                className={`px-3 py-2 align-top ${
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
                                                </div>
                                            )}

                                            {/* Block C: Screenshots */}
                                            {mod.screenshots.length > 0 && (
                                                <div className="space-y-3">
                                                    <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#334155] uppercase">
                                                        <ImageIcon size={14} className="text-[#0E7490]" aria-hidden />
                                                        <span>Hình Ảnh Màn Hình Thực Tế (Bấm Để Phóng To)</span>
                                                    </div>
                                                    <div
                                                        className={`grid gap-4 ${
                                                            mod.screenshots.length > 1
                                                                ? 'grid-cols-1 md:grid-cols-2'
                                                                : 'grid-cols-1'
                                                        }`}
                                                    >
                                                        {mod.screenshots.map((shot) => (
                                                            <figure
                                                                key={`${mod.key}-${shot.src}`}
                                                                className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-[#F8FAFC]"
                                                            >
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setLightbox(shot)}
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
                                                                <figcaption className="border-t border-[#E2E8F0] px-3 py-2 text-xs font-medium text-[#475569]">
                                                                    {shot.caption}
                                                                </figcaption>
                                                            </figure>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </section>
                                    )
                                })
                            )}

                            {/* Any custom screenKey videos uploaded dynamically in /dashboard/guides */}
                            {selectedModuleKey === 'ALL' && customExtraVideos.length > 0 && (
                                <section className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-6">
                                    <div className="border-b border-[#E2E8F0] pb-3">
                                        <h3 className="text-lg font-bold text-[#0F172A]">
                                            Clip Hướng Dẫn Bổ Sung Khác
                                        </h3>
                                        <p className="text-xs text-[#64748B]">
                                            Các video được tải lên từ màn hình tùy chỉnh trong /dashboard/guides
                                        </p>
                                    </div>
                                    <ModuleVideoPlayer videos={customExtraVideos} />
                                </section>
                            )}
                        </main>
                    </div>
                )}

                {/* TAB 2: END-TO-END FLOW VIEW */}
                {viewMode === 'flow' && (
                    <>
                        {/* End-to-End Flowchart */}
                        <section className="mb-6 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h3 className="text-base font-bold text-[#0F172A]">
                                        Sơ Đồ Luồng Vận Hành Tổng Thể (End-to-End ERP Flow)
                                    </h3>
                                    <p className="text-xs text-[#64748B]">
                                        Bấm vào từng khối để nhảy nhanh đến hướng dẫn chi tiết của giai đoạn tương ứng
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#475569]">
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-[#0E7490]" /> Luồng chuẩn Thương Mại
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-[#B45309]" /> Nhánh Ký Gửi &amp; Hoàn TH-
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" /> Chứng từ Hóa Đơn &amp; NXT
                                    </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-6">
                                {STAGES.map((stage, idx) => (
                                    <a
                                        key={stage.id}
                                        href={`#${stage.id}`}
                                        className="group relative flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 transition hover:border-[#0891B2] hover:bg-white"
                                    >
                                        <div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-[11px] font-bold tracking-wide text-[#0E7490] uppercase">
                                                    {stage.number}
                                                </span>
                                                <StageIcon name={stage.iconName} />
                                            </div>
                                            <div className="mt-1.5 text-xs font-semibold leading-snug text-[#0F172A] group-hover:text-[#0E7490]">
                                                {stage.title}
                                            </div>
                                        </div>
                                        <div className="mt-3 flex items-center justify-between border-t border-[#E2E8F0] pt-2 text-[11px] text-[#64748B]">
                                            <span className="truncate">{stage.roleBadges.join(' • ')}</span>
                                            {idx < STAGES.length - 1 ? (
                                                <ArrowRight size={13} className="shrink-0 text-[#0891B2]" aria-hidden />
                                            ) : (
                                                <CheckCircle2 size={13} className="shrink-0 text-[#15803D]" aria-hidden />
                                            )}
                                        </div>
                                    </a>
                                ))}
                            </div>

                            <div className="mt-3 flex flex-col gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E] sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-start gap-2">
                                    <AlertTriangle size={15} className="mt-0.5 shrink-0 text-[#B45309]" aria-hidden />
                                    <div>
                                        <span className="font-semibold">Nhánh rẽ Ký Gửi (Dài hạn &amp; Ngắn hạn 1–5 ngày): </span>
                                        Đơn Ký Gửi sau khi xuất DO sẽ vào Kho Ký Gửi Khách → Khi chốt bán bấm{' '}
                                        <strong>Tất Toán 1 chạm</strong> (tạo 01 STANDARD SO kèm Giá vốn để xuất VNPT) → Hàng thừa mang về lập phiếu{' '}
                                        <strong>TH-</strong> cho Thủ kho kiểm đếm nhận lại.
                                    </div>
                                </div>
                                <a
                                    href="#stage-5"
                                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#B45309] underline-offset-2 hover:underline"
                                >
                                    Xem Giai đoạn 05 <ChevronRight size={13} aria-hidden />
                                </a>
                            </div>
                        </section>

                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                            <aside className="hidden lg:col-span-3 lg:block no-print">
                                <div className="sticky top-20 space-y-4">
                                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
                                        <div className="mb-2.5 text-xs font-bold tracking-wider text-[#64748B] uppercase">
                                            Mục Lục Nhanh
                                        </div>
                                        <nav className="space-y-1">
                                            {visibleStages.map((stage) => (
                                                <a
                                                    key={stage.id}
                                                    href={`#${stage.id}`}
                                                    className="flex items-start gap-2 rounded-lg px-2.5 py-2 text-xs text-[#334155] transition hover:bg-[#F1F5F9] hover:text-[#0E7490]"
                                                >
                                                    <span className="mt-0.5 font-mono text-[11px] font-bold text-[#0E7490]">
                                                        {stage.number.replace('Giai đoạn ', '')}
                                                    </span>
                                                    <span className="leading-snug font-medium">{stage.title}</span>
                                                </a>
                                            ))}
                                            <div className="my-2 border-t border-[#E2E8F0]" />
                                            <a
                                                href="#raci-matrix"
                                                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#334155] transition hover:bg-[#F1F5F9] hover:text-[#0E7490]"
                                            >
                                                <Users size={13} className="text-[#0E7490]" aria-hidden />
                                                <span>Bảng Phân Quyền RACI</span>
                                            </a>
                                            <a
                                                href="#golden-rules"
                                                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#334155] transition hover:bg-[#F1F5F9] hover:text-[#0E7490]"
                                            >
                                                <ShieldCheck size={13} className="text-[#15803D]" aria-hidden />
                                                <span>6 Quy Tắc Vàng &amp; Xử Lý Lỗi</span>
                                            </a>
                                        </nav>
                                    </div>

                                    <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-4 text-xs text-[#0C4A6E]">
                                        <div className="flex items-center gap-1.5 font-semibold">
                                            <Info size={14} className="text-[#0284C7]" aria-hidden />
                                            <span>Mẹo xem ảnh &amp; clip</span>
                                        </div>
                                        <p className="mt-1.5 leading-relaxed text-[#0369A1]">
                                            Bấm trực tiếp vào bất kỳ ảnh chụp nào để phóng to toàn màn hình, hoặc mở clip minh họa tích hợp trong từng giai đoạn.
                                        </p>
                                    </div>
                                </div>
                            </aside>

                            <main className="space-y-6 lg:col-span-9">
                                {visibleStages.map((stage) => {
                                    const stageVideos = stage.videoFileNames?.length
                                        ? videos.filter((v) => stage.videoFileNames!.includes(v.fileName))
                                        : []
                                    return (
                                        <section
                                            key={stage.id}
                                            id={stage.id}
                                            className="scroll-mt-20 space-y-5 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-6"
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                                                <div className="space-y-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#ECFEFF] px-2.5 py-1 text-xs font-bold text-[#0E7490]">
                                                            <StageIcon name={stage.iconName} />
                                                            <span>{stage.number}</span>
                                                        </span>
                                                        <code className="rounded bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                                                            {stage.routeLabel}
                                                        </code>
                                                    </div>
                                                    <h3 className="text-lg font-bold text-[#0F172A] sm:text-xl">
                                                        {stage.title}
                                                    </h3>
                                                    <p className="text-xs text-[#64748B] sm:text-sm">{stage.subtitle}</p>
                                                </div>

                                                <div className="flex flex-wrap gap-1.5">
                                                    {stage.roleBadges.map((badge) => (
                                                        <span
                                                            key={badge}
                                                            className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#334155]"
                                                        >
                                                            {badge}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm leading-relaxed text-[#334155]">
                                                {stage.summary}
                                            </p>

                                            {stageVideos.length > 0 && (
                                                <ModuleVideoPlayer videos={stageVideos} compact />
                                            )}

                                            <div className="space-y-4">
                                                {stage.steps.map((step) => (
                                                    <div
                                                        key={step.stepNo}
                                                        className="rounded-lg border border-[#E2E8F0] bg-white p-4"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div className="flex items-center gap-2.5">
                                                                <span className="flex h-6 min-w-8 items-center justify-center rounded bg-[#0E7490] px-1.5 text-xs font-bold text-white">
                                                                    {step.stepNo}
                                                                </span>
                                                                <h4 className="text-sm font-bold text-[#0F172A] sm:text-base">
                                                                    {step.title}
                                                                </h4>
                                                            </div>
                                                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                                                <span className="rounded bg-[#F1F5F9] px-2 py-0.5 font-medium text-[#334155]">
                                                                    Phụ trách: {step.actor}
                                                                </span>
                                                                <span className="rounded border border-[#E2E8F0] px-2 py-0.5 text-[#64748B]">
                                                                    {step.screenPath}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <ul className="mt-3 space-y-2 pl-1 text-sm text-[#334155]">
                                                            {step.details.map((line, i) => (
                                                                <li key={i} className="flex items-start gap-2 leading-relaxed">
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
                                                                className={`mt-3 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
                                                                    step.callout.type === 'danger'
                                                                        ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                                                                        : step.callout.type === 'warning'
                                                                        ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                                                                        : 'border-[#BAE6FD] bg-[#F0F9FF] text-[#075985]'
                                                                }`}
                                                            >
                                                                <div className="flex items-center gap-1.5 font-bold">
                                                                    <AlertTriangle size={13} aria-hidden />
                                                                    <span>{step.callout.title}</span>
                                                                </div>
                                                                <p className="mt-1 whitespace-pre-line">{step.callout.text}</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>

                                            <div
                                                className={`grid gap-4 ${
                                                    stage.screenshots.length > 1
                                                        ? 'grid-cols-1 md:grid-cols-2'
                                                        : 'grid-cols-1'
                                                }`}
                                            >
                                                {stage.screenshots.map((shot) => (
                                                    <figure
                                                        key={shot.src}
                                                        className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-[#F8FAFC]"
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() => setLightbox(shot)}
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
                                                        <figcaption className="border-t border-[#E2E8F0] px-3 py-2 text-xs font-medium text-[#475569]">
                                                            {shot.caption}
                                                        </figcaption>
                                                    </figure>
                                                ))}
                                            </div>
                                        </section>
                                    )
                                })}

                                {/* RACI Matrix */}
                                <section
                                    id="raci-matrix"
                                    className="scroll-mt-20 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-6"
                                >
                                    <div className="mb-4">
                                        <h3 className="text-lg font-bold text-[#0F172A]">
                                            Bảng Phân Công Trách Nhiệm Theo Bộ Phận (RACI Matrix)
                                        </h3>
                                        <p className="mt-1 text-xs text-[#64748B]">
                                            R = Trực tiếp thực hiện | A = Phê duyệt / Chịu trách nhiệm cuối | C = Phối hợp cung cấp thông tin | I = Được thông báo
                                        </p>
                                    </div>

                                    <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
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
                                <section
                                    id="golden-rules"
                                    className="scroll-mt-20 space-y-6 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-6"
                                >
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <ShieldCheck size={18} className="text-[#15803D]" aria-hidden />
                                            <h3 className="text-lg font-bold text-[#0F172A]">
                                                6 Quy Tắc Vàng Bắt Buộc Ghi Nhớ
                                            </h3>
                                        </div>
                                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            {GOLDEN_RULES.map((rule) => (
                                                <div
                                                    key={rule.code}
                                                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-mono text-[11px] font-bold text-[#15803D]">
                                                            {rule.code}
                                                        </span>
                                                        <h4 className="text-xs font-bold text-[#0F172A] sm:text-sm">
                                                            {rule.title}
                                                        </h4>
                                                    </div>
                                                    <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                                                        {rule.desc}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="border-t border-[#E2E8F0] pt-5">
                                        <h3 className="text-base font-bold text-[#0F172A]">
                                            Xử Lý Nhanh Các Tình Huống Thực Tế Thường Gặp
                                        </h3>
                                        <div className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0]">
                                            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                                                <thead>
                                                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]">
                                                        <th className="px-3.5 py-2.5 font-semibold">Tình huống phát sinh</th>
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
                            </main>
                        </div>
                    </>
                )}

                <footer className="mt-8 pb-6 text-center text-xs text-[#64748B]">
                    LYS CELLARS Wine ERP — Tài liệu hướng dẫn vận hành nội bộ • Đồng bộ Video Clip R2, Hình Ảnh Thực Tế &amp; Quy Trình Chuẩn
                </footer>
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
