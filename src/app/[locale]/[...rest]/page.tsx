import { notFound } from 'next/navigation';

/**
 * Unknown paths inside a locale land here and render the locale 404.
 *
 * Without this, Next answers an unmatched `/ar/...` with its own built-in
 * "404 — This page could not be found", so `[locale]/not-found.tsx` never ran
 * on the deployed site: the page that exists was the one nobody saw. Static
 * and dynamic routes win over a catch-all, so this only catches what nothing
 * else claims.
 */
export default function CatchAllPage(): never {
    notFound();
}
