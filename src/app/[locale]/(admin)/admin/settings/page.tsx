import { serverGetEnvelope } from '@/lib/server-api';
import { getTranslations } from '@/i18n/server';
import { adminFetchOr } from '@/features/admin/lib/admin-fetch';
import { AdminPage } from '@/features/admin/components/admin-page';
import { SettingsPanel } from '@/features/admin/components/settings-panel';
import {
    EMPTY_SETTINGS,
    type AdminSettings,
} from '@/features/admin/services/settings.admin.service';

/**
 * System settings (read only). Another sidebar route that answered 404. The
 * backend re-checks `settings.read`.
 */
export default async function SettingsPage() {
    const settings = await adminFetchOr(
        () =>
            serverGetEnvelope<AdminSettings>('/admin/settings'),
        EMPTY_SETTINGS,
    );
    const t = await getTranslations('admin');
    return (
        <AdminPage
            title={t('pages.settings.title')}
            description={t('pages.settings.description')}
        >
            <SettingsPanel settings={settings} />
        </AdminPage>
    );
}
