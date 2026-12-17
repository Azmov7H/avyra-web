'use client';

import * as React from 'react';
import { FileText, Images, Music4, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';

/**
 * One layout for every auth card (T12 acceptance: login and signup share a
 * single layout component, not two divergent copies).
 *
 * The shape is deliberate and mobile-first: a single column on a phone with the
 * form first, and a brand column that only appears when there is room for it on
 * a desktop. Nothing decorative sits between the person and the form — the
 * only ornament is the product mark, which is what makes the page look like
 * Avyra rather than like a template.
 *
 * AR-026: the card's own lines (the product points, the copyright) are copy, so
 * they come from the catalog; the headings arrive as props from the form that
 * owns them.
 */
interface AuthFormLayoutProps {
    /** Page headline above the card. */
    heading: string;
    subheading: string;
    /** Card title + description. */
    title: string;
    description: string;
    children: React.ReactNode;
    /** Optional bar under the card (link to the opposite flow). */
    footer?: React.ReactNode;
    /** Optional provider buttons, rendered inside the card above the form. */
    social?: React.ReactNode;
    className?: string;
}

export function AuthFormLayout({
    heading,
    subheading,
    title,
    description,
    children,
    footer,
    social,
    className,
}: AuthFormLayoutProps) {
    // AR-026: the catalog owns the card's own lines.
    const t = useTranslations('auth');

    return (
        <div className="min-h-dvh bg-background">
            <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col lg:flex-row">
                {/* Brand column: desktop only. It carries the product, not the form. */}
                <aside className="hidden shrink-0 flex-col justify-between gap-10 border-e border-border/60 bg-muted/20 p-10 lg:flex lg:w-[42%] xl:p-14">
                    <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src="/brand/avyra-mark.svg"
                            alt=""
                            width={40}
                            height={40}
                            className="h-10 w-10 rounded-xl"
                        />
                        <span className="text-lg font-semibold tracking-tight">Avyra</span>
                    </div>

                    <div className="space-y-7">
                        <div className="space-y-3">
                            <h2 className="text-2xl font-bold leading-snug tracking-tight text-foreground xl:text-3xl">
                                {t('brand.headline')}
                            </h2>
                            <p className="text-sm leading-relaxed text-muted-foreground xl:text-base">
                                {t('brand.body')}
                            </p>
                        </div>
                        <ul className="space-y-3">
                            <li className="flex items-center gap-3 text-sm text-foreground">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <Images className="h-4 w-4" aria-hidden="true" />
                                </span>
                                {t('brand.points.thumbnails')}
                            </li>
                            <li className="flex items-center gap-3 text-sm text-foreground">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <FileText className="h-4 w-4" aria-hidden="true" />
                                </span>
                                {t('brand.points.scripts')}
                            </li>
                            <li className="flex items-center gap-3 text-sm text-foreground">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <Music4 className="h-4 w-4" aria-hidden="true" />
                                </span>
                                {t('brand.points.soundEffects')}
                            </li>
                            <li className="flex items-center gap-3 text-sm text-foreground">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                                </span>
                                {t('brand.points.video')}
                            </li>
                        </ul>
                    </div>

                    <p className="text-xs text-muted-foreground">
                        {t('layout.copyright', { year: new Date().getFullYear() })}
                    </p>
                </aside>

                {/* Form column: everything on a phone, the right half on a desktop. */}
                <main className="flex flex-1 flex-col px-5 pb-10 pt-16 sm:px-8 lg:justify-center lg:py-14">
                    <div className="mb-8 flex items-center gap-2.5 lg:hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src="/brand/avyra-mark.svg"
                            alt=""
                            width={32}
                            height={32}
                            className="h-8 w-8 rounded-lg"
                        />
                        <span className="text-base font-semibold tracking-tight">Avyra</span>
                    </div>

                    <div className={cn('mx-auto w-full max-w-[420px] lg:mx-0', className)}>
                        <div className="mb-6 space-y-2">
                            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                {heading}
                            </h1>
                            <p className="text-sm text-muted-foreground sm:text-base">{subheading}</p>
                        </div>

                        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
                            <div className="mb-5 space-y-1">
                                <h2 className="text-base font-semibold text-foreground">{title}</h2>
                                <p className="text-sm leading-relaxed text-muted-foreground">
                                    {description}
                                </p>
                            </div>
                            {social ? <div className="mb-5">{social}</div> : null}
                            {children}
                        </div>

                        {footer ? <div className="mt-6 text-center">{footer}</div> : null}

                        <p className="mt-8 text-center text-xs text-muted-foreground lg:hidden">
                            {t('layout.copyright', { year: new Date().getFullYear() })}
                        </p>
                    </div>
                </main>
            </div>
        </div>
    );
}
