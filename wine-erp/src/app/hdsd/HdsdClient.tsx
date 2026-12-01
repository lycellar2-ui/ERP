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
} from 'lucide-react'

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
    steps: StepItem[]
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
            {
                src: '/hdsd/screenshots/01-po-procurement.png',
                caption: 'Hình 1.1: Danh sách Đơn Đặt Hàng (PO) theo dõi trạng thái duyệt & tiến độ về kho',
                alt: 'Danh sách PO tại phân hệ Thu Mua',
            },
            {
                src: '/hdsd/screenshots/02-wms-gr.png',
                caption: 'Hình 1.2: Phiếu Nhập Kho (GR) liên kết trực tiếp mã PO gốc về kho đích',
                alt: 'Phiếu nhập kho GR tại phân hệ Kho Vận',
            },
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
            {
                src: '/hdsd/screenshots/03-wms-transfers.png',
                caption: 'Hình 2.1: Quản lý các lệnh Chuyển Kho Nội Bộ (TO) giữa Thường Tín, GVM và Showroom',
                alt: 'Màn hình Chuyển Kho Nội Bộ',
            },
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
            {
                src: '/hdsd/screenshots/04-sales-unified.png',
                caption: 'Hình 3.1: Danh sách Đơn Hàng tập trung với bộ lọc nhanh Tất cả / Thương Mại / Ký Gửi / Tasting',
                alt: 'Danh sách đơn hàng tập trung tại Sales',
            },
            {
                src: '/hdsd/screenshots/05-sales-create-drawer.png',
                caption: 'Hình 3.2: Drawer tạo mới cho phép chọn rõ 3 loại đơn ngay từ đầu',
                alt: 'Drawer tạo đơn hàng mới với 3 loại đơn',
            },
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
            {
                src: '/hdsd/screenshots/06-wms-do.png',
                caption: 'Hình 4.1: Quản lý Lệnh Giao Hàng (DO) xuất từ kho bán hàng & theo dõi trạng thái giao',
                alt: 'Màn hình Lệnh Giao Hàng DO',
            },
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
            {
                src: '/hdsd/screenshots/07-csg-overview.png',
                caption: 'Hình 5.1: Màn hình Ký Gửi theo dõi tồn tại kho khách, đối soát bán & lệnh hoàn TH-',
                alt: 'Tổng quan phân hệ Ký Gửi',
            },
            {
                src: '/hdsd/screenshots/08-csg-return-modal.png',
                caption: 'Hình 5.2: Modal Tạo Lệnh Hoàn Hàng Ký Gửi (TH-) chọn kho ký gửi khách & kho đích',
                alt: 'Modal tạo lệnh hoàn hàng ký gửi',
            },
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
            {
                src: '/hdsd/screenshots/09-sales-invoice-guard.png',
                caption: 'Hình 6.1: Cơ chế khóa chặn xuất hóa đơn trực tiếp trên Đơn Ký Gửi trong Drawer chi tiết',
                alt: 'Cơ chế khóa chặn xuất hóa đơn trên đơn ký gửi',
            },
            {
                src: '/hdsd/screenshots/10-wms-inventory-nxt.png',
                caption: 'Hình 6.2: Báo Cáo Nhập Xuất Tồn Kho (NXT) đối soát Tồn Đầu Kỳ, Nhập, Xuất và Tồn Cuối Kỳ',
                alt: 'Báo cáo Nhập Xuất Tồn NXT',
            },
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

export function HdsdClient() {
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
            // Fallback for browsers without clipboard permission
            window.prompt('Sao chép liên kết HDSD bên dưới:', PUBLIC_SHARE_URL)
        }
    }

    const handlePrint = () => {
        window.print()
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] selection:bg-[#CFFAFE] selection:text-[#0E7490]">
            {/* Print-specific refinements */}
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
                                Hướng Dẫn Sử Dụng Full Luồng Nghiệp Vụ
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
                            href="/dashboard/sales"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E7490] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#155E75]"
                        >
                            <span>Mở Phần Mềm ERP</span>
                            <ExternalLink size={13} aria-hidden />
                        </a>
                    </div>
                </div>
            </header>

            {/* Main Container */}
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
                {/* Hero Banner */}
                <section className="mb-6 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-7">
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                        <div className="max-w-3xl space-y-2">
                            <div className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#475569]">
                                <Layers size={13} className="text-[#0E7490]" aria-hidden />
                                <span>Tài liệu chuẩn hóa quy trình vận hành xuyên suốt 6 giai đoạn</span>
                            </div>
                            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
                                Từ Đặt Hàng (PO) → Nhập Kho (GR) → Đơn Hàng (SO) → Xuất Kho (DO) → Ký Gửi &amp; Hóa Đơn VNPT
                            </h2>
                            <p className="text-sm leading-relaxed text-[#475569]">
                                Hướng dẫn trực quan dành cho đội ngũ Thu Mua, Sales / Sale Admin, Thủ Kho và Kế Toán. Tất cả ảnh minh họa bên dưới được chụp trực tiếp trên hệ thống ERP (dữ liệu đối tác và doanh số đã được ẩn danh bảo mật để chia sẻ nội bộ).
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
                                <div className="text-[11px] font-medium text-[#64748B] uppercase">Phạm vi áp dụng</div>
                                <div className="mt-0.5 text-xs font-semibold text-[#0F172A]">
                                    6 Giai đoạn • 10 Màn hình chuẩn
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Role Filter Bar */}
                    <div className="mt-5 border-t border-[#E2E8F0] pt-4 no-print">
                        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#334155]">
                            <Users size={14} className="text-[#0E7490]" aria-hidden />
                            <span>Lọc hướng dẫn theo vai trò của bạn:</span>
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
                </section>

                {/* End-to-End SVG Flowchart */}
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

                    {/* Visual Flow Nodes (Responsive Horizontal Grid + Connectors) */}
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

                    {/* Consignment & Return Branch Callout Strip */}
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

                {/* Layout: Sticky TOC + Stage Details */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Sidebar TOC (Desktop) */}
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
                                    <span>Mẹo xem ảnh chi tiết</span>
                                </div>
                                <p className="mt-1.5 leading-relaxed text-[#0369A1]">
                                    Bấm trực tiếp vào bất kỳ ảnh chụp màn hình nào trong bài để phóng to toàn màn hình và xem rõ từng nút bấm.
                                </p>
                            </div>
                        </div>
                    </aside>

                    {/* Main Stages Column */}
                    <main className="space-y-6 lg:col-span-9">
                        {visibleStages.map((stage) => (
                            <section
                                key={stage.id}
                                id={stage.id}
                                className="scroll-mt-20 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-6"
                            >
                                {/* Stage Header */}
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

                                {/* Stage Summary */}
                                <p className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm leading-relaxed text-[#334155]">
                                    {stage.summary}
                                </p>

                                {/* Steps */}
                                <div className="mt-5 space-y-4">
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

                                {/* Screenshots */}
                                <div
                                    className={`mt-5 grid gap-4 ${
                                        stage.screenshots.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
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
                        ))}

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

                        <footer className="pb-6 text-center text-xs text-[#64748B]">
                            LYS CELLARS Wine ERP — Tài liệu hướng dẫn vận hành nội bộ • Phiên bản chuẩn hóa luồng PO → GR → TO → SO → DO → CSG → VNPT
                        </footer>
                    </main>
                </div>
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
