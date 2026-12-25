'use client';

import * as React from 'react';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toApiError } from '@/lib/api-error';
import { useDeleteAccount } from '../hooks/use-settings';

interface DeleteAccountCardProps {
    /** The address on the account. Shown, and typed back, for a provider account. */
    email: string;
    /**
     * Whether the provider proved this person's identity in the last few minutes. The
     * backend refuses the typed address without it (REAUTH_REQUIRED), so the card asks
     * for the round-trip first rather than offering a form that would be refused.
     */
    canConfirmDeletionWithAddress?: boolean;
    /** The providers this account signs in with (`google`, `github`). */
    signInProviders?: string[];
    /**
     * Whether this account has a password the person chose. False for an account
     * created by Google/GitHub: its password was generated and never shown, so the
     * card asks for the confirmation that account can actually give - its own
     * address, typed by hand - instead of a password nobody has.
     */
    hasPassword: boolean;
}

/**
 * Closing the account (Settings -> Security, the last card on the page).
 *
 * Both confirmations destroy the same things; which one is offered depends on the
 * account. A password account proves itself with the password it signs in with. An
 * account created by a provider proves itself with the address the provider verified,
 * typed by hand. Before this, only the password confirmation existed, which made
 * deletion impossible for exactly the users provider sign-in brings in.
 *
 * Two steps always: the typed confirmation, then the proof. Neither alone deletes.
 */
const PROVIDER_LABELS: Record<string, string> = {
    google: 'Google',
    github: 'GitHub',
};

export function DeleteAccountCard({
    email,
    hasPassword,
    canConfirmDeletionWithAddress = false,
    signInProviders = [],
}: DeleteAccountCardProps) {
    const t = useTranslations('settings');
    const { mutate: deleteAccount, isPending, error } = useDeleteAccount();

    const [open, setOpen] = React.useState(false);
    const [confirmation, setConfirmation] = React.useState('');
    const [proof, setProof] = React.useState('');

    // The provider the account signs in with, which is what the round-trip goes through.
    const provider = signInProviders[0] ?? 'google';
    const providerLabel = PROVIDER_LABELS[provider] ?? provider;
    const needsRoundTrip = !hasPassword && !canConfirmDeletionWithAddress;

    const confirmationMatches = confirmation.trim() === 'DELETE';
    const proofMatches = hasPassword ? proof.length > 0 : proof.trim().toLowerCase() === email.trim().toLowerCase();
    const canSubmit = confirmationMatches && proofMatches && !isPending;

    const failure = error ? toApiError(error, t('security.deleteAccount.error.fallback')) : null;
    const failureKey =
        failure?.code === 'EMAIL_MISMATCH'
            ? 'emailMismatch'
            : failure?.code === 'EMAIL_REQUIRED'
              ? 'emailRequired'
              : failure?.code === 'PASSWORD_REQUIRED'
                ? 'passwordRequired'
                : failure?.code === 'REAUTH_REQUIRED'
                  ? 'reauthRequired'
                  : failure?.status === 401
                    ? 'wrongPassword'
                    : 'fallback';
    const failureMessage = failure ? t(`security.deleteAccount.error.${failureKey}`) : null;

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        if (!canSubmit) return;
        deleteAccount(hasPassword ? { password: proof } : { email: proof });
    };

    return (
        <Card className="border-destructive/40">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                    <Trash2 className="h-4 w-4" />
                    {t('security.deleteAccount.title')}
                </CardTitle>
                <CardDescription>{t('security.deleteAccount.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <ul className="list-disc space-y-1 ps-5 text-sm text-muted-foreground">
                    <li>{t('security.deleteAccount.deletesProjects')}</li>
                    <li>{t('security.deleteAccount.deletesFiles')}</li>
                    <li>{t('security.deleteAccount.keepsTombstone')}</li>
                </ul>

                {!open ? (
                    <Button
                        type="button"
                        variant="outline"
                        className="gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setOpen(true)}
                    >
                        <Trash2 className="h-4 w-4" />
                        {t('security.deleteAccount.open')}
                    </Button>
                ) : (
                    <form onSubmit={submit} className="space-y-4" noValidate>
                        <Alert variant="destructive">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertTitle>{t('security.deleteAccount.warningTitle')}</AlertTitle>
                            <AlertDescription>{t('security.deleteAccount.warningBody')}</AlertDescription>
                        </Alert>

                        <div className="space-y-2">
                            <Label htmlFor="delete-account-confirm">
                                {t('security.deleteAccount.confirmLabel')}
                            </Label>
                            <Input
                                id="delete-account-confirm"
                                value={confirmation}
                                onChange={(event) => setConfirmation(event.target.value)}
                                placeholder="DELETE"
                                autoComplete="off"
                                dir="ltr"
                                className="h-11"
                            />
                        </div>

                        {needsRoundTrip ? (
                            <div className="space-y-3">
                                <p className="text-sm text-muted-foreground">
                                    {t('security.deleteAccount.reauthBody', { provider: providerLabel })}
                                </p>
                                <Button type="button" variant="outline" className="h-11" asChild>
                                    <a
                                        href={`/api/v1/auth/oauth/${provider}?returnTo=${encodeURIComponent('/settings?tab=security')}`}
                                    >
                                        {t('security.deleteAccount.reauthButton', { provider: providerLabel })}
                                    </a>
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <Label htmlFor="delete-account-proof">
                                    {hasPassword
                                        ? t('security.deleteAccount.passwordLabel')
                                        : t('security.deleteAccount.emailLabel')}
                                </Label>
                                <Input
                                    id="delete-account-proof"
                                    type={hasPassword ? 'password' : 'email'}
                                    value={proof}
                                    onChange={(event) => setProof(event.target.value)}
                                    placeholder={hasPassword ? undefined : email}
                                    autoComplete={hasPassword ? 'current-password' : 'off'}
                                    dir="ltr"
                                    className="h-11"
                                />
                                {!hasPassword && (
                                    <p className="text-sm text-muted-foreground">
                                        {t('security.deleteAccount.emailHint')}
                                    </p>
                                )}
                            </div>
                        )}

                        {failureMessage && (
                            <Alert variant="destructive">
                                <AlertDescription>{failureMessage}</AlertDescription>
                            </Alert>
                        )}

                        <div className="flex flex-wrap gap-3">
                            {!needsRoundTrip && (
                            <Button type="submit" variant="destructive" className="h-11" disabled={!canSubmit}>
                                {isPending ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    t('security.deleteAccount.submit')
                                )}
                            </Button>
                            )}
                            <Button
                                type="button"
                                variant="ghost"
                                className="h-11"
                                onClick={() => {
                                    setOpen(false);
                                    setConfirmation('');
                                    setProof('');
                                }}
                                disabled={isPending}
                            >
                                {t('security.deleteAccount.cancel')}
                            </Button>
                        </div>
                    </form>
                )}
            </CardContent>
        </Card>
    );
}
