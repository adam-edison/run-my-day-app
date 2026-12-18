import type { Locator, Page } from '@playwright/test';

import type { Box } from './layout.domain';

export async function readBox(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox();
  if (box === null) {
    throw new Error(`${locator.toString()} is not shown on the page`);
  }
  return box;
}

export function hasLevelCenters(boxes: (Box | null)[]): boolean {
  const centers = boxes.map(box => (box === null ? Number.NaN : box.y + box.height / 2));
  return centers.every(center => Math.abs(center - (centers[0] ?? Number.NaN)) <= 2);
}

export function isBoxLeftOf(left: Box | null, right: Box | null): boolean {
  return left !== null && right !== null && left.x + left.width <= right.x;
}

export async function isInsideScreen(page: Page, locator: Locator): Promise<boolean> {
  const box = await locator.boundingBox();
  const size = page.viewportSize();
  return box !== null && size !== null && isBoxInside(box, { x: 0, y: 0, ...size });
}

export function isBoxWithin(inner: Box | null, outer: Box | null): boolean {
  return inner !== null && outer !== null && isBoxInside(inner, outer);
}

export function isBoxAbove(upper: Box | null, lower: Box | null): boolean {
  return upper !== null && lower !== null && upper.y + upper.height <= lower.y;
}

export async function isAbove(upper: Locator, lower: Locator): Promise<boolean> {
  const upperBox = await upper.boundingBox();
  const lowerBox = await lower.boundingBox();
  return isBoxAbove(upperBox, lowerBox);
}

export async function isApartThroughout(
  first: Locator,
  second: Locator,
  durationMs: number
): Promise<boolean> {
  const end = Date.now() + durationMs;
  while (Date.now() < end) {
    const boxes = await Promise.all([first.boundingBox(), second.boundingBox()]);
    if (!hasNoOverlaps(boxes)) {
      return false;
    }
  }
  return true;
}

export function hasNoOverlaps(boxes: (Box | null)[]): boolean {
  return boxes.every((box, index) =>
    boxes.slice(index + 1).every(other => box !== null && other !== null && !isOverlap(box, other))
  );
}

export async function isPageInsideScreenWidth(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
}

export async function isPlaceholderWhole(field: Locator): Promise<boolean> {
  return field.evaluate(element => {
    const input = element as HTMLInputElement;
    const typed = input.value;
    input.value = input.placeholder;
    const isWhole = input.scrollWidth <= input.clientWidth;
    input.value = typed;
    return isWhole;
  });
}

export async function countTextLines(part: Locator): Promise<number> {
  return part.evaluate(element => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const tops = new Set<number>();
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        tops.add(Math.round(rect.top));
      }
    }
    return tops.size;
  });
}

export async function isTextWholeOnOneLine(part: Locator): Promise<boolean> {
  const isUncut = await part.evaluate(element =>
    [element, ...element.querySelectorAll('*')].every(node => node.scrollWidth <= node.clientWidth)
  );
  return isUncut && (await countTextLines(part)) === 1;
}

export async function countPhraseLines(part: Locator, phrase: string): Promise<number> {
  return part.evaluate((element, wanted) => {
    const node = element.firstChild;
    const text = (node?.textContent ?? '').replaceAll('\u00A0', ' ');
    const start = text.indexOf(wanted);
    if (node === null || start < 0) {
      return 0;
    }
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, start + wanted.length);
    const tops = [...range.getClientRects()].map(rect => Math.round(rect.top));
    return new Set(tops).size;
  }, phrase);
}

export async function isStacked(locators: Locator[]): Promise<boolean> {
  const boxes = await Promise.all(locators.map(locator => locator.boundingBox()));
  return boxes.slice(1).every((lower, index) => isBoxAbove(boxes[index] ?? null, lower));
}

export async function isEachInside(items: Locator, outer: Locator): Promise<boolean> {
  const outerBox = await outer.boundingBox();
  const boxes = await Promise.all((await items.all()).map(item => item.boundingBox()));
  return boxes.length > 0 && boxes.every(box => isBoxWithin(box, outerBox));
}

export async function isEachInsideWidth(items: Locator, outer: Locator): Promise<boolean> {
  return isEachBox(
    items,
    outer,
    (box, outerBox) => box.x >= outerBox.x && box.x + box.width <= outerBox.x + outerBox.width
  );
}

export async function isEachAsWideAs(items: Locator, outer: Locator): Promise<boolean> {
  return isEachBox(
    items,
    outer,
    (box, outerBox) =>
      Math.abs(box.x - outerBox.x) <= 1 && Math.abs(box.width - outerBox.width) <= 1
  );
}

export async function isEachRoundInItsCell(items: Locator): Promise<boolean> {
  const results = await Promise.all((await items.all()).map(isRoundInItsCell));
  return results.length > 0 && results.every(Boolean);
}

export function isOnTop(locator: Locator): Promise<boolean> {
  return locator.evaluate(element => {
    const box = element.getBoundingClientRect();
    const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return element.contains(top);
  });
}

export async function isToolbarLaidOut(page: Page, name: string): Promise<boolean> {
  const buttons = await page.getByRole('toolbar', { name }).getByRole('button').all();
  const boxes = await Promise.all(buttons.map(button => readBox(button)));
  const inside = await Promise.all(buttons.map(button => isInsideScreen(page, button)));
  return hasNoOverlaps(boxes) && inside.every(Boolean);
}

async function isEachBox(
  items: Locator,
  outer: Locator,
  isFitting: (box: Box, outerBox: Box) => boolean
): Promise<boolean> {
  const outerBox = await outer.boundingBox();
  const boxes = await Promise.all((await items.all()).map(item => item.boundingBox()));
  return (
    outerBox !== null &&
    boxes.length > 0 &&
    boxes.every(box => box !== null && isFitting(box, outerBox))
  );
}

async function isRoundInItsCell(item: Locator): Promise<boolean> {
  const box = await item.boundingBox();
  const cellBox = await item.locator('..').boundingBox();
  const radius = await item.evaluate(element =>
    Number.parseFloat(getComputedStyle(element).borderTopLeftRadius)
  );
  const isCircle = box !== null && box.width === box.height && radius >= box.width / 2;
  return isCircle && isBoxWithin(box, cellBox);
}

function isBoxInside(inner: Box, outer: Box): boolean {
  const isLeftInside = inner.x >= outer.x && inner.y >= outer.y;
  const isRightInside = inner.x + inner.width <= outer.x + outer.width;
  return isLeftInside && isRightInside && inner.y + inner.height <= outer.y + outer.height;
}

function isOverlap(first: Box, second: Box): boolean {
  const isAcross = first.x < second.x + second.width && second.x < first.x + first.width;
  return isAcross && first.y < second.y + second.height && second.y < first.y + first.height;
}
