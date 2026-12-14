// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';

import enAdmin from '../../../../messages/en/admin.json';

vi.mock('next/navigation', () => ({
    useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

import { AdminWriteDialog } from './admin-write-dialog';
import { StepUpProvider } from '../lib/step-up-context';

const renderDialog = (call: (args: { reason: string; key: string; token: string | null }) => Promise<unknown>) =>
    render(
        <NextIntlClientProvider locale="en" messages={{ admin: enAdmin }}>
            <StepUpProvider initialToken="stale-token">
                <AdminWriteDialog
                    open
                    onClose={() => undefined}
                    title="Grant credits"
                    description="Add credits to one account."
                    consequence="The credits are spendable as soon as they land."
                    submitLabel="Grant credits"
                    successLabel="Credits granted."
                    call={call}
                />
            </StepUpProvider>
        </NextIntlClientProvider>,
    );

const reasonBox = () => document.querySelector('textarea') as HTMLTextAreaElement;

const typeReason = (text: string) => {
    fireEvent.change(reasonBox(), { target: { value: text } });
};

describe('a write refused for a stale step-up', () => {
    it('asks for the password again instead of showing the API sentence, and keeps what was typed', async () => {
        const call = vi.fn(async () => {
            throw Object.assign(new Error('A fresh step-up token is required for this action'), {
                code: 'STEP_UP_REQUIRED',
                status: 403,
            });
        });
        renderDialog(call);

        typeReason('رصيد تعويضي عن محاولة فاشلة');
        fireEvent.click(screen.getByRole('button', { name: 'Grant credits' }));

        expect(await screen.findByText(enAdmin.pages.actions.stepUpExpired)).toBeTruthy();
        expect(screen.queryByText(/step-up token is required/)).toBeNull();
        // The prompt is back, so the next thing he does is enter the password.
        expect(screen.getByText(enAdmin.components.stepUpPrompt.password)).toBeTruthy();
        // Nothing he typed was thrown away.
        expect(reasonBox().value).toBe('رصيد تعويضي عن محاولة فاشلة');
    });

    it('sends the token it was given', async () => {
        const call = vi.fn(async () => ({ balance: 125 }));
        renderDialog(call);

        typeReason('رصيد تعويضي عن محاولة فاشلة');
        fireEvent.click(screen.getByRole('button', { name: 'Grant credits' }));

        await waitFor(() => expect(call).toHaveBeenCalledTimes(1));
        expect((call.mock.calls[0] as unknown as [{ token: string | null }])[0].token).toBe('stale-token');
    });

    it('shows a translated message for any other refusal', async () => {
        const call = vi.fn(async () => {
            throw Object.assign(new Error('amount exceeds credits.adminGrantMax (100)'), {
                code: 'BAD_REQUEST',
                status: 400,
            });
        });
        renderDialog(call);

        typeReason('رصيد تعويضي عن محاولة فاشلة');
        fireEvent.click(screen.getByRole('button', { name: 'Grant credits' }));

        expect(await screen.findByText(enAdmin.errors.BAD_REQUEST)).toBeTruthy();
        expect(screen.queryByText(/adminGrantMax/)).toBeNull();
    });
});
