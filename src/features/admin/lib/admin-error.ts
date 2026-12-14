/**
 * What an admin mutation shows when the API refuses it.
 *
 * The API answers in English codes; a phone screen in Arabic must not show
 * them raw. Known codes map to a catalog string, and an unknown one still
 * lands as a translated sentence that carries the code, so the person has
 * something to report instead of a wall of server text.
 */
export interface AdminErrorLike {
    code?: string;
    message?: string;
    status?: number;
}

// Loosely typed on purpose: next-intl's translator is generic over the catalog,
// and this helper only ever passes keys from the admin namespace.
export type AdminErrorTranslator = (key: string, values?: Record<string, string>) => string;


const KNOWN_CODES = [
    'STEP_UP_REQUIRED',
    'SAME_ORIGIN_REQUIRED',
    'PERMISSION_DENIED',
    'FORBIDDEN',
    'UNAUTHORIZED',
    'RATE_LIMITED',
    'NOT_FOUND',
    'CONFLICT',
    'BAD_REQUEST',
    'IDEMPOTENCY_KEY_REQUIRED',
    'UPSTREAM_UNAVAILABLE',
] as const;

/** True when the API refused the call for a stale or missing step-up. */
export function isStepUpRequired(error: unknown): boolean {
    const candidate = error as AdminErrorLike | null;
    if (!candidate) return false;
    if (candidate.code === 'STEP_UP_REQUIRED') return true;
    return typeof candidate.message === 'string' && /step-?up/i.test(candidate.message);
}

export function adminErrorText(t: unknown, error: unknown): string {
    const translate = t as (key: string, values?: Record<string, string>) => string;
    const candidate = (error ?? {}) as AdminErrorLike;
    const code = typeof candidate.code === 'string' ? candidate.code : undefined;

    if (code && (KNOWN_CODES as readonly string[]).includes(code)) {
        return translate(`errors.${code}`);
    }
    if (code) {
        return translate('errors.unknownCode', { code });
    }
    return translate('errors.generic');
}
