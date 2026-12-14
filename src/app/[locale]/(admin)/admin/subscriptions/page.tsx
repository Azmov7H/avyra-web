import { serverGetEnvelope } from '@/lib/server-api';
import { getTranslations } from '@/i18n/server';
import { adminFetchOr } from '@/features/admin/lib/admin-fetch';
import { AdminPage } from '@/features/admin/components/admin-page';
import { SubscriptionsTable } from '@/features/admin/components/subscriptions-table';
import {
    EMPTY_SUBSCRIPTIONS_PAGE,
    SUBSCRIPTION_PLANS,
    SUBSCRIPTION_STATUSES,
    type AdminSubscriptionsPage,
} from '@/features/admin/services/subscriptions.admin.service';

/**
 * Subscriptions (read only). Another sidebar route that answered 404. The
 * backend re-checks `subscriptions.read`.
 */
export default async function SubscriptionsPage({
    searchParams,
}: {
    searchParams: Promise<{ status?: string; plan?: string; q?: string; page?: string }>;
}) {
    const { status, plan, q, page } = await searchParams;
    const safeStatus = (SUBSCRIPTION_STATUSES as readonly string[]).includes(status ?? '')
        ? status
        : undefined;
    const safePlan = (SUBSCRIPTION_PLANS as readonly string[]).includes(plan ?? '') ? plan : undefined;

    const result = await adminFetchOr(
        () =>
            serverGetEnvelope<AdminSubscriptionsPage>('/admin/subscriptions', {
                status: safeStatus,
                plan: safePlan,
                q: q || undefined,
                page: Number(page ?? 1) || 1,
                limit: 50,
            }),
        EMPTY_SUBSCRIPTIONS_PAGE,
    );
    const t = await getTranslations('admin');
    return (
        <AdminPage
            title={t('pages.subscriptions.title')}
            description={t('pages.subscriptions.description')}
        >
            <SubscriptionsTable page={result} />
        </AdminPage>
    );
}
