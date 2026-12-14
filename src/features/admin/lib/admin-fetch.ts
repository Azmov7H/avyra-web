import 'server-only';

/**
 * The one place an admin page decides what a failed fetch renders.
 *
 * Every admin page used to open its own `try { ... } catch { fallback }`. The
 * fallback was the point: a section the admin may not read, or an endpoint
 * that failed, renders the page's own empty state rather than an error box
 * (spec §5.2). Thirteen copies of that rule meant thirteen chances to drift.
 * It lives here now, and the behaviour is unchanged: the same fallback, the
 * same all-or-nothing grouping of a page's parallel fetches.
 */
export async function adminFetchOr<T>(load: () => Promise<T>, fallback: T): Promise<T> {
    try {
        return await load();
    } catch {
        return fallback;
    }
}

/** For a section that simply disappears when its fetch fails. */
export async function adminFetchOptional<T>(load: () => Promise<T>): Promise<T | undefined> {
    try {
        return await load();
    } catch {
        return undefined;
    }
}
