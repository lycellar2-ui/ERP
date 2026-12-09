'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
    Search, Plus, PackagePlus, CheckCircle2, Clock,
    FileText, ChevronDown, X, Trash2, Loader2, Save, AlertCircle,
    Package, RefreshCw, Printer, Calendar, ArrowUpDown, ChevronRight,
    Download, ChevronUp, MapPin, Eye, Building2, Layers, ShieldCheck, CheckSquare, Sparkles, Box, Pencil
} from 'lucide-react'
import { toast } from 'sonner'
import {
    type GoodsReceiptRow,
    getGoodsReceipts, getPOsForReceiving, createGoodsReceipt, confirmGoodsReceipt, cancelGoodsReceipt,
    getGRDetail, getLocations, exportGoodsReceiptsExcel, updateGoodsReceiptDate,
} from './actions'
import { formatVND, formatDate, formatDateTime } from '@/lib/utils'
import { useConfirmDialog } from '@/components/ui'
import { formatFriendlyLocationName } from '../stock-count/location-names'

// ── Types ──────────────────────────────────────────
type POLineOption = {
    id: string
    productId: string
    productName: string
    skuCode: string
    unitsPerCase: number
    qtyOrdered: number
    casesOrdered: number
    uom?: string
    isFoc?: boolean
    focNote?: string
}

type POOption = {
    id: string
    poNo: string
    supplierName: string
    lines: POLineOption[]
}

type GRDetail = Awaited<ReturnType<typeof getGRDetail>>

// ── Status Config (Matching Sales & Procurement) ───
const GR_STATUS: Record<string, { label: string; color: string; bg: string; border: string; icon: React.FC<any> }> = {
    DRAFT: {
        label: 'Nháp / Chờ Nhập',
        color: '#B45309',
        bg: 'rgba(180,83,9,0.15)',
        border: 'rgba(180,83,9,0.3)',
        icon: Clock,
    },
    CONFIRMED: {
        label: 'Đã Xác Nhận Vào Kho',
        color: '#15803D',
        bg: 'rgba(21,128,61,0.15)',
        border: 'rgba(21,128,61,0.3)',
        icon: CheckCircle2,
    },
}

// ── Date Presets (MISA Standard) ───────────────────
export type DatePresetKey =
    | 'ALL'
    | 'TODAY'
    | 'YESTERDAY'
    | 'THIS_WEEK'
    | 'LAST_WEEK'
    | 'THIS_MONTH'
    | 'LAST_MONTH'
    | 'THIS_QUARTER'
    | 'LAST_QUARTER'
    | 'THIS_YEAR'
    | 'LAST_YEAR'
    | 'CUSTOM'

export const DATE_PRESET_OPTIONS: { key: DatePresetKey; label: string }[] = [
    { key: 'ALL', label: 'Tất cả thời gian' },
    { key: 'TODAY', label: 'Hôm nay' },
    { key: 'YESTERDAY', label: 'Hôm qua' },
    { key: 'THIS_WEEK', label: 'Tuần này' },
    { key: 'LAST_WEEK', label: 'Tuần trước' },
    { key: 'THIS_MONTH', label: 'Tháng này' },
    { key: 'LAST_MONTH', label: 'Tháng trước' },
    { key: 'THIS_QUARTER', label: 'Quý này' },
    { key: 'LAST_QUARTER', label: 'Quý trước' },
    { key: 'THIS_YEAR', label: 'Năm nay' },
    { key: 'LAST_YEAR', label: 'Năm trước' },
    { key: 'CUSTOM', label: 'Tùy chỉnh' },
]

export function getDatePresetRange(preset: DatePresetKey): { dateFrom: string; dateTo: string } {
    const now = new Date()
    const formatDateStr = (d: Date) => {
        const year = d.getFullYear()
        const month = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        return `${year}-${month}-${day}`
    }

    switch (preset) {
        case 'TODAY': {
            const todayStr = formatDateStr(now)
            return { dateFrom: todayStr, dateTo: todayStr }
        }
        case 'YESTERDAY': {
            const y = new Date(now)
            y.setDate(y.getDate() - 1)
            const yStr = formatDateStr(y)
            return { dateFrom: yStr, dateTo: yStr }
        }
        case 'THIS_WEEK': {
            const dayOfWeek = now.getDay()
            const diffToMon = (dayOfWeek === 0 ? -6 : 1 - dayOfWeek)
            const mon = new Date(now)
            mon.setDate(now.getDate() + diffToMon)
            return { dateFrom: formatDateStr(mon), dateTo: formatDateStr(now) }
        }
        case 'LAST_WEEK': {
            const dayOfWeek = now.getDay()
            const diffToMon = (dayOfWeek === 0 ? -6 : 1 - dayOfWeek)
            const lastMon = new Date(now)
            lastMon.setDate(now.getDate() + diffToMon - 7)
            const lastSun = new Date(lastMon)
            lastSun.setDate(lastMon.getDate() + 6)
            return { dateFrom: formatDateStr(lastMon), dateTo: formatDateStr(lastSun) }
        }
        case 'THIS_MONTH': {
            const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
            return { dateFrom: formatDateStr(firstDay), dateTo: formatDateStr(now) }
        }
        case 'LAST_MONTH': {
            const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1)
            const lastDay = new Date(now.getFullYear(), now.getMonth(), 0)
            return { dateFrom: formatDateStr(firstDay), dateTo: formatDateStr(lastDay) }
        }
        case 'THIS_QUARTER': {
            const currentMonth = now.getMonth()
            const qStartMonth = Math.floor(currentMonth / 3) * 3
            const firstDay = new Date(now.getFullYear(), qStartMonth, 1)
            return { dateFrom: formatDateStr(firstDay), dateTo: formatDateStr(now) }
        }
        case 'LAST_QUARTER': {
            const currentMonth = now.getMonth()
            const qStartMonth = Math.floor(currentMonth / 3) * 3 - 3
            const firstDay = new Date(now.getFullYear(), qStartMonth, 1)
            const lastDay = new Date(now.getFullYear(), qStartMonth + 3, 0)
            return { dateFrom: formatDateStr(firstDay), dateTo: formatDateStr(lastDay) }
        }
        case 'THIS_YEAR': {
            const firstDay = new Date(now.getFullYear(), 0, 1)
            return { dateFrom: formatDateStr(firstDay), dateTo: formatDateStr(now) }
        }
        case 'LAST_YEAR': {
            const firstDay = new Date(now.getFullYear() - 1, 0, 1)
            const lastDay = new Date(now.getFullYear() - 1, 11, 31)
            return { dateFrom: formatDateStr(firstDay), dateTo: formatDateStr(lastDay) }
        }
        case 'ALL':
        default:
            return { dateFrom: '', dateTo: '' }
    }
}

// ── Stat Card Component ────────────────────────────
function GRStatCard({ label, value, sub, accent }: { label: string; value: string | number; sub?: string; accent: string }) {
    return (
        <div className="p-4 rounded-lg flex items-center gap-4 transition-all hover:scale-[1.01]"
            style={{ background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
            <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: `${accent}20` }}>
                <div className="w-3.5 h-3.5 rounded-xs" style={{ background: accent }} />
            </div>
            <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#64748B' }}>{label}</p>
                <p className="text-xl font-bold mt-0.5 font-mono" style={{ color: '#0F172A' }}>{value}</p>
                {sub && <p className="text-xs mt-0.5" style={{ color: '#64748B' }}>{sub}</p>}
            </div>
        </div>
    )
}

// ── Filter Tabs ────────────────────────────────────
const TAB_ORDER = ['ALL', 'DRAFT', 'CONFIRMED'] as const
const TAB_LABELS: Record<string, string> = {
    ALL: 'Tất cả',
    DRAFT: 'Nháp / Chờ xác nhận',
    CONFIRMED: 'Đã xác nhận nhập kho',
}

function FilterTabs({ active, counts, onChange }: { active: string; counts: Record<string, number>; onChange: (s: string) => void }) {
    return (
        <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {TAB_ORDER.map(tab => {
                const isActive = (tab === 'ALL' && active === '') || tab === active
                const count = tab === 'ALL' ? (counts.ALL ?? 0) : (counts[tab] ?? 0)
                return (
                    <button
                        key={tab}
                        onClick={() => onChange(tab === 'ALL' ? '' : tab)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer"
                        type="button"
                        style={{
                            background: isActive ? 'rgba(14, 116, 144, 0.1)' : 'transparent',
                            color: isActive ? '#0E7490' : '#475569',
                            border: isActive ? '1px solid rgba(14, 116, 144, 0.35)' : '1px solid transparent',
                        }}
                    >
                        <span>{TAB_LABELS[tab]}</span>
                        <span
                            className="px-1.5 py-0.5 rounded-md text-[11px] font-mono font-bold"
                            style={{
                                background: isActive ? '#0E7490' : '#E2E8F0',
                                color: isActive ? '#FFFFFF' : '#475569',
                            }}
                        >
                            {count}
                        </span>
                    </button>
                )
            })}
        </div>
    )
}

// ═══════════════════════════════════════════════════
// MAIN GOODS RECEIPT COMPONENT
// ═══════════════════════════════════════════════════
export function GoodsReceiptTab({ warehouses, canManageGR = true }: {
    warehouses: { id: string; code: string; name: string }[]
    canManageGR?: boolean
}) {
    const [rows, setRows] = useState<GoodsReceiptRow[]>([])
    const [loading, setLoading] = useState(true)
    const [createOpen, setCreateOpen] = useState(false)
    const [detailData, setDetailData] = useState<GRDetail>(null)
    const [detailLoading, setDetailLoading] = useState(false)
    const [editingDate, setEditingDate] = useState(false)
    const [newReceiptDate, setNewReceiptDate] = useState('')
    const [savingDate, setSavingDate] = useState(false)

    // Filters state
    const [statusFilter, setStatusFilter] = useState('')
    const [warehouseFilter, setWarehouseFilter] = useState('')
    const [searchQuery, setSearchQuery] = useState('')
    const [datePreset, setDatePreset] = useState<DatePresetKey>('ALL')
    const [customDateFrom, setCustomDateFrom] = useState('')
    const [customDateTo, setCustomDateTo] = useState('')
    const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST' | 'QTY_DESC' | 'GR_NO'>('NEWEST')
    const [showStats, setShowStats] = useState(true)
    const [exporting, setExporting] = useState(false)

    const reload = async () => {
        setLoading(true)
        try {
            const d = await getGoodsReceipts()
            setRows(d)
        } catch (err: any) {
            toast.error(`Lỗi tải danh sách GR: ${err.message}`)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { reload() }, [])

    const openDetail = async (id: string) => {
        setDetailLoading(true)
        setEditingDate(false)
        try {
            const data = await getGRDetail(id)
            setDetailData(data)
            if (data) {
                const rawDate = data.confirmedAt || data.createdAt
                setNewReceiptDate(rawDate ? new Date(rawDate).toISOString().slice(0, 10) : '')
            }
        } catch (err: any) {
            toast.error(`Lỗi tải chi tiết: ${err.message}`)
        } finally {
            setDetailLoading(false)
        }
    }

    const handleSaveReceiptDate = async () => {
        if (!detailData || !newReceiptDate) return
        setSavingDate(true)
        try {
            const res = await updateGoodsReceiptDate(detailData.id, newReceiptDate)
            if (!res.success) throw new Error(res.error || 'Lỗi cập nhật ngày nhập kho')
            toast.success('Đã cập nhật ngày nhập kho thành công!')
            setEditingDate(false)
            await Promise.all([openDetail(detailData.id), reload()])
        } catch (err: any) {
            toast.error(`Lỗi: ${err.message}`)
        } finally {
            setSavingDate(false)
        }
    }

    const { confirm, dialog: confirmDialog } = useConfirmDialog()

    const handleConfirm = (id: string, grNo: string) => {
        confirm({
            title: `Xác nhận nhập kho phiếu ${grNo}`,
            message: `Xác nhận nhập kho phiếu ${grNo}? Tồn kho thực tế sẽ được cập nhật ngay lập tức vào kho hàng.`,
            confirmLabel: 'Xác nhận nhập kho',
            onConfirm: async () => {
                const res = await confirmGoodsReceipt(id)
                if (!res.success) {
                    toast.error(res.error || 'Lỗi xác nhận GR')
                    return
                }
                toast.success(`Phiếu ${grNo} đã xác nhận — Tồn kho đã cập nhật!`)
                await reload()
                if (detailData && detailData.id === id) {
                    const refreshed = await getGRDetail(id)
                    setDetailData(refreshed)
                }
            }
        })
    }

    const handleCancel = (id: string, grNo: string) => {
        confirm({
            title: `Hủy phiếu nhập kho tạm ${grNo}`,
            message: `Hủy và xóa phiếu nhập kho tạm ${grNo}? Toàn bộ số lượng nháp của phiếu sẽ bị xóa bỏ.`,
            danger: true,
            confirmLabel: 'Hủy phiếu',
            onConfirm: async () => {
                const res = await cancelGoodsReceipt(id)
                if (!res.success) {
                    toast.error(res.error || 'Lỗi hủy phiếu GR')
                    return
                }
                toast.success(`Phiếu ${grNo} đã được hủy bỏ thành công!`)
                await reload()
                if (detailData && detailData.id === id) {
                    setDetailData(null)
                }
            }
        })
    }

    // Export Excel
    const handleExportExcel = async () => {
        setExporting(true)
        try {
            const { dateFrom, dateTo } = datePreset === 'CUSTOM'
                ? { dateFrom: customDateFrom, dateTo: customDateTo }
                : getDatePresetRange(datePreset)

            const res = await exportGoodsReceiptsExcel({
                warehouseId: warehouseFilter || undefined,
                status: statusFilter || undefined,
                dateFrom: dateFrom || undefined,
                dateTo: dateTo || undefined,
            })

            const byteCharacters = atob(res.base64)
            const byteNumbers = new Array(byteCharacters.length)
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i)
            }
            const byteArray = new Uint8Array(byteNumbers)
            const blob = new Blob([byteArray], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })

            const url = window.URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = res.filename
            document.body.appendChild(a)
            a.click()
            window.URL.revokeObjectURL(url)
            document.body.removeChild(a)

            toast.success(`Đã xuất file Excel: ${res.filename}`)
        } catch (err: any) {
            toast.error(`Lỗi xuất Excel: ${err.message}`)
        } finally {
            setExporting(false)
        }
    }

    // Filtered & Sorted Rows
    const filteredRows = useMemo(() => {
        const { dateFrom, dateTo } = datePreset === 'CUSTOM'
            ? { dateFrom: customDateFrom, dateTo: customDateTo }
            : getDatePresetRange(datePreset)

        return rows.filter(r => {
            // Status filter
            if (statusFilter && r.status !== statusFilter) return false

            // Warehouse filter
            if (warehouseFilter && r.warehouseId !== warehouseFilter) return false

            // Search query (GR No, PO No, Warehouse name, ConfirmedBy, Product summary)
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim()
                const matchGR = r.grNo.toLowerCase().includes(q)
                const matchPO = r.poNo.toLowerCase().includes(q)
                const matchWH = r.warehouseName.toLowerCase().includes(q)
                const matchConfirmer = (r.confirmedBy ?? '').toLowerCase().includes(q)
                const matchProducts = (r.productSummary ?? '').toLowerCase().includes(q)
                if (!matchGR && !matchPO && !matchWH && !matchConfirmer && !matchProducts) return false
            }

            // Date Range
            if (dateFrom || dateTo) {
                const rowDate = new Date(r.createdAt).toISOString().split('T')[0]
                if (dateFrom && rowDate < dateFrom) return false
                if (dateTo && rowDate > dateTo) return false
            }

            return true
        }).sort((a, b) => {
            if (sortBy === 'NEWEST') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            if (sortBy === 'OLDEST') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
            if (sortBy === 'QTY_DESC') return b.totalQtyReceived - a.totalQtyReceived
            if (sortBy === 'GR_NO') return a.grNo.localeCompare(b.grNo)
            return 0
        })
    }, [rows, statusFilter, warehouseFilter, searchQuery, datePreset, customDateFrom, customDateTo, sortBy])

    // Metric counts
    const statusCounts = useMemo(() => {
        const counts: Record<string, number> = { ALL: rows.length, DRAFT: 0, CONFIRMED: 0 }
        for (const r of rows) {
            if (r.status in counts) {
                counts[r.status]++
            }
        }
        return counts
    }, [rows])

    const totalBottlesFiltered = useMemo(() => {
        return filteredRows.reduce((sum, r) => sum + r.totalQtyReceived, 0)
    }, [filteredRows])

    const totalCasesFiltered = useMemo(() => {
        return filteredRows.reduce((sum, r) => sum + (r.totalCases || Math.round((r.totalQtyReceived / 6) * 10) / 10), 0)
    }, [filteredRows])

    const inputCls = "px-3 py-2.5 rounded-lg text-base sm:text-sm outline-none transition-all"
    const darkInputStyle = {
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        color: '#0F172A',
    }

    return (
        <div className="space-y-4 pb-6 md:pb-4">
            {/* ── 1. Header with Inline Metrics & Quick Actions (Sales/Procurement Style) ── */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-lg border shadow-sm"
                style={{ background: '#FFFFFF', borderColor: '#E2E8F0' }}>
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-lg flex items-center justify-center font-bold flex-shrink-0 shadow-sm"
                        style={{ background: 'rgba(21,128,61,0.2)', color: '#15803D', border: '1px solid rgba(21,128,61,0.35)' }}>
                        <PackagePlus size={24} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <h2 className="text-lg font-bold" style={{ color: '#0F172A' }}>
                                Phiếu Nhập Kho (Goods Receipt)
                            </h2>
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-mono font-bold whitespace-nowrap shrink-0"
                                style={{ background: 'rgba(8, 145, 178, 0.08)', color: '#0891B2', border: '1px solid rgba(8, 145, 178, 0.25)' }}>
                                {rows.length} phiếu
                            </span>
                        </div>
                        <p className="text-xs mt-0.5" style={{ color: '#475569' }}>
                            Quản lý tiếp nhận hàng hóa thực tế từ Purchase Order vào kho & vị trí
                        </p>

                        {/* Inline Quick Stats Badges */}
                        <div className="flex items-center gap-3 mt-2 flex-wrap text-xs">
                            <span style={{ color: '#64748B' }}>Chỉ số:</span>
                            <span className="font-semibold" style={{ color: '#475569' }}>
                                Tổng GR: <strong className="font-mono" style={{ color: '#0F172A' }}>{rows.length}</strong>
                            </span>
                            <span style={{ color: '#E2E8F0' }}>·</span>
                            <span className="font-semibold" style={{ color: '#B45309' }}>
                                Chờ xác nhận: <strong className="font-mono">{statusCounts.DRAFT ?? 0}</strong>
                            </span>
                            <span style={{ color: '#E2E8F0' }}>·</span>
                            <span className="font-semibold" style={{ color: '#15803D' }}>
                                Đã nhập kho: <strong className="font-mono">{statusCounts.CONFIRMED ?? 0}</strong>
                            </span>
                            <span style={{ color: '#E2E8F0' }}>·</span>
                            <span className="font-semibold" style={{ color: '#1D4ED8' }}>
                                Tổng nhận: <strong className="font-mono text-emerald-700">
                                    {Math.round(rows.reduce((s, r) => s + (r.totalCases || r.totalQtyReceived / 6), 0) * 10) / 10} thùng
                                </strong> ({rows.reduce((s, r) => s + r.totalQtyReceived, 0).toLocaleString('vi-VN')} chai)
                            </span>
                        </div>
                    </div>
                </div>

                {/* Header Action Buttons */}
                <div className="flex items-center gap-2 self-start lg:self-center flex-wrap">
                    <button
                        onClick={() => setShowStats(!showStats)}
                        className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer hover:bg-slate-50"
                        style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', color: '#475569' }}
                        title={showStats ? "Ẩn chỉ số thống kê" : "Hiện chỉ số thống kê"}
                    >
                        {showStats ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        <span className="hidden sm:inline">Chỉ số</span>
                    </button>

                    <button
                        onClick={reload}
                        disabled={loading}
                        className="flex items-center justify-center p-2 rounded-lg text-xs font-semibold transition-all cursor-pointer hover:bg-slate-50"
                        style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', color: '#475569' }}
                        title="Làm mới dữ liệu"
                    >
                        <RefreshCw size={14} className={loading ? "animate-spin text-emerald-700" : ""} />
                    </button>

                    <button
                        onClick={handleExportExcel}
                        disabled={exporting || rows.length === 0}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 hover:bg-slate-50"
                        style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', color: '#0891B2' }}
                    >
                        {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                        <span>Xuất Excel</span>
                    </button>

                    {canManageGR && (
                        <button
                            onClick={() => setCreateOpen(true)}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-bold text-xs transition-all shadow-sm cursor-pointer hover:opacity-90 active:scale-95"
                            style={{ background: '#15803D', color: '#FFFFFF' }}
                        >
                            <Plus size={15} />
                            <span>Tạo Phiếu GR</span>
                        </button>
                    )}
                </div>
            </div>

            {/* ── 2. Collapsible Stat Cards (Matching SalesClient) ── */}
            {showStats && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <GRStatCard
                        label="Tổng Phiếu GR"
                        value={filteredRows.length}
                        sub={`Trong bộ lọc hiện tại`}
                        accent="#0E7490"
                    />
                    <GRStatCard
                        label="Chờ Xác Nhận (Nháp)"
                        value={filteredRows.filter(r => r.status === 'DRAFT').length}
                        sub="Chưa cập nhật tồn kho"
                        accent="#B45309"
                    />
                    <GRStatCard
                        label="Đã Nhập Kho Thực Tế"
                        value={filteredRows.filter(r => r.status === 'CONFIRMED').length}
                        sub="Tồn kho đã ghi nhận"
                        accent="#15803D"
                    />
                    <GRStatCard
                        label="Tổng Thùng / Chai Nhận"
                        value={`${Math.round(totalCasesFiltered * 10) / 10} thùng`}
                        sub={`${totalBottlesFiltered.toLocaleString('vi-VN')} chai thực nhận`}
                        accent="#1D4ED8"
                    />
                </div>
            )}

            {/* ── 3. Single-Row MISA Filter & Preset Toolbar ── */}
            <div className="p-4 rounded-lg border space-y-3"
                style={{ background: '#FFFFFF', borderColor: '#E2E8F0' }}>
                {/* Filter Tabs */}
                <div className="border-b pb-3" style={{ borderColor: '#E2E8F0' }}>
                    <FilterTabs active={statusFilter} counts={statusCounts} onChange={setStatusFilter} />
                </div>

                {/* Search + Dropdowns + Date Presets Toolbar */}
                <div className="flex flex-wrap items-center gap-2.5">
                    {/* Search Input */}
                    <div className="relative flex-1 w-full sm:w-auto sm:min-w-[220px]">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#64748B' }} />
                        <input
                            type="text"
                            placeholder="Tìm số GR, số PO, mã SKU, tên SP, kho nhận..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className={`${inputCls} w-full pl-9 pr-8`}
                            style={darkInputStyle}
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-600 hover:text-slate-900"
                            >
                                <X size={12} />
                            </button>
                        )}
                    </div>

                    {/* Warehouse Filter */}
                    <div className="min-w-[160px]">
                        <select
                            value={warehouseFilter}
                            onChange={e => setWarehouseFilter(e.target.value)}
                            className={inputCls}
                            style={darkInputStyle}
                        >
                            <option value="">— Tất cả các kho —</option>
                            {warehouses.map(w => (
                                <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* MISA Date Preset Selector */}
                    <div className="min-w-[150px]">
                        <select
                            value={datePreset}
                            onChange={e => setDatePreset(e.target.value as DatePresetKey)}
                            className={inputCls}
                            style={darkInputStyle}
                        >
                            {DATE_PRESET_OPTIONS.map(p => (
                                <option key={p.key} value={p.key}>{p.label}</option>
                            ))}
                        </select>
                    </div>

                    {/* Custom Date Pickers when CUSTOM is selected */}
                    {datePreset === 'CUSTOM' && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <input
                                type="date"
                                value={customDateFrom}
                                onChange={e => setCustomDateFrom(e.target.value)}
                                className={inputCls}
                                style={darkInputStyle}
                                placeholder="Từ ngày"
                            />
                            <span style={{ color: '#64748B' }}>→</span>
                            <input
                                type="date"
                                value={customDateTo}
                                onChange={e => setCustomDateTo(e.target.value)}
                                className={inputCls}
                                style={darkInputStyle}
                                placeholder="Đến ngày"
                            />
                        </div>
                    )}

                    {/* Sort Selector */}
                    <div className="min-w-[140px]">
                        <select
                            value={sortBy}
                            onChange={e => setSortBy(e.target.value as any)}
                            className={inputCls}
                            style={darkInputStyle}
                        >
                            <option value="NEWEST">Mới nhất trước</option>
                            <option value="OLDEST">Cũ nhất trước</option>
                            <option value="QTY_DESC">SL nhận giảm dần</option>
                            <option value="GR_NO">Mã GR (A-Z)</option>
                        </select>
                    </div>

                    {/* Reset Filters button if any active */}
                    {(statusFilter || warehouseFilter || searchQuery || datePreset !== 'ALL') && (
                        <button
                            onClick={() => {
                                setStatusFilter('')
                                setWarehouseFilter('')
                                setSearchQuery('')
                                setDatePreset('ALL')
                                setCustomDateFrom('')
                                setCustomDateTo('')
                            }}
                            className="px-2.5 py-2 text-xs font-semibold rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition-all cursor-pointer"
                        >
                            Xóa lọc
                        </button>
                    )}
                </div>
            </div>

            {/* ── 4. Desktop Table View (Sales/Procurement Matching Style) ── */}
            <div className="rounded-lg overflow-x-hidden hidden md:block border shadow-sm"
                style={{ background: '#FFFFFF', borderColor: '#E2E8F0' }}>
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr style={{ background: '#FFFFFF', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                            <th className="px-2.5 py-2.5 text-[11px] uppercase tracking-wider font-bold">Số Phiếu GR</th>
                            <th className="px-2.5 py-2.5 text-[11px] uppercase tracking-wider font-bold">Đơn Mua (PO)</th>
                            <th className="px-2.5 py-2.5 text-[11px] uppercase tracking-wider font-bold">Kho Tiếp Nhận</th>
                            <th className="px-2.5 py-2.5 text-[11px] uppercase tracking-wider font-bold">Số Mặt Hàng</th>
                            <th className="px-2.5 py-2.5 text-[11px] uppercase tracking-wider font-bold">Tổng SL Nhận</th>
                            <th className="px-2.5 py-2.5 text-[11px] uppercase tracking-wider font-bold">Trạng Thái</th>
                            <th className="px-2.5 py-2.5 text-[11px] uppercase tracking-wider font-bold">Người Xác Nhận</th>
                            <th className="px-2.5 py-2.5 text-[11px] uppercase tracking-wider font-bold">Ngày Tạo</th>
                            <th className="px-2.5 py-2.5 text-[11px] uppercase tracking-wider font-bold text-right">Thao Tác</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: '#E2E8F0' }}>
                        {loading ? (
                            <tr>
                                <td colSpan={9} className="text-center py-16">
                                    <div className="flex flex-col items-center justify-center gap-2">
                                        <Loader2 size={24} className="animate-spin text-emerald-700" />
                                        <span className="text-xs" style={{ color: '#475569' }}>Đang tải danh sách phiếu nhập kho...</span>
                                    </div>
                                </td>
                            </tr>
                        ) : filteredRows.length === 0 ? (
                            <tr>
                                <td colSpan={9} className="text-center py-16 text-xs" style={{ color: '#64748B' }}>
                                    <Package size={32} className="mx-auto mb-2 opacity-30" />
                                    Không tìm thấy phiếu nhập kho nào phù hợp với bộ lọc
                                </td>
                            </tr>
                        ) : (
                            filteredRows.map(gr => {
                                const st = GR_STATUS[gr.status] ?? GR_STATUS.DRAFT
                                const StatusIcon = st.icon
                                const cases = gr.totalCases ?? (Math.round((gr.totalQtyReceived / 6) * 10) / 10)
                                return (
                                    <tr
                                        key={gr.id}
                                        onClick={() => openDetail(gr.id)}
                                        className="transition-colors cursor-pointer hover:bg-white/60"
                                        style={{ borderBottom: '1px solid #E2E8F0' }}
                                    >
                                        {/* GR No */}
                                        <td className="px-2.5 py-2.5">
                                            <span
                                                className="text-xs font-bold font-mono px-2.5 py-1 rounded-md inline-block shadow-2xs"
                                                style={{
                                                    background: 'rgba(8, 145, 178, 0.08)',
                                                    color: '#0891B2',
                                                    border: '1px solid rgba(8, 145, 178, 0.25)',
                                                }}
                                            >
                                                {gr.grNo}
                                            </span>
                                        </td>

                                        {/* PO No */}
                                        <td className="px-2.5 py-2.5">
                                            <span
                                                className="text-xs font-mono font-bold px-2 py-0.5 rounded inline-block"
                                                style={{
                                                    background: 'rgba(180,83,9,0.12)',
                                                    color: '#B45309',
                                                    border: '1px solid rgba(180,83,9,0.25)',
                                                }}
                                            >
                                                {gr.poNo}
                                            </span>
                                        </td>

                                        {/* Warehouse */}
                                        <td className="px-2.5 py-2.5 text-xs font-medium" style={{ color: '#0F172A' }}>
                                            <div className="flex items-center gap-1.5">
                                                <MapPin size={13} style={{ color: '#1D4ED8' }} />
                                                <span>{gr.warehouseName}</span>
                                            </div>
                                        </td>

                                        {/* SKU count */}
                                        <td className="px-2.5 py-2.5 text-xs font-medium" style={{ color: '#475569' }}>
                                            {gr.lineCount} sản phẩm
                                        </td>

                                        {/* Total Qty (Cases + Bottles) */}
                                        <td className="px-2.5 py-2.5 text-xs font-medium">
                                            <div className="flex items-baseline gap-1.5">
                                                <strong className="font-mono text-sm" style={{ color: '#0891B2' }}>
                                                    {cases} thùng
                                                </strong>
                                                <span className="text-[11px] font-mono" style={{ color: '#475569' }}>
                                                    ({gr.totalQtyReceived.toLocaleString('vi-VN')} chai)
                                                </span>
                                            </div>
                                        </td>

                                        {/* Status */}
                                        <td className="px-2.5 py-2.5">
                                            <span
                                                className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border"
                                                style={{ color: st.color, background: st.bg, borderColor: st.border }}
                                            >
                                                <StatusIcon size={12} />
                                                {st.label}
                                            </span>
                                        </td>

                                        {/* Confirmer & ConfirmedAt */}
                                        <td className="px-2.5 py-2.5 text-xs" style={{ color: '#475569' }}>
                                            {gr.confirmedBy ? (
                                                <div>
                                                    <p className="font-semibold" style={{ color: '#0F172A' }}>{gr.confirmedBy}</p>
                                                    <p className="text-[10px]" style={{ color: '#64748B' }}>
                                                        {gr.confirmedAt ? formatDateTime(gr.confirmedAt) : ''}
                                                    </p>
                                                </div>
                                            ) : (
                                                <span style={{ color: '#64748B' }}>—</span>
                                            )}
                                        </td>

                                        {/* CreatedAt */}
                                        <td className="px-2.5 py-2.5 text-xs" style={{ color: '#475569' }}>
                                            {formatDate(gr.createdAt)}
                                        </td>

                                        {/* Actions */}
                                        <td className="px-2.5 py-2.5 text-right">
                                            <div className="flex items-center justify-end gap-1.5" onClick={e => e.stopPropagation()}>
                                                <button
                                                    onClick={() => openDetail(gr.id)}
                                                    className="p-1.5 rounded-lg transition-all cursor-pointer hover:bg-white"
                                                    style={{ color: '#0891B2', border: '1px solid #E2E8F0' }}
                                                    title="Xem chi tiết phiếu nhập kho"
                                                >
                                                    <Eye size={14} />
                                                </button>

                                                {canManageGR && gr.status === 'DRAFT' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleConfirm(gr.id, gr.grNo)}
                                                            className="px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer shadow-xs"
                                                            style={{ background: '#15803D', color: '#FFFFFF' }}
                                                            title="Xác nhận nhập kho ngay"
                                                        >
                                                            Xác Nhận
                                                        </button>
                                                        <button
                                                            onClick={() => handleCancel(gr.id, gr.grNo)}
                                                            className="px-2 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer hover:bg-rose-950/40 text-rose-700 border border-rose-800/40"
                                                            title="Hủy phiếu tạm và xóa lô nháp"
                                                        >
                                                            Hủy
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })
                        )}
                    </tbody>
                </table>

                {/* Table Summary Footer */}
                {!loading && filteredRows.length > 0 && (
                    <div className="flex items-center justify-between px-4 py-3 text-xs border-t"
                        style={{ background: '#FFFFFF', borderColor: '#E2E8F0', color: '#475569' }}>
                        <span>
                            Hiển thị <strong style={{ color: '#0F172A' }}>{filteredRows.length}</strong> / {rows.length} phiếu nhập kho
                        </span>
                        <div className="flex items-center gap-4">
                            <span>
                                Tổng SL thực nhận: <strong className="font-mono text-sm" style={{ color: '#0891B2' }}>{Math.round(totalCasesFiltered * 10) / 10} thùng</strong> <span style={{ color: '#475569' }}>({totalBottlesFiltered.toLocaleString('vi-VN')} chai)</span>
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* ── 5. Mobile Cards View (Responsive) ── */}
            <div className="block md:hidden space-y-2.5">
                {loading ? (
                    <div className="text-center py-12">
                        <Loader2 size={24} className="animate-spin inline text-emerald-700" />
                    </div>
                ) : filteredRows.length === 0 ? (
                    <div className="text-center py-12 text-xs rounded-lg border p-4"
                        style={{ background: '#FFFFFF', borderColor: '#E2E8F0', color: '#64748B' }}>
                        Không có phiếu nhập kho nào
                    </div>
                ) : (
                    filteredRows.map(gr => {
                        const st = GR_STATUS[gr.status] ?? GR_STATUS.DRAFT
                        const StatusIcon = st.icon
                        const cases = gr.totalCases ?? (Math.round((gr.totalQtyReceived / 6) * 10) / 10)
                        return (
                            <div
                                key={gr.id}
                                onClick={() => openDetail(gr.id)}
                                className="p-4 rounded-lg space-y-2.5 cursor-pointer transition-all active:scale-[0.99] border shadow-sm"
                                style={{ background: '#FFFFFF', borderColor: '#E2E8F0' }}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span
                                        className="text-xs font-bold font-mono px-2 py-0.5 rounded"
                                        style={{ background: 'rgba(8, 145, 178, 0.08)', color: '#0891B2', border: '1px solid rgba(8, 145, 178, 0.25)' }}
                                    >
                                        GR: {gr.grNo}
                                    </span>
                                    <span
                                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border"
                                        style={{ color: st.color, background: st.bg, borderColor: st.border }}
                                    >
                                        <StatusIcon size={10} />
                                        {st.label}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between text-xs">
                                    <span style={{ color: '#475569' }}>
                                        PO: <strong className="font-mono" style={{ color: '#B45309' }}>{gr.poNo}</strong>
                                    </span>
                                    <span className="font-medium" style={{ color: '#0F172A' }}>
                                        Kho: {gr.warehouseName}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between pt-2 text-xs border-t"
                                    style={{ borderColor: '#E2E8F0' }}>
                                    <span style={{ color: '#475569' }}>
                                        {gr.lineCount} sản phẩm · <strong className="font-mono text-emerald-700">{cases} thùng</strong> ({gr.totalQtyReceived.toLocaleString('vi-VN')} chai)
                                    </span>
                                    <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                                        <button
                                            onClick={() => openDetail(gr.id)}
                                            className="px-2.5 py-1 text-xs font-bold rounded-lg"
                                            style={{ background: '#FFFFFF', color: '#0891B2', border: '1px solid #E2E8F0' }}
                                        >
                                            Chi Tiết
                                        </button>
                                        {canManageGR && gr.status === 'DRAFT' && (
                                            <button
                                                onClick={() => handleConfirm(gr.id, gr.grNo)}
                                                className="px-2.5 py-1 text-xs font-bold rounded-lg"
                                                style={{ background: '#15803D', color: '#FFFFFF' }}
                                            >
                                                Xác Nhận
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    })
                )}
            </div>

            {/* ── 6. Detail Slide-over Drawer (Matching Sales/Procurement) ── */}
            {(detailData || detailLoading) && (
                <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[2px] transition-opacity animate-in fade-in duration-200">
                    <div className="w-full sm:w-[780px] max-w-full h-full overflow-y-auto border-l border-slate-200 bg-white shadow-2xl flex flex-col">
                        {/* Drawer Header */}
                        <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-slate-50/50 flex-shrink-0">
                            <div>
                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <h3 className="text-base font-bold text-slate-900">
                                        Phiếu Nhập Kho {detailData?.grNo ?? '...'}
                                    </h3>
                                    {detailData && (
                                        <span
                                            className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border"
                                            style={{
                                                color: (GR_STATUS[detailData.status] ?? GR_STATUS.DRAFT).color,
                                                background: (GR_STATUS[detailData.status] ?? GR_STATUS.DRAFT).bg,
                                                borderColor: (GR_STATUS[detailData.status] ?? GR_STATUS.DRAFT).border,
                                            }}
                                        >
                                            {(GR_STATUS[detailData.status] ?? GR_STATUS.DRAFT).label}
                                        </span>
                                    )}
                                </div>
                                {detailData && (
                                    <p className="text-xs mt-1" style={{ color: '#475569' }}>
                                        Đơn Mua: <strong className="font-mono text-[#B45309]">{detailData.poNo}</strong> · NCC: <strong className="text-slate-900">{detailData.supplierName}</strong>
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                {canManageGR && detailData && detailData.status === 'DRAFT' && (
                                    <>
                                        <button
                                            onClick={() => handleConfirm(detailData.id, detailData.grNo)}
                                            className="px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer shadow-xs"
                                            style={{ background: '#15803D', color: '#FFFFFF' }}
                                        >
                                            Xác Nhận GR
                                        </button>
                                        <button
                                            onClick={() => handleCancel(detailData.id, detailData.grNo)}
                                            className="px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer hover:bg-rose-950/40 text-rose-700 border border-rose-800/40"
                                        >
                                            Hủy Phiếu
                                        </button>
                                    </>
                                )}
                                <button
                                    onClick={() => setDetailData(null)}
                                    className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white cursor-pointer"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        {/* Drawer Body */}
                        {detailLoading ? (
                            <div className="flex flex-col items-center justify-center py-24 flex-1">
                                <Loader2 size={32} className="animate-spin text-emerald-700" />
                                <p className="text-xs mt-2" style={{ color: '#475569' }}>Đang nạp chi tiết phiếu nhập kho...</p>
                            </div>
                        ) : detailData && (
                            <div className="p-5 space-y-5 flex-1 overflow-y-auto">
                                {/* Info Cards 4-grid */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    <div className="p-3 rounded-lg border" style={{ background: '#FFFFFF', borderColor: '#E2E8F0' }}>
                                        <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: '#64748B' }}>Kho Nhận</p>
                                        <p className="text-xs font-bold mt-1 truncate" style={{ color: '#0F172A' }}>{detailData.warehouseName}</p>
                                    </div>
                                    <div className="p-3 rounded-lg border" style={{ background: '#FFFFFF', borderColor: '#E2E8F0' }}>
                                        <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: '#64748B' }}>Ngày Lập</p>
                                        <p className="text-xs font-bold mt-1 font-mono" style={{ color: '#0F172A' }}>{formatDate(detailData.createdAt)}</p>
                                    </div>
                                    <div className="p-3 rounded-lg border" style={{ background: '#FFFFFF', borderColor: '#E2E8F0' }}>
                                        <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: '#64748B' }}>Người Xác Nhận</p>
                                        <p className="text-xs font-bold mt-1 truncate" style={{ color: '#0F172A' }}>{detailData.confirmedBy ?? 'Chưa xác nhận'}</p>
                                    </div>
                                    <div className="p-3 rounded-lg border" style={{ background: '#FFFFFF', borderColor: '#E2E8F0' }}>
                                        <div className="flex items-center justify-between gap-1">
                                            <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: '#64748B' }}>Ngày Nhập Kho</p>
                                            {canManageGR && detailData.status !== 'CANCELLED' && !editingDate && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const rawDate = detailData.confirmedAt || detailData.createdAt
                                                        setNewReceiptDate(rawDate ? new Date(rawDate).toISOString().slice(0, 10) : '')
                                                        setEditingDate(true)
                                                    }}
                                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-700 hover:text-cyan-900 cursor-pointer"
                                                >
                                                    <Pencil size={10} /> Sửa
                                                </button>
                                            )}
                                        </div>
                                        {editingDate ? (
                                            <div className="mt-1.5 space-y-1.5">
                                                <input
                                                    type="date"
                                                    value={newReceiptDate}
                                                    onChange={e => setNewReceiptDate(e.target.value)}
                                                    className="w-full px-2 py-1 text-xs font-mono rounded border border-slate-300 outline-none focus:border-cyan-600"
                                                />
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        disabled={savingDate || !newReceiptDate}
                                                        onClick={handleSaveReceiptDate}
                                                        className="px-2 py-0.5 text-[10px] font-bold rounded bg-cyan-700 text-white hover:bg-cyan-800 disabled:opacity-50 cursor-pointer"
                                                    >
                                                        {savingDate ? 'Đang lưu...' : 'Lưu'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={savingDate}
                                                        onClick={() => setEditingDate(false)}
                                                        className="px-2 py-0.5 text-[10px] font-bold rounded border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                                                    >
                                                        Hủy
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <p className="text-xs font-bold mt-1 font-mono" style={{ color: '#0F172A' }}>
                                                {detailData.confirmedAt ? formatDate(detailData.confirmedAt) : formatDate(detailData.createdAt)}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Step Workflow Indicator */}
                                <div className="p-3.5 rounded-lg border" style={{ background: '#FFFFFF', borderColor: '#E2E8F0' }}>
                                    <p className="text-[10px] uppercase font-bold tracking-wider mb-2.5" style={{ color: '#475569' }}>
                                        Tiến Trình Nhập Kho
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center text-xs">
                                        <div className="p-2 rounded-lg" style={{ background: 'rgba(21,128,61,0.15)', color: '#15803D', border: '1px solid rgba(21,128,61,0.3)' }}>
                                            <p className="font-bold">1. Tạo GR</p>
                                            <p className="text-[10px] opacity-80">{formatDate(detailData.createdAt)}</p>
                                        </div>
                                        <div className="p-2 rounded-lg" style={{ background: 'rgba(21,128,61,0.15)', color: '#15803D', border: '1px solid rgba(21,128,61,0.3)' }}>
                                            <p className="font-bold">2. Kiểm Đếm & Vị Trí</p>
                                            <p className="text-[10px] opacity-80">{detailData.lines.length} mặt hàng</p>
                                        </div>
                                        <div
                                            className="p-2 rounded-lg"
                                            style={detailData.status === 'CONFIRMED' ? {
                                                background: 'rgba(21,128,61,0.15)',
                                                color: '#15803D',
                                                border: '1px solid rgba(21,128,61,0.3)',
                                            } : {
                                                background: 'rgba(180,83,9,0.12)',
                                                color: '#B45309',
                                                border: '1px solid rgba(180,83,9,0.25)',
                                            }}
                                        >
                                            <p className="font-bold">3. Nhập Tồn Kho</p>
                                            <p className="text-[10px] opacity-80">
                                                {detailData.status === 'CONFIRMED' ? 'Đã cập nhật tồn' : 'Chờ xác nhận'}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Detail Lines Table */}
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: '#0891B2' }}>
                                            Chi Tiết Sản Phẩm Nhập Kho ({detailData.lines.length} dòng)
                                        </h4>
                                        <span className="text-xs" style={{ color: '#475569' }}>
                                            Tổng nhận: <strong className="font-mono text-emerald-700" style={{ color: '#0891B2' }}>
                                                {Math.round(detailData.lines.reduce((s, l) => s + (l.casesReceived || (l.qtyReceived / (l.unitsPerCase || 6))), 0) * 10) / 10} thùng
                                            </strong> ({detailData.lines.reduce((s, l) => s + l.qtyReceived, 0).toLocaleString('vi-VN')} chai)
                                        </span>
                                    </div>

                                    {/* Mobile Product Cards (< 768px) */}
                                    <div className="block md:hidden space-y-2.5">
                                        {detailData.lines.map(l => (
                                            <div key={l.id} className="p-3.5 rounded-lg space-y-2 border border-slate-200 bg-white shadow-2xs">
                                                <div className="flex items-center justify-between gap-1.5">
                                                    <span className="inline-block font-mono text-xs font-bold px-2 py-0.5 rounded bg-cyan-50 text-cyan-800 border border-cyan-200 whitespace-nowrap shrink-0">
                                                        {l.skuCode}
                                                    </span>
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="inline-block text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap shrink-0">
                                                            {l.vintage ? l.vintage : 'NV'}
                                                        </span>
                                                        {l.variance !== 0 && (
                                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                                                l.variance > 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                                                            }`}>
                                                                {l.variance > 0 ? `+${l.variance}` : l.variance} lệch
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                <p className="text-xs font-bold text-slate-900 leading-snug">
                                                    {l.productName}
                                                </p>

                                                <div className="flex items-center justify-between text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200">
                                                    <span>Vị trí: <strong className="font-semibold text-slate-800">{formatFriendlyLocationName({ locationCode: l.locationCode })}</strong></span>
                                                    <span>Quy cách: <strong className="font-mono text-slate-800">{l.unitsPerCase || 6} chai/thg</strong></span>
                                                </div>

                                                <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                                                    <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 text-center">
                                                        <span className="text-[10px] uppercase font-bold text-slate-500 block">Dự kiến PO</span>
                                                        <strong className="font-mono text-slate-700">
                                                            {l.casesExpected ?? Math.round((l.qtyExpected / (l.unitsPerCase || 6)) * 10) / 10} thg
                                                        </strong>
                                                        <span className="text-[10px] text-slate-500 block">({l.qtyExpected} chai)</span>
                                                    </div>
                                                    <div className="bg-emerald-50 p-2 rounded-lg border border-emerald-200 text-center">
                                                        <span className="text-[10px] uppercase font-bold text-emerald-700 block">Thực nhận</span>
                                                        <strong className="font-mono text-emerald-800 font-extrabold">
                                                            {l.casesReceived ?? Math.round((l.qtyReceived / (l.unitsPerCase || 6)) * 10) / 10} thg
                                                        </strong>
                                                        <span className="text-[10px] text-emerald-700 block">({l.qtyReceived} chai)</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Desktop Table View (>= 768px) */}
                                    <div className="hidden md:block rounded-lg overflow-hidden border shadow-sm"
                                        style={{ background: '#FFFFFF', borderColor: '#E2E8F0' }}>
                                        <div className="overflow-x-hidden">
                                            <table className="w-full text-left border-collapse text-xs">
                                                <thead>
                                                    <tr style={{ background: '#FFFFFF', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                                                        <th className="px-3 py-2.5 text-[10px] uppercase tracking-wider font-bold">Mã SKU</th>
                                                        <th className="px-3 py-2.5 text-[10px] uppercase tracking-wider font-bold">Tên Sản Phẩm</th>
                                                        <th className="px-3 py-2.5 text-[10px] uppercase tracking-wider font-bold">Quy Cách</th>
                                                        <th className="px-3 py-2.5 text-[10px] uppercase tracking-wider font-bold">Niên Vụ</th>
                                                                                                                <th className="px-3 py-2.5 text-[10px] uppercase tracking-wider font-bold">Vị Trí</th>
                                                        <th className="px-3 py-2.5 text-[10px] uppercase tracking-wider font-bold text-right">Dự Kiến (PO)</th>
                                                        <th className="px-3 py-2.5 text-[10px] uppercase tracking-wider font-bold text-right">Thực Nhận</th>
                                                        <th className="px-3 py-2.5 text-[10px] uppercase tracking-wider font-bold text-right">Chênh Lệch</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y" style={{ borderColor: '#E2E8F0' }}>
                                                    {detailData.lines.map(l => (
                                                        <tr key={l.id} className="hover:bg-white/50">
                                                            <td className="px-3 py-2.5 font-bold font-mono" style={{ color: '#0891B2' }}>
                                                                {l.skuCode}
                                                            </td>
                                                            <td className="px-3 py-2.5 font-medium" style={{ color: '#0F172A' }}>
                                                                {l.productName}
                                                            </td>
                                                            <td className="px-3 py-2.5 font-mono text-[11px]" style={{ color: '#475569' }}>
                                                                {l.unitsPerCase || 6} chai/thùng
                                                            </td>
                                                            <td className="px-3 py-2.5 font-mono font-bold" style={{ color: '#B45309' }}>
                                                                {l.vintage ? l.vintage : <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap shrink-0">NV</span>}
                                                            </td>
                                                            
                                                            <td className="px-3 py-2.5 font-mono font-medium" style={{ color: '#1D4ED8' }}>
                                                                {formatFriendlyLocationName({ locationCode: l.locationCode })}
                                                            </td>
                                                            <td className="px-3 py-2.5 font-mono text-right" style={{ color: '#475569' }}>
                                                                <div>
                                                                    <strong>{l.casesExpected ?? Math.round((l.qtyExpected / (l.unitsPerCase || 6)) * 10) / 10} thg</strong>
                                                                    <p className="text-[10px] opacity-75">{l.qtyExpected} chai</p>
                                                                </div>
                                                            </td>
                                                            <td className="px-3 py-2.5 font-mono text-right" style={{ color: '#15803D' }}>
                                                                <div>
                                                                    <strong>{l.casesReceived ?? Math.round((l.qtyReceived / (l.unitsPerCase || 6)) * 10) / 10} thg</strong>
                                                                    <p className="text-[10px] opacity-75">{l.qtyReceived} chai</p>
                                                                </div>
                                                            </td>
                                                            <td className="px-3 py-2.5 font-mono font-bold text-right"
                                                                style={{
                                                                    color: l.variance > 0 ? '#15803D' : (l.variance < 0 ? '#B91C1C' : '#475569')
                                                                }}>
                                                                {l.variance === 0 ? '—' : (
                                                                    <div>
                                                                        <span>{l.casesVariance > 0 ? `+${l.casesVariance}` : l.casesVariance} thg</span>
                                                                        <p className="text-[10px]">{l.variance > 0 ? `+${l.variance}` : l.variance} chai</p>
                                                                    </div>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ── 7. Create GR Drawer (Matching Sales/Procurement Drawer Style) ── */}
            {createOpen && (
                <CreateGRDrawer
                    warehouses={warehouses}
                    onClose={() => setCreateOpen(false)}
                    onCreated={() => {
                        setCreateOpen(false)
                        reload()
                    }}
                />
            )}

            {confirmDialog}
        </div>
    )
}

// ═══════════════════════════════════════════════════
// CREATE GR DRAWER (Dark Theme & Live Dropdowns + Cases)
// ═══════════════════════════════════════════════════
function CreateGRDrawer({ warehouses, onClose, onCreated }: {
    warehouses: { id: string; code: string; name: string }[]
    onClose: () => void
    onCreated: () => void
}) {
    const [pos, setPOs] = useState<POOption[]>([])
    const [loadingPOs, setLoadingPOs] = useState(true)
    const [selectedPO, setSelectedPO] = useState<POOption | null>(null)
    const [poSearch, setPoSearch] = useState('')
    const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id || '')
    const [receivedDate, setReceivedDate] = useState(() => new Date().toISOString().slice(0, 10))
    const [locations, setLocations] = useState<{ id: string; locationCode: string; zone: string; rack?: string | null; bin?: string | null }[]>([])
    const [loadingLocations, setLoadingLocations] = useState(false)
    const [lines, setLines] = useState<{
        poLineId: string
        productId: string
        unitsPerCase: number
        qtyReceived: number
        casesReceived: number
        locationId: string
        vintage: string
    }[]>([])
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        let active = true
        setLoadingPOs(true)
        getPOsForReceiving()
            .then(data => {
                if (active) setPOs(data as any)
            })
            .catch(err => {
                console.error('Lỗi khi lấy danh sách PO chờ nhập:', err)
                if (active) toast.error('Không thể tải danh sách PO chờ nhập kho')
            })
            .finally(() => {
                if (active) setLoadingPOs(false)
            })
        return () => { active = false }
    }, [])

    // Fetch locations when warehouse changes
    useEffect(() => {
        if (!warehouseId) {
            setLocations([])
            return
        }
        setLoadingLocations(true)
        getLocations(warehouseId).then(locs => {
            setLocations(locs)
            const validIds = new Set(locs.map(loc => loc.id))
            const fallbackId = locs[0]?.id || ''
            setLines(prev => prev.map(l => ({
                ...l,
                locationId: l.locationId && validIds.has(l.locationId) ? l.locationId : fallbackId,
            })))
        }).catch(err => {
            console.error('Lỗi khi lấy vị trí kho:', err)
        }).finally(() => {
            setLoadingLocations(false)
        })
    }, [warehouseId])

    const selectPO = (poId: string) => {
        const po = pos.find(p => p.id === poId) || null
        setSelectedPO(po)
        if (po) {
            setLines(po.lines.map(l => {
                const u = l.unitsPerCase || 6
                return {
                    poLineId: l.id,
                    productId: l.productId,
                    unitsPerCase: u,
                    qtyReceived: l.qtyOrdered,
                    casesReceived: l.casesOrdered ?? Math.round((l.qtyOrdered / u) * 10) / 10,
                    locationId: locations.length > 0 ? locations[0].id : '',
                    vintage: '',
                }
            }))
        }
    }

    const filteredPOs = useMemo(() => {
        if (!poSearch.trim()) return pos
        const q = poSearch.toLowerCase()
        return pos.filter(p => p.poNo.toLowerCase().includes(q) || p.supplierName.toLowerCase().includes(q))
    }, [pos, poSearch])

    const handleSave = async (autoConfirm = false) => {
        if (!selectedPO || !warehouseId) return toast.error('Vui lòng chọn PO và kho nhận')
        const validLines = lines.filter(l => l.qtyReceived > 0 && l.locationId)
        if (validLines.length === 0) return toast.error('Vui lòng nhập số lượng nhận (> 0) và chọn vị trí kho cho các sản phẩm')

        setSaving(true)
        try {
            await toast.promise(
                createGoodsReceipt({
                    poId: selectedPO.id,
                    warehouseId,
                    autoConfirm,
                    receivedDate,
                    lines: validLines.map(l => ({
                        poLineId: l.poLineId,
                        productId: l.productId,
                        qtyReceived: l.qtyReceived,
                        locationId: l.locationId,
                        vintage: l.vintage?.trim() ? (isNaN(Number(l.vintage.trim())) ? l.vintage.trim() : Number(l.vintage.trim())) : null,
                    }))
                }).then(async (res) => {
                    if (!res.success) throw new Error(res.error || 'Lỗi tạo phiếu nhập kho')
                    onCreated()
                    return res
                }),
                {
                    loading: autoConfirm ? 'Đang tạo & xác nhận nhập kho (cập nhật tồn)...' : 'Đang tạo phiếu nhập kho nháp...',
                    success: autoConfirm ? 'Đã nhập kho thành công — Tồn kho thực tế đã được cập nhật!' : 'Đã lưu phiếu nhập kho (Nháp)! Hãy bấm "Xác Nhận" để ghi nhận tồn.',
                    error: (err: Error) => `Lỗi: ${err.message}`
                }
            )
        } finally {
            setSaving(false)
        }
    }

    const inputCls = "w-full px-3 py-2.5 rounded-lg text-base sm:text-sm outline-none transition-all"
    const darkInputStyle = {
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        color: '#0F172A',
    }

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[2px] transition-opacity animate-in fade-in duration-200">
            <div className="w-full sm:w-[740px] max-w-full h-full overflow-hidden border-l border-slate-200 bg-white shadow-2xl flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex-shrink-0">
                    <div>
                        <h3 className="text-base font-bold text-slate-900">
                            Tạo Phiếu Nhập Kho (Goods Receipt)
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Nhập hàng từ đơn mua PO đã duyệt vào vị trí kho thực tế
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-4 sm:p-5 space-y-4 flex-1 overflow-y-auto pb-28 sm:pb-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        {/* PO Selector */}
                        <div>
                            <label className="block text-xs font-bold mb-1.5" style={{ color: '#0F172A' }}>
                                Đơn Mua Hàng (Purchase Order) *
                            </label>
                            <select
                                value={selectedPO?.id ?? ''}
                                onChange={e => selectPO(e.target.value)}
                                className={inputCls}
                                style={darkInputStyle}
                            >
                                <option value="">— Chọn đơn PO —</option>
                                {filteredPOs.map(p => (
                                    <option key={p.id} value={p.id}>{p.poNo} — {p.supplierName} ({p.lines.length} SP)</option>
                                ))}
                            </select>
                        </div>

                        {/* Warehouse Selector */}
                        <div>
                            <label className="block text-xs font-bold mb-1.5" style={{ color: '#0F172A' }}>
                                Kho Tiếp Nhận *
                            </label>
                            <select
                                value={warehouseId}
                                onChange={e => setWarehouseId(e.target.value)}
                                className={inputCls}
                                style={darkInputStyle}
                            >
                                <option value="">— Chọn kho tiếp nhận —</option>
                                {warehouses.map(w => (
                                    <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Receipt Date */}
                        <div>
                            <label className="block text-xs font-bold mb-1.5" style={{ color: '#0F172A' }}>
                                Ngày Nhập Kho *
                            </label>
                            <input
                                type="date"
                                value={receivedDate}
                                onChange={e => setReceivedDate(e.target.value)}
                                className={inputCls}
                                style={darkInputStyle}
                            />
                        </div>
                    </div>

                    {!loadingPOs && pos.length === 0 && (
                        <div className="p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            style={{ background: 'rgba(180,83,9,0.08)', borderColor: 'rgba(180,83,9,0.3)' }}>
                            <div className="flex items-start gap-2.5">
                                <AlertCircle size={18} className="text-[#B45309] flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-xs font-bold text-slate-900">
                                        Chưa có Đơn Mua Hàng (PO) sẵn sàng nhập kho
                                    </p>
                                    <p className="text-xs text-slate-600 mt-0.5">
                                        Hiện không có Đơn Mua Hàng (PO) nào ở trạng thái Đã duyệt / Đang về / Nhận một phần để nhập kho. Vui lòng tạo và chờ duyệt PO trước khi lập phiếu nhập kho.
                                    </p>
                                </div>
                            </div>
                            <a
                                href="/dashboard/procurement"
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
                                style={{ background: '#0E7490', color: '#FFFFFF' }}
                            >
                                <span>Đi tới Đơn Mua Hàng (PO)</span>
                                <ChevronRight size={14} />
                            </a>
                        </div>
                    )}

                    {selectedPO && lines.length > 0 && (
                        <>
                            <div className="flex items-center justify-between pt-2">
                                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: '#0891B2' }}>
                                    Sản Phẩm Cần Nhập ({lines.length} dòng)
                                </p>
                                <span className="text-[11px]" style={{ color: '#475569' }}>
                                    {locations.length > 0
                                        ? `Đã nạp ${locations.length} vị trí khả dụng`
                                        : (loadingLocations ? 'Đang nạp vị trí...' : 'Chưa có vị trí')}
                                </span>
                            </div>

                            <div className="space-y-3.5">
                                {selectedPO.lines.map((pol, i) => {
                                    const lineUpc = lines[i]?.unitsPerCase ?? pol.unitsPerCase ?? 6
                                    return (
                                        <div
                                            key={pol.id || `${pol.productId}-${i}`}
                                            className="p-4 rounded-lg border space-y-3 shadow-sm"
                                            style={{ background: '#FFFFFF', borderColor: pol.isFoc ? 'rgba(180,83,9,0.35)' : '#E2E8F0' }}
                                        >
                                            {/* Product Title & Badges */}
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                <div>
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <p className="text-sm font-bold" style={{ color: '#0F172A' }}>
                                                            {pol.productName || 'Sản phẩm ' + pol.skuCode}
                                                        </p>
                                                        {pol.isFoc && (
                                                            <span className="inline-block text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 whitespace-nowrap shrink-0">
                                                                FOC {pol.focNote ? `(${pol.focNote})` : ''}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                                        <span
                                                            className="text-xs font-mono font-bold px-2 py-0.5 rounded"
                                                            style={{
                                                                background: 'rgba(8, 145, 178, 0.08)',
                                                                color: '#0891B2',
                                                                border: '1px solid rgba(8, 145, 178, 0.25)',
                                                            }}
                                                        >
                                                            SKU: {pol.skuCode}
                                                        </span>
                                                        {/* Interactive Quy cách selector */}
                                                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-slate-200">
                                                            <span className="text-[11px] font-semibold text-slate-600">Quy cách:</span>
                                                            <select
                                                                value={lineUpc}
                                                                onChange={e => {
                                                                    const newUpc = Number(e.target.value)
                                                                    const v = [...lines]
                                                                    const curCases = v[i]?.casesReceived ?? 0
                                                                    const curBottles = v[i]?.qtyReceived ?? 0
                                                                    const newBottles = curCases > 0 ? Math.round(curCases * newUpc) : curBottles
                                                                    v[i] = {
                                                                        ...v[i],
                                                                        unitsPerCase: newUpc,
                                                                        qtyReceived: newBottles,
                                                                        casesReceived: newUpc > 0 ? Math.round((newBottles / newUpc) * 10) / 10 : curCases
                                                                    }
                                                                    setLines(v)
                                                                }}
                                                                className="bg-transparent text-xs font-bold text-[#0891B2] outline-none cursor-pointer"
                                                            >
                                                                <option value={12} className="bg-slate-50 text-slate-900">12 chai/thùng</option>
                                                                <option value={6} className="bg-slate-50 text-slate-900">6 chai/thùng</option>
                                                                <option value={3} className="bg-slate-50 text-slate-900">3 chai/thùng</option>
                                                                <option value={1} className="bg-slate-50 text-slate-900">1 chai/hộp</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2 self-start sm:self-center">
                                                    <span
                                                        className="text-xs font-mono font-bold px-2.5 py-1 rounded-md shrink-0"
                                                        style={{
                                                            background: 'rgba(180,83,9,0.15)',
                                                            color: '#B45309',
                                                            border: '1px solid rgba(180,83,9,0.3)',
                                                        }}
                                                    >
                                                        PO: {pol.casesOrdered ?? Math.round((pol.qtyOrdered / lineUpc) * 10) / 10} thùng ({pol.qtyOrdered} chai)
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Input Grid: SL Thùng, SL Chai, Niên Vụ, Vị Trí Kho */}
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                                                {/* SL Thùng */}
                                                <div>
                                                    <label className="text-[10px] font-bold block mb-1" style={{ color: '#0891B2' }}>
                                                        SL Thùng Thực Nhận *
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="any"
                                                        min={0}
                                                        value={lines[i]?.casesReceived ?? 0}
                                                        onChange={e => {
                                                            const cases = Number(e.target.value)
                                                            const bottles = Math.round(cases * lineUpc)
                                                            const v = [...lines]
                                                            v[i] = { ...v[i], casesReceived: cases, qtyReceived: bottles }
                                                            setLines(v)
                                                        }}
                                                        className={inputCls}
                                                        style={darkInputStyle}
                                                    />
                                                </div>

                                                {/* SL Chai */}
                                                <div>
                                                    <label className="text-[10px] font-bold block mb-1" style={{ color: '#475569' }}>
                                                        SL Chai Thực Nhận *
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min={1}
                                                        value={lines[i]?.qtyReceived ?? 0}
                                                        onChange={e => {
                                                            const bottles = Number(e.target.value)
                                                            const cases = Math.round((bottles / lineUpc) * 10) / 10
                                                            const v = [...lines]
                                                            v[i] = { ...v[i], qtyReceived: bottles, casesReceived: cases }
                                                            setLines(v)
                                                        }}
                                                        className={inputCls}
                                                        style={darkInputStyle}
                                                    />
                                                </div>

                                                {/* Niên Vụ (Vintage) */}
                                                <div>
                                                    <label className="text-[10px] font-bold block mb-1" style={{ color: '#475569' }}>
                                                        Niên Vụ (Vintage)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        placeholder="VD: 2020, 2022, NV..."
                                                        value={lines[i]?.vintage ?? ''}
                                                        onChange={e => {
                                                            const v = [...lines]
                                                            v[i] = { ...v[i], vintage: e.target.value }
                                                            setLines(v)
                                                        }}
                                                        className={inputCls}
                                                        style={darkInputStyle}
                                                    />
                                                </div>

                                                {/* Vị Trí Kho */}
                                                <div>
                                                    <label className="text-[10px] font-bold block mb-1" style={{ color: '#475569' }}>
                                                        Vị Trí Kho * {loadingLocations && <Loader2 size={10} className="animate-spin inline ml-1 text-emerald-700" />}
                                                    </label>
                                                    {locations.length > 0 ? (
                                                        <select
                                                            value={lines[i]?.locationId ?? ''}
                                                            onChange={e => {
                                                                const v = [...lines]
                                                                v[i] = { ...v[i], locationId: e.target.value }
                                                                setLines(v)
                                                            }}
                                                            className={inputCls}
                                                            style={darkInputStyle}
                                                        >
                                                            <option value="">-- Chọn vị trí --</option>
                                                            {locations.map(loc => (
                                                                <option key={loc.id} value={loc.id}>
                                                                    {formatFriendlyLocationName(loc)}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    ) : (
                                                        <input
                                                            type="text"
                                                            placeholder={loadingLocations ? "Đang tải vị trí..." : "Nhập mã vị trí (hoặc ID)"}
                                                            value={lines[i]?.locationId ?? ''}
                                                            onChange={e => {
                                                                const v = [...lines]
                                                                v[i] = { ...v[i], locationId: e.target.value }
                                                                setLines(v)
                                                            }}
                                                            className={inputCls}
                                                            style={darkInputStyle}
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </>
                    )}
                </div>

                {/* Footer with Dual Action Buttons (Sticky at bottom) */}
                <div className="p-3.5 sm:p-4 border-t flex-shrink-0 flex items-center justify-between gap-3 bg-white shadow-lg sticky bottom-0 z-20"
                    style={{ borderColor: '#E2E8F0' }}>
                    <button
                        onClick={() => handleSave(false)}
                        disabled={saving || !selectedPO}
                        className="px-4 py-3 text-xs sm:text-sm font-bold rounded-lg transition-all border cursor-pointer disabled:opacity-50 hover:bg-slate-50 flex items-center justify-center shrink-0"
                        style={{ color: '#475569', borderColor: '#CBD5E1', minHeight: '44px' }}
                        title="Lưu phiếu GR ở trạng thái Nháp (chưa ghi nhận tồn kho)"
                    >
                        {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} className="mr-1.5" />}
                        <span>Lưu Nháp (DRAFT)</span>
                    </button>

                    <button
                        onClick={() => handleSave(true)}
                        disabled={saving || !selectedPO}
                        className="flex-1 flex items-center justify-center gap-2 py-3 text-xs sm:text-sm font-extrabold rounded-lg transition-all shadow-md cursor-pointer disabled:opacity-50 hover:brightness-105 active:scale-[0.99]"
                        style={{ background: '#0E7490', color: '#FFFFFF', minHeight: '44px' }}
                        title="Tạo phiếu và ghi nhận tồn kho vào kho thực tế ngay lập tức"
                    >
                        {saving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                        <span>Tạo & Xác Nhận Nhập Kho</span>
                    </button>
                </div>
            </div>
        </div>
    )
}
