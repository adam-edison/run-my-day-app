import type { Locator } from '@playwright/test';

import type { TrackRowsLook } from './library-layout.domain';

export function readTrackRowsLook(rows: Locator): Promise<TrackRowsLook> {
  return rows.evaluateAll(elements => ({
    heights: [...new Set(elements.map(row => row.getBoundingClientRect().height))],
    colors: elements.map(row => getComputedStyle(row).backgroundColor),
  }));
}
