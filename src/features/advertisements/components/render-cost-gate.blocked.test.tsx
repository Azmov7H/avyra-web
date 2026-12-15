// @vitest-environment jsdom
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

import enAdvertisements from '../../../../messages/en/advertisements.json';
import { NextIntlClientProvider } from 'next-intl';

import { RenderCostGate } from './render-cost-gate';

vi.mock('@/features/billing/hooks/use-billing', () => ({
    useCreditEstimate: () => ({ data: { pricePending: false, creditCost: 0 }, isLoading: false }),
    useBillingSummary: () => ({
        data: { quota: { 'ads.render': 3 }, usage: [{ feature: 'ads.render', used: 0 }] },
        isSuccess: true,
    }),
}));

const gate = (props: Partial<React.ComponentProps<typeof RenderCostGate>> = {}) =>
    render(
        <NextIntlClientProvider locale="en" messages={{ advertisements: enAdvertisements }}>
            <RenderCostGate label="Start render" pendingLabel="Starting…" pending={false} disabled={false} onConfirm={vi.fn()} {...props} />
        </NextIntlClientProvider>
    );

afterEach(cleanup);

describe('the render gate explains a blocked button', () => {
    it('says why the button cannot be pressed', () => {
        gate({ disabled: true, blockedReason: 'There is no composition to render yet.' });
        const button = screen.getByRole('button', { name: 'Start render' }) as HTMLButtonElement;
        expect(button.disabled).toBe(true);
        expect(screen.getByRole('status').textContent).toContain('There is no composition to render yet.');
    });

    it('stays quiet when nothing is blocking', () => {
        gate();
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('says the request is still waiting while it is pending', () => {
        gate({ pending: true });
        expect(screen.getByRole('status').textContent).toContain('waiting for the server');
    });
});
