import { existsSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { ADMIN_NAV_GROUPS, getAdminNavUrls } from './nav';

/**
 * The gate the user shell already had and the admin shell did not.
 *
 * `/admin/settings/roles` sat in the sidebar for weeks pointing at nothing:
 * `src/lib/navigation.test.ts` proves the user-shell URLs resolve, and no test
 * looked at `ADMIN_NAV_GROUPS`. A link that resolves to nothing is worse than
 * no link (the rule nav.ts states for the two entries it deliberately left
 * out), so every admin URL is asserted here against the route file itself.
 */
const ADMIN_ROUTES_DIR = path.join(process.cwd(), 'src', 'app', '[locale]', '(admin)');

describe('admin navigation', () => {
    it('every sidebar URL resolves to a page', () => {
        const missing = getAdminNavUrls().filter(
            (url) => !existsSync(path.join(ADMIN_ROUTES_DIR, url, 'page.tsx')),
        );
        expect(missing).toEqual([]);
    });

    it('every sidebar URL is unique and absolute', () => {
        const urls = getAdminNavUrls();
        expect(new Set(urls).size).toBe(urls.length);
        expect(urls.every((url) => url.startsWith('/admin'))).toBe(true);
    });

    it('every group carries at least one item', () => {
        expect(ADMIN_NAV_GROUPS.every((group) => group.items.length > 0)).toBe(true);
    });
});
