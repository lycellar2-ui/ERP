import { cache } from 'react'
import { headers } from 'next/headers'
import { unstable_rethrow } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase'
import { prisma } from '@/lib/db'
import { cached, revalidateCache } from '@/lib/cache'

export type SessionUser = {
    id: string
    email: string
    name: string
    status: string
    roles: string[]
    permissions: string[]
}

// ── Cached Prisma user lookup (shared across all requests for 5 min) ─────
// Supabase auth (JWT validation) still runs every request,
// but the heavy Prisma join for roles/permissions is cached in-memory.
async function fetchUserByEmail(email: string): Promise<SessionUser | null> {
    return cached(`user:session:${email}`, async () => {
        const userIncludeOptions = {
            roles: {
                include: {
                    role: {
                        include: {
                            permissions: {
                                include: { permission: true },
                            },
                        },
                    },
                },
            },
        }

        let user = await prisma.user.findUnique({
            where: { email },
            include: userIncludeOptions,
        })

        // Fallback to case-insensitive if exact match fails
        if (!user) {
            user = await prisma.user.findFirst({
                where: { email: { equals: email, mode: 'insensitive' } },
                include: userIncludeOptions,
            })
        }

        if (!user || user.status !== 'ACTIVE') return null

        const roles = user.roles.flatMap(r => {
            const name = r.role.name
            const norm = ROLE_NAME_MAP[name] || name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toUpperCase().replace(/\s+/g, '_').replace(/[^A-Z0-9_]/g, '')
            return name === norm ? [name] : [name, norm]
        })
        const permissions = Array.from(
            new Set(
                user.roles.flatMap(r =>
                    r.role.permissions.map(p => `${p.permission.module}:${p.permission.action}`)
                )
            )
        )

        return {
            id: user.id,
            email: user.email,
            name: user.name,
            status: user.status,
            roles,
            permissions,
        }
    }, 300_000) // 5 minutes — roles/permissions rarely change
}

// Get current authenticated user with roles & permissions
// Wrapped with React cache() for per-request deduplication — avoids duplicate
// Supabase + Prisma calls when multiple server functions need the user in one render.
export const getCurrentUser = cache(async function getCurrentUser(): Promise<SessionUser | null> {
    try {
        // Fast path: Middleware already verified the user token and forwarded the sanitized email header
        try {
            const reqHeaders = await headers()
            const verifiedEmail = reqHeaders.get('x-verified-user-email')
            if (verifiedEmail) {
                return await fetchUserByEmail(verifiedEmail)
            }
        } catch (err) {
            // During build, headers() throws Next's "dynamic usage" signal to mark the page dynamic —
            // it must propagate, otherwise the page is prerendered without a session and requireAuth fails.
            unstable_rethrow(err)
            // headers() may throw outside of a Next.js request context; safely fall back
        }

        const supabase = await createServerSupabaseClient()
        const { data: { user: authUser } } = await supabase.auth.getUser()

        if (!authUser?.email) {
            if (process.env.NODE_ENV === 'development') {
                return await fetchUserByEmail('admin@lyscellars.com')
            }
            return null
        }

        return await fetchUserByEmail(authUser.email)
    } catch (err) {
        unstable_rethrow(err) // same: let Next's dynamic/redirect signals (e.g. from cookies()) through
        if (process.env.NODE_ENV === 'development') {
            return await fetchUserByEmail('admin@lyscellars.com')
        }
        return null
    }
})

/**
 * Force-refresh user session cache (call after role/permission changes)
 */
export function invalidateUserSession(email?: string) {
    if (email) {
        revalidateCache(`user:session:${email}`)
    } else {
        revalidateCache('user:session')
    }
}

export const ROLE_NAME_MAP: Record<string, string> = {
    'Kế Toán': 'KE_TOAN',
    'CBO': 'CBO',
    'Sales Manager': 'SALES_MGR',
    'Sales Rep': 'SALES_REP',
    'Thủ Kho': 'THU_KHO',
    'Thu Mua': 'THU_MUA',
    'XNK': 'XNK',
    'Xuất Nhập Khẩu': 'XNK',
    'Sales Admin': 'SALES_ADMIN',
    'Sale Admin': 'SALES_ADMIN',
    'sale admin': 'SALES_ADMIN',
    'SALE_ADMIN': 'SALES_ADMIN',
    'Trợ Lý': 'TRO_LY',
    'Hành Chính Nhân Sự': 'HCNS',
    'Nhân Sự': 'HCNS',
    'HR': 'HCNS',
}

const ROLE_ALIASES: Record<string, string[]> = {
    'CEO': ['CEO', 'ADMIN', 'SYS:ADMIN', 'DIRECTOR', 'BOD', 'Admin'],
    'ADMIN': ['ADMIN', 'SYS:ADMIN', 'CEO'],
    'TRO_LY': ['TRO_LY', 'Trợ Lý', 'Trợ lý', 'ASSISTANT'],
    'Trợ Lý': ['TRO_LY', 'Trợ Lý', 'Trợ lý', 'ASSISTANT'],
    'HCNS': ['HCNS', 'Hành Chính Nhân Sự', 'Nhân Sự', 'HR', 'HR_ADMIN'],
    'KE_TOAN': ['KE_TOAN', 'Kế Toán', 'Kế toán', 'ACCOUNTANT', 'ACCOUNTING', 'CHIEF_ACCOUNTANT', 'KE_TOAN_TRUONG', 'Kế toán trưởng'],
    'Kế Toán': ['KE_TOAN', 'Kế Toán', 'Kế toán', 'ACCOUNTANT', 'ACCOUNTING', 'CHIEF_ACCOUNTANT', 'KE_TOAN_TRUONG', 'Kế toán trưởng'],
    'SALES_MGR': ['SALES_MGR', 'Sales Manager', 'CBO', 'MANAGER', 'TP', 'TRUONG_PHONG'],
    'Sales Manager': ['SALES_MGR', 'Sales Manager', 'CBO', 'MANAGER', 'TP', 'TRUONG_PHONG'],
    'SALES_ADMIN': ['SALES_ADMIN', 'SALE_ADMIN', 'Sales Admin', 'Sale Admin', 'sale admin'],
    'SALE_ADMIN': ['SALES_ADMIN', 'SALE_ADMIN', 'Sales Admin', 'Sale Admin', 'sale admin'],
    'Sales Admin': ['SALES_ADMIN', 'SALE_ADMIN', 'Sales Admin', 'Sale Admin', 'sale admin'],
    'Sale Admin': ['SALES_ADMIN', 'SALE_ADMIN', 'Sales Admin', 'Sale Admin', 'sale admin'],
    'THU_KHO': ['THU_KHO', 'Thủ Kho', 'THU_KHO_TRUONG'],
    'Thủ Kho': ['THU_KHO', 'Thủ Kho', 'THU_KHO_TRUONG'],
}

// Check if user has specific permission
export function hasPermission(user: SessionUser, module: string, action: string): boolean {
    if (!user) return false
    if (hasRole(user, 'CEO', 'ADMIN', 'TRO_LY')) return true
    if (hasRole(user, 'Kế Toán', 'KE_TOAN')) {
        if (action === 'READ' && ['MDM', 'FIN', 'TAX', 'SLS', 'PRC', 'CNT', 'CST', 'RPT', 'STM', 'DSH', 'WMS', 'TRS', 'MGN', 'CSG'].includes(module)) return true
        if (['CREATE', 'UPDATE'].includes(action) && ['WMS', 'PRC'].includes(module)) return true
    }
    if (hasRole(user, 'SALES_ADMIN', 'Sales Admin', 'SALE_ADMIN', 'Sale Admin')) {
        if (action === 'READ' && ['DSH', 'SLS', 'MDM', 'CRM', 'RPT', 'WMS', 'CSG', 'PRO', 'CNT', 'RTN'].includes(module)) return true
        if (['CREATE', 'UPDATE', 'WRITE', 'APPROVE'].includes(action) && ['SLS', 'CSG', 'CRM', 'MDM', 'PRO'].includes(module)) return true
    }
    if (module === 'CSG') {
        if (['READ', 'CREATE', 'UPDATE', 'WRITE'].includes(action) && hasRole(user, 'SALES_ADMIN', 'Sales Admin', 'THU_KHO', 'Thủ Kho', 'SALES_MGR', 'Sales Manager', 'Kế Toán', 'KE_TOAN', 'CBO')) {
            return true
        }
        if (['READ', 'CREATE'].includes(action) && hasRole(user, 'SALES_REP', 'Sales Rep')) {
            return true
        }
    }
    return user.permissions.includes(`${module}:${action}`)
}

// Check if user has any of the specified roles
export function hasRole(user: SessionUser | null | undefined, ...roleNames: string[]): boolean {
    if (!user || !user.roles) return false
    const expandedTargetRoles = roleNames.flatMap(r => ROLE_ALIASES[r] ?? [r])
    return expandedTargetRoles.some(r => user.roles.includes(r))
}

// ── Report Permission Mapping ─────────────────────
const REPORT_ROLE_MAP: Record<string, string[]> = {
    'R01_STOCK_DETAIL': ['CEO', 'THU_KHO', 'KE_TOAN'],
    'R02_REVENUE': ['CEO', 'CBO', 'SALES_MGR', 'KE_TOAN', 'SALES_ADMIN'],
    'R03_AR_AGING': ['CEO', 'KE_TOAN'],
    'R04_COST_MARGIN': ['CEO', 'KE_TOAN', 'SALES_ADMIN'],
    'R05_AP_OUTSTANDING': ['CEO', 'KE_TOAN', 'THU_MUA', 'XNK'],
    'R06_PO_STATUS': ['CEO', 'THU_MUA', 'XNK', 'KE_TOAN'],
    'R07_MONTHLY_PL': ['CEO', 'KE_TOAN'],
    'R08_SKU_MARGIN': ['CEO', 'CBO', 'KE_TOAN', 'SALES_MGR', 'SALES_ADMIN'],
    'R09_CHANNEL_PERF': ['CEO', 'CBO', 'SALES_MGR', 'SALES_REP', 'SALES_ADMIN'],
    'R10_CUSTOMER_RANK': ['CEO', 'CBO', 'SALES_MGR', 'KE_TOAN', 'SALES_ADMIN'],
    'R11_SLOW_STOCK': ['CEO', 'THU_KHO'],
    'R12_STAMP_USAGE': ['CEO', 'KE_TOAN', 'THU_KHO'],
    'R13_TAX_SUMMARY': ['CEO', 'KE_TOAN'],
    'R14_EXPENSE_SUMMARY': ['CEO', 'KE_TOAN'],
    'R15_JOURNAL_LEDGER': ['CEO', 'KE_TOAN'],
}

export function canAccessReport(user: SessionUser, reportCode: string): boolean {
    if (hasRole(user, 'CEO', 'TRO_LY')) return true // CEO & Trợ Lý see all
    const allowedRoles = REPORT_ROLE_MAP[reportCode]
    if (!allowedRoles) return false
    return allowedRoles.some(r => user.roles.includes(r))
}

export function getAccessibleReports(user: SessionUser): string[] {
    return Object.keys(REPORT_ROLE_MAP).filter(code => canAccessReport(user, code))
}

/**
 * Auth guard for server actions — returns user or throws.
 * 
 * Usage at the TOP of any mutation server action:
 *   const user = await requireAuth()
 * 
 * The throw is caught by the action's try/catch → returns { success: false, error }
 */
export async function requireAuth(): Promise<SessionUser> {
    const user = await getCurrentUser()
    if (!user) throw new Error('Bạn chưa đăng nhập. Vui lòng đăng nhập lại.')
    return user
}

/**
 * Permission guard — checks a specific module:action permission.
 * Throws if user doesn't have the required permission.
 */
export async function requirePermission(module: string, action: string): Promise<SessionUser> {
    const user = await requireAuth()
    if (!hasPermission(user, module, action)) {
        throw new Error(`Bạn không có quyền ${module}:${action}`)
    }
    return user
}
