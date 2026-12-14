import { serverGetEnvelope } from '@/lib/server-api';
import { getTranslations } from '@/i18n/server';
import { adminFetchOr } from '@/features/admin/lib/admin-fetch';
import { AdminPage } from '@/features/admin/components/admin-page';
import { AuditLogsTable } from '@/features/admin/components/audit-logs-table';
import {
    AUDIT_OUTCOMES,
    EMPTY_AUDIT_LOGS_PAGE,
    type AdminAuditLogsPage,
} from '@/features/admin/services/audit-logs.admin.service';

/**
 * Audit log (read only). The sidebar has linked here since the panel was built;
 * the route did not exist, so the item answered 404. The backend re-checks
 * `audit.read`, so an admin without it sees an empty list rather than an error.
 */
export default async function AuditLogsPage({
    searchParams,
}: {
    searchParams: Promise<{ action?: string; actorId?: string; outcome?: string; q?: string; page?: string }>;
}) {
    const { action, actorId, outcome, q, page } = await searchParams;
    const safeOutcome = (AUDIT_OUTCOMES as readonly string[]).includes(outcome ?? '')
        ? outcome
        : undefined;

    const result = await adminFetchOr(
        () =>
            serverGetEnvelope<AdminAuditLogsPage>('/admin/audit-logs', {
                action: action || undefined,
                actorId: actorId || undefined,
                outcome: safeOutcome,
                q: q || undefined,
                page: Number(page ?? 1) || 1,
                limit: 50,
            }),
        EMPTY_AUDIT_LOGS_PAGE,
    );
    const t = await getTranslations('admin');
    return (
        <AdminPage
            title={t('pages.auditLogs.title')}
            description={t('pages.auditLogs.description')}
        >
            <AuditLogsTable page={result} />
        </AdminPage>
    );
}
