// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';

import enSettings from '../../../../messages/en/settings.json';
import { ApiError } from '@/lib/api-error';
import { DeleteAccountCard } from './delete-account-card';

const mocks = vi.hoisted(() => ({
    deleteAccount: vi.fn(),
    error: null as unknown,
}));

vi.mock('../hooks/use-settings', () => ({
    useDeleteAccount: () => ({
        mutate: mocks.deleteAccount,
        isPending: false,
        error: mocks.error,
    }),
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

function renderCard(props: {
    email: string;
    hasPassword: boolean;
    canConfirmDeletionWithAddress?: boolean;
    signInProviders?: string[];
}) {
    return render(
        <NextIntlClientProvider locale="en" messages={{ settings: enSettings }}>
            <DeleteAccountCard {...props} />
        </NextIntlClientProvider>
    );
}

beforeEach(() => {
    mocks.deleteAccount.mockReset();
    mocks.error = null;
});

/**
 * The card exists because the password confirmation was the only way to delete an
 * account, and an account created by Google/GitHub has a generated password nobody
 * has ever seen. What these pin: each account is asked for the proof it can give,
 * and nothing is sent until both the typed DELETE and the proof are there.
 */
describe('DeleteAccountCard', () => {
    it('asks a password account for its password, not its address', () => {
        renderCard({ email: 'person@example.com', hasPassword: true });
        fireEvent.click(screen.getByRole('button', { name: /delete my account/i }));

        expect(screen.getByLabelText(/your password/i)).toBeTruthy();
        expect(screen.queryByLabelText(/your account email/i)).toBeNull();
        expect(screen.queryByText(/you sign in with google/i)).toBeNull();
    });

    it('asks a provider-created account for its typed address, not a password', () => {
        renderCard({
            email: 'provider@example.com',
            hasPassword: false,
            canConfirmDeletionWithAddress: true,
            signInProviders: ['google'],
        });
        fireEvent.click(screen.getByRole('button', { name: /delete my account/i }));

        expect(screen.getByLabelText(/your account email/i)).toBeTruthy();
        expect(screen.queryByLabelText(/your password/i)).toBeNull();
        expect(screen.getByText(/you sign in with google/i)).toBeTruthy();
    });

    it('sends nothing until DELETE is typed', () => {
        renderCard({ email: 'person@example.com', hasPassword: true });
        fireEvent.click(screen.getByRole('button', { name: /delete my account/i }));

        fireEvent.change(screen.getByLabelText(/your password/i), {
            target: { value: 'Password123' },
        });
        const submit = screen.getByRole('button', { name: /^delete my account$/i, hidden: false });
        expect((submit as HTMLButtonElement).disabled).toBe(true);
        fireEvent.click(submit);
        expect(mocks.deleteAccount).not.toHaveBeenCalled();

        fireEvent.change(screen.getByLabelText(/type delete to confirm/i), {
            target: { value: 'DELETE' },
        });
        expect((submit as HTMLButtonElement).disabled).toBe(false);
    });

    it('closes a password account with the password it was given', () => {
        renderCard({ email: 'person@example.com', hasPassword: true });
        fireEvent.click(screen.getByRole('button', { name: /delete my account/i }));
        fireEvent.change(screen.getByLabelText(/type delete to confirm/i), {
            target: { value: 'DELETE' },
        });
        fireEvent.change(screen.getByLabelText(/your password/i), {
            target: { value: 'Password123' },
        });
        fireEvent.click(screen.getByRole('button', { name: /^delete my account$/i }));

        expect(mocks.deleteAccount).toHaveBeenCalledWith({ password: 'Password123' });
    });

    it('closes a provider account with the address on the account, and only that address', () => {
        renderCard({
            email: 'provider@example.com',
            hasPassword: false,
            canConfirmDeletionWithAddress: true,
            signInProviders: ['google'],
        });
        fireEvent.click(screen.getByRole('button', { name: /delete my account/i }));
        fireEvent.change(screen.getByLabelText(/type delete to confirm/i), {
            target: { value: 'DELETE' },
        });

        const proof = screen.getByLabelText(/your account email/i);
        fireEvent.change(proof, { target: { value: 'someone-else@example.com' } });
        const submit = screen.getByRole('button', { name: /^delete my account$/i });
        expect((submit as HTMLButtonElement).disabled).toBe(true);
        fireEvent.click(submit);
        expect(mocks.deleteAccount).not.toHaveBeenCalled();

        // The backend compares case-insensitively; the card must not be stricter.
        fireEvent.change(proof, { target: { value: 'Provider@Example.com' } });
        expect((submit as HTMLButtonElement).disabled).toBe(false);
        fireEvent.click(submit);
        expect(mocks.deleteAccount).toHaveBeenCalledWith({ email: 'Provider@Example.com' });
    });

    it('says why a refusal happened instead of a generic failure', () => {
        mocks.error = new ApiError({
            code: 'EMAIL_MISMATCH',
            message: 'That is not the email address on this account',
            status: 400,
        });
        renderCard({
            email: 'provider@example.com',
            hasPassword: false,
            canConfirmDeletionWithAddress: true,
            signInProviders: ['google'],
        });
        fireEvent.click(screen.getByRole('button', { name: /delete my account/i }));

        expect(screen.getByText(/that is not the email on this account/i)).toBeTruthy();
    });

    it('asks for the provider round-trip before offering the typed address', () => {
        renderCard({
            email: 'provider@example.com',
            hasPassword: false,
            canConfirmDeletionWithAddress: false,
            signInProviders: ['google'],
        });
        fireEvent.click(screen.getByRole('button', { name: /delete my account/i }));

        const confirm = screen.getByRole('link', { name: /confirm with google/i });
        expect(confirm.getAttribute('href')).toContain('/api/v1/auth/oauth/google');
        expect(confirm.getAttribute('href')).toContain('returnTo=%2Fsettings%3Ftab%3Dsecurity');
        // The address form and the delete button are not offered yet: the backend
        // would refuse them, so showing them would be a dead end.
        expect(screen.queryByLabelText(/your account email/i)).toBeNull();
        expect(screen.queryByRole('button', { name: /^delete my account$/i })).toBeNull();
    });

    it('names the provider the account actually signs in with', () => {
        renderCard({
            email: 'provider@example.com',
            hasPassword: false,
            canConfirmDeletionWithAddress: false,
            signInProviders: ['github'],
        });
        fireEvent.click(screen.getByRole('button', { name: /delete my account/i }));

        const confirm = screen.getByRole('link', { name: /confirm with github/i });
        expect(confirm.getAttribute('href')).toContain('/api/v1/auth/oauth/github');
    });

    it('can be cancelled without sending anything', () => {
        renderCard({ email: 'person@example.com', hasPassword: true });
        fireEvent.click(screen.getByRole('button', { name: /delete my account/i }));
        fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

        expect(screen.queryByLabelText(/type delete to confirm/i)).toBeNull();
        expect(mocks.deleteAccount).not.toHaveBeenCalled();
    });
});
