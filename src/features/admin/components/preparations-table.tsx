'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { formatLocaleTag } from '@/lib/format';
import { useUrlLocale } from '@/i18n/locale';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/features/admin/components/status-badge';
import type {
    AdminPreparationRow,
    AdminPreparationsPage,
} from '@/features/admin/services/preparations.admin.service';
import { AdminTable, type AdminTableColumn } from './admin-table';

/**
 * Read-only preparation runs table. Each row shows the project, the run status,
 * every resource with its attempts, and the last error a resource reported — the
 * evidence a stuck or failing step leaves behind.
 */
export function PreparationsTable({ page }: { page: AdminPreparationsPage }) {
    const t = useTranslations('admin');
    const locale = useUrlLocale();
    const router = useRouter();
    const searchParams = useSearchParams();

    const formatDate = (iso: string): string =>
        new Intl.DateTimeFormat(formatLocaleTag(locale), {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }).format(new Date(iso));

    const goTo = (next: number) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('page', String(next));
        void router.push(`?${params.toString()}`);
    };

    const columns: AdminTableColumn[] = [
        { key: 'project', label: t('pages.preparations.columns.project') },
        { key: 'status', label: t('pages.preparations.columns.status') },
        { key: 'resources', label: t('pages.preparations.columns.resources') },
        { key: 'error', label: t('pages.preparations.columns.error'), tier: 'sm' },
        { key: 'updated', label: t('pages.preparations.columns.updated'), tier: 'sm', className: '' },
    ];

    return (
        <section className="space-y-3">
            <AdminTable columns={columns}>
                    {page.data.length === 0 ? (
                        <tr>
                            <td colSpan={5} className="py-6 text-center text-muted-foreground">
                                {t('pages.preparations.empty')}
                            </td>
                        </tr>
                    ) : (
                        page.data.map((row: AdminPreparationRow) => (
                            <tr key={row.id} className="border-b align-top">
                                <td className="py-2 pe-3">
                                    <div className="font-medium">{row.title || row.projectId}</div>
                                    <div className="break-all text-xs text-muted-foreground">{row.projectId}</div>
                                </td>
                                <td className="py-2 pe-3">
                                    <StatusBadge status={row.status} />
                                </td>
                                <td className="py-2 pe-3">
                                    <ul className="space-y-1">
                                        {row.resources.map((resource) => (
                                            <li key={resource.kind} className="flex items-center gap-2">
                                                <span className="text-xs text-muted-foreground">
                                                    {t(`pages.preparations.kinds.${resource.kind}` as never)}
                                                </span>
                                                <StatusBadge status={resource.status} />
                                                <span className="text-xs text-muted-foreground">
                                                    {t('pages.preparations.attempts', {
                                                        count: resource.attempts,
                                                    })}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </td>
                                <td className="hidden py-2 pe-3 text-xs sm:table-cell">
                                    {row.lastError ? (
                                        <span className="text-destructive">{row.lastError}</span>
                                    ) : (
                                        <span className="text-muted-foreground">
                                            {t('pages.preparations.noError')}
                                        </span>
                                    )}
                                </td>
                                <td className="hidden py-2 text-xs text-muted-foreground sm:table-cell">
                                    {formatDate(row.updatedAt)}
                                </td>
                            </tr>
                        ))
                    )}
            </AdminTable>
            {page.meta.totalPages > 1 ? (
                <div className="flex items-center justify-end gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!page.meta.hasPrevPage}
                        onClick={() => goTo(page.meta.page - 1)}
                    >
                        {t('pages.preparations.previous')}
                    </Button>
                    <span className="text-xs text-muted-foreground">
                        {t('pages.preparations.pageOf', {
                            page: page.meta.page,
                            totalPages: page.meta.totalPages,
                        })}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!page.meta.hasNextPage}
                        onClick={() => goTo(page.meta.page + 1)}
                    >
                        {t('pages.preparations.next')}
                    </Button>
                </div>
            ) : null}
        </section>
    );
}
