import { expect, type Locator, type Page, test } from '@playwright/test';

import { isInsideScreen, isPageInsideScreenWidth } from './boxes';
import { readPageLook } from './look';
import { readPartsFit } from './parts-fit';
import type { PressPart, ScreenEnd, ScreenFit } from './screen-fit.domain';
import { waitForSettledScreen } from './screenshots';

const CONTENT = [
  '[role="button"]',
  '[role="link"]',
  '[role="switch"]',
  '[role="checkbox"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="radio"]',
  '[role="heading"]',
  'input',
  'textarea',
].join(', ');

const LARGEST_CORNER = 8;

const WHOLE_SCREEN: ScreenFit = {
  overlapping: [],
  outsideWidth: [],
  cutOff: [],
  tooLow: [],
  covered: [],
  unreachable: [],
  isPageInsideScreenWidth: true,
};

export async function checkScreen(
  page: Page,
  name: string,
  open: () => Promise<unknown>
): Promise<void> {
  await test.step(name, async () => {
    await open();
    await expectWholeScreen(page);
  });
}

async function expectWholeScreen(page: Page): Promise<void> {
  await waitForSettledScreen(page);
  const layer = await findTopLayer(page);

  for (const end of ['bottom', 'top'] as const) {
    await scrollTo(layer, end);
    await expect.poll(() => readScreenFit(page, layer, end)).toEqual(WHOLE_SCREEN);
  }

  if ((await findOpenLayers(page).count()) > 0) {
    await expect.poll(() => isInsideScreen(page, layer)).toBe(true);
    return;
  }

  const { glowCount, largestCorner } = await readPageLook(page);
  expect(glowCount).toBe(0);
  expect(largestCorner).toBeLessThanOrEqual(LARGEST_CORNER);
}

async function readScreenFit(page: Page, layer: Locator, end: ScreenEnd): Promise<ScreenFit> {
  const { overlaps, outside, cut, shortRows } = await readPartsFit(layer);
  const parts = await layer.evaluate(collectPressParts, { content: CONTENT, end });

  return {
    overlapping: overlaps,
    outsideWidth: outside,
    cutOff: cut,
    tooLow: shortRows,
    covered: parts.filter(part => part.isCovered).map(part => part.name),
    unreachable: parts.filter(part => part.isUnreachable).map(part => part.name),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
  };
}

function findOpenLayers(page: Page): Locator {
  return page.locator('[role="dialog"], [role="menu"]').filter({ visible: true });
}

async function findTopLayer(page: Page): Promise<Locator> {
  const layers = findOpenLayers(page);
  return (await layers.count()) > 0 ? layers.last() : page.locator('body');
}

function scrollTo(layer: Locator, end: ScreenEnd): Promise<void> {
  return layer.evaluate((root, wantedEnd) => {
    const scrollers = [...root.querySelectorAll('*')].filter(element =>
      ['auto', 'scroll'].includes(getComputedStyle(element).overflowY)
    );
    scrollers.forEach(element => {
      element.scrollTop = wantedEnd === 'top' ? 0 : element.scrollHeight;
    });
  }, end);
}

function collectPressParts(
  root: Element,
  { content, end }: { content: string; end: ScreenEnd }
): PressPart[] {
  const middle = window.innerHeight / 2;
  const scrollers = [...document.querySelectorAll('*')].filter(element =>
    ['auto', 'scroll'].includes(getComputedStyle(element).overflowY)
  );
  const parts = [...root.querySelectorAll<HTMLElement>(content)].filter(
    element =>
      element.closest('[aria-hidden="true"]') === null &&
      element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  );

  return parts.map(element => {
    const box = element.getBoundingClientRect();
    const frames = scrollers.filter(frame => frame !== element && frame.contains(element));
    const areas = frames.map(frame => frame.getBoundingClientRect());
    const top = Math.max(box.top, ...areas.map(area => area.top));
    const bottom = Math.min(box.bottom, ...areas.map(area => area.bottom));
    const isShown = bottom - top > 8 && box.width > 1;
    const isAtEnd = frames.length === 0 || (end === 'top' ? bottom < middle : top > middle);
    const home = frames.at(-1) ?? element.closest('[role="radiogroup"]') ?? element;
    const isCoveredAt = [top + 4, (top + bottom) / 2, bottom - 4].map(y => {
      const front = document.elementFromPoint(box.left + box.width / 2, y);
      return front === null || !(home.contains(front) || front.contains(element));
    });

    return {
      name: element.ariaLabel ?? element.textContent,
      isCovered: isShown && isAtEnd && isCoveredAt.some(Boolean),
      isUnreachable: frames.length === 0 && box.bottom > window.innerHeight + 1,
    };
  });
}
