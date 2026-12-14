'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    creditsAdminService,
    isValidGrantAmount,
    type CreditGrantResult,
} from '@/features/admin/services/credits.admin.service';
import { usersAdminService, type AdminUserRow } from '@/features/admin/services/users.admin.service';

import { AdminWriteDialog } from './admin-write-dialog';

/**
 * `POST /admin/credits/grant` — the one credit write the panel has (spec §6.4).
 *
 * The account list comes from `GET /admin/users`, not from the table behind
 * this dialog: a person without a credit account yet is exactly who a grant is
 * for, and they have no row to click. The endpoint refuses a grant to the
 * caller's own account, so the current admin's own row is left out rather than
 * offered and then rejected.
 */
export function CreditsGrantDialog({
    open,
    onClose,
    currentUserEmail,
}: {
    open: boolean;
    onClose: () => void;
    currentUserEmail?: string | null;
}) {
    const t = useTranslations('admin');
    const [users, setUsers] = useState<AdminUserRow[]>([]);
    // Mounted only while the dialog is open, so the first load is in flight
    // from the start rather than flipped on inside the effect.
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);
    const [userId, setUserId] = useState('');
    const [amount, setAmount] = useState('');

    useEffect(() => {
        let cancelled = false;
        usersAdminService
            .list({ limit: 100, sortBy: 'email', sortOrder: 'asc' })
            .then((page) => {
                if (cancelled) return;
                setUsers(page.data.filter((row: AdminUserRow) => row.email !== currentUserEmail));
            })
            .catch((error: unknown) => {
                if (cancelled) return;
                // The server's own words, not a guess about why it answered.
                setLoadError(error instanceof Error && error.message ? error.message : t('pages.credits.grant.userLoadFailed'));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [currentUserEmail, attempt, t]);

    const parsed = Number(amount);
    const amountValid = amount.trim() !== '' && isValidGrantAmount(parsed);

    return (
        <AdminWriteDialog
            open={open}
            onClose={() => {
                setUserId('');
                setAmount('');
                onClose();
            }}
            title={t('pages.credits.grant.title')}
            description={t('pages.credits.grant.description')}
            consequence={t('pages.credits.grant.consequence')}
            submitLabel={t('pages.credits.grant.confirm')}
            successLabel={t('pages.credits.grant.successFallback')}
            successMessage={(result) =>
                t('pages.credits.grant.success', {
                    amount: (result as CreditGrantResult).amount,
                    balance: (result as CreditGrantResult).balance,
                })
            }
            valid={Boolean(userId) && amountValid}
            invalidMessage={
                !userId
                    ? t('pages.credits.grant.chooseUser')
                    : t('pages.credits.grant.amountInvalid')
            }
            call={({ reason, key, token }) =>
                creditsAdminService.grant({ userId, amount: parsed, reason }, key, token)
            }
        >
            <div className="space-y-1.5">
                <Label htmlFor="credit-grant-user" className="text-sm text-muted-foreground">
                    {t('pages.credits.grant.userLabel')}
                </Label>
                <Select value={userId} onValueChange={setUserId} disabled={loading || Boolean(loadError)}>
                    <SelectTrigger id="credit-grant-user" className="w-full">
                        <SelectValue placeholder={t('pages.credits.grant.userPlaceholder')} />
                    </SelectTrigger>
                    <SelectContent>
                        {users.map((row) => (
                            <SelectItem key={row.id} value={row.id}>
                                {row.email}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {loading ? (
                    <p className="text-xs text-muted-foreground">{t('pages.credits.grant.userLoading')}</p>
                ) : null}
                {loadError ? (
                    <div className="flex items-start gap-2">
                        <p className="text-xs text-destructive">{loadError}</p>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                                setLoadError(null);
                                setLoading(true);
                                setAttempt((n) => n + 1);
                            }}
                        >
                            {t('pages.credits.grant.retry')}
                        </Button>
                    </div>
                ) : null}
            </div>
            <div className="space-y-1.5">
                <Label htmlFor="credit-grant-amount" className="text-sm text-muted-foreground">
                    {t('pages.credits.grant.amountLabel')}
                </Label>
                <Input
                    id="credit-grant-amount"
                    inputMode="numeric"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                />
                <p className="text-xs text-muted-foreground">{t('pages.credits.grant.amountHint')}</p>
            </div>
        </AdminWriteDialog>
    );
}
