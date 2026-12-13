/**
 * Query the admin users page sends to `GET /admin/users`.
 *
 * The endpoint validates `role` against the five role values and refuses an
 * empty string (spec §1.5 — never silently ignore an unknown value). An empty
 * filter therefore has to leave the parameter out entirely: sending `role=`
 * answered 400 and the page swallowed it into an empty table.
 */
export interface UsersListQuery {
    q?: string;
    role?: string;
    page: number;
    limit: number;
}

export const USERS_PAGE_LIMIT = 50;

export function usersListQuery(q?: string, role?: string, page?: string): UsersListQuery {
    const query: UsersListQuery = {
        page: Number(page ?? 1) || 1,
        limit: USERS_PAGE_LIMIT,
    };
    const search = q?.trim();
    if (search) query.q = search;
    const roleValue = role?.trim();
    if (roleValue) query.role = roleValue;
    return query;
}
