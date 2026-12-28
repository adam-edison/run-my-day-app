import { describe, expect, it } from 'vitest';

import { themeColors } from '../../src/theme/theme.domain';
import { toContrastRatio } from '../_fixtures/theme/contrast';

describe('colors of categories and tags', () => {
  it('keeps each of the 20 colors at a contrast of at least 3 to 1 with the list, in both themes', () => {
    const faint = (['light', 'dark'] as const).map(scheme => {
      const { labels, card } = themeColors[scheme];
      const colors = Object.entries(labels);
      return {
        scheme,
        count: colors.length,
        faint: colors.filter(([, color]) => toContrastRatio(color, card) < 3).map(([name]) => name),
      };
    });

    expect(faint).toEqual([
      { scheme: 'light', count: 20, faint: [] },
      { scheme: 'dark', count: 20, faint: [] },
    ]);
  });
});
