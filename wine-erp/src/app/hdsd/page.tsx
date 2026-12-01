import type { Metadata } from 'next'
import { HdsdClient } from './HdsdClient'

export const metadata: Metadata = {
    title: 'Hướng Dẫn Sử Dụng Full Luồng ERP | LYS CELLARS',
    description:
        'Tài liệu hướng dẫn thao tác chuẩn toàn luồng từ Đặt hàng (PO) → Nhập kho (GR) → Chuyển kho → Đơn hàng (SO) → Xuất kho (DO) → Ký gửi & Hoàn hàng → Hóa đơn VNPT & NXT.',
    robots: {
        index: false,
        follow: false,
    },
}

export default function HdsdPage() {
    return <HdsdClient />
}
