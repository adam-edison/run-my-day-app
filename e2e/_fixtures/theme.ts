import type { Locator, Page } from '@playwright/test';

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
