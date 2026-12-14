import { serverGetEnvelope } from '@/lib/server-api';
import { getTranslations } from '@/i18n/server';
import { adminFetchOr } from '@/features/admin/lib/admin-fetch';
import { AdminPage } from '@/features/admin/components/admin-page';
import { AiOperationsTable } from '@/features/admin/components/ai-operations-table';
import {
    AI_OPERATION_SOURCES,
    AI_OPERATION_STATUSES,
    EMPTY_AI_OPERATIONS_PAGE,
    type AdminAiOperationsPage,
} from '@/features/admin/services/ai-operations.admin.service';

/**
 * AI operations (read only). Another sidebar route that answered 404. The
 * backend re-checks `ai.operations.read`.
 */
export default async function AiOperationsPage({
    searchParams,
}: {
    searchParams: Promise<{ status?: string; source?: string; operation?: string; page?: string }>;
}) {
    const { status, source, operation, page } = await searchParams;
    const safeStatus = (AI_OPERATION_STATUSES as readonly string[]).includes(status ?? '')
        ? status
        : undefined;
    const safeSource = (AI_OPERATION_SOURCES as readonly string[]).includes(source ?? '')
        ? source
        : undefined;

    const result = await adminFetchOr(
        () =>
            serverGetEnvelope<AdminAiOperationsPage>('/admin/ai-operations', {
                status: safeStatus,
                source: safeSource,
                operation: operation || undefined,
                page: Number(page ?? 1) || 1,
                limit: 50,
                sortBy: 'createdAt',
                sortOrder: 'desc',
            }),
        EMPTY_AI_OPERATIONS_PAGE,
    );
    const t = await getTranslations('admin');
    return (
        <AdminPage
            title={t('pages.aiOperations.title')}
            description={t('pages.aiOperations.description')}
        >
            <AiOperationsTable page={result} />
        </AdminPage>
    );
}
