'use client';

import type { ReactNode } from 'react';
import { MoreHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/**
 * The one row menu.
 *
 * Five buttons per row could not fit a phone, so each row ends with a single
 * menu. That menu was written out by hand on every page that needed one; it
 * lives here now, and a page only says what its items are. Permission gating
 * stays with the page: an item that must not appear is simply not passed.
 */
export interface RowMenuItem {
    key: string;
    label: ReactNode;
    onSelect: () => void;
    /** Rendered in the destructive colour. */
    destructive?: boolean;
}

export function RowMenu({ label, items }: { label: string; items: readonly RowMenuItem[] }) {
    if (items.length === 0) return null;
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" aria-label={label}>
                    <MoreHorizontal className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {items.map((item) => (
                    <DropdownMenuItem
                        key={item.key}
                        className={item.destructive ? 'text-destructive' : undefined}
                        onSelect={item.onSelect}
                    >
                        {item.label}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
