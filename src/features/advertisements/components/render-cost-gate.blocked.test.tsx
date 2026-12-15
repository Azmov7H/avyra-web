// @vitest-environment jsdom
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

import enAdvertisements from '../../../../messages/en/advertisements.json';
import { NextIntlClientProvider } from 'next-intl';

import { RenderCostGate } from './render-cost-gate';

const estimate = vi.hoisted(() => ({
    value: { pricePending: false, creditCost: 0 } as Record<string, unknown>,
}));

vi.mock('@/features/billing/hooks/use-billing', () => ({
    useCreditEstimate: () => ({ data: estimate.value, isLoading: false }),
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

afterEach(() => {
    cleanup();
    estimate.value = { pricePending: false, creditCost: 0 };
});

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

describe('the cost line tells the truth about what gates a render', () => {
    it('says the period\'s capacity is used up when the pool is gone', () => {
        estimate.value = {
            pricePending: false,
            creditCost: 0,
            renderCapacity: { used: 4200, limit: 4200, remaining: 0, resetAt: '2027-01-01T00:00:00.000Z', exhausted: true },
        };
        gate();
        const line = screen.getAllByRole('status').map((n) => n.textContent).join(' ');
        expect(line).toContain('2027-01-01');
        expect(line.toLowerCase()).toContain('used up');
    });

    it('says nothing extra while there is capacity', () => {
        estimate.value = {
            pricePending: false,
            creditCost: 0,
            renderCapacity: { used: 10, limit: 4200, remaining: 4190, resetAt: '2027-01-01T00:00:00.000Z', exhausted: false },
        };
        gate();
        expect(screen.queryAllByRole('status')).toHaveLength(0);
    });
});
