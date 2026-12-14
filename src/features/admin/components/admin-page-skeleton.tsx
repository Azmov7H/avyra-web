import { TableScroll } from './table-scroll';

/**
 * The shape of an admin page while its data is on the way.
 *
 * Not a spinner: a spinner tells a person "wait" and then the page rearranges
 * itself underneath them. This draws the header block and the table grid the
 * page is about to show, at the same heights, so the content lands where the
 * eye already is. Column count and the filter row are per route, because a
 * five-column table and an eight-column table do not share a shape.
 *
 * `aria-busy` marks the region for a screen reader; the blocks themselves are
 * decorative and hidden, so nothing here is read out as content.
 */
export function AdminPageSkeleton({
    columns,
    rows = 8,
    withFilter = false,
    withDescription = true,
}: {
    columns: number;
    rows?: number;
    withFilter?: boolean;
    withDescription?: boolean;
}) {
    return (
        <div className="space-y-4" aria-busy="true">
            <div className="space-y-3" aria-hidden="true">
                {/* PageHeader: text-3xl title, text-sm description under it. */}
                <div className="h-9 w-48 rounded bg-muted" />
                {withDescription ? <div className="mt-1 h-5 w-72 max-w-full rounded bg-muted" /> : null}
            </div>
            {withFilter ? (
                <div className="flex flex-wrap gap-2" aria-hidden="true">
                    <div className="h-9 w-full max-w-56 rounded-md bg-muted sm:w-56" />
                    <div className="h-9 w-32 rounded-md bg-muted" />
                    <div className="h-9 w-32 rounded-md bg-muted" />
                </div>
            ) : null}
            <div className="rounded-lg border" aria-hidden="true">
                <TableScroll>
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b text-start text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                {Array.from({ length: columns }).map((_, index) => (
                                    <th key={index} className="py-2 pe-3 text-start">
                                        <div className="h-3 w-14 rounded bg-muted" />
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {Array.from({ length: rows }).map((_, rowIndex) => (
                                <tr key={rowIndex} className="border-b">
                                    {Array.from({ length: columns }).map((_, cellIndex) => (
                                        <td key={cellIndex} className="py-2 pe-3">
                                            <div
                                                className={`h-4 rounded bg-muted ${cellIndex === 0 ? 'w-32' : 'w-20'}`}
                                            />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </TableScroll>
            </div>
        </div>
    );
}
