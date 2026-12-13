import { describe, expect, it, vi, afterEach } from 'vitest';

import { creditsAdminService, isValidGrantAmount } from './credits.admin.service';

const jsonResponse = (body: unknown, status = 200) =>
    ({
        ok: status >= 200 && status < 300,
        status,
        json: async () => body,
    }) as unknown as Response;

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('creditsAdminService.grant', () => {
    it('posts the grant to the endpoint with the idempotency key and step-up token', async () => {
        const fetchMock = vi.fn(async () => jsonResponse({
            success: true,
            data: {
                userId: '6b1b38cf6f6800ad11de1c6b',
                amount: 25,
                balance: 125,
                held: 0,
                transactionId: 'tx1',
                auditId: 'au1',
                priceVersion: 'v1',
            },
        }));
        vi.stubGlobal('fetch', fetchMock);

        const result = await creditsAdminService.grant(
            { userId: '6b1b38cf6f6800ad11de1c6b', amount: 25, reason: 'goodwill credit' },
            'key-123',
            'step-up-token',
        );

        expect(result.balance).toBe(125);
        const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
        expect(url).toBe('/api/v1/admin/credits/grant');
        expect(init.method).toBe('POST');
        expect(init.body).toBe(
            JSON.stringify({ userId: '6b1b38cf6f6800ad11de1c6b', amount: 25, reason: 'goodwill credit' }),
        );
        const headers = init.headers as Record<string, string>;
        expect(headers['Idempotency-Key']).toBe('key-123');
        expect(headers['X-Admin-Step-Up']).toBe('step-up-token');
    });

    it('surfaces the API message when the grant is refused', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () =>
                jsonResponse({ error: { code: 'BAD_REQUEST', message: 'amount exceeds credits.adminGrantMax (100)' } }, 400),
            ),
        );

        await expect(
            creditsAdminService.grant({ userId: 'u', amount: 500, reason: 'too much credit' }, 'k', 't'),
        ).rejects.toThrow('amount exceeds credits.adminGrantMax (100)');
    });
});

describe('isValidGrantAmount', () => {
    it('accepts whole credits from 1 up', () => {
        expect(isValidGrantAmount(1)).toBe(true);
        expect(isValidGrantAmount(250)).toBe(true);
    });

    it('rejects zero, negatives, fractions and non-numbers', () => {
        expect(isValidGrantAmount(0)).toBe(false);
        expect(isValidGrantAmount(-5)).toBe(false);
        expect(isValidGrantAmount(1.5)).toBe(false);
        expect(isValidGrantAmount(Number.NaN)).toBe(false);
    });
});
