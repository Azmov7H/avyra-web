/* eslint-disable @next/next/no-html-link-for-pages -- AR-004: this page lives inside the `[locale]` segment, so a client-side Link here would pull the locale-aware navigation runtime into EVERY route's client chunk (the segment boundary) — the landing page's first-load budget does not have room for it. Plain anchors keep the 404 page dependency-free; the proxy resolves the locale on the way. */
import { Compass, LayoutDashboard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getTranslations } from "@/i18n/server"

/**
 * The 404 inside a locale. It only renders now that `[locale]/[...rest]` claims
 * unmatched paths: before that, Next answered with its built-in English page and
 * this one was unreachable.
 */
export default async function NotFound() {
  const t = await getTranslations('common')
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="flex w-full max-w-md flex-col items-center gap-4 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
          <Compass className="size-6 text-primary" aria-hidden="true" />
        </div>

        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-extrabold tracking-tight">
            {t('notFound.title')}
          </h1>
          <p className="text-sm text-muted-foreground">{t('notFound.description')}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button asChild className="gap-2">
            <a href="/dashboard">
              <LayoutDashboard className="size-4" aria-hidden="true" />
              {t('notFound.dashboard')}
            </a>
          </Button>
          <Button variant="outline" asChild>
            <a href="/">{t('notFound.home')}</a>
          </Button>
        </div>
      </div>
    </div>
  )
}
