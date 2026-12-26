import type { Locator, Page } from '@playwright/test';

import {
  hasNoOverlaps,
  isEachInside,
  isInsideScreen,
  isPageInsideScreenWidth,
  isTextWholeOnOneLine,
} from './boxes';

export const lightBackground = 'rgb(251, 247, 239)';
export const darkBackground = 'rgb(61, 61, 61)';

export function readBackground(locator: Locator): Promise<string> {
  return locator.evaluate(start => {
    const transparent = 'rgba(0, 0, 0, 0)';
    let element: Element | null = start;

    while (element !== null && getComputedStyle(element).backgroundColor === transparent) {
      element = element.parentElement;
    }

    return element === null ? transparent : getComputedStyle(element).backgroundColor;
  });
}

export function readPageBackground(page: Page): Promise<string> {
  return page.evaluate(() => {
    const transparent = 'rgba(0, 0, 0, 0)';
    let element = document.elementFromPoint(4, window.innerHeight - 4);

    while (element !== null && getComputedStyle(element).backgroundColor === transparent) {
      element = element.parentElement;
    }

    return element === null ? transparent : getComputedStyle(element).backgroundColor;
  });
}

export interface ThemeChoiceLayout {
  isGroupOnScreen: boolean;
  areOptionsInsideGroup: boolean;
  areOptionsApart: boolean;
  isEachOptionOnOneLine: boolean;
  isPageInsideScreenWidth: boolean;
}

export async function readThemeChoiceLayout(page: Page): Promise<ThemeChoiceLayout> {
  const group = page.getByRole('group', { name: 'Theme' });
  await group.scrollIntoViewIfNeeded();
  const options = group.getByRole('button');
  const optionList = await options.all();
  const boxes = await Promise.all(optionList.map(option => option.boundingBox()));
  const lineChecks = await Promise.all(optionList.map(isTextWholeOnOneLine));

  return {
    isGroupOnScreen: await isInsideScreen(page, group),
    areOptionsInsideGroup: await isEachInside(options, group),
    areOptionsApart: hasNoOverlaps(boxes),
    isEachOptionOnOneLine: lineChecks.every(Boolean),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
  };
}
