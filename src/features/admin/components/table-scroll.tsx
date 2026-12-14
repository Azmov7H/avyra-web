import type { ReactNode } from 'react';

/**
 * Horizontal containment for the admin tables.
 *
 * A table with a wide row used to push the whole document wider than the
 * phone, so the page scrolled sideways and the sidebar and header went with
 * it. Wrapping the table keeps the page at screen width and lets the table
 * alone scroll when it still does not fit.
 */
export function TableScroll({ children }: { children: ReactNode }) {
    return <div className="w-full overflow-x-auto">{children}</div>;
}
