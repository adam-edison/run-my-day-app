import type { Locator, Page } from '@playwright/test';

import {
  countTextLines,
  hasNoOverlaps,
  isBoxWithin,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import type { PartsLayout } from './layout.domain';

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
