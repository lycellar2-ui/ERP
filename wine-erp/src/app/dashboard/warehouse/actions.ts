'use server'

import { prisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { logAudit } from '@/lib/audit'
import { cached, revalidateCache } from '@/lib/cache'
import { parseOrThrow, GoodsReceiptCreateSchema } from '@/lib/validations'
import { getCurrentUser, requireAuth } from '@/lib/session'
import { serialize } from '@/lib/serialize'
import { parseDateWithCurrentTime } from '@/lib/utils'

// ─── Types ────────────────────────────────────────
export type WarehouseRow = {
    id: string
    code: string
    name: string
    address: string | null
    legalEntityId?: string | null
    allowSales?: boolean
    allowTransfer?: boolean
    isDefault?: boolean
    locationCount: number
    lotCount: number
    totalStock: number // bottles
    totalValue: number // VND
    createdAt: Date
}

export type StockLotRow = {
    id: string
    lotNo: string
    productId: string
    productName: string
    skuCode: string
    country: string
    vintage: number | null
    wineType: string
    locationCode: string
    warehouseId: string
    warehouseName: string
    qtyReceived: number
    qtyBook: number
    qtyOnHand: number
    qtyAvailable: number
    qtyReserved: number
    variance: number
    unitLandedCost: number
    receivedDate: Date
    status: string
}

export type LocationRow = {
    id: string
    locationCode: string
    zone: string
    rack: string | null
    bin: string | null
    type: string
    capacityCases: number | null
    tempControlled: boolean
    stockCount: number
    usedBottles: number
}

// ─── Warehouses ───────────────────────────────────
export async function getWarehouses(): Promise<WarehouseRow[]> {
    return cached('wms:warehouses', async () => {
        try {
            // Simple query — avoid nested stockLots include (Prisma column mapping issue)
            const warehouses = await prisma.warehouse.findMany({
                include: {
                    legalEntity: { select: { id: true, code: true, name: true } },
                    _count: { select: { locations: true } },
                },
                orderBy: { name: 'asc' },
            })

            // Get stock aggregates per warehouse using a separate query
            const [stockByWarehouse, locationWH, lotsForValue] = await Promise.all([
                prisma.stockLot.groupBy({
                    by: ['locationId'],
                    where: { status: { in: ['AVAILABLE', 'RESERVED'] } },
                    _sum: { qtyAvailable: true },
                    _count: true,
                }),
                prisma.location.findMany({
                    select: { id: true, warehouseId: true },
                }),
                prisma.stockLot.findMany({
                    where: { status: { in: ['AVAILABLE', 'RESERVED'] }, qtyAvailable: { gt: 0 } },
                    select: { locationId: true, qtyAvailable: true, unitLandedCost: true },
                }),
            ])

            const locToWH = new Map(locationWH.map(l => [l.id, l.warehouseId]))

            // Aggregate per warehouse
            const whStock = new Map<string, { qty: number; lotCount: number }>()
            for (const row of stockByWarehouse) {
                const whId = locToWH.get(row.locationId)
                if (!whId) continue
                const existing = whStock.get(whId) || { qty: 0, lotCount: 0 }
                existing.qty += Number(row._sum.qtyAvailable ?? 0)
                existing.lotCount += row._count
                whStock.set(whId, existing)
            }

            const whValue = new Map<string, number>()
            for (const lot of lotsForValue) {
                const whId = locToWH.get(lot.locationId)
                if (!whId) continue
                whValue.set(whId, (whValue.get(whId) || 0) + Number(lot.qtyAvailable) * Number(lot.unitLandedCost))
            }

            return warehouses.map(w => ({
                id: w.id,
                code: w.code,
                name: w.name,
                address: w.address,
                legalEntityId: w.legalEntityId,
                legalEntityCode: w.legalEntity?.code ?? null,
                legalEntityName: w.legalEntity?.name ?? null,
                allowSales: w.allowSales ?? true,
                allowTransfer: w.allowTransfer ?? true,
                isDefault: w.isDefault ?? false,
                locationCount: w._count.locations,
                lotCount: whStock.get(w.id)?.lotCount ?? 0,
                totalStock: whStock.get(w.id)?.qty ?? 0,
                totalValue: whValue.get(w.id) ?? 0,
                createdAt: w.createdAt,
            }))
        } catch (err) {
            console.error('[WMS] getWarehouses error:', err)
            return []
        }
    }, 30_000)
}

// ─── Stock inventory view ─────────────────────────
export async function getStockInventory(filters: {
    warehouseId?: string
    search?: string
    wineType?: string
    status?: string
} = {}): Promise<StockLotRow[]> {
    const where: any = {}
    if (filters.warehouseId) {
        where.location = { warehouseId: filters.warehouseId }
    }
    if (filters.status) {
        where.status = filters.status
    } else {
        where.status = { in: ['AVAILABLE', 'RESERVED', 'QUARANTINE'] }
    }
    if (filters.search) {
        where.OR = [
            { lotNo: { contains: filters.search, mode: 'insensitive' } },
            { product: { productName: { contains: filters.search, mode: 'insensitive' } } },
            { product: { skuCode: { contains: filters.search, mode: 'insensitive' } } },
        ]
    }
    if (filters.wineType) {
        where.product = { ...where.product, wineType: filters.wineType }
    }

    const lots = await prisma.stockLot.findMany({
        where,
        include: {
            product: { select: { productName: true, skuCode: true, country: true, wineType: true } },
            location: {
                include: {
                    warehouse: { select: { id: true, name: true, code: true } },
                },
            },
            doLines: {
                select: {
                    qtyPicked: true,
                    qtyShipped: true,
                    do: { select: { status: true } },
                },
            },
        },
        orderBy: [{ status: 'asc' }, { receivedDate: 'desc' }],
        take: 2000,
    })

    const productIds = Array.from(new Set(lots.map(l => l.productId)))

    // Query active unfulfilled SO lines for these products to accurately allocate reservation by default warehouse
    const [warehouses, unfulfilledSoLines] = await Promise.all([
        prisma.warehouse.findMany({
            select: { id: true, code: true, name: true, legalEntityId: true, legalEntity: { select: { code: true } } }
        }),
        productIds.length > 0 ? prisma.salesOrderLine.findMany({
            where: {
                productId: { in: productIds },
                so: {
                    status: { in: ['CONFIRMED', 'PENDING_ACCOUNTING', 'PARTIALLY_DELIVERED'] }
                }
            },
            select: {
                productId: true,
                qtyOrdered: true,
                so: {
                    select: {
                        id: true,
                        warehouseId: true,
                        legalEntityId: true,
                        legalEntity: { select: { code: true } },
                        deliveryOrders: {
                            where: { status: { not: 'CANCELLED' } },
                            select: {
                                lines: {
                                    select: { productId: true, qtyPicked: true, qtyShipped: true }
                                }
                            }
                        }
                    }
                }
            }
        }) : []
    ])

    const taGvmWh = warehouses.find(w => w.code === 'WH-TA-GVM' || w.name?.includes('tầng 2'))
    const lysSrWh = warehouses.find(w => w.code === 'WH-LYS-SR' || w.name?.includes('Showroom'))

    // Map unfulfilled SO quantity per target warehouse & product
    const unfulfilledMap = new Map<string, number>()
    for (const sol of unfulfilledSoLines) {
        let targetWhId: string | null | undefined = sol.so.warehouseId
        if (!targetWhId) {
            const leCode = sol.so.legalEntity?.code
            if (leCode === 'TA' || sol.so.legalEntityId === 'le-thang-an') {
                targetWhId = taGvmWh?.id
            } else if (leCode === 'LC' || sol.so.legalEntityId === 'le-lys-cellar') {
                targetWhId = lysSrWh?.id
            }
        }
        if (!targetWhId) continue

        const doProgress = sol.so.deliveryOrders.reduce((sum, d) => {
            const pLines = d.lines.filter(dl => dl.productId === sol.productId)
            return sum + pLines.reduce((s, dl) => s + Number(dl.qtyShipped || dl.qtyPicked || 0), 0)
        }, 0)

        const remaining = Math.max(0, Number(sol.qtyOrdered) - doProgress)
        if (remaining > 0) {
            const key = `${targetWhId}_${sol.productId}`
            unfulfilledMap.set(key, (unfulfilledMap.get(key) || 0) + remaining)
        }
    }

    const trackingUnfulfilled = new Map(unfulfilledMap)

    return lots.map(l => {
        const shippedQty = l.doLines
            ? l.doLines
                .filter(d => ['DELIVERED', 'SHIPPED'].includes(d.do.status))
                .reduce((sum, d) => sum + Number(d.qtyShipped || d.qtyPicked || 0), 0)
            : 0

        const draftDoQty = l.doLines
            ? l.doLines
                .filter(d => ['DRAFT', 'PICKING', 'PACKED'].includes(d.do.status))
                .reduce((sum, d) => sum + Number(d.qtyPicked || 0), 0)
            : 0

        const whKey = `${l.location.warehouse.id}_${l.productId}`
        const remSO = trackingUnfulfilled.get(whKey) || 0
        const dbAvail = Number(l.qtyAvailable)
        const soReserved = Math.min(dbAvail, remSO)
        trackingUnfulfilled.set(whKey, remSO - soReserved)

        const totalReserved = draftDoQty + soReserved
        const qtyOnHand = dbAvail + draftDoQty
        const qtyReceived = Number(l.qtyReceived)
        const qtyBook = Math.max(0, qtyReceived - shippedQty)
        const qtyAvailable = Math.max(0, qtyOnHand - totalReserved)
        const variance = qtyOnHand - qtyBook

        return {
            id: l.id,
            lotNo: l.lotNo,
            productId: l.productId,
            productName: l.product.productName,
            skuCode: l.product.skuCode,
            country: l.product.country,
            vintage: l.vintage,
            wineType: l.product.wineType,
            locationCode: l.location.locationCode,
            warehouseId: l.location.warehouse.id,
            warehouseName: l.location.warehouse.name,
            qtyReceived,
            qtyBook,
            qtyOnHand,
            qtyAvailable,
            qtyReserved: totalReserved,
            variance,
            unitLandedCost: Number(l.unitLandedCost),
            receivedDate: l.receivedDate,
            status: l.status,
        }
    })
}

// ─── Locations in a warehouse ─────────────────────
export async function getLocations(warehouseId: string): Promise<LocationRow[]> {
    const locs = await prisma.location.findMany({
        where: { warehouseId },
        include: {
            stockLots: {
                where: { status: { in: ['AVAILABLE', 'RESERVED'] } },
                select: { qtyAvailable: true },
            },
        },
        orderBy: [{ zone: 'asc' }, { locationCode: 'asc' }],
    })

    return locs.map(l => ({
        id: l.id,
        locationCode: l.locationCode,
        zone: l.zone,
        rack: l.rack,
        bin: l.bin,
        type: l.type,
        capacityCases: l.capacityCases,
        tempControlled: l.tempControlled,
        stockCount: l.stockLots.length,
        usedBottles: l.stockLots.reduce((s, lot) => s + Number(lot.qtyAvailable), 0),
    }))
}

// ─── Create Warehouse ─────────────────────────────
const warehouseSchema = z.object({
    code: z.string().min(2),
    name: z.string().min(2),
    address: z.string().nullable().optional(),
})

export async function createWarehouse(input: z.infer<typeof warehouseSchema>) {
    await requireAuth()
    const data = warehouseSchema.parse(input)
    await prisma.warehouse.create({ data })
    revalidateCache('wms')
    revalidatePath('/dashboard/warehouse')
    return { success: true }
}

// ─── Create Location ──────────────────────────────
const locationSchema = z.object({
    warehouseId: z.string().min(1),
    zone: z.string().min(1),
    rack: z.string().nullable().optional(),
    bin: z.string().nullable().optional(),
    type: z.enum(['STORAGE', 'RECEIVING', 'SHIPPING', 'QUARANTINE', 'VIRTUAL']).default('STORAGE'),
    capacityCases: z.number().int().nullable().optional(),
    tempControlled: z.boolean().default(false),
})

export async function createLocation(input: z.infer<typeof locationSchema>) {
    await requireAuth()
    const data = locationSchema.parse(input)
    const locationCode = [data.zone, data.rack, data.bin].filter(Boolean).join('-').toUpperCase()
    await prisma.location.create({
        data: { ...data, locationCode },
    })
    revalidatePath('/dashboard/warehouse')
    return { success: true }
}

// ── Delete Location ───────────────────────────────
export async function deleteLocation(locationId: string): Promise<{ success: boolean; error?: string }> {
    try {
        await requireAuth()
        const loc = await prisma.location.findUnique({
            where: { id: locationId },
            include: { stockLots: { where: { qtyAvailable: { gt: 0 } }, select: { id: true } } },
        })
        if (!loc) return { success: false, error: 'Vị trí không tồn tại' }
        if (loc.stockLots.length > 0) {
            return { success: false, error: 'Không thể xóa — vị trí đang chứa hàng' }
        }
        await prisma.location.delete({ where: { id: locationId } })
        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Location Heatmap — Occupancy per Zone ─────────
export async function getLocationHeatmap(warehouseId: string) {
    const locations = await prisma.location.findMany({
        where: { warehouseId },
        include: {
            stockLots: {
                where: { status: { in: ['AVAILABLE', 'RESERVED'] }, qtyAvailable: { gt: 0 } },
                select: { qtyAvailable: true },
            },
        },
        orderBy: [{ zone: 'asc' }, { rack: 'asc' }, { bin: 'asc' }],
    })

    // Group by zone
    const zones: Record<string, {
        zone: string
        totalSlots: number
        usedSlots: number
        totalBottles: number
        totalCapacity: number
        locations: { code: string; bottles: number; capacity: number; pct: number }[]
    }> = {}

    for (const loc of locations) {
        if (!zones[loc.zone]) {
            zones[loc.zone] = { zone: loc.zone, totalSlots: 0, usedSlots: 0, totalBottles: 0, totalCapacity: 0, locations: [] }
        }
        const z = zones[loc.zone]
        const bottles = loc.stockLots.reduce((s, l) => s + Number(l.qtyAvailable), 0)
        const capacity = loc.capacityCases ? loc.capacityCases * 6 : 100 // Default 100 bottles if no capacity
        const pct = capacity > 0 ? Math.min((bottles / capacity) * 100, 100) : 0

        z.totalSlots++
        if (bottles > 0) z.usedSlots++
        z.totalBottles += bottles
        z.totalCapacity += capacity
        z.locations.push({ code: loc.locationCode, bottles, capacity, pct: Math.round(pct) })
    }

    return Object.values(zones).map(z => ({
        ...z,
        occupancyPct: z.totalCapacity > 0 ? Math.round((z.totalBottles / z.totalCapacity) * 100) : 0,
    }))
}

// ─── WMS Stats ────────────────────────────────────
export async function getWMSStats() {
    return cached('wms:stats', async () => {
        const now180 = new Date(Date.now() - 180 * 86400000)
        const [
            warehouseCount, totalLots,
            availableAgg, reservedAgg,
            quarantinedCount, slowMovingCount,
            lowStockProducts, grCount,
            availableLots,
            unfulfilledSoLines,
        ] = await Promise.all([
            prisma.warehouse.count(),
            prisma.stockLot.count({ where: { status: 'AVAILABLE' } }),
            prisma.stockLot.aggregate({ where: { status: 'AVAILABLE' }, _sum: { qtyAvailable: true } }),
            prisma.stockLot.aggregate({ where: { status: 'RESERVED' }, _sum: { qtyAvailable: true } }),
            prisma.stockLot.count({ where: { status: 'QUARANTINE', qtyAvailable: { gt: 0 } } }),
            prisma.stockLot.count({ where: { status: 'AVAILABLE', qtyAvailable: { gt: 0 }, receivedDate: { lt: now180 } } }),
            prisma.stockLot.groupBy({
                by: ['productId'],
                where: { status: 'AVAILABLE', qtyAvailable: { gt: 0 } },
                _sum: { qtyAvailable: true },
                having: { qtyAvailable: { _sum: { lt: 12 } } },
            }),
            prisma.goodsReceipt.count(),
            prisma.stockLot.findMany({
                where: { status: 'AVAILABLE', qtyAvailable: { gt: 0 } },
                select: { qtyAvailable: true, unitLandedCost: true },
            }),
            prisma.salesOrderLine.findMany({
                where: {
                    so: { status: { in: ['CONFIRMED', 'PENDING_ACCOUNTING', 'PARTIALLY_DELIVERED'] } }
                },
                select: {
                    productId: true,
                    qtyOrdered: true,
                    so: {
                        select: {
                            deliveryOrders: {
                                where: { status: { not: 'CANCELLED' } },
                                select: {
                                    lines: { select: { productId: true, qtyPicked: true, qtyShipped: true } }
                                }
                            }
                        }
                    }
                }
            })
        ])

        const totalUnfulfilledSoQty = unfulfilledSoLines.reduce((sum, sol) => {
            const doProgress = sol.so.deliveryOrders.reduce((s, d) => {
                const pLines = d.lines.filter(dl => dl.productId === sol.productId)
                return s + pLines.reduce((s2, dl) => s2 + Number(dl.qtyShipped || dl.qtyPicked || 0), 0)
            }, 0)
            return sum + Math.max(0, Number(sol.qtyOrdered) - doProgress)
        }, 0)

        const totalStockQty = Number(availableAgg._sum.qtyAvailable ?? 0)
        const totalReservedBottles = Number(reservedAgg._sum.qtyAvailable ?? 0) + totalUnfulfilledSoQty
        const netAvailableBottles = Math.max(0, totalStockQty - totalUnfulfilledSoQty)

        const inventoryValue = availableLots.reduce(
            (s, l) => s + Number(l.qtyAvailable) * Number(l.unitLandedCost), 0
        )

        return {
            warehouses: warehouseCount,
            totalLots,
            availableBottles: netAvailableBottles,
            reservedBottles: totalReservedBottles,
            inventoryValue,
            quarantinedCount,
            lowStockCount: lowStockProducts.length,
            slowMovingCount,
            grCount,
        }
    }) // end cached
}

// ═══════════════════════════════════════════════════
// GOODS RECEIPT — Nhập kho từ PO
// ═══════════════════════════════════════════════════

export type GoodsReceiptRow = {
    id: string
    grNo: string
    poNo: string
    poId: string
    warehouseName: string
    warehouseId: string
    status: string
    lineCount: number
    totalQtyReceived: number
    totalCases?: number
    confirmedBy: string | null
    confirmedAt: Date | null
    createdAt: Date
    productSummary?: string
}

export type GRLineInput = {
    productId: string
    qtyReceived: number
    locationId: string    // Target location for the new StockLot
    vintage?: number | string | null
    unitLandedCost?: number
}

function resolveUnitsPerCase(uom?: string | null, productUnitsPerCase?: number | null): number {
    if (uom === 'CASE_12') return 12
    if (uom === 'CASE_6') return 6
    if (uom === 'CASE_3') return 3
    if (uom === 'CASE_1') return 1
    return productUnitsPerCase && productUnitsPerCase > 0 ? productUnitsPerCase : 6
}

// ── List Goods Receipts ───────────────────────────
export async function getGoodsReceipts(filters: {
    status?: string
    poId?: string
    warehouseId?: string
} = {}): Promise<GoodsReceiptRow[]> {
    const where: any = {}
    if (filters.status) where.status = filters.status
    if (filters.poId) where.poId = filters.poId
    if (filters.warehouseId) where.warehouseId = filters.warehouseId

    const receipts = await prisma.goodsReceipt.findMany({
        where,
        include: {
            po: {
                select: {
                    poNo: true,
                    lines: { select: { productId: true, uom: true } }
                }
            },
            warehouse: { select: { name: true } },
            confirmer: { select: { name: true } },
            lines: {
                include: {
                    product: { select: { productName: true, skuCode: true, unitsPerCase: true } }
                }
            },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
    })

    return receipts.map(gr => {
        const totalQtyReceived = gr.lines.reduce((s, l) => s + Number(l.qtyReceived), 0)
        const totalCases = gr.lines.reduce((s, l) => {
            const poLine = gr.po?.lines?.find(pol => pol.productId === l.productId)
            const u = resolveUnitsPerCase(poLine?.uom, l.product?.unitsPerCase)
            return s + Number(l.qtyReceived) / u
        }, 0)

        return {
            id: gr.id,
            grNo: gr.grNo,
            poNo: gr.po.poNo,
            poId: gr.poId,
            warehouseName: gr.warehouse.name,
            warehouseId: gr.warehouseId,
            status: gr.status,
            lineCount: gr.lines.length,
            totalQtyReceived,
            totalCases: Math.round(totalCases * 10) / 10,
            confirmedBy: gr.confirmer?.name ?? null,
            confirmedAt: gr.confirmedAt,
            createdAt: gr.createdAt,
            productSummary: gr.lines.map(l => `${l.product.skuCode} - ${l.product.productName} (${l.qtyReceived} chai)`).join(', ')
        }
    })
}

// ── Get POs ready for receiving ───────────────────
export async function getPOsForReceiving() {
    const raw = await prisma.purchaseOrder.findMany({
        where: { status: { in: ['APPROVED', 'IN_TRANSIT', 'PARTIALLY_RECEIVED'] } },
        include: {
            supplier: { select: { name: true } },
            lines: {
                include: {
                    product: { select: { productName: true, skuCode: true, unitsPerCase: true, format: true } },
                },
            },
        },
        orderBy: { createdAt: 'desc' },
    })

    return raw.map(p => ({
        id: p.id,
        poNo: p.poNo,
        supplierName: p.supplier.name,
        lines: p.lines.map(l => {
            const u = resolveUnitsPerCase(l.uom, l.product.unitsPerCase)

            const qty = Number(l.qtyOrdered)
            return {
                id: l.id,
                productId: l.productId,
                productName: l.product.productName,
                skuCode: l.product.skuCode,
                unitsPerCase: u,
                qtyOrdered: qty,
                casesOrdered: Math.round((qty / u) * 10) / 10,
                uom: l.uom,
                isFoc: l.isFoc,
                focNote: l.focNote,
            }
        })
    }))
}

// ── Create Goods Receipt from PO ──────────────────
export async function createGoodsReceipt(input: {
    poId: string
    warehouseId: string
    shipmentId?: string
    autoConfirm?: boolean
    receivedDate?: string
    lines: GRLineInput[]
}): Promise<{ success: boolean; grId?: string; grNo?: string; error?: string }> {
    try {
        const validated = parseOrThrow(GoodsReceiptCreateSchema, input)
        const { poId, warehouseId, shipmentId, autoConfirm, receivedDate, lines } = validated

        // Validate all selected locations belong to the selected warehouse
        const locationIds = Array.from(new Set(lines.map(l => l.locationId)))
        const validLocations = await prisma.location.findMany({
            where: { id: { in: locationIds }, warehouseId },
            select: { id: true },
        })
        if (validLocations.length !== locationIds.length) {
            return { success: false, error: 'Vị trí lưu kho không thuộc kho tiếp nhận đã chọn. Vui lòng chọn lại vị trí kho!' }
        }

        // Get PO to validate
        const po = await prisma.purchaseOrder.findUnique({
            where: { id: poId },
            include: { lines: true },
        })
        if (!po) return { success: false, error: 'PO không tồn tại' }
        if (!['APPROVED', 'IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(po.status)) {
            return { success: false, error: `PO status ${po.status} không cho phép nhập kho` }
        }

        const user = await getCurrentUser()
        let confirmerId = user?.id ?? null
        if (autoConfirm && !confirmerId) {
            const admin = await prisma.user.findFirst({ select: { id: true } })
            confirmerId = admin?.id ?? null
        }

        // Generate GR number: GR-YYMM-NNNN (atomic — collision-safe)
        const now = new Date()
        const receiptDate = parseDateWithCurrentTime(receivedDate)
        const yy = String(now.getFullYear()).slice(-2)
        const mm = String(now.getMonth() + 1).padStart(2, '0')
        const prefix = `GR-${yy}${mm}-`
        const lastGR = await prisma.goodsReceipt.findFirst({
            where: { grNo: { startsWith: prefix } },
            orderBy: { grNo: 'desc' },
            select: { grNo: true },
        })
        const nextSeq = lastGR ? parseInt(lastGR.grNo.slice(-4)) + 1 : 1
        const grNo = `${prefix}${String(nextSeq).padStart(4, '0')}`

        // Create GR + Lines + StockLots in a transaction
        const result = await prisma.$transaction(async (tx) => {
            const gr = await tx.goodsReceipt.create({
                data: {
                    grNo,
                    poId,
                    warehouseId,
                    shipmentId: shipmentId ?? null,
                    status: autoConfirm ? 'CONFIRMED' : 'DRAFT',
                    confirmedBy: autoConfirm ? confirmerId : null,
                    confirmedAt: autoConfirm ? receiptDate : null,
                },
            })

            // Create GR Lines + StockLots
            for (const line of lines) {
                const poLine = (line as any).poLineId
                    ? po.lines.find(l => l.id === (line as any).poLineId)
                    : po.lines.find(l => l.productId === line.productId)
                const qtyExpected = poLine ? Number(poLine.qtyOrdered) : line.qtyReceived

                // Generate unique lot number (atomic — collision-safe within month)
                const lotPrefix = `LOT-${yy}${mm}-`
                const lastLot = await tx.stockLot.findFirst({
                    where: { lotNo: { startsWith: lotPrefix } },
                    orderBy: { lotNo: 'desc' },
                    select: { lotNo: true },
                })
                let nextLotSeq = 1
                if (lastLot) {
                    const parts = lastLot.lotNo.split('-')
                    const seqStr = parts[parts.length - 1]
                    const parsed = parseInt(seqStr, 10)
                    if (!isNaN(parsed)) {
                        nextLotSeq = parsed + 1
                    }
                }
                const lotNo = `${lotPrefix}${String(nextLotSeq).padStart(5, '0')}`

                const vintageInt = line.vintage != null && line.vintage !== '' ? (typeof line.vintage === 'string' ? parseInt(line.vintage, 10) : line.vintage) : null

                // Create StockLot (available immediately if autoConfirm, else pending)
                const lot = await tx.stockLot.create({
                    data: {
                        lotNo,
                        ownerEntityId: po.legalEntityId,
                        productId: line.productId,
                        shipmentId: shipmentId ?? null,
                        locationId: line.locationId,
                        qtyReceived: line.qtyReceived,
                        qtyAvailable: autoConfirm ? line.qtyReceived : 0,
                        unitLandedCost: line.unitLandedCost ?? 0,
                        receivedDate: receiptDate,
                        vintage: vintageInt != null && !isNaN(vintageInt) ? vintageInt : null,
                        status: autoConfirm ? 'AVAILABLE' : 'PENDING',
                    },
                })

                // Create GR Line
                await tx.goodsReceiptLine.create({
                    data: {
                        grId: gr.id,
                        productId: line.productId,
                        lotId: lot.id,
                        qtyExpected,
                        qtyReceived: line.qtyReceived,
                        variance: line.qtyReceived - qtyExpected,
                    },
                })
            }

            // If autoConfirmed, update PO status & generate accounting journal
            if (autoConfirm) {
                const poLines = await tx.purchaseOrderLine.findMany({
                    where: { poId: gr.poId },
                })
                const grLines = await tx.goodsReceiptLine.findMany({
                    where: { gr: { poId: gr.poId, status: 'CONFIRMED' } },
                })

                const totalOrdered = poLines.reduce((s, l) => s + Number(l.qtyOrdered), 0)
                const totalReceived = grLines.reduce((s, l) => s + Number(l.qtyReceived), 0)

                const newStatus = totalReceived >= totalOrdered ? 'RECEIVED' : 'PARTIALLY_RECEIVED'
                await tx.purchaseOrder.update({
                    where: { id: gr.poId },
                    data: { status: newStatus as any },
                })

                const { generateGoodsReceiptJournal } = await import('../finance/actions')
                const journalResult = await generateGoodsReceiptJournal(gr.id, confirmerId || 'system', tx)
                if (!journalResult.success) {
                    console.warn('Lưu ý sinh bút toán:', journalResult.error)
                }
            }

            return gr
        })

        if (autoConfirm) {
            const { generateQRCodesForGR } = await import('../qr-codes/actions')
            generateQRCodesForGR(result.id).catch(() => { })
        }

        revalidateCache('wms')
        if (autoConfirm) {
            revalidateCache('transfers')
            revalidatePath('/dashboard/transfers')
        }
        revalidatePath('/dashboard/warehouse')
        revalidatePath('/dashboard/procurement')
        return { success: true, grId: result.id, grNo }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Confirm Goods Receipt ─────────────────────────
export async function confirmGoodsReceipt(
    grId: string,
    _confirmerId?: string,
): Promise<{ success: boolean; error?: string }> {
    // Resolve confirmer from session — ensure valid user ID
    const user = await getCurrentUser()
    let confirmerId = user?.id ?? (_confirmerId && _confirmerId !== 'system' ? _confirmerId : null)
    if (!confirmerId) {
        const admin = await prisma.user.findFirst({ select: { id: true } })
        confirmerId = admin?.id ?? null
    }

    try {
        let grNo = ''
        await prisma.$transaction(async (tx) => {
            const updateCount = await tx.goodsReceipt.updateMany({
                where: { id: grId, status: 'DRAFT' },
                data: {
                    status: 'CONFIRMED',
                    confirmedBy: confirmerId,
                    confirmedAt: new Date(),
                },
            })
            if (updateCount.count === 0) {
                throw new Error('Phiếu nhập kho đã được xác nhận hoặc không ở trạng thái DRAFT')
            }

            const gr = await tx.goodsReceipt.findUniqueOrThrow({
                where: { id: grId },
                include: { po: true },
            })
            grNo = gr.grNo

            // Activate associated stock lots
            const currentGrLines = await tx.goodsReceiptLine.findMany({
                where: { grId },
            })
            for (const line of currentGrLines) {
                if (line.lotId) {
                    await tx.stockLot.update({
                        where: { id: line.lotId },
                        data: {
                            status: 'AVAILABLE',
                            qtyAvailable: line.qtyReceived,
                        },
                    })
                }
            }

            // Check if all PO lines have been fully received
            const poLines = await tx.purchaseOrderLine.findMany({
                where: { poId: gr.poId },
            })
            const grLines = await tx.goodsReceiptLine.findMany({
                where: { gr: { poId: gr.poId, status: 'CONFIRMED' } },
            })

            const totalOrdered = poLines.reduce((s, l) => s + Number(l.qtyOrdered), 0)
            const totalReceived = grLines.reduce((s, l) => s + Number(l.qtyReceived), 0)

            // Update PO status
            const newStatus = totalReceived >= totalOrdered ? 'RECEIVED' : 'PARTIALLY_RECEIVED'
            await tx.purchaseOrder.update({
                where: { id: gr.poId },
                data: { status: newStatus as any },
            })

            // Auto journal entry: DR 156 / CR 331
            const { generateGoodsReceiptJournal } = await import('../finance/actions')
            const journalResult = await generateGoodsReceiptJournal(grId, confirmerId || 'system', tx)
            if (!journalResult.success) {
                console.warn('Lưu ý sinh bút toán:', journalResult.error)
            }
        })

        // Audit log
        logAudit({
            userId: confirmerId || 'system',
            action: 'CONFIRM',
            entityType: 'GoodsReceipt',
            entityId: grId,
            description: `Xác nhận nhập kho ${grNo}`,
        })

        // Auto-generate QR codes for stock lots
        const { generateQRCodesForGR } = await import('../qr-codes/actions')
        generateQRCodesForGR(grId).catch(() => { })

        revalidateCache('wms')
        revalidateCache('transfers')
        revalidatePath('/dashboard/transfers')
        revalidatePath('/dashboard/warehouse')
        revalidatePath('/dashboard/procurement')
        revalidatePath('/dashboard/finance')
        revalidatePath('/dashboard/qr-codes')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Update Goods Receipt Date ─────────────────────
export async function updateGoodsReceiptDate(
    grId: string,
    receivedDate: string,
): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await requireAuth()
        if (!receivedDate) return { success: false, error: 'Vui lòng chọn ngày nhập kho hợp lệ' }
        const targetDate = parseDateWithCurrentTime(receivedDate)

        const gr = await prisma.goodsReceipt.findUnique({
            where: { id: grId },
            include: { lines: { select: { lotId: true } } },
        })
        if (!gr) return { success: false, error: 'Phiếu nhập kho không tồn tại' }
        if (gr.status === 'CANCELLED') {
            return { success: false, error: 'Không thể chỉnh ngày của phiếu đã hủy' }
        }

        const lotIds = gr.lines.map(l => l.lotId).filter((id): id is string => Boolean(id))

        await prisma.$transaction(async (tx) => {
            await tx.goodsReceipt.update({
                where: { id: grId },
                data: {
                    createdAt: targetDate,
                    ...(gr.status === 'CONFIRMED' ? { confirmedAt: targetDate } : {}),
                },
            })

            if (lotIds.length > 0) {
                await tx.stockLot.updateMany({
                    where: { id: { in: lotIds } },
                    data: { receivedDate: targetDate },
                })
            }
        })

        logAudit({
            userId: user.id,
            action: 'UPDATE',
            entityType: 'GoodsReceipt',
            entityId: grId,
            description: `Cập nhật ngày nhập kho ${gr.grNo} thành ${receivedDate}`,
        })

        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Cancel / Delete DRAFT Goods Receipt ───────────
export async function cancelGoodsReceipt(
    grId: string
): Promise<{ success: boolean; error?: string }> {
    const user = await getCurrentUser()
    try {
        let grNo = ''
        await prisma.$transaction(async (tx) => {
            const gr = await tx.goodsReceipt.findUnique({
                where: { id: grId },
                include: { lines: true },
            })
            if (!gr) throw new Error('Phiếu nhập kho không tồn tại')
            if (gr.status !== 'DRAFT') {
                throw new Error('Chỉ được phép hủy phiếu nhập kho ở trạng thái DRAFT (Nháp)')
            }
            grNo = gr.grNo

            // Collect all pending lot IDs from lines
            const lotIds = gr.lines.map(l => l.lotId).filter(Boolean) as string[]

            // Delete lines first
            await tx.goodsReceiptLine.deleteMany({
                where: { grId },
            })

            // Delete pending lots created for this draft
            if (lotIds.length > 0) {
                await tx.stockLot.deleteMany({
                    where: {
                        id: { in: lotIds },
                        status: 'PENDING',
                    },
                })
            }

            // Delete the GR
            await tx.goodsReceipt.delete({
                where: { id: grId },
            })
        })

        if (user?.id) {
            logAudit({
                userId: user.id,
                action: 'DELETE',
                entityType: 'GoodsReceipt',
                entityId: grId,
                description: `Hủy phiếu nhập kho nháp ${grNo}`,
            })
        }

        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        revalidatePath('/dashboard/procurement')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// DELIVERY ORDER — Xuất kho từ SO
// ═══════════════════════════════════════════════════

export type DeliveryOrderRow = {
    id: string
    doNo: string
    soNo: string
    soId: string
    customerName: string
    warehouseName: string
    warehouseId: string
    status: string
    lineCount: number
    totalQtyOrdered: number
    totalQtyShipped: number
    createdAt: Date
}

export type DOLineInput = {
    productId: string
    lotId: string
    locationId: string
    qtyPicked: number
}

// ── List Delivery Orders ──────────────────────────
export async function getDeliveryOrders(filters: {
    status?: string
    soId?: string
    warehouseId?: string
} = {}): Promise<DeliveryOrderRow[]> {
    const where: any = {}
    if (filters.status) where.status = filters.status
    if (filters.soId) where.soId = filters.soId
    if (filters.warehouseId) where.warehouseId = filters.warehouseId

    const orders = await prisma.deliveryOrder.findMany({
        where,
        include: {
            so: {
                select: {
                    soNo: true,
                    customer: { select: { name: true } },
                    lines: { select: { qtyOrdered: true } },
                },
            },
            warehouse: { select: { name: true } },
            lines: { select: { qtyShipped: true, qtyPicked: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
    })

    return orders.map(d => {
        const totalQtyShipped = d.lines.reduce((s, l) => {
            const shipped = Number(l.qtyShipped)
            const picked = Number(l.qtyPicked)
            return s + (shipped > 0 ? shipped : picked || 0)
        }, 0)
        const totalQtyOrdered = d.so?.lines?.reduce((s, l) => s + Number(l.qtyOrdered || 0), 0) ?? 0
        return {
            id: d.id,
            doNo: d.doNo,
            soNo: d.so?.soNo ?? '—',
            soId: d.soId,
            customerName: d.so?.customer?.name ?? '—',
            warehouseName: d.warehouse?.name ?? '—',
            warehouseId: d.warehouseId,
            status: d.status,
            lineCount: d.lines.length,
            totalQtyOrdered,
            totalQtyShipped,
            createdAt: d.createdAt,
        }
    })
}

// ── Get SOs ready for delivery ────────────────────
export async function getSOsForDelivery() {
    const raw = await prisma.salesOrder.findMany({
        where: { status: { in: ['CONFIRMED', 'PARTIALLY_DELIVERED', 'INVOICED'] } },
        select: {
            id: true,
            soNo: true,
            warehouseId: true,
            legalEntityId: true,
            legalEntity: { select: { id: true, code: true, name: true } },
            createdAt: true,
            customer: { select: { name: true } },
            lines: {
                select: {
                    id: true,
                    productId: true,
                    product: { select: { productName: true, skuCode: true } },
                    qtyOrdered: true,
                    vintage: true, // Selected vintage by Sale Admin
                },
            },
        },
        orderBy: { createdAt: 'desc' },
    })
    return serialize(raw.map(so => ({
        id: so.id,
        soNo: so.soNo,
        warehouseId: so.warehouseId,
        legalEntityId: so.legalEntityId,
        legalEntityCode: so.legalEntity?.code ?? null,
        legalEntityName: so.legalEntity?.name ?? null,
        createdAt: so.createdAt,
        customerName: so.customer?.name ?? '',
        lines: so.lines.map(l => ({
            id: l.id,
            productId: l.productId,
            productName: l.product?.productName ?? '',
            skuCode: l.product?.skuCode ?? '',
            qtyOrdered: l.qtyOrdered,
            vintage: l.vintage,
        })),
    })))
}

// ── Get available lots for product filtered by vintage ──
export async function getAvailableLotsForProduct(
    productId: string, 
    warehouseId: string, 
    vintage?: number | null
) {
    const where: any = {
        productId,
        status: 'AVAILABLE',
        qtyAvailable: { gt: 0 },
        location: { warehouseId }
    }
    const lots = await prisma.stockLot.findMany({
        where,
        include: {
            location: { select: { locationCode: true, zone: true, rack: true, bin: true, type: true } }
        },
        orderBy: [{ receivedDate: 'asc' }, { qtyAvailable: 'desc' }]
    })

    const sortedLots = (vintage !== undefined && vintage !== null)
        ? [...lots].sort((a, b) => (a.vintage === vintage ? 0 : 1) - (b.vintage === vintage ? 0 : 1))
        : lots
    
    return sortedLots.map(l => ({
        id: l.id,
        lotNo: l.lotNo,
        locationId: l.locationId,
        locationCode: l.location.locationCode,
        zone: l.location.zone,
        rack: l.location.rack,
        bin: l.location.bin,
        locationType: l.location.type,
        qtyAvailable: Number(l.qtyAvailable),
        vintage: l.vintage
    }))
}

// ── Create Delivery Order from SO ─────────────────
export async function createDeliveryOrder(input: {
    soId: string
    warehouseId: string
    lines: DOLineInput[]
    issuedDate?: string | Date
}): Promise<{ success: boolean; doId?: string; doNo?: string; error?: string }> {
    try {
        const { soId, warehouseId, lines, issuedDate } = input
        const doDate = issuedDate ? new Date(issuedDate) : new Date()

        if (lines.length === 0) {
            return { success: false, error: 'Cần ít nhất 1 dòng xuất kho' }
        }

        // Validate SO and Warehouse with Legal Entity match
        const [so, wh] = await Promise.all([
            prisma.salesOrder.findUnique({
                where: { id: soId },
                include: { legalEntity: { select: { id: true, code: true, name: true } } },
            }),
            prisma.warehouse.findUnique({
                where: { id: warehouseId },
                include: { legalEntity: { select: { id: true, code: true, name: true } } },
            }),
        ])

        if (!so) return { success: false, error: 'SO không tồn tại' }
        if (!wh) return { success: false, error: 'Kho xuất hàng không tồn tại' }

        if (!['CONFIRMED', 'PARTIALLY_DELIVERED', 'INVOICED'].includes(so.status)) {
            return { success: false, error: `SO status ${so.status} không cho phép xuất kho` }
        }

        // Strictly enforce Legal Entity match between SO and Warehouse
        if (so.legalEntityId && wh.legalEntityId && so.legalEntityId !== wh.legalEntityId) {
            return {
                success: false,
                error: `Kho xuất hàng [${wh.code} - ${wh.name}] thuộc Pháp Nhân [${wh.legalEntity?.name}], không khớp với Pháp Nhân Đơn Hàng [${so.soNo}] ([${so.legalEntity?.name}]). Vui lòng chọn đúng kho thuộc cùng Pháp Nhân!`,
            }
        }

        // Hard constraint: Kho không cho phép bán hàng hoặc Kho Thường Tín (kho tổng dự trữ), CẤM tạo DO xuất bán hàng
        if (wh.allowSales === false || wh.code === 'WH-TA-TT' || wh.name?.toLowerCase().includes('thường tín')) {
            return {
                success: false,
                error: `Kho [${wh.name}] là kho lưu trữ/điều chuyển (không cho phép bán hàng), chỉ được phép xuất qua Phiếu Điều Chuyển Kho (Transfer Order), cấm tạo Phiếu xuất bán hàng (DO)! Mọi đơn bán hàng phải xuất từ kho bán hàng.`
            }
        }

        // Generate DO number & create record (atomic & retry-protected against concurrency collisions)
        let result: any = null
        let assignedDoNo = ''
        let attempts = 0
        const maxAttempts = 5

        while (attempts < maxAttempts) {
            attempts++
            try {
                result = await prisma.$transaction(async (tx) => {
                    const now = new Date()
                    const yy = String(now.getFullYear()).slice(-2)
                    const mm = String(now.getMonth() + 1).padStart(2, '0')
                    const doPrefix = `DO-${yy}${mm}-`
                    const lastDO = await tx.deliveryOrder.findFirst({
                        where: { doNo: { startsWith: doPrefix } },
                        orderBy: { doNo: 'desc' },
                        select: { doNo: true },
                    })
                    let nextDOSeq = 1
                    if (lastDO && lastDO.doNo) {
                        const parts = lastDO.doNo.split('-')
                        const parsed = parseInt(parts[parts.length - 1], 10)
                        if (!isNaN(parsed)) nextDOSeq = parsed + 1
                    }
                    let candidateDoNo = `${doPrefix}${String(nextDOSeq).padStart(4, '0')}`
                    while (await tx.deliveryOrder.findUnique({ where: { doNo: candidateDoNo }, select: { id: true } })) {
                        nextDOSeq++
                        candidateDoNo = `${doPrefix}${String(nextDOSeq).padStart(4, '0')}`
                    }

                    assignedDoNo = candidateDoNo

                    const deliveryOrder = await tx.deliveryOrder.create({
                        data: {
                            doNo: candidateDoNo,
                            soId,
                            warehouseId,
                            status: 'DRAFT',
                            createdAt: doDate,
                        },
                    })

            for (const line of lines) {
                const pickedLot = await tx.stockLot.findUnique({
                    where: { id: line.lotId },
                    select: {
                        ownerEntityId: true,
                        lotNo: true,
                        location: { select: { warehouseId: true, warehouse: { select: { name: true } } } },
                    },
                })
                if (!pickedLot) {
                    throw new Error(`Lô hàng không tồn tại (lotId: ${line.lotId})`)
                }

                // Verify lot legal entity ownership if SO has legal entity
                if (so.legalEntityId && pickedLot.ownerEntityId !== so.legalEntityId) {
                    throw new Error(`Lô hàng ${pickedLot.lotNo} không thuộc sở hữu của Pháp Nhân đơn hàng. Vui lòng chọn đúng lô cùng Pháp Nhân!`)
                }

                // Verify lot belongs to DO warehouse
                if (pickedLot.location && pickedLot.location.warehouseId !== warehouseId) {
                    throw new Error(
                        `Lô hàng ${pickedLot.lotNo} thuộc kho [${pickedLot.location.warehouse?.name}], không nằm trong Kho xuất hàng của phiếu DO! ` +
                        `Vui lòng chỉ chọn lô hàng nằm trong chính kho xuất hàng.`
                    )
                }

                // Create DO line
                await tx.deliveryOrderLine.create({
                    data: {
                        doId: deliveryOrder.id,
                        productId: line.productId,
                        lotId: line.lotId,
                        locationId: line.locationId,
                        qtyPicked: line.qtyPicked,
                        qtyShipped: 0, // Will be set on confirm
                    },
                })

                // Reserve stock (reduce available)
                const updatedLot = await tx.stockLot.updateMany({
                    where: {
                        id: line.lotId,
                        qtyAvailable: { gte: line.qtyPicked },
                    },
                    data: {
                        qtyAvailable: { decrement: line.qtyPicked },
                    },
                })
                if (updatedLot.count === 0) {
                    throw new Error(`Không đủ tồn kho khả dụng cho lô hàng. Yêu cầu: ${line.qtyPicked}.`)
                }
            }

            return deliveryOrder
                })
                break // Success
            } catch (txErr: any) {
                if (txErr?.code === 'P2002' && attempts < maxAttempts) {
                    continue
                }
                throw txErr
            }
        }

        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        revalidatePath('/dashboard/sales')
        return { success: true, doId: result.id, doNo: assignedDoNo }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Helper: Move DO Lines into Customer's Consignment Warehouse for CONSIGNMENT Orders ──
async function transferDOLinesToConsignmentWarehouse(
    tx: any,
    doId: string,
    doNo: string,
    so: any
) {
    // 1. Find or create Consignment Warehouse for customer
    let csgWh = await tx.warehouse.findFirst({
        where: { customerId: so.customerId, type: 'CONSIGNMENT' },
        include: { locations: true },
    })

    if (!csgWh) {
        let baseCode = `WH-CSG-${so.customer?.code || 'CUST'}`
        const codeCheck = await tx.warehouse.findUnique({ where: { code: baseCode } })
        if (codeCheck) {
            baseCode = `${baseCode}-${Math.floor(10 + Math.random() * 90)}`
        }
        csgWh = await tx.warehouse.create({
            data: {
                code: baseCode,
                name: `Kho Ký Gửi - ${so.customer?.name || 'Khách hàng'}`,
                type: 'CONSIGNMENT',
                customerId: so.customerId,
                legalEntityId: so.legalEntityId || null,
                allowSales: true,
                locations: {
                    create: {
                        locationCode: 'CSG-DEFAULT',
                        zone: 'CSG',
                        type: 'STORAGE',
                    }
                }
            },
            include: { locations: true },
        })
    }

    let csgLocation = csgWh.locations?.[0]
    if (!csgLocation) {
        csgLocation = await tx.location.create({
            data: {
                warehouseId: csgWh.id,
                locationCode: 'CSG-DEFAULT',
                zone: 'CSG',
                type: 'STORAGE',
            }
        })
    }

    // 2. Find or create Active ConsignmentAgreement for customer
    let agreement = await tx.consignmentAgreement.findFirst({
        where: { customerId: so.customerId, status: 'ACTIVE' }
    })
    if (!agreement) {
        const now = new Date()
        const endDate = new Date(now)
        endDate.setFullYear(endDate.getFullYear() + 1)
        agreement = await tx.consignmentAgreement.create({
            data: {
                customerId: so.customerId,
                startDate: now,
                endDate,
                reportFrequency: 'MONTHLY',
                status: 'ACTIVE',
            }
        })
    }

    // 3. Create StockLots in Consignment Warehouse & update ConsignmentStock
    const doLinesWithLots = await tx.deliveryOrderLine.findMany({
        where: { doId },
        include: { lot: true },
    })

    for (let i = 0; i < doLinesWithLots.length; i++) {
        const line = doLinesWithLots[i]
        const qty = Number(line.qtyShipped || line.qtyPicked || 0)
        if (qty <= 0) continue

        const srcLot = line.lot
        const csgLotNo = `${srcLot?.lotNo || 'LOT'}-CSG-${doNo}-${i + 1}`

        await tx.stockLot.create({
            data: {
                lotNo: csgLotNo,
                productId: line.productId,
                locationId: csgLocation.id,
                ownerEntityId: srcLot?.ownerEntityId || so.legalEntityId || null,
                shipmentId: srcLot?.shipmentId || null,
                vintage: srcLot?.vintage || null,
                qtyReceived: qty,
                qtyAvailable: qty,
                unitLandedCost: srcLot?.unitLandedCost || 0,
                receivedDate: new Date(),
                status: 'AVAILABLE',
            }
        })

        if (agreement) {
            await tx.consignmentStock.upsert({
                where: {
                    agreementId_productId: {
                        agreementId: agreement.id,
                        productId: line.productId,
                    }
                },
                update: {
                    qtyConsigned: { increment: qty },
                    qtyRemaining: { increment: qty },
                },
                create: {
                    agreementId: agreement.id,
                    productId: line.productId,
                    qtyConsigned: qty,
                    qtySold: 0,
                    qtyRemaining: qty,
                }
            })
        }
    }
}

// ── Confirm DO — Mark as shipped ──────────────────
export async function confirmDeliveryOrder(
    doId: string,
    _confirmerId?: string
): Promise<{ success: boolean; error?: string }> {
    const user = await getCurrentUser()
    const confirmerId = user?.id ?? _confirmerId ?? 'system'
    try {
        let doNo = ''
        await prisma.$transaction(async (tx) => {
            const updateCount = await tx.deliveryOrder.updateMany({
                where: { id: doId, status: 'DRAFT' },
                data: { status: 'SHIPPED' },
            })
            if (updateCount.count === 0) {
                throw new Error('Đơn xuất kho đã được xác nhận giao hàng hoặc không ở trạng thái DRAFT')
            }

            const deliveryOrder = await tx.deliveryOrder.findUniqueOrThrow({
                where: { id: doId },
            })
            doNo = deliveryOrder.doNo

            // Set qtyShipped = qtyPicked per line
            const doLines = await tx.deliveryOrderLine.findMany({ where: { doId } })
            for (const line of doLines) {
                await tx.deliveryOrderLine.update({
                    where: { id: line.id },
                    data: { qtyShipped: line.qtyPicked },
                })
            }

            // ── EVENT-DRIVEN: Auto-derive SO status from delivery reality ──
            const soId = deliveryOrder.soId
            const soLines = await tx.salesOrderLine.findMany({
                where: { soId },
                select: { qtyOrdered: true },
            })
            const totalOrdered = soLines.reduce((s, l) => s + Number(l.qtyOrdered), 0)

            const shippedDOs = await tx.deliveryOrder.findMany({
                where: { soId, status: { in: ['SHIPPED', 'DELIVERED'] } },
                select: { id: true },
            })
            const shippedDOIds = Array.from(new Set([...shippedDOs.map(d => d.id), doId]))

            const allDOLines = await tx.deliveryOrderLine.findMany({
                where: { doId: { in: shippedDOIds } },
                select: { qtyShipped: true, qtyPicked: true },
            })
            const totalShipped = allDOLines.reduce((s, l) => s + Number(l.qtyShipped || l.qtyPicked || 0), 0)

            const newSOStatus = totalShipped >= totalOrdered ? 'DELIVERED' : 'PARTIALLY_DELIVERED'
            const updatedSO = await tx.salesOrder.update({
                where: { id: soId },
                data: { status: newSOStatus },
                include: { customer: true },
            })

            if ((updatedSO as any).orderType === 'CONSIGNMENT') {
                // CONSIGNMENT Order: Move shipped stock into Customer's Consignment Warehouse (no COGS 632/156 yet)
                await transferDOLinesToConsignmentWarehouse(tx, doId, doNo, updatedSO)
            } else {
                // Auto COGS journal entry: DR 632 / CR 156
                const { generateDeliveryOrderCOGSJournal } = await import('../finance/actions')
                const journalResult = await generateDeliveryOrderCOGSJournal(doId, confirmerId ?? 'system', tx)
                if (!journalResult.success) {
                    throw new Error(journalResult.error || 'Lỗi sinh bút toán giá vốn hàng bán')
                }
            }
        })

        // Audit log
        if (confirmerId) {
            logAudit({
                userId: confirmerId,
                action: 'CONFIRM',
                entityType: 'DeliveryOrder',
                entityId: doId,
                description: `Xuất kho ${doNo}`,
            })
        }

        revalidateCache('wms')
        revalidateCache('consignment')
        revalidatePath('/dashboard/warehouse')
        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard/consignment')
        revalidatePath('/dashboard/finance')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}
// ── Mark DO as Delivered ──────────────────────────
export async function markDODelivered(
    doId: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const deliveryOrder = await prisma.deliveryOrder.findUnique({
            where: { id: doId },
            select: { status: true, doNo: true, soId: true },
        })
        if (!deliveryOrder) return { success: false, error: 'Không tìm thấy phiếu xuất kho' }

        // Allow from any active status
        if (deliveryOrder.status === 'DELIVERED') {
            return { success: false, error: 'Đơn hàng đã được đánh dấu giao rồi' }
        }
        if (deliveryOrder.status === 'CANCELLED') {
            return { success: false, error: 'Đơn hàng đã bị hủy' }
        }

        await prisma.$transaction(async (tx) => {
            // If still DRAFT, confirm first (set qtyShipped = qtyPicked)
            if (deliveryOrder.status === 'DRAFT') {
                const doLines = await tx.deliveryOrderLine.findMany({ where: { doId } })
                for (const line of doLines) {
                    await tx.deliveryOrderLine.update({
                        where: { id: line.id },
                        data: { qtyShipped: line.qtyPicked },
                    })
                }

                const soRecord = await tx.salesOrder.findUnique({
                    where: { id: deliveryOrder.soId },
                    include: { customer: true },
                })

                if (soRecord && (soRecord as any).orderType === 'CONSIGNMENT') {
                    await transferDOLinesToConsignmentWarehouse(tx, doId, deliveryOrder.doNo, soRecord)
                } else {
                    // Auto COGS journal
                    const user = await getCurrentUser()
                    const { generateDeliveryOrderCOGSJournal } = await import('../finance/actions')
                    const journalResult = await generateDeliveryOrderCOGSJournal(doId, user?.id ?? 'system', tx)
                    if (!journalResult.success) {
                        throw new Error(journalResult.error || 'Lỗi sinh bút toán giá vốn hàng bán')
                    }
                }
            }

            // Update DO status
            await tx.deliveryOrder.update({
                where: { id: doId },
                data: { status: 'DELIVERED' },
            })

            // ── EVENT-DRIVEN: Auto-derive SO status from delivery reality ──
            const soId = deliveryOrder.soId
            const soLines = await tx.salesOrderLine.findMany({
                where: { soId },
                select: { qtyOrdered: true },
            })
            const totalOrdered = soLines.reduce((s, l) => s + Number(l.qtyOrdered), 0)

            const shippedDOs = await tx.deliveryOrder.findMany({
                where: { soId, status: { in: ['SHIPPED', 'DELIVERED'] } },
                select: { id: true },
            })
            const shippedDOIds = Array.from(new Set([...shippedDOs.map(d => d.id), doId]))

            const allDOLines = await tx.deliveryOrderLine.findMany({
                where: { doId: { in: shippedDOIds } },
                select: { qtyShipped: true, qtyPicked: true },
            })
            const totalShipped = allDOLines.reduce((s, l) => s + Number(l.qtyShipped || l.qtyPicked || 0), 0)

            const newSOStatus = totalShipped >= totalOrdered ? 'DELIVERED' : 'PARTIALLY_DELIVERED'
            await tx.salesOrder.update({
                where: { id: soId },
                data: { status: newSOStatus },
            })
        })

        const user = await getCurrentUser()
        if (user?.id) {
            logAudit({
                userId: user.id,
                action: 'UPDATE',
                entityType: 'DeliveryOrder',
                entityId: doId,
                description: `Đánh dấu đã giao ${deliveryOrder.doNo}`,
            })
        }

        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        revalidatePath('/dashboard/sales')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Reverse DO — Only Admin can perform ─────────────────
export async function reverseDeliveryOrder(
    doId: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await getCurrentUser()
        const userRoles = user?.roles ?? []
        const isAdmin = userRoles.includes('ADMIN')

        if (!isAdmin) {
            return { success: false, error: 'Chỉ Admin hệ thống mới có quyền Reverse (hoàn tác) phiếu xuất kho DO.' }
        }

        const deliveryOrder = await prisma.deliveryOrder.findUnique({
            where: { id: doId },
            include: {
                lines: true,
                so: { select: { id: true, soNo: true, orderType: true, customerId: true } },
            },
        })

        if (!deliveryOrder) return { success: false, error: 'Phiếu xuất kho DO không tồn tại' }
        if (deliveryOrder.status === 'CANCELLED') {
            return { success: false, error: `Phiếu DO ${deliveryOrder.doNo} đã ở trạng thái ĐÃ HỦY/REVERSE, không thể hoàn tác lại.` }
        }

        await prisma.$transaction(async (tx) => {
            // 1. Restore quantities back to StockLots
            for (const line of deliveryOrder.lines) {
                const qtyShippedNum = Number(line.qtyShipped)
                const qtyPickedNum = Number(line.qtyPicked)
                const qtyToReturn = qtyShippedNum > 0 ? qtyShippedNum : qtyPickedNum

                if (qtyToReturn > 0 && line.lotId) {
                    await tx.stockLot.update({
                        where: { id: line.lotId },
                        data: {
                            qtyAvailable: { increment: qtyToReturn },
                            status: 'AVAILABLE',
                        },
                    })
                }
            }

            // 2. Mark DO as CANCELLED
            await tx.deliveryOrder.update({
                where: { id: doId },
                data: { status: 'CANCELLED' },
            })

            // 3. Revert Sales Order status back to CONFIRMED
            await tx.salesOrder.update({
                where: { id: deliveryOrder.soId },
                data: { status: 'CONFIRMED' },
            })

            if ((deliveryOrder.so as any)?.orderType === 'CONSIGNMENT') {
                // Reverse Consignment StockLots created for this DO
                const csgLots = await tx.stockLot.findMany({
                    where: { lotNo: { contains: `-CSG-${deliveryOrder.doNo}-` } }
                })
                for (const csgLot of csgLots) {
                    await tx.stockLot.delete({ where: { id: csgLot.id } })
                }
            } else {
                // 4. Reverse COGS accounting journal: DR 156 / CR 632
                const { reverseDeliveryOrderCOGSJournal } = await import('../finance/actions')
                await reverseDeliveryOrderCOGSJournal(doId, user?.id ?? 'system', tx)
            }
        })

        if (user?.id) {
            logAudit({
                userId: user.id,
                action: 'UPDATE',
                entityType: 'DeliveryOrder',
                entityId: doId,
                description: `Hoàn tác / Reverse phiếu xuất kho ${deliveryOrder.doNo}`,
            })
        }

        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard/finance')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Update DO Date — Custom backdate / edit ──────────────
export async function updateDeliveryOrderDate(
    doId: string,
    customDate: string | Date
): Promise<{ success: boolean; error?: string }> {
    try {
        const d = parseDateWithCurrentTime(customDate)
        if (isNaN(d.getTime())) return { success: false, error: 'Ngày xuất hàng không hợp lệ' }

        const deliveryOrder = await prisma.deliveryOrder.findUnique({
            where: { id: doId },
            select: { id: true, doNo: true },
        })

        if (!deliveryOrder) return { success: false, error: 'Phiếu DO không tồn tại' }

        await prisma.deliveryOrder.update({
            where: { id: doId },
            data: { createdAt: d },
        })

        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        revalidatePath('/dashboard/sales')
        revalidatePath('/dashboard/reports')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ── Swap DO Line Lot & Auto-Quarantine Damaged Bottles ──
export async function swapDOLineAndQuarantineDamaged(input: {
    doId: string
    doLineId: string
    newLotId: string
    qtyToSwap: number
    reason: string
}): Promise<{ success: boolean; error?: string }> {
    const user = await getCurrentUser()
    const reporterId = user?.id ?? 'system'
    try {
        const { doId, doLineId, newLotId, qtyToSwap, reason } = input
        if (!qtyToSwap || qtyToSwap <= 0) return { success: false, error: 'Số lượng chai cần đổi phải lớn hơn 0' }
        if (!reason || reason.trim() === '') return { success: false, error: 'Bắt buộc nhập lý do phát hiện lỗi/bể vỡ' }

        await prisma.$transaction(async (tx) => {
            const doRecord = await tx.deliveryOrder.findUnique({
                where: { id: doId },
                select: { id: true, doNo: true, status: true, warehouseId: true }
            })
            if (!doRecord) throw new Error('Không tìm thấy phiếu xuất kho DO')
            if (!['DRAFT', 'PICKING', 'PACKED'].includes(doRecord.status)) {
                throw new Error(`Phiếu DO đang ở trạng thái [${doRecord.status}], không được phép đổi lô`)
            }

            const doLine = await tx.deliveryOrderLine.findUnique({
                where: { id: doLineId },
                include: { lot: true }
            })
            if (!doLine) throw new Error('Không tìm thấy dòng xuất kho cần đổi lô')
            if (doLine.doId !== doId) throw new Error('Dòng xuất kho không thuộc phiếu DO này')
            const pickedQty = Number(doLine.qtyPicked)
            if (qtyToSwap > pickedQty) {
                throw new Error(`Số lượng chai đổi (${qtyToSwap}) vượt quá số lượng đã nhặt (${pickedQty})`)
            }

            const newLot = await tx.stockLot.findUnique({
                where: { id: newLotId },
                include: { location: true }
            })
            if (!newLot) throw new Error('Không tìm thấy lô hàng thay thế mới')
            if (newLot.productId !== doLine.productId) throw new Error('Lô thay thế phải cùng mã sản phẩm SKU')
            if (newLot.location.warehouseId !== doRecord.warehouseId) throw new Error('Lô thay thế phải nằm trong cùng kho xuất hàng')
            if (newLot.status !== 'AVAILABLE') throw new Error(`Lô thay thế không ở trạng thái khả dụng (${newLot.status})`)
            if (Number(newLot.qtyAvailable) < qtyToSwap) {
                throw new Error(`Lô thay thế [${newLot.lotNo}] chỉ còn ${newLot.qtyAvailable} chai khả dụng, không đủ ${qtyToSwap} chai`)
            }

            // 1. Move old damaged bottle(s) to Quarantine
            const now = new Date()
            const yy = String(now.getFullYear()).slice(-2)
            const mm = String(now.getMonth() + 1).padStart(2, '0')
            const qPrefix = `LOT-Q-${yy}${mm}-`
            const lastQLot = await tx.stockLot.findFirst({
                where: { lotNo: { startsWith: qPrefix } },
                orderBy: { lotNo: 'desc' },
                select: { lotNo: true },
            })
            const nextQSeq = lastQLot ? parseInt(lastQLot.lotNo.slice(-4)) + 1 : 1
            const qLotNo = `${qPrefix}${String(nextQSeq).padStart(4, '0')}`

            let qLocation = await tx.location.findFirst({
                where: { warehouseId: doRecord.warehouseId, type: 'QUARANTINE' }
            })
            if (!qLocation) {
                qLocation = await tx.location.findFirst({
                    where: { warehouseId: doRecord.warehouseId }
                })
            }

            // Deduct from old lot received & on-hand
            await tx.stockLot.update({
                where: { id: doLine.lotId },
                data: {
                    qtyReceived: { decrement: qtyToSwap },
                }
            })

            // Create separate quarantined lot record
            await tx.stockLot.create({
                data: {
                    lotNo: qLotNo,
                    productId: doLine.productId,
                    locationId: qLocation?.id ?? doLine.locationId,
                    ownerEntityId: doLine.lot.ownerEntityId,
                    qtyReceived: qtyToSwap,
                    qtyAvailable: 0,
                    unitLandedCost: doLine.lot.unitLandedCost,
                    vintage: doLine.lot.vintage,
                    status: 'QUARANTINE',
                    receivedDate: now,
                }
            })

            // 2. Allocate from new lot
            await tx.stockLot.update({
                where: { id: newLot.id },
                data: {
                    qtyAvailable: { decrement: qtyToSwap },
                }
            })

            // 3. Update DO line to point to new lot & location
            if (qtyToSwap === pickedQty) {
                await tx.deliveryOrderLine.update({
                    where: { id: doLineId },
                    data: {
                        lotId: newLot.id,
                        locationId: newLot.locationId,
                    }
                })
            } else {
                await tx.deliveryOrderLine.update({
                    where: { id: doLineId },
                    data: {
                        qtyPicked: pickedQty - qtyToSwap,
                    }
                })
                await tx.deliveryOrderLine.create({
                    data: {
                        doId,
                        productId: doLine.productId,
                        lotId: newLot.id,
                        locationId: newLot.locationId,
                        qtyPicked: qtyToSwap,
                        qtyShipped: 0,
                    }
                })
            }

            // 4. Audit log
            logAudit({
                userId: reporterId,
                action: 'UPDATE',
                entityType: 'DeliveryOrder',
                entityId: doId,
                description: `Đổi lô nhặt hàng DO ${doRecord.doNo}: Đổi ${qtyToSwap} chai từ lô cũ ${doLine.lot.lotNo} sang lô mới ${newLot.lotNo}. Lý do: ${reason}. Đã chuyển ${qtyToSwap} chai lỗi sang lô cách ly ${qLotNo}.`
            })
        })

        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// STOCK TRANSFER — Internal transfer between locations
// ═══════════════════════════════════════════════════

export async function transferStock(input: {
    lotId: string
    fromLocationId: string
    toLocationId: string
    qty: number
}): Promise<{ success: boolean; error?: string }> {
    try {
        await prisma.$transaction(async (tx) => {
            const lot = await tx.stockLot.findUnique({ where: { id: input.lotId } })
            if (!lot) throw new Error('Lot không tồn tại')
            if (Number(lot.qtyAvailable) < input.qty) {
                throw new Error(`Không đủ tồn (available: ${lot.qtyAvailable}, requested: ${input.qty})`)
            }

            // Reduce from source lot
            const updated = await tx.stockLot.updateMany({
                where: {
                    id: input.lotId,
                    qtyAvailable: { gte: input.qty },
                },
                data: { qtyAvailable: { decrement: input.qty } },
            })
            if (updated.count === 0) {
                throw new Error('Không đủ tồn kho khả dụng để thực hiện chuyển kho hoặc lot không tồn tại')
            }

            // Create new lot at destination (or update existing)
            const existingLot = await tx.stockLot.findFirst({
                where: {
                    productId: lot.productId,
                    locationId: input.toLocationId,
                    status: 'AVAILABLE',
                },
            })

            if (existingLot) {
                await tx.stockLot.update({
                    where: { id: existingLot.id },
                    data: {
                        qtyAvailable: { increment: input.qty },
                    },
                })
            } else {
                const existingTrfLots = await tx.stockLot.findMany({
                    where: { lotNo: { startsWith: 'TRF-' } },
                    select: { lotNo: true },
                })
                const existingLotNos = new Set(existingTrfLots.map((l) => l.lotNo))
                let maxTrfSeq = 0
                for (const l of existingTrfLots) {
                    const match = l.lotNo.match(/TRF-(\d+)/)
                    if (match) {
                        const parsed = parseInt(match[1], 10)
                        if (!isNaN(parsed) && parsed > maxTrfSeq) {
                            maxTrfSeq = parsed
                        }
                    }
                }
                let currentTrfSeq = maxTrfSeq
                let lotNo = ''
                do {
                    currentTrfSeq++
                    lotNo = `TRF-${String(currentTrfSeq).padStart(6, '0')}`
                } while (existingLotNos.has(lotNo))

                await tx.stockLot.create({
                    data: {
                        lotNo,
                        ownerEntityId: lot.ownerEntityId,
                        productId: lot.productId,
                        locationId: input.toLocationId,
                        shipmentId: lot.shipmentId,
                        qtyReceived: input.qty,
                        qtyAvailable: input.qty,
                        unitLandedCost: lot.unitLandedCost,
                        receivedDate: new Date(),
                        vintage: lot.vintage ?? null,
                        status: 'AVAILABLE',
                    },
                })
            }
        })

        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// CYCLE COUNT — Stock count sessions
// ═══════════════════════════════════════════════════

export async function getStockCountSessions(warehouseId?: string) {
    const where: any = {}
    if (warehouseId) where.warehouseId = warehouseId

    const raw = await prisma.stockCountSession.findMany({
        where,
        include: { _count: { select: { lines: true } } },
        orderBy: { createdAt: 'desc' },
        take: 50,
    })
    return serialize(raw)
}

export async function createStockCountSession(input: {
    warehouseId: string
    zone?: string
    type: 'FULL' | 'FULL_PHYSICAL' | 'CYCLE' | 'SPOT' | string
}): Promise<{ success: boolean; sessionId?: string; error?: string }> {
    try {
        // Safe mapping for Prisma CountType enum
        let countType: any = 'CYCLE'
        if (input.type === 'FULL' || input.type === 'FULL_PHYSICAL') {
            countType = 'FULL_PHYSICAL'
        } else if (input.type === 'SPOT') {
            countType = 'SPOT'
        } else if (input.type === 'CYCLE') {
            countType = 'CYCLE'
        }

        // Get all stock lots for this warehouse/zone
        const locationFilter: any = { warehouse: { id: input.warehouseId } }
        if (input.zone) locationFilter.zone = input.zone

        const locations = await prisma.location.findMany({
            where: locationFilter,
            select: {
                id: true,
                locationCode: true,
                stockLots: {
                    where: { status: 'AVAILABLE', qtyAvailable: { gt: 0 } },
                    select: { productId: true, qtyAvailable: true },
                },
            },
        })

        const session = await prisma.stockCountSession.create({
            data: {
                warehouseId: input.warehouseId,
                zone: input.zone,
                type: countType,
                status: 'DRAFT',
                lines: {
                    create: locations.flatMap(loc =>
                        loc.stockLots.map(lot => ({
                            productId: lot.productId,
                            locationCode: loc.locationCode,
                            qtySystem: lot.qtyAvailable,
                        }))
                    ),
                },
            },
        })

        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        return { success: true, sessionId: session.id }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

export async function recordCountLine(
    lineId: string,
    qtyActual: number
): Promise<{ success: boolean; error?: string }> {
    try {
        const line = await prisma.stockCountLine.findUnique({
            where: { id: lineId },
            include: { session: { select: { status: true } } }
        })
        if (!line) return { success: false, error: 'Dòng kiểm kê không tồn tại' }

        const sessStatus = (line.session?.status as string) || ''
        if (sessStatus === 'DRAFT') {
            return { success: false, error: 'Phiên kiểm kê đang ở trạng thái Nháp (DRAFT). Vui lòng bấm "Bắt Đầu Kiểm Kê" để kích hoạt đếm số lượng.' }
        }
        if (sessStatus === 'APPROVED') {
            return { success: false, error: 'Phiên kiểm kê này đã được duyệt. Không thể chỉnh sửa số lượng nữa.' }
        }
        if (sessStatus === 'CANCELLED') {
            return { success: false, error: 'Phiên kiểm kê đã bị hủy.' }
        }

        const variance = qtyActual - Number(line.qtySystem)

        await prisma.stockCountLine.update({
            where: { id: lineId },
            data: { qtyActual, variance, countedAt: new Date() },
        })

        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

export async function completeStockCount(
    sessionId: string
): Promise<{ success: boolean; error?: string }> {
    try {
        await prisma.stockCountSession.update({
            where: { id: sessionId },
            data: {
                status: 'COMPLETED',
                completedAt: new Date(),
            },
        })

        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// FIFO — Auto select oldest lot for picking
// ═══════════════════════════════════════════════════

export async function pickByFIFO(input: {
    productId: string
    qtyNeeded: number
    warehouseId?: string
}): Promise<{ success: boolean; picks?: { lotId: string; lotNo: string; locationCode: string; qty: number }[]; error?: string }> {
    try {
        const where: any = {
            productId: input.productId,
            status: 'AVAILABLE',
            qtyAvailable: { gt: 0 },
        }
        if (input.warehouseId) {
            where.location = { warehouseId: input.warehouseId }
        }

        // FIFO: oldest receivedDate first
        const lots = await prisma.stockLot.findMany({
            where,
            include: { location: { select: { locationCode: true } } },
            orderBy: { receivedDate: 'asc' },
        })

        let remaining = input.qtyNeeded
        const picks: { lotId: string; lotNo: string; locationCode: string; qty: number }[] = []

        for (const lot of lots) {
            if (remaining <= 0) break
            const available = Number(lot.qtyAvailable)
            const pick = Math.min(available, remaining)
            picks.push({
                lotId: lot.id,
                lotNo: lot.lotNo,
                locationCode: lot.location.locationCode,
                qty: pick,
            })
            remaining -= pick
        }

        if (remaining > 0) {
            return { success: false, error: `Thiếu ${remaining} chai (tổng tồn không đủ)` }
        }

        return { success: true, picks }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// QUARANTINE — Quản lý hàng cách ly
// ═══════════════════════════════════════════════════

export async function moveToQuarantine(input: {
    lotId: string
    qty: number
    reason: string
}): Promise<{ success: boolean; error?: string }> {
    try {
        await prisma.$transaction(async (tx) => {
            const lot = await tx.stockLot.findUnique({ where: { id: input.lotId } })
            if (!lot) throw new Error('Lot không tồn tại')
            if (Number(lot.qtyAvailable) < input.qty) {
                throw new Error(`Không đủ tồn (available: ${lot.qtyAvailable})`)
            }

            // Reduce available qty
            if (input.qty >= Number(lot.qtyAvailable)) {
                // Move entire lot to quarantine
                const updated = await tx.stockLot.updateMany({
                    where: { id: input.lotId, qtyAvailable: lot.qtyAvailable },
                    data: { status: 'QUARANTINE', qtyAvailable: 0 },
                })
                if (updated.count === 0) {
                    throw new Error('Cập nhật thất bại do có giao dịch đồng thời, vui lòng thử lại.')
                }
            } else {
                const updated = await tx.stockLot.updateMany({
                    where: { id: input.lotId, qtyAvailable: { gte: input.qty } },
                    data: { qtyAvailable: { decrement: input.qty } },
                })
                if (updated.count === 0) {
                    throw new Error('Cập nhật thất bại do có giao dịch đồng thời, vui lòng thử lại.')
                }
            }

            // Create quarantine lot with atomic numbering
            const lastQrtLot = await tx.stockLot.findFirst({
                where: { lotNo: { startsWith: 'QRT-' } },
                orderBy: { lotNo: 'desc' },
                select: { lotNo: true },
            })
            let nextQrtSeq = 1
            if (lastQrtLot) {
                const parts = lastQrtLot.lotNo.split('-')
                const parsed = parseInt(parts[parts.length - 1], 10)
                if (!isNaN(parsed)) nextQrtSeq = parsed + 1
            }
            const lotNo = `QRT-${String(nextQrtSeq).padStart(6, '0')}`

            await tx.stockLot.create({
                data: {
                    lotNo,
                    ownerEntityId: lot.ownerEntityId,
                    productId: lot.productId,
                    locationId: lot.locationId,
                    shipmentId: lot.shipmentId,
                    qtyReceived: input.qty,
                    qtyAvailable: input.qty,
                    unitLandedCost: lot.unitLandedCost,
                    receivedDate: new Date(),
                    vintage: lot.vintage ?? null,
                    status: 'QUARANTINE',
                },
            })
        })

        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

export async function getQuarantinedLots() {
    const raw = await prisma.stockLot.findMany({
        where: { status: 'QUARANTINE', qtyAvailable: { gt: 0 } },
        include: {
            product: { select: { skuCode: true, productName: true } },
            location: { select: { locationCode: true, warehouse: { select: { name: true } } } },
        },
        orderBy: { receivedDate: 'desc' },
    })
    return serialize(raw)
}

export async function releaseFromQuarantine(
    lotId: string,
    action: 'RESTORE' | 'WRITE_OFF'
): Promise<{ success: boolean; error?: string; needsApproval?: boolean }> {
    try {
        const lot = await prisma.stockLot.findUnique({
            where: { id: lotId },
            include: { product: { select: { skuCode: true, productName: true } } },
        })
        if (!lot || lot.status !== 'QUARANTINE') {
            return { success: false, error: 'Lot không ở trạng thái Quarantine' }
        }

        if (action === 'RESTORE') {
            await prisma.stockLot.update({
                where: { id: lotId },
                data: { status: 'AVAILABLE' },
            })
        } else {
            // WRITE_OFF — check if high-value needs approval
            const writeOffQty = Number(lot.qtyAvailable)
            const writeOffValue = writeOffQty * Number(lot.unitLandedCost)
            const WRITE_OFF_THRESHOLD = 10_000_000 // 10M VND

            if (writeOffValue > WRITE_OFF_THRESHOLD) {
                try {
                    const { submitForApproval } = await import('@/lib/approval')
                    await submitForApproval({
                        docType: 'WRITE_OFF',
                        docId: lotId,
                        requestedBy: 'system',
                        docValue: writeOffValue,
                    })
                    return { success: true, needsApproval: true }
                } catch {
                    // If approval engine fails, proceed with direct write-off
                }
            }

            await prisma.stockLot.update({
                where: { id: lotId },
                data: { status: 'CONSUMED', qtyAvailable: 0 },
            })

            // Auto journal entry: DR 811 / CR 156
            if (writeOffQty > 0) {
                const { generateWriteOffJournal } = await import('../finance/actions')
                generateWriteOffJournal(lotId, writeOffQty, 'Quarantine write-off', 'system').catch(() => { })
            }
        }

        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        revalidatePath('/dashboard/finance')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// WRITE-OFF — Ghi nhận hao hụt / bể vỡ
// ═══════════════════════════════════════════════════

export async function writeOffStock(input: {
    lotId: string
    qty: number
    reason: string
}): Promise<{ success: boolean; error?: string }> {
    try {
        await requireAuth()
        const lot = await prisma.stockLot.findUnique({ where: { id: input.lotId } })
        if (!lot) return { success: false, error: 'Lot không tồn tại' }
        if (Number(lot.qtyAvailable) < input.qty) {
            return { success: false, error: `Không đủ tồn (available: ${lot.qtyAvailable})` }
        }

        const newAvailable = Number(lot.qtyAvailable) - input.qty
        await prisma.stockLot.update({
            where: { id: input.lotId },
            data: {
                qtyAvailable: newAvailable,
                status: newAvailable === 0 ? 'CONSUMED' : 'AVAILABLE',
            },
        })

        // Auto journal entry: DR 811 (Chi phí khác) / CR 156 (Hàng tồn kho)
        const { generateWriteOffJournal } = await import('../finance/actions')
        generateWriteOffJournal(input.lotId, input.qty, input.reason, 'system').catch(() => { })

        const user = await getCurrentUser()
        if (user?.id) {
            logAudit({
                userId: user.id,
                action: 'UPDATE',
                entityType: 'StockLot',
                entityId: input.lotId,
                description: `Xuất hủy ${input.qty} chai (Lô: ${lot.lotNo}). Lý do: ${input.reason}`,
            })
        }

        revalidateCache('wms')
        revalidateCache('nxt')
        revalidatePath('/dashboard/warehouse')
        revalidatePath('/dashboard/finance')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// STOCK ADJUSTMENT — From cycle count variance
// ═══════════════════════════════════════════════════

export async function adjustStockFromCount(
    sessionId: string
): Promise<{ success: boolean; adjustedLines?: number; error?: string }> {
    try {
        const result = await prisma.$transaction(async (tx) => {
            const session = await tx.stockCountSession.findUnique({
                where: { id: sessionId },
                include: { lines: true },
            })
            if (!session) throw new Error('Session không tồn tại')
            if (session.status !== 'COMPLETED') {
                throw new Error('Phải hoàn tất kiểm kê trước khi điều chỉnh')
            }

            let adjustedLines = 0

            for (const line of session.lines) {
                if (line.variance === null || Number(line.variance) === 0) continue

                // Find matching lot by product + location
                const lots = await tx.stockLot.findMany({
                    where: {
                        productId: line.productId,
                        location: { locationCode: line.locationCode },
                        status: 'AVAILABLE',
                        qtyAvailable: { gt: 0 },
                    },
                    orderBy: { receivedDate: 'asc' },
                })

                if (lots.length === 0) continue

                const variance = Number(line.variance)
                if (variance < 0) {
                    // Negative variance — reduce stock (shortage)
                    let remaining = Math.abs(variance)
                    for (const lot of lots) {
                        if (remaining <= 0) break
                        const available = Number(lot.qtyAvailable)
                        const reduce = Math.min(available, remaining)
                        const updated = await tx.stockLot.updateMany({
                            where: { id: lot.id, qtyAvailable: { gte: reduce } },
                            data: { qtyAvailable: { decrement: reduce } },
                        })
                        if (updated.count === 0) {
                            throw new Error(`Không đủ tồn kho khả dụng trên lô ${lot.lotNo} để thực hiện điều chỉnh`)
                        }
                        remaining -= reduce
                    }
                    if (remaining > 0) {
                        throw new Error(`Tồn kho khả dụng tại vị trí ${line.locationCode} không đủ để trừ giảm hao hụt kiểm kê (thiếu ${remaining} chai)`)
                    }
                } else {
                    // Positive variance — increase oldest lot
                    await tx.stockLot.update({
                        where: { id: lots[0].id },
                        data: { qtyAvailable: { increment: variance } },
                    })
                }
                adjustedLines++
            }

            // Mark session as adjusted
            await tx.stockCountSession.update({
                where: { id: sessionId },
                data: { status: 'COMPLETED' },
            })

            return adjustedLines
        })

        revalidateCache('wms')
        revalidateCache('nxt')
        revalidatePath('/dashboard/warehouse')
        return { success: true, adjustedLines: result }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ═══════════════════════════════════════════════════
// ENHANCED WMS STATS
// ═══════════════════════════════════════════════════

export async function getWMSFullStats() {
    const [
        warehouseCount,
        locationCount,
        stockLots,
        quarantinedCount,
        lowStockProducts,
        recentGRs,
        recentDOs,
    ] = await Promise.all([
        prisma.warehouse.count(),
        prisma.location.count(),

        prisma.stockLot.findMany({
            where: { status: 'AVAILABLE', qtyAvailable: { gt: 0 } },
            select: { productId: true, qtyAvailable: true, unitLandedCost: true },
        }),

        prisma.stockLot.count({
            where: { status: 'QUARANTINE', qtyAvailable: { gt: 0 } },
        }),

        // Products with less than 12 bottles available
        prisma.stockLot.groupBy({
            by: ['productId'],
            where: { status: 'AVAILABLE', qtyAvailable: { gt: 0 } },
            _sum: { qtyAvailable: true },
            having: { qtyAvailable: { _sum: { lt: 12 } } },
        }),

        prisma.goodsReceipt.count({
            where: { createdAt: { gte: new Date(Date.now() - 7 * 86400000) } },
        }),

        prisma.deliveryOrder.count({
            where: { createdAt: { gte: new Date(Date.now() - 7 * 86400000) } },
        }),
    ])

    const totalQty = stockLots.reduce((s, l) => s + Number(l.qtyAvailable), 0)
    const totalValue = stockLots.reduce(
        (s, l) => s + Number(l.qtyAvailable) * Number(l.unitLandedCost), 0
    )

    return {
        warehouseCount,
        locationCount,
        totalQty,
        totalValue,
        distinctSKUs: new Set(stockLots.map(l => l.productId)).size,
        quarantinedLots: quarantinedCount,
        lowStockAlerts: lowStockProducts.length,
        recentGRsThisWeek: recentGRs,
        recentDOsThisWeek: recentDOs,
    }
}

// ═══════════════════════════════════════════════════
// #25 — MOBILE SCANNER (PWA Backend)
// ═══════════════════════════════════════════════════

export type ScanResult = {
    found: boolean
    type: 'PRODUCT' | 'LOT' | 'LOCATION' | 'UNKNOWN'
    product?: {
        id: string
        skuCode: string
        productName: string
        wineType: string
        country: string
    }
    stock?: {
        totalAvailable: number
        totalValue: number
        lots: { lotNo: string; location: string; qty: number; receivedDate: Date }[]
    }
    location?: {
        id: string
        locationCode: string
        zone: string
        warehouseName: string
        stockCount: number
    }
}

export async function scanBarcode(code: string): Promise<ScanResult> {
    const trimmed = code.trim()

    // 1. Try product lookup by SKU
    const product = await prisma.product.findFirst({
        where: {
            OR: [
                { skuCode: trimmed },
                { skuCode: { contains: trimmed, mode: 'insensitive' } },
            ],
            deletedAt: null,
        },
        select: {
            id: true, skuCode: true, productName: true, wineType: true,
            country: true,
        },
    })

    if (product) {
        const lots = await prisma.stockLot.findMany({
            where: { productId: product.id, status: 'AVAILABLE', qtyAvailable: { gt: 0 } },
            include: { location: { select: { locationCode: true } } },
            orderBy: { receivedDate: 'asc' },
        })
        const totalAvailable = lots.reduce((s, l) => s + Number(l.qtyAvailable), 0)
        const totalValue = lots.reduce((s, l) => s + Number(l.qtyAvailable) * Number(l.unitLandedCost), 0)

        return {
            found: true,
            type: 'PRODUCT',
            product: { ...product, wineType: product.wineType ?? 'OTHER', country: product.country ?? '' },
            stock: {
                totalAvailable,
                totalValue,
                lots: lots.map(l => ({
                    lotNo: l.lotNo,
                    location: l.location.locationCode,
                    qty: Number(l.qtyAvailable),
                    receivedDate: l.receivedDate,
                })),
            },
        }
    }

    // 2. Try lot lookup
    const lot = await prisma.stockLot.findFirst({
        where: { lotNo: trimmed },
        include: {
            product: { select: { id: true, skuCode: true, productName: true, wineType: true, country: true } },
            location: { select: { locationCode: true } },
        },
    })

    if (lot) {
        return {
            found: true,
            type: 'LOT',
            product: { ...lot.product, wineType: lot.product.wineType ?? 'OTHER', country: lot.product.country ?? '' },
            stock: {
                totalAvailable: Number(lot.qtyAvailable),
                totalValue: Number(lot.qtyAvailable) * Number(lot.unitLandedCost),
                lots: [{
                    lotNo: lot.lotNo,
                    location: lot.location.locationCode,
                    qty: Number(lot.qtyAvailable),
                    receivedDate: lot.receivedDate,
                }],
            },
        }
    }

    // 3. Try location lookup
    const location = await prisma.location.findFirst({
        where: { locationCode: trimmed },
        include: {
            warehouse: { select: { name: true } },
            stockLots: { where: { status: 'AVAILABLE', qtyAvailable: { gt: 0 } }, select: { id: true } },
        },
    })

    if (location) {
        return {
            found: true,
            type: 'LOCATION',
            location: {
                id: location.id,
                locationCode: location.locationCode,
                zone: location.zone,
                warehouseName: location.warehouse.name,
                stockCount: location.stockLots.length,
            },
        }
    }

    return { found: false, type: 'UNKNOWN' }
}

export async function quickStockCheck(productId: string) {
    const lots = await prisma.stockLot.findMany({
        where: { productId, status: 'AVAILABLE', qtyAvailable: { gt: 0 } },
        include: { location: { include: { warehouse: { select: { name: true } } } } },
        orderBy: { receivedDate: 'asc' },
    })

    return {
        totalAvailable: lots.reduce((s, l) => s + Number(l.qtyAvailable), 0),
        locations: lots.map(l => ({
            lotNo: l.lotNo,
            warehouse: l.location.warehouse.name,
            location: l.location.locationCode,
            zone: l.location.zone,
            qty: Number(l.qtyAvailable),
            daysInStock: Math.floor((Date.now() - l.receivedDate.getTime()) / 86400000),
        })),
    }
}

// ═══════════════════════════════════════════════════
// GR VARIANCE REPORT — PO Ordered vs Actual Received
// ═══════════════════════════════════════════════════

export type GRVarianceRow = {
    grId: string
    grNo: string
    poNo: string
    supplierName: string
    warehouseName: string
    receivedDate: Date
    lines: {
        productId: string
        skuCode: string
        productName: string
        qtyOrdered: number
        qtyReceived: number
        variance: number
        variancePct: number
        status: 'OK' | 'SHORT' | 'SURPLUS'
    }[]
    totalOrdered: number
    totalReceived: number
    totalVariance: number
    hasIssues: boolean
}

export async function getGRVarianceReport(filters: {
    warehouseId?: string
    dateFrom?: string
    dateTo?: string
} = {}): Promise<{ success: boolean; rows?: GRVarianceRow[]; error?: string }> {
    try {
        const where: any = { status: 'CONFIRMED' }
        if (filters.warehouseId) where.warehouseId = filters.warehouseId
        if (filters.dateFrom || filters.dateTo) {
            where.createdAt = {}
            if (filters.dateFrom) where.createdAt.gte = new Date(filters.dateFrom)
            if (filters.dateTo) where.createdAt.lte = new Date(filters.dateTo)
        }

        const grs = await prisma.goodsReceipt.findMany({
            where,
            include: {
                po: {
                    select: {
                        poNo: true,
                        supplier: { select: { name: true } },
                        lines: { select: { productId: true, qtyOrdered: true } },
                    },
                },
                warehouse: { select: { name: true } },
                lines: {
                    include: { product: { select: { skuCode: true, productName: true } } },
                },
            },
            orderBy: { createdAt: 'desc' },
            take: 100,
        })

        const rows: GRVarianceRow[] = grs.map(gr => {
            // Build PO ordered map: productId → total ordered
            const orderedMap: Record<string, number> = {}
            for (const poLine of gr.po.lines) {
                orderedMap[poLine.productId] = (orderedMap[poLine.productId] ?? 0) + Number(poLine.qtyOrdered)
            }

            // Build GR lines with variance
            const allProductIds = new Set([...Object.keys(orderedMap), ...gr.lines.map(l => l.productId)])
            const lines: GRVarianceRow['lines'] = []
            let totalOrdered = 0
            let totalReceived = 0
            let hasIssues = false

            for (const pid of allProductIds) {
                const grLine = gr.lines.find(l => l.productId === pid)
                const qtyOrdered = orderedMap[pid] ?? 0
                const qtyReceived = grLine ? Number(grLine.qtyReceived) : 0
                const variance = qtyReceived - qtyOrdered
                const variancePct = qtyOrdered > 0 ? (variance / qtyOrdered) * 100 : 0
                const status = variance === 0 ? 'OK' : variance < 0 ? 'SHORT' : 'SURPLUS'

                if (status !== 'OK') hasIssues = true
                totalOrdered += qtyOrdered
                totalReceived += qtyReceived

                lines.push({
                    productId: pid,
                    skuCode: grLine?.product.skuCode ?? '—',
                    productName: grLine?.product.productName ?? '—',
                    qtyOrdered,
                    qtyReceived,
                    variance,
                    variancePct: Math.round(variancePct * 10) / 10,
                    status,
                })
            }

            return {
                grId: gr.id,
                grNo: gr.grNo,
                poNo: gr.po.poNo,
                supplierName: gr.po.supplier.name,
                warehouseName: gr.warehouse.name,
                receivedDate: gr.createdAt,
                lines: lines.sort((a, b) => Math.abs(b.variance) - Math.abs(a.variance)),
                totalOrdered,
                totalReceived,
                totalVariance: totalReceived - totalOrdered,
                hasIssues,
            }
        })

        return { success: true, rows }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── GR Detail (view lines + variance) ──────────────
export async function getGRDetail(grId: string) {
    const gr = await prisma.goodsReceipt.findUnique({
        where: { id: grId },
        include: {
            po: {
                select: {
                    poNo: true,
                    supplier: { select: { name: true } },
                    lines: { select: { productId: true, uom: true } }
                }
            },
            warehouse: { select: { name: true } },
            confirmer: { select: { name: true } },
            lines: {
                include: {
                    product: { select: { productName: true, skuCode: true, unitsPerCase: true } },
                    lot: { select: { lotNo: true, vintage: true, location: { select: { locationCode: true } } } },
                },
            },
        },
    })
    if (!gr) return null
    return {
        id: gr.id,
        grNo: gr.grNo,
        poNo: gr.po.poNo,
        supplierName: gr.po.supplier.name,
        warehouseName: gr.warehouse.name,
        status: gr.status,
        confirmedBy: gr.confirmer?.name ?? null,
        confirmedAt: gr.confirmedAt,
        createdAt: gr.createdAt,
        lines: gr.lines.map(l => {
            const poLine = gr.po?.lines?.find(pol => pol.productId === l.productId)
            const u = resolveUnitsPerCase(poLine?.uom, l.product.unitsPerCase)

            const qtyExp = Number(l.qtyExpected)
            const qtyRec = Number(l.qtyReceived)
            const diff = Number(l.variance)
            return {
                id: l.id,
                productName: l.product.productName,
                skuCode: l.product.skuCode,
                unitsPerCase: u,
                vintage: l.lot?.vintage ?? null,
                lotNo: l.lot?.lotNo ?? '—',
                locationCode: l.lot?.location?.locationCode ?? '—',
                qtyExpected: qtyExp,
                casesExpected: Math.round((qtyExp / u) * 10) / 10,
                qtyReceived: qtyRec,
                casesReceived: Math.round((qtyRec / u) * 10) / 10,
                variance: diff,
                casesVariance: Math.round((diff / u) * 10) / 10,
            }
        }),
    }
}

// ─── DO Detail (view lines + lots picked) ─────────────
export async function getDODetail(doId: string) {
    const d = await prisma.deliveryOrder.findUnique({
        where: { id: doId },
        include: {
            so: {
                select: {
                    soNo: true,
                    shippingAddress: true,
                    customer: {
                        select: {
                            name: true,
                            receiverName: true,
                            receiverPhone: true,
                            purchasingPhone: true,
                            deliveryNotes: true,
                            contacts: { select: { phone: true, isPrimary: true } },
                        }
                    }
                }
            },
            warehouse: { select: { name: true } },
            lines: {
                include: {
                    product: { select: { productName: true, skuCode: true } },
                    lot: { select: { lotNo: true, vintage: true } },
                    location: { select: { locationCode: true } },
                },
            },
        },
    })
    if (!d) return null
    const cust = d.so.customer
    const customerPhone = cust.receiverPhone || cust.purchasingPhone || cust.contacts?.find(c => c.isPrimary)?.phone || cust.contacts?.[0]?.phone || null
    const receiverName = cust.receiverName || cust.name
    const addr = d.so.shippingAddress
    const shippingAddress = addr ? [addr.address, addr.ward, addr.district, addr.city].filter(Boolean).join(', ') : null

    return {
        id: d.id,
        doNo: d.doNo,
        soNo: d.so.soNo,
        warehouseId: d.warehouseId,
        customerName: cust.name,
        customerPhone,
        receiverName,
        shippingAddress,
        deliveryNotes: cust.deliveryNotes || null,
        warehouseName: d.warehouse.name,
        status: d.status,
        createdAt: d.createdAt,
        lines: d.lines.map(l => ({
            id: l.id,
            productId: l.productId,
            lotId: l.lotId,
            productName: l.product.productName,
            skuCode: l.product.skuCode,
            vintage: l.lot.vintage,
            lotNo: l.lot.lotNo,
            locationCode: l.location.locationCode,
            qtyPicked: Number(l.qtyPicked),
            qtyShipped: Number(l.qtyShipped),
        })),
    }
}

// ─── Edit Warehouse ─────────────────────────────────
export async function editWarehouse(id: string, input: { 
    name?: string; 
    address?: string;
    legalEntityId?: string | null;
    allowSales?: boolean;
    allowTransfer?: boolean;
    isDefault?: boolean;
}) {
    try {
        await requireAuth()
        if (input.isDefault && input.legalEntityId) {
            // Unset previous default warehouse for this legal entity
            await prisma.warehouse.updateMany({
                where: { legalEntityId: input.legalEntityId },
                data: { isDefault: false }
            })
        }
        await prisma.warehouse.update({ where: { id }, data: input })
        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── Delete Warehouse ───────────────────────────────
export async function deleteWarehouse(id: string) {
    try {
        await requireAuth()
        const locCount = await prisma.location.count({ where: { warehouseId: id } })
        if (locCount > 0) return { success: false, error: 'Kho còn locations, không thể xóa. Hãy xóa hết locations trước.' }
        await prisma.warehouse.delete({ where: { id } })
        revalidateCache('wms')
        revalidatePath('/dashboard/warehouse')
        return { success: true }
    } catch (err: any) {
        return { success: false, error: err.message }
    }
}

// ─── Real-time WMS Alert: Get Latest Pending Delivery Order / Confirmed SO ─────
export async function getLatestPendingDO(warehouseId?: string) {
    try {
        const where: any = { status: 'DRAFT' }
        if (warehouseId) where.warehouseId = warehouseId

        const count = await prisma.deliveryOrder.count({ where })
        const latestDO = await prisma.deliveryOrder.findFirst({
            where,
            select: {
                id: true,
                doNo: true,
                createdAt: true,
                warehouse: { select: { name: true } },
                so: { select: { soNo: true, customer: { select: { name: true } } } },
                _count: { select: { lines: true } },
            },
            orderBy: { createdAt: 'desc' },
        })

        const latestSO = await prisma.salesOrder.findFirst({
            where: { status: 'CONFIRMED' },
            select: {
                id: true,
                soNo: true,
                updatedAt: true,
                customer: { select: { name: true } },
                _count: { select: { lines: true } },
            },
            orderBy: { updatedAt: 'desc' },
        })

        let latest: any = null
        if (latestDO && latestSO) {
            if (new Date(latestDO.createdAt).getTime() >= new Date(latestSO.updatedAt).getTime()) {
                latest = {
                    id: latestDO.id,
                    doNo: latestDO.doNo,
                    soNo: latestDO.so?.soNo ?? '—',
                    customerName: latestDO.so?.customer?.name ?? '—',
                    warehouseName: latestDO.warehouse?.name ?? '—',
                    lineCount: latestDO._count.lines,
                    createdAt: latestDO.createdAt,
                }
            } else {
                latest = {
                    id: `so-${latestSO.id}`,
                    doNo: latestSO.soNo,
                    soNo: latestSO.soNo,
                    customerName: latestSO.customer?.name ?? '—',
                    warehouseName: 'Kho Hàng',
                    lineCount: latestSO._count.lines,
                    createdAt: latestSO.updatedAt,
                }
            }
        } else if (latestDO) {
            latest = {
                id: latestDO.id,
                doNo: latestDO.doNo,
                soNo: latestDO.so?.soNo ?? '—',
                customerName: latestDO.so?.customer?.name ?? '—',
                warehouseName: latestDO.warehouse?.name ?? '—',
                lineCount: latestDO._count.lines,
                createdAt: latestDO.createdAt,
            }
        } else if (latestSO) {
            latest = {
                id: `so-${latestSO.id}`,
                doNo: latestSO.soNo,
                soNo: latestSO.soNo,
                customerName: latestSO.customer?.name ?? '—',
                warehouseName: 'Kho Hàng',
                lineCount: latestSO._count.lines,
                createdAt: latestSO.updatedAt,
            }
        }

        return {
            count: count + (latestSO ? 1 : 0),
            latest,
        }
    } catch (err: any) {
        console.error('getLatestPendingDO error:', err)
        return { count: 0, latest: null }
    }
}

// ── Export Goods Receipts to Excel ─────────────────
export async function exportGoodsReceiptsExcel(filters: {
    warehouseId?: string
    status?: string
    dateFrom?: string
    dateTo?: string
} = {}): Promise<{ base64: string; filename: string }> {
    const where: any = {}
    if (filters.warehouseId) where.warehouseId = filters.warehouseId
    if (filters.status) where.status = filters.status
    if (filters.dateFrom || filters.dateTo) {
        where.createdAt = {}
        if (filters.dateFrom) where.createdAt.gte = new Date(filters.dateFrom)
        if (filters.dateTo) {
            const to = new Date(filters.dateTo)
            to.setHours(23, 59, 59, 999)
            where.createdAt.lte = to
        }
    }

    const grs = await prisma.goodsReceipt.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
            po: {
                select: {
                    poNo: true,
                    supplier: { select: { name: true, country: true } },
                    legalEntity: { select: { code: true } },
                },
            },
            warehouse: { select: { code: true, name: true } },
            confirmer: { select: { name: true } },
            lines: {
                include: {
                    product: { select: { skuCode: true, productName: true } },
                    lot: {
                        select: {
                            lotNo: true,
                            vintage: true,
                            location: { select: { locationCode: true, zone: true } },
                        },
                    },
                },
            },
        },
        take: 5000,
    })

    const XLSX = await import('xlsx')

    // Sheet 1: Chi Tiết Dòng Hàng Nhập Kho
    const lineItemData: any[] = []
    for (const gr of grs) {
        for (const l of gr.lines) {
            lineItemData.push({
                'Số Phiếu GR': gr.grNo,
                'Số Đơn PO': gr.po?.poNo || '',
                'Kho Nhận': gr.warehouse?.name || '',
                'Nhà Cung Cấp': gr.po?.supplier?.name || '',
                'Trạng Thái': gr.status === 'CONFIRMED' ? 'Đã Xác Nhận' : 'Nháp',
                'Mã SKU': l.product.skuCode,
                'Tên Sản Phẩm': l.product.productName,
                'Niên Vụ': l.lot?.vintage || '',
                'Mã Lô (Lot)': l.lot?.lotNo || '',
                'Vị Trí Kho': l.lot?.location?.locationCode || '',
                'Khu Vực': l.lot?.location?.zone || '',
                'SL Dự Kiến (PO)': Number(l.qtyExpected),
                'SL Thực Nhận': Number(l.qtyReceived),
                'Chênh Lệch': Number(l.variance),
                'Người Xác Nhận': gr.confirmer?.name || '',
                'Ngày Xác Nhận': gr.confirmedAt ? gr.confirmedAt.toISOString().split('T')[0] : '',
                'Ngày Tạo Phiếu': gr.createdAt.toISOString().split('T')[0],
            })
        }
    }

    // Sheet 2: Tổng Hợp Phiếu Nhập Kho
    const summaryData = grs.map(gr => ({
        'Số Phiếu GR': gr.grNo,
        'Số Đơn PO': gr.po?.poNo || '',
        'Kho Nhận': gr.warehouse?.name || '',
        'Nhà Cung Cấp': gr.po?.supplier?.name || '',
        'Trạng Thái': gr.status === 'CONFIRMED' ? 'Đã Xác Nhận' : 'Nháp',
        'Số Mặt Hàng (SKU)': gr.lines.length,
        'Tổng SL Dự Kiến': gr.lines.reduce((s, l) => s + Number(l.qtyExpected), 0),
        'Tổng SL Thực Nhận': gr.lines.reduce((s, l) => s + Number(l.qtyReceived), 0),
        'Tổng Chênh Lệch': gr.lines.reduce((s, l) => s + Number(l.variance), 0),
        'Người Xác Nhận': gr.confirmer?.name || '',
        'Ngày Xác Nhận': gr.confirmedAt ? gr.confirmedAt.toISOString().split('T')[0] : '',
        'Ngày Tạo Phiếu': gr.createdAt.toISOString().split('T')[0],
    }))

    const wb = XLSX.utils.book_new()
    const wsLine = XLSX.utils.json_to_sheet(lineItemData)
    const wsSum = XLSX.utils.json_to_sheet(summaryData)
    XLSX.utils.book_append_sheet(wb, wsLine, 'Chi Tiết Dòng Hàng GR')
    XLSX.utils.book_append_sheet(wb, wsSum, 'Tổng Hợp Phiếu Nhập Kho')

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
    const filename = `GoodsReceipts_Export_${new Date().toISOString().split('T')[0]}.xlsx`
    return { base64: buffer.toString('base64'), filename }
}

// ═══════════════════════════════════════════════════
// STOCK REPLENISHMENT & REBALANCE ALERTS
// ═══════════════════════════════════════════════════

export type ReplenishmentCategory = 'ALL' | 'INTRA_TA' | 'TO_SHOWROOM'

export type ReplenishmentSuggestionRow = {
    id: string
    productId: string
    skuCode: string
    productName: string
    country: string | null
    wineType: string | null
    vintage: number | null
    // Target warehouse (cần bổ sung)
    targetWarehouseId: string
    targetWarehouseName: string
    targetWarehouseCode: string
    targetStockAvailable: number
    // Source warehouse (kho nguồn đang có hàng)
    sourceWarehouseId: string
    sourceWarehouseName: string
    sourceWarehouseCode: string
    sourceStockAvailable: number
    // Calculation
    suggestedQty: number
    suggestedCases: number
    category: 'INTRA_TA' | 'TO_SHOWROOM'
    categoryLabel: string
    reason: string
}

export async function getReplenishmentSuggestions(params: {
    targetThreshold?: number
    sourceMinStock?: number
    category?: ReplenishmentCategory
    search?: string
    wineType?: string
} = {}): Promise<{
    suggestions: ReplenishmentSuggestionRow[]
    stats: {
        totalAlerts: number
        intraTaCount: number
        toShowroomCount: number
    }
}> {
    const targetThreshold = params.targetThreshold ?? 6
    const sourceMinStock = params.sourceMinStock ?? 12
    const categoryFilter = params.category ?? 'ALL'

    const [warehouses, lots] = await Promise.all([
        prisma.warehouse.findMany({
            select: { id: true, code: true, name: true, legalEntityId: true, legalEntity: { select: { code: true } } }
        }),
        prisma.stockLot.findMany({
            where: {
                status: { in: ['AVAILABLE', 'RESERVED'] },
            },
            include: {
                product: {
                    select: {
                        id: true,
                        skuCode: true,
                        productName: true,
                        country: true,
                        wineType: true,
                    }
                },
                location: {
                    select: { warehouseId: true }
                }
            }
        })
    ])

    const taGvmWh = warehouses.find(w => w.code === 'WH-TA-GVM' || w.name?.includes('tầng 2'))
    const taTtWh = warehouses.find(w => w.code === 'WH-TA-TT' || w.name?.includes('Thường Tín'))
    const lysSrWh = warehouses.find(w => w.code === 'WH-LYS-SR' || w.name?.includes('Showroom'))

    if (!taGvmWh || !taTtWh || !lysSrWh) {
        return { suggestions: [], stats: { totalAlerts: 0, intraTaCount: 0, toShowroomCount: 0 } }
    }

    // Aggregate stock by warehouse & product
    const stockMap = new Map<string, number>()
    const prodMap = new Map<string, {
        id: string
        skuCode: string
        productName: string
        country: string | null
        wineType: string | null
        vintage: number | null
    }>()

    for (const l of lots) {
        const key = `${l.location.warehouseId}_${l.productId}`
        stockMap.set(key, (stockMap.get(key) || 0) + Number(l.qtyAvailable))
        if (!prodMap.has(l.productId)) {
            prodMap.set(l.productId, {
                id: l.product.id,
                skuCode: l.product.skuCode,
                productName: l.product.productName,
                country: l.product.country,
                wineType: l.product.wineType,
                vintage: l.vintage,
            })
        }
    }

    const suggestions: ReplenishmentSuggestionRow[] = []

    for (const [prodId, prod] of prodMap.entries()) {
        if (params.wineType && prod.wineType !== params.wineType) continue
        if (params.search) {
            const q = params.search.toLowerCase()
            if (!prod.skuCode.toLowerCase().includes(q) && !prod.productName.toLowerCase().includes(q)) {
                continue
            }
        }

        const stockGvm = stockMap.get(`${taGvmWh.id}_${prodId}`) || 0
        const stockTt = stockMap.get(`${taTtWh.id}_${prodId}`) || 0
        const stockSr = stockMap.get(`${lysSrWh.id}_${prodId}`) || 0

        // 1. Luồng 1: Nội bộ Thắng Ân (Thường Tín → GVM Tầng 2)
        if (stockGvm <= targetThreshold && stockTt >= sourceMinStock) {
            const needed = Math.max(12, Math.ceil((24 - stockGvm) / 6) * 6)
            const transferQty = Math.min(needed, Math.floor(stockTt / 6) * 6 || stockTt)

            if (categoryFilter === 'ALL' || categoryFilter === 'INTRA_TA') {
                suggestions.push({
                    id: `${taGvmWh.id}_${taTtWh.id}_${prodId}`,
                    productId: prod.id,
                    skuCode: prod.skuCode,
                    productName: prod.productName,
                    country: prod.country,
                    wineType: prod.wineType,
                    vintage: prod.vintage,
                    targetWarehouseId: taGvmWh.id,
                    targetWarehouseName: taGvmWh.name,
                    targetWarehouseCode: taGvmWh.code,
                    targetStockAvailable: stockGvm,
                    sourceWarehouseId: taTtWh.id,
                    sourceWarehouseName: taTtWh.name,
                    sourceWarehouseCode: taTtWh.code,
                    sourceStockAvailable: stockTt,
                    suggestedQty: transferQty,
                    suggestedCases: Math.round(transferQty / 6) || 1,
                    category: 'INTRA_TA',
                    categoryLabel: 'Thường Tín → GVM Tầng 2',
                    reason: `Kho GVM còn ${stockGvm}c (≤ ${targetThreshold}c), Kho Thường Tín có sẵn ${stockTt}c`
                })
            }
        }

        // 2. Luồng 2: Cấp hàng Showroom (Thắng Ân → Showroom Lys)
        const showroomThreshold = Math.min(targetThreshold, 6)
        if (stockSr <= showroomThreshold && (stockGvm > 6 || stockTt > 6)) {
            const sourceWh = stockGvm >= stockTt ? taGvmWh : taTtWh
            const sourceStock = stockGvm >= stockTt ? stockGvm : stockTt
            const transferQty = Math.min(6, sourceStock)

            if (categoryFilter === 'ALL' || categoryFilter === 'TO_SHOWROOM') {
                suggestions.push({
                    id: `${lysSrWh.id}_${sourceWh.id}_${prodId}`,
                    productId: prod.id,
                    skuCode: prod.skuCode,
                    productName: prod.productName,
                    country: prod.country,
                    wineType: prod.wineType,
                    vintage: prod.vintage,
                    targetWarehouseId: lysSrWh.id,
                    targetWarehouseName: lysSrWh.name,
                    targetWarehouseCode: lysSrWh.code,
                    targetStockAvailable: stockSr,
                    sourceWarehouseId: sourceWh.id,
                    sourceWarehouseName: sourceWh.name,
                    sourceWarehouseCode: sourceWh.code,
                    sourceStockAvailable: sourceStock,
                    suggestedQty: transferQty,
                    suggestedCases: 1,
                    category: 'TO_SHOWROOM',
                    categoryLabel: `${sourceWh.code?.includes('TT') ? 'Thường Tín' : 'GVM'} → Showroom`,
                    reason: `Showroom còn ${stockSr}c (≤ ${showroomThreshold}c), ${sourceWh.name} có sẵn ${sourceStock}c`
                })
            }
        }
    }

    const intraTaCount = suggestions.filter(s => s.category === 'INTRA_TA').length
    const toShowroomCount = suggestions.filter(s => s.category === 'TO_SHOWROOM').length

    return {
        suggestions,
        stats: {
            totalAlerts: suggestions.length,
            intraTaCount,
            toShowroomCount,
        }
    }
}
