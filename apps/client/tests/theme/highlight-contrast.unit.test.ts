import { describe, expect, it } from 'vitest';

import { themeColors } from '../../src/theme/theme.domain';
import { toContrastRatio } from '../_fixtures/theme/contrast';

describe('match highlight colors', () => {
  it('keeps text readable on the highlight and the highlight clear of the list background in both themes', () => {
    const ratios = (['light', 'dark'] as const).map(scheme => {
      const { foreground, highlight, popover } = themeColors[scheme];
      return {
        scheme,
        isTextReadable: toContrastRatio(foreground, highlight) >= 4.5,
        isHighlightClear: toContrastRatio(highlight, popover) >= 1.3,
      };
    });

    expect(ratios).toEqual([
      { scheme: 'light', isTextReadable: true, isHighlightClear: true },
      { scheme: 'dark', isTextReadable: true, isHighlightClear: true },
    ]);
  });
});
