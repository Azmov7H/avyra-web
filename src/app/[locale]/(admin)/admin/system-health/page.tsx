import { serverGetEnvelope } from '@/lib/server-api';
import { getTranslations } from '@/i18n/server';
import { adminFetchOr } from '@/features/admin/lib/admin-fetch';
import { AdminPage } from '@/features/admin/components/admin-page';
import { SystemHealthPanel } from '@/features/admin/components/system-health-panel';
import {
    EMPTY_SYSTEM_HEALTH,
    type AdminSystemHealth,
} from '@/features/admin/services/system-health.admin.service';

/**
 * System health (read only). The sidebar has linked here since the panel was
 * built; the route did not exist, so the item answered 404. The backend
 * re-checks `health.read`.
 */
export default async function SystemHealthPage() {
    const health = await adminFetchOr(
        () =>
            serverGetEnvelope<AdminSystemHealth>('/admin/system-health'),
        EMPTY_SYSTEM_HEALTH,
    );
    const t = await getTranslations('admin');
    return (
        <AdminPage
            title={t('pages.systemHealth.title')}
            description={t('pages.systemHealth.description')}
        >
            <SystemHealthPanel health={health} />
        </AdminPage>
    );
}
