import { describe, it, expect } from 'vitest';

import { USERS_PAGE_LIMIT, usersListQuery } from './users-list-query';

describe('usersListQuery', () => {
    it('omits an empty role filter instead of sending role=', () => {
        const query = usersListQuery('', '', undefined);
        expect(query).not.toHaveProperty('role');
        expect(query).not.toHaveProperty('q');
        expect(query.page).toBe(1);
        expect(query.limit).toBe(USERS_PAGE_LIMIT);
    });

    it('omits whitespace-only filters', () => {
        const query = usersListQuery('   ', '  ', '2');
        expect(query).not.toHaveProperty('q');
        expect(query).not.toHaveProperty('role');
        expect(query.page).toBe(2);
    });

    it('passes real filters through', () => {
        expect(usersListQuery('ali', 'super_admin', '3')).toEqual({
            q: 'ali',
            role: 'super_admin',
            page: 3,
            limit: USERS_PAGE_LIMIT,
        });
    });

    it('falls back to page 1 when the page is not a number', () => {
        expect(usersListQuery(undefined, undefined, 'abc').page).toBe(1);
    });
});
