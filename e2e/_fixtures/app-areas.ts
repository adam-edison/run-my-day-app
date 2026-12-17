import type { Locator, Page } from '@playwright/test';

import {
  countTextLines,
  hasNoOverlaps,
  hasLevelCenters,
  isBoxLeftOf,
  isBoxWithin,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import type { PartsLayout, PhoneHeaderPlacement } from './app-areas.domain';
import type { Box } from './layout.domain';

export async function readPartsLayout(
  page: Page,
  parts: Locator[],
  frame?: Locator
): Promise<PartsLayout> {
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const onScreen = await Promise.all(parts.map(part => isInsideScreen(page, part)));
  const lineCounts = await Promise.all(parts.map(countTextLines));
  const frameBox = frame === undefined ? null : await frame.boundingBox();

  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsOnScreen: onScreen.every(Boolean),
    arePartsApart: hasNoOverlaps(boxes),
    arePartsInsideFrame: frame === undefined || boxes.every(box => isBoxWithin(box, frameBox)),
    isEachPartOnOneLine: lineCounts.every(count => count <= 1),
  };
}

export const laidOut: PartsLayout = {
  isPageInsideScreenWidth: true,
  arePartsOnScreen: true,
  arePartsApart: true,
  arePartsInsideFrame: true,
  isEachPartOnOneLine: true,
};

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
