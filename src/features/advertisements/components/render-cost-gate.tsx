'use client';

import { useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useBillingSummary, useCreditEstimate } from '@/features/billing/hooks/use-billing';

/**
 * What a render costs, from the server's own numbers, shown BEFORE the click, with a second explicit
 * confirmation. Today a render consumes one unit of the plan's render allowance (refunded if the render
 * fails or is cancelled) and holds no credits while the price is unpublished. If the server cannot confirm
 * the cost, the action stays blocked and says so.
 */
export function RenderCostGate({
    label,
    pendingLabel,
    pending,
    disabled,
    blockedReason,
    onConfirm,
    children,
}: {
    label: string;
    pendingLabel: string;
    pending: boolean;
    disabled: boolean;
    /**
     * Why the button cannot be pressed, in the user's words. A disabled control with no reason is
     * the one thing a person cannot report and cannot work around, so every blocked state names
     * itself under the button rather than looking like a dead control.
     */
    blockedReason?: string | null;
    onConfirm: () => void;
    children?: ReactNode;
}) {
    const t = useTranslations('advertisements');
    const estimate = useCreditEstimate('ads.render');
    const summary = useBillingSummary();
    const [confirming, setConfirming] = useState(false);

    const quote = estimate.data;
    const limit = summary.data?.quota?.['ads.render'];
    const used = summary.data?.usage.find((row) => row.feature === 'ads.render')?.used ?? 0;
    const allowanceKnown = summary.isSuccess && typeof limit === 'number';
    const cost = estimate.isLoading ? 'loading' : quote ? 'known' : 'unknown';
    // No confirmed quote, no render: an unknown cost is not treated as no cost.
    const blocked = disabled || pending || cost !== 'known';

    return (
        <div className="space-y-3">
            <Alert>
                <AlertDescription className="space-y-1" role="note" aria-label={t('render.cost.title')}>
                    <p className="font-medium">{t('render.cost.title')}</p>
                    {cost === 'loading' ? <p>{t('render.cost.loading')}</p> : null}
                    {cost === 'unknown' ? <p>{t('render.cost.unknown')}</p> : null}
                    {quote ? (
                        <>
                            <p>
                                {allowanceKnown
                                    ? t('render.cost.allowance', { used, limit: limit as number })
                                    : t('render.cost.allowanceUnknown')}
                            </p>
                            <p>
                                {quote.pricePending
                                    ? t('render.cost.pricePending')
                                    : t('render.cost.credits', { credits: quote.creditCost })}
                            </p>
                        </>
                    ) : null}
                    {quote?.renderCapacity?.exhausted ? (
                        <p className="font-medium" role="status">
                            {t('render.cost.capacityExhausted', {
                                date: new Date(quote.renderCapacity.resetAt).toISOString().slice(0, 10),
                            })}
                        </p>
                    ) : null}
                </AlertDescription>
            </Alert>
            {children}
            {blocked && blockedReason ? (
                <p className="text-xs text-muted-foreground" role="status">
                    {blockedReason}
                </p>
            ) : null}
            {pending ? (
                <p className="text-xs text-muted-foreground" role="status">
                    {t('render.startPending')}
                </p>
            ) : null}
            {!confirming ? (
                <Button className="h-10" disabled={blocked} onClick={() => setConfirming(true)}>
                    {label}
                </Button>
            ) : (
                <div className="flex flex-wrap gap-2">
                    <Button
                        className="h-10"
                        disabled={blocked}
                        onClick={() => {
                            setConfirming(false);
                            onConfirm();
                        }}
                    >
                        {pending ? <Loader2 className="me-2 size-4 animate-spin" aria-hidden="true" /> : null}
                        {pending ? pendingLabel : t('render.cost.confirm')}
                    </Button>
                    <Button variant="outline" className="h-10" onClick={() => setConfirming(false)}>
                        {t('render.cost.cancel')}
                    </Button>
                </div>
            )}
        </div>
    );
}
