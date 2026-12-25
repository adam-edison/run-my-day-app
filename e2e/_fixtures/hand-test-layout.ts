import type { Locator, Page } from '@playwright/test';

import { hasNoOverlaps, isBoxWithin, isPageInsideScreenWidth } from './boxes';

const WHOLE_TEXTS = 'h1, h2, h3, p, li, b, .test span, .foot span, .pair button, .main';

interface HandTestPageLayout {
  isPageInsideScreenWidth: boolean;
  cutOffTexts: string[];
  overlappingRows: number;
  isCopyButtonApart: boolean;
}

export async function readHandTestPageLayout(page: Page): Promise<HandTestPageLayout> {
  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    cutOffTexts: await page.locator(WHOLE_TEXTS).evaluateAll(elements => {
      const width = document.documentElement.clientWidth;
      const cutOff = elements.filter(element => {
        const { left, right } = element.getBoundingClientRect();
        const isInside = left >= 0 && right <= width;
        const isWhole =
          element.scrollWidth <= element.clientWidth ||
          getComputedStyle(element).display === 'inline';
        return element.checkVisibility() && !(isInside && isWhole);
      });
      return cutOff.map(element => element.textContent);
    }),
    overlappingRows: await countOverlappingRows(page.locator('main > *:not(.top):not(.foot)')),
    isCopyButtonApart: await isCopyButtonApart(page),
  };
}

export async function hasSubmitBarInside(page: Page): Promise<boolean> {
  const bar = page.locator('footer');
  const barBox = await bar.boundingBox();
  const parts = [page.getByRole('status'), page.getByRole('button', { name: 'Submit results' })];
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const height = page.viewportSize()?.height ?? 0;
  const isAtBottom = barBox !== null && Math.round(barBox.y + barBox.height) === height;
  return isAtBottom && hasNoOverlaps(boxes) && boxes.every(box => isBoxWithin(box, barBox));
}

async function isCopyButtonApart(page: Page): Promise<boolean> {
  const parts = await page.locator('.code > *').all();
  return hasNoOverlaps(await Promise.all(parts.map(part => part.boundingBox())));
}

async function countOverlappingRows(rows: Locator): Promise<number> {
  const boxes = await Promise.all((await rows.all()).map(row => row.boundingBox()));
  return boxes.slice(1).filter((box, index) => {
    const above = boxes[index] ?? null;
    return !hasNoOverlaps([above, box]);
  }).length;
}
