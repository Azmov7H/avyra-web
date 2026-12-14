'use client';

import type { ReactNode } from 'react';

import { TableScroll } from './table-scroll';

/**
 * The one table shell every admin page uses.
 *
 * Each page used to carry its own `<section><TableScroll><table><thead>` and
 * its own copy of the breakpoint rules, so a change to how a wide row fits a
 * phone had to be made in nine places and stayed wrong in whichever one was
 * missed. The shell, the header row and the per-column breakpoint priority
 * live here now; a page only describes its columns and its cells.
 *
 * The class names are the ones the pages already used, character for character,
 * so the rendered markup and every measurement stay the same.
 */

/** When a column appears. Below the named breakpoint it is not rendered. */
export type AdminColumnTier = 'always' | 'sm' | 'md';

export interface AdminTableColumn {
    key: string;
    label: ReactNode;
    /** `sm`/`md` hide the column below that breakpoint. Default: always shown. */
    tier?: AdminColumnTier;
    /**
     * Extra classes for the header cell. Pass `''` for a last column that must
     * not carry the trailing padding; pass `undefined` for the default.
     */
    className?: string;
}

/** The `hidden sm:table-cell`-style class for a column's tier. */
export function adminColumnTierClass(tier: AdminColumnTier = 'always'): string {
    if (tier === 'sm') return 'hidden sm:table-cell';
    if (tier === 'md') return 'hidden md:table-cell';
    return '';
}

/** The matching class for a body cell of the same column. */
export function adminCellTierClass(tier: AdminColumnTier = 'always'): string {
    return adminColumnTierClass(tier);
}

export function AdminTable({
    columns,
    empty,
    emptyPadding = 'compact',
    children,
}: {
    columns: readonly AdminTableColumn[];
    /** Shown in a full-width row when the table has no rows. */
    empty?: ReactNode;
    /** `roomy` is the taller empty row three pages already used. */
    emptyPadding?: 'compact' | 'roomy';
    /** The `<tr>` rows. */
    children?: ReactNode;
}) {
    return (
        <TableScroll>
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b text-start text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {columns.map((column) => {
                            const extra = column.className ?? 'pe-3';
                            const className = ['py-2 text-start', adminColumnTierClass(column.tier), extra]
                                .filter(Boolean)
                                .join(' ');
                            return (
                                <th key={column.key} className={className}>
                                    {column.label}
                                </th>
                            );
                        })}
                    </tr>
                </thead>
                <tbody>
                    {empty ? (
                        <tr>
                            <td
                                colSpan={columns.length}
                                className={`${emptyPadding === 'roomy' ? 'py-8' : 'py-6'} text-center text-muted-foreground`}
                            >
                                {empty}
                            </td>
                        </tr>
                    ) : null}
                    {children}
                </tbody>
            </table>
        </TableScroll>
    );
}
