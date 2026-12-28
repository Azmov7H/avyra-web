import { describe, expect, it, vi, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

import { GET, POST, PATCH, PUT, DELETE } from './[...path]/route';

const jsonResponse = (body: string, status = 200) =>
    ({ status, headers: new Headers({ 'content-type': 'application/json' }), text: async () => body }) as unknown as Response;

afterEach(() => {
    vi.unstubAllGlobals();
});

const params = (...path: string[]) => ({ params: Promise.resolve({ path }) });

describe('the same-origin admin hop', () => {
    it('forwards the session cookie and drops the browser Referer', async () => {
        const fetchMock = vi.fn(async () => jsonResponse('{"success":true,"data":[]}', 200));
        vi.stubGlobal('fetch', fetchMock);

        const request = new NextRequest('https://avyra-an.vercel.app/api/admin/users?limit=100', {
            headers: {
                cookie: 'session=abc123',
                referer: 'https://avyra-an.vercel.app/ar/admin/credits',
                origin: 'https://avyra-an.vercel.app',
            },
        });
        const response = await GET(request, params('users'));

        expect(response.status).toBe(200);
        const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
        expect(url).toContain('/api/v1/admin/users');
        expect(url).toContain('limit=100');
        const headers = init.headers as Headers;
        expect(headers.get('cookie')).toBe('session=abc123');
        // The two headers the API's CSRF guard compares against its own host.
        expect(headers.get('referer')).toBeNull();
        expect(headers.get('origin')).toBeNull();
    });

    it('carries the step-up and idempotency headers on a write', async () => {
        const fetchMock = vi.fn(async () => jsonResponse('{"success":true,"data":{"balance":125}}', 201));
        vi.stubGlobal('fetch', fetchMock);

        const request = new NextRequest('https://avyra-an.vercel.app/api/admin/credits/grant', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-admin-step-up': 'stepup-token',
                'idempotency-key': 'key-1',
                cookie: 'session=abc123',
            },
            body: JSON.stringify({ userId: 'u', amount: 25, reason: 'goodwill credit' }),
        });
        const response = await POST(request, params('credits', 'grant'));

        expect(response.status).toBe(201);
        const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
        const headers = init.headers as Headers;
        expect(headers.get('x-admin-step-up')).toBe('stepup-token');
        expect(headers.get('idempotency-key')).toBe('key-1');
        expect(init.method).toBe('POST');
        expect(init.body).toBe(JSON.stringify({ userId: 'u', amount: 25, reason: 'goodwill credit' }));
    });

    it('refuses a path that tries to climb out', async () => {
        const fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);
        const request = new NextRequest('https://avyra-an.vercel.app/api/admin/x', {});
        const response = await GET(request, params('..', 'users'));
        expect(response.status).toBe(400);
        expect(fetchMock).not.toHaveBeenCalled();
    });
    it('forwards PATCH, PUT and DELETE as the same hop', async () => {
        for (const [method, handler] of [
            ['PATCH', PATCH],
            ['PUT', PUT],
            ['DELETE', DELETE],
        ] as const) {
            const fetchMock = vi.fn(async () => jsonResponse('{"success":true,"data":null}', 200));
            vi.stubGlobal('fetch', fetchMock);
            const request = new NextRequest('https://avyra-an.vercel.app/api/admin/credits/42', {
                method,
                body: method === 'DELETE' ? undefined : JSON.stringify({ reason: 'x' }),
                headers: { cookie: 'session=abc123', 'content-type': 'application/json' },
            });

            const response = await handler(request, params('credits', '42'));

            expect(response.status).toBe(200);
            const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
            expect(url).toContain('/api/v1/admin/credits/42');
            expect(init.method).toBe(method);
            if (method !== 'DELETE') expect(init.body).toBe(JSON.stringify({ reason: 'x' }));
            vi.unstubAllGlobals();
        }
    });

    it('answers 502 when the admin API cannot be reached', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => {
                throw new Error('ECONNREFUSED');
            })
        );
        const request = new NextRequest('https://avyra-an.vercel.app/api/admin/users', {});

        const response = await GET(request, params('users'));
        const body = await response.json();

        expect(response.status).toBe(502);
        expect(body.error.code).toBe('UPSTREAM_UNAVAILABLE');
    });
});
