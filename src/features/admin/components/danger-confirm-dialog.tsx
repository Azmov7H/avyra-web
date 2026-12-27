'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
/**
 * `DangerConfirmDialog` (spec §7.2): type-to-confirm for destructive actions
 * ("role changes, deletion, and large grants" — spec §3.3). The confirm
 * button stays disabled until the typed value matches the target (trimmed,
 * case-insensitive — emails are case-insensitive in practice).
 */
/**
 * What a typed confirmation is compared as.
 *
 * Two strings that look identical on screen are not equal to `===`: an Arabic-Indic digit beside a
 * Latin one, an invisible bidi mark the keyboard or the clipboard left in the field, or a
 * non-breaking space pasted from a document. The dialog refused the exact string it printed because
 * of that, and the refusal showed nothing about why. So both sides are normalised the same way -
 * NFKC, the invisible marks removed, whitespace collapsed - and the failure says what arrived.
 */
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u061C\uFEFF]/g;

/**
 * Arabic-Indic digits, folded to the Latin ones.
 *
 * NFKC does not touch them: they are separate characters, not compatibility forms. But a person
 * typing a quantity on an Arabic keyboard produces them, and "١٢٣" is the same number as "123" to
 * everyone except a string comparison.
 */
const ARABIC_INDIC = /[\u0660-\u0669\u06F0-\u06F9]/g;
const foldDigits = (value: string): string =>
    value.replace(ARABIC_INDIC, (digit) => {
        const code = digit.codePointAt(0) ?? 0;
        return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
    });

export const normaliseConfirmation = (value: string): string =>
    foldDigits(value.normalize('NFKC')).replace(INVISIBLE, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** The same string with the characters that do not print made visible, for the failure message. */
export const showInvisible = (value: string): string =>
    value
        .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u061C\uFEFF]/g, (mark) => {
            return `⟨${mark.codePointAt(0)?.toString(16).toUpperCase().padStart(4, '0')}⟩`;
        })
        .replace(/ /g, '␠');

export function DangerConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    consequence,
    target,
    confirmLabel,
    onConfirm,
    submitting,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    /** One-sentence warning shown between the description and the input. */
    consequence?: string;
    /** Email or name the caller asks the operator to type. */
    target: string;
    confirmLabel: string;
    onConfirm: () => void;
    submitting?: boolean;
}) {
    const t = useTranslations('admin');
    const [typed, setTyped] = useState('');
    const matches =
        normaliseConfirmation(typed).length > 0 && normaliseConfirmation(typed) === normaliseConfirmation(target);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                {consequence ? <p className="text-sm text-destructive">{consequence}</p> : null}
                <div className="space-y-1.5">
                    <Label className="text-sm">{t('components.dangerConfirmDialog.typeLabel')}</Label>
                    <Input
                        value={typed}
                        onChange={(event) => setTyped(event.target.value)}
                        autoComplete="off"
                        className={cn(!matches && typed.length > 0 ? 'border-destructive' : undefined)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' && matches) onConfirm();
                        }}
                    />
                    {typed.length > 0 && !matches ? (
                        <p role="alert" className="text-xs text-destructive">
                            {t('components.dangerConfirmDialog.mismatch', { received: showInvisible(typed) })}
                        </p>
                    ) : null}
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        {t('components.adminActionDialog.cancel')}
                    </Button>
                    <Button variant="destructive" onClick={onConfirm} disabled={!matches || submitting}>
                        {submitting
                            ? t('components.adminActionDialog.submitting')
                            : confirmLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
