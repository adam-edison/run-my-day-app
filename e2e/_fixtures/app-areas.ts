import type { Locator } from '@playwright/test';

import { hasLevelCenters, isBoxAbove, isBoxLeftOf } from './boxes';
import type { PhoneHeaderPlacement } from './app-areas.domain';
import type { Box } from './layout.domain';

export async function readPhoneHeaderPlacement(
  heading: Locator,
  account: Locator,
  tabs: Locator
): Promise<PhoneHeaderPlacement> {
  const headingBox = await heading.boundingBox();
  const accountBox = await account.boundingBox();
  const tabsBox = await tabs.boundingBox();

  return {
    isHeadingLeftOfAccountOnOneRow:
      isBoxLeftOf(headingBox, accountBox) && hasLevelCenters([headingBox, accountBox]),
    areTabsBelowHeaderRow: isBoxAbove(headingBox, tabsBox) && isBoxAbove(accountBox, tabsBox),
    areTabsAsWideAsHeaderRow:
      toLeft(tabsBox) === toLeft(headingBox) && toRight(tabsBox) === toRight(accountBox),
  };
}

function toLeft(box: Box | null): number {
  return box === null ? Number.NaN : Math.round(box.x);
}

function toRight(box: Box | null): number {
  return box === null ? Number.NaN : Math.round(box.x + box.width);
}
