/**
 * The admin feature's one HTTP client.
 *
 * Every admin service and dialog talks to the same-origin BFF at `/api/admin/*`
 * with the same envelope, the same step-up header and the same error shape.
 * Those three things used to live in `users.admin.service.ts`, which meant a
 * credits call imported from the users service to borrow its plumbing, and
 * `AdminPageMeta` lived in the quotas service. Both now sit here: a service
 * owns its rows, not the transport.
 */

/** The paginated envelope's `meta` — one shape for every admin list. */
export interface AdminPageMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

/** What a refused admin call throws: the server's code plus the HTTP status. */
export interface AdminApiError extends Error {
    code?: string;
    status: number;
}

/**
 * The whole `{success, data, meta}` body, for paginated reads that need the meta.
 *
 * Same-origin hop (`src/app/api/admin/[...path]`) instead of the cross-origin
 * `/api/v1` rewrite: the API's CSRF guard rejects the browser's own Referer.
 */
export async function adminApiRequestEnvelope<T>(
    path: string,
    init: RequestInit = {},
    stepUpToken?: string | null,
): Promise<{ data: T; meta?: AdminPageMeta }> {
    const response = await fetch(`/api${path}`, {
        credentials: 'same-origin',
        ...init,
        headers: {
            'Content-Type': 'application/json',
            ...(stepUpToken ? { 'X-Admin-Step-Up': stepUpToken } : {}),
            ...(init.headers as Record<string, string> | undefined),
        },
    });
    const body = (await response.json().catch(() => null)) as
        | { data: T; error?: { code: string; message: string } }
        | null;
    if (!response.ok) {
        const error = Object.assign(
            new Error(body?.error?.message ?? `Request failed (${response.status})`),
            { code: body?.error?.code, status: response.status },
        ) as AdminApiError;
        throw error;
    }
    return (body ?? { data: null as unknown as T });
}

/** `data` unwrapped — what a caller that only wants the rows needs. */
export async function adminApiRequest<T>(
    path: string,
    init: RequestInit = {},
    stepUpToken?: string | null,
): Promise<T> {
    const body = await adminApiRequestEnvelope<T>(path, init, stepUpToken);
    return (body?.data ?? null) as T;
}

/** `?a=1&b=2`, leaving out anything empty so the API keeps its defaults. */
export function adminQueryString(query: Record<string, string | number | undefined>): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== '') params.set(key, String(value));
    }
    const suffix = params.toString();
    return suffix ? `?${suffix}` : '';
}
