'use client';

import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { adminRoleLabelKey } from '../lib/permissions';
import {
    buildPermissionRows,
    groupByArea,
    orderedRoles,
    type AdminPermissionsResponse,
    type PermissionArea,
} from '../services/permissions.admin.service';
import { TableScroll } from './table-scroll';

/**
 * Roles & Permissions: the four admin roles as columns, every permission as a
 * row, a tick where the role holds it. Read only — the server enforces every
 * grant, and this page only shows what it says.
 *
 * Two shapes, because a five-column matrix is not comfortable on a phone:
 * `md` and up renders the matrix; below `md` each permission is a row with the
 * roles that hold it, so nothing has to be read sideways.
 */

/**
 * Permission key → its label. Written out one line per permission on purpose:
 * every catalog key is referenced statically (so the i18n extractor sees it and
 * a missing label fails parity), and a permission the backend adds later falls
 * back to its raw key instead of disappearing.
 */
/** The `admin` namespace translator, exactly as `useTranslations` returns it. */
type AdminTranslator = ReturnType<typeof useTranslations<'admin'>>;

function permissionLabel(t: AdminTranslator, key: string): string {
    switch (key) {
        case 'overview.read':
            return t('pages.roles.permissions.overviewRead');
        case 'overview.financial.read':
            return t('pages.roles.permissions.overviewFinancialRead');
        case 'users.read':
            return t('pages.roles.permissions.usersRead');
        case 'users.billing.read':
            return t('pages.roles.permissions.usersBillingRead');
        case 'users.security.read':
            return t('pages.roles.permissions.usersSecurityRead');
        case 'users.suspend':
            return t('pages.roles.permissions.usersSuspend');
        case 'users.restore':
            return t('pages.roles.permissions.usersRestore');
        case 'users.sessions.revoke':
            return t('pages.roles.permissions.usersSessionsRevoke');
        case 'users.role.write':
            return t('pages.roles.permissions.usersRoleWrite');
        case 'users.plan.write':
            return t('pages.roles.permissions.usersPlanWrite');
        case 'users.delete':
            return t('pages.roles.permissions.usersDelete');
        case 'subscriptions.read':
            return t('pages.roles.permissions.subscriptionsRead');
        case 'subscriptions.write':
            return t('pages.roles.permissions.subscriptionsWrite');
        case 'credits.read':
            return t('pages.roles.permissions.creditsRead');
        case 'credits.grant':
            return t('pages.roles.permissions.creditsGrant');
        case 'credits.refund':
            return t('pages.roles.permissions.creditsRefund');
        case 'credits.reconcile':
            return t('pages.roles.permissions.creditsReconcile');
        case 'quotas.read':
            return t('pages.roles.permissions.quotasRead');
        case 'quotas.write':
            return t('pages.roles.permissions.quotasWrite');
        case 'renders.read':
            return t('pages.roles.permissions.rendersRead');
        case 'renders.write':
            return t('pages.roles.permissions.rendersWrite');
        case 'ai.operations.read':
            return t('pages.roles.permissions.aiOperationsRead');
        case 'ai.operations.cancel':
            return t('pages.roles.permissions.aiOperationsCancel');
        case 'ai.providers.read':
            return t('pages.roles.permissions.aiProvidersRead');
        case 'ai.providers.test':
            return t('pages.roles.permissions.aiProvidersTest');
        case 'projects.read':
            return t('pages.roles.permissions.projectsRead');
        case 'projects.moderate':
            return t('pages.roles.permissions.projectsModerate');
        case 'payments.read':
            return t('pages.roles.permissions.paymentsRead');
        case 'payments.sync':
            return t('pages.roles.permissions.paymentsSync');
        case 'payments.refund':
            return t('pages.roles.permissions.paymentsRefund');
        case 'payments.note':
            return t('pages.roles.permissions.paymentsNote');
        case 'health.read':
            return t('pages.roles.permissions.healthRead');
        case 'audit.read':
            return t('pages.roles.permissions.auditRead');
        case 'audit.financial.read':
            return t('pages.roles.permissions.auditFinancialRead');
        case 'audit.export':
            return t('pages.roles.permissions.auditExport');
        case 'settings.read':
            return t('pages.roles.permissions.settingsRead');
        case 'settings.write':
            return t('pages.roles.permissions.settingsWrite');
        case 'permissions.read':
            return t('pages.roles.permissions.permissionsRead');
        default:
            return key;
    }
}

/** Area label. Static calls for the same reason as the permission labels. */
function areaLabel(t: AdminTranslator, area: PermissionArea): string {
    switch (area) {
        case 'overview':
            return t('pages.roles.areas.overview');
        case 'users':
            return t('pages.roles.areas.users');
        case 'subscriptions':
            return t('pages.roles.areas.subscriptions');
        case 'credits':
            return t('pages.roles.areas.credits');
        case 'quotas':
            return t('pages.roles.areas.quotas');
        case 'renders':
            return t('pages.roles.areas.renders');
        case 'ai':
            return t('pages.roles.areas.ai');
        case 'projects':
            return t('pages.roles.areas.projects');
        case 'payments':
            return t('pages.roles.areas.payments');
        case 'platform':
            return t('pages.roles.areas.platform');
        case 'settings':
            return t('pages.roles.areas.settings');
        default:
            return t('pages.roles.areas.other');
    }
}

export function PermissionsMatrix({ matrix }: { matrix: AdminPermissionsResponse }) {
    const t = useTranslations('admin');
    const roles = orderedRoles(matrix);
    const rows = buildPermissionRows(matrix);
    const groups = groupByArea(rows);

    if (roles.length === 0 || rows.length === 0) {
        return (
            <section className="rounded-xl border border-border/60 p-6 text-sm">
                <p className="font-medium">{t('pages.roles.empty')}</p>
                <p className="mt-1 text-muted-foreground">{t('pages.roles.emptyHint')}</p>
            </section>
        );
    }

    return (
        <section className="space-y-6">
            <p className="text-sm text-muted-foreground">
                {t('pages.roles.summary', { permissions: rows.length, roles: roles.length })}
            </p>

            {/* md and up: the matrix. */}
            <div className="hidden space-y-6 md:block">
                {groups.map((group) => (
                    <div key={group.area} className="space-y-2">
                        <h2 className="text-sm font-semibold">{areaLabel(t, group.area)}</h2>
                        <TableScroll>
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-start text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        <th scope="col" className="py-2 pe-3 text-start">
                                            {t('pages.roles.columns.permission')}
                                        </th>
                                        {roles.map((role) => (
                                            <th
                                                key={role.role}
                                                scope="col"
                                                className="whitespace-nowrap px-3 py-2 text-center"
                                            >
                                                {t(adminRoleLabelKey(role.role))}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {group.rows.map((row) => (
                                        <tr key={row.key} className="border-b last:border-0">
                                            <th scope="row" className="py-2 pe-3 text-start font-normal">
                                                {permissionLabel(t, row.key)}
                                            </th>
                                            {roles.map((role) => {
                                                const granted = row.grantedTo.includes(role.role);
                                                return (
                                                    <td key={role.role} className="px-3 py-2 text-center">
                                                        {granted ? (
                                                            <Check
                                                                className="mx-auto h-4 w-4 text-success"
                                                                aria-hidden
                                                            />
                                                        ) : (
                                                            <span className="text-muted-foreground" aria-hidden>
                                                                —
                                                            </span>
                                                        )}
                                                        <span className="sr-only">
                                                            {granted
                                                                ? t('pages.roles.granted')
                                                                : t('pages.roles.notGranted')}
                                                        </span>
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </TableScroll>
                    </div>
                ))}
            </div>

            {/* Below md: one row per permission, with the roles that hold it. */}
            <div className="space-y-5 md:hidden">
                {groups.map((group) => (
                    <div key={group.area} className="space-y-2">
                        <h2 className="text-sm font-semibold">{areaLabel(t, group.area)}</h2>
                        <ul className="divide-y rounded-xl border border-border/60">
                            {group.rows.map((row) => (
                                <li key={row.key} className="space-y-1 px-3 py-2">
                                    <p className="text-sm">{permissionLabel(t, row.key)}</p>
                                    <p className="flex flex-wrap gap-1 text-xs text-muted-foreground">
                                        {row.grantedTo.length === 0
                                            ? t('pages.roles.notGranted')
                                            : row.grantedTo.map((role) => (
                                                  <span
                                                      key={role}
                                                      className="rounded-full border border-border/60 px-2 py-0.5"
                                                  >
                                                      {t(adminRoleLabelKey(role))}
                                                  </span>
                                              ))}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </section>
    );
}
