import { AdminPageSkeleton } from '@/features/admin/components/admin-page-skeleton';

/** While the page's data is on the way: the same grid, empty. */
export default function Loading() {
    return <AdminPageSkeleton columns={8} withFilter withDescription={false} />;
}
