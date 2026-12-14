import { serverGetEnvelope } from '@/lib/server-api';
import { getTranslations } from '@/i18n/server';
import { adminFetchOr } from '@/features/admin/lib/admin-fetch';
import { AdminPage } from '@/features/admin/components/admin-page';
import { CreditsTable } from '@/features/admin/components/credits-table';
import {
    EMPTY_CREDITS_PAGE,
    type AdminCreditsPage,
} from '@/features/admin/services/credits.admin.service';

/**
 * Credit accounts (read only). Another sidebar route that answered 404. The
 * backend re-checks `credits.read`.
 */
export default async function CreditsPage({
    searchParams,
}: {
    searchParams: Promise<{ q?: string; page?: string }>;
}) {
    const { q, page } = await searchParams;

    const result = await adminFetchOr(
        () =>
            serverGetEnvelope<AdminCreditsPage>('/admin/credits/accounts', {
                q: q || undefined,
                page: Number(page ?? 1) || 1,
                limit: 50,
                sortBy: 'balance',
                sortOrder: 'desc',
            }),
        EMPTY_CREDITS_PAGE,
    );
    const t = await getTranslations('admin');
    return (
        <AdminPage title={t('pages.credits.title')} description={t('pages.credits.description')}>
            <CreditsTable page={result} />
        </AdminPage>
    );
}
