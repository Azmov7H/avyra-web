'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { User as UserIcon } from 'lucide-react';
import { formatLocaleTag } from '@/lib/format';
import { useUrlLocale } from '@/i18n/locale';
import { toast } from '@/lib/toast';
import { useAdminMe } from '@/features/admin/hooks/use-admin';
import { hasAdminPermission } from '@/features/admin/lib/permissions';
import { useStepUpToken } from '@/features/admin/lib/step-up-context';
import { useMutationForbiddenToast } from '@/features/admin/components/admin-me-provider';
import { usersAdminService } from '@/features/admin/services/users.admin.service';
import { StatusBadge } from '@/features/admin/components/status-badge';
import { Money } from '@/features/admin/components/money';
import type { AdminUserRow } from '@/features/admin/services/users.admin.service';

import { UserDeleteDialog } from './user-delete-dialog';
import { UserRoleDialog } from './user-role-dialog';
import { UserRevokeSessionsDialog } from './user-revoke-sessions-dialog';
import { UserSuspendDialog, UserRestoreDialog } from './user-suspension-dialogs';
import { AdminTable, type AdminTableColumn } from './admin-table';
import { RowMenu } from './row-menu';

/**
 * Users list (spec §4.2): the table — user (name + email), role, plan,
 * subscription, credits, status, created, and row actions: view, revoke
 * sessions, suspend/restore, role, plan, delete — each permission-gated
 * (spec §5.1/§5.2; a missing control is hidden, not disabled).
 */
export function UsersTable({ users }: { users: AdminUserRow[] }) {
    const t = useTranslations('admin');
    const locale = useUrlLocale();
    const me = useAdminMe();
    const stepUpToken = useStepUpToken();
    const mutationForbiddenToast = useMutationForbiddenToast();
    const router = useRouter();
    const [suspendTarget, setSuspendTarget] = useState<AdminUserRow | null>(null);
    const [restoreTarget, setRestoreTarget] = useState<AdminUserRow | null>(null);
    const [revokeTarget, setRevokeTarget] = useState<AdminUserRow | null>(null);
    const [roleTarget, setRoleTarget] = useState<AdminUserRow | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);

    const formatTime = (iso: string): string =>
        new Intl.DateTimeFormat(formatLocaleTag(locale), {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        }).format(new Date(iso));

    // Literal catalog keys (i18n usage gate) — one per column. Phone width keeps
    // who, role, balance, state and the actions; the rest is one tap away on the
    // detail page.
    const columns: AdminTableColumn[] = [
        { key: 'user', label: t('pages.users.columns.user'), className: 'pe-3 w-full max-w-0' },
        { key: 'role', label: t('pages.users.columns.role'), className: 'pe-3 whitespace-nowrap' },
        { key: 'plan', label: t('pages.users.columns.plan'), tier: 'sm', className: 'pe-3 whitespace-nowrap' },
        { key: 'subscription', label: t('pages.users.columns.subscription'), tier: 'md', className: 'pe-3 whitespace-nowrap' },
        { key: 'credits', label: t('pages.users.columns.credits'), className: 'pe-3 whitespace-nowrap' },
        { key: 'status', label: t('pages.users.columns.status'), tier: 'sm', className: 'pe-3 whitespace-nowrap' },
        { key: 'created', label: t('pages.users.columns.created'), tier: 'md', className: 'pe-3 whitespace-nowrap' },
        { key: 'actions', label: t('pages.users.columns.actions'), className: 'pe-3 whitespace-nowrap' },
    ];

    const run = async (label: string, run: () => Promise<unknown>) => {
        try {
            await run();
            toast.success(label);
            void router.refresh();
        } catch (error) {
            mutationForbiddenToast(error);
        }
    };

    const canSuspend = me ? hasAdminPermission(me.permissions, 'users.suspend') : false;
    const canRestore = me ? hasAdminPermission(me.permissions, 'users.restore') : false;
    const canRevoke = me ? hasAdminPermission(me.permissions, 'users.sessions.revoke') : false;
    const canRole = me ? hasAdminPermission(me.permissions, 'users.role.write') : false;
    const canDelete = me ? hasAdminPermission(me.permissions, 'users.delete') : false;

    return (
        <section className="space-y-3">
            <AdminTable columns={columns}>
                    {users.length === 0 ? (
                        <tr>
                            <td colSpan={8} className="py-8 text-center text-muted-foreground">
                                {t('pages.users.list.noUsers')}
                            </td>
                        </tr>
                    ) : (
                        users.map((user) => (
                            <tr key={user.id} className="border-b hover:bg-accent/40">
                                <td className="w-full max-w-0 py-2 pe-3">
                                    <div className="flex items-center gap-2">
                                        <UserIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                                        <div className="min-w-0">
                                            <span className="block truncate font-medium">
                                                {`${user.firstName} ${user.lastName}`.trim() || user.email}
                                            </span>
                                            <span className="block truncate font-mono text-xs text-muted-foreground">
                                                {user.email}
                                            </span>
                                        </div>
                                    </div>
                                </td>
                                <td className="whitespace-nowrap py-2 pe-3">
                                    <StatusBadge status={user.role} label={user.role} />
                                </td>
                                <td className="hidden py-2 pe-3 sm:table-cell">
                                    <span className="capitalize">{user.plan}</span>
                                </td>
                                <td className="hidden py-2 pe-3 md:table-cell">
                                    <StatusBadge status={user.subscription.status} />
                                </td>
                                <td className="whitespace-nowrap py-2 pe-3">
                                    {user.credits ? (
                                        <Money value={user.credits.balance} />
                                    ) : (
                                        <span className="text-muted-foreground">—</span>
                                    )}
                                </td>
                                <td className="hidden py-2 pe-3 sm:table-cell">
                                    <div className="flex gap-1">
                                        <StatusBadge status={user.suspended ? 'suspended' : 'active'} />
                                        {!user.emailVerified ? (
                                            <StatusBadge status="pending" label={t('pages.users.columns.unverified')} />
                                        ) : null}
                                    </div>
                                </td>
                                <td className="hidden py-2 pe-3 md:table-cell">{formatTime(user.createdAt)}</td>
                                <td className="whitespace-nowrap py-2">
                                    <RowMenu
                                        label={t('pages.users.columns.actions')}
                                        items={[
                                            {
                                                key: 'view',
                                                label: t('pages.users.actions.view'),
                                                onSelect: () => void router.push(`/admin/users/${user.id}`),
                                            },
                                            ...(canSuspend && !user.suspended
                                                ? [{
                                                      key: 'suspend',
                                                      label: t('pages.users.actions.suspend'),
                                                      onSelect: () => setSuspendTarget(user),
                                                  }]
                                                : []),
                                            ...(canRestore && user.suspended
                                                ? [{
                                                      key: 'restore',
                                                      label: t('pages.users.actions.restore'),
                                                      onSelect: () => setRestoreTarget(user),
                                                  }]
                                                : []),
                                            ...(canRevoke
                                                ? [{
                                                      key: 'revoke',
                                                      label: t('pages.users.actions.revokeSessions'),
                                                      onSelect: () => setRevokeTarget(user),
                                                  }]
                                                : []),
                                            ...(canRole
                                                ? [{
                                                      key: 'role',
                                                      label: t('pages.users.actions.changeRole'),
                                                      onSelect: () => setRoleTarget(user),
                                                  }]
                                                : []),
                                            ...(canDelete
                                                ? [{
                                                      key: 'delete',
                                                      label: t('pages.users.actions.delete'),
                                                      onSelect: () => setDeleteTarget(user),
                                                      destructive: true,
                                                  }]
                                                : []),
                                        ]}
                                    />
                                </td>
                            </tr>
                        ))
                    )}
            </AdminTable>

            {suspendTarget ? (
                <UserSuspendDialog
                    open
                    onClose={() => setSuspendTarget(null)}
                    user={suspendTarget}
                    onSuspend={(body) => run(t('pages.users.dialogs.suspend.success'), () => usersAdminService.suspend(suspendTarget.id, body, stepUpToken))}
                />
            ) : null}
            {restoreTarget ? (
                <UserRestoreDialog
                    open
                    onClose={() => setRestoreTarget(null)}
                    user={restoreTarget}
                    onRestore={(body) => run(t('pages.users.dialogs.restore.success'), () => usersAdminService.restore(restoreTarget.id, body, stepUpToken))}
                />
            ) : null}
            {revokeTarget ? (
                <UserRevokeSessionsDialog
                    open
                    onClose={() => setRevokeTarget(null)}
                    user={revokeTarget}
                    onRevoke={() => run(t('pages.users.dialogs.revokeSessions.success'), () => usersAdminService.revokeSessions(revokeTarget.id, stepUpToken))}
                />
            ) : null}
            {roleTarget ? (
                <UserRoleDialog
                    open
                    onClose={() => setRoleTarget(null)}
                    user={roleTarget}
                    onChangeRole={(body) => run(t('pages.users.dialogs.role.success'), () => usersAdminService.changeRole(roleTarget.id, body, stepUpToken))}
                />
            ) : null}
            {deleteTarget ? (
                <UserDeleteDialog
                    open
                    onClose={() => setDeleteTarget(null)}
                    user={deleteTarget}
                    onDelete={() => run(t('pages.users.dialogs.delete.success'), () => usersAdminService.delete(deleteTarget.id, stepUpToken))}
                />
            ) : null}
        </section>
    );
}
