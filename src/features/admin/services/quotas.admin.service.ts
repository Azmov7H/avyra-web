import type { AdminPageMeta } from './admin-client';

/**
 * Admin Quotas API types (c0c-bake `GET /admin/quotas`, `GET /admin/quotas/:userId`).
 * One row per user, month and feature. `remaining` is floored at 0; `exhausted` is used >= limit.
 */
export interface AdminQuotaRow {
    userId: string;
    userEmail: string;
    plan: string;
    month: string;
    feature: string;
    used: number;
    limit: number;
    remaining: number;
    exhausted: boolean;
    resetAt: string;
    updatedAt: string;
}

export interface AdminQuotasPage {
    data: AdminQuotaRow[];
    meta: AdminPageMeta;
}
