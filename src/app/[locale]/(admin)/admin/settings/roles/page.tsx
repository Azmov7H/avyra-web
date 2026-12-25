import { serverGetEnvelope } from '@/lib/server-api';
import { getTranslations } from '@/i18n/server';
import { adminFetchOr } from '@/features/admin/lib/admin-fetch';
import { AdminPage } from '@/features/admin/components/admin-page';
import { PermissionsMatrix } from '@/features/admin/components/permissions-matrix';
import {
    EMPTY_PERMISSIONS,
    type AdminPermissionsResponse,
} from '@/features/admin/services/permissions.admin.service';

/**
 * Roles & Permissions (read only). The last sidebar route that answered 404.
 *
 * The backend re-checks `permissions.read`; a role without it gets the empty
 * fallback rather than an error page, which is the same thing every other
 * admin page does with a section it may not see.
 */
export default async function RolesPermissionsPage() {
    const matrix = await adminFetchOr(
        () => serverGetEnvelope<AdminPermissionsResponse>('/admin/permissions'),
        EMPTY_PERMISSIONS,
    );
    const t = await getTranslations('admin');
    return (
        <AdminPage title={t('pages.roles.title')} description={t('pages.roles.description')}>
            <PermissionsMatrix matrix={matrix} />
        </AdminPage>
    );
}
