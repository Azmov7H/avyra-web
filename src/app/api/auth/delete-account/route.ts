import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

import { relayAuthRequest, relayFailure, relayUnreachable } from '@/lib/auth-relay';
import { SESSION_COOKIE, REFRESH_COOKIE, clearCookieOptions } from '@/lib/auth-cookies';
import { enforceAuthBodyLimit, methodNotAllowed, readValidatedJson } from '@/lib/route-guards';

/**
 * Closing an account (BFF). Authenticated with the session cookie, relayed as a
 * Bearer, so the browser never holds a token.
 *
 * The backend decides which proof this account can give: the password for an
 * account that has one, the account's own address typed by hand for an account
 * created by Google/GitHub (whose generated password nobody has ever seen). This
 * route only carries what the card sent and passes the refusal through, so the
 * card can name the field that was wrong.
 */
const deleteAccountSchema = z.object({
    password: z.string().min(1).optional(),
    email: z.string().trim().min(3).optional(),
    confirm: z.literal('DELETE'),
});

export function GET() {
    return methodNotAllowed(['POST']);
}

export async function POST(request: NextRequest) {
    const sessionCookie = request.cookies.get(SESSION_COOKIE);
    if (!sessionCookie?.value) {
        return NextResponse.json(
            { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated.' } },
            { status: 401 }
        );
    }

    const tooLarge = enforceAuthBodyLimit(request);
    if (tooLarge) return tooLarge;

    const parsed = await readValidatedJson(request, deleteAccountSchema);
    if (!parsed.ok) return parsed.response;

    try {
        const { status, body } = await relayAuthRequest('/api/v1/users/me', {
            method: 'DELETE',
            bearer: sessionCookie.value,
            body: {
                confirm: parsed.data.confirm,
                ...(parsed.data.password ? { password: parsed.data.password } : {}),
                ...(parsed.data.email ? { email: parsed.data.email } : {}),
            },
        });

        if (status >= 400) return relayFailure('delete-account', status, body);

        // The account is gone, so this session is: clear what the browser holds.
        const res = NextResponse.json({ success: true, data: body });
        res.cookies.set(SESSION_COOKIE, '', clearCookieOptions());
        res.cookies.set(REFRESH_COOKIE, '', clearCookieOptions());
        return res;
    } catch {
        return relayUnreachable('delete-account');
    }
}
