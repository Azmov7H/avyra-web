import type { ReactNode } from 'react';

import { PageHeader } from '@/components/shared/page-header';

/**
 * The one admin page shell.
 *
 * Every admin page opened with the same `<div className="space-y-4">` and the
 * same `PageHeader`, written out thirteen times. The shell lives here now, so
 * the spacing, the header and anything else that belongs to every admin page
 * has one home. A page passes its title and description and then its own
 * content; nothing else about it changes.
 */
export function AdminPage({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-4">
            <PageHeader title={title} description={description} />
            {children}
        </div>
    );
}
