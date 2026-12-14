'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { formatLocaleTag } from '@/lib/format';
import { useUrlLocale } from '@/i18n/locale';
import { Button } from '@/components/ui/button';
import { PermissionGate } from '@/features/admin/components/permission-gate';
import { QuotaAdjustDialog, QuotaResetDialog } from '@/features/admin/components/quota-action-dialogs';
import { StatusBadge } from '@/features/admin/components/status-badge';
import type { AdminPageMeta, AdminQuotaRow } from '@/features/admin/services/quotas.admin.service';
import { AdminTable, type AdminTableColumn } from './admin-table';
import { RowMenu } from './row-menu';

/** Share of the limit already used, 0 to 100. A zero limit reads as full. */
export function quotaPercent(used: number, limit: number): number {
    if (limit <= 0) return 100;
    return Math.max(0, Math.min(100, Math.round((used / limit) * 100)));
}

/** Read-only quotas table with a usage bar and page controls. */
export function QuotasTable({ rows, meta }: { rows: AdminQuotaRow[]; meta: AdminPageMeta }) {
    const t = useTranslations('admin');
    const locale = useUrlLocale();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [action, setAction] = useState<{ kind: 'reset' | 'adjust'; row: AdminQuotaRow } | null>(null);

    const formatDate = (iso: string): string =>
        new Intl.DateTimeFormat(formatLocaleTag(locale), { year: 'numeric', month: 'short', day: 'numeric' }).format(
            new Date(iso),
        );

    const goTo = (page: number) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('page', String(page));
        void router.push(`?${params.toString()}`);
    };

    // Phone width keeps the account, what it is for, how much is used and the
    // actions; plan, month and reset date come back from sm upwards.
    const columns: AdminTableColumn[] = [
        { key: 'user', label: t('pages.quotas.columns.user') },
        { key: 'plan', label: t('pages.quotas.columns.plan'), tier: 'sm' },
        { key: 'feature', label: t('pages.quotas.columns.feature'), tier: 'sm' },
        { key: 'month', label: t('pages.quotas.columns.month'), tier: 'md' },
        { key: 'usage', label: t('pages.quotas.columns.usage') },
        { key: 'remaining', label: t('pages.quotas.columns.remaining'), tier: 'sm' },
        { key: 'resetAt', label: t('pages.quotas.columns.resetAt'), tier: 'md' },
        { key: 'actions', label: '', className: '' },
    ];

    return (
        <section className="space-y-3">
            <AdminTable columns={columns}>
                    {rows.length === 0 ? (
                        <tr>
                            <td colSpan={8} className="py-8 text-center text-muted-foreground">
                                {t('pages.quotas.list.empty')}
                            </td>
                        </tr>
                    ) : (
                        rows.map((row) => {
                            const percent = quotaPercent(row.used, row.limit);
                            return (
                                <tr key={`${row.userId}-${row.month}-${row.feature}`} className="border-b hover:bg-accent/40">
                                    <td className="py-2 pe-3 font-mono text-xs">
                                        <div className="max-w-[9rem] truncate">{row.userEmail || row.userId}</div>
                                    </td>
                                    <td className="hidden py-2 pe-3 capitalize sm:table-cell">{row.plan}</td>
                                    <td className="hidden py-2 pe-3 font-mono text-xs sm:table-cell">{row.feature}</td>
                                    <td className="hidden py-2 pe-3 md:table-cell">{row.month}</td>
                                    <td className="py-2 pe-3">
                                        <div className="flex items-center gap-2">
                                            <div
                                                className="h-2 w-16 shrink-0 overflow-hidden rounded bg-muted sm:w-24"
                                                role="progressbar"
                                                aria-valuemin={0}
                                                aria-valuemax={100}
                                                aria-valuenow={percent}
                                            >
                                                <div
                                                    className={row.exhausted ? 'h-full bg-destructive' : 'h-full bg-primary'}
                                                    style={{ width: `${percent}%` }}
                                                />
                                            </div>
                                            <span className="whitespace-nowrap tabular-nums">
                                                {row.used} / {row.limit}
                                            </span>
                                            {row.exhausted ? (
                                                <StatusBadge status="failed" label={t('pages.quotas.list.exhausted')} />
                                            ) : null}
                                        </div>
                                    </td>
                                    <td className="hidden py-2 pe-3 tabular-nums sm:table-cell">{row.remaining}</td>
                                    <td className="hidden py-2 pe-3 md:table-cell">{formatDate(row.resetAt)}</td>
                                    <td className="whitespace-nowrap py-2">
                                        <PermissionGate permission="quotas.write">
                                            {/* One menu per row so the table fits a phone. */}
                                            <RowMenu
                                                label={t('pages.users.columns.actions')}
                                                items={[
                                                    {
                                                        key: 'reset',
                                                        label: t('pages.actions.quotaReset.button'),
                                                        onSelect: () => setAction({ kind: 'reset', row }),
                                                    },
                                                    {
                                                        key: 'adjust',
                                                        label: t('pages.actions.quotaAdjust.button'),
                                                        onSelect: () => setAction({ kind: 'adjust', row }),
                                                    },
                                                ]}
                                            />
                                        </PermissionGate>
                                    </td>
                                </tr>
                            );
                        })
                    )}
            </AdminTable>
            {meta.totalPages > 1 ? (
                <div className="flex items-center justify-between text-sm">
                    <Button size="sm" variant="outline" disabled={!meta.hasPrevPage} onClick={() => goTo(meta.page - 1)}>
                        {t('pages.quotas.list.previous')}
                    </Button>
                    <span>{t('pages.quotas.list.page', { page: meta.page, total: meta.totalPages })}</span>
                    <Button size="sm" variant="outline" disabled={!meta.hasNextPage} onClick={() => goTo(meta.page + 1)}>
                        {t('pages.quotas.list.next')}
                    </Button>
                </div>
            ) : null}
            {action?.kind === 'reset' ? (
                <QuotaResetDialog open onClose={() => setAction(null)} row={action.row} />
            ) : null}
            {action?.kind === 'adjust' ? (
                <QuotaAdjustDialog open onClose={() => setAction(null)} row={action.row} />
            ) : null}
        </section>
    );
}
