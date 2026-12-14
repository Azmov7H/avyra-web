'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { formatLocaleTag } from '@/lib/format';
import { useUrlLocale } from '@/i18n/locale';
import { Button } from '@/components/ui/button';
import { PermissionGate } from '@/features/admin/components/permission-gate';
import { CreditsGrantDialog } from '@/features/admin/components/credits-grant-dialog';
import { useAdminMe } from '@/features/admin/hooks/use-admin';
import type {
    AdminCreditAccountRow,
    AdminCreditsPage,
} from '@/features/admin/services/credits.admin.service';
import { TableScroll } from './table-scroll';

/**
 * Read-only credit balances. `available` is shown next to the balance because a
 * balance with credits held by a running job is not spendable, and that gap is
 * what makes a "I have credits but the button says no" report make sense.
 */
export function CreditsTable({ page }: { page: AdminCreditsPage }) {
    const t = useTranslations('admin');
    const locale = useUrlLocale();
    const router = useRouter();
    const searchParams = useSearchParams();
    const me = useAdminMe();
    const [grantOpen, setGrantOpen] = useState(false);

    const formatDate = (iso: string): string =>
        new Intl.DateTimeFormat(formatLocaleTag(locale), {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        }).format(new Date(iso));

    const goTo = (next: number) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('page', String(next));
        void router.push(`?${params.toString()}`);
    };

    return (
        <section className="space-y-3">
            <PermissionGate permission="credits.grant">
                <div className="flex justify-end">
                    <Button size="sm" onClick={() => setGrantOpen(true)}>
                        {t('pages.credits.grant.button')}
                    </Button>
                </div>
            </PermissionGate>
            <TableScroll><table className="w-full text-sm">
                <thead>
                    <tr className="border-b text-start text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <th className="py-2 pe-3 text-start">{t('pages.credits.columns.account')}</th>
                        <th className="hidden py-2 pe-3 text-start sm:table-cell">{t('pages.credits.columns.plan')}</th>
                        <th className="py-2 pe-3 text-start">{t('pages.credits.columns.balance')}</th>
                        <th className="py-2 pe-3 text-start">{t('pages.credits.columns.available')}</th>
                        <th className="py-2 pe-3 text-start">{t('pages.credits.columns.lastMovement')}</th>
                        <th className="hidden py-2 text-start sm:table-cell">{t('pages.credits.columns.resets')}</th>
                    </tr>
                </thead>
                <tbody>
                    {page.data.length === 0 ? (
                        <tr>
                            <td colSpan={6} className="py-6 text-center text-muted-foreground">
                                {t('pages.credits.empty')}
                            </td>
                        </tr>
                    ) : (
                        page.data.map((row: AdminCreditAccountRow) => (
                            <tr key={row.userId} className="border-b align-top">
                                <td className="py-2 pe-3">
                                    <div className="break-all">{row.userEmail}</div>
                                    <div className="break-all text-xs text-muted-foreground">{row.userId}</div>
                                </td>
                                <td className="hidden py-2 pe-3 sm:table-cell">{row.plan}</td>
                                <td className="py-2 pe-3">
                                    <div>{row.balance}</div>
                                    {row.held > 0 ? (
                                        <div className="text-xs text-muted-foreground">
                                            {t('pages.credits.held', { count: row.held })}
                                        </div>
                                    ) : null}
                                </td>
                                <td className="py-2 pe-3">{row.balance - row.held}</td>
                                <td className="py-2 pe-3 text-xs text-muted-foreground">
                                    {row.lastMovement
                                        ? `${row.lastMovement.kind} ${row.lastMovement.amount > 0 ? '+' : ''}${row.lastMovement.amount} (${formatDate(row.lastMovement.createdAt)})`
                                        : t('pages.credits.noMovement')}
                                </td>
                                <td className="hidden py-2 text-xs text-muted-foreground sm:table-cell">
                                    {formatDate(row.resetAt)}
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table></TableScroll>
            {page.meta.totalPages > 1 ? (
                <div className="flex items-center justify-end gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!page.meta.hasPrevPage}
                        onClick={() => goTo(page.meta.page - 1)}
                    >
                        {t('pages.credits.previous')}
                    </Button>
                    <span className="text-xs text-muted-foreground">
                        {t('pages.credits.pageOf', {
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
                        {t('pages.credits.next')}
                    </Button>
                </div>
            ) : null}
            {grantOpen ? (
                <CreditsGrantDialog
                    open
                    onClose={() => setGrantOpen(false)}
                    currentUserEmail={me?.email ?? null}
                />
            ) : null}
        </section>
    );
}
