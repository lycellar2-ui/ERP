'use server'

import { prisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { cached, revalidateCache } from '@/lib/cache'
import { requireAuth, hasRole } from '@/lib/session'
import { generateNextDocCode } from '@/lib/doc-code'
import { logAudit } from '@/lib/audit'
import { serialize } from '@/lib/serialize'
import { parseDateWithCurrentTime } from '@/lib/utils'

// ═══════════════════════════════════════════════════
// CSG — Consignment Management
// ═══════════════════════════════════════════════════

export type ConsignmentRow = {
    id: string
    customerName: string
    customerId: string
    contractId: string | null
    status: string
    startDate: Date
    endDate: Date
    reportFrequency: string
    stockCount: number
    totalQty: number
    createdAt: Date
}

export type ConsignmentStockRow = {
    id: string
    agreementId: string
    productName: string
    skuCode: string
    productId: string
    qtyConsigned: number
    qtySold: number
    qtyRemaining: number
}

export type ConsignmentReportRow = {
    id: string
    agreementId: string
    customerName: string
    periodStart: Date
    periodEnd: Date
    status: string
    confirmedAt: Date | null
    submittedAt: Date
}

// ─── List Agreements ──────────────────────────────
export async function getConsignmentAgreements(filters: {
    status?: string
    customerId?: string
} = {}): Promise<ConsignmentRow[]> {
    const where: any = {}
    if (filters.status) where.status = filters.status
    if (filters.customerId) where.customerId = filters.customerId

    const agreements = await prisma.consignmentAgreement.findMany({
        where,
        include: {
            customer: { select: { name: true } },
            stocks: {
                select: { qtyConsigned: true },
            },
        },
        orderBy: { createdAt: 'desc' },
    })

    return agreements.map(a => ({
        id: a.id,
        customerName: a.customer.name,
        customerId: a.customerId,
        contractId: a.contractId,
        status: a.status,
        startDate: a.startDate,
        endDate: a.endDate,
        reportFrequency: a.reportFrequency,
        stockCount: a.stocks.length,
        totalQty: a.stocks.reduce((s: number, st: { qtyConsigned: any }) => s + Number(st.qtyConsigned), 0),
        createdAt: a.createdAt,
    }))
}

// ─── Create Agreement ─────────────────────────────
const agreementSchema = z.object({
    customerId: z.string().min(1, 'Khách hàng bắt buộc'),
    contractId: z.string().nullable().optional(),
    reportFrequency: z.enum(['WEEKLY', 'MONTHLY', 'QUARTERLY', 'AS_NEEDED']).default('MONTHLY'),
    startDate: z.string().min(1),
    endDate: z.string().min(1),
})

export async function createConsignmentAgreement(
    input: z.infer<typeof agreementSchema>
): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
        const data = agreementSchema.parse(input)

        const agreement = await prisma.consignmentAgreement.create({
            data: {
                customerId: data.customerId,
                contractId: data.contractId ?? null,
                reportFrequency: data.reportFrequency,
                startDate: new Date(data.startDate),
                endDate: new Date(data.endDate),
                status: 'ACTIVE',
            },
        })
        revalidateCache('consignment')
        revalidatePath('/dashboard/consignment')
        return { success: true, id: agreement.id }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── Send stock to consignment (upsert) ───────────
export async function addConsignmentStock(input: {
    agreementId: string
    productId: string
    qtyConsigned: number
}): Promise<{ success: boolean; error?: string }> {
    try {
        await prisma.consignmentStock.upsert({
            where: {
                agreementId_productId: {
                    agreementId: input.agreementId,
                    productId: input.productId,
                },
            },
            create: {
                agreementId: input.agreementId,
                productId: input.productId,
                qtyConsigned: input.qtyConsigned,
                qtySold: 0,
                qtyRemaining: input.qtyConsigned,
            },
            update: {
                qtyConsigned: { increment: input.qtyConsigned },
                qtyRemaining: { increment: input.qtyConsigned },
            },
        })
        revalidatePath('/dashboard/consignment')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── Get consignment stock for an agreement ───────
export async function getConsignmentStocks(agreementId: string): Promise<ConsignmentStockRow[]> {
    const stocks = await prisma.consignmentStock.findMany({
        where: { agreementId },
        include: {
            product: { select: { productName: true, skuCode: true } },
        },
        orderBy: { updatedAt: 'desc' },
    })

    return stocks.map(s => ({
        id: s.id,
        agreementId: s.agreementId,
        productName: s.product.productName,
        skuCode: s.product.skuCode,
        productId: s.productId,
        qtyConsigned: Number(s.qtyConsigned),
        qtySold: Number(s.qtySold),
        qtyRemaining: Number(s.qtyRemaining),
    }))
}

// ─── Record sales report from consignment partner ─
export async function createConsignmentReport(input: {
    agreementId: string
    periodStart: string
    periodEnd: string
    items: { stockId: string; qtySold: number }[]
}): Promise<{ success: boolean; error?: string }> {
    try {
        await prisma.$transaction(async (tx) => {
            // Create report
            await tx.consignmentReport.create({
                data: {
                    agreementId: input.agreementId,
                    periodStart: new Date(input.periodStart),
                    periodEnd: new Date(input.periodEnd),
                    status: 'PENDING',
                },
            })

            // Update sold quantities
            for (const item of input.items) {
                await tx.consignmentStock.update({
                    where: { id: item.stockId },
                    data: {
                        qtySold: { increment: item.qtySold },
                        qtyRemaining: { decrement: item.qtySold },
                    },
                })
            }
        })

        revalidatePath('/dashboard/consignment')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── Confirm consignment report → Auto AR Invoice ─
export async function confirmConsignmentReport(
    reportId: string
): Promise<{ success: boolean; error?: string; invoiceNo?: string }> {
    try {
        const report = await prisma.consignmentReport.findUnique({
            where: { id: reportId },
            include: {
                agreement: {
                    include: {
                        customer: { select: { id: true, name: true, parentId: true } },
                        stocks: {
                            include: { product: { select: { id: true, productName: true } } },
                        },
                    },
                },
            },
        })
        if (!report) return { success: false, error: 'Report not found' }

        // Calculate total from consignment sold qty × latest price
        let totalSales = 0
        for (const stock of report.agreement.stocks) {
            const sold = Number(stock.qtySold)
            if (sold <= 0) continue
            // Get price from PriceList or market price
            const priceListLine = await prisma.priceListLine.findFirst({
                where: { productId: stock.productId },
                orderBy: { priceList: { effectiveDate: 'desc' } },
            })
            const unitPrice = priceListLine ? Number(priceListLine.unitPrice) : 0
            totalSales += sold * unitPrice
        }

        // Create AR Invoice if there are sales
        let invoiceNo: string | undefined
        if (totalSales > 0) {
            // Find or create a SO placeholder for consignment
            let soId: string | undefined
            let legalEntityId: string | undefined
            const existingSO = await prisma.salesOrder.findFirst({
                where: { customerId: report.agreement.customerId, channel: 'HORECA' },
                orderBy: { createdAt: 'desc' },
                select: { id: true, legalEntityId: true },
            })
            soId = existingSO?.id
            legalEntityId = existingSO?.legalEntityId

            if (soId && legalEntityId) {
                const { generateNextDocCode } = await import('@/lib/doc-code')
                invoiceNo = await generateNextDocCode(prisma.aRInvoice, 'invoiceNo', 'CSG-INV-', 6)
                const vatAmount = totalSales * 0.1
                const totalAmount = totalSales + vatAmount

                await prisma.aRInvoice.create({
                    data: {
                        invoiceNo,
                        soId,
                        customerId: report.agreement.customer.parentId ?? report.agreement.customerId,
                        amount: totalSales,
                        vatAmount,
                        totalAmount,
                        dueDate: new Date(Date.now() + 30 * 86400000), // NET30
                        status: 'UNPAID',
                        legalEntityId,
                    },
                })
            }
        }

        await prisma.consignmentReport.update({
            where: { id: reportId },
            data: {
                status: 'CONFIRMED',
                confirmedAt: new Date(),
                ...(invoiceNo ? { arInvoiceId: invoiceNo } : {}),
            },
        })

        revalidatePath('/dashboard/consignment')
        revalidatePath('/dashboard/finance')
        return { success: true, invoiceNo }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── Get reports ──────────────────────────────────
export async function getConsignmentReports(agreementId?: string): Promise<ConsignmentReportRow[]> {
    const where: any = {}
    if (agreementId) where.agreementId = agreementId

    const reports = await prisma.consignmentReport.findMany({
        where,
        include: {
            agreement: {
                include: { customer: { select: { name: true } } },
            },
        },
        orderBy: { periodEnd: 'desc' },
    })

    return reports.map(r => ({
        id: r.id,
        agreementId: r.agreementId,
        customerName: r.agreement.customer.name,
        periodStart: r.periodStart,
        periodEnd: r.periodEnd,
        status: r.status,
        confirmedAt: r.confirmedAt,
        submittedAt: r.submittedAt,
    }))
}

// ─── Stats ────────────────────────────────────────
export async function getConsignmentStats() {
    return cached('consignment:stats', async () => {
        const [total, active, totalConsigned, totalSold] = await Promise.all([
            prisma.consignmentAgreement.count(),
            prisma.consignmentAgreement.count({ where: { status: 'ACTIVE' } }),
            prisma.consignmentStock.aggregate({ _sum: { qtyConsigned: true } }),
            prisma.consignmentStock.aggregate({ _sum: { qtySold: true } }),
        ])
        return {
            total,
            active,
            totalStockSent: Number(totalConsigned._sum.qtyConsigned ?? 0),
            totalSold: Number(totalSold._sum.qtySold ?? 0),
        }
    }) // end cached
}

// ─── Customer options for dropdown ────────────────
export async function getCustomerOptionsForCSG() {
    return prisma.customer.findMany({
        where: { status: 'ACTIVE', deletedAt: null },
        select: { id: true, name: true, code: true, customerType: true, channel: true },
        orderBy: { name: 'asc' },
    })
}

// ─── Product options for dropdown ─────────────────
export async function getProductOptionsForCSG() {
    return prisma.product.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, skuCode: true, productName: true, wineType: true },
        orderBy: { productName: 'asc' },
    })
}

// ─── Consigned Stock Map (per Customer × SKU) ─────
export type ConsignedStockMapRow = {
    customerName: string
    customerId: string
    skuCode: string
    productName: string
    productId: string
    qtyConsigned: number
    qtySold: number
    qtyRemaining: number
    pctSold: number
    agreementStatus: string
}

export async function getConsignedStockMap(): Promise<ConsignedStockMapRow[]> {
    const stocks = await prisma.consignmentStock.findMany({
        where: {
            agreement: { status: 'ACTIVE' },
        },
        include: {
            product: { select: { skuCode: true, productName: true } },
            agreement: {
                select: { status: true, customer: { select: { name: true, id: true } } },
            },
        },
        orderBy: [{ agreement: { customer: { name: 'asc' } } }, { product: { skuCode: 'asc' } }],
    })

    return stocks.map(s => ({
        customerName: s.agreement.customer.name,
        customerId: s.agreement.customer.id,
        skuCode: s.product.skuCode,
        productName: s.product.productName,
        productId: s.productId,
        qtyConsigned: Number(s.qtyConsigned),
        qtySold: Number(s.qtySold),
        qtyRemaining: Number(s.qtyRemaining),
        pctSold: Number(s.qtyConsigned) > 0
            ? (Number(s.qtySold) / Number(s.qtyConsigned)) * 100
            : 0,
        agreementStatus: s.agreement.status,
    }))
}

// ─── Replenishment Alerts ─────────────────────────
export type ReplenishmentAlert = {
    customerName: string
    skuCode: string
    productName: string
    qtyRemaining: number
    qtyConsigned: number
    agreementId: string
}

export async function getReplenishmentAlerts(minStock: number = 10): Promise<ReplenishmentAlert[]> {
    const stocks = await prisma.consignmentStock.findMany({
        where: {
            agreement: { status: 'ACTIVE' },
            qtyRemaining: { lte: minStock },
        },
        include: {
            product: { select: { skuCode: true, productName: true } },
            agreement: {
                select: { id: true, customer: { select: { name: true } } },
            },
        },
        orderBy: { qtyRemaining: 'asc' },
    })

    return stocks.map(s => ({
        customerName: s.agreement.customer.name,
        skuCode: s.product.skuCode,
        productName: s.product.productName,
        qtyRemaining: Number(s.qtyRemaining),
        qtyConsigned: Number(s.qtyConsigned),
        agreementId: s.agreement.id,
    }))
}

// ═══════════════════════════════════════════════════
// PHYSICAL COUNT AT HORECA
// ═══════════════════════════════════════════════════

export type PhysicalCountSession = {
    id: string
    agreementId: string
    customerName: string
    countDate: Date
    status: string // DRAFT | COUNTING | CONFIRMED
    countedBy: string
    items: PhysicalCountItem[]
    createdAt: Date
}

export type PhysicalCountItem = {
    stockId: string
    skuCode: string
    productName: string
    systemQty: number      // qtyRemaining from system
    physicalQty: number     // actual count at HORECA
    variance: number        // physical - system
    variancePct: number
}

export async function createPhysicalCount(input: {
    agreementId: string
    countedBy: string
    countDate: string
}): Promise<{ success: boolean; session?: PhysicalCountSession; error?: string }> {
    try {
        const agreement = await prisma.consignmentAgreement.findUnique({
            where: { id: input.agreementId },
            include: {
                customer: { select: { name: true } },
                stocks: {
                    include: { product: { select: { skuCode: true, productName: true } } },
                },
            },
        })
        if (!agreement) return { success: false, error: 'Hợp đồng ký gửi không tồn tại' }

        const items: PhysicalCountItem[] = agreement.stocks.map(s => ({
            stockId: s.id,
            skuCode: s.product.skuCode,
            productName: s.product.productName,
            systemQty: Number(s.qtyRemaining),
            physicalQty: Number(s.qtyRemaining), // Default to system qty
            variance: 0,
            variancePct: 0,
        }))

        return {
            success: true,
            session: {
                id: `PC-${Date.now()}`,
                agreementId: input.agreementId,
                customerName: agreement.customer.name,
                countDate: new Date(input.countDate),
                status: 'COUNTING',
                countedBy: input.countedBy,
                items,
                createdAt: new Date(),
            },
        }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

export async function confirmPhysicalCount(input: {
    agreementId: string
    countedBy: string
    items: { stockId: string; physicalQty: number }[]
}): Promise<{ success: boolean; adjustments?: { skuCode: string; variance: number }[]; error?: string }> {
    try {
        const adjustments: { skuCode: string; variance: number }[] = []

        await prisma.$transaction(async (tx) => {
            for (const item of input.items) {
                const stock = await tx.consignmentStock.findUnique({
                    where: { id: item.stockId },
                    include: { product: { select: { skuCode: true } } },
                })
                if (!stock) continue

                const systemQty = Number(stock.qtyRemaining)
                const variance = item.physicalQty - systemQty

                if (variance !== 0) {
                    // Adjust qtyRemaining to match physical count
                    // If physical < system: record as additional sales (unrecorded)
                    // If physical > system: unexpected surplus
                    const newRemaining = item.physicalQty
                    const soldAdjust = variance < 0 ? Math.abs(variance) : 0

                    await tx.consignmentStock.update({
                        where: { id: item.stockId },
                        data: {
                            qtyRemaining: newRemaining,
                            qtySold: { increment: soldAdjust }, // lost stock = "sold" for accounting
                        },
                    })

                    adjustments.push({
                        skuCode: stock.product.skuCode,
                        variance,
                    })
                }
            }

            // Create report for the count
            await tx.consignmentReport.create({
                data: {
                    agreementId: input.agreementId,
                    periodStart: new Date(),
                    periodEnd: new Date(),
                    status: 'CONFIRMED',
                    confirmedAt: new Date(),
                },
            })
        })

        revalidateCache('consignment')
        revalidatePath('/dashboard/consignment')
        return {
            success: true,
            adjustments: adjustments.length > 0 ? adjustments : undefined,
        }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// PERIODIC RECONCILIATION — HORECA Month-End Summary
// ═══════════════════════════════════════════════════

export type ReconciliationRow = {
    customerId: string
    customerName: string
    agreementId: string
    reportFrequency: string
    skuCount: number
    totalConsigned: number
    totalSold: number
    totalRemaining: number
    varianceFromPhysical: number
    estimatedRevenue: number
    pendingARAmount: number
    lastReportDate: Date | null
    daysSinceLastReport: number | null
    isOverdue: boolean
}

export async function getPeriodicReconciliation(periodStart?: string, periodEnd?: string): Promise<{
    success: boolean
    rows?: ReconciliationRow[]
    summary?: { totalCustomers: number; totalConsigned: number; totalSold: number; totalPendingAR: number; overdueCount: number }
    error?: string
}> {
    try {
        const agreements = await prisma.consignmentAgreement.findMany({
            where: { status: 'ACTIVE' },
            include: {
                customer: { select: { id: true, name: true } },
                stocks: {
                    include: { product: { select: { id: true, skuCode: true, productName: true } } },
                },
                reports: {
                    orderBy: { periodEnd: 'desc' },
                    take: 1,
                    select: { periodEnd: true, status: true },
                },
            },
        })

        const now = new Date()
        const rows: ReconciliationRow[] = []
        let totalPendingAR = 0

        for (const a of agreements) {
            const totalConsigned = a.stocks.reduce((s, st) => s + Number(st.qtyConsigned), 0)
            const totalSold = a.stocks.reduce((s, st) => s + Number(st.qtySold), 0)
            const totalRemaining = a.stocks.reduce((s, st) => s + Number(st.qtyRemaining), 0)
            const varianceFromPhysical = totalConsigned - totalSold - totalRemaining

            // Estimate revenue from sold qty × latest price
            let estimatedRevenue = 0
            for (const st of a.stocks) {
                const sold = Number(st.qtySold)
                if (sold <= 0) continue
                const priceLine = await prisma.priceListLine.findFirst({
                    where: { productId: st.productId },
                    orderBy: { priceList: { effectiveDate: 'desc' } },
                    select: { unitPrice: true },
                })
                estimatedRevenue += sold * (priceLine ? Number(priceLine.unitPrice) : 0)
            }

            // Check pending AR for this customer
            const pendingAR = await prisma.aRInvoice.aggregate({
                where: { customerId: a.customer.id, status: { in: ['UNPAID', 'PARTIALLY_PAID'] } },
                _sum: { totalAmount: true },
            })
            const pendingARAmount = Number(pendingAR._sum.totalAmount ?? 0)
            totalPendingAR += pendingARAmount

            const lastReport = a.reports[0]
            const lastReportDate = lastReport?.periodEnd ?? null
            const daysSince = lastReportDate ? Math.floor((now.getTime() - lastReportDate.getTime()) / 86400000) : null

            // Determine overdue based on frequency
            const freqDays: Record<string, number> = { WEEKLY: 7, MONTHLY: 30, QUARTERLY: 90, AS_NEEDED: 999 }
            const maxDays = freqDays[a.reportFrequency] ?? 30
            const isOverdue = daysSince !== null && daysSince > maxDays

            rows.push({
                customerId: a.customer.id,
                customerName: a.customer.name,
                agreementId: a.id,
                reportFrequency: a.reportFrequency,
                skuCount: a.stocks.length,
                totalConsigned,
                totalSold,
                totalRemaining,
                varianceFromPhysical,
                estimatedRevenue,
                pendingARAmount,
                lastReportDate,
                daysSinceLastReport: daysSince,
                isOverdue,
            })
        }

        return {
            success: true,
            rows,
            summary: {
                totalCustomers: rows.length,
                totalConsigned: rows.reduce((s, r) => s + r.totalConsigned, 0),
                totalSold: rows.reduce((s, r) => s + r.totalSold, 0),
                totalPendingAR,
                overdueCount: rows.filter(r => r.isOverdue).length,
            },
        }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// KHO KÝ GỬI THEO KHÁCH HÀNG (CUSTOMER CONSIGNMENT WAREHOUSES)
// ═══════════════════════════════════════════════════

export type ConsignmentWarehouseRow = {
    id: string
    code: string
    name: string
    address: string | null
    customerId: string | null
    customerCode: string
    customerName: string
    customerPhone: string | null
    customerAddress: string | null
    customerTaxId: string | null
    totalBottles: number
    skuCount: number
    totalStockValue: number
    createdAt: Date
}

// ─── Get all Consignment Warehouses with Real Stock ─────
export async function getConsignmentWarehouses(): Promise<ConsignmentWarehouseRow[]> {
    try {
        const warehouses = await prisma.warehouse.findMany({
            where: { type: 'CONSIGNMENT' },
            include: {
                customer: {
                    select: {
                        id: true,
                        code: true,
                        name: true,
                        purchasingPhone: true,
                        receiverPhone: true,
                        vatAddress: true,
                        vatCompanyName: true,
                        taxId: true,
                        addresses: { select: { address: true, isDefault: true } },
                    },
                },
                locations: {
                    include: {
                        stockLots: {
                            where: { qtyAvailable: { gt: 0 } },
                            select: {
                                productId: true,
                                qtyAvailable: true,
                                unitLandedCost: true,
                            },
                        },
                    },
                },
            },
            orderBy: { name: 'asc' },
        })

        return warehouses.map((wh: any) => {
            const allLots = wh.locations.flatMap((l: any) => l.stockLots)
            const totalBottles = allLots.reduce((sum: number, lot: any) => sum + Number(lot.qtyAvailable), 0)
            const uniqueSKUs = new Set(allLots.map((lot: any) => lot.productId)).size
            const totalStockValue = allLots.reduce((sum: number, lot: any) => sum + (Number(lot.qtyAvailable) * Number(lot.unitLandedCost || 0)), 0)
            const defaultAddress = wh.customer?.addresses.find((a: any) => a.isDefault)?.address || wh.customer?.addresses[0]?.address || wh.customer?.vatAddress || null
            const phone = wh.customer?.receiverPhone || wh.customer?.purchasingPhone || null

            return {
                id: wh.id,
                code: wh.code,
                name: wh.name,
                address: wh.address || defaultAddress,
                customerId: wh.customerId,
                customerCode: wh.customer?.code || '',
                customerName: wh.customer?.name || wh.name,
                customerPhone: phone,
                customerAddress: defaultAddress,
                customerTaxId: wh.customer?.taxId || null,
                totalBottles,
                skuCount: uniqueSKUs,
                totalStockValue,
                createdAt: wh.createdAt,
            }
        })
    } catch (err: any) {
        console.error('getConsignmentWarehouses error:', err)
        return []
    }
}

// ─── Create Consignment Warehouse for Customer ──────────
export async function createConsignmentWarehouse(input: {
    customerId: string
    name?: string
    address?: string
}): Promise<{ success: boolean; warehouseId?: string; error?: string }> {
    try {
        const user = await requireAuth()
        if (!hasRole(user, 'CEO', 'ADMIN', 'TRO_LY', 'CBO', 'SALES_MGR', 'SALES_ADMIN', 'THU_KHO') && !user.roles.includes('Operation Manager')) {
            return { success: false, error: 'Chỉ Sales Admin, Thủ Kho hoặc Quản lý mới có quyền khởi tạo Kho Ký Gửi.' }
        }
        const customer = await prisma.customer.findUnique({
            where: { id: input.customerId },
            include: { addresses: true },
        })
        if (!customer) return { success: false, error: 'Không tìm thấy khách hàng' }

        const existing = await prisma.warehouse.findFirst({
            where: { customerId: customer.id, type: 'CONSIGNMENT' },
        })
        if (existing) {
            return { success: false, error: `Khách hàng này đã có kho ký gửi: ${existing.name} (${existing.code})` }
        }

        const code = `WH-CSG-${customer.code}`
        const name = input.name?.trim() || `Kho Ký Gửi - ${customer.name}`
        const address = input.address?.trim() || customer.addresses.find((a: any) => a.isDefault)?.address || customer.vatAddress || null

        const defaultWH = await prisma.warehouse.findFirst({ where: { isDefault: true }, select: { legalEntityId: true } })
        const legalEntityId = defaultWH?.legalEntityId || (await prisma.legalEntity.findFirst({ select: { id: true } }))?.id || null

        const warehouse = await prisma.warehouse.create({
            data: {
                code,
                name,
                address,
                type: 'CONSIGNMENT',
                customerId: customer.id,
                legalEntityId,
                allowSales: true,
                allowTransfer: true,
                isDefault: false,
                locations: {
                    create: {
                        zone: 'CSG',
                        locationCode: 'CSG-DEFAULT',
                        type: 'STORAGE',
                    },
                },
            },
        })

        revalidateCache('wms')
        revalidateCache('consignment')
        revalidatePath('/dashboard/consignment')
        revalidatePath('/dashboard/warehouse')
        return { success: true, warehouseId: warehouse.id }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── Get Internal Warehouses for Consignment Dispatch ───
export async function getInternalWarehouses(): Promise<{ id: string; code: string; name: string }[]> {
    try {
        return await prisma.warehouse.findMany({
            where: { type: 'INTERNAL' },
            select: { id: true, code: true, name: true },
            orderBy: { code: 'asc' },
        })
    } catch (err: any) {
        return []
    }
}

// ─── Get Available Products in a Warehouse ──────────────
export async function getWarehouseStockForTransfer(warehouseId: string): Promise<{
    productId: string
    skuCode: string
    productName: string
    vintage: number | null
    qtyAvailable: number
}[]> {
    try {
        const lots = await prisma.stockLot.findMany({
            where: {
                location: { warehouseId },
                status: 'AVAILABLE',
                qtyAvailable: { gt: 0 },
            },
            include: {
                product: { select: { skuCode: true, productName: true } },
            },
            orderBy: [{ product: { skuCode: 'asc' } }, { vintage: 'asc' }],
        })

        const map = new Map<string, { productId: string; skuCode: string; productName: string; vintage: number | null; qtyAvailable: number }>()
        for (const lot of lots) {
            const key = `${lot.productId}_${lot.vintage || 'NV'}`
            const existing = map.get(key)
            if (existing) {
                existing.qtyAvailable += Number(lot.qtyAvailable)
            } else {
                map.set(key, {
                    productId: lot.productId,
                    skuCode: lot.product.skuCode,
                    productName: lot.product.productName,
                    vintage: lot.vintage,
                    qtyAvailable: Number(lot.qtyAvailable),
                })
            }
        }
        return Array.from(map.values())
    } catch (err: any) {
        return []
    }
}

// ─── Dispatch Consignment Stock (Transfer without invoice) ─
export async function createConsignmentTransfer(input: {
    fromWarehouseId: string
    toWarehouseId: string
    notes?: string
    transferDate?: string
    instantReceive?: boolean
    lines: { productId: string; qtyTransferred: number; vintage?: number | null }[]
}): Promise<{ success: boolean; transferNo?: string; error?: string }> {
    try {
        const user = await requireAuth()
        if (!hasRole(user, 'CEO', 'ADMIN', 'TRO_LY', 'CBO', 'SALES_MGR', 'SALES_ADMIN', 'THU_KHO') && !user.roles.includes('Operation Manager')) {
            return { success: false, error: 'Chỉ Thủ Kho, Sales Admin hoặc Quản lý mới có quyền xuất chuyển kho ký gửi.' }
        }

        if (!input.fromWarehouseId || !input.toWarehouseId) {
            return { success: false, error: 'Vui lòng chọn Kho xuất và Kho nhận ký gửi' }
        }
        if (input.fromWarehouseId === input.toWarehouseId) {
            return { success: false, error: 'Kho xuất và Kho nhận ký gửi phải khác nhau' }
        }
        if (!input.lines || input.lines.length === 0) {
            return { success: false, error: 'Vui lòng chọn ít nhất 1 sản phẩm để xuất kho ký gửi' }
        }

        const now = new Date()
        const prefix = `TO-${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}-`
        const transferNo = await generateNextDocCode(prisma.transferOrder, 'transferNo', prefix, 4)

        const toWarehouse = await prisma.warehouse.findUnique({
            where: { id: input.toWarehouseId },
            select: { id: true, type: true, customerId: true },
        })
        if (!toWarehouse) {
            return { success: false, error: 'Không tìm thấy kho nhận ký gửi' }
        }

        let destLoc = await prisma.location.findFirst({
            where: { warehouseId: input.toWarehouseId },
            orderBy: { locationCode: 'asc' },
        })
        if (!destLoc) {
            destLoc = await prisma.location.create({
                data: {
                    warehouseId: input.toWarehouseId,
                    zone: 'CSG',
                    locationCode: 'CSG-DEFAULT',
                    type: 'STORAGE',
                },
            })
        }

        await prisma.$transaction(async (tx) => {
            await tx.transferOrder.create({
                data: {
                    transferNo,
                    fromWarehouseId: input.fromWarehouseId,
                    toWarehouseId: input.toWarehouseId,
                    requesterId: user.id,
                    transferDate: parseDateWithCurrentTime(input.transferDate),
                    status: input.instantReceive !== false ? 'RECEIVED' : 'IN_TRANSIT',
                    notes: input.notes || 'Xuất hàng gửi bán đại lý / ký gửi (chuyển kho không xuất hóa đơn)',
                    confirmedAt: now,
                    receivedAt: input.instantReceive !== false ? now : null,
                    lines: {
                        create: input.lines.map(l => ({
                            productId: l.productId,
                            qtyTransferred: l.qtyTransferred,
                            vintage: l.vintage ?? null,
                            qtyReceived: input.instantReceive !== false ? l.qtyTransferred : 0,
                        })),
                    },
                },
            })

            let currentTrfSeq = 0
            const existingLotNos = new Set<string>()
            let activeAgreementId: string | null = null

            if (input.instantReceive !== false) {
                const existingTrfLots = await tx.stockLot.findMany({
                    where: { lotNo: { startsWith: 'TRF-' } },
                    select: { lotNo: true },
                })
                existingTrfLots.forEach((l) => existingLotNos.add(l.lotNo))
                for (const l of existingTrfLots) {
                    const match = l.lotNo.match(/TRF-(\d+)/)
                    if (match) {
                        const parsed = parseInt(match[1], 10)
                        if (!isNaN(parsed) && parsed > currentTrfSeq) {
                            currentTrfSeq = parsed
                        }
                    }
                }

                if (toWarehouse.type === 'CONSIGNMENT' && toWarehouse.customerId) {
                    let agr = await tx.consignmentAgreement.findFirst({
                        where: { customerId: toWarehouse.customerId, status: 'ACTIVE' },
                    })
                    if (!agr) {
                        const endDate = new Date(now)
                        endDate.setFullYear(endDate.getFullYear() + 1)
                        agr = await tx.consignmentAgreement.create({
                            data: {
                                customerId: toWarehouse.customerId,
                                startDate: now,
                                endDate,
                                reportFrequency: 'MONTHLY',
                                status: 'ACTIVE',
                            },
                        })
                    }
                    activeAgreementId = agr.id
                }
            }

            for (const line of input.lines) {
                const qtyTransferNum = Number(line.qtyTransferred)
                let remaining = qtyTransferNum
                const whereLot: any = {
                    productId: line.productId,
                    status: 'AVAILABLE',
                    qtyAvailable: { gt: 0 },
                    location: { warehouseId: input.fromWarehouseId },
                }
                if (line.vintage) {
                    whereLot.vintage = line.vintage
                }

                const lots = await tx.stockLot.findMany({
                    where: whereLot,
                    orderBy: { receivedDate: 'asc' },
                })

                const totalAvail = lots.reduce((sum, l) => sum + Number(l.qtyAvailable), 0)
                if (totalAvail < remaining) {
                    const prod = await tx.product.findUnique({ where: { id: line.productId }, select: { skuCode: true } })
                    throw new Error(`Kho xuất không đủ tồn kho cho SKU ${prod?.skuCode || line.productId} (còn ${totalAvail} chai, yêu cầu ${remaining} chai)`)
                }

                let totalCostAmount = 0
                let transferredLotCost = 0
                let transferredOwnerEntityId: string | null = null
                let transferredShipmentId: string | null = null

                for (const lot of lots) {
                    if (remaining <= 0) break
                    const take = Math.min(Number(lot.qtyAvailable), remaining)
                    const isFullyConsumed = Number(lot.qtyAvailable) === take
                    const updated = await tx.stockLot.updateMany({
                        where: { id: lot.id, qtyAvailable: { gte: take } },
                        data: {
                            qtyAvailable: { decrement: take },
                            ...(isFullyConsumed ? { status: 'CONSUMED' } : {}),
                        },
                    })
                    if (updated.count === 0) {
                        throw new Error(`Lô ${lot.lotNo} đã bị thay đổi do có giao dịch đồng thời. Vui lòng thử lại.`)
                    }
                    totalCostAmount += take * Number(lot.unitLandedCost || 0)
                    transferredLotCost = Number(lot.unitLandedCost || 0)
                    if (!transferredOwnerEntityId) transferredOwnerEntityId = lot.ownerEntityId
                    if (!transferredShipmentId) transferredShipmentId = lot.shipmentId
                    remaining -= take
                }
                const avgCost = qtyTransferNum > 0 ? totalCostAmount / qtyTransferNum : transferredLotCost

                if (input.instantReceive !== false) {
                    let lotNo = ''
                    do {
                        currentTrfSeq++
                        lotNo = `TRF-${String(currentTrfSeq).padStart(6, '0')}`
                    } while (existingLotNos.has(lotNo))
                    existingLotNos.add(lotNo)

                    const ownerEntityId = transferredOwnerEntityId || (await tx.legalEntity.findFirst({ select: { id: true } }))?.id || 'default'

                    await tx.stockLot.create({
                        data: {
                            lotNo,
                            ownerEntityId,
                            productId: line.productId,
                            locationId: destLoc!.id,
                            shipmentId: transferredShipmentId,
                            qtyReceived: qtyTransferNum,
                            qtyAvailable: qtyTransferNum,
                            unitLandedCost: avgCost,
                            receivedDate: now,
                            vintage: line.vintage ?? null,
                            status: 'AVAILABLE',
                        },
                    })

                    if (activeAgreementId) {
                        await tx.consignmentStock.upsert({
                            where: {
                                agreementId_productId: {
                                    agreementId: activeAgreementId,
                                    productId: line.productId,
                                },
                            },
                            update: {
                                qtyConsigned: { increment: qtyTransferNum },
                                qtyRemaining: { increment: qtyTransferNum },
                            },
                            create: {
                                agreementId: activeAgreementId,
                                productId: line.productId,
                                qtyConsigned: qtyTransferNum,
                                qtySold: 0,
                                qtyRemaining: qtyTransferNum,
                            },
                        })
                    }
                }
            }
        })

        revalidateCache('transfers')
        revalidateCache('wms')
        revalidateCache('consignment')
        revalidatePath('/dashboard/consignment')
        revalidatePath('/dashboard/transfers')
        revalidatePath('/dashboard/warehouse')
        return { success: true, transferNo }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── Get Consignment Inventory for Count Sheet (A4) ─────
export async function getConsignmentInventoryForCount(warehouseId: string) {
    try {
        const wh: any = await prisma.warehouse.findUnique({
            where: { id: warehouseId },
            include: {
                customer: {
                    select: {
                        id: true,
                        code: true,
                        name: true,
                        vatAddress: true,
                        taxId: true,
                        receiverPhone: true,
                        purchasingPhone: true,
                        addresses: { select: { address: true, isDefault: true } },
                    },
                },
                legalEntity: {
                    select: { name: true, address: true, taxId: true },
                },
                locations: {
                    include: {
                        stockLots: {
                            where: { qtyAvailable: { gt: 0 }, status: 'AVAILABLE' },
                            include: {
                                product: { select: { skuCode: true, productName: true } },
                            },
                        },
                    },
                },
            },
        })
        if (!wh) return { success: false, error: 'Không tìm thấy kho' }

        const map = new Map<string, {
            productId: string
            skuCode: string
            productName: string
            vintage: number | null
            unit: string
            qtySystem: number
        }>()

        for (const loc of wh.locations) {
            for (const lot of loc.stockLots) {
                const key = `${lot.productId}_${lot.vintage || 'NV'}`
                const existing = map.get(key)
                if (existing) {
                    existing.qtySystem += Number(lot.qtyAvailable)
                } else {
                    map.set(key, {
                        productId: lot.productId,
                        skuCode: lot.product.skuCode,
                        productName: lot.product.productName,
                        vintage: lot.vintage,
                        unit: 'Chai',
                        qtySystem: Number(lot.qtyAvailable),
                    })
                }
            }
        }

        const items = Array.from(map.values()).sort((a, b) => a.skuCode.localeCompare(b.skuCode))
        const defaultCustAddr = wh.customer?.addresses?.find((a: any) => a.isDefault)?.address || wh.customer?.addresses?.[0]?.address || wh.customer?.vatAddress || null

        return {
            success: true,
            data: {
                warehouseId: wh.id,
                warehouseCode: wh.code,
                warehouseName: wh.name,
                warehouseAddress: wh.address,
                customerId: wh.customer?.id || '',
                customerCode: wh.customer?.code || '',
                customerName: wh.customer?.name || wh.name,
                customerAddress: defaultCustAddr,
                customerPhone: wh.customer?.receiverPhone || wh.customer?.purchasingPhone || null,
                customerTaxId: wh.customer?.taxId || null,
                countedAt: new Date().toISOString(),
                legalEntityName: wh.legalEntity?.name || 'CÔNG TY TNHH LY CELLARS',
                legalEntityAddress: wh.legalEntity?.address || undefined,
                legalEntityTaxId: wh.legalEntity?.taxId || undefined,
                items,
            },
        }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── Get Consignment Transfer Print Data ────────────────
export async function getConsignmentTransferPrintData(transferNoOrId: string) {
    try {
        const to: any = await prisma.transferOrder.findFirst({
            where: {
                OR: [{ id: transferNoOrId }, { transferNo: transferNoOrId }],
            },
            include: {
                fromWarehouse: {
                    select: {
                        code: true,
                        name: true,
                        address: true,
                        type: true,
                        customer: {
                            select: {
                                code: true,
                                name: true,
                                taxId: true,
                                receiverPhone: true,
                                purchasingPhone: true,
                                addresses: { select: { address: true, isDefault: true } },
                            },
                        },
                    },
                },
                toWarehouse: {
                    select: {
                        code: true,
                        name: true,
                        address: true,
                        type: true,
                        customer: {
                            select: {
                                code: true,
                                name: true,
                                taxId: true,
                                receiverPhone: true,
                                purchasingPhone: true,
                                addresses: { select: { address: true, isDefault: true } },
                            },
                        },
                    },
                },
                lines: {
                    include: {
                        product: { select: { skuCode: true, productName: true } },
                    },
                },
            },
        })
        if (!to) return { success: false, error: 'Không tìm thấy phiếu chuyển kho' }

        const isReturn = to.fromWarehouse?.type === 'CONSIGNMENT'
        const customer = isReturn ? to.fromWarehouse?.customer : to.toWarehouse?.customer
        const defaultCustAddr = customer?.addresses?.find((a: any) => a.isDefault)?.address || customer?.addresses?.[0]?.address || null

        return {
            success: true,
            data: {
                transferNo: to.transferNo,
                transferDate: to.transferDate.toISOString(),
                isReturn,
                status: to.status,
                fromWarehouseName: to.fromWarehouse?.name || '',
                fromWarehouseCode: to.fromWarehouse?.code || '',
                fromWarehouseAddress: to.fromWarehouse?.address || null,
                toWarehouseName: to.toWarehouse?.name || '',
                toWarehouseCode: to.toWarehouse?.code || '',
                toWarehouseAddress: to.toWarehouse?.address || null,
                customerName: customer?.name || (isReturn ? to.fromWarehouse?.name : to.toWarehouse?.name) || '',
                customerCode: customer?.code || '',
                customerAddress: defaultCustAddr,
                customerPhone: customer?.receiverPhone || customer?.purchasingPhone || null,
                customerTaxId: customer?.taxId || null,
                notes: to.notes,
                legalEntityName: 'CÔNG TY TNHH LY CELLARS',
                lines: to.lines.map((l: any) => ({
                    productId: l.productId,
                    skuCode: l.product.skuCode,
                    productName: l.product.productName,
                    vintage: l.vintage,
                    unit: 'Chai',
                    qtyTransferred: Number(l.qtyTransferred),
                    qtyReceived: Number(l.qtyReceived || 0),
                    notes: null,
                })),
            },
        }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── Get Consignment Transfers History ──────────────────
export async function getConsignmentTransfers() {
    try {
        const transfers = await prisma.transferOrder.findMany({
            where: {
                OR: [
                    { fromWarehouse: { type: 'CONSIGNMENT' } },
                    { toWarehouse: { type: 'CONSIGNMENT' } },
                ],
            },
            include: {
                fromWarehouse: { select: { code: true, name: true, type: true, customer: { select: { name: true, code: true } } } },
                toWarehouse: { select: { id: true, code: true, name: true, type: true, customer: { select: { name: true, code: true } } } },
                lines: {
                    include: {
                        product: { select: { skuCode: true, productName: true } },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
            take: 80,
        })

        return transfers.map(t => {
            const isOut = t.toWarehouse.type === 'CONSIGNMENT'
            const totalQty = t.lines.reduce((s, l) => s + Number(l.qtyTransferred), 0)
            const totalReceivedQty = t.lines.reduce((s, l) => s + Number(l.qtyReceived || 0), 0)
            return {
                id: t.id,
                transferNo: t.transferNo,
                type: isOut ? 'XUẤT_KÝ_GỬI' : 'THU_HỒI_KÝ_GỬI',
                fromWarehouseName: t.fromWarehouse.name,
                toWarehouseId: t.toWarehouseId,
                toWarehouseName: t.toWarehouse.name,
                customerName: isOut
                    ? (t.toWarehouse.customer?.name || t.toWarehouse.name)
                    : (t.fromWarehouse.customer?.name || t.fromWarehouse.name),
                totalQty,
                totalReceivedQty,
                itemCount: t.lines.length,
                status: t.status,
                transferDate: t.transferDate,
                notes: t.notes,
            }
        })
    } catch (err: any) {
        return []
    }
}

// ═══════════════════════════════════════════════════
// THU HỒI / HOÀN HÀNG KÝ GỬI VỀ KHO NỘI BỘ
// ═══════════════════════════════════════════════════

export async function createConsignmentReturn(input: {
    fromWarehouseId: string
    toWarehouseId: string
    notes?: string
    transferDate?: string
    sourceConsignmentSoNo?: string
    lines: { productId: string; qtyTransferred: number; vintage?: number | null }[]
}): Promise<{ success: boolean; transferNo?: string; transferOrderId?: string; error?: string }> {
    try {
        const user = await requireAuth()
        if (
            !hasRole(
                user,
                'CEO', 'ADMIN', 'TRO_LY', 'CBO',
                'SALES_MGR', 'SALES_ADMIN', 'SALES_REP', 'THU_KHO', 'THU_KHO_TRUONG'
            ) &&
            !user.roles.includes('Operation Manager')
        ) {
            return { success: false, error: 'Tài khoản không có quyền tạo lệnh hoàn hàng ký gửi.' }
        }

        if (!input.fromWarehouseId || !input.toWarehouseId) {
            return { success: false, error: 'Vui lòng chọn Kho Ký Gửi hoàn trả và Kho Nội Bộ nhận hàng' }
        }
        if (input.fromWarehouseId === input.toWarehouseId) {
            return { success: false, error: 'Kho hoàn trả và Kho nhận phải khác nhau' }
        }
        if (!input.lines || input.lines.length === 0) {
            return { success: false, error: 'Vui lòng chọn ít nhất 1 sản phẩm để hoàn về kho' }
        }

        const [fromWh, toWh] = await Promise.all([
            prisma.warehouse.findUnique({ where: { id: input.fromWarehouseId }, select: { id: true, type: true, name: true } }),
            prisma.warehouse.findUnique({ where: { id: input.toWarehouseId }, select: { id: true, type: true, name: true } }),
        ])
        if (!fromWh || fromWh.type !== 'CONSIGNMENT') {
            return { success: false, error: 'Kho hoàn trả bắt buộc phải là Kho Ký Gửi' }
        }
        if (!toWh || toWh.type !== 'INTERNAL') {
            return { success: false, error: 'Kho nhận hàng hoàn bắt buộc phải là Kho Nội Bộ' }
        }

        for (const line of input.lines) {
            const qty = Number(line.qtyTransferred)
            if (!qty || qty <= 0) {
                return { success: false, error: 'Số lượng hoàn trả phải lớn hơn 0' }
            }
            const whereLot: any = {
                productId: line.productId,
                status: 'AVAILABLE',
                qtyAvailable: { gt: 0 },
                location: { warehouseId: input.fromWarehouseId },
            }
            if (line.vintage) {
                whereLot.vintage = Number(line.vintage)
            }
            const agg = await prisma.stockLot.aggregate({
                where: whereLot,
                _sum: { qtyAvailable: true },
            })
            const avail = Number(agg._sum.qtyAvailable ?? 0)
            if (qty > avail) {
                const prod = await prisma.product.findUnique({ where: { id: line.productId }, select: { skuCode: true } })
                return {
                    success: false,
                    error: `Kho ký gửi chỉ còn ${avail} chai cho SKU ${prod?.skuCode || line.productId} (yêu cầu hoàn ${qty} chai)`,
                }
            }
        }

        const now = new Date()
        const prefix = `TH-${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}-`
        const transferNo = await generateNextDocCode(prisma.transferOrder, 'transferNo', prefix, 4)

        const defaultNote = input.sourceConsignmentSoNo
            ? `Thu hồi hàng ký gửi từ đơn ${input.sourceConsignmentSoNo}`
            : 'Lệnh thu hồi / hoàn hàng ký gửi về kho nội bộ'

        const created = await prisma.transferOrder.create({
            data: {
                transferNo,
                fromWarehouseId: input.fromWarehouseId,
                toWarehouseId: input.toWarehouseId,
                requesterId: user.id,
                transferDate: parseDateWithCurrentTime(input.transferDate),
                status: 'CONFIRMED',
                confirmedAt: now,
                notes: input.notes?.trim() || defaultNote,
                lines: {
                    create: input.lines.map(l => ({
                        productId: l.productId,
                        qtyTransferred: Number(l.qtyTransferred),
                        vintage: l.vintage ? Number(l.vintage) : null,
                        qtyReceived: 0,
                    })),
                },
            },
        })

        await logAudit({
            userId: user.id,
            userName: user.name,
            action: 'CREATE',
            entityType: 'TransferOrder',
            entityId: created.id,
            newValue: {
                transferNo,
                type: 'CONSIGNMENT_RETURN',
                fromWarehouseId: input.fromWarehouseId,
                toWarehouseId: input.toWarehouseId,
                lineCount: input.lines.length,
            },
        })

        revalidateCache('transfers')
        revalidateCache('consignment')
        revalidateCache('wms')
        revalidatePath('/dashboard/consignment')
        revalidatePath('/dashboard/transfers')
        revalidatePath('/dashboard/warehouse')

        return { success: true, transferNo, transferOrderId: created.id }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

export type ConsignmentReturnDetail = {
    id: string
    transferNo: string
    status: string
    transferDate: Date
    notes: string | null
    fromWarehouseName: string
    fromWarehouseCode: string
    toWarehouseId: string
    toWarehouseName: string
    toWarehouseCode: string
    customerName: string
    destLocations: { id: string; locationCode: string; zone: string | null; rack: string | null }[]
    lines: {
        id: string
        productId: string
        skuCode: string
        productName: string
        vintage: number | null
        qtyTransferred: number
        qtyReceived: number
    }[]
}

export async function getConsignmentReturnDetail(
    transferOrderId: string
): Promise<{ success: boolean; data?: ConsignmentReturnDetail; error?: string }> {
    try {
        await requireAuth()
        const to = await prisma.transferOrder.findUnique({
            where: { id: transferOrderId },
            include: {
                fromWarehouse: {
                    select: {
                        code: true,
                        name: true,
                        type: true,
                        customer: { select: { name: true } },
                    },
                },
                toWarehouse: {
                    select: {
                        id: true,
                        code: true,
                        name: true,
                        type: true,
                        locations: {
                            select: { id: true, locationCode: true, zone: true, rack: true },
                            orderBy: { locationCode: 'asc' },
                        },
                    },
                },
                lines: {
                    include: {
                        product: { select: { skuCode: true, productName: true } },
                    },
                    orderBy: { product: { skuCode: 'asc' } },
                },
            },
        })

        if (!to) return { success: false, error: 'Không tìm thấy lệnh hoàn hàng ký gửi' }

        return {
            success: true,
            data: serialize({
                id: to.id,
                transferNo: to.transferNo,
                status: to.status,
                transferDate: to.transferDate,
                notes: to.notes,
                fromWarehouseName: to.fromWarehouse.name,
                fromWarehouseCode: to.fromWarehouse.code,
                toWarehouseId: to.toWarehouseId,
                toWarehouseName: to.toWarehouse.name,
                toWarehouseCode: to.toWarehouse.code,
                customerName: to.fromWarehouse.customer?.name || to.fromWarehouse.name,
                destLocations: to.toWarehouse.locations,
                lines: to.lines.map(l => ({
                    id: l.id,
                    productId: l.productId,
                    skuCode: l.product.skuCode,
                    productName: l.product.productName,
                    vintage: l.vintage,
                    qtyTransferred: Number(l.qtyTransferred),
                    qtyReceived: Number(l.qtyReceived || 0),
                })),
            }),
        }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

export async function confirmConsignmentReturnReceipt(input: {
    transferOrderId: string
    lines: { lineId: string; qtyReceived: number; locationId?: string }[]
    receiptNotes?: string
}): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await requireAuth()
        if (
            !hasRole(
                user,
                'CEO', 'ADMIN', 'TRO_LY', 'CBO',
                'THU_KHO', 'THU_KHO_TRUONG', 'SALES_ADMIN'
            ) &&
            !user.roles.includes('Operation Manager')
        ) {
            return { success: false, error: 'Chỉ Thủ Kho, Sales Admin hoặc Quản lý mới có quyền xác nhận kiểm đếm nhập kho hoàn hàng.' }
        }

        const now = new Date()

        await prisma.$transaction(async (tx) => {
            const to = await tx.transferOrder.findUnique({
                where: { id: input.transferOrderId },
                include: {
                    fromWarehouse: { select: { id: true, code: true, type: true, customerId: true } },
                    toWarehouse: { select: { id: true, code: true, type: true } },
                    lines: { include: { product: { select: { skuCode: true, productName: true } } } },
                },
            })
            if (!to) throw new Error('Không tìm thấy lệnh hoàn hàng ký gửi')
            if (to.status !== 'CONFIRMED') {
                throw new Error('Lệnh hoàn hàng phải ở trạng thái Chờ Kiểm Đếm (CONFIRMED)')
            }
            if (to.fromWarehouse.type !== 'CONSIGNMENT' || to.toWarehouse.type !== 'INTERNAL') {
                throw new Error('Lệnh này không phải hoàn hàng từ Kho Ký Gửi về Kho Nội Bộ')
            }

            const defaultDestLocation = await tx.location.findFirst({
                where: { warehouseId: to.toWarehouseId },
                orderBy: { locationCode: 'asc' },
            })
            if (!defaultDestLocation) {
                throw new Error('Kho nhận chưa có vị trí kệ (Location) nào')
            }

            const whCode = to.toWarehouse.code ? to.toWarehouse.code.replace(/^WH-/, '') : 'DEST'
            const allExistingLots = await tx.stockLot.findMany({ select: { lotNo: true } })
            const existingLotNos = new Set(allExistingLots.map(l => l.lotNo))

            let maxTrfSeq = 0
            for (const l of allExistingLots) {
                const match = l.lotNo.match(/TRF-(\d+)/)
                if (match) {
                    const parsed = parseInt(match[1], 10)
                    if (!isNaN(parsed) && parsed > maxTrfSeq) maxTrfSeq = parsed
                }
            }
            let currentTrfSeq = maxTrfSeq

            const activeAgreement = to.fromWarehouse.customerId
                ? await tx.consignmentAgreement.findFirst({
                    where: { customerId: to.fromWarehouse.customerId, status: 'ACTIVE' },
                    select: { id: true },
                })
                : null

            let totalExpected = 0
            let totalActual = 0
            const discrepancies: string[] = []

            for (const line of to.lines) {
                const lineInput = input.lines.find(l => l.lineId === line.id)
                const expectedQty = Number(line.qtyTransferred)
                const actualQty = lineInput != null ? Math.max(0, Number(lineInput.qtyReceived)) : expectedQty

                if (actualQty > expectedQty) {
                    throw new Error(`Số lượng thực nhận cho SKU ${line.product.skuCode} (${actualQty} chai) không được lớn hơn số lượng lệnh hoàn (${expectedQty} chai)`)
                }

                totalExpected += expectedQty
                totalActual += actualQty

                if (actualQty < expectedQty) {
                    discrepancies.push(`${line.product.skuCode}: dự kiến hoàn ${expectedQty}, thực nhận ${actualQty} (lệch ${expectedQty - actualQty} chai)`)
                }

                await tx.transferOrderLine.update({
                    where: { id: line.id },
                    data: { qtyReceived: actualQty },
                })

                if (actualQty <= 0) continue

                let destLocationId = defaultDestLocation.id
                if (lineInput?.locationId) {
                    const validLoc = await tx.location.findFirst({
                        where: { id: lineInput.locationId, warehouseId: to.toWarehouseId },
                        select: { id: true },
                    })
                    if (validLoc) destLocationId = validLoc.id
                }

                const whereLot: any = {
                    productId: line.productId,
                    status: 'AVAILABLE',
                    qtyAvailable: { gt: 0 },
                    location: { warehouseId: to.fromWarehouseId },
                }
                if (line.vintage) {
                    whereLot.vintage = line.vintage
                }

                const csgLots = await tx.stockLot.findMany({
                    where: whereLot,
                    orderBy: { receivedDate: 'asc' },
                })

                let remaining = actualQty
                for (const lot of csgLots) {
                    if (remaining <= 0) break
                    const take = Math.min(Number(lot.qtyAvailable), remaining)
                    const isFullyConsumed = Number(lot.qtyAvailable) === take
                    const updated = await tx.stockLot.updateMany({
                        where: { id: lot.id, qtyAvailable: { gte: take } },
                        data: {
                            qtyAvailable: { decrement: take },
                            ...(isFullyConsumed ? { status: 'CONSUMED' } : {}),
                        },
                    })
                    if (updated.count === 0) {
                        throw new Error(`Lô ${lot.lotNo} tại kho ký gửi vừa bị thay đổi đồng thời. Vui lòng thử lại.`)
                    }

                    const targetVintage = lot.vintage ?? line.vintage ?? null
                    const existingDestLot = await tx.stockLot.findFirst({
                        where: {
                            productId: line.productId,
                            locationId: destLocationId,
                            vintage: targetVintage,
                            ownerEntityId: lot.ownerEntityId,
                            shipmentId: lot.shipmentId,
                            status: 'AVAILABLE',
                        },
                    })

                    if (existingDestLot) {
                        await tx.stockLot.update({
                            where: { id: existingDestLot.id },
                            data: {
                                qtyReceived: { increment: take },
                                qtyAvailable: { increment: take },
                            },
                        })
                    } else {
                        const cleanLot = lot.lotNo.replace(/^TRF-/, '')
                        const baseLotNo = cleanLot
                            ? `TRF-${cleanLot}/${whCode}`
                            : `TRF-${String(++currentTrfSeq).padStart(6, '0')}`
                        let candidateLotNo = baseLotNo
                        let suffix = 1
                        while (existingLotNos.has(candidateLotNo)) {
                            suffix++
                            candidateLotNo = `${baseLotNo}-${suffix}`
                        }
                        existingLotNos.add(candidateLotNo)

                        await tx.stockLot.create({
                            data: {
                                lotNo: candidateLotNo,
                                ownerEntityId: lot.ownerEntityId,
                                productId: line.productId,
                                locationId: destLocationId,
                                shipmentId: lot.shipmentId,
                                qtyReceived: take,
                                qtyAvailable: take,
                                unitLandedCost: Number(lot.unitLandedCost || 0),
                                receivedDate: now,
                                vintage: targetVintage,
                                status: 'AVAILABLE',
                            },
                        })
                    }

                    remaining -= take
                }

                if (remaining > 0) {
                    throw new Error(`Kho ký gửi không đủ tồn kho cho SKU ${line.product.skuCode} (thiếu ${remaining} chai)`)
                }

                if (activeAgreement) {
                    const csgStock = await tx.consignmentStock.findUnique({
                        where: {
                            agreementId_productId: {
                                agreementId: activeAgreement.id,
                                productId: line.productId,
                            },
                        },
                    })
                    if (csgStock) {
                        await tx.consignmentStock.update({
                            where: { id: csgStock.id },
                            data: {
                                qtyConsigned: Math.max(0, Number(csgStock.qtyConsigned) - actualQty),
                                qtyRemaining: Math.max(0, Number(csgStock.qtyRemaining) - actualQty),
                            },
                        })
                    }
                }
            }

            let updatedNotes = to.notes || ''
            const nowStr = now.toLocaleString('vi-VN')
            const reportParts = [`[Kiểm đếm & nhập kho ${nowStr}]: Thực nhận ${totalActual}/${totalExpected} chai`]
            if (discrepancies.length > 0) {
                reportParts.push(`Chênh lệch: ${discrepancies.join('; ')}`)
            }
            if (input.receiptNotes?.trim()) {
                reportParts.push(`Ghi chú thủ kho: ${input.receiptNotes.trim()}`)
            }
            const reportStr = reportParts.join(' | ')
            updatedNotes = updatedNotes ? `${updatedNotes}\n${reportStr}` : reportStr

            await tx.transferOrder.update({
                where: { id: input.transferOrderId },
                data: {
                    status: 'RECEIVED',
                    receivedAt: now,
                    notes: updatedNotes,
                },
            })
        })

        await logAudit({
            userId: user.id,
            userName: user.name,
            action: 'CONFIRM',
            entityType: 'TransferOrder',
            entityId: input.transferOrderId,
            newValue: { status: 'RECEIVED', type: 'CONSIGNMENT_RETURN' },
        })

        revalidateCache('transfers')
        revalidateCache('wms')
        revalidateCache('consignment')
        revalidatePath('/dashboard/consignment')
        revalidatePath('/dashboard/transfers')
        revalidatePath('/dashboard/warehouse')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

export async function cancelConsignmentReturn(
    transferOrderId: string,
    reason?: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await requireAuth()
        if (
            !hasRole(
                user,
                'CEO', 'ADMIN', 'TRO_LY', 'CBO',
                'SALES_MGR', 'SALES_ADMIN', 'SALES_REP', 'THU_KHO', 'THU_KHO_TRUONG'
            ) &&
            !user.roles.includes('Operation Manager')
        ) {
            return { success: false, error: 'Tài khoản không có quyền hủy lệnh hoàn hàng ký gửi.' }
        }

        const to = await prisma.transferOrder.findUnique({
            where: { id: transferOrderId },
            include: { fromWarehouse: { select: { type: true } } },
        })
        if (!to) return { success: false, error: 'Không tìm thấy lệnh hoàn hàng' }
        if (to.fromWarehouse.type !== 'CONSIGNMENT') {
            return { success: false, error: 'Chỉ áp dụng hủy cho lệnh hoàn hàng từ Kho Ký Gửi' }
        }
        if (to.status !== 'CONFIRMED') {
            return { success: false, error: 'Chỉ có thể hủy lệnh đang ở trạng thái Chờ Kiểm Đếm' }
        }

        const noteAppend = reason?.trim() ? `Hủy lệnh: ${reason.trim()}` : 'Đã hủy lệnh hoàn hàng'
        await prisma.transferOrder.update({
            where: { id: transferOrderId },
            data: {
                status: 'CANCELLED',
                notes: to.notes ? `${to.notes}\n${noteAppend}` : noteAppend,
            },
        })

        await logAudit({
            userId: user.id,
            userName: user.name,
            action: 'UPDATE',
            entityType: 'TransferOrder',
            entityId: transferOrderId,
            newValue: { status: 'CANCELLED', reason: reason?.trim() || null },
        })

        revalidateCache('transfers')
        revalidateCache('consignment')
        revalidateCache('wms')
        revalidatePath('/dashboard/consignment')
        revalidatePath('/dashboard/transfers')
        revalidatePath('/dashboard/warehouse')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── Get Consignment Stock With Default Prices ──────────
export async function getConsignmentStockWithPrices(warehouseId: string): Promise<{
    productId: string
    skuCode: string
    productName: string
    vintage: number | null
    qtyAvailable: number
    defaultUnitPrice: number
    defaultDiscountPct: number
    defaultVatRate: number
}[]> {
    try {
        await requireAuth()
        const wh = await prisma.warehouse.findUnique({
            where: { id: warehouseId },
            select: { customerId: true },
        })
        const stockItems = await getWarehouseStockForTransfer(warehouseId)
        if (stockItems.length === 0) return []

        const productIds = Array.from(new Set(stockItems.map(s => s.productId)))

        const [csgSoLines, priceLines] = await Promise.all([
            wh?.customerId
                ? prisma.salesOrderLine.findMany({
                    where: {
                        productId: { in: productIds },
                        so: { customerId: wh.customerId, orderType: 'CONSIGNMENT', status: { not: 'CANCELLED' } },
                    },
                    orderBy: { so: { createdAt: 'desc' } },
                    select: {
                        productId: true,
                        vintage: true,
                        unitPrice: true,
                        lineDiscountPct: true,
                        vatRate: true,
                    },
                })
                : Promise.resolve([]),
            prisma.priceListLine.findMany({
                where: { productId: { in: productIds } },
                orderBy: { priceList: { effectiveDate: 'desc' } },
                select: { productId: true, unitPrice: true },
            }),
        ])

        return stockItems.map(item => {
            const matchedSoLine =
                csgSoLines.find(l => l.productId === item.productId && (l.vintage ?? null) === (item.vintage ?? null)) ||
                csgSoLines.find(l => l.productId === item.productId)
            const matchedPl = priceLines.find(p => p.productId === item.productId)
            const defaultUnitPrice = matchedSoLine
                ? Number(matchedSoLine.unitPrice)
                : (matchedPl ? Number(matchedPl.unitPrice) : 0)

            return {
                ...item,
                defaultUnitPrice,
                defaultDiscountPct: matchedSoLine ? Number(matchedSoLine.lineDiscountPct || 0) : 0,
                defaultVatRate: matchedSoLine ? Number(matchedSoLine.vatRate ?? 10) : 10,
            }
        })
    } catch {
        return []
    }
}

// ─── Sell from Consignment Warehouse (Generates Standard SO + DO + COGS; Accounting issues invoice) ──
export async function sellFromConsignmentWarehouse(input: {
    warehouseId: string
    sourceConsignmentSoId?: string
    legalEntityId?: string
    channel?: 'HORECA' | 'WHOLESALE_DISTRIBUTOR' | 'VIP_RETAIL' | 'DIRECT_INDIVIDUAL' | 'CORPORATE' | 'RETAIL'
    paymentTerm?: string
    shippingAddressId?: string | null
    orderDiscount?: number
    vatRate?: number
    notes?: string
    items: {
        productId: string
        qty: number
        vintage?: number | null
        unitPrice?: number
        lineDiscountPct?: number
        vatRate?: number
    }[]
}): Promise<{ success: boolean; soId?: string; soNo?: string; doNo?: string; error?: string }> {
    try {
        const user = await requireAuth()
        if (
            hasRole(user, 'THU_KHO', 'THU_KHO_TRUONG') &&
            !hasRole(user, 'CEO', 'ADMIN', 'TRO_LY', 'CBO', 'SALES_MGR', 'SALES_ADMIN', 'KE_TOAN', 'ACCOUNTANT', 'CHIEF_ACCOUNTANT') &&
            !user.roles.includes('Operation Manager')
        ) {
            return { success: false, error: 'Thủ kho không có quyền chốt bán tạo đơn bán từ kho ký gửi. Vui lòng chuyển Sales Admin hoặc Kế toán thực hiện.' }
        }

        const wh = await prisma.warehouse.findUnique({
            where: { id: input.warehouseId },
            include: {
                customer: { select: { id: true, name: true, parentId: true, channel: true, paymentTerm: true } },
            },
        })
        if (!wh) return { success: false, error: 'Kho ký gửi không tồn tại' }
        if (wh.type !== 'CONSIGNMENT') return { success: false, error: 'Kho được chọn không phải Kho Ký Gửi' }
        if (!wh.customerId) return { success: false, error: 'Kho này chưa được gắn với Khách hàng ký gửi nào' }
        if (!input.items || input.items.length === 0) return { success: false, error: 'Vui lòng chọn ít nhất 1 sản phẩm đã bán' }

        const sourceSO = input.sourceConsignmentSoId
            ? await prisma.salesOrder.findUnique({
                where: { id: input.sourceConsignmentSoId },
                select: {
                    id: true,
                    soNo: true,
                    legalEntityId: true,
                    channel: true,
                    paymentTerm: true,
                    shippingAddressId: true,
                    orderDiscount: true,
                    vatRate: true,
                    salesRepId: true,
                },
            })
            : null

        const now = new Date()
        const yyMm = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}`
        const [soNo, doNo, fallbackLegalEntity] = await Promise.all([
            generateNextDocCode(prisma.salesOrder, 'soNo', `SO-${yyMm}-`, 4),
            generateNextDocCode(prisma.deliveryOrder, 'doNo', `DO-${yyMm}-`, 4),
            prisma.legalEntity.findFirst({ select: { id: true } }),
        ])

        const resolvedLegalEntityId = input.legalEntityId || sourceSO?.legalEntityId || wh.legalEntityId || fallbackLegalEntity?.id
        if (!resolvedLegalEntityId) {
            return { success: false, error: 'Chưa xác định được Pháp nhân xuất hóa đơn cho đơn bán' }
        }

        const resolvedOrderDiscount = input.orderDiscount ?? Number(sourceSO?.orderDiscount ?? 0)
        const resolvedDefaultVatRate = input.vatRate ?? Number(sourceSO?.vatRate ?? 10)
        const resolvedChannel = input.channel || sourceSO?.channel || wh.customer?.channel || 'HORECA'
        const resolvedPaymentTerm = input.paymentTerm || sourceSO?.paymentTerm || wh.customer?.paymentTerm || 'NET30'
        const resolvedShippingAddressId = input.shippingAddressId !== undefined
            ? input.shippingAddressId
            : (sourceSO?.shippingAddressId ?? null)
        const resolvedSalesRepId = sourceSO?.salesRepId || user.id

        let subtotalAfterLineDiscount = 0
        const preparedLines: {
            productId: string
            qtyOrdered: number
            unitPrice: number
            priceSource: string
            lineDiscountPct: number
            vatRate: number
            vintage: number | null
            lineNet: number
        }[] = []

        for (const item of input.items) {
            const qty = Number(item.qty)
            if (!qty || qty <= 0) {
                return { success: false, error: 'Số lượng xuất bán phải lớn hơn 0' }
            }

            let unitPrice = item.unitPrice
            let priceSource = 'CONSIGNMENT_MANUAL'

            if (unitPrice === undefined || unitPrice === null || unitPrice <= 0) {
                const csgLine = await prisma.salesOrderLine.findFirst({
                    where: {
                        productId: item.productId,
                        so: { customerId: wh.customerId, orderType: 'CONSIGNMENT', status: { not: 'CANCELLED' } },
                    },
                    orderBy: { so: { createdAt: 'desc' } },
                    select: { unitPrice: true },
                })
                if (csgLine && Number(csgLine.unitPrice) > 0) {
                    unitPrice = Number(csgLine.unitPrice)
                    priceSource = 'CONSIGNMENT_SO'
                } else {
                    const pl = await prisma.priceListLine.findFirst({
                        where: { productId: item.productId },
                        orderBy: { priceList: { effectiveDate: 'desc' } },
                        select: { unitPrice: true },
                    })
                    if (pl && Number(pl.unitPrice) > 0) {
                        unitPrice = Number(pl.unitPrice)
                        priceSource = 'PRICE_LIST'
                    }
                }
            }

            if (unitPrice === undefined || unitPrice === null || unitPrice <= 0) {
                const prod = await prisma.product.findUnique({ where: { id: item.productId }, select: { skuCode: true } })
                return { success: false, error: `Vui lòng nhập đơn giá bán hợp lệ (> 0) cho SKU ${prod?.skuCode || item.productId}` }
            }

            const lineDiscountPct = Number(item.lineDiscountPct ?? 0)
            const vatRate = Number(item.vatRate ?? resolvedDefaultVatRate)
            const lineNet = qty * unitPrice * (1 - lineDiscountPct / 100)
            subtotalAfterLineDiscount += lineNet

            preparedLines.push({
                productId: item.productId,
                qtyOrdered: qty,
                unitPrice,
                priceSource,
                lineDiscountPct,
                vatRate,
                vintage: item.vintage ? Number(item.vintage) : null,
                lineNet,
            })
        }

        const totalAmount = Math.round(subtotalAfterLineDiscount * (1 - resolvedOrderDiscount / 100))
        const vatAmount = Math.round(
            preparedLines.reduce((sum, l) => {
                const discountedLineNet = l.lineNet * (1 - resolvedOrderDiscount / 100)
                return sum + (discountedLineNet * l.vatRate) / 100
            }, 0)
        )

        const { generateDeliveryOrderCOGSJournal } = await import('../finance/actions')

        const result = await prisma.$transaction(async (tx) => {
            const doLineCreates: {
                productId: string
                lotId: string
                locationId: string
                qtyPicked: number
                qtyShipped: number
            }[] = []

            for (const item of preparedLines) {
                let remaining = item.qtyOrdered
                const whereLot: any = {
                    productId: item.productId,
                    status: 'AVAILABLE',
                    qtyAvailable: { gt: 0 },
                    location: { warehouseId: input.warehouseId },
                }
                if (item.vintage) {
                    whereLot.vintage = item.vintage
                }

                const lots = await tx.stockLot.findMany({
                    where: whereLot,
                    orderBy: { receivedDate: 'asc' },
                })

                const totalAvail = lots.reduce((sum, l) => sum + Number(l.qtyAvailable), 0)
                if (totalAvail < remaining) {
                    const prod = await tx.product.findUnique({ where: { id: item.productId }, select: { skuCode: true } })
                    throw new Error(`Kho ký gửi không đủ tồn kho cho SKU ${prod?.skuCode || item.productId} (còn ${totalAvail} chai, bán ${remaining} chai)`)
                }

                for (const lot of lots) {
                    if (remaining <= 0) break
                    const take = Math.min(Number(lot.qtyAvailable), remaining)
                    const isFullyConsumed = Number(lot.qtyAvailable) === take
                    const updated = await tx.stockLot.updateMany({
                        where: { id: lot.id, qtyAvailable: { gte: take } },
                        data: {
                            qtyAvailable: { decrement: take },
                            ...(isFullyConsumed ? { status: 'CONSUMED' } : {}),
                        },
                    })
                    if (updated.count === 0) {
                        throw new Error(`Lô ${lot.lotNo} tại kho ký gửi vừa bị thay đổi đồng thời. Vui lòng thử lại.`)
                    }

                    doLineCreates.push({
                        productId: item.productId,
                        lotId: lot.id,
                        locationId: lot.locationId,
                        qtyPicked: take,
                        qtyShipped: take,
                    })
                    remaining -= take
                }
            }

            const defaultNotes = sourceSO
                ? `Chốt bán từ kho ký gửi (Đơn gốc ${sourceSO.soNo})`
                : 'Xuất bán từ kho ký gửi khách hàng'

            const so = await tx.salesOrder.create({
                data: {
                    soNo,
                    customerId: wh.customerId!,
                    warehouseId: wh.id,
                    channel: resolvedChannel as any,
                    legalEntityId: resolvedLegalEntityId,
                    salesRepId: resolvedSalesRepId,
                    shippingAddressId: resolvedShippingAddressId,
                    orderType: 'STANDARD',
                    status: 'DELIVERED',
                    paymentTerm: resolvedPaymentTerm,
                    orderDiscount: resolvedOrderDiscount,
                    vatRate: resolvedDefaultVatRate,
                    vatAmount,
                    totalAmount,
                    notes: input.notes?.trim() || defaultNotes,
                    lines: {
                        create: preparedLines.map(l => ({
                            productId: l.productId,
                            qtyOrdered: l.qtyOrdered,
                            unitPrice: l.unitPrice,
                            priceSource: l.priceSource,
                            lineDiscountPct: l.lineDiscountPct,
                            vatRate: l.vatRate,
                            vintage: l.vintage,
                        })),
                    },
                },
            })

            const doRecord = await tx.deliveryOrder.create({
                data: {
                    doNo,
                    soId: so.id,
                    warehouseId: wh.id,
                    status: 'DELIVERED',
                    lines: {
                        create: doLineCreates,
                    },
                },
            })

            const journalResult = await generateDeliveryOrderCOGSJournal(doRecord.id, user.id, tx)
            if (!journalResult.success) {
                throw new Error(journalResult.error || 'Lỗi sinh bút toán giá vốn hàng bán (632/156)')
            }

            const activeAgreement = await tx.consignmentAgreement.findFirst({
                where: { customerId: wh.customerId!, status: 'ACTIVE' },
                select: { id: true },
            })
            if (activeAgreement) {
                for (const item of preparedLines) {
                    const csgStock = await tx.consignmentStock.findUnique({
                        where: {
                            agreementId_productId: {
                                agreementId: activeAgreement.id,
                                productId: item.productId,
                            },
                        },
                    })
                    if (csgStock) {
                        await tx.consignmentStock.update({
                            where: { id: csgStock.id },
                            data: {
                                qtySold: { increment: item.qtyOrdered },
                                qtyRemaining: Math.max(0, Number(csgStock.qtyRemaining) - item.qtyOrdered),
                            },
                        })
                    }
                }
            }

            return { soId: so.id, soNo: so.soNo, doNo: doRecord.doNo }
        })

        await logAudit({
            userId: user.id,
            userName: user.name,
            action: 'CREATE',
            entityType: 'SalesOrder',
            entityId: result.soId,
            newValue: {
                soNo: result.soNo,
                doNo: result.doNo,
                fromConsignmentWarehouseId: wh.id,
                sourceConsignmentSoId: input.sourceConsignmentSoId ?? null,
                totalAmount,
                vatAmount,
            },
        })

        revalidateCache('sales')
        revalidateCache('wms')
        revalidateCache('consignment')
        revalidateCache('finance')
        revalidatePath('/dashboard/consignment')
        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard/warehouse')
        revalidatePath('/dashboard/finance')

        return { success: true, ...result }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── 1-Click Consignment Order Settlement (Short-term 1–5d & Long-term) ──
export type ConsignmentSettlementOrderData = {
    soId: string
    soNo: string
    status: string
    customerId: string
    customerName: string
    customerCode: string
    legalEntityId: string
    legalEntityCode: string | null
    paymentTerm: string
    orderDiscount: number
    vatRate: number
    consignmentWarehouseId: string
    consignmentWarehouseCode: string
    consignmentWarehouseName: string
    internalWarehouses: { id: string; code: string; name: string }[]
    lines: {
        productId: string
        skuCode: string
        productName: string
        vintage: number | null
        qtyOrdered: number
        qtyAvailableInCsgWh: number
        unitPrice: number
        lineDiscountPct: number
        vatRate: number
    }[]
}

export async function getConsignmentOrderForSettlement(
    soId: string
): Promise<{ success: boolean; data?: ConsignmentSettlementOrderData; error?: string }> {
    try {
        await requireAuth()
        const so = await prisma.salesOrder.findUnique({
            where: { id: soId },
            include: {
                customer: { select: { id: true, name: true, code: true } },
                legalEntity: { select: { id: true, code: true } },
                lines: {
                    include: {
                        product: { select: { id: true, skuCode: true, productName: true } },
                    },
                },
            },
        })
        if (!so) return { success: false, error: 'Không tìm thấy Đơn Ký Gửi' }
        if ((so as any).orderType !== 'CONSIGNMENT') {
            return { success: false, error: 'Đơn hàng này không phải Đơn Ký Gửi' }
        }

        const csgWh = await prisma.warehouse.findFirst({
            where: { customerId: so.customerId, type: 'CONSIGNMENT' },
            select: { id: true, code: true, name: true },
        })
        if (!csgWh) {
            return { success: false, error: 'Khách hàng này chưa có Kho Ký Gửi (hàng chưa được xuất giao hoặc chưa khởi tạo kho)' }
        }

        const [csgStock, internalWarehouses] = await Promise.all([
            getWarehouseStockForTransfer(csgWh.id),
            getInternalWarehouses(),
        ])

        const lines = so.lines.map(l => {
            const matchedLot =
                csgStock.find(s => s.productId === l.productId && (s.vintage ?? null) === (l.vintage ?? null)) ||
                csgStock.find(s => s.productId === l.productId)
            return {
                productId: l.productId,
                skuCode: l.product.skuCode,
                productName: l.product.productName,
                vintage: l.vintage,
                qtyOrdered: Number(l.qtyOrdered),
                qtyAvailableInCsgWh: matchedLot ? matchedLot.qtyAvailable : 0,
                unitPrice: Number(l.unitPrice),
                lineDiscountPct: Number(l.lineDiscountPct || 0),
                vatRate: Number(l.vatRate ?? so.vatRate ?? 10),
            }
        })

        return {
            success: true,
            data: serialize({
                soId: so.id,
                soNo: so.soNo,
                status: so.status,
                customerId: so.customerId,
                customerName: so.customer.name,
                customerCode: so.customer.code,
                legalEntityId: so.legalEntityId,
                legalEntityCode: so.legalEntity?.code || null,
                paymentTerm: so.paymentTerm,
                orderDiscount: Number(so.orderDiscount || 0),
                vatRate: Number(so.vatRate ?? 10),
                consignmentWarehouseId: csgWh.id,
                consignmentWarehouseCode: csgWh.code,
                consignmentWarehouseName: csgWh.name,
                internalWarehouses,
                lines,
            }),
        }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

export async function settleConsignmentOrder(input: {
    consignmentSoId: string
    returnToWarehouseId?: string
    notes?: string
    lines: {
        productId: string
        vintage?: number | null
        qtySold: number
        qtyReturn: number
        unitPrice: number
        lineDiscountPct?: number
        vatRate?: number
    }[]
}): Promise<{
    success: boolean
    soId?: string
    soNo?: string
    doNo?: string
    returnTransferNo?: string
    returnTransferId?: string
    error?: string
}> {
    try {
        await requireAuth()
        const prep = await getConsignmentOrderForSettlement(input.consignmentSoId)
        if (!prep.success || !prep.data) {
            return { success: false, error: prep.error || 'Không thể tải thông tin đơn ký gửi' }
        }
        const ctx = prep.data

        const soldItems = input.lines.filter(l => Number(l.qtySold) > 0)
        const returnItems = input.lines.filter(l => Number(l.qtyReturn) > 0)

        if (soldItems.length === 0 && returnItems.length === 0) {
            return { success: false, error: 'Vui lòng nhập ít nhất 1 chai Đã Dùng (Xuất bán) hoặc Hoàn Về Kho' }
        }

        // Upfront validation across both operations before committing either
        for (const l of input.lines) {
            const qtySold = Number(l.qtySold || 0)
            const qtyReturn = Number(l.qtyReturn || 0)
            if (qtySold < 0 || qtyReturn < 0) {
                return { success: false, error: 'Số lượng không được âm' }
            }
            const refLine =
                ctx.lines.find(cl => cl.productId === l.productId && (cl.vintage ?? null) === (l.vintage ?? null)) ||
                ctx.lines.find(cl => cl.productId === l.productId)
            const avail = refLine?.qtyAvailableInCsgWh ?? 0
            if (qtySold + qtyReturn > avail) {
                return {
                    success: false,
                    error: `SKU ${refLine?.skuCode || l.productId}: Tổng SL bán (${qtySold}) + hoàn (${qtyReturn}) vượt quá tồn kho ký gửi hiện tại (${avail} chai)`,
                }
            }
        }

        if (returnItems.length > 0 && !input.returnToWarehouseId) {
            return { success: false, error: 'Vui lòng chọn Kho Nội Bộ nhận hàng hoàn trả' }
        }

        let createdSoId: string | undefined
        let createdSoNo: string | undefined
        let createdDoNo: string | undefined
        let createdReturnNo: string | undefined
        let createdReturnId: string | undefined

        if (soldItems.length > 0) {
            const saleRes = await sellFromConsignmentWarehouse({
                warehouseId: ctx.consignmentWarehouseId,
                sourceConsignmentSoId: ctx.soId,
                notes: input.notes?.trim()
                    ? `${input.notes.trim()} (Tất toán đơn ký gửi ${ctx.soNo})`
                    : `Xuất bán hàng đã dùng từ đơn ký gửi ${ctx.soNo}`,
                items: soldItems.map(i => ({
                    productId: i.productId,
                    qty: Number(i.qtySold),
                    vintage: i.vintage ?? null,
                    unitPrice: Number(i.unitPrice),
                    lineDiscountPct: i.lineDiscountPct,
                    vatRate: i.vatRate,
                })),
            })
            if (!saleRes.success) {
                return { success: false, error: saleRes.error || 'Lỗi khi tạo đơn bán từ kho ký gửi' }
            }
            createdSoId = saleRes.soId
            createdSoNo = saleRes.soNo
            createdDoNo = saleRes.doNo
        }

        if (returnItems.length > 0 && input.returnToWarehouseId) {
            const retRes = await createConsignmentReturn({
                fromWarehouseId: ctx.consignmentWarehouseId,
                toWarehouseId: input.returnToWarehouseId,
                sourceConsignmentSoNo: ctx.soNo,
                notes: input.notes?.trim()
                    ? `${input.notes.trim()} (Hoàn từ đơn ký gửi ${ctx.soNo})`
                    : `Hoàn hàng thừa từ đơn ký gửi ${ctx.soNo}`,
                lines: returnItems.map(i => ({
                    productId: i.productId,
                    qtyTransferred: Number(i.qtyReturn),
                    vintage: i.vintage ?? null,
                })),
            })
            if (!retRes.success) {
                return {
                    success: false,
                    soId: createdSoId,
                    soNo: createdSoNo,
                    doNo: createdDoNo,
                    error: retRes.error || 'Lỗi khi tạo lệnh hoàn hàng ký gửi',
                }
            }
            createdReturnNo = retRes.transferNo
            createdReturnId = retRes.transferOrderId
        }

        return {
            success: true,
            soId: createdSoId,
            soNo: createdSoNo,
            doNo: createdDoNo,
            returnTransferNo: createdReturnNo,
            returnTransferId: createdReturnId,
        }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── Get Consignment Orders (Full SalesOrder format with CONSIGNMENT type or CSG settlement) ───
export type ConsignmentOrderRow = {
    id: string
    soNo: string
    orderType: string
    status: string
    customerId: string
    customerName: string
    customerCode: string
    legalEntityCode: string | null
    legalEntityName: string | null
    warehouseId: string | null
    warehouseCode: string | null
    warehouseName: string | null
    salesRepName: string
    paymentTerm: string
    totalAmount: number
    vatAmount: number
    orderDiscount: number
    totalQty: number
    lineCount: number
    shippingAddress: string | null
    receiverPhone: string | null
    notes: string | null
    latestInvoiceNo: string | null
    latestInvoiceStatus: string | null
    createdAt: Date
}

export async function getConsignmentOrders(): Promise<ConsignmentOrderRow[]> {
    const orders = await prisma.salesOrder.findMany({
        where: {
            OR: [
                { orderType: 'CONSIGNMENT' as any },
                { soNo: { startsWith: 'SO-CSG-' } },
                { warehouse: { type: 'CONSIGNMENT' } },
            ],
        },
        include: {
            customer: {
                select: {
                    id: true,
                    name: true,
                    code: true,
                    receiverPhone: true,
                    purchasingPhone: true,
                    addresses: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }], take: 1 },
                },
            },
            legalEntity: { select: { code: true, name: true } },
            warehouse: { select: { id: true, code: true, name: true } },
            salesRep: { select: { name: true } },
            shippingAddress: true,
            lines: { select: { qtyOrdered: true } },
            arInvoices: {
                where: { status: { not: 'CANCELLED' } },
                orderBy: { createdAt: 'desc' },
                take: 1,
                select: { invoiceNo: true, status: true },
            },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
    })

    return orders.map(o => {
        const addr = o.shippingAddress || o.customer.addresses?.[0]
        const fullAddr = addr
            ? [addr.address, addr.ward, addr.district, addr.city].filter(Boolean).join(', ')
            : null
        const latestInv = o.arInvoices?.[0]
        return {
            id: o.id,
            soNo: o.soNo,
            orderType: (o as any).orderType || 'STANDARD',
            status: o.status,
            customerId: o.customerId,
            customerName: o.customer.name,
            customerCode: o.customer.code,
            legalEntityCode: o.legalEntity?.code || null,
            legalEntityName: o.legalEntity?.name || null,
            warehouseId: o.warehouse?.id || null,
            warehouseCode: o.warehouse?.code || null,
            warehouseName: o.warehouse?.name || null,
            salesRepName: o.salesRep?.name || '—',
            paymentTerm: o.paymentTerm,
            totalAmount: Number(o.totalAmount),
            vatAmount: Number(o.vatAmount || 0),
            orderDiscount: Number(o.orderDiscount || 0),
            totalQty: o.lines.reduce((s, l) => s + Number(l.qtyOrdered), 0),
            lineCount: o.lines.length,
            shippingAddress: fullAddr,
            receiverPhone: o.customer.receiverPhone || o.customer.purchasingPhone || null,
            notes: o.notes,
            latestInvoiceNo: latestInv?.invoiceNo || null,
            latestInvoiceStatus: latestInv?.status || null,
            createdAt: o.createdAt,
        }
    })
}


