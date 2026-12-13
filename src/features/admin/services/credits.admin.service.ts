import { adminApiRequest } from './users.admin.service';
import type { AdminPageMeta } from '@/features/admin/services/quotas.admin.service';

/**
 * Admin credit accounts (c0c-bake `GET /admin/credits/accounts`).
 *
 * Credits are money: each row is a balance, the part of it currently held by a
 * running job, and the last movement that touched it. The anomaly list is a
 * separate read and stays out of this screen until it has a home.
 */

export interface AdminCreditMovement {
    kind: string;
    amount: number;
    createdAt: string;
}

export interface AdminCreditAccountRow {
    userId: string;
    userEmail: string;
    plan: string;
    balance: number;
    held: number;
    period: string;
    resetAt: string;
    updatedAt: string;
    lastMovement: AdminCreditMovement | null;
}

export interface AdminCreditsPage {
    data: AdminCreditAccountRow[];
    meta: AdminPageMeta;
}

export const EMPTY_CREDITS_PAGE: AdminCreditsPage = {
    data: [],
    meta: { page: 1, limit: 50, total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false },
};

/**
 * `POST /admin/credits/grant` (c0c-bake `credit.admin.service.ts` §6.4).
 *
 * Needs a step-up token and an `Idempotency-Key`, like the other admin writes.
 * The endpoint refuses a grant to the caller's own account, refuses any
 * `expiresAt` (expiry rows are not implemented in the MVP) and caps the amount
 * at `credits.adminGrantMax`. The answer carries the balance after the
 * movement, so the caller can show it instead of refetching to guess.
 */
export interface CreditGrantResult {
    userId: string;
    amount: number;
    balance: number;
    held: number;
    transactionId: string;
    auditId: string;
    priceVersion: string;
    recorded?: boolean;
}

export interface CreditGrantBody {
    userId: string;
    amount: number;
    reason: string;
}

export const creditsAdminService = {
    grant(body: CreditGrantBody, key: string, token?: string | null): Promise<CreditGrantResult> {
        return adminApiRequest<CreditGrantResult>(
            '/admin/credits/grant',
            {
                method: 'POST',
                body: JSON.stringify(body),
                headers: { 'Idempotency-Key': key },
            },
            token,
        );
    },
};

/** Grant amount the endpoint accepts: a whole number of credits, at least 1. */
export function isValidGrantAmount(value: number): boolean {
    return Number.isInteger(value) && value >= 1;
}
