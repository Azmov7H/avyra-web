// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';

import enAdmin from '../../../../messages/en/admin.json';

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn() }),
    useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/i18n/locale', () => ({ useUrlLocale: () => 'en' }));

import { CreditsTable } from './credits-table';

const page = {
    data: [
        {
            userId: '6b11971a7cb9d40c1f4294fd',
            userEmail: 'alihak31328+avyraqa1@gmail.com',
            plan: 'starter',
            balance: 12,
            held: 3,
            period: '2026-12',
            resetAt: '2027-01-01T00:00:00.000Z',
            updatedAt: '2026-12-05T09:00:00.000Z',
            lastMovement: { kind: 'ads.render', amount: -1, createdAt: '2026-12-05T09:00:00.000Z' },
        },
        {
            userId: '6b11971a7cb9d40c1f429400',
            userEmail: 'fresh@avyra.test',
            plan: 'starter',
            balance: 84,
            held: 0,
            period: '2026-12',
            resetAt: '2027-01-01T00:00:00.000Z',
            updatedAt: '2026-12-04T09:00:00.000Z',
            lastMovement: null,
        },
    ],
    meta: { page: 1, limit: 50, total: 2, totalPages: 1, hasNextPage: false, hasPrevPage: false },
};

const renderTable = (input = page) =>
    render(
        <NextIntlClientProvider locale="en" messages={{ admin: enAdmin }}>
            <CreditsTable page={input} />
        </NextIntlClientProvider>
    );

describe('CreditsTable', () => {
    it('shows the balance, what is held and what is actually available', () => {
        renderTable();

        expect(screen.getByText('12')).toBeInTheDocument();
        expect(screen.getByText('3 held')).toBeInTheDocument();
        expect(screen.getByText('9')).toBeInTheDocument();
    });

    it('shows the last movement with its sign', () => {
        renderTable();

        expect(screen.getByText(/ads\.render -1/)).toBeInTheDocument();
    });

    it('says an account has no movements rather than leaving the cell empty', () => {
        renderTable();

        expect(screen.getByText('No movement yet')).toBeInTheDocument();
    });

    it('renders the empty state rather than an empty table', () => {
        renderTable({ data: [], meta: page.meta });

        expect(screen.getByText('No credit accounts match this filter')).toBeInTheDocument();
    });
});

describe('grant dialog', () => {
    it('opens from the grant button and asks for account, amount and reason', async () => {
        const { AdminMeProvider } = await import('./admin-me-provider');
        const { StepUpProvider } = await import('../lib/step-up-context');
        const me = {
            id: '6b1b38cf6f6800ad11de1c6b',
            email: 'admin@avyra.test',
            firstName: 'A',
            lastName: 'D',
            role: 'super_admin' as const,
            plan: 'studio',
            emailVerified: true,
            onboardingCompleted: true,
            onboardingStep: 5,
            permissions: ['credits.read', 'credits.grant'],
            createdAt: new Date('2026-12-10T00:00:00Z'),
            updatedAt: new Date('2026-12-10T00:00:00Z'),
        };
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ success: true, data: { data: [], meta: {} } }) })),
        );

        render(
            <NextIntlClientProvider locale="en" messages={{ admin: enAdmin }}>
                <AdminMeProvider value={me}>
                    <StepUpProvider>
                        <CreditsTable page={page} />
                    </StepUpProvider>
                </AdminMeProvider>
            </NextIntlClientProvider>,
        );

        fireEvent.click(screen.getByRole('button', { name: enAdmin.pages.credits.grant.button }));
        // The button and the dialog title share the same words, so assert on the
        // parts only the dialog has.
        expect(await screen.findByText(enAdmin.pages.credits.grant.amountHint)).toBeTruthy();
        expect(screen.getByText(enAdmin.pages.credits.grant.userLabel, { selector: 'label' })).toBeTruthy();
        expect(screen.getByText(enAdmin.pages.credits.grant.consequence)).toBeTruthy();
    });

    it('hides the button when the role cannot grant credits', () => {
        expect(screen.queryByRole('button', { name: enAdmin.pages.credits.grant.button })).toBeNull();
    });
});
