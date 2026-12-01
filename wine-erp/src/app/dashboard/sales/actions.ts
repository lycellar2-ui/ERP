'use server'

import { prisma } from '@/lib/db'
import { cached, revalidateCache } from '@/lib/cache'
import { revalidatePath } from 'next/cache'
import { generateSoNo, parseDateWithCurrentTime } from '@/lib/utils'
import { logAudit } from '@/lib/audit'
import { submitForApproval } from '@/lib/approval'
import { notifySOApprovalRequired, notifySOCreated, notifySOPendingAdmin, notifySOPendingCEO, notifySOPendingAccounting, notifySOConfirmed } from '@/lib/notifications'
import { SOCreateSchema, parseOrThrow } from '@/lib/validations'
import { serialize } from '@/lib/serialize'
import { requireAuth, getCurrentUser, hasRole } from '@/lib/session'
import * as XLSX from 'xlsx'
import { calculateVnptInvoiceTotals } from '@/lib/vnpt/xml-builder'
import { parseTradeVisitScope } from '../proposals/constants'

export type SOStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'PENDING_ACCOUNTING' | 'CONFIRMED' | 'PARTIALLY_DELIVERED' | 'DELIVERED' | 'INVOICED' | 'PAID' | 'CANCELLED'
export type SalesChannel = 'HORECA' | 'WHOLESALE_DISTRIBUTOR' | 'VIP_RETAIL' | 'DIRECT_INDIVIDUAL' | 'CORPORATE' | 'RETAIL'
export type SOType = 'STANDARD' | 'TASTING' | 'SAMPLE' | 'CONSIGNMENT'
export type SODeliveryStatus = 'UNDELIVERED' | 'PREPARING' | 'PARTIALLY_DELIVERED' | 'DELIVERED'

export interface SalesOrderRow {
    id: string
    soNo: string
    invoiceNo?: string | null
    isInvoiceExempt?: boolean
    invoiceExemptReason?: string | null
    invoiceExemptBy?: string | null
    invoiceExemptAt?: Date | string | null
    customerName: string
    customerCode: string
    channel: SalesChannel
    status: SOStatus
    deliveryStatus: SODeliveryStatus
    totalQtyOrdered?: number
    totalQtyShipped?: number
    orderType?: SOType
    isConsignmentSettlement?: boolean
    proposalId?: string | null
    proposalNo?: string | null
    proposalTitle?: string | null
    totalAmount: number
    orderDiscount: number
    paymentTerm: string
    salesRepName: string
    legalEntityId?: string | null
    legalEntityName: string | null
    legalEntityCode: string | null
    lineCount: number
    notes: string | null
    createdAt: Date
    approvalStep?: number | null
}

export interface SOLineCreate {
    productId: string
    qtyOrdered: number
    unitPrice: number
    lineDiscountPct?: number
    priceSource?: string
    vatRate?: number
    customerItemCode?: string | null
}

export interface SOCreateInput {
    orderDate?: string | Date
    customerId: string
    salesRepId: string
    channel: SalesChannel
    paymentTerm: string
    shippingAddressId?: string
    orderDiscount?: number
    notes?: string
    legalEntityId: string
    orderType?: SOType
    proposalId?: string
    lines: SOLineCreate[]
}

// ── Fetch list (with sort, date range) ────────────
export async function getSalesOrders(filters: {
    status?: SOStatus
    search?: string
    page?: number
    pageSize?: number
    sortBy?: 'createdAt' | 'totalAmount' | 'soNo'
    sortDir?: 'asc' | 'desc'
    dateFrom?: string
    dateTo?: string
    salesRepId?: string
    channel?: SalesChannel
    legalEntityId?: string
    warehouseId?: string
    paymentTerm?: string
    pendingAction?: boolean
    orderType?: SOType | 'ALL'
    invoiceFilter?: 'ALL' | 'INVOICED' | 'EXEMPT' | 'PENDING'
} = {}): Promise<{ rows: SalesOrderRow[]; total: number }> {
    const { 
        status, search, page = 1, pageSize = 20, sortBy = 'createdAt', sortDir = 'desc', 
        dateFrom, dateTo, salesRepId, channel, legalEntityId, warehouseId, paymentTerm, pendingAction, orderType, invoiceFilter
    } = filters

    const user = await getCurrentUser()
    const userId = user?.id ?? 'anonymous'
    const cacheKey = `sales:orders:list:${userId}:${status || 'all'}:${search || 'none'}:${page}:${pageSize}:${sortBy}:${sortDir}:${dateFrom || 'none'}:${dateTo || 'none'}:${salesRepId || 'all'}:${channel || 'all'}:${legalEntityId || 'all'}:${warehouseId || 'all'}:${paymentTerm || 'all'}:${pendingAction ? 'true' : 'false'}:${orderType || 'all'}:${invoiceFilter || 'all'}`

    const fetchData = async () => {
        const skip = (page - 1) * pageSize
        
        const params: any[] = []
        let paramIndex = 1
        const conditions: string[] = []

        if (user && hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')) {
            conditions.push(`so."salesRepId" = $${paramIndex++}`)
            params.push(user.id)
        } else if (salesRepId) {
            conditions.push(`so."salesRepId" = $${paramIndex++}`)
            params.push(salesRepId)
        }

        if (status) {
            conditions.push(`so.status = $${paramIndex++}`)
            params.push(status)
        }

        if (channel) {
            conditions.push(`so.channel = $${paramIndex++}`)
            params.push(channel)
        }

        if (orderType && orderType !== 'ALL') {
            conditions.push(`so."orderType" = $${paramIndex++}`)
            params.push(orderType)
        }

        if (legalEntityId) {
            conditions.push(`so."legalEntityId" = $${paramIndex++}`)
            params.push(legalEntityId)
        }

        if (warehouseId) {
            conditions.push(`so."warehouseId" = $${paramIndex++}`)
            params.push(warehouseId)
        }

        if (paymentTerm) {
            conditions.push(`so."paymentTerm" = $${paramIndex++}`)
            params.push(paymentTerm)
        }

        if (pendingAction) {
            conditions.push(`so.status IN ('PENDING_APPROVAL', 'PENDING_ACCOUNTING')`)
        }

        if (invoiceFilter === 'INVOICED') {
            conditions.push(`EXISTS (SELECT 1 FROM ar_invoices inv WHERE inv."soId" = so.id)`)
        } else if (invoiceFilter === 'EXEMPT') {
            conditions.push(`so."isInvoiceExempt" = true`)
        } else if (invoiceFilter === 'PENDING') {
            conditions.push(`(so."isInvoiceExempt" = false OR so."isInvoiceExempt" IS NULL) AND NOT EXISTS (SELECT 1 FROM ar_invoices inv WHERE inv."soId" = so.id)`)
        }

        if (search) {
            conditions.push(`(so."soNo" ILIKE $${paramIndex} OR c.name ILIKE $${paramIndex} OR c.code ILIKE $${paramIndex} OR EXISTS (SELECT 1 FROM ar_invoices inv WHERE inv."soId" = so.id AND inv."invoiceNo" ILIKE $${paramIndex}))`)
            params.push(`%${search}%`)
            paramIndex++
        }

        if (dateFrom) {
            conditions.push(`so."createdAt" >= $${paramIndex++}`)
            params.push(new Date(dateFrom))
        }
        if (dateTo) {
            conditions.push(`so."createdAt" <= $${paramIndex++}`)
            params.push(new Date(dateTo + 'T23:59:59.999Z'))
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

        // Sort validation
        const validSortFields = ['createdAt', 'totalAmount', 'soNo']
        const validSortDirs = ['asc', 'desc']
        
        const validatedSortBy = validSortFields.includes(sortBy) ? sortBy : 'createdAt'
        const validatedSortDir = validSortDirs.includes(sortDir.toLowerCase()) ? sortDir.toLowerCase() : 'desc'

        let sortCol = `so."createdAt"`
        if (validatedSortBy === 'totalAmount') sortCol = `so."totalAmount"`
        if (validatedSortBy === 'soNo') sortCol = `so."soNo"`

        const limitIndex = paramIndex++
        const offsetIndex = paramIndex++
        const queryParams = [...params, pageSize, skip]

        const query = `
            SELECT so.id, so."soNo", so."totalAmount", so.channel, so.status, so."paymentTerm", so."orderDiscount", NULL as notes, so."createdAt", 
                   so."orderType", so."proposalId", p."proposalNo" as proposal_no, p.title as proposal_title,
                   w.type as warehouse_type,
                   so."isInvoiceExempt", so."invoiceExemptReason", so."invoiceExemptBy", so."invoiceExemptAt",
                   c.name as customer_name, c.code as customer_code,
                   u.name as sales_rep_name,
                   so."legalEntityId" as legal_entity_id,
                   le.name as legal_entity_name, le.code as legal_entity_code,
                   (SELECT COUNT(*)::int FROM sales_order_lines sol WHERE sol."soId" = so.id) as line_count,
                   (SELECT string_agg(inv."invoiceNo", ', ' ORDER BY inv."createdAt" ASC) FROM ar_invoices inv WHERE inv."soId" = so.id) as invoice_no,
                   (SELECT COALESCE(SUM(sol."qtyOrdered"), 0)::float FROM sales_order_lines sol WHERE sol."soId" = so.id) as total_qty_ordered,
                   (SELECT COALESCE(SUM(dol."qtyShipped"), 0)::float FROM delivery_order_lines dol JOIN delivery_orders do_item ON do_item.id = dol."doId" WHERE do_item."soId" = so.id AND do_item.status IN ('SHIPPED', 'DELIVERED')) as total_qty_shipped,
                   (SELECT COUNT(*)::int FROM delivery_orders do_item WHERE do_item."soId" = so.id AND do_item.status IN ('DRAFT', 'PICKING', 'PACKED')) as draft_do_count
            FROM sales_orders so
            JOIN customers c ON c.id = so."customerId"
            JOIN users u ON u.id = so."salesRepId"
            JOIN legal_entities le ON le.id = so."legalEntityId"
            LEFT JOIN warehouses w ON w.id = so."warehouseId"
            LEFT JOIN proposals p ON p.id = so."proposalId"
            ${whereClause}
            ORDER BY ${sortCol} ${validatedSortDir}, so."createdAt" DESC, so."id" DESC
            LIMIT $${limitIndex} OFFSET $${offsetIndex}
        `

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

        const [orders, countResult] = await Promise.all([
            prisma.$queryRawUnsafe<any[]>(query, ...queryParams),
            prisma.$queryRawUnsafe<any[]>(countQuery, ...params),
        ])

        const total = countResult[0]?.total ?? 0

        const orderIds = orders.map((o: any) => o.id)
        const approvalRequests = await prisma.approvalRequest.findMany({
            where: { docType: 'SALES_ORDER', docId: { in: orderIds }, status: 'PENDING' },
            select: { docId: true, currentStep: true }
        })
        const approvalMap = Object.fromEntries(approvalRequests.map(r => [r.docId, r.currentStep]))

        return {
            rows: orders.map((o: any) => {
                const totalOrdered = Number(o.total_qty_ordered || 0)
                const totalShipped = Number(o.total_qty_shipped || 0)
                const draftDoCount = Number(o.draft_do_count || 0)

                let deliveryStatus: SODeliveryStatus = 'UNDELIVERED'
                if (o.status === 'DELIVERED' || (totalShipped >= totalOrdered && totalOrdered > 0)) {
                    deliveryStatus = 'DELIVERED'
                } else if (totalShipped > 0) {
                    deliveryStatus = 'PARTIALLY_DELIVERED'
                } else if (draftDoCount > 0) {
                    deliveryStatus = 'PREPARING'
                } else {
                    deliveryStatus = 'UNDELIVERED'
                }

                return {
                    id: o.id,
                    soNo: o.soNo,
                    invoiceNo: o.invoice_no || null,
                    isInvoiceExempt: Boolean(o.isInvoiceExempt),
                    invoiceExemptReason: o.invoiceExemptReason || null,
                    invoiceExemptBy: o.invoiceExemptBy || null,
                    invoiceExemptAt: o.invoiceExemptAt ? new Date(o.invoiceExemptAt) : null,
                    customerName: o.customer_name,
                    customerCode: o.customer_code,
                    channel: o.channel as SalesChannel,
                    status: o.status as SOStatus,
                    deliveryStatus,
                    totalQtyOrdered: totalOrdered,
                    totalQtyShipped: totalShipped,
                    orderType: (o.orderType as SOType) || 'STANDARD',
                    isConsignmentSettlement: ((o.orderType as SOType) || 'STANDARD') === 'STANDARD' && o.warehouse_type === 'CONSIGNMENT',
                    proposalId: o.proposalId || null,
                    proposalNo: o.proposal_no || null,
                    proposalTitle: o.proposal_title || null,
                    totalAmount: Number(o.totalAmount),
                    orderDiscount: Number(o.orderDiscount),
                    paymentTerm: o.paymentTerm,
                    salesRepName: o.sales_rep_name,
                    legalEntityId: o.legal_entity_id ?? null,
                    legalEntityName: o.legal_entity_name,
                    legalEntityCode: o.legal_entity_code,
                    lineCount: o.line_count,
                    notes: null,
                    createdAt: o.createdAt,
                    approvalStep: approvalMap[o.id] ?? null,
                }
            }),
            total,
        }
    }

    return fetchData()
}

// ── Fetch single SO detail ───────────────────────
export async function getSalesOrderDetail(id: string) {
    const user = await requireAuth()
    const raw = await prisma.salesOrder.findUnique({
        where: { id },
        include: {
            legalEntity: true,
            warehouse: true,
            proposal: { select: { id: true, proposalNo: true, title: true, status: true, estimatedAmount: true } },
            customer: { select: { id: true, name: true, code: true, creditLimit: true, paymentTerm: true, channel: true, taxId: true, vatCompanyName: true, vatAddress: true, vatEmail: true, receiverName: true, receiverPhone: true, purchasingName: true, purchasingPhone: true, deliveryNotes: true, contacts: { select: { name: true, phone: true, isPrimary: true } }, addresses: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }], take: 1 }, parent: { select: { id: true, name: true, code: true, taxId: true, vatCompanyName: true, vatAddress: true, vatEmail: true, addresses: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }], take: 1 } } } } },
            salesRep: { select: { id: true, name: true } },
            shippingAddress: true,
            lines: {
                include: {
                    product: {
                        include: {
                            media: {
                                where: { isPrimary: true },
                                select: { url: true }
                            },
                            profile: {
                                select: { grapes: true }
                            }
                        }
                    },
                },
            },
            deliveryOrders: { select: { id: true, doNo: true, status: true } },
            arInvoices: { select: { id: true, invoiceNo: true, status: true, amount: true, dueDate: true, notes: true } },
        },
    })
    if (!raw) return null

    if (user && hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')) {
        if (raw.salesRepId !== user.id) {
            throw new Error('Bạn không có quyền xem đơn hàng của Sales khác.')
        }
    }

    const approvalReq = await prisma.approvalRequest.findFirst({
        where: { docType: 'SALES_ORDER', docId: id, status: 'PENDING' },
        select: { currentStep: true }
    })

    // Auto-resolve customer product codes for lines if missing
    const custIds = [raw.customerId, (raw.customer as any)?.parentId].filter(Boolean) as string[]
    const custCodes = await prisma.customerProductCode.findMany({
        where: { customerId: { in: custIds } }
    })
    const custCodeMap = new Map(custCodes.map(c => [c.productId, c.customerCode]))

    const linesWithCodes = raw.lines.map(l => ({
        ...l,
        customerItemCode: l.customerItemCode || custCodeMap.get(l.productId) || null
    }))

    return serialize({
        ...raw,
        lines: linesWithCodes,
        approvalStep: approvalReq?.currentStep ?? null
    })
}

// ── Combined detail + margin (single server action, 2 queries instead of N+1) ──
export async function getSalesOrderDetailWithMargin(id: string): Promise<{
    detail: Awaited<ReturnType<typeof getSalesOrderDetail>>
    margin: SOMarginData | null
}> {
    const user = await requireAuth()
    const detail = await prisma.salesOrder.findUnique({
        where: { id },
        include: {
            legalEntity: true,
            warehouse: true,
            proposal: { select: { id: true, proposalNo: true, title: true, status: true, estimatedAmount: true } },
            customer: { select: { id: true, name: true, code: true, creditLimit: true, paymentTerm: true, channel: true, taxId: true, vatCompanyName: true, vatAddress: true, vatEmail: true, receiverName: true, receiverPhone: true, purchasingName: true, purchasingPhone: true, deliveryNotes: true, contacts: { select: { name: true, phone: true, isPrimary: true } }, addresses: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }], take: 1 }, parent: { select: { id: true, name: true, code: true, taxId: true, vatCompanyName: true, vatAddress: true, vatEmail: true, addresses: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }], take: 1 } } } } },
            salesRep: { select: { id: true, name: true } },
            shippingAddress: true,
            lines: {
                include: {
                    product: {
                        include: {
                            media: {
                                where: { isPrimary: true },
                                select: { url: true }
                            },
                            profile: {
                                select: { grapes: true }
                            }
                        }
                    },
                },
            },
            deliveryOrders: { select: { id: true, doNo: true, status: true } },
            arInvoices: { select: { id: true, invoiceNo: true, status: true, amount: true, dueDate: true, notes: true } },
        },
    })
    if (!detail) return { detail: null, margin: null }

    if (user && hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')) {
        if (detail.salesRepId !== user.id) {
            throw new Error('Bạn không có quyền xem đơn hàng của Sales khác.')
        }
    }

    const canSeeMargin = hasRole(user, 'CEO', 'Kế Toán', 'KE_TOAN', 'Sales Manager', 'SALES_MGR')

    const approvalReq = await prisma.approvalRequest.findFirst({
        where: { docType: 'SALES_ORDER', docId: id, status: 'PENDING' },
        select: { currentStep: true }
    })

    const detailWithStep = {
        ...detail,
        approvalStep: approvalReq?.currentStep ?? null
    }

    if (!canSeeMargin) {
        return serialize({
            detail: detailWithStep,
            margin: null
        })
    }

    // Single batch query for ALL product costs (eliminates N+1)
    // Single batch query for ALL product costs & margin price fallback (eliminates N+1)
    const productIds = [...new Set(detail.lines.map(l => l.productId))]
    const [allLots, marginPrices] = await Promise.all([
        prisma.stockLot.findMany({
            where: { productId: { in: productIds }, qtyAvailable: { gt: 0 } },
            select: { productId: true, qtyAvailable: true, unitLandedCost: true },
        }),
        prisma.productMarginPrice.findMany({
            where: { productId: { in: productIds } },
            select: { productId: true, costPrice: true },
        }),
    ])

    const marginCostMap = Object.fromEntries(marginPrices.map(m => [m.productId, Number(m.costPrice)]))

    // Build cost map from batch result (StockLot weighted avg -> fallback to ProductMarginPrice)
    const costMap: Record<string, number> = {}
    for (const pid of productIds) {
        const lots = allLots.filter(l => l.productId === pid)
        const totalQty = lots.reduce((s, l) => s + Number(l.qtyAvailable), 0)
        const totalValue = lots.reduce((s, l) => s + Number(l.qtyAvailable) * Number(l.unitLandedCost), 0)
        const lotAvgCost = totalQty > 0 ? totalValue / totalQty : 0
        costMap[pid] = lotAvgCost > 0 ? lotAvgCost : (marginCostMap[pid] ?? 0)
    }

    let totalRevenue = 0
    let totalCOGS = 0
    let hasNegativeMargin = false

    const marginLines: SOMarginLine[] = detail.lines.map(l => {
        const qty = Number(l.qtyOrdered)
        const unitPrice = Number(l.unitPrice)
        const discPct = Number(l.lineDiscountPct)
        const revenue = qty * unitPrice * (1 - discPct / 100)
        const avgCost = costMap[l.productId] ?? 0
        const cogs = qty * avgCost
        const margin = revenue - cogs
        const marginPct = revenue > 0 ? (margin / revenue) * 100 : 0
        const isNegative = margin < 0

        if (isNegative) hasNegativeMargin = true
        totalRevenue += revenue
        totalCOGS += cogs

        return {
            lineId: l.id,
            productId: l.productId,
            skuCode: l.product.skuCode,
            productName: l.product.productName,
            qty, unitPrice, lineDiscountPct: discPct,
            revenue, avgCost, cogs, margin, marginPct, isNegative,
            priceSource: l.priceSource ?? null,
        }
    })

    const totalMargin = totalRevenue - totalCOGS
    const totalMarginPct = totalRevenue > 0 ? (totalMargin / totalRevenue) * 100 : 0

    return serialize({
        detail: detailWithStep,
        margin: { lines: marginLines, totalRevenue, totalCOGS, totalMargin, totalMarginPct, hasNegativeMargin }
    })
}

export async function getSalesOrderDetailWithMarginAndTimeline(id: string): Promise<{
    detail: Awaited<ReturnType<typeof getSalesOrderDetailWithMargin>>['detail']
    margin: SOMarginData | null
    timeline: SOTimelineEvent[]
}> {
    const [detailAndMargin, timeline] = await Promise.all([
        getSalesOrderDetailWithMargin(id),
        getSOTimeline(id)
    ])
    return {
        ...detailAndMargin,
        timeline
    }
}

// ── Customer Product Codes Mapping (Code riêng của khách, ví dụ La Fiorentina LC1..LC53) ──
export async function getCustomerProductCodes(customerId: string): Promise<{
    map: Record<string, string>;
    reverseMap: Record<string, string>;
    list: { productId: string; customerCode: string; skuCode: string; productName: string }[];
}> {
    if (!customerId) return { map: {}, reverseMap: {}, list: [] }

    const customer = await prisma.customer.findUnique({
        where: { id: customerId },
        select: { id: true, parentId: true }
    })

    const custIds = [customerId]
    if (customer?.parentId) custIds.push(customer.parentId)

    const codes = await prisma.customerProductCode.findMany({
        where: { customerId: { in: custIds } },
        include: {
            product: { select: { skuCode: true, productName: true } }
        },
        orderBy: { customerCode: 'asc' }
    })

    const map: Record<string, string> = {}
    const reverseMap: Record<string, string> = {}
    const list = codes.map(c => {
        map[c.productId] = c.customerCode
        reverseMap[c.customerCode.trim().toUpperCase()] = c.productId
        return {
            productId: c.productId,
            customerCode: c.customerCode,
            skuCode: c.product.skuCode,
            productName: c.product.productName
        }
    })

    return { map, reverseMap, list }
}

// ── Customers for dropdown ───────────────────────
export async function getCustomersForSO() {
    const user = await requireAuth()
    const allCustomers = await cached('sales:customers', async () => {
        return prisma.customer.findMany({
            where: { status: 'ACTIVE', deletedAt: null },
            select: {
                id: true,
                name: true,
                code: true,
                taxId: true,
                creditLimit: true,
                creditHold: true,
                paymentTerm: true,
                channel: true,
                parentId: true,
                entityType: true,
                allowDirectSO: true,
                brandGroup: true,
                salesRepId: true,
                receiverName: true,
                receiverPhone: true,
                deliveryNotes: true,
                purchasingName: true,
                purchasingPhone: true,
                contacts: {
                    select: {
                        id: true,
                        name: true,
                        phone: true,
                        isPrimary: true,
                    }
                },
                addresses: {
                    select: {
                        id: true,
                        label: true,
                        address: true,
                        ward: true,
                        district: true,
                        city: true,
                        isDefault: true,
                        isBilling: true,
                    }
                },
                parent: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        taxId: true,
                        creditLimit: true,
                        creditHold: true,
                        entityType: true,
                        allowDirectSO: true,
                        brandGroup: true,
                    }
                }
            },
            orderBy: { name: 'asc' },
        })
    }, 60_000)

    const isSalesRepOnly = hasRole(user, 'Sales Rep', 'SALES_REP') && 
        !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')

    const sanitized = allCustomers.map(c => ({
        ...c,
        creditLimit: Number(c.creditLimit ?? 0),
        parent: c.parent ? { ...c.parent, creditLimit: Number(c.parent.creditLimit ?? 0) } : null,
    }))

    if (isSalesRepOnly) {
        return JSON.parse(JSON.stringify(sanitized.filter(c => c.salesRepId === user.id || c.salesRepId === null)))
    }

    return JSON.parse(JSON.stringify(sanitized))
}

// ── Products with stock for SO lines ─────────────
export async function getProductsWithStock() {
    return cached('products:with-stock', async () => {
        const products = await prisma.product.findMany({
            where: { status: 'ACTIVE', deletedAt: null },
            select: {
                id: true, skuCode: true, productName: true, wineType: true, country: true, vatRate: true,
                media: {
                    select: { url: true, isPrimary: true }
                },
                stockLots: {
                    where: { status: 'AVAILABLE' },
                    select: {
                        qtyAvailable: true,
                        ownerEntityId: true,
                        ownerEntity: { select: { id: true, code: true } },
                        location: {
                            select: {
                                warehouse: {
                                    select: {
                                        id: true,
                                        legalEntityId: true,
                                        allowSales: true,
                                    }
                                }
                            }
                        }
                    }
                },
                marginPrice: { select: { costPrice: true, retailPrice: true, wholesalePrice: true } },
            },
            orderBy: { productName: 'asc' },
        })

        return products.map((p) => {
            const salesStockByEntity: Record<string, number> = {}
            const totalStockByEntity: Record<string, number> = {}

            for (const lot of p.stockLots) {
                const qty = Number(lot.qtyAvailable)
                if (qty <= 0) continue

                const entityId = lot.ownerEntityId || lot.location?.warehouse?.legalEntityId
                const entityCode = lot.ownerEntity?.code
                const isSalesWh = lot.location?.warehouse?.allowSales !== false

                if (entityId) {
                    totalStockByEntity[entityId] = (totalStockByEntity[entityId] || 0) + qty
                    if (isSalesWh) {
                        salesStockByEntity[entityId] = (salesStockByEntity[entityId] || 0) + qty
                    }
                }
                if (entityCode) {
                    totalStockByEntity[entityCode] = (totalStockByEntity[entityCode] || 0) + qty
                    if (isSalesWh) {
                        salesStockByEntity[entityCode] = (salesStockByEntity[entityCode] || 0) + qty
                    }
                }
            }

            return {
                id: p.id,
                skuCode: p.skuCode,
                productName: p.productName,
                wineType: p.wineType,
                country: p.country,
                vatRate: p.vatRate ? Number(p.vatRate) : 10,
                listPrice: 0,
                totalStock: p.stockLots.reduce((sum: number, l: any) => sum + Number(l.qtyAvailable), 0),
                salesStockByEntity,
                totalStockByEntity,
                costPrice: p.marginPrice ? Number(p.marginPrice.costPrice) : 0,
                retailPrice: p.marginPrice ? Number(p.marginPrice.retailPrice) : 0,
                wholesalePrice: p.marginPrice ? Number(p.marginPrice.wholesalePrice) : 0,
                primaryImageUrl: p.media.find((m: any) => m.isPrimary)?.url ?? p.media[0]?.url ?? null,
                supplierName: "Ly's Cellars",
            }
        })
    }, 60_000)
}

// ── Get available vintages in stock for products ──
export async function getAvailableVintagesForProducts(productIds: string[]): Promise<Record<string, number[]>> {
    const lots = await prisma.stockLot.findMany({
        where: {
            productId: { in: productIds },
            status: 'AVAILABLE',
            qtyAvailable: { gt: 0 },
            vintage: { not: null }
        },
        select: {
            productId: true,
            vintage: true
        }
    })
    
    const map: Record<string, number[]> = {}
    for (const lot of lots) {
        if (lot.vintage === null) continue
        const pid = lot.productId
        if (!map[pid]) {
            map[pid] = []
        }
        if (!map[pid].includes(lot.vintage)) {
            map[pid].push(lot.vintage)
        }
    }
    
    // Sort vintages ascending
    for (const key of Object.keys(map)) {
        map[key].sort((a, b) => a - b)
    }
    
    return map
}

// ── Batch load prices by channel for SO creation ─
export async function getProductPricesForChannel(channel: string): Promise<Record<string, number>> {
    return cached(`pricing:channel:${channel}`, async () => {
        const now = new Date()
        const priceList = await prisma.priceList.findFirst({
            where: {
                channel: channel as any,
                effectiveDate: { lte: now },
                OR: [{ expiryDate: null }, { expiryDate: { gte: now } }],
            },
            include: { lines: { select: { productId: true, unitPrice: true } } },
            orderBy: { effectiveDate: 'desc' },
        })
        if (!priceList) return {}
        return Object.fromEntries(priceList.lines.map(l => [l.productId, Number(l.unitPrice)]))
    }, 60_000)
}

// ── Get active allocation campaigns for products ─
export async function getActiveAllocationsForProducts(productIds: string[]): Promise<{
    productId: string; campaignName: string; campaignId: string; remaining: number
}[]> {
    const now = new Date()
    const campaigns = await prisma.allocationCampaign.findMany({
        where: {
            productId: { in: productIds },
            status: 'ACTIVE',
            startDate: { lte: now },
            endDate: { gte: now },
        },
        include: {
            product: { select: { id: true } },
            quotas: { select: { qtyAllocated: true, qtySold: true } },
        },
    })
    return campaigns.map(c => {
        const totalAllocated = c.quotas.reduce((s, q) => s + Number(q.qtyAllocated), 0)
        const totalSold = c.quotas.reduce((s, q) => s + Number(q.qtySold), 0)
        return {
            productId: c.productId,
            campaignName: c.name,
            campaignId: c.id,
            remaining: totalAllocated - totalSold,
        }
    })
}

// ── Get AR outstanding for customer (credit check) ─
export async function getCustomerARBalance(customerId: string): Promise<number> {
    const cust = await prisma.customer.findUnique({
        where: { id: customerId },
        select: { parentId: true },
    })

    let targetCustomerIds = [customerId]

    if (cust?.parentId) {
        const siblingCusts = await prisma.customer.findMany({
            where: { OR: [{ id: cust.parentId }, { parentId: cust.parentId }] },
            select: { id: true }
        })
        targetCustomerIds = siblingCusts.map(c => c.id)
    } else {
        const childCusts = await prisma.customer.findMany({
            where: { parentId: customerId },
            select: { id: true }
        })
        if (childCusts.length > 0) {
            targetCustomerIds = [customerId, ...childCusts.map(c => c.id)]
        }
    }

    const invoices = await prisma.aRInvoice.findMany({
        where: { customerId: { in: targetCustomerIds }, status: { in: ['UNPAID', 'PARTIALLY_PAID', 'OVERDUE'] } },
        select: { amount: true, paidAmount: true }
    })
    const arOutstanding = invoices.reduce((sum, inv) => sum + (Number(inv.amount) - Number(inv.paidAmount)), 0)

    const uninvoicedSO = await prisma.salesOrder.findMany({
        where: {
            customerId: { in: targetCustomerIds },
            status: { in: ['CONFIRMED', 'PARTIALLY_DELIVERED', 'DELIVERED'] },
            orderType: 'STANDARD',
            arInvoices: { none: {} }
        },
        select: {
            totalAmount: true
        }
    })
    const uninvoicedSOAmount = uninvoicedSO.reduce((sum, so) => sum + Number(so.totalAmount), 0)

    return arOutstanding + uninvoicedSOAmount
}

// ── Users (sales reps) ───────────────────────────
export async function getSalesReps() {
    return cached('sales:reps', async () => {
        return prisma.user.findMany({
            where: { status: 'ACTIVE' },
            select: { id: true, name: true },
            orderBy: { name: 'asc' },
        })
    }, 120_000)
}

// ── Unique SO Number Generator ───────────────────
export async function generateUniqueSoNo(): Promise<string> {
    const year = new Date().getFullYear().toString().slice(-2)
    const month = String(new Date().getMonth() + 1).padStart(2, '0')
    const prefix = `SO-${year}${month}-`

    const lastSO = await prisma.salesOrder.findFirst({
        where: { soNo: { startsWith: prefix } },
        orderBy: { soNo: 'desc' },
        select: { soNo: true }
    })

    let seq = 1
    if (lastSO && lastSO.soNo) {
        const parts = lastSO.soNo.split('-')
        const lastSeqStr = parts[parts.length - 1]
        const parsedSeq = parseInt(lastSeqStr, 10)
        if (!isNaN(parsedSeq)) {
            seq = parsedSeq + 1
        }
    }

    let candidate = `${prefix}${String(seq).padStart(4, '0')}`
    let existing = await prisma.salesOrder.findUnique({
        where: { soNo: candidate },
        select: { id: true }
    })

    while (existing) {
        seq++
        candidate = `${prefix}${String(seq).padStart(4, '0')}`
        existing = await prisma.salesOrder.findUnique({
            where: { soNo: candidate },
            select: { id: true }
        })
    }

    return candidate
}

// ── Auto-ensure Consignment Warehouse + Agreement for CONSIGNMENT Orders ──
export async function ensureConsignmentSetupForCustomer(
    customerId: string,
    legalEntityId?: string | null,
    shippingAddressId?: string | null
) {
    try {
        const customer = await prisma.customer.findUnique({
            where: { id: customerId },
            include: { addresses: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }], take: 1 } }
        })
        if (!customer) return

        // 1. Ensure Consignment Warehouse exists
        const existingWh = await prisma.warehouse.findFirst({
            where: { customerId, type: 'CONSIGNMENT' }
        })
        if (!existingWh) {
            let baseCode = `WH-CSG-${customer.code}`
            const codeCheck = await prisma.warehouse.findUnique({ where: { code: baseCode } })
            if (codeCheck) {
                baseCode = `${baseCode}-${Math.floor(10 + Math.random() * 90)}`
            }
            const addrObj = shippingAddressId
                ? await prisma.customerAddress.findUnique({ where: { id: shippingAddressId } })
                : customer.addresses[0]
            const fullAddr = addrObj
                ? [addrObj.address, addrObj.ward, addrObj.district, addrObj.city].filter(Boolean).join(', ')
                : null

            await prisma.warehouse.create({
                data: {
                    code: baseCode,
                    name: `Kho Ký Gửi - ${customer.name}`,
                    type: 'CONSIGNMENT',
                    customerId,
                    legalEntityId: legalEntityId || null,
                    address: fullAddr,
                    allowSales: true,
                    locations: {
                        create: {
                            locationCode: 'CSG-DEFAULT',
                            zone: 'CSG',
                            type: 'STORAGE',
                        }
                    }
                }
            })
        }

        // 2. Ensure Active ConsignmentAgreement exists
        const existingAgr = await prisma.consignmentAgreement.findFirst({
            where: { customerId, status: 'ACTIVE' }
        })
        if (!existingAgr) {
            const now = new Date()
            const endDate = new Date(now)
            endDate.setFullYear(endDate.getFullYear() + 1)
            await prisma.consignmentAgreement.create({
                data: {
                    customerId,
                    startDate: now,
                    endDate,
                    reportFrequency: 'MONTHLY',
                    status: 'ACTIVE',
                }
            })
        }
    } catch (err) {
        console.warn('[ensureConsignmentSetupForCustomer] Non-fatal error:', err)
    }
}

// ── Create Sales Order ───────────────────────────
export async function createSalesOrder(input: SOCreateInput): Promise<{ success: boolean; soId?: string; soNo?: string; error?: string; quotaWarnings?: string[] }> {
    try {
        const user = await requireAuth()
        if (hasRole(user, 'THU_KHO') && !hasRole(user, 'CEO', 'ADMIN', 'TRO_LY', 'CBO', 'SALES_MGR', 'SALES_ADMIN', 'SALES_REP', 'KE_TOAN') && !user.roles.includes('Operation Manager')) {
            return { success: false, error: 'Thủ kho không có quyền tạo đơn bán hàng / đơn ký gửi.' }
        }
        // --- 0. Validate input ---
        parseOrThrow(SOCreateSchema, input)

        let salesRepId = input.salesRepId
        if (hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')) {
            salesRepId = user.id
        }

        // --- 1. Check allocation quotas BEFORE creating ---
        const quotaWarnings: string[] = []
        const quotaChecks: { lineIdx: number; quotaId: string; campaignId: string; qty: number }[] = []

        for (let i = 0; i < input.lines.length; i++) {
            const line = input.lines[i]
            const check = await checkAllocationQuota({
                productId: line.productId,
                salesRepId: salesRepId,
                customerId: input.customerId,
                channel: input.channel,
                qtyRequested: line.qtyOrdered,
            })

            if (!check.allowed && check.quotaId) {
                quotaWarnings.push(`Dòng ${i + 1}: ${check.reason}`)
            }

            if (check.quotaId && check.campaignId) {
                quotaChecks.push({ lineIdx: i, quotaId: check.quotaId, campaignId: check.campaignId, qty: line.qtyOrdered })
            }
        }

        // If there are quota violations, block creation
        if (quotaWarnings.length > 0) {
            return { success: false, error: `Vượt quota phân bổ:\n${quotaWarnings.join('\n')}`, quotaWarnings }
        }

        // --- 2. Credit Hold Check ---
        const customer = await prisma.customer.findUnique({
            where: { id: input.customerId },
            select: { 
                creditLimit: true, 
                name: true, 
                parentId: true, 
                entityType: true,
                allowDirectSO: true,
                parent: { select: { id: true, creditLimit: true, name: true } } 
            },
        })

        if (!customer) {
            return { success: false, error: 'Khách hàng không tồn tại' }
        }

        if (customer.entityType === 'COMPANY' && !customer.allowDirectSO) {
            return { success: false, error: 'Không thể tạo đơn hàng trực tiếp cho công ty tính công nợ. Vui lòng chọn một nhà hàng con.' }
        }

        // Auto credit limit enforcement (Warning only, non-blocking)
        if (customer) {
            let checkCustomerId = input.customerId
            let creditLimit = Number(customer.creditLimit)
            let targetCustomerName = customer.name

            if (customer.parent) {
                checkCustomerId = customer.parent.id
                creditLimit = Number(customer.parent.creditLimit)
                targetCustomerName = customer.parent.name
            }

            if (creditLimit > 0) {
                const arBalance = await getCustomerARBalance(checkCustomerId)

                const newOrderAmount = input.lines.reduce((sum, l) => {
                    const lineTotal = l.qtyOrdered * l.unitPrice
                    const discount = lineTotal * ((l.lineDiscountPct ?? 0) / 100)
                    return sum + lineTotal - discount
                }, 0) * (1 - (input.orderDiscount ?? 0) / 100)

                const projectedBalance = arBalance + newOrderAmount

                if (projectedBalance > creditLimit) {
                    console.warn(
                        `[SO Credit Warning] Customer ${targetCustomerName} exceeded credit limit: ` +
                        `Limit=${creditLimit}, AR=${arBalance}, NewOrder=${newOrderAmount}`
                    )
                }
            }
        }

        // --- 3. Compute dynamic Net and VAT amount across all lines ---
        const isVatInclusive = input.channel === 'RETAIL' || input.channel === 'DIRECT_INDIVIDUAL' || (input.channel as string) === 'POS'
        const orderDiscountMultiplier = 1 - (input.orderDiscount ?? 0) / 100
        let netAmountTotal = 0
        let vatAmountTotal = 0
        const distinctVatRates = Array.from(new Set(input.lines.map(l => Number(l.vatRate ?? 10))))

        for (const l of input.lines) {
            const lineGrossOrNet = l.qtyOrdered * l.unitPrice * (1 - (l.lineDiscountPct ?? 0) / 100)
            const lineValAfterOrderDiscount = lineGrossOrNet * orderDiscountMultiplier
            const rate = Number(l.vatRate ?? 10)

            if (isVatInclusive) {
                const lineNet = lineValAfterOrderDiscount / (1 + rate / 100)
                const lineVat = lineValAfterOrderDiscount - lineNet
                netAmountTotal += lineNet
                vatAmountTotal += lineVat
            } else {
                const lineNet = lineValAfterOrderDiscount
                const lineVat = lineNet * (rate / 100)
                netAmountTotal += lineNet
                vatAmountTotal += lineVat
            }
        }

        // --- 4. Create the SO ---
        const soNo = await generateUniqueSoNo()

        const orderDateObj = parseDateWithCurrentTime(input.orderDate)

        let warehouseId = (input as any).warehouseId
        if (!warehouseId && input.legalEntityId) {
            const wh = await prisma.warehouse.findFirst({
                where: { legalEntityId: input.legalEntityId, allowSales: true },
                orderBy: { isDefault: 'desc' },
                select: { id: true }
            })
            if (wh) {
                warehouseId = wh.id
            }
        }

        // Fetch customer product code mappings for auto-populating line customerItemCode
        const custCodes = await prisma.customerProductCode.findMany({
            where: { customerId: { in: [input.customerId, customer.parentId].filter(Boolean) as string[] } }
        })
        const custCodeMap = new Map(custCodes.map(c => [c.productId, c.customerCode]))

        const so = await prisma.salesOrder.create({
            data: {
                soNo,
                createdAt: orderDateObj,
                customerId: input.customerId,
                salesRepId: salesRepId,
                channel: input.channel,
                orderType: input.orderType ?? 'STANDARD',
                proposalId: input.proposalId ?? null,
                paymentTerm: input.paymentTerm,
                shippingAddressId: input.shippingAddressId ?? null,
                orderDiscount: input.orderDiscount ?? 0,
                totalAmount: Math.round(netAmountTotal),
                vatRate: distinctVatRates.length === 1 ? distinctVatRates[0] : 10,
                vatAmount: Math.round(vatAmountTotal),
                status: 'DRAFT',
                legalEntityId: input.legalEntityId,
                warehouseId: warehouseId ?? null,
                notes: input.notes ?? null,
                lines: {
                    create: input.lines.map((l, idx) => {
                        const qc = quotaChecks.find(q => q.lineIdx === idx)
                        return {
                            productId: l.productId,
                            qtyOrdered: l.qtyOrdered,
                            unitPrice: l.unitPrice,
                            lineDiscountPct: l.lineDiscountPct ?? 0,
                            priceSource: l.priceSource ?? null,
                            vatRate: l.vatRate ?? 10,
                            customerItemCode: l.customerItemCode ?? custCodeMap.get(l.productId) ?? null,
                            ...(qc ? { allocationCampaignId: qc.campaignId } : {}),
                        }
                    }),
                },
            },
            include: { lines: { select: { id: true, productId: true } } },
        })

        // --- 4. Consume allocation quotas ---
        for (const qc of quotaChecks) {
            const soLine = so.lines.find(l => l.productId === input.lines[qc.lineIdx].productId)
            if (soLine) {
                await consumeAllocationQuota({ quotaId: qc.quotaId, soLineId: soLine.id, qtyUsed: qc.qty })
            }
        }

        // --- 4b. If CONSIGNMENT order, auto-ensure Consignment Warehouse + Agreement ---
        if (input.orderType === 'CONSIGNMENT') {
            await ensureConsignmentSetupForCustomer(input.customerId, input.legalEntityId, input.shippingAddressId)
        }

        // --- 5. Audit log ---
        try {
            await logAudit({ userId: salesRepId, action: 'CREATE', entityType: 'SalesOrder', entityId: so.id, newValue: { soNo, channel: input.channel, orderType: input.orderType ?? 'STANDARD', totalAmount: Math.round(netAmountTotal) } })
        } catch { /* silent */ }

        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard/consignment')
        revalidatePath('/dashboard/allocation')
        revalidateCache('sales')
        revalidateCache('consignment')
        return { success: true, soId: so.id, soNo: so.soNo }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Update Sales Order (DRAFT only) ──────────────
export interface SOUpdateInput {
    soId: string
    orderDate?: string | Date
    customerId: string
    channel: SalesChannel
    orderType?: SOType
    proposalId?: string
    paymentTerm: string
    orderDiscount?: number
    notes?: string
    legalEntityId: string
    shippingAddressId?: string
    lines: SOLineCreate[]
}

export async function updateSalesOrder(input: SOUpdateInput): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await requireAuth()
        const so = await prisma.salesOrder.findUnique({
            where: { id: input.soId },
            select: { status: true, salesRepId: true, soNo: true },
        })
        if (!so) return { success: false, error: 'SO không tồn tại' }
        if (so.status !== 'DRAFT') return { success: false, error: `Chỉ có thể sửa SO ở trạng thái DRAFT (hiện tại: ${so.status})` }

        if (hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')) {
            if (so.salesRepId !== user.id) {
                return { success: false, error: 'Bạn không có quyền sửa đơn hàng của Sales khác.' }
            }
        }

        if (!input.lines || input.lines.length === 0) return { success: false, error: 'Cần ít nhất 1 dòng sản phẩm' }

        const totalAmount = input.lines.reduce((sum, l) => {
            const lineTotal = l.qtyOrdered * l.unitPrice
            const discount = lineTotal * ((l.lineDiscountPct ?? 0) / 100)
            return sum + lineTotal - discount
        }, 0)
        const finalAmount = totalAmount * (1 - (input.orderDiscount ?? 0) / 100)

        // Credit check
        const customer = await prisma.customer.findUnique({
            where: { id: input.customerId },
            select: { 
                name: true,
                creditLimit: true, 
                parentId: true, 
                entityType: true,
                allowDirectSO: true,
                parent: { select: { id: true, creditLimit: true, name: true } } 
            },
        })
        if (!customer) return { success: false, error: 'Khách hàng không tồn tại' }
        if (customer.entityType === 'COMPANY' && !customer.allowDirectSO) {
            return { success: false, error: 'Không thể tạo đơn hàng trực tiếp cho công ty tính công nợ. Vui lòng chọn một nhà hàng con.' }
        }

        if (customer) {
            let checkCustomerId = input.customerId
            let creditLimit = Number(customer.creditLimit)
            if (customer.parent) {
                checkCustomerId = customer.parent.id
                creditLimit = Number(customer.parent.creditLimit)
            }
            if (creditLimit > 0) {
                const arBalance = await getCustomerARBalance(checkCustomerId)
                if (arBalance + finalAmount > creditLimit) {
                    console.warn(`[SO Edit Credit Warning] Customer ${customer.name} exceeded credit limit: AR=${arBalance}, Order=${finalAmount}, Limit=${creditLimit}`)
                }
            }
        }

        // Calculate dynamic Net and VAT amount across all lines
        const isVatInclusive = input.channel === 'RETAIL' || input.channel === 'DIRECT_INDIVIDUAL' || (input.channel as string) === 'POS'
        const orderDiscountMultiplier = 1 - (input.orderDiscount ?? 0) / 100
        let netAmountTotal = 0
        let vatAmountTotal = 0
        const distinctVatRates = Array.from(new Set(input.lines.map(l => Number(l.vatRate ?? 10))))

        for (const l of input.lines) {
            const lineGrossOrNet = l.qtyOrdered * l.unitPrice * (1 - (l.lineDiscountPct ?? 0) / 100)
            const lineValAfterOrderDiscount = lineGrossOrNet * orderDiscountMultiplier
            const rate = Number(l.vatRate ?? 10)

            if (isVatInclusive) {
                const lineNet = lineValAfterOrderDiscount / (1 + rate / 100)
                const lineVat = lineValAfterOrderDiscount - lineNet
                netAmountTotal += lineNet
                vatAmountTotal += lineVat
            } else {
                const lineNet = lineValAfterOrderDiscount
                const lineVat = lineNet * (rate / 100)
                netAmountTotal += lineNet
                vatAmountTotal += lineVat
            }
        }

        // Fetch customer product code mappings for auto-populating line customerItemCode
        const custCodes = await prisma.customerProductCode.findMany({
            where: { customerId: { in: [input.customerId, customer.parentId].filter(Boolean) as string[] } }
        })
        const custCodeMap = new Map(custCodes.map(c => [c.productId, c.customerCode]))

        await prisma.$transaction([
            // Delete old lines
            prisma.salesOrderLine.deleteMany({ where: { soId: input.soId } }),
            // Update SO header
            prisma.salesOrder.update({
                where: { id: input.soId },
                data: {
                    ...(input.orderDate ? { createdAt: parseDateWithCurrentTime(input.orderDate) } : {}),
                    customerId: input.customerId,
                    channel: input.channel,
                    ...(input.orderType ? { orderType: input.orderType } : {}),
                    ...(input.proposalId !== undefined ? { proposalId: input.proposalId || null } : {}),
                    paymentTerm: input.paymentTerm,
                    orderDiscount: input.orderDiscount ?? 0,
                    totalAmount: Math.round(netAmountTotal),
                    vatRate: distinctVatRates.length === 1 ? distinctVatRates[0] : 10,
                    vatAmount: Math.round(vatAmountTotal),
                    legalEntityId: input.legalEntityId,
                    shippingAddressId: input.shippingAddressId ?? null,
                    notes: input.notes ?? null,
                },
            }),
            // Create new lines
            ...input.lines.map(l => prisma.salesOrderLine.create({
                data: {
                    soId: input.soId,
                    productId: l.productId,
                    qtyOrdered: l.qtyOrdered,
                    unitPrice: l.unitPrice,
                    lineDiscountPct: l.lineDiscountPct ?? 0,
                    priceSource: l.priceSource ?? null,
                    vatRate: l.vatRate ?? 10,
                    customerItemCode: l.customerItemCode ?? custCodeMap.get(l.productId) ?? null,
                },
            })),
        ])

        if (input.orderType === 'CONSIGNMENT') {
            await ensureConsignmentSetupForCustomer(input.customerId, input.legalEntityId, input.shippingAddressId)
        }

        await logAudit({ userId: so.salesRepId, action: 'UPDATE', entityType: 'SalesOrder', entityId: input.soId, newValue: { channel: input.channel, orderType: input.orderType, totalAmount: finalAmount, lineCount: input.lines.length } }).catch(() => { })
        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard/consignment')
        revalidateCache('sales')
        revalidateCache('consignment')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Confirm SO (with Approval Engine integration) ─
export async function confirmSalesOrder(id: string): Promise<{ success: boolean; error?: string; needsApproval?: boolean }> {
    try {
        const user = await requireAuth()
        const so = await prisma.salesOrder.findUnique({
            where: { id },
            select: { 
                totalAmount: true, 
                salesRepId: true, 
                soNo: true, 
                status: true, 
                orderDiscount: true, 
                customer: { select: { name: true } },
                salesRep: { select: { name: true } },
                lines: { select: { qtyOrdered: true, unitPrice: true, lineDiscountPct: true } } 
            },
        })
        if (!so) return { success: false, error: 'SO not found' }
        if (so.status !== 'DRAFT') return { success: false, error: `Không thể xác nhận SO ở trạng thái ${so.status}` }

        if (hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'Sale Admin', 'SALE_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')) {
            if (so.salesRepId !== user.id) {
                return { success: false, error: 'Bạn không có quyền xác nhận đơn hàng của Sales khác.' }
            }
        }

        const amount = Number(so.totalAmount)

        // Submit to Approval Engine
        const approvalRes = await submitForApproval({
            docType: 'SALES_ORDER',
            docId: id,
            docValue: amount,
            requestedBy: so.salesRepId,
        })

        const targetStatus = (approvalRes.success && !approvalRes.requestId) 
            ? 'CONFIRMED' 
            : 'PENDING_APPROVAL'

        await prisma.salesOrder.update({ where: { id }, data: { status: targetStatus } })

        // Log audit
        await logAudit({
            userId: so.salesRepId,
            action: 'CONFIRM',
            entityType: 'SalesOrder',
            entityId: id,
            newValue: { status: targetStatus }
        }).catch(() => { })

        // Trigger notifications asynchronously to Sales Admin and Manager (Chờ duyệt cấp 1)
        ;(async () => {
            try {
                const admins = await prisma.user.findMany({
                    where: {
                        roles: {
                            some: {
                                role: { name: { in: ['Sales Admin', 'SALES_ADMIN', 'Sale Admin', 'SALE_ADMIN', 'Sales Manager', 'SALES_MGR'] } }
                            }
                        },
                        status: 'ACTIVE'
                    },
                    select: { email: true }
                })
                const emails = admins.map(u => u.email)
                if (emails.length > 0) {
                    await notifySOPendingAdmin({
                        soNo: so.soNo,
                        customerName: so.customer.name,
                        totalAmount: amount,
                        salesRepName: so.salesRep.name,
                        recipientEmails: emails
                    })
                }
            } catch (notifyErr) {
                console.error('[Notification Error]', notifyErr)
            }
        })()

        revalidatePath('/dashboard/sales')
        revalidateCache('sales')
        revalidateCache('dashboard')
        return { success: true, needsApproval: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Sale Admin / CEO Approve → Directly to CONFIRMED (Chờ Kho Xuất) ─────
export async function approveSalesOrder(
    id: string, 
    vintages?: { lineId: string; vintage: number }[],
    warehouseId?: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await requireAuth()
        const so = await prisma.salesOrder.findUnique({
            where: { id },
            select: { 
                status: true, 
                soNo: true, 
                salesRepId: true, 
                legalEntityId: true,
                warehouseId: true,
                totalAmount: true,
                orderDiscount: true,
                customer: { select: { name: true } },
                salesRep: { select: { name: true, email: true } },
                lines: { select: { id: true, qtyOrdered: true, unitPrice: true, lineDiscountPct: true } }
            },
        })
        if (!so) return { success: false, error: 'SO not found' }
        if (!['DRAFT', 'PENDING_APPROVAL', 'PENDING_ACCOUNTING'].includes(so.status)) {
            return { success: false, error: `SO không ở trạng thái Chờ Duyệt (hiện: ${so.status})` }
        }

        const isCEO = hasRole(user, 'CEO', 'ADMIN', 'Admin')
        const isSaleAdminOrMgr = hasRole(user, 'Sales Admin', 'SALES_ADMIN', 'Sale Admin', 'SALE_ADMIN', 'Sales Manager', 'SALES_MGR')

        if (!isCEO && !isSaleAdminOrMgr) {
            return { success: false, error: 'Bạn không có quyền duyệt đơn hàng này' }
        }

        const amount = Number(so.totalAmount)

        // Find the active approval request for this SO (optional if approved directly from DRAFT)
        const approvalReq = await prisma.approvalRequest.findFirst({
            where: { docType: 'SALES_ORDER', docId: id, status: 'PENDING' },
            include: { template: { include: { steps: { orderBy: { stepOrder: 'asc' } } } } }
        })

        // Save selected vintages to SalesOrderLine
        if (vintages && vintages.length > 0) {
            for (const item of vintages) {
                await prisma.salesOrderLine.update({
                    where: { id: item.lineId },
                    data: { vintage: item.vintage }
                })
            }
        }

        if (approvalReq) {
            // Log approval step
            await prisma.approvalLog.create({
                data: {
                    requestId: approvalReq.id,
                    step: approvalReq.currentStep,
                    action: 'APPROVE',
                    approvedBy: user.id,
                    comment: isCEO ? 'CEO phê duyệt — Chuyển Kho Xuất' : 'Sale Admin phê duyệt — Chuyển Kho Xuất'
                }
            })

            // Final approval — mark request as APPROVED completely
            await prisma.approvalRequest.update({
                where: { id: approvalReq.id },
                data: { status: 'APPROVED' },
            })
        }

        // Resolve warehouseId (use passed warehouseId, existing so.warehouseId, or default sales warehouse for legalEntity)
        let targetWarehouseId = warehouseId || so.warehouseId || undefined
        if (targetWarehouseId && typeof (prisma as any).warehouse?.findUnique === 'function') {
            const wh = await prisma.warehouse.findUnique({
                where: { id: targetWarehouseId },
                select: { id: true, code: true, allowSales: true, legalEntityId: true },
            })
            if (!wh) {
                return { success: false, error: 'Kho xuất bán không tồn tại trong hệ thống' }
            }
            if (wh.code === 'WH-TA-TT') {
                return {
                    success: false,
                    error: 'Kho Thường Tín (WH-TA-TT) là kho lưu trữ, không được phép xuất bán trực tiếp. Vui lòng chọn kho xuất bán hoặc tạo Lệnh Điều Chuyển.',
                }
            }
            if (wh.allowSales === false) {
                return {
                    success: false,
                    error: 'Kho được chọn không cấu hình cho phép xuất bán (allowSales = false)',
                }
            }
            if (so.legalEntityId && wh.legalEntityId && wh.legalEntityId !== so.legalEntityId) {
                return {
                    success: false,
                    error: 'Pháp nhân của kho xuất bán không khớp với pháp nhân của Đơn bán hàng (SO)',
                }
            }
        }
        if (!targetWarehouseId && so.legalEntityId && typeof (prisma as any).warehouse?.findFirst === 'function') {
            const defaultWh = await prisma.warehouse.findFirst({
                where: { legalEntityId: so.legalEntityId, allowSales: true, code: { not: 'WH-TA-TT' } },
                orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
                select: { id: true },
            })
            if (defaultWh) targetWarehouseId = defaultWh.id
        }

        // Transition SO directly to CONFIRMED (skipping PENDING_ACCOUNTING so Warehouse can export immediately)
        const updateData: any = { status: 'CONFIRMED' }
        if (targetWarehouseId) {
            updateData.warehouseId = targetWarehouseId
        }
        await prisma.salesOrder.update({
            where: { id },
            data: updateData
        })

        // Notify Warehouse (Thủ Kho) and Sales Rep immediately
        ;(async () => {
            try {
                const warehouseKeepers = await prisma.user.findMany({
                    where: {
                        roles: {
                            some: { role: { name: { in: ['Thủ Kho', 'THU_KHO'] } } }
                        },
                        status: 'ACTIVE'
                    },
                    select: { email: true }
                })
                const keeperEmails = warehouseKeepers.map(u => u.email)
                const recipientEmails = [...new Set([...keeperEmails, so.salesRep.email].filter(Boolean))]
                if (recipientEmails.length > 0) {
                    await notifySOConfirmed({
                        soNo: so.soNo,
                        customerName: so.customer.name,
                        totalAmount: amount,
                        salesRepName: so.salesRep.name,
                        recipientEmails
                    })
                }
            } catch (notifyErr) {
                console.error('[Notification Error]', notifyErr)
            }
        })()

        await logAudit({
            userId: user.id,
            action: 'APPROVE',
            entityType: 'SalesOrder',
            entityId: id,
            newValue: { 
                step: approvalReq?.currentStep ?? 1, 
                status: 'CONFIRMED',
                warehouseId: targetWarehouseId ?? null,
            }
        }).catch(() => { })

        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard/warehouse')
        revalidatePath('/dashboard')
        revalidateCache('sales')
        revalidateCache('wms')
        revalidateCache('dashboard')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── CEO/Admin Reject PENDING_APPROVAL → CANCELLED ──────
export async function rejectSalesOrder(id: string): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await requireAuth()
        const so = await prisma.salesOrder.findUnique({
            where: { id },
            select: { status: true, soNo: true, totalAmount: true },
        })
        if (!so) return { success: false, error: 'SO not found' }
        if (!['PENDING_APPROVAL', 'PENDING_ACCOUNTING'].includes(so.status)) return { success: false, error: `SO không ở trạng thái Chờ Duyệt (hiện: ${so.status})` }

        const isCEO = hasRole(user, 'CEO', 'ADMIN', 'Admin')
        const isSaleAdminOrMgr = hasRole(user, 'Sales Admin', 'SALES_ADMIN', 'Sale Admin', 'SALE_ADMIN', 'Sales Manager', 'SALES_MGR')

        if (!isCEO && !isSaleAdminOrMgr) {
            return { success: false, error: 'Bạn không có quyền từ chối đơn hàng này' }
        }

        // Find active approval request
        const approvalReq = await prisma.approvalRequest.findFirst({
            where: { docType: 'SALES_ORDER', docId: id, status: 'PENDING' }
        })

        if (approvalReq) {
            // Log rejection
            await prisma.approvalLog.create({
                data: {
                    requestId: approvalReq.id,
                    step: approvalReq.currentStep,
                    action: 'REJECT',
                    approvedBy: user.id,
                    comment: 'Từ chối phê duyệt đơn hàng'
                }
            })

            // Mark approval request as REJECTED
            await prisma.approvalRequest.update({
                where: { id: approvalReq.id },
                data: { status: 'REJECTED' }
            })
        }

        await prisma.salesOrder.update({ where: { id }, data: { status: 'CANCELLED' } })
        await logAudit({ userId: user.id, action: 'REJECT', entityType: 'SalesOrder', entityId: id, newValue: { status: 'CANCELLED', soNo: so.soNo, amount: Number(so.totalAmount) } }).catch(() => { })
        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard')
        revalidateCache('sales')
        revalidateCache('dashboard')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// LEGAL ENTITY — Pháp Nhân
// ═══════════════════════════════════════════════════

export type LegalEntityRow = {
    id: string
    code: string
    name: string
    taxId: string | null
    address: string | null
    bankAccountName: string | null
    bankAccountNumber: string | null
    bankName: string | null
}

export async function getLegalEntities(): Promise<LegalEntityRow[]> {
    return cached('legal-entities', async () => {
        const entities = await prisma.legalEntity.findMany({
            orderBy: { name: 'asc' },
        })
        return entities.map(e => ({
            id: e.id,
            code: e.code,
            name: e.name,
            taxId: e.taxId,
            address: e.address,
            bankAccountName: e.bankAccountName,
            bankAccountNumber: e.bankAccountNumber,
            bankName: e.bankName,
        }))
    }, 120_000)
}

// ═══════════════════════════════════════════════════
// ACCOUNTING APPROVAL — Kế Toán Duyệt Đơn
// ═══════════════════════════════════════════════════

// ── Accounting Approve: PENDING_ACCOUNTING → CONFIRMED ──
// Kế toán có thể thay đổi pháp nhân trước khi duyệt
export async function accountingApproveSO(id: string, legalEntityId?: string): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await requireAuth()
        const isAccountantOrAdmin = hasRole(user, 'Kế Toán', 'KE_TOAN', 'ACCOUNTANT', 'CEO', 'ADMIN', 'Admin')
        if (!isAccountantOrAdmin) {
            return { success: false, error: 'Chỉ Kế toán hoặc Ban Giám Đốc/Admin mới có quyền duyệt kế toán đơn hàng' }
        }
        const so = await prisma.salesOrder.findUnique({
            where: { id },
            select: { 
                status: true, 
                soNo: true, 
                totalAmount: true, 
                legalEntityId: true,
                salesRepId: true,
                customer: { select: { name: true } },
                salesRep: { select: { name: true, email: true } }
            },
        })
        if (!so) return { success: false, error: 'SO không tồn tại' }
        if (so.status !== 'PENDING_ACCOUNTING') return { success: false, error: `SO không ở trạng thái Chờ KT Duyệt (hiện: ${so.status})` }

        const updateData: any = { status: 'CONFIRMED' }
        if (legalEntityId && legalEntityId !== so.legalEntityId) {
            updateData.legalEntityId = legalEntityId
        }

        await prisma.salesOrder.update({ where: { id }, data: updateData })
        await logAudit({
            action: 'ACCOUNTING_APPROVE',
            entityType: 'SalesOrder',
            entityId: id,
            newValue: {
                status: 'CONFIRMED',
                soNo: so.soNo,
                amount: Number(so.totalAmount),
                legalEntityId: legalEntityId || so.legalEntityId,
                entityChanged: legalEntityId && legalEntityId !== so.legalEntityId,
            },
        }).catch(() => { })

        // Trigger notifications asynchronously to Warehouse (Thủ kho) and Sales Rep
        ;(async () => {
            try {
                // Find Thủ Kho
                const warehouseKeepers = await prisma.user.findMany({
                    where: {
                        roles: {
                            some: { role: { name: { in: ['Thủ Kho', 'THU_KHO'] } } }
                        },
                        status: 'ACTIVE'
                    },
                    select: { email: true }
                })
                const keeperEmails = warehouseKeepers.map(u => u.email)
                
                // Recipient list includes both warehouse keepers and the sales rep who created the order
                const recipientEmails = [...new Set([...keeperEmails, so.salesRep.email])]

                if (recipientEmails.length > 0) {
                    await notifySOConfirmed({
                        soNo: so.soNo,
                        customerName: so.customer.name,
                        totalAmount: Number(so.totalAmount),
                        salesRepName: so.salesRep.name,
                        recipientEmails: recipientEmails
                    })
                }
            } catch (notifyErr) {
                console.error('[Notification Error]', notifyErr)
            }
        })()

        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard')
        revalidateCache('sales')
        revalidateCache('dashboard')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Accounting Reject: PENDING_ACCOUNTING → DRAFT (trả về cho sales sửa) ──
export async function accountingRejectSO(id: string, reason?: string): Promise<{ success: boolean; error?: string }> {
    try {
        await requireAuth()
        const so = await prisma.salesOrder.findUnique({
            where: { id },
            select: { status: true, soNo: true, totalAmount: true },
        })
        if (!so) return { success: false, error: 'SO không tồn tại' }
        if (so.status !== 'PENDING_ACCOUNTING') return { success: false, error: `SO không ở trạng thái Chờ KT Duyệt (hiện: ${so.status})` }

        await prisma.salesOrder.update({ where: { id }, data: { status: 'DRAFT' } })
        await logAudit({
            action: 'ACCOUNTING_REJECT',
            entityType: 'SalesOrder',
            entityId: id,
            newValue: {
                status: 'DRAFT',
                soNo: so.soNo,
                reason: reason || 'KT từ chối — trả về DRAFT để sửa',
            },
        }).catch(() => { })

        revalidatePath('/dashboard/sales')
        revalidateCache('sales')
        revalidateCache('dashboard')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Internal: Advance SO status (called by event hooks, NOT by UI) ──
// Used by: confirmDeliveryOrder → PARTIALLY_DELIVERED/DELIVERED
//          createARInvoice → INVOICED
//          recordPayment → PAID
// DO NOT expose this to client components directly.
export async function advanceSalesOrderStatus(id: string, toStatus: SOStatus): Promise<{ success: boolean; error?: string }> {
    const allowed: Record<string, SOStatus[]> = {
        PENDING_ACCOUNTING: ['CONFIRMED'],
        CONFIRMED: ['PARTIALLY_DELIVERED', 'DELIVERED'],
        PARTIALLY_DELIVERED: ['DELIVERED'],
        DELIVERED: ['INVOICED'],
        INVOICED: ['PAID'],
    }
    try {
        const so = await prisma.salesOrder.findUnique({ where: { id }, select: { status: true, soNo: true, isInvoiceExempt: true } })
        if (!so) return { success: false, error: 'Không tìm thấy SO' }
        const allowedTransitions = [...(allowed[so.status] || [])]
        if (so.isInvoiceExempt && so.status === 'DELIVERED') {
            allowedTransitions.push('PAID')
        }
        if (!allowedTransitions.includes(toStatus)) {
            return { success: false, error: `Không thể chuyển từ ${so.status} → ${toStatus}` }
        }
        await prisma.salesOrder.update({ where: { id }, data: { status: toStatus } })

        try {
            await logAudit({
                action: 'STATUS_CHANGE',
                entityType: 'SalesOrder',
                entityId: id,
                description: `SO ${so.soNo}: ${so.status} → ${toStatus} (auto)`,
                newValue: { from: so.status, to: toStatus, trigger: 'event_driven' },
            })
        } catch { /* silent */ }

        revalidatePath('/dashboard/sales')
        revalidateCache('sales')
        revalidateCache('dashboard')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Đánh dấu / Hủy đánh dấu miễn xuất hóa đơn VAT (Chỉ Kế toán & Admin) ──
export async function toggleInvoiceExempt(
    soId: string, 
    isExempt: boolean, 
    reason?: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await requireAuth()
        const isAccountant = hasRole(user, 'Kế Toán', 'KE_TOAN', 'ACCOUNTANT') ||
                             user.permissions?.includes('TAX:WRITE') ||
                             user.permissions?.includes('FIN:WRITE')
        const isAdmin = hasRole(user, 'Admin', 'ADMIN', 'CEO', 'DIRECTOR') ||
                        user.permissions?.includes('SYS:ADMIN')

        if (!isAccountant && !isAdmin) {
            return { success: false, error: 'Chỉ có Kế toán hoặc Quản trị viên/Ban giám đốc mới có quyền thay đổi trạng thái miễn hóa đơn VAT.' }
        }

        const so = await prisma.salesOrder.findUnique({
            where: { id: soId },
            include: { arInvoices: { select: { id: true, invoiceNo: true } } }
        })
        if (!so) return { success: false, error: 'Không tìm thấy đơn hàng.' }

        if (isExempt && so.arInvoices.length > 0) {
            return { 
                success: false, 
                error: `Đơn hàng này đã có hóa đơn VAT (${so.arInvoices.map(i => i.invoiceNo).join(', ')}). Vui lòng gỡ bỏ hóa đơn trước khi đánh dấu miễn hóa đơn.` 
            }
        }

        const cleanReason = isExempt ? (reason?.trim() || 'Khách không lấy hóa đơn') : null

        await prisma.salesOrder.update({
            where: { id: soId },
            data: {
                isInvoiceExempt: isExempt,
                invoiceExemptReason: cleanReason,
                invoiceExemptBy: isExempt ? (user.name || user.email) : null,
                invoiceExemptAt: isExempt ? new Date() : null,
            }
        })

        try {
            await logAudit({
                userId: user.id,
                userName: user.name,
                action: 'UPDATE',
                entityType: 'SalesOrder',
                entityId: soId,
                description: isExempt 
                    ? `Đánh dấu không xuất hóa đơn VAT cho SO ${so.soNo} (Lý do: ${cleanReason}) bởi ${user.name}`
                    : `Hủy đánh dấu không xuất hóa đơn VAT cho SO ${so.soNo} bởi ${user.name}`,
                newValue: { isInvoiceExempt: isExempt, reason: cleanReason },
            })
        } catch { /* silent */ }

        revalidatePath('/dashboard/sales')
        revalidateCache('sales')
        revalidateCache('dashboard')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message || 'Lỗi hệ thống' }
    }
}

// ── Xác nhận thu tiền cho đơn hàng (Dành cho đơn không xuất HĐ hoặc đã xuất HĐ) ──
export async function markSalesOrderPaid(
    soId: string,
    paymentDetails?: { method?: string; notes?: string }
): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await requireAuth()
        const isAccountant = hasRole(user, 'Kế Toán', 'KE_TOAN', 'ACCOUNTANT') ||
                             user.permissions?.includes('FIN:WRITE')
        const isAdmin = hasRole(user, 'Admin', 'ADMIN', 'CEO', 'DIRECTOR') ||
                        user.permissions?.includes('SYS:ADMIN')

        if (!isAccountant && !isAdmin) {
            return { success: false, error: 'Chỉ có Kế toán hoặc Quản trị viên mới có quyền xác nhận thu tiền đơn hàng.' }
        }

        const so = await prisma.salesOrder.findUnique({
            where: { id: soId },
            select: { id: true, soNo: true, status: true, isInvoiceExempt: true, totalAmount: true, vatAmount: true }
        })
        if (!so) return { success: false, error: 'Không tìm thấy đơn hàng.' }

        if (!['DELIVERED', 'INVOICED'].includes(so.status)) {
            return { success: false, error: `Chỉ đơn hàng Đã Giao (DELIVERED) hoặc Đã Xuất HĐ (INVOICED) mới có thể chuyển sang Đã Thu Tiền (PAID). Trạng thái hiện tại: ${so.status}` }
        }

        await prisma.salesOrder.update({
            where: { id: soId },
            data: { status: 'PAID' }
        })

        try {
            await logAudit({
                userId: user.id,
                userName: user.name,
                action: 'STATUS_CHANGE',
                entityType: 'SalesOrder',
                entityId: soId,
                description: `Xác nhận thu tiền (PAID) cho SO ${so.soNo}${so.isInvoiceExempt ? ' [Đơn không xuất HĐ VAT - Đầy đủ VAT]' : ''} bởi ${user.name}`,
                newValue: { status: 'PAID', ...paymentDetails },
            })
        } catch { /* silent */ }

        revalidatePath('/dashboard/sales')
        revalidateCache('sales')
        revalidateCache('dashboard')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message || 'Lỗi xác nhận thu tiền' }
    }
}


// ── Cancel SO — releases allocation quotas & enforces strict business logic ─
export async function cancelSalesOrder(id: string): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await requireAuth()
        const so = await prisma.salesOrder.findUnique({
            where: { id },
            select: { id: true, soNo: true, status: true, salesRepId: true, totalAmount: true },
        })
        if (!so) return { success: false, error: 'Đơn hàng không tồn tại' }

        // 1. Check Role Restrictions
        if (hasRole(user, 'Thủ Kho', 'THU_KHO')) {
            return { success: false, error: 'Thủ kho không có quyền hủy đơn bán hàng.' }
        }

        const isManagerOrAdmin = hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')
        const isOwningSalesRep = hasRole(user, 'Sales Rep', 'SALES_REP') && so.salesRepId === user.id

        if (!isManagerOrAdmin && !isOwningSalesRep) {
            return { success: false, error: 'Bạn không có quyền huỷ đơn hàng này.' }
        }

        // 2. Check Status Restrictions
        if (['CANCELLED'].includes(so.status)) {
            return { success: false, error: 'Đơn hàng đã ở trạng thái Đã Hủy.' }
        }

        if (['DELIVERED', 'INVOICED', 'PAID'].includes(so.status)) {
            return { success: false, error: 'Không thể hủy đơn hàng đã xuất kho hoặc đã lập hóa đơn/thanh toán. Vui lòng thực hiện quy trình Trả hàng.' }
        }

        // Sales Reps can only cancel their own order if it's still in DRAFT or PENDING_APPROVAL
        if (!isManagerOrAdmin && isOwningSalesRep && !['DRAFT', 'PENDING_APPROVAL'].includes(so.status)) {
            return { success: false, error: 'Đơn hàng đã được duyệt/xác nhận. Sales Rep không thể tự hủy, vui lòng liên hệ Quản lý/Kế toán.' }
        }

        // 3. Check if there are confirmed/shipped Delivery Orders (DO) in WMS
        const activeDO = await prisma.deliveryOrder.findFirst({
            where: { soId: id, status: { in: ['PICKING', 'PACKED', 'SHIPPED', 'DELIVERED'] } }
        })
        if (activeDO) {
            return { success: false, error: `Đơn hàng đã có phiếu xuất kho (${activeDO.doNo}) đã xử lý. Không thể hủy trực tiếp.` }
        }

        // 4. Release allocation quotas linked to this SO
        const soLines = await prisma.salesOrderLine.findMany({
            where: { soId: id },
            include: { allocationLogs: { where: { action: 'USE' } } },
        })

        for (const line of soLines) {
            for (const log of line.allocationLogs) {
                await prisma.$transaction([
                    prisma.allocationQuota.update({
                        where: { id: log.quotaId },
                        data: { qtySold: { decrement: Number(log.qtyUsed) } },
                    }),
                    prisma.allocationLog.create({
                        data: {
                            quotaId: log.quotaId,
                            soLineId: line.id,
                            qtyUsed: Number(log.qtyUsed),
                            action: 'RELEASE',
                        },
                    }),
                ])
            }
        }

        // 5. Update SO status to CANCELLED
        await prisma.salesOrder.update({ where: { id }, data: { status: 'CANCELLED' } })

        try {
            await logAudit({
                userId: user.id,
                action: 'UPDATE',
                entityType: 'SalesOrder',
                entityId: id,
                newValue: { status: 'CANCELLED', previousStatus: so.status, quotaReleased: true }
            })
        } catch { /* silent */ }

        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard/allocation')
        revalidateCache('sales')
        revalidateCache('dashboard')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Sales stats ─────────────────────────────────
export async function getSalesStats(filters: {
    search?: string
    dateFrom?: string
    dateTo?: string
    salesRepId?: string
    channel?: SalesChannel
    legalEntityId?: string
    warehouseId?: string
    paymentTerm?: string
    invoiceFilter?: 'ALL' | 'INVOICED' | 'EXEMPT' | 'PENDING'
} = {}) {
    const { 
        search, dateFrom, dateTo, salesRepId, channel, legalEntityId, warehouseId, paymentTerm, invoiceFilter
    } = filters

    const user = await getCurrentUser()
    const isSalesRep = user && hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')

    const userId = user?.id ?? 'anonymous'
    const cacheKey = `sales:stats:${userId}:${search || 'none'}:${dateFrom || 'none'}:${dateTo || 'none'}:${salesRepId || 'all'}:${channel || 'all'}:${legalEntityId || 'all'}:${warehouseId || 'all'}:${paymentTerm || 'all'}:${invoiceFilter || 'all'}`

    return (async () => {
        const where: any = {}

        if (isSalesRep) {
            where.salesRepId = user.id
        } else if (salesRepId) {
            where.salesRepId = salesRepId
        }

        if (channel) where.channel = channel
        if (legalEntityId) where.legalEntityId = legalEntityId
        if (warehouseId) where.warehouseId = warehouseId
        if (paymentTerm) where.paymentTerm = paymentTerm

        if (invoiceFilter === 'INVOICED') {
            where.arInvoices = { some: {} }
        } else if (invoiceFilter === 'EXEMPT') {
            where.isInvoiceExempt = true
        } else if (invoiceFilter === 'PENDING') {
            where.isInvoiceExempt = false
            where.arInvoices = { none: {} }
        }

        if (dateFrom || dateTo) {
            where.createdAt = {}
            if (dateFrom) where.createdAt.gte = new Date(dateFrom)
            if (dateTo) where.createdAt.lte = new Date(dateTo + 'T23:59:59.999Z')
        } else {
            where.createdAt = { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) }
        }

        if (search) {
            where.OR = [
                { soNo: { contains: search, mode: 'insensitive' } },
                { customer: { name: { contains: search, mode: 'insensitive' } } },
                { customer: { code: { contains: search, mode: 'insensitive' } } },
            ]
        }

        const revWhere = {
            ...where,
            orderType: { not: 'CONSIGNMENT' as any },
            status: { in: ['CONFIRMED', 'PARTIALLY_DELIVERED', 'DELIVERED', 'INVOICED', 'PAID'] }
        }

        const [totals, byStatus, exemptRev, invoicedRev] = await Promise.all([
            prisma.salesOrder.aggregate({
                where: revWhere,
                _sum: { totalAmount: true },
                _count: true,
            }),
            prisma.salesOrder.groupBy({
                by: ['status'],
                where,
                _count: true
            }),
            prisma.salesOrder.aggregate({
                where: {
                    ...revWhere,
                    isInvoiceExempt: true,
                },
                _sum: { totalAmount: true },
                _count: true,
            }),
            prisma.salesOrder.aggregate({
                where: {
                    ...revWhere,
                    arInvoices: { some: {} },
                },
                _sum: { totalAmount: true },
                _count: true,
            }),
        ])

        const statusMap = Object.fromEntries(byStatus.map((s) => [s.status, s._count]))
        const totalAmount = Number(totals._sum.totalAmount ?? 0)
        const revenueWithInvoice = Number(invoicedRev._sum.totalAmount ?? 0)
        const revenueExemptInvoice = Number(exemptRev._sum.totalAmount ?? 0)
        const revenuePendingInvoice = Math.max(0, totalAmount - revenueWithInvoice - revenueExemptInvoice)

        return {
            monthRevenue: totalAmount,
            monthOrders: totals._count,
            revenueWithInvoice,
            ordersWithInvoice: invoicedRev._count,
            revenueExemptInvoice,
            ordersExemptInvoice: exemptRev._count,
            revenuePendingInvoice,
            pendingApproval: (statusMap['PENDING_APPROVAL'] ?? 0) + (statusMap['PENDING_ACCOUNTING'] ?? 0),
            draft: statusMap['DRAFT'] ?? 0,
            confirmed: statusMap['CONFIRMED'] ?? 0,
        }
    })()
}

// ── SO Margin analysis (per line COGS vs selling price)
export type SOMarginLine = {
    lineId: string
    productId: string
    skuCode: string
    productName: string
    qty: number
    unitPrice: number
    lineDiscountPct: number
    revenue: number
    avgCost: number
    cogs: number
    margin: number
    marginPct: number
    isNegative: boolean
    priceSource?: string | null
}

export type SOMarginData = {
    lines: SOMarginLine[]
    totalRevenue: number
    totalCOGS: number
    totalMargin: number
    totalMarginPct: number
    hasNegativeMargin: boolean
}

export async function getSOMarginData(soId: string): Promise<SOMarginData | null> {
    const user = await requireAuth()
    if (!hasRole(user, 'CEO', 'Kế Toán', 'KE_TOAN', 'Sales Manager', 'SALES_MGR')) {
        return null
    }

    const so = await prisma.salesOrder.findUnique({
        where: { id: soId },
        include: {
            lines: {
                include: {
                    product: { select: { skuCode: true, productName: true } },
                },
            },
        },
    })
    if (!so) return null

    const productIds = [...new Set(so.lines.map(l => l.productId))]

    // Get weighted average cost per product from available stock lots + ProductMarginPrice fallback
    const [costData, marginPrices] = await Promise.all([
        Promise.all(
            productIds.map(async pid => {
                const lots = await prisma.stockLot.findMany({
                    where: { productId: pid, qtyAvailable: { gt: 0 } },
                    select: { qtyAvailable: true, unitLandedCost: true },
                })
                const totalQty = lots.reduce((s, l) => s + Number(l.qtyAvailable), 0)
                const totalValue = lots.reduce(
                    (s, l) => s + Number(l.qtyAvailable) * Number(l.unitLandedCost), 0
                )
                return { productId: pid, avgCost: totalQty > 0 ? totalValue / totalQty : 0 }
            })
        ),
        prisma.productMarginPrice.findMany({
            where: { productId: { in: productIds } },
            select: { productId: true, costPrice: true },
        }),
    ])
    const marginCostMap = Object.fromEntries(marginPrices.map(m => [m.productId, Number(m.costPrice)]))
    const costMap = Object.fromEntries(costData.map(c => [c.productId, c.avgCost > 0 ? c.avgCost : (marginCostMap[c.productId] ?? 0)]))

    let totalRevenue = 0
    let totalCOGS = 0
    let hasNegativeMargin = false

    const lines: SOMarginLine[] = so.lines.map(l => {
        const qty = Number(l.qtyOrdered)
        const unitPrice = Number(l.unitPrice)
        const discPct = Number(l.lineDiscountPct)
        const revenue = qty * unitPrice * (1 - discPct / 100)
        const avgCost = costMap[l.productId] ?? 0
        const cogs = qty * avgCost
        const margin = revenue - cogs
        const marginPct = revenue > 0 ? (margin / revenue) * 100 : 0
        const isNegative = margin < 0

        if (isNegative) hasNegativeMargin = true
        totalRevenue += revenue
        totalCOGS += cogs

        return {
            lineId: l.id,
            productId: l.productId,
            skuCode: l.product.skuCode,
            productName: l.product.productName,
            qty,
            unitPrice,
            lineDiscountPct: discPct,
            revenue,
            avgCost,
            cogs,
            margin,
            marginPct,
            isNegative,
            priceSource: l.priceSource ?? null,
        }
    })

    const totalMargin = totalRevenue - totalCOGS
    const totalMarginPct = totalRevenue > 0 ? (totalMargin / totalRevenue) * 100 : 0

    return { lines, totalRevenue, totalCOGS, totalMargin, totalMarginPct, hasNegativeMargin }
}

// ═══════════════════════════════════════════════════
// ALLOCATION ENGINE — Campaign quota management
// ═══════════════════════════════════════════════════

export type AllocationCampaignRow = {
    id: string
    name: string
    productName: string
    skuCode: string
    productId: string
    totalQty: number
    allocatedQty: number
    soldQty: number
    remainingQty: number
    unit: string
    status: string
    startDate: Date
    endDate: Date
    quotaCount: number
}

export type AllocationQuotaRow = {
    id: string
    campaignId: string
    targetType: string
    targetId: string
    targetLabel: string
    qtyAllocated: number
    qtySold: number
    qtyRemaining: number
}

// ── List Campaigns ────────────────────────────────
export async function getAllocationCampaigns(): Promise<AllocationCampaignRow[]> {
    const campaigns = await prisma.allocationCampaign.findMany({
        include: {
            product: { select: { productName: true, skuCode: true } },
            quotas: { select: { qtyAllocated: true, qtySold: true } },
        },
        orderBy: { createdAt: 'desc' },
    })

    return campaigns.map(c => {
        const allocatedQty = c.quotas.reduce((s, q) => s + Number(q.qtyAllocated), 0)
        const soldQty = c.quotas.reduce((s, q) => s + Number(q.qtySold), 0)
        return {
            id: c.id,
            name: c.name,
            productName: c.product.productName,
            skuCode: c.product.skuCode,
            productId: c.productId,
            totalQty: Number(c.totalQty),
            allocatedQty,
            soldQty,
            remainingQty: Number(c.totalQty) - allocatedQty,
            unit: c.unit,
            status: c.status,
            startDate: c.startDate,
            endDate: c.endDate,
            quotaCount: c.quotas.length,
        }
    })
}

// ── Create Campaign ───────────────────────────────
export async function createAllocationCampaign(input: {
    name: string
    productId: string
    totalQty: number
    unit?: 'CASE' | 'BOTTLE'
    startDate: string
    endDate: string
}): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
        const campaign = await prisma.allocationCampaign.create({
            data: {
                name: input.name,
                productId: input.productId,
                totalQty: input.totalQty,
                unit: (input.unit ?? 'CASE') as any,
                startDate: new Date(input.startDate),
                endDate: new Date(input.endDate),
                status: 'ACTIVE',
            },
        })
        revalidatePath('/dashboard/sales')
        return { success: true, id: campaign.id }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Get campaign quotas ───────────────────────────
export async function getCampaignQuotas(campaignId: string): Promise<AllocationQuotaRow[]> {
    const quotas = await prisma.allocationQuota.findMany({
        where: { campaignId },
    })

    // Resolve target labels
    const result: AllocationQuotaRow[] = []
    for (const q of quotas) {
        let targetLabel = q.targetId
        if (q.targetType === 'SALES_REP') {
            const user = await prisma.user.findUnique({ where: { id: q.targetId }, select: { name: true } })
            targetLabel = user?.name ?? q.targetId
        } else if (q.targetType === 'CUSTOMER') {
            const cust = await prisma.customer.findUnique({ where: { id: q.targetId }, select: { name: true } })
            targetLabel = cust?.name ?? q.targetId
        }

        result.push({
            id: q.id,
            campaignId: q.campaignId,
            targetType: q.targetType,
            targetId: q.targetId,
            targetLabel,
            qtyAllocated: Number(q.qtyAllocated),
            qtySold: Number(q.qtySold),
            qtyRemaining: Number(q.qtyAllocated) - Number(q.qtySold),
        })
    }
    return result
}

// ── Add/Update Quota ──────────────────────────────
export async function upsertAllocationQuota(input: {
    campaignId: string
    targetType: 'SALES_REP' | 'CUSTOMER' | 'CHANNEL'
    targetId: string
    qtyAllocated: number
}): Promise<{ success: boolean; error?: string }> {
    try {
        // Check campaign total not exceeded
        const campaign = await prisma.allocationCampaign.findUnique({
            where: { id: input.campaignId },
            include: { quotas: true },
        })
        if (!campaign) return { success: false, error: 'Campaign không tồn tại' }

        const currentAllocated = campaign.quotas.reduce((s, q) => s + Number(q.qtyAllocated), 0)
        const existingQuota = campaign.quotas.find(
            q => q.targetType === input.targetType && q.targetId === input.targetId
        )
        const diff = input.qtyAllocated - (existingQuota ? Number(existingQuota.qtyAllocated) : 0)

        if (currentAllocated + diff > Number(campaign.totalQty)) {
            return { success: false, error: `Vượt quá tổng quota (${Number(campaign.totalQty)}). Còn lại: ${Number(campaign.totalQty) - currentAllocated}` }
        }

        if (existingQuota) {
            await prisma.allocationQuota.update({
                where: { id: existingQuota.id },
                data: { qtyAllocated: input.qtyAllocated },
            })
        } else {
            await prisma.allocationQuota.create({
                data: {
                    campaignId: input.campaignId,
                    targetType: input.targetType as any,
                    targetId: input.targetId,
                    qtyAllocated: input.qtyAllocated,
                    qtySold: 0,
                },
            })
        }

        revalidatePath('/dashboard/sales')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Check Quota before SO creation ────────────────
export async function checkAllocationQuota(input: {
    productId: string
    salesRepId: string
    customerId: string
    channel: string
    qtyRequested: number
}): Promise<{ allowed: boolean; availableQty: number; campaignId?: string; quotaId?: string; reason?: string }> {
    // Find active campaigns for this product
    const now = new Date()
    const campaigns = await prisma.allocationCampaign.findMany({
        where: {
            productId: input.productId,
            status: 'ACTIVE',
            startDate: { lte: now },
            endDate: { gte: now },
        },
        include: { quotas: true },
    })

    if (campaigns.length === 0) {
        return { allowed: true, availableQty: input.qtyRequested, reason: 'Không có campaign allocation cho sản phẩm này' }
    }

    // Check quotas across all active campaigns
    for (const campaign of campaigns) {
        // Check by sales rep
        const repQuota = campaign.quotas.find(
            q => q.targetType === 'SALES_REP' && q.targetId === input.salesRepId
        )
        if (repQuota) {
            const available = Number(repQuota.qtyAllocated) - Number(repQuota.qtySold)
            return {
                allowed: input.qtyRequested <= available,
                availableQty: available,
                campaignId: campaign.id,
                quotaId: repQuota.id,
                reason: input.qtyRequested > available ? `Quota còn ${available}, yêu cầu ${input.qtyRequested}` : undefined,
            }
        }

        // Check by customer
        const custQuota = campaign.quotas.find(
            q => q.targetType === 'CUSTOMER' && q.targetId === input.customerId
        )
        if (custQuota) {
            const available = Number(custQuota.qtyAllocated) - Number(custQuota.qtySold)
            return {
                allowed: input.qtyRequested <= available,
                availableQty: available,
                campaignId: campaign.id,
                quotaId: custQuota.id,
                reason: input.qtyRequested > available ? `Quota còn ${available}, yêu cầu ${input.qtyRequested}` : undefined,
            }
        }

        // Check by channel
        const chanQuota = campaign.quotas.find(
            q => q.targetType === 'CHANNEL' && q.targetId === input.channel
        )
        if (chanQuota) {
            const available = Number(chanQuota.qtyAllocated) - Number(chanQuota.qtySold)
            return {
                allowed: input.qtyRequested <= available,
                availableQty: available,
                campaignId: campaign.id,
                quotaId: chanQuota.id,
                reason: input.qtyRequested > available ? `Quota còn ${available}, yêu cầu ${input.qtyRequested}` : undefined,
            }
        }
    }

    return { allowed: true, availableQty: input.qtyRequested, reason: 'Không có quota giới hạn cho đối tượng này' }
}

// ── Consume quota when SO is confirmed ────────────
export async function consumeAllocationQuota(input: {
    quotaId: string
    soLineId: string
    qtyUsed: number
}): Promise<{ success: boolean; error?: string }> {
    try {
        await prisma.$transaction([
            prisma.allocationQuota.update({
                where: { id: input.quotaId },
                data: { qtySold: { increment: input.qtyUsed } },
            }),
            prisma.allocationLog.create({
                data: {
                    quotaId: input.quotaId,
                    soLineId: input.soLineId,
                    qtyUsed: input.qtyUsed,
                    action: 'USE',
                },
            }),
        ])
        revalidatePath('/dashboard/sales')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// FIFO PICK LIST SUGGESTION — SO → DO Auto-suggest
// ═══════════════════════════════════════════════════

export type PickSuggestionLine = {
    productId: string
    productName: string
    skuCode: string
    qtyOrdered: number
    picks: { lotId: string; lotNo: string; locationCode: string; qty: number; receivedDate: string }[]
    isFullyAllocated: boolean
    shortfall: number
}

export type PickListSuggestion = {
    soId: string
    soNo: string
    customerName: string
    lines: PickSuggestionLine[]
    allFullyAllocated: boolean
    totalShortfall: number
}

export async function suggestPickListForSO(soId: string): Promise<{ success: boolean; suggestion?: PickListSuggestion; error?: string }> {
    try {
        const so = await prisma.salesOrder.findUnique({
            where: { id: soId },
            include: {
                customer: { select: { name: true } },
                lines: {
                    include: { product: { select: { skuCode: true, productName: true } } },
                },
            },
        })
        if (!so) return { success: false, error: 'SO not found' }
        if (!['CONFIRMED', 'PARTIALLY_DELIVERED'].includes(so.status)) {
            return { success: false, error: `SO trạng thái ${so.status} — chỉ hỗ trợ CONFIRMED / PARTIALLY_DELIVERED` }
        }

        const lines: PickSuggestionLine[] = []
        let totalShortfall = 0

        for (const soLine of so.lines) {
            const qtyNeeded = Number(soLine.qtyOrdered)

            // FIFO: oldest receivedDate first
            const lots = await prisma.stockLot.findMany({
                where: {
                    productId: soLine.productId,
                    status: 'AVAILABLE',
                    qtyAvailable: { gt: 0 },
                },
                include: { location: { select: { locationCode: true } } },
                orderBy: { receivedDate: 'asc' },
            })

            let remaining = qtyNeeded
            const picks: PickSuggestionLine['picks'] = []

            for (const lot of lots) {
                if (remaining <= 0) break
                const available = Number(lot.qtyAvailable)
                const pick = Math.min(available, remaining)
                picks.push({
                    lotId: lot.id,
                    lotNo: lot.lotNo,
                    locationCode: lot.location.locationCode,
                    qty: pick,
                    receivedDate: lot.receivedDate.toISOString().slice(0, 10),
                })
                remaining -= pick
            }

            const shortfall = Math.max(0, remaining)
            totalShortfall += shortfall

            lines.push({
                productId: soLine.productId,
                productName: soLine.product.productName,
                skuCode: soLine.product.skuCode,
                qtyOrdered: qtyNeeded,
                picks,
                isFullyAllocated: shortfall === 0,
                shortfall,
            })
        }

        return {
            success: true,
            suggestion: {
                soId,
                soNo: so.soNo,
                customerName: so.customer.name,
                lines,
                allFullyAllocated: totalShortfall === 0,
                totalShortfall,
            },
        }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// ENHANCED SO FEATURES — Timeline, Clone, Export
// ═══════════════════════════════════════════════════

// ── SO Timeline (audit trail) ─────────────────────
export type SOTimelineEvent = {
    id: string
    action: string
    description: string | null
    userName: string | null
    createdAt: Date
}

export async function getSOTimeline(soId: string): Promise<SOTimelineEvent[]> {
    const so = await prisma.salesOrder.findUnique({ where: { id: soId }, select: { soNo: true } })
    if (!so) return []

    const deliveryOrders = await prisma.deliveryOrder.findMany({
        where: { soId },
        select: { id: true, doNo: true }
    })
    const arInvoices = await prisma.aRInvoice.findMany({
        where: { soId },
        select: { id: true, invoiceNo: true }
    })

    const doIds = deliveryOrders.map(d => d.id)
    const invIds = arInvoices.map(i => i.id)

    const logs = await prisma.auditLog.findMany({
        where: {
            OR: [
                { entityType: 'SalesOrder', entityId: soId },
                { entityType: 'DeliveryOrder', entityId: { in: doIds } },
                { entityType: 'ARInvoice', entityId: { in: invIds } },
            ],
        },
        orderBy: { createdAt: 'desc' },
        take: 40,
        select: { id: true, action: true, userName: true, createdAt: true, newValue: true, entityType: true, entityId: true },
    })

    return logs.map(l => {
        const nv = l.newValue as Record<string, any> | null
        let desc = nv?.description ?? nv?.trigger
        if (!desc) {
            if (l.entityType === 'DeliveryOrder') {
                const doNo = deliveryOrders.find(d => d.id === l.entityId)?.doNo ?? ''
                desc = `Phiếu xuất ${doNo}: ${l.action}`
            } else if (l.entityType === 'ARInvoice') {
                const invNo = arInvoices.find(i => i.id === l.entityId)?.invoiceNo ?? ''
                desc = `Hóa đơn ${invNo}: ${l.action}`
            } else {
                desc = `Đơn hàng ${so.soNo}: ${l.action}`
            }
        }
        return {
            id: l.id,
            action: l.action,
            description: typeof desc === 'string' ? desc : JSON.stringify(desc),
            userName: l.userName,
            createdAt: l.createdAt,
        }
    })
}

// ── Clone SO (create DRAFT copy) ──────────────────
export async function cloneSalesOrder(sourceId: string): Promise<{ success: boolean; soId?: string; soNo?: string; error?: string }> {
    try {
        const user = await requireAuth()
        const source = await prisma.salesOrder.findUnique({
            where: { id: sourceId },
            include: { lines: true },
        })
        if (!source) return { success: false, error: 'SO không tồn tại' }

        if (hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')) {
            if (source.salesRepId !== user.id) {
                return { success: false, error: 'Bạn không có quyền sao chép đơn hàng của Sales khác.' }
            }
        }

        // Generate unique SO number
        const now = new Date()
        const yy = String(now.getFullYear()).slice(-2)
        const mm = String(now.getMonth() + 1).padStart(2, '0')
        const prefix = `SO-${yy}${mm}-`
        const last = await prisma.salesOrder.findFirst({
            where: { soNo: { startsWith: prefix } },
            orderBy: { soNo: 'desc' },
            select: { soNo: true },
        })
        const seq = last ? parseInt(last.soNo.slice(-4)) + 1 : 1
        const soNo = `${prefix}${String(seq).padStart(4, '0')}`

        const newSO = await prisma.salesOrder.create({
            data: {
                soNo,
                customerId: source.customerId,
                salesRepId: source.salesRepId,
                channel: source.channel,
                paymentTerm: source.paymentTerm,
                shippingAddressId: source.shippingAddressId,
                orderDiscount: source.orderDiscount,
                totalAmount: source.totalAmount,
                status: 'DRAFT',
                legalEntityId: source.legalEntityId,
                lines: {
                    create: source.lines.map(l => ({
                        productId: l.productId,
                        qtyOrdered: l.qtyOrdered,
                        unitPrice: l.unitPrice,
                        lineDiscountPct: l.lineDiscountPct,
                    })),
                },
            },
        })

        logAudit({
            action: 'CREATE',
            entityType: 'SalesOrder',
            entityId: newSO.id,
            description: `Clone ${source.soNo} → ${soNo}`,
        })

        revalidatePath('/dashboard/sales')
        revalidateCache('sales')
        return { success: true, soId: newSO.id, soNo }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Export SO list (CSV data) ─────────────────────
export async function exportSalesOrdersExcel(filters: {
    status?: SOStatus
    dateFrom?: string
    dateTo?: string
    salesRepId?: string
    channel?: SalesChannel
    legalEntityId?: string
    warehouseId?: string
    paymentTerm?: string
    pendingAction?: boolean
    orderType?: SOType | 'ALL'
} = {}): Promise<{ base64: string }> {
    const user = await requireAuth()
    const { status, dateFrom, dateTo, salesRepId, channel, legalEntityId, warehouseId, paymentTerm, pendingAction, orderType } = filters
    const where: any = {}

    if (user && hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')) {
        where.salesRepId = user.id
    } else if (salesRepId) {
        where.salesRepId = salesRepId
    }

    if (status) where.status = status
    if (channel) where.channel = channel
    if (orderType && orderType !== 'ALL') where.orderType = orderType
    if (legalEntityId) where.legalEntityId = legalEntityId
    if (warehouseId) where.warehouseId = warehouseId
    if (paymentTerm) where.paymentTerm = paymentTerm
    
    if (pendingAction) {
        where.status = { in: ['PENDING_APPROVAL', 'PENDING_ACCOUNTING'] }
    }

    if (dateFrom || dateTo) {
        where.createdAt = {}
        if (dateFrom) where.createdAt.gte = new Date(dateFrom)
        if (dateTo) where.createdAt.lte = new Date(dateTo + 'T23:59:59.999Z')
    }

    const orders = await prisma.salesOrder.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 5000,
        include: {
            customer: {
                select: {
                    name: true,
                    code: true,
                    taxId: true,
                    vatCompanyName: true,
                    vatAddress: true,
                    vatEmail: true,
                    vatBuyerName: true,
                    addresses: {
                        select: { address: true },
                        orderBy: [{ isBilling: 'desc' }, { isDefault: 'desc' }, { id: 'asc' }],
                        take: 1,
                    },
                    parent: {
                        select: {
                            name: true,
                            taxId: true,
                            vatCompanyName: true,
                            vatAddress: true,
                            vatEmail: true,
                            vatBuyerName: true,
                            addresses: {
                                select: { address: true },
                                orderBy: [{ isBilling: 'desc' }, { isDefault: 'desc' }, { id: 'asc' }],
                                take: 1,
                            },
                        },
                    },
                },
            },
            salesRep: { select: { name: true } },
            legalEntity: { select: { name: true } },
            warehouse: { select: { name: true } },
            arInvoices: { select: { invoiceNo: true } },
            deliveryOrders: { select: { status: true } },
            lines: {
                include: {
                    product: { select: { skuCode: true, productName: true, invoiceName: true, country: true, wineType: true } },
                },
            },
        },
    })

    // Sheet 1: Chi Tiết Đơn Hàng Dùng Xuất Hóa Đơn Điện Tử (MISA, Viettel S-Invoice, VNPT)
    const lineItemExportData: any[] = []
    for (const o of orders) {
        const orderVatRate = Number(o.vatRate ?? 10)
        const parent = o.customer.parent
        const vatCompanyName = parent?.vatCompanyName || parent?.name || o.customer.vatCompanyName || o.customer.name
        const taxId = parent?.taxId || o.customer.taxId || ''
        const vatAddress = parent
            ? (parent.vatAddress || parent.addresses?.[0]?.address || '')
            : (o.customer.vatAddress || o.customer.addresses?.[0]?.address || '')
        const vatEmail = parent?.vatEmail || o.customer.vatEmail || ''

        if (o.lines.length === 0) {
            lineItemExportData.push({
                'Số Đơn Hàng (SO)': o.soNo,
                'Số Hóa Đơn': o.arInvoices?.map(i => i.invoiceNo).join(', ') || '',
                'Ngày Lập Đơn': o.createdAt.toISOString().split('T')[0],
                'Mã Khách Hàng': o.customer.code,
                'Tên Khách Hàng': o.customer.name,
                'Tên Công Ty Xuất HĐ': vatCompanyName,
                'Mã Số Thuế': taxId,
                'Địa Chỉ Thuế VAT': vatAddress,
                'Email Nhận HĐ': vatEmail,
                'Kênh Bán Hàng': o.channel,
                'Pháp Nhân Xuất HĐ': o.legalEntity?.name ?? '',
                'Kho Xuất': o.warehouse?.name ?? '',
                'Mã SKU': '',
                'Tên Sản Phẩm / Rượu Vang': '',
                'Vintage / Năm SX': '',
                'Đơn Vị Tính': '',
                'Số Lượng': 0,
                'Đơn Giá Trước Thuế (VND)': 0,
                'Chiết Khấu Dòng (%)': 0,
                'Thành Tiền Trước Thuế (VND)': 0,
                'Thuế Suất VAT (%)': orderVatRate,
                'Tiền Thuế VAT (VND)': Number(o.vatAmount || 0),
                'Tổng Thanh Toán (Sau Thuế)': Number(o.totalAmount),
                'Nhân Viên Sales': o.salesRep.name,
                'Điều Khoản Thanh Toán': o.paymentTerm,
                'Trạng Thái Đơn': o.status,
                'Ghi Chú': o.notes || '',
            })
        } else {
            for (const line of o.lines) {
                const qty = Number(line.qtyOrdered)
                const price = Number(line.unitPrice)
                const lineDisc = Number(line.lineDiscountPct || 0)
                const lineSubtotal = qty * price * (1 - lineDisc / 100)
                const vatRate = Number(line.vatRate ?? orderVatRate)
                const lineVat = lineSubtotal * (vatRate / 100)
                const lineTotal = lineSubtotal + lineVat

                lineItemExportData.push({
                    'Số Đơn Hàng (SO)': o.soNo,
                    'Số Hóa Đơn': o.arInvoices?.map(i => i.invoiceNo).join(', ') || '',
                    'Ngày Lập Đơn': o.createdAt.toISOString().split('T')[0],
                    'Mã Khách Hàng': o.customer.code,
                    'Tên Khách Hàng': o.customer.name,
                    'Tên Công Ty Xuất HĐ': vatCompanyName,
                    'Mã Số Thuế': taxId,
                    'Địa Chỉ Thuế VAT': vatAddress,
                    'Email Nhận HĐ': vatEmail,
                    'Kênh Bán Hàng': o.channel,
                    'Pháp Nhân Xuất HĐ': o.legalEntity?.name ?? '',
                    'Kho Xuất': o.warehouse?.name ?? '',
                    'Mã SKU': line.product.skuCode,
                    'Tên Sản Phẩm / Rượu Vang': line.product.productName,
                    'Vintage / Năm SX': line.vintage ? String(line.vintage) : 'NV',
                    'Đơn Vị Tính': 'Chai',
                    'Số Lượng': qty,
                    'Đơn Giá Trước Thuế (VND)': price,
                    'Chiết Khấu Dòng (%)': lineDisc,
                    'Thành Tiền Trước Thuế (VND)': Math.round(lineSubtotal),
                    'Thuế Suất VAT (%)': vatRate,
                    'Tiền Thuế VAT (VND)': Math.round(lineVat),
                    'Tổng Thanh Toán (Sau Thuế)': Math.round(lineTotal),
                    'Nhân Viên Sales': o.salesRep.name,
                    'Điều Khoản Thanh Toán': o.paymentTerm,
                    'Trạng Thái Đơn': o.status,
                    'Ghi Chú': o.notes || '',
                })
            }
        }
    }

    // Sheet 2: Tổng Hợp Đơn Hàng
    const summaryExportData = orders.map(o => {
        let deliveryText = 'Chưa giao'
        if (o.status === 'DELIVERED' || o.deliveryOrders?.some(d => d.status === 'SHIPPED' || d.status === 'DELIVERED')) {
            deliveryText = 'Đã giao'
        } else if (o.status === 'PARTIALLY_DELIVERED') {
            deliveryText = 'Giao 1 phần'
        } else if (o.deliveryOrders?.some(d => ['DRAFT', 'PICKING', 'PACKED'].includes(d.status))) {
            deliveryText = 'Đang soạn hàng'
        }

        return {
            'Số Đơn Hàng (SO)': o.soNo,
            'Số Hóa Đơn': o.arInvoices?.map(i => i.invoiceNo).join(', ') || '',
            'Ngày Tạo': o.createdAt.toISOString().split('T')[0],
            'Khách Hàng': o.customer.name,
            'Mã Khách Hàng': o.customer.code,
            'Mã Số Thuế': o.customer.taxId || o.customer.parent?.taxId || '',
            'Kênh Bán Hàng': o.channel,
            'Doanh Số (VND)': Number(o.totalAmount),
            'Chiết Khấu (%)': Number(o.orderDiscount),
            'Tiền Thuế VAT': Number(o.vatAmount || 0),
            'Điều Khoản Thanh Toán': o.paymentTerm,
            'Nhân Viên Sales': o.salesRep.name,
            'Pháp Nhân': o.legalEntity?.name ?? '',
            'Kho Xuất': o.warehouse?.name ?? '',
            'Trạng Thái Đơn': o.status,
            'Trạng Thái Giao Hàng': deliveryText,
            'Số Dòng Hàng': o.lines.length,
        }
    })

    const workbook = XLSX.utils.book_new()
    const wsDetail = XLSX.utils.json_to_sheet(lineItemExportData)
    const wsSummary = XLSX.utils.json_to_sheet(summaryExportData)

    XLSX.utils.book_append_sheet(workbook, wsDetail, "Chi Tiết Đơn (Xuất HĐĐT)")
    XLSX.utils.book_append_sheet(workbook, wsSummary, "Tổng Hợp Đơn Hàng")

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    return { base64: buffer.toString('base64') }
}

export async function exportMisaSmeExcel(filters: {
    orderIds?: string[]
    status?: SOStatus
    dateFrom?: string
    dateTo?: string
    salesRepId?: string
    channel?: SalesChannel
    legalEntityId?: string
    warehouseId?: string
    paymentTerm?: string
    pendingAction?: boolean
    orderType?: SOType | 'ALL'
} = {}): Promise<{ base64: string; filename: string }> {
    const user = await requireAuth()
    const { orderIds, status, dateFrom, dateTo, salesRepId, channel, legalEntityId, warehouseId, paymentTerm, pendingAction, orderType } = filters
    const where: any = {}

    if (orderIds && orderIds.length > 0) {
        where.id = { in: orderIds }
    } else {
        if (user && hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')) {
            where.salesRepId = user.id
        } else if (salesRepId) {
            where.salesRepId = salesRepId
        }

        if (status) where.status = status
        if (channel) where.channel = channel
        if (orderType && orderType !== 'ALL') where.orderType = orderType
        if (legalEntityId) where.legalEntityId = legalEntityId
        if (warehouseId) where.warehouseId = warehouseId
        if (paymentTerm) where.paymentTerm = paymentTerm
        
        if (pendingAction) {
            where.status = { in: ['PENDING_APPROVAL', 'PENDING_ACCOUNTING'] }
        }

        if (dateFrom || dateTo) {
            where.createdAt = {}
            if (dateFrom) where.createdAt.gte = new Date(dateFrom)
            if (dateTo) where.createdAt.lte = new Date(dateTo + 'T23:59:59.999Z')
        }
    }

    const orders = await prisma.salesOrder.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 5000,
        include: {
            customer: {
                select: {
                    name: true,
                    code: true,
                    taxId: true,
                    vatCompanyName: true,
                    vatAddress: true,
                    vatEmail: true,
                    vatBuyerName: true,
                    addresses: {
                        select: { address: true },
                        orderBy: [{ isBilling: 'desc' }, { isDefault: 'desc' }, { id: 'asc' }],
                        take: 1,
                    },
                    parent: {
                        select: {
                            name: true,
                            taxId: true,
                            vatCompanyName: true,
                            vatAddress: true,
                            vatEmail: true,
                            vatBuyerName: true,
                            addresses: {
                                select: { address: true },
                                orderBy: [{ isBilling: 'desc' }, { isDefault: 'desc' }, { id: 'asc' }],
                                take: 1,
                            },
                        },
                    },
                },
            },
            salesRep: { select: { name: true } },
            legalEntity: { select: { name: true, code: true } },
            warehouse: { select: { name: true, code: true } },
            lines: {
                include: {
                    product: { select: { skuCode: true, productName: true, invoiceName: true, country: true, wineType: true } },
                },
            },
        },
    })

    const misaRows: any[] = []

    for (const o of orders) {
        const orderVatRate = Number(o.vatRate ?? 10)
        const dateObj = new Date(o.createdAt)
        const dateStr = `${dateObj.getDate().toString().padStart(2, '0')}/${(dateObj.getMonth() + 1).toString().padStart(2, '0')}/${dateObj.getFullYear()}`
        const parent = o.customer.parent
        const vatCompanyName = parent?.vatCompanyName || parent?.name || o.customer.vatCompanyName || o.customer.name
        const taxId = parent?.taxId || o.customer.taxId || ''
        const vatAddress = parent
            ? (parent.vatAddress || parent.addresses?.[0]?.address || '')
            : (o.customer.vatAddress || o.customer.addresses?.[0]?.address || '')
        const whCode = o.warehouse?.code || 'KHO_TONG'

        if (o.lines.length === 0) {
            misaRows.push({
                'Ngày chứng từ': dateStr,
                'Ngày hạch toán': dateStr,
                'Số chứng từ': o.soNo,
                'Mã đối tượng': o.customer.code,
                'Tên đối tượng': vatCompanyName,
                'Địa chỉ': vatAddress,
                'Mã số thuế': taxId,
                'Diễn giải': `Đơn bán hàng ${o.soNo} - ${o.customer.name}`,
                'Mã nhân viên bán hàng': o.salesRep.name,
                'Mã kho': whCode,
                'Mã hàng': '',
                'Tên hàng': '',
                'Vintage / Niên vụ': '',
                'Đơn vị tính': 'Chai',
                'Số lượng': 0,
                'Đơn giá': 0,
                'Thành tiền': 0,
                '% Chiết khấu': 0,
                'Tiền chiết khấu': 0,
                '% Thuế GTGT': orderVatRate,
                'Tiền thuế GTGT': Number(o.vatAmount || 0),
                'Tổng tiền thanh toán': Number(o.totalAmount),
                'TK Doanh thu': '5111',
                'TK Giá vốn': '6321',
                'TK Kho': '1561',
                'Điều khoản thanh toán': o.paymentTerm || 'Chưa thanh toán',
                'Ghi chú': o.notes || '',
            })
        } else {
            for (const line of o.lines) {
                const qty = Number(line.qtyOrdered)
                const price = Number(line.unitPrice)
                const lineDiscPct = Number(line.lineDiscountPct || 0)
                const totalBeforeDisc = qty * price
                const discAmount = totalBeforeDisc * (lineDiscPct / 100)
                const netBeforeVat = totalBeforeDisc - discAmount
                const vatRate = Number(line.vatRate ?? orderVatRate)
                const vatAmount = netBeforeVat * (vatRate / 100)
                const grandTotal = netBeforeVat + vatAmount

                misaRows.push({
                    'Ngày chứng từ': dateStr,
                    'Ngày hạch toán': dateStr,
                    'Số chứng từ': o.soNo,
                    'Mã đối tượng': o.customer.code,
                    'Tên đối tượng': vatCompanyName,
                    'Địa chỉ': vatAddress,
                    'Mã số thuế': taxId,
                    'Diễn giải': `Bán hàng rượu vang theo SO ${o.soNo} - ${o.customer.name}`,
                    'Mã nhân viên bán hàng': o.salesRep.name,
                    'Mã kho': whCode,
                    'Mã hàng': line.product.skuCode,
                    'Tên hàng': line.product.productName,
                    'Vintage / Niên vụ': line.vintage ? String(line.vintage) : 'NV',
                    'Đơn vị tính': 'Chai',
                    'Số lượng': qty,
                    'Đơn giá': price,
                    'Thành tiền': Math.round(totalBeforeDisc),
                    '% Chiết khấu': lineDiscPct,
                    'Tiền chiết khấu': Math.round(discAmount),
                    '% Thuế GTGT': vatRate,
                    'Tiền thuế GTGT': Math.round(vatAmount),
                    'Tổng tiền thanh toán': Math.round(grandTotal),
                    'TK Doanh thu': '5111',
                    'TK Giá vốn': '6321',
                    'TK Kho': '1561',
                    'Điều khoản thanh toán': o.paymentTerm || 'Chưa thanh toán',
                    'Ghi chú': o.notes || '',
                })
            }
        }
    }

    const workbook = XLSX.utils.book_new()
    const wsMisa = XLSX.utils.json_to_sheet(misaRows)
    XLSX.utils.book_append_sheet(workbook, wsMisa, "Import_MISA_SME")

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    const today = new Date().toISOString().split('T')[0]
    return {
        base64: buffer.toString('base64'),
        filename: `MISA_SME_SalesOrders_${today}.xlsx`
    }
}

export async function exportVnptInvoiceExcel(filters: {
    orderIds?: string[]
    status?: SOStatus
    dateFrom?: string
    dateTo?: string
    salesRepId?: string
    channel?: SalesChannel
    legalEntityId?: string
    warehouseId?: string
    paymentTerm?: string
    pendingAction?: boolean
    orderType?: SOType | 'ALL'
} = {}): Promise<{ base64: string; filename: string }> {
    const user = await requireAuth()
    const { orderIds, status, dateFrom, dateTo, salesRepId, channel, legalEntityId, warehouseId, paymentTerm, pendingAction, orderType } = filters
    const where: any = {}

    if (orderIds && orderIds.length > 0) {
        where.id = { in: orderIds }
    } else {
        if (user && hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')) {
            where.salesRepId = user.id
        } else if (salesRepId) {
            where.salesRepId = salesRepId
        }

        if (status) where.status = status
        if (channel) where.channel = channel
        if (orderType && orderType !== 'ALL') where.orderType = orderType
        if (legalEntityId) where.legalEntityId = legalEntityId
        if (warehouseId) where.warehouseId = warehouseId
        if (paymentTerm) where.paymentTerm = paymentTerm
        
        if (pendingAction) {
            where.status = { in: ['PENDING_APPROVAL', 'PENDING_ACCOUNTING'] }
        }

        if (dateFrom || dateTo) {
            where.createdAt = {}
            if (dateFrom) where.createdAt.gte = new Date(dateFrom)
            if (dateTo) where.createdAt.lte = new Date(dateTo + 'T23:59:59.999Z')
        }
    }

    const orders = await prisma.salesOrder.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 5000,
        include: {
            customer: {
                select: {
                    name: true,
                    code: true,
                    taxId: true,
                    vatCompanyName: true,
                    vatAddress: true,
                    vatEmail: true,
                    vatBuyerName: true,
                    addresses: {
                        select: { address: true },
                        orderBy: [{ isBilling: 'desc' }, { isDefault: 'desc' }, { id: 'asc' }],
                        take: 1,
                    },
                    parent: {
                        select: {
                            name: true,
                            taxId: true,
                            vatCompanyName: true,
                            vatAddress: true,
                            vatEmail: true,
                            vatBuyerName: true,
                            addresses: {
                                select: { address: true },
                                orderBy: [{ isBilling: 'desc' }, { isDefault: 'desc' }, { id: 'asc' }],
                                take: 1,
                            },
                        },
                    },
                },
            },
            salesRep: { select: { name: true } },
            legalEntity: { select: { name: true, code: true } },
            warehouse: { select: { name: true, code: true } },
            lines: {
                include: {
                    product: { select: { skuCode: true, productName: true, invoiceName: true, country: true, wineType: true } },
                },
            },
        },
    })

    const vnptRows: any[] = []
    const vnptSystemRows: any[] = []
    let orderIndex = 1

    for (const o of orders) {
        const orderVatRate = Number(o.vatRate ?? 10)
        const parent = o.customer.parent
        const taxId = parent?.taxId || o.customer.taxId || ''
        const isCorporate = Boolean(taxId || parent?.vatCompanyName || o.customer.vatCompanyName)
        
        // Tên người mua hàng: chỉ xuất khi có nhập vatBuyerName (ưu tiên con -> mẹ), để trống nếu không nhập
        const buyerName = (o.customer.vatBuyerName || parent?.vatBuyerName || '').trim()
        const companyName = parent?.vatCompanyName || parent?.name || o.customer.vatCompanyName || o.customer.name
        const vatAddress = parent
            ? (parent.vatAddress || parent.addresses?.[0]?.address || '')
            : (o.customer.vatAddress || o.customer.addresses?.[0]?.address || '')
        const vatEmail = parent?.vatEmail || o.customer.vatEmail || ''
        const whCode = o.warehouse?.code || 'KHO_TONG'
        const payMethod = 'Chuyển khoản/Tiền mặt'

        const fallbackNet = Number(o.totalAmount) - Number(o.vatAmount || 0)
        let lineSeq = 1
        if (o.lines.length === 0) {
            vnptRows.push({
                'STT_HD': orderIndex,
                'Mã_Cửa_Hàng': o.legalEntity?.code || whCode,
                'Mã_Khách_Hàng': o.customer.code,
                'Tên_Người_Mua': buyerName,
                'Tên_Đơn_Vị_Mua': companyName,
                'Mã_Số_Thuế': taxId,
                'Địa_Chỉ': vatAddress,
                'Email_Nhận_HD': vatEmail,
                'Hình_Thức_Thanh_Toán': payMethod,
                'Diễn_Giải': `Xuất hóa đơn GTGT đơn hàng số ${o.soNo}`,
                'STT_Hang': lineSeq,
                'Mã_Hàng_Hóa': '',
                'Tên_Hàng_Hóa': `Hóa đơn bán hàng ${o.soNo}`,
                'Đơn_Vị_Tính': 'Lô',
                'Số_Lượng': 1,
                'Đơn_Giá': Math.round(fallbackNet),
                'Thành_Tiền': Math.round(fallbackNet),
                'Tỷ_Lệ_Chiết_Khấu': Number(o.orderDiscount || 0),
                'Tiền_Chiết_Khấu': 0,
                'Thuế_Suất': `${orderVatRate}%`,
                'Tiền_Thuế_GTGT': Number(o.vatAmount || 0),
                'Tổng_Cộng': Number(o.totalAmount),
            })

            vnptSystemRows.push({
                'STTHD': orderIndex,
                'CusCode': o.customer.code,
                'Buyer': buyerName,
                'CusName': companyName,
                'CusTaxCode': taxId,
                'CusAddress': vatAddress,
                'CusEmail': vatEmail,
                'PaymentMethod': payMethod,
                'Note': `Xuất hóa đơn GTGT đơn hàng số ${o.soNo}`,
                'LineNo': lineSeq,
                'ProductCode': '',
                'ProductName': `Hóa đơn bán hàng ${o.soNo}`,
                'Unit': 'Lô',
                'Quantity': 1,
                'Price': Math.round(fallbackNet),
                'Amount': Math.round(fallbackNet),
                'DiscountRate': Number(o.orderDiscount || 0),
                'DiscountAmount': 0,
                'VatRate': `${orderVatRate}%`,
                'VatAmount': Number(o.vatAmount || 0),
                'TotalAmount': Number(o.totalAmount),
            })
            lineSeq++
        } else {
            const { items } = calculateVnptInvoiceTotals({
                channel: o.channel,
                orderType: o.orderType,
                orderDiscountPct: Number(o.orderDiscount || 0),
                defaultVatRate: orderVatRate,
                lines: o.lines.map((line) => ({
                    skuCode: line.product.skuCode,
                    productName: line.product.productName,
                    invoiceName: line.product.invoiceName,
                    wineType: line.product.wineType,
                    unit: 'Chai',
                    qtyOrdered: Number(line.qtyOrdered),
                    unitPrice: Number(line.unitPrice),
                    lineDiscountPct: Number(line.lineDiscountPct || 0),
                    vatRate: Number(line.vatRate ?? orderVatRate),
                })),
            })

            for (const item of items) {
                vnptRows.push({
                    'STT_HD': orderIndex,
                    'Mã_Cửa_Hàng': o.legalEntity?.code || whCode,
                    'Mã_Khách_Hàng': o.customer.code,
                    'Tên_Người_Mua': buyerName,
                    'Tên_Đơn_Vị_Mua': companyName,
                    'Mã_Số_Thuế': taxId,
                    'Địa_Chỉ': vatAddress,
                    'Email_Nhận_HD': vatEmail,
                    'Hình_Thức_Thanh_Toán': payMethod,
                    'Diễn_Giải': `Xuất hóa đơn bán hàng theo đơn số ${o.soNo}`,
                    'STT_Hang': lineSeq,
                    'Mã_Hàng_Hóa': item.productCode,
                    'Tên_Hàng_Hóa': item.productName,
                    'Đơn_Vị_Tính': item.unit || 'Chai',
                    'Số_Lượng': item.quantity,
                    'Đơn_Giá': item.unitPrice,
                    'Thành_Tiền': item.preVatBeforeDisc,
                    'Tỷ_Lệ_Chiết_Khấu': item.discountPct ?? 0,
                    'Tiền_Chiết_Khấu': item.discountAmount ?? 0,
                    'Thuế_Suất': item.vatRate,
                    'Tiền_Thuế_GTGT': item.vatAmount,
                    'Tổng_Cộng': item.totalAmount ?? (item.amount + item.vatAmount),
                })

                vnptSystemRows.push({
                    'STTHD': orderIndex,
                    'CusCode': o.customer.code,
                    'Buyer': buyerName,
                    'CusName': companyName,
                    'CusTaxCode': taxId,
                    'CusAddress': vatAddress,
                    'CusEmail': vatEmail,
                    'PaymentMethod': payMethod,
                    'Note': `Xuất hóa đơn bán hàng theo đơn số ${o.soNo}`,
                    'LineNo': lineSeq,
                    'ProductCode': item.productCode,
                    'ProductName': item.productName,
                    'Unit': item.unit || 'Chai',
                    'Quantity': item.quantity,
                    'Price': item.unitPrice,
                    'Amount': item.preVatBeforeDisc,
                    'DiscountRate': item.discountPct ?? 0,
                    'DiscountAmount': item.discountAmount ?? 0,
                    'VatRate': item.vatRate,
                    'VatAmount': item.vatAmount,
                    'TotalAmount': item.totalAmount ?? (item.amount + item.vatAmount),
                })
                lineSeq++
            }
        }
        orderIndex++
    }

    const workbook = XLSX.utils.book_new()
    const wsVnptVi = XLSX.utils.json_to_sheet(vnptRows)
    const wsVnptSys = XLSX.utils.json_to_sheet(vnptSystemRows)

    XLSX.utils.book_append_sheet(workbook, wsVnptVi, "VNPT_TiengViet")
    XLSX.utils.book_append_sheet(workbook, wsVnptSys, "VNPT_SystemTags")

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    const today = new Date().toISOString().split('T')[0]
    return {
        base64: buffer.toString('base64'),
        filename: `VNPT_Einvoice_1Tax_${today}.xlsx`
    }
}

// ── Status counts for quick filter tabs ───────────
export async function getSOStatusCounts(filters: {
    search?: string
    dateFrom?: string
    dateTo?: string
    salesRepId?: string
    channel?: SalesChannel
    legalEntityId?: string
    warehouseId?: string
    paymentTerm?: string
    pendingAction?: boolean
    orderType?: SOType | 'ALL'
    invoiceFilter?: 'ALL' | 'INVOICED' | 'EXEMPT' | 'PENDING'
} = {}): Promise<Record<string, number>> {
    const { 
        search, dateFrom, dateTo, salesRepId, channel, legalEntityId, warehouseId, paymentTerm, pendingAction, orderType, invoiceFilter
    } = filters

    const user = await getCurrentUser()
    const isSalesRep = user && hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')

    const userId = user?.id ?? 'anonymous'
    const cacheKey = `sales:status-counts:${userId}:${search || 'none'}:${dateFrom || 'none'}:${dateTo || 'none'}:${salesRepId || 'all'}:${channel || 'all'}:${legalEntityId || 'all'}:${warehouseId || 'all'}:${paymentTerm || 'all'}:${pendingAction ? 'true' : 'false'}:${invoiceFilter || 'all'}`

    return (async () => {
        const where: any = {}

        if (isSalesRep) {
            where.salesRepId = user.id
        } else if (salesRepId) {
            where.salesRepId = salesRepId
        }

        if (channel) where.channel = channel
        if (orderType && orderType !== 'ALL') where.orderType = orderType
        if (legalEntityId) where.legalEntityId = legalEntityId
        if (warehouseId) where.warehouseId = warehouseId
        if (paymentTerm) where.paymentTerm = paymentTerm

        if (pendingAction) {
            where.status = { in: ['PENDING_APPROVAL', 'PENDING_ACCOUNTING'] }
        }

        if (invoiceFilter === 'INVOICED') {
            where.arInvoices = { some: {} }
        } else if (invoiceFilter === 'EXEMPT') {
            where.isInvoiceExempt = true
        } else if (invoiceFilter === 'PENDING') {
            where.isInvoiceExempt = false
            where.arInvoices = { none: {} }
        }

        if (dateFrom || dateTo) {
            where.createdAt = {}
            if (dateFrom) where.createdAt.gte = new Date(dateFrom)
            if (dateTo) where.createdAt.lte = new Date(dateTo + 'T23:59:59.999Z')
        }

        if (search) {
            where.OR = [
                { soNo: { contains: search, mode: 'insensitive' } },
                { customer: { name: { contains: search, mode: 'insensitive' } } },
                { customer: { code: { contains: search, mode: 'insensitive' } } },
            ]
        }

        const counts = await prisma.salesOrder.groupBy({
            by: ['status'],
            where,
            _count: { _all: true },
        })

        const result: Record<string, number> = { ALL: 0 }
        for (const c of counts) {
            result[c.status] = c._count._all
            result.ALL += c._count._all
        }
        return result
    })()
}

// ── Combined page data fetching for dashboard and tabs ──
export async function getSalesPageData(filters: {
    status?: SOStatus
    search?: string
    page?: number
    pageSize?: number
    sortBy?: 'createdAt' | 'totalAmount' | 'soNo'
    sortDir?: 'asc' | 'desc'
    dateFrom?: string
    dateTo?: string
    salesRepId?: string
    channel?: SalesChannel
    legalEntityId?: string
    warehouseId?: string
    paymentTerm?: string
    pendingAction?: boolean
    orderType?: SOType | 'ALL'
    invoiceFilter?: 'ALL' | 'INVOICED' | 'EXEMPT' | 'PENDING'
} = {}, onlyRows = false) {
    if (onlyRows) {
        const [ordersResult, statusCounts] = await Promise.all([
            getSalesOrders(filters),
            getSOStatusCounts(filters),
        ])
        return serialize({
            rows: ordersResult.rows,
            total: ordersResult.total,
            stats: {
                monthRevenue: 0,
                monthOrders: 0,
                revenueWithInvoice: 0,
                ordersWithInvoice: 0,
                revenueExemptInvoice: 0,
                ordersExemptInvoice: 0,
                revenuePendingInvoice: 0,
                pendingApproval: 0,
                draft: 0,
                confirmed: 0,
            },
            statusCounts,
        })
    }
    const [ordersResult, stats, statusCounts, salesReps, legalEntities, warehouses, paymentTermsRaw] = await Promise.all([
        getSalesOrders(filters),
        getSalesStats(filters),
        getSOStatusCounts(filters),
        prisma.user.findMany({ where: { status: 'ACTIVE' }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
        prisma.legalEntity.findMany({ select: { id: true, name: true, code: true }, orderBy: { name: 'asc' } }),
        prisma.warehouse.findMany({ select: { id: true, name: true, code: true }, orderBy: { name: 'asc' } }),
        prisma.salesOrder.groupBy({ by: ['paymentTerm'] })
    ])
    const paymentTerms = paymentTermsRaw.map(pt => pt.paymentTerm).filter(Boolean) as string[]
    return serialize({
        rows: ordersResult.rows,
        total: ordersResult.total,
        stats,
        statusCounts,
        salesReps,
        legalEntities,
        warehouses,
        paymentTerms
    })
}

// ── Delete Sales Order (DRAFT only) ──────────────
export async function deleteSalesOrder(id: string): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await requireAuth()
        const so = await prisma.salesOrder.findUnique({
            where: { id },
            select: { status: true, salesRepId: true, soNo: true }
        })
        if (!so) {
            return { success: false, error: 'Không tìm thấy đơn bán hàng.' }
        }
        if (hasRole(user, 'Thủ Kho', 'THU_KHO')) {
            return { success: false, error: 'Thủ kho không có quyền xóa đơn bán hàng.' }
        }

        if (hasRole(user, 'Sales Rep', 'SALES_REP') && !hasRole(user, 'Sales Manager', 'SALES_MGR', 'Sales Admin', 'SALES_ADMIN', 'CEO', 'Kế Toán', 'KE_TOAN')) {
            if (so.salesRepId !== user.id) {
                return { success: false, error: 'Bạn không có quyền xóa đơn hàng của Sales khác.' }
            }
        }

        // Release allocation quotas linked to this SO if any
        const soLines = await prisma.salesOrderLine.findMany({
            where: { soId: id },
            include: { allocationLogs: { where: { action: 'USE' } } },
        })

        for (const line of soLines) {
            for (const log of line.allocationLogs) {
                await prisma.$transaction([
                    prisma.allocationQuota.update({
                        where: { id: log.quotaId },
                        data: { qtySold: { decrement: Number(log.qtyUsed) } },
                    }),
                    prisma.allocationLog.create({
                        data: {
                            quotaId: log.quotaId,
                            soLineId: line.id,
                            qtyUsed: Number(log.qtyUsed),
                            action: 'RELEASE',
                        },
                    }),
                ])
            }
        }

        // Perform cascading delete in database transaction
        await prisma.$transaction([
            prisma.salesOrderLine.deleteMany({ where: { soId: id } }),
            prisma.salesOrder.delete({ where: { id } })
        ])

        try {
            await logAudit({ userId: user.id, action: 'DELETE', entityType: 'SalesOrder', entityId: id, newValue: { soNo: so.soNo } })
        } catch { /* silent */ }

        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard/allocation')
        revalidateCache('sales')
        revalidateCache('dashboard')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Simple Warehouse list for dropdown filtering ─────────
export async function getSimpleWarehouses() {
    const list = await prisma.warehouse.findMany({
        select: { id: true, code: true, name: true, legalEntityId: true, allowSales: true, allowTransfer: true, isDefault: true },
        orderBy: [{ isDefault: 'desc' }, { allowSales: 'desc' }, { name: 'asc' }]
    })
    return serialize(list)
}

// ── Create/Issue AR Invoice for Sales Order (called by Accountant/CEO/Admin) ─
export async function createARInvoiceForSO(
    soId: string,
    customInvoiceNo?: string
): Promise<{ success: boolean; invoiceNo?: string; error?: string }> {
    try {
        const user = await requireAuth()
        const canInvoice = user.permissions.includes('TAX:CREATE') || 
                           user.permissions.includes('TAX:WRITE') || 
                           user.permissions.includes('FIN:WRITE') || 
                           user.permissions.includes('SYS:ADMIN') || 
                           user.roles.includes('CEO') || 
                           user.roles.includes('KE_TOAN') ||
                           user.roles.includes('Kế Toán') ||
                           user.roles.includes('ACCOUNTANT')
                           
        if (!canInvoice) {
            return { success: false, error: 'Tài khoản của bạn không có quyền xuất hóa đơn (Cần quyền Kế toán / TAX:CREATE)' }
        }

        const so = await prisma.salesOrder.findUnique({
            where: { id: soId },
            include: {
                lines: true,
                customer: { select: { paymentTerm: true } },
                arInvoices: { select: { id: true, invoiceNo: true } }
            }
        })
        if (!so) return { success: false, error: 'Đơn hàng không tồn tại' }

        if ((so as any).orderType === 'CONSIGNMENT') {
            return { success: false, error: 'Đơn hàng Ký Gửi không thể xuất hóa đơn trực tiếp. Vui lòng vào phân hệ Ký Gửi để chốt bán tạo Đơn bán từ Kho Ký Gửi rồi xuất hóa đơn trên đơn bán đó.' }
        }

        if (so.isInvoiceExempt) {
            return { success: false, error: `Đơn hàng ${so.soNo} đã được đánh dấu miễn xuất hóa đơn VAT. Vui lòng hủy đánh dấu trước khi xuất hóa đơn.` }
        }

        // Check if invoice already exists
        if (so.arInvoices.length > 0 && !customInvoiceNo) {
            return { success: false, error: `Đơn hàng ${so.soNo} đã được xuất hóa đơn (${so.arInvoices[0].invoiceNo})` }
        }

        const { generateNextDocCode } = await import('@/lib/doc-code')
        const defaultInvoiceNo = await generateNextDocCode(prisma.aRInvoice, 'invoiceNo', 'VAT-SO-', 6)
        const invoiceNo = customInvoiceNo?.trim() || defaultInvoiceNo

        // Check invoiceNo unique
        const existingInv = await prisma.aRInvoice.findUnique({ where: { invoiceNo } })
        if (existingInv) {
            return { success: false, error: `Mã hóa đơn "${invoiceNo}" đã tồn tại trong hệ thống` }
        }

        const netAmount = Number(so.totalAmount || 0)
        const vatAmount = Number(so.vatAmount || 0)
        const totalAmount = netAmount + vatAmount

        // Due date calculation
        let days = 30
        if (so.paymentTerm?.includes('15')) days = 15
        if (so.paymentTerm?.includes('45')) days = 45
        if (so.paymentTerm?.includes('60')) days = 60
        if (so.paymentTerm?.includes('COD')) days = 1
        const dueDate = new Date(Date.now() + days * 86400000)

        const inv = await prisma.aRInvoice.create({
            data: {
                invoiceNo,
                legalEntityId: so.legalEntityId,
                soId: so.id,
                customerId: so.customerId,
                amount: netAmount,
                vatAmount,
                totalAmount,
                dueDate,
                status: 'UNPAID',
            }
        })

        // Advance SO status to INVOICED if CONFIRMED or DELIVERED or PARTIALLY_DELIVERED
        if (so.status === 'CONFIRMED' || so.status === 'DELIVERED' || so.status === 'PARTIALLY_DELIVERED') {
            await prisma.salesOrder.update({
                where: { id: soId },
                data: { status: 'INVOICED' }
            })
        }

        try {
            await logAudit({
                userId: user.id,
                userName: user.name,
                action: 'CREATE',
                entityType: 'ARInvoice',
                entityId: inv.id,
                newValue: { invoiceNo, soNo: so.soNo, totalAmount }
            })
        } catch { /* silent */ }

        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard/finance')
        revalidateCache('sales')
        revalidateCache('dashboard')
        return { success: true, invoiceNo: inv.invoiceNo }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Update AR Invoice Number (called by Accountant/CEO/Admin) ────────
export async function updateARInvoiceNo(
    invoiceId: string,
    newInvoiceNo: string
): Promise<{ success: boolean; invoiceNo?: string; error?: string }> {
    try {
        const user = await requireAuth()
        const canInvoice = user.permissions.includes('TAX:CREATE') || 
                           user.permissions.includes('TAX:WRITE') || 
                           user.permissions.includes('FIN:WRITE') || 
                           user.permissions.includes('SYS:ADMIN') || 
                           user.roles.includes('CEO') || 
                           user.roles.includes('KE_TOAN') ||
                           user.roles.includes('Kế Toán') ||
                           user.roles.includes('ACCOUNTANT')
                           
        if (!canInvoice) {
            return { success: false, error: 'Tài khoản của bạn không có quyền sửa số hóa đơn (Cần quyền Kế toán / TAX:WRITE)' }
        }

        const trimmedNo = newInvoiceNo?.trim()
        if (!trimmedNo) {
            return { success: false, error: 'Mã số hóa đơn không được để trống' }
        }

        const inv = await prisma.aRInvoice.findUnique({
            where: { id: invoiceId },
            include: { so: { select: { id: true, soNo: true } } }
        })
        if (!inv) return { success: false, error: 'Hóa đơn không tồn tại' }

        if (inv.invoiceNo === trimmedNo) {
            return { success: true, invoiceNo: inv.invoiceNo }
        }

        // Check if new invoiceNo already exists on a different invoice
        const existing = await prisma.aRInvoice.findUnique({ where: { invoiceNo: trimmedNo } })
        if (existing && existing.id !== invoiceId) {
            return { success: false, error: `Mã hóa đơn "${trimmedNo}" đã tồn tại trong hệ thống` }
        }

        const oldNo = inv.invoiceNo
        const updated = await prisma.aRInvoice.update({
            where: { id: invoiceId },
            data: { invoiceNo: trimmedNo }
        })

        try {
            await logAudit({
                userId: user.id,
                userName: user.name,
                action: 'UPDATE',
                entityType: 'ARInvoice',
                entityId: inv.id,
                oldValue: { invoiceNo: oldNo },
                newValue: { invoiceNo: trimmedNo, soNo: inv.so?.soNo }
            })
        } catch { /* silent */ }

        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard/finance')
        revalidateCache('sales')
        revalidateCache('dashboard')
        return { success: true, invoiceNo: updated.invoiceNo }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Delete / Unlink AR Invoice from Sales Order (called by Accountant/CEO/Admin) ──
export async function deleteARInvoice(
    invoiceId: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await requireAuth()
        const canInvoice = user.permissions.includes('TAX:CREATE') || 
                           user.permissions.includes('TAX:WRITE') || 
                           user.permissions.includes('FIN:WRITE') || 
                           user.permissions.includes('SYS:ADMIN') || 
                           user.roles.includes('CEO') || 
                           user.roles.includes('KE_TOAN') ||
                           user.roles.includes('Kế Toán') ||
                           user.roles.includes('ACCOUNTANT')
                           
        if (!canInvoice) {
            return { success: false, error: 'Tài khoản của bạn không có quyền gỡ hóa đơn (Cần quyền Kế toán / TAX:WRITE)' }
        }

        const inv = await prisma.aRInvoice.findUnique({
            where: { id: invoiceId },
            include: { 
                payments: true,
                so: { 
                    include: { 
                        deliveryOrders: { select: { status: true } },
                        lines: { select: { qtyOrdered: true } }
                    } 
                } 
            }
        })
        if (!inv) return { success: false, error: 'Hóa đơn không tồn tại' }

        if (inv.payments && inv.payments.length > 0) {
            return { success: false, error: 'Hóa đơn đã phát sinh phiếu thu thanh toán, không thể xóa hoặc gỡ bỏ' }
        }
        if (Number(inv.paidAmount || 0) > 0) {
            return { success: false, error: 'Hóa đơn đã được thanh toán 1 phần, không thể gỡ bỏ' }
        }

        const soId = inv.soId
        const so = inv.so

        await prisma.aRInvoice.delete({
            where: { id: invoiceId }
        })

        // Revert SO status if needed
        if (so && soId) {
            const hasDelivery = so.deliveryOrders.some((d: any) => d.status === 'SHIPPED' || d.status === 'DELIVERED')
            const hasPartialDelivery = so.deliveryOrders.some((d: any) => ['DRAFT', 'PICKING', 'PACKED'].includes(d.status))
            let revertedStatus: SOStatus = 'CONFIRMED'
            if (hasDelivery) {
                revertedStatus = 'DELIVERED'
            } else if (hasPartialDelivery) {
                revertedStatus = 'PARTIALLY_DELIVERED'
            }

            await prisma.salesOrder.update({
                where: { id: soId },
                data: { status: revertedStatus }
            })
        }

        try {
            await logAudit({
                userId: user.id,
                userName: user.name,
                action: 'DELETE',
                entityType: 'ARInvoice',
                entityId: inv.id,
                oldValue: { invoiceNo: inv.invoiceNo, soNo: so?.soNo }
            })
        } catch { /* silent */ }

        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard/finance')
        revalidateCache('sales')
        revalidateCache('dashboard')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Get approved/active proposals for SO ────────
export async function getApprovedProposalsForSO(customerId?: string) {
    const user = await getCurrentUser()
    const where: any = {
        status: { in: ['APPROVED', 'APPROVED_L1', 'APPROVED_L2', 'IN_PROGRESS', 'SUBMITTED'] },
    }
    if (customerId) {
        const currentCustomer = await prisma.customer.findUnique({
            where: { id: customerId },
            select: {
                id: true,
                parentId: true,
                children: { select: { id: true } }
            }
        })

        const orConditions: any[] = [
            { customerId: customerId },
            { customerId: null },
            { scope: { contains: customerId } }
        ]

        if (currentCustomer?.parentId) {
            orConditions.push({ customerId: currentCustomer.parentId })
            orConditions.push({ scope: { contains: currentCustomer.parentId } })
        }

        if (currentCustomer?.children && currentCustomer.children.length > 0) {
            const childIds = currentCustomer.children.map(c => c.id)
            orConditions.push({ customerId: { in: childIds } })
            for (const cId of childIds) {
                orConditions.push({ scope: { contains: cId } })
            }
        }

        where.OR = orConditions
    }
    const proposals = await prisma.proposal.findMany({
        where,
        select: {
            id: true,
            proposalNo: true,
            title: true,
            category: true,
            status: true,
            estimatedAmount: true,
            createdAt: true,
            customerId: true,
            scope: true,
            startDate: true,
            endDate: true,
            customer: { select: { id: true, name: true, code: true } },
            creator: { select: { name: true } },
            priceItems: {
                select: {
                    id: true,
                    productId: true,
                    proposedPrice: true,
                    quantity: true,
                    product: {
                        select: {
                            id: true,
                            skuCode: true,
                            productName: true,
                            marginPrice: { select: { wholesalePrice: true } }
                        }
                    }
                }
            }
        },
        orderBy: { createdAt: 'desc' },
        take: 50
    })
    return proposals.map(p => {
        const tv = parseTradeVisitScope(p.scope)
        return {
            ...p,
            category: tv ? ('TRADE_VISIT' as any) : p.category,
            estimatedAmount: p.estimatedAmount ? Number(p.estimatedAmount) : 0,
            priceItems: (p.priceItems || []).map((item: any) => ({
                id: item.id,
                productId: item.productId,
                productName: item.product?.productName || '',
                skuCode: item.product?.skuCode || '',
                proposedPrice: Number(item.proposedPrice || 0),
                quantity: item.quantity ? Number(item.quantity) : 1,
                wholesalePrice: item.product?.marginPrice ? Number(item.product.marginPrice.wholesalePrice) : 0,
            }))
        }
    })
}

export async function getProposalWithItemsForSO(proposalId: string, targetCustomerId?: string) {
    const p = await prisma.proposal.findUnique({
        where: { id: proposalId },
        include: {
            customer: { select: { id: true, name: true, code: true, channel: true, paymentTerm: true } },
            priceItems: {
                include: {
                    product: {
                        select: {
                            id: true,
                            skuCode: true,
                            productName: true,
                            marginPrice: { select: { wholesalePrice: true } }
                        }
                    }
                }
            }
        }
    })
    if (!p) return null

    const tv = parseTradeVisitScope(p.scope)
    if (tv && tv.customers.length > 0) {
        const matched = (targetCustomerId ? tv.customers.find(c => c.customerId === targetCustomerId) : null) || tv.customers[0]
        const matchedCustomer = matched.customerId
            ? await prisma.customer.findUnique({
                where: { id: matched.customerId },
                select: { id: true, name: true, code: true, channel: true, paymentTerm: true },
            })
            : p.customer

        const prodMap = new Map<string, { skuCode: string; productName: string; wholesalePrice: number }>()
        for (const pi of p.priceItems || []) {
            if (pi.product) {
                prodMap.set(pi.productId, {
                    skuCode: pi.product.skuCode,
                    productName: pi.product.productName,
                    wholesalePrice: pi.product.marginPrice ? Number(pi.product.marginPrice.wholesalePrice) : 0,
                })
            }
        }
        const missingIds = (matched.items || []).map(it => it.productId).filter(pid => pid && !prodMap.has(pid))
        if (missingIds.length > 0) {
            const extraProds = await prisma.product.findMany({
                where: { id: { in: missingIds } },
                select: { id: true, skuCode: true, productName: true, marginPrice: { select: { wholesalePrice: true } } },
            })
            for (const ep of extraProds) {
                prodMap.set(ep.id, {
                    skuCode: ep.skuCode,
                    productName: ep.productName,
                    wholesalePrice: ep.marginPrice ? Number(ep.marginPrice.wholesalePrice) : 0,
                })
            }
        }

        return {
            ...p,
            category: 'TRADE_VISIT' as any,
            customer: matchedCustomer ?? p.customer,
            customerId: matched.customerId,
            visitDate: matched.visitDate ?? null,
            purpose: matched.purpose ?? null,
            estimatedAmount: p.estimatedAmount ? Number(p.estimatedAmount) : 0,
            priceItems: (matched.items || []).map((it, idx) => {
                const prod = prodMap.get(it.productId)
                return {
                    id: `${matched.customerId}-${it.productId}-${idx}`,
                    productId: it.productId,
                    productName: prod?.productName || '',
                    skuCode: prod?.skuCode || '',
                    proposedPrice: 0,
                    quantity: Number(it.quantity) || 1,
                    wholesalePrice: prod?.wholesalePrice || 0,
                }
            }),
        }
    }

    return {
        ...p,
        visitDate: null as string | null,
        purpose: null as string | null,
        estimatedAmount: p.estimatedAmount ? Number(p.estimatedAmount) : 0,
        priceItems: (p.priceItems || []).map((item: any) => ({
            id: item.id,
            productId: item.productId,
            productName: item.product?.productName || '',
            skuCode: item.product?.skuCode || '',
            proposedPrice: Number(item.proposedPrice || 0),
            quantity: item.quantity ? Number(item.quantity) : 1,
            wholesalePrice: item.product?.marginPrice ? Number(item.product.marginPrice.wholesalePrice) : 0,
        }))
    }
}

const VALID_SO_CHANNELS: SalesChannel[] = ['HORECA', 'WHOLESALE_DISTRIBUTOR', 'VIP_RETAIL', 'DIRECT_INDIVIDUAL', 'CORPORATE', 'RETAIL']

export async function createBulkTradeVisitDraftSOs(proposalId: string): Promise<{
    success: boolean
    created?: { customerId: string; customerName: string; soId: string; soNo: string }[]
    skippedCount?: number
    errors?: { customerName: string; error: string }[]
    error?: string
}> {
    try {
        const user = await requireAuth()
        if (hasRole(user, 'THU_KHO') && !hasRole(user, 'CEO', 'ADMIN', 'TRO_LY', 'CBO', 'SALES_MGR', 'SALES_ADMIN', 'SALES_REP', 'KE_TOAN') && !user.roles.includes('Operation Manager')) {
            return { success: false, error: 'Thủ kho không có quyền tạo đơn xuất mẫu Trade Visit.' }
        }

        const proposal = await prisma.proposal.findUnique({
            where: { id: proposalId },
            include: {
                salesOrders: {
                    where: { status: { not: 'CANCELLED' } },
                    select: { id: true, soNo: true, customerId: true },
                },
            },
        })

        if (!proposal) {
            return { success: false, error: 'Tờ trình không tồn tại' }
        }

        const tv = parseTradeVisitScope(proposal.scope)
        if (!tv || tv.customers.length === 0) {
            return { success: false, error: 'Tờ trình không có danh sách khách hàng Trade Visit hợp lệ.' }
        }

        if (!['APPROVED', 'IN_PROGRESS', 'CLOSED'].includes(proposal.status)) {
            return { success: false, error: 'Chỉ được tạo hàng loạt đơn xuất mẫu sau khi tờ trình đã được phê duyệt.' }
        }

        const entities = await prisma.legalEntity.findMany({ orderBy: { name: 'asc' } })
        const defaultEntity = entities.find(e => e.code === 'TA') ?? entities[0]
        if (!defaultEntity) {
            return { success: false, error: 'Không tìm thấy pháp nhân xuất tuyến mặc định trong hệ thống.' }
        }

        const existingCustomerIds = new Set(proposal.salesOrders.map(so => so.customerId))
        const custIds = Array.from(new Set(tv.customers.map(c => c.customerId).filter(Boolean)))
        const customerRows = await prisma.customer.findMany({
            where: { id: { in: custIds } },
            select: {
                id: true,
                name: true,
                code: true,
                channel: true,
                entityType: true,
                allowDirectSO: true,
                addresses: {
                    where: { isBilling: false },
                    orderBy: { isDefault: 'desc' },
                    take: 1,
                    select: { id: true },
                },
            },
        })
        const custMap = new Map(customerRows.map(c => [c.id, c]))

        const created: { customerId: string; customerName: string; soId: string; soNo: string }[] = []
        const errors: { customerName: string; error: string }[] = []
        let skippedCount = 0

        for (const entry of tv.customers) {
            if (existingCustomerIds.has(entry.customerId)) {
                skippedCount++
                continue
            }

            const cust = custMap.get(entry.customerId)
            const custDisplayName = cust?.name || entry.customerName || entry.customerId
            if (!cust) {
                errors.push({ customerName: custDisplayName, error: 'Khách hàng không tồn tại trong hệ thống' })
                continue
            }

            if (!entry.items || entry.items.length === 0) {
                errors.push({ customerName: custDisplayName, error: 'Không có danh mục rượu mẫu' })
                continue
            }

            const legalEntityId = defaultEntity.id
            const resolvedChannel: SalesChannel = VALID_SO_CHANNELS.includes(cust.channel as SalesChannel)
                ? (cust.channel as SalesChannel)
                : 'HORECA'
            const rawNotes = `Đơn xuất mẫu Trade Visit kèm Tờ trình ${proposal.proposalNo}: ${proposal.title}${entry.visitDate ? ` | Ngày thăm: ${entry.visitDate}` : ''}${entry.purpose ? ` | Mục đích: ${entry.purpose}` : ''}`
            const notes = rawNotes.slice(0, 950)

            const soRes = await createSalesOrder({
                orderDate: entry.visitDate || undefined,
                customerId: entry.customerId,
                salesRepId: proposal.createdBy || user.id,
                channel: resolvedChannel,
                paymentTerm: 'TASTING - Không thu tiền',
                shippingAddressId: cust.addresses[0]?.id || undefined,
                orderDiscount: 0,
                legalEntityId,
                orderType: 'TASTING',
                proposalId: proposal.id,
                notes,
                lines: entry.items.map(it => ({
                    productId: it.productId,
                    qtyOrdered: Math.max(1, Math.round(Number(it.quantity) || 1)),
                    unitPrice: 0,
                    lineDiscountPct: 0,
                    priceSource: 'TASTING_FREE',
                    vatRate: 10,
                })),
            })

            if (soRes.success && soRes.soId && soRes.soNo) {
                created.push({
                    customerId: entry.customerId,
                    customerName: custDisplayName,
                    soId: soRes.soId,
                    soNo: soRes.soNo,
                })
                existingCustomerIds.add(entry.customerId)
            } else {
                errors.push({ customerName: custDisplayName, error: soRes.error || 'Lỗi tạo đơn nháp' })
            }
        }

        revalidatePath('/dashboard/proposals')
        revalidatePath('/dashboard/sales')
        revalidateCache('proposals')
        revalidateCache('sales')

        return serialize({
            success: true,
            created,
            skippedCount,
            errors,
        })
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}




