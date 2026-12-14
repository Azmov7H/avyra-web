'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { toast } from '@/lib/toast';
import { adminErrorText, isStepUpRequired } from '@/features/admin/lib/admin-error';
import { useSetStepUpToken, useStepUpToken } from '@/features/admin/lib/step-up-context';
import { REASON_MIN } from '@/features/admin/services/admin-actions.service';

import { AdminActionDialog } from './admin-action-dialog';
import { ReasonField } from './reason-field';

/**
 * Shared shell for the quota and render write dialogs: reason field (10+ chars), step-up,
 * one Idempotency-Key per open dialog, error path that keeps the dialog open, refresh on success.
 */
export function AdminWriteDialog({
    open,
    onClose,
    title,
    description,
    consequence,
    submitLabel,
    successLabel,
    successMessage,
    valid = true,
    invalidMessage,
    call,
    children,
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    description: string;
    consequence: string;
    submitLabel: string;
    successLabel: string;
    /** Toast text built from the answer, when the call returns something worth showing. */
    successMessage?: (result: unknown) => string;
    valid?: boolean;
    invalidMessage?: string;
    call: (args: { reason: string; key: string; token: string | null }) => Promise<unknown>;
    children?: ReactNode;
}) {
    const t = useTranslations('admin');
    const router = useRouter();
    const token = useStepUpToken();
    const setStepUpToken = useSetStepUpToken();
    const [reason, setReason] = useState('');
    const [key] = useState(() => crypto.randomUUID());
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = async (mintedToken?: string) => {
        const trimmed = reason.trim();
        if (trimmed.length < REASON_MIN) {
            setError(t('pages.actions.reasonTooShort'));
            return;
        }
        if (!valid) {
            setError(invalidMessage ?? t('pages.actions.failed'));
            return;
        }
        setSubmitting(true);
        setError(null);
        try {
            const result = await call({ reason: trimmed, key, token: mintedToken ?? token ?? null });
            toast.success(successMessage ? successMessage(result) : successLabel);
            onClose();
            void router.refresh();
        } catch (err) {
            // A stale step-up is not a dead end: drop the token so the password
            // prompt comes back, keep every field as he typed it, and say why in
            // his language instead of showing the API's sentence.
            if (isStepUpRequired(err)) {
                setStepUpToken(null);
                setError(t('pages.actions.stepUpExpired'));
            } else {
                setError(adminErrorText(t, err));
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AdminActionDialog
            open={open}
            onOpenChange={(next) => {
                if (!next) onClose();
            }}
            title={title}
            description={description}
            consequence={consequence}
            submitLabel={submitLabel}
            onSubmit={() => void submit()}
            onStepUpMinted={(minted) => void submit(minted)}
            submitting={submitting}
            error={error}
            requiresStepUp
        >
            {children}
            <ReasonField value={reason} onChange={setReason} label={t('pages.actions.reasonLabel')} required />
        </AdminActionDialog>
    );
}
