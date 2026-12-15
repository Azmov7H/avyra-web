// @vitest-environment jsdom
/**
 * Re-planning asks before it replaces a plan, and it says what came back.
 *
 * A plan is a model's judgement about what each sentence draws, so it goes stale when the planner or
 * the model changes - but a plan someone is happy with is theirs to keep, so the button confirms
 * first. And a degraded plan is the one failure nobody sees by watching the video, because it draws:
 * the panel says how many scenes fell back instead of leaving it to be discovered later.
 */
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';

import enAdvertisements from '../../../../messages/en/advertisements.json';
import { detailFixture } from '../../../../tests/helpers/advertisements';
import { RenderPanel } from './render-panel';

const mocks = vi.hoisted(() => ({ replan: vi.fn() }));

vi.mock('../hooks/use-advertisements', () => ({
    useRenderJobs: () => ({ data: [], error: null, refetch: vi.fn() }),
    useRenderJob: () => ({ data: undefined }),
    useStartRender: () => ({ isPending: false, error: null, mutate: vi.fn() }),
    useSetTypeface: () => ({ isPending: false, mutate: vi.fn() }),
    useSetVideoStyle: () => ({ isPending: false, mutate: vi.fn() }),
    useSetCaptionPosition: () => ({ mutate: vi.fn(), isPending: false }),
    useCancelRender: () => ({ isPending: false, mutate: vi.fn() }),
    useRetryRender: () => ({ isPending: false, mutate: vi.fn() }),
    useDownloadRender: () => ({ isPending: false, mutate: vi.fn() }),
    useReplanScenes: () => ({ isPending: false, mutate: mocks.replan }),
}));
vi.mock('./render-cost-gate', () => ({
    RenderCostGate: ({ label, disabled }: { label: string; disabled?: boolean }) => (
        <button disabled={disabled}>{label}</button>
    ),
}));
vi.mock('./gate-error', () => ({ GateError: () => null }));
vi.mock('@/i18n/locale', () => ({ useUrlLocale: () => 'en' }));

const renderPanel = () =>
    render(
        <NextIntlClientProvider locale="en" messages={{ advertisements: enAdvertisements }}>
            <RenderPanel detail={detailFixture({ renderJobs: [] })} canEdit />
        </NextIntlClientProvider>
    );

afterEach(() => {
    cleanup();
    mocks.replan.mockClear();
    vi.restoreAllMocks();
});

describe('re-planning the scenes', () => {
    it('asks before it replaces the plan, and does nothing when the answer is no', () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        renderPanel();

        fireEvent.click(screen.getByRole('button', { name: 'Re-plan the scenes' }));

        expect(confirm).toHaveBeenCalledTimes(1);
        expect(mocks.replan).not.toHaveBeenCalled();
    });

    it('plans when the answer is yes, and says what it replaces', () => {
        vi.spyOn(window, 'confirm').mockReturnValue(true);
        renderPanel();

        fireEvent.click(screen.getByRole('button', { name: 'Re-plan the scenes' }));

        expect(mocks.replan).toHaveBeenCalledTimes(1);
        expect(screen.getByText(/Replaces the current scene plan/)).toBeTruthy();
    });
});
