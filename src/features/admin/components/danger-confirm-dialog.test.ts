import { describe, expect, it } from 'vitest';

import { normaliseConfirmation, showInvisible } from './danger-confirm-dialog';

describe('normaliseConfirmation', () => {
    it('treats two strings that look the same on screen as the same string', () => {
        // The dialog refused the exact string it printed. Each of these is what a keyboard, a
        // clipboard or a right-to-left field leaves behind: an invisible bidi mark, a non-breaking
        // space, an Arabic-Indic digit beside a Latin one, and case.
        expect(normaliseConfirmation('\u200Fali@example.com')).toBe(normaliseConfirmation('ali@example.com'));
        expect(normaliseConfirmation('ali@example.com\u200E')).toBe(normaliseConfirmation('ali@example.com'));
        expect(normaliseConfirmation('ali\u00A0@example.com')).toBe(normaliseConfirmation('ali @example.com'));
        expect(normaliseConfirmation('  Ali@Example.COM ')).toBe(normaliseConfirmation('ali@example.com'));
        expect(normaliseConfirmation('\u0661\u0662\u0663')).toBe(normaliseConfirmation('123'));
    });

    it('still refuses a string that really is different', () => {
        expect(normaliseConfirmation('ali@example.com')).not.toBe(normaliseConfirmation('ali@example.org'));
        expect(normaliseConfirmation('')).toBe('');
    });

    it('shows what arrived, including the characters that do not print', () => {
        expect(showInvisible('ali\u200F@example.com')).toBe('ali⟨200F⟩@example.com');
        expect(showInvisible('a b')).toBe('a␠b');
    });
});
