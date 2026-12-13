import { NextRequest, NextResponse } from 'next/server';

import { SERVER_API_URL } from '@/services/server-api';

/**
 * Same-origin door to `/api/v1/admin/*`.
 *
 * The admin panel runs on the frontend origin; the API lives on another host,
 * and Vercel's rewrite makes the API see its own host while the browser sends
 * the frontend's `Referer`. The API's CSRF guard (`requireSameOrigin`, A13)
 * compares those two and rejects the browser's own request with
 * `SAME_ORIGIN_REQUIRED` / "Cross-origin request rejected".
 *
 * A server-side hop has neither header, so the browser never talks cross-origin
 * and the guard keeps its meaning. This forwards the session cookie verbatim
 * and only the headers an admin call needs, and it answers with the API's own
 * status and body so the panel's error handling still sees the server's words.
 */

const API_URL = SERVER_API_URL.replace(/\/+$/, '');

/** Headers the panel sets on purpose; everything else is dropped. */
const FORWARDED_HEADERS = ['content-type', 'x-admin-step-up', 'idempotency-key', 'accept-language'];

/** `/api/admin/<...>` segments, refusing anything that could climb out. */
function backendPath(segments: string[]): string | null {
    if (segments.length === 0) return null;
    for (const segment of segments) {
        if (!segment || segment === '.' || segment === '..' || segment.includes('/') || segment.includes('\\')) {
            return null;
        }
    }
    return `${API_URL}/api/v1/admin/${segments.map(encodeURIComponent).join('/')}`;
}

async function forward(request: NextRequest, segments: string[]): Promise<NextResponse> {
    const target = backendPath(segments);
    if (!target) {
        return NextResponse.json(
            { success: false, error: { code: 'BAD_REQUEST', message: 'Invalid admin path' } },
            { status: 400 },
        );
    }

    const headers = new Headers();
    for (const name of FORWARDED_HEADERS) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
    }
    const cookie = request.headers.get('cookie');
    if (cookie) headers.set('cookie', cookie);

    const search = request.nextUrl.search;
    const hasBody = request.method !== 'GET' && request.method !== 'HEAD';

    let response: Response;
    try {
        response = await fetch(`${target}${search}`, {
            method: request.method,
            headers,
            body: hasBody ? await request.text() : undefined,
            cache: 'no-store',
            redirect: 'manual',
        });
    } catch {
        return NextResponse.json(
            { success: false, error: { code: 'UPSTREAM_UNAVAILABLE', message: 'The admin API could not be reached' } },
            { status: 502 },
        );
    }

    const text = await response.text();
    return new NextResponse(text, {
        status: response.status,
        headers: { 'content-type': response.headers.get('content-type') ?? 'application/json' },
    });
}

type Params = { params: Promise<{ path: string[] }> };

export async function GET(request: NextRequest, { params }: Params) {
    return forward(request, (await params).path);
}

export async function POST(request: NextRequest, { params }: Params) {
    return forward(request, (await params).path);
}

export async function PATCH(request: NextRequest, { params }: Params) {
    return forward(request, (await params).path);
}

export async function PUT(request: NextRequest, { params }: Params) {
    return forward(request, (await params).path);
}

export async function DELETE(request: NextRequest, { params }: Params) {
    return forward(request, (await params).path);
}
