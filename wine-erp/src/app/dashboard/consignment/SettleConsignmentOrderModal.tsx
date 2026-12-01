'use client'

import React, { useState, useEffect } from 'react'
import { ClipboardCheck, X } from 'lucide-react'
import { toast } from 'sonner'
import type { ConsignmentSettlementOrderData } from './actions'
import { getConsignmentOrderForSettlement, settleConsignmentOrder } from './actions'

export function SettleConsignmentOrderModal({
    soId, isEn, formatCurrency, onClose, onSuccess
}: {
    soId: string
    isEn: boolean
    formatCurrency: (val: number) => string
    onClose: () => void
    onSuccess: (res: { soId?: string; soNo?: string; returnTransferNo?: string }) => void
}) {
    const [ctx, setCtx] = useState<ConsignmentSettlementOrderData | null>(null)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [returnToWarehouseId, setReturnToWarehouseId] = useState('')
    const [notes, setNotes] = useState('')
    const [rows, setRows] = useState<{
        productId: string
        skuCode: string
        productName: string
        vintage: number | null
        qtyOrdered: number
        qtyAvailableInCsgWh: number
        qtySold: number
        qtyReturn: number
        unitPrice: number
        lineDiscountPct: number
        vatRate: number
    }[]>([])

    useEffect(() => {
        let active = true
        setLoading(true)
        getConsignmentOrderForSettlement(soId).then(res => {
            if (!active) return
            if (!res.success || !res.data) {
                toast.error(res.error || 'Không tải được dữ liệu tất toán đơn ký gửi')
                onClose()
                return
            }
            setCtx(res.data)
            if (res.data.internalWarehouses.length > 0) {
                setReturnToWarehouseId(res.data.internalWarehouses[0].id)
            }
            setRows(res.data.lines.map(l => ({
                ...l,
                qtySold: 0,
                qtyReturn: 0,
            })))
            setLoading(false)
        })
        return () => { active = false }
    }, [soId, onClose])

    const handleReturnAllRemaining = () => {
        setRows(prev => prev.map(r => ({
            ...r,
            qtyReturn: Math.max(0, r.qtyAvailableInCsgWh - r.qtySold),
        })))
    }

    const totalSoldBottles = rows.reduce((s, r) => s + Number(r.qtySold || 0), 0)
    const totalReturnBottles = rows.reduce((s, r) => s + Number(r.qtyReturn || 0), 0)
    const estimatedSalePreTax = rows.reduce((s, r) => {
        const net = Number(r.qtySold || 0) * Number(r.unitPrice || 0) * (1 - Number(r.lineDiscountPct || 0) / 100)
        return s + net
    }, 0) * (1 - (ctx?.orderDiscount ?? 0) / 100)

    const handleSubmit = async () => {
        if (!ctx) return
        if (totalSoldBottles === 0 && totalReturnBottles === 0) {
            toast.error(isEn ? 'Enter sold and/or return quantity for at least 1 SKU' : 'Vui lòng nhập SL Đã Dùng hoặc SL Hoàn Về Kho cho ít nhất 1 sản phẩm')
            return
        }
        for (const r of rows) {
            if (r.qtySold + r.qtyReturn > r.qtyAvailableInCsgWh) {
                toast.error(`SKU ${r.skuCode}: Tổng SL bán (${r.qtySold}) + hoàn (${r.qtyReturn}) vượt tồn kho ký gửi (${r.qtyAvailableInCsgWh})`)
                return
            }
        }
        if (totalReturnBottles > 0 && !returnToWarehouseId) {
            toast.error(isEn ? 'Select destination internal warehouse for returned bottles' : 'Vui lòng chọn Kho Nội Bộ nhận hàng hoàn trả')
            return
        }

        setSubmitting(true)
        try {
            const res = await settleConsignmentOrder({
                consignmentSoId: ctx.soId,
                returnToWarehouseId: totalReturnBottles > 0 ? returnToWarehouseId : undefined,
                notes: notes.trim() || undefined,
                lines: rows.map(r => ({
                    productId: r.productId,
                    vintage: r.vintage,
                    qtySold: Number(r.qtySold || 0),
                    qtyReturn: Number(r.qtyReturn || 0),
                    unitPrice: Number(r.unitPrice || 0),
                    lineDiscountPct: r.lineDiscountPct,
                    vatRate: r.vatRate,
                })),
            })
            if (!res.success) {
                toast.error(res.error || 'Lỗi tất toán đơn ký gửi')
            } else {
                const msgParts: string[] = []
                if (res.soNo) msgParts.push(`Đơn bán ${res.soNo}`)
                if (res.returnTransferNo) msgParts.push(`Lệnh hoàn ${res.returnTransferNo}`)
                toast.success(`Tất toán thành công: ${msgParts.join(' & ')}`)
                onSuccess({ soId: res.soId, soNo: res.soNo, returnTransferNo: res.returnTransferNo })
            }
        } catch (err: any) {
            toast.error(err.message)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-[2px]">
            <div className="w-full max-w-4xl rounded-lg overflow-hidden shadow-2xl bg-slate-50 border border-slate-200 flex flex-col max-h-[92vh]">
                <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-white">
                    <div className="flex items-center gap-2">
                        <ClipboardCheck className="w-5 h-5 text-[#0E7490]" />
                        <div>
                            <h3 className="text-base font-bold text-slate-900">
                                {isEn ? 'Settle Consignment Order (Bill Consumed & Return Unused)' : 'Tất Toán Đơn Ký Gửi (Chốt Bán Xuất HĐ & Lập Lệnh Hoàn Hàng)'}
                            </h3>
                            {ctx && (
                                <p className="text-[11px] text-slate-500">
                                    Đơn gốc <span className="font-mono font-bold text-[#0891B2]">{ctx.soNo}</span> · {ctx.customerName} · {ctx.consignmentWarehouseName}
                                </p>
                            )}
                        </div>
                    </div>
                    <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-700 cursor-pointer"><X size={18} /></button>
                </div>

                {loading || !ctx ? (
                    <div className="p-8 text-center text-xs text-slate-500">{isEn ? 'Loading consignment order...' : 'Đang tải thông tin đơn ký gửi...'}</div>
                ) : (
                    <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-white border border-slate-200">
                            <span className="text-[11px] text-slate-600">
                                {isEn
                                    ? 'Consumed bottles generate 1 Standard Sales Order from the Consignment Warehouse (ready for VNPT/VAT invoice). Returned bottles generate a Return Order pending Warehouse count.'
                                    : 'SL Đã Dùng sẽ tạo 1 Đơn Bán Hàng từ Kho Ký Gửi (đủ giá, chiết khấu, VAT để Kế toán xuất HĐ). SL Hoàn Về tạo lệnh thu hồi chờ Thủ kho kiểm đếm.'}
                            </span>
                            <button
                                type="button"
                                onClick={handleReturnAllRemaining}
                                className="px-2.5 py-1 text-[11px] font-bold rounded border border-cyan-300 bg-cyan-50 text-[#0E7490] hover:bg-cyan-100 cursor-pointer shrink-0"
                            >
                                {isEn ? 'Return All Remaining' : 'Hoàn toàn bộ phần chưa dùng'}
                            </button>
                        </div>

                        <div className="rounded-lg overflow-x-auto border border-slate-200 bg-white">
                            <table className="w-full text-left min-w-[680px]">
                                <thead>
                                    <tr className="bg-slate-50 text-slate-500 text-[11px] border-b border-slate-200">
                                        <th className="p-2.5">{isEn ? 'Product / SKU' : 'Sản Phẩm / SKU'}</th>
                                        <th className="p-2.5 text-center">{isEn ? 'Ordered' : 'SL Ký Gửi'}</th>
                                        <th className="p-2.5 text-center">{isEn ? 'In CSG WH' : 'Tồn Kho KH'}</th>
                                        <th className="p-2.5 text-center">{isEn ? 'Consumed (Bill)' : 'SL Đã Dùng'}</th>
                                        <th className="p-2.5 text-center">{isEn ? 'Return to WH' : 'SL Hoàn Về'}</th>
                                        <th className="p-2.5 text-right">{isEn ? 'Unit Price' : 'Đơn Giá (Đơn Gốc)'}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((r, idx) => {
                                        const overLimit = r.qtySold + r.qtyReturn > r.qtyAvailableInCsgWh
                                        return (
                                            <tr key={`${r.productId}-${r.vintage ?? 'NV'}-${idx}`} className={`border-b border-slate-100 ${overLimit ? 'bg-rose-50/50' : ''}`}>
                                                <td className="p-2.5">
                                                    <div className="font-semibold text-slate-900">{r.productName}</div>
                                                    <div className="text-[11px] text-slate-400 font-mono">
                                                        {r.skuCode} {r.vintage ? `· Vintage ${r.vintage}` : ''}
                                                        {r.lineDiscountPct > 0 ? ` · CK ${r.lineDiscountPct}%` : ''}
                                                    </div>
                                                </td>
                                                <td className="p-2.5 text-center font-mono text-slate-600">{r.qtyOrdered}</td>
                                                <td className="p-2.5 text-center font-mono font-bold text-[#0891B2]">{r.qtyAvailableInCsgWh}</td>
                                                <td className="p-2.5 text-center">
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        max={r.qtyAvailableInCsgWh}
                                                        value={r.qtySold}
                                                        onChange={e => setRows(prev => prev.map((item, i) => i === idx ? { ...item, qtySold: Math.max(0, Number(e.target.value)) } : item))}
                                                        className="w-20 px-2 py-1 text-center font-bold font-mono rounded bg-white border border-emerald-300 text-emerald-800"
                                                    />
                                                </td>
                                                <td className="p-2.5 text-center">
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        max={r.qtyAvailableInCsgWh}
                                                        value={r.qtyReturn}
                                                        onChange={e => setRows(prev => prev.map((item, i) => i === idx ? { ...item, qtyReturn: Math.max(0, Number(e.target.value)) } : item))}
                                                        className="w-20 px-2 py-1 text-center font-bold font-mono rounded bg-white border border-sky-300 text-sky-800"
                                                    />
                                                </td>
                                                <td className="p-2.5 text-right">
                                                    <input
                                                        type="number"
                                                        step={10000}
                                                        value={r.unitPrice}
                                                        onChange={e => setRows(prev => prev.map((item, i) => i === idx ? { ...item, unitPrice: Math.max(0, Number(e.target.value)) } : item))}
                                                        className="w-28 px-2 py-1 text-right font-mono font-bold rounded bg-white border border-slate-200 text-slate-900"
                                                    />
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {totalReturnBottles > 0 && (
                                <div>
                                    <label className="block font-semibold mb-1 text-slate-700">
                                        {isEn ? 'Destination Internal Warehouse for Returns *' : 'Kho Nội Bộ Nhận Hàng Hoàn *'}
                                    </label>
                                    <select
                                        value={returnToWarehouseId}
                                        onChange={e => setReturnToWarehouseId(e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900"
                                    >
                                        {ctx.internalWarehouses.map(wh => (
                                            <option key={wh.id} value={wh.id}>{wh.code} — {wh.name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            <div className={totalReturnBottles > 0 ? '' : 'sm:col-span-2'}>
                                <label className="block font-semibold mb-1 text-slate-700">
                                    {isEn ? 'Settlement Notes' : 'Ghi Chú Tất Toán'}
                                </label>
                                <input
                                    type="text"
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                    placeholder={isEn ? 'Optional notes...' : 'Ghi chú đối soát (VD: Chốt tiệc 2 ngày, hoàn phần dư)...'}
                                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900"
                                />
                            </div>
                        </div>

                        <div className="p-3.5 rounded-lg bg-white border border-slate-200 flex flex-wrap justify-between items-center gap-3">
                            <div className="flex flex-wrap items-center gap-4">
                                <div>
                                    <span className="text-[10px] uppercase text-slate-500 block">{isEn ? 'To Bill (Sales Order)' : 'Xuất Đơn Bán'}</span>
                                    <span className="font-mono font-bold text-sm text-[#15803D]">{totalSoldBottles} chai</span>
                                </div>
                                <div>
                                    <span className="text-[10px] uppercase text-slate-500 block">{isEn ? 'To Return' : 'Lệnh Hoàn Về Kho'}</span>
                                    <span className="font-mono font-bold text-sm text-[#0891B2]">{totalReturnBottles} chai</span>
                                </div>
                            </div>
                            <div className="text-right">
                                <span className="text-[10px] uppercase text-slate-500 block">{isEn ? 'Estimated Billing (Excl. VAT)' : 'Giá Trị Đơn Bán (Chưa VAT)'}</span>
                                <span className="font-mono font-bold text-base text-slate-900">{formatCurrency(Math.round(estimatedSalePreTax))}</span>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                            >
                                {isEn ? 'Cancel' : 'Hủy'}
                            </button>
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={handleSubmit}
                                className="px-5 py-2 rounded-lg font-bold text-white bg-[#0E7490] hover:bg-[#155E75] cursor-pointer disabled:opacity-50"
                            >
                                {submitting ? (isEn ? 'Processing...' : 'Đang xử lý...') : (isEn ? 'Confirm Settlement' : 'Xác Nhận Tất Toán')}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
