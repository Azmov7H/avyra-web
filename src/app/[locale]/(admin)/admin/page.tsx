import { serverGet, serverGetPage } from '@/lib/server-api';
import { adminFetchOptional } from '@/features/admin/lib/admin-fetch';

import { OverviewDashboard } from '@/features/admin/components/overview-dashboard';
import { parseOverviewRange } from '@/features/admin/lib/overview-data';
import type {
    OverviewAccountRow,
    OverviewAiOperationRow,
    OverviewAnomaly,
    OverviewAuditRow,
    OverviewTransactionRow,
    OverviewUserRow,
} from '@/features/admin/lib/overview-data';

/**
 * Admin Overview — AP-021, spec §4.1: "Overview" page — header (title, range
 * selector, refresh, last updated), KPI row (StatCards), charts (signups
 * area / AI requests line / credit movements stacked bar), needs attention,
 * recent audit. Server component: fetches the read-only surfaces via
 * `serverGet` (spec §5.1 — the backend re-checks). Each fetch is isolated
 * (`adminFetchOptional`) so a role without the permission renders the section absent
 * — nothing (including permission details) leaks through (spec §5.2).
 */

export default async function OverviewPage({
    searchParams,
}: {
    searchParams: Promise<{ range?: string | null }>;
}) {
    const { range } = await searchParams;
    const parsedRange = parseOverviewRange(range ?? null);
    // The three counts below are read with `meta.total`, not from the page
    // length: these endpoints stop at the requested limit, so a KPI built from
    // `rows.length` froze at 100 users / 100 AI requests and still looked
    // authoritative.
    const [accountsPage, transactions, usersPage, aiPage, audits, anomalies] = await Promise.all([
        adminFetchOptional(() => serverGetPage<OverviewAccountRow[]>('/admin/credits/accounts', { limit: 200 })),
        adminFetchOptional(() => serverGet<OverviewTransactionRow[]>('/admin/credits/transactions', { limit: 100 })),
        adminFetchOptional(() => serverGetPage<OverviewUserRow[]>('/admin/users', { limit: 100 })),
        adminFetchOptional(() => serverGetPage<OverviewAiOperationRow[]>('/admin/ai-operations', { limit: 100 })),
        adminFetchOptional(() => serverGet<OverviewAuditRow[]>('/admin/audit-logs', { limit: 10 })),
        adminFetchOptional(() => serverGet<{ anomalies: OverviewAnomaly[] }>('/admin/credits/anomalies')),
    ]);
    const accounts = accountsPage?.data ?? [];
    const users = usersPage?.data ?? [];
    const aiOperations = aiPage?.data ?? [];
    const accountsTotal = accountsPage?.meta.total ?? accounts.length;
    return (
        <OverviewDashboard
            accounts={accounts}
            transactions={transactions ?? []}
            users={users}
            aiOperations={aiOperations}
            audits={audits ?? []}
            anomalies={anomalies?.anomalies ?? []}
            totals={{
                users: usersPage?.meta.total ?? users.length,
                aiOperations: aiPage?.meta.total ?? aiOperations.length,
            }}
            accountsTruncated={accountsTotal > accounts.length}
            rangeValue={parsedRange.value}
            lastUpdatedAt={new Date().toISOString()}
        />
    );
}
