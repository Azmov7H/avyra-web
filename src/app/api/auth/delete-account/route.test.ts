import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { GET, POST } from './route';
import { buildBackendMock, makeRequest, cookiesOf } from '../../../../../tests/helpers/auth-route';

const backend = buildBackendMock();
const sessionName = process.env.NODE_ENV === 'production' ? '__Host-auth_session' : 'auth_session';
const refreshName = process.env.NODE_ENV === 'production' ? '__Host-refresh_token' : 'refresh_token';

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('BFF /api/auth/delete-account', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('GET is a 405 naming POST', () => {
        expect(GET().status).toBe(405);
    });

    it('requires a session cookie — 401 without touching the backend', async () => {
        const installed = backend.install([]);

        const res = await POST(makeRequest({ body: { confirm: 'DELETE', password: 'Passw0rd!' } }));
        const body = await res.json();

        expect(res.status).toBe(401);
        expect(body.error.code).toBe('UNAUTHORIZED');
        expect(installed.calls).toHaveLength(0);
    });

    it('rejects an oversized body (413) before any backend call', async () => {
        const installed = backend.install([]);

        const res = await POST(
            makeRequest({
                cookies: { [sessionName]: 'access-abc' },
                body: { confirm: 'DELETE', password: 'Passw0rd!' },
                headers: { 'content-length': String(64 * 1024 + 1) },
            })
        );

        expect(res.status).toBe(413);
        expect(installed.calls).toHaveLength(0);
    });

    it('refuses a body that does not say DELETE, client-side', async () => {
        const installed = backend.install([]);

        const res = await POST(
            makeRequest({ cookies: { [sessionName]: 'access-abc' }, body: { password: 'Passw0rd!' } })
        );

        expect(res.status).toBe(400);
        expect(installed.calls).toHaveLength(0);
    });

    it('deletes with the password proof and clears both cookies', async () => {
        const installed = backend.install([
            { status: 200, body: { success: true, data: { deleted: true } } },
        ]);

        const res = await POST(
            makeRequest({
                cookies: { [sessionName]: 'access-abc', [refreshName]: 'refresh-xyz' },
                body: { confirm: 'DELETE', password: 'Passw0rd!' },
            })
        );

        expect(res.status).toBe(200);
        expect(installed.calls[0].url).toContain('/api/v1/users/me');
        expect(installed.calls[0].init?.method).toBe('DELETE');
        const headers = installed.calls[0].init?.headers as Record<string, string>;
        expect(headers.Authorization).toBe('Bearer access-abc');
        expect(JSON.parse(String(installed.calls[0].init?.body))).toEqual({
            confirm: 'DELETE',
            password: 'Passw0rd!',
        });

        const cookies = cookiesOf(res);
        expect(cookies.find((c) => c.name === sessionName)?.value).toBe('');
        expect(cookies.find((c) => c.name === refreshName)?.value).toBe('');
    });

    it('carries the typed address instead of a password for an account that never had one', async () => {
        const installed = backend.install([
            { status: 200, body: { success: true, data: { deleted: true } } },
        ]);

        const res = await POST(
            makeRequest({
                cookies: { [sessionName]: 'access-abc' },
                body: { confirm: 'DELETE', email: 'person@example.com' },
            })
        );

        expect(res.status).toBe(200);
        const sent = JSON.parse(String(installed.calls[0].init?.body));
        expect(sent).toEqual({ confirm: 'DELETE', email: 'person@example.com' });
        expect(sent.password).toBeUndefined();
    });

    it('relays a refused proof (401) without a reference and keeps the session', async () => {
        backend.install([
            {
                status: 401,
                body: {
                    success: false,
                    error: { code: 'UNAUTHORIZED', message: 'The password is not correct.' },
                },
            },
        ]);

        const res = await POST(
            makeRequest({
                cookies: { [sessionName]: 'access-abc' },
                body: { confirm: 'DELETE', password: 'wrong' },
            })
        );
        const body = await res.json();

        expect(res.status).toBe(401);
        expect(body.error.message).toBe('The password is not correct.');
        expect(body.error.reference).toBeUndefined();
        expect(cookiesOf(res)).toHaveLength(0);
    });

    it('attaches a support reference on upstream 5xx and does not clear the session', async () => {
        backend.install([
            { status: 500, body: { success: false, error: { code: 'SERVER_ERROR', message: 'boom' } } },
        ]);

        const res = await POST(
            makeRequest({
                cookies: { [sessionName]: 'access-abc' },
                body: { confirm: 'DELETE', password: 'Passw0rd!' },
            })
        );
        const body = await res.json();

        expect(res.status).toBe(500);
        expect(body.error.reference).toMatch(/^AUTH-[0-9a-f]{8}$/);
        expect(cookiesOf(res)).toHaveLength(0);
    });

    it('an upstream transport failure → 500 SERVER_ERROR with an AUTH reference (relayUnreachable)', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => {
                throw new Error('ECONNREFUSED');
            })
        );

        const res = await POST(
            makeRequest({
                cookies: { [sessionName]: 'access-abc' },
                body: { confirm: 'DELETE', password: 'Passw0rd!' },
            })
        );
        const body = await res.json();

        expect(res.status).toBe(500);
        expect(body.error.code).toBe('SERVER_ERROR');
        expect(body.error.reference).toMatch(/^AUTH-[0-9a-f]{8}$/);
    });
});
