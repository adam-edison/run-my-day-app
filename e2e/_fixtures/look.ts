import type { Page } from '@playwright/test';

import type { PageLook } from './look.domain';

export function readPageLook(page: Page): Promise<PageLook> {
  return page.evaluate(() => {
    const shown = [...document.querySelectorAll<HTMLElement>('body *')].filter(element =>
      element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    );
    const largestCorner = shown.reduce((largest, element) => {
      const box = element.getBoundingClientRect();
      const radius = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius);
      const isRound = radius >= Math.min(box.width, box.height) / 2;
      return isRound ? largest : Math.max(largest, radius);
    }, 0);
    const glows = shown.filter(element => {
      const style = getComputedStyle(element);
      return style.boxShadow !== 'none' || style.backgroundImage.includes('gradient');
    });
    const outside = shown.filter(element => {
      const box = element.getBoundingClientRect();
      const isWhole = box.left >= 0 && box.right <= window.innerWidth;
      return element.childElementCount === 0 && box.width > 1 && !isWhole;
    });

    return {
      largestCorner,
      glowCount: glows.length,
      textsOutside: outside.map(element => element.textContent ?? ''),
      isPageInsideScreenWidth: document.documentElement.scrollWidth <= window.innerWidth,
    };
  });
}

export function readFocusRingColor(page: Page): Promise<string> {
  return page.evaluate(
    () => getComputedStyle(document.activeElement ?? document.body).outlineColor
  );
}
