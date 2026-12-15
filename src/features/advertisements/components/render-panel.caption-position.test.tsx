// @vitest-environment jsdom
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import enAdvertisements from '../../../../messages/en/advertisements.json';
import { NextIntlClientProvider } from 'next-intl';
import { detailFixture } from '../../../../tests/helpers/advertisements';
import { RenderPanel } from './render-panel';

/**
 * Where the caption is drawn, as a choice on the ad.
 *
 * A new ad is created with the caption in a strip under the picture; an ad made before the setting
 * existed is drawn over the picture. The panel has to show which one this ad is, and save a change
 * on the ad rather than only on the next run, because the place the caption sits is part of the file
 * that already exists.
 */
const mocks = vi.hoisted(() => ({ setCaptionPosition: vi.fn() }));

vi.mock('../hooks/use-advertisements', () => ({
    useRenderJobs: () => ({ data: [], error: null, refetch: vi.fn() }),
    useRenderJob: () => ({ data: undefined }),
    useStartRender: () => ({ isPending: false, error: null, mutate: vi.fn() }),
    useSetTypeface: () => ({ isPending: false, mutate: vi.fn() }),
    useReplanScenes: () => ({ isPending: false, mutate: vi.fn() }),
    useSetVideoStyle: () => ({ isPending: false, mutate: vi.fn() }),
    useSetCaptionPosition: () => ({ mutate: mocks.setCaptionPosition, isPending: false }),
    useCancelRender: () => ({ isPending: false, mutate: vi.fn() }),
    useRetryRender: () => ({ isPending: false, mutate: vi.fn() }),
    useDownloadRender: () => ({ isPending: false, mutate: vi.fn() }),
}));
vi.mock('./render-cost-gate', () => ({
    RenderCostGate: ({ label, disabled, onConfirm }: { label: string; disabled?: boolean; onConfirm: () => void }) => (
        <button disabled={disabled} onClick={onConfirm}>{label}</button>
    ),
}));
vi.mock('./gate-error', () => ({ GateError: () => null }));
vi.mock('@/i18n/locale', () => ({ useUrlLocale: () => 'en' }));

const renderWith = (captionPosition?: 'below' | 'overlay') => {
    const detail = detailFixture({ renderJobs: [] });
    if (captionPosition) detail.advertisement.captionPosition = captionPosition;
    return render(
        <NextIntlClientProvider locale="en" messages={{ advertisements: enAdvertisements }}>
            <RenderPanel detail={detail} canEdit />
        </NextIntlClientProvider>
    );
};

afterEach(() => {
    cleanup();
    mocks.setCaptionPosition.mockClear();
});

describe('caption position', () => {
    it('shows the strip when the ad carries it', () => {
        renderWith('below');
        expect((screen.getByRole('combobox', { name: /caption position/i }) as HTMLSelectElement).value).toBe('below');
    });

    it('shows over the picture for an ad made before the setting existed', () => {
        renderWith();
        expect((screen.getByRole('combobox', { name: /caption position/i }) as HTMLSelectElement).value).toBe('overlay');
    });

    it('saves the choice on the ad', () => {
        renderWith('below');
        fireEvent.change(screen.getByRole('combobox', { name: /caption position/i }), { target: { value: 'overlay' } });
        expect(mocks.setCaptionPosition).toHaveBeenCalledWith('overlay');
    });

    it('does not save when the value did not change', () => {
        renderWith('below');
        fireEvent.change(screen.getByRole('combobox', { name: /caption position/i }), { target: { value: 'below' } });
        expect(mocks.setCaptionPosition).not.toHaveBeenCalled();
    });
});
