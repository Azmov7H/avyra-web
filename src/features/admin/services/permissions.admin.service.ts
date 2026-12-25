/**
 * Admin role → permission matrix (c0c-bake `GET /admin/permissions`).
 *
 * Read only, and the backend is the authority: roles come from `ADMIN_ROLES`
 * and permission strings from `PERMISSIONS`, and the endpoint returns exactly
 * which of them each role holds. Nothing here decides a grant — the helpers
 * only order and group what the server sent, so a permission the backend adds
 * tomorrow shows up without a frontend change.
 *
 * `ADMIN_PERMISSIONS` (../lib/permissions) is the same vocabulary and gives the
 * row order inside an area; a key the server sends that the catalog does not
 * know yet is still rendered, last in its area, labelled with its raw key.
 */

import { ADMIN_PERMISSIONS } from '../lib/permissions';

export interface AdminRolePermissions {
    role: string;
    permissions: string[];
}

export interface AdminPermissionsResponse {
    permissions: AdminRolePermissions[];
}

export const EMPTY_PERMISSIONS: AdminPermissionsResponse = { permissions: [] };

/**
 * Column order. `ADMIN_ROLES` is the grant vocabulary, but it lists the most
 * privileged role first; a matrix reads better least-to-most. Roles the server
 * sends that are not in this list keep their API order, after the known ones.
 */
const ROLE_ORDER = ['support_agent', 'finance_manager', 'admin', 'super_admin'];

export function orderedRoles(matrix: AdminPermissionsResponse): AdminRolePermissions[] {
    const rows = matrix?.permissions ?? [];
    const known = ROLE_ORDER.map((role) => rows.find((row) => row.role === role)).filter(
        (row): row is AdminRolePermissions => Boolean(row),
    );
    const unknown = rows.filter((row) => !ROLE_ORDER.includes(row.role));
    return [...known, ...unknown];
}

/** Permission-key prefix → the area it is grouped under on the page. */
const PREFIX_TO_AREA: Record<string, string> = {
    overview: 'overview',
    users: 'users',
    subscriptions: 'subscriptions',
    credits: 'credits',
    quotas: 'quotas',
    renders: 'renders',
    ai: 'ai',
    projects: 'projects',
    payments: 'payments',
    // Platform is one area on the page: health and the audit log both answer
    // "is the platform behaving".
    health: 'platform',
    audit: 'platform',
    settings: 'settings',
    permissions: 'settings',
};

export const AREA_ORDER = [
    'overview',
    'users',
    'subscriptions',
    'credits',
    'quotas',
    'renders',
    'ai',
    'projects',
    'payments',
    'platform',
    'settings',
    'other',
] as const;

export type PermissionArea = (typeof AREA_ORDER)[number];

export function areaOf(permissionKey: string): PermissionArea {
    const prefix = permissionKey.split('.')[0] ?? '';
    const area = PREFIX_TO_AREA[prefix] ?? 'other';
    return area as PermissionArea;
}

export interface PermissionRow {
    key: string;
    area: PermissionArea;
    /** Roles holding this permission, in column order. */
    grantedTo: string[];
}

/**
 * One row per permission key in the union of every role's list, grouped by
 * area, in catalog order inside an area. Keys the catalog does not know sort
 * after the known ones, alphabetically, so nothing is hidden.
 */
export function buildPermissionRows(matrix: AdminPermissionsResponse): PermissionRow[] {
    const roles = orderedRoles(matrix);
    const catalog = Object.keys(ADMIN_PERMISSIONS);
    const catalogIndex = new Map(catalog.map((key, index) => [key, index]));

    const keys = new Set<string>();
    for (const row of roles) {
        for (const key of row.permissions ?? []) keys.add(key);
    }

    const rows: PermissionRow[] = [...keys].map((key) => ({
        key,
        area: areaOf(key),
        grantedTo: roles.filter((row) => (row.permissions ?? []).includes(key)).map((row) => row.role),
    }));

    const areaIndex = (area: PermissionArea): number => AREA_ORDER.indexOf(area);
    rows.sort((a, b) => {
        const byArea = areaIndex(a.area) - areaIndex(b.area);
        if (byArea !== 0) return byArea;
        const ai = catalogIndex.get(a.key) ?? Number.MAX_SAFE_INTEGER;
        const bi = catalogIndex.get(b.key) ?? Number.MAX_SAFE_INTEGER;
        if (ai !== bi) return ai - bi;
        return a.key.localeCompare(b.key);
    });

    return rows;
}

/** `buildPermissionRows` folded into one group per area, in AREA_ORDER. */
export function groupByArea(rows: PermissionRow[]): Array<{ area: PermissionArea; rows: PermissionRow[] }> {
    const groups: Array<{ area: PermissionArea; rows: PermissionRow[] }> = [];
    for (const row of rows) {
        const last = groups[groups.length - 1];
        if (last && last.area === row.area) last.rows.push(row);
        else groups.push({ area: row.area, rows: [row] });
    }
    return groups;
}
