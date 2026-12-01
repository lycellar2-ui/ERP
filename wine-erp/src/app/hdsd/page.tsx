import type { Metadata } from 'next'
import { prisma } from '@/lib/db'
import { HdsdClient, type PublicVideoGuide } from './HdsdClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
    title: 'Hướng Dẫn Sử Dụng Full Luồng & Từng Phân Hệ | LYS CELLARS',
    description:
        'Thư viện clip hướng dẫn, hình ảnh thực tế và các bước thao tác chuẩn chia theo từng phân hệ và toàn luồng từ Đặt hàng (PO) → Nhập kho (GR) → Đơn hàng (SO) → Xuất kho (DO) → Ký gửi & Hóa đơn VNPT.',
    robots: {
        index: false,
        follow: false,
    },
}

function toStreamUrl(storagePath: string): string {
    if (!storagePath) return ''
    if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) {
        return storagePath
    }
    const clean = storagePath.replace(/^\/+/, '')
    return `/api/r2-file/${clean}`
}

async function getPublishedVideoGuides(): Promise<PublicVideoGuide[]> {
    try {
        const rows = await prisma.videoGuide.findMany({
            where: { isPublished: true },
            orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        })
        return rows.map((row) => ({
            id: row.id,
            screenKey: row.screenKey,
            screenLabel: row.screenLabel,
            title: row.title,
            description: row.description,
            streamUrl: toStreamUrl(row.storagePath),
            fileName: row.fileName,
            durationSec: row.durationSec,
            sortOrder: row.sortOrder,
        }))
    } catch (err) {
        console.error('[HDSD] Failed to load published video guides:', err)
        return []
    }
}

export default async function HdsdPage() {
    const videos = await getPublishedVideoGuides()
    return <HdsdClient videos={videos} />
}
