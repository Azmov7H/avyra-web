'use client';

import * as React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

import { cn } from '@/lib/utils';

/**
 * The one feedback banner the auth pages use, so a post-redirect confirmation,
 * a cancelled provider sign-in and a failed submit all read the same way.
 *
 * The copy is always the caller's (the catalog's); this component owns only the
 * shape and the tone. `role` follows the tone: a failure interrupts, a
 * confirmation does not.
 */
type BannerTone = 'success' | 'error' | 'info';

const TONE_CLASSES: Record<BannerTone, string> = {
    success: 'border-success/30 bg-success/10 text-foreground',
    error: 'border-destructive/30 bg-destructive/10 text-destructive',
    info: 'border-border bg-muted/40 text-foreground',
};

const TONE_ICONS = {
    success: CheckCircle2,
    error: AlertCircle,
    info: Info,
} as const;

interface AuthBannerProps {
    tone: BannerTone;
    children: React.ReactNode;
    testId?: string;
    className?: string;
}

export function AuthBanner({ tone, children, testId, className }: AuthBannerProps) {
    const Icon = TONE_ICONS[tone];

    return (
        <div
            role={tone === 'error' ? 'alert' : 'status'}
            data-testid={testId}
            className={cn(
                'flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed',
                TONE_CLASSES[tone],
                className
            )}
        >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0">{children}</div>
        </div>
    );
}
