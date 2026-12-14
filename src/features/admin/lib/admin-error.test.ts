import { describe, expect, it } from 'vitest';

import { adminErrorText, isStepUpRequired } from './admin-error';

const t = (key: string, values?: Record<string, string>) =>
    values ? `${key}:${JSON.stringify(values)}` : key;

describe('isStepUpRequired', () => {
    it('recognises the API code and the sentence behind it', () => {
        expect(isStepUpRequired({ code: 'STEP_UP_REQUIRED' })).toBe(true);
        expect(isStepUpRequired(new Error('A fresh step-up token is required for this action'))).toBe(true);
    });

    it('leaves other refusals alone', () => {
        expect(isStepUpRequired({ code: 'PERMISSION_DENIED', message: 'Nope' })).toBe(false);
        expect(isStepUpRequired(null)).toBe(false);
        expect(isStepUpRequired(undefined)).toBe(false);
    });
});

describe('adminErrorText', () => {
    it('maps a known code to a catalog key', () => {
        expect(adminErrorText(t, { code: 'RATE_LIMITED', message: 'Too many requests' })).toBe('errors.RATE_LIMITED');
    });

    it('keeps an unknown code visible but translated', () => {
        expect(adminErrorText(t, { code: 'SOMETHING_NEW', message: 'raw server words' })).toBe(
            'errors.unknownCode:{"code":"SOMETHING_NEW"}',
        );
    });

    it('never returns the raw server sentence', () => {
        const text = adminErrorText(t, new Error('A fresh step-up token is required for this action'));
        expect(text).toBe('errors.generic');
        expect(text).not.toContain('step-up token');
    });
});
