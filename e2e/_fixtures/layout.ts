import type { Locator, Page } from '@playwright/test';

import { dueDateDialog } from './due';
import type {
  Box,
  DueDialogLayout,
  EditorRepeatLayout,
  EditorRepeatParts,
  HistoryLayout,
  HistoryParts,
  StepLengthDialogLayout,
  TaskRowLayout,
  TaskRowParts,
} from './layout.domain';
import { shadedDays } from './shading';

export async function bottomEdge(locator: Locator): Promise<number> {
  const box = await locator.boundingBox();
  return box === null ? 0 : box.y + box.height;
}

export async function rightEdge(locator: Locator): Promise<number> {
  const box = await locator.boundingBox();
  return box === null ? Number.POSITIVE_INFINITY : box.x + box.width;
}

export async function scrollToEndAndMeasureGap(
  page: Page,
  upper: Locator,
  lower: Locator
): Promise<number> {
  await page.mouse.wheel(0, 5000);
  const upperBox = await upper.boundingBox();
  const lowerBox = await lower.boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  const isUpperOnScreen = upperBox !== null && upperBox.x >= 0 && upperBox.x < width;

  return isUpperOnScreen && lowerBox !== null ? lowerBox.y - (upperBox.y + upperBox.height) : 0;
}

export async function readDueDialogLayout(page: Page): Promise<DueDialogLayout> {
  const dialog = dueDateDialog(page);
  const calendar = dialog.getByRole('group', { name: 'Calendar' });
  const shaded = shadedDays(calendar);
  const fields = [
    dialog.getByLabel('Date', { exact: true }),
    calendar,
    dialog.getByRole('button', { name: /^Repeat, / }),
    dialog.getByRole('button', { name: /^Repeat ends, / }),
    dialog.getByRole('button', { name: 'Set date' }),
  ];

  return {
    isDialogOnScreen: await isInsideScreen(page, dialog),
    isCalendarOnScreen: await isInsideScreen(page, calendar),
    areFieldsStacked: await isStacked(fields),
    areShadedDaysInsideCalendar: await isEachInside(shaded, calendar),
    areShadedDaysRoundInTheirCells: await isEachRoundInItsCell(shaded),
  };
}

export async function readTaskRowLayout(
  page: Page,
  { row, lineParts, estimate }: TaskRowParts
): Promise<TaskRowLayout> {
  const parts = [...lineParts, estimate];
  const rowBox = await row.boundingBox();
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const lineBoxes = boxes.slice(0, lineParts.length);
  const isPageInsideScreenWidth = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth
  );
  const lineCounts = await Promise.all(parts.map(countTextLines));

  return {
    isRowOnScreen: await isInsideScreen(page, row),
    isPageInsideScreenWidth,
    arePartsInsideRow: boxes.every(box => isBoxWithin(box, rowBox)),
    arePartsSideBySide: boxes
      .slice(1)
      .every((right, index) => isBoxLeftOf(boxes[index] ?? null, right)),
    areLinePartsCentered: hasLevelCenters(lineBoxes),
    isEachPartOnOneLine: lineCounts.every(count => count <= 1),
  };
}

export async function readEditorRepeatLayout(
  page: Page,
  { card, repeat, dueFields, steps }: EditorRepeatParts
): Promise<EditorRepeatLayout> {
  const parts = [repeat.locator('svg'), repeat.getByText(/./)];
  const cardBox = await card.boundingBox();
  const repeatBox = await repeat.boundingBox();
  const partBoxes = await Promise.all(parts.map(part => part.boundingBox()));
  const dueBoxes = await Promise.all(dueFields.map(field => field.boundingBox()));
  const isPageInsideScreenWidth = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth
  );
  const lineCounts = await Promise.all(parts.map(countTextLines));

  return {
    isRepeatOnScreen: await isInsideScreen(page, repeat),
    isPageInsideScreenWidth,
    arePartsInsideCard: [repeatBox, ...partBoxes].every(box => isBoxWithin(box, cardBox)),
    arePartsSideBySide: isBoxLeftOf(partBoxes[0] ?? null, partBoxes[1] ?? null),
    isEachPartOnOneLine: lineCounts.every(count => count <= 1),
    isRepeatBelowDueFields: dueBoxes.every(box => isBoxAbove(box, repeatBox)),
    isRepeatAboveSteps: isBoxAbove(repeatBox, await steps.boundingBox()),
  };
}

export async function readHistoryLayout(
  page: Page,
  { search, filters, entries }: HistoryParts
): Promise<HistoryLayout> {
  const parts = [search, ...(await filters.all()), ...(await entries.all())];
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const onScreen = await Promise.all(parts.map(part => isInsideScreen(page, part)));
  const isPageInsideScreenWidth = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth
  );

  return {
    arePartsOnScreen: onScreen.every(Boolean),
    isPageInsideScreenWidth,
    arePartsApart: boxes.every((box, index) =>
      boxes.slice(index + 1).every(other => isBoxApart(box, other))
    ),
    isSearchTextWhole: await search.evaluate(element => element.scrollWidth <= element.clientWidth),
  };
}

export async function readStepLengthDialogLayout(page: Page): Promise<StepLengthDialogLayout> {
  const dialog = page.getByRole('dialog', { name: 'Step length' });
  const length = dialog.getByLabel('Length', { exact: true });
  const parts = dialog.getByRole('button').or(length);

  return {
    isDialogOnScreen: await isInsideScreen(page, dialog),
    arePartsInsideDialog: await isEachInside(parts, dialog),
    isLengthTextWhole: await length.evaluate(element => element.scrollWidth <= element.clientWidth),
  };
}

function isBoxApart(one: Box | null, other: Box | null): boolean {
  const isSideBySide = isBoxLeftOf(one, other) || isBoxLeftOf(other, one);
  return isSideBySide || isBoxAbove(one, other) || isBoxAbove(other, one);
}

async function countTextLines(part: Locator): Promise<number> {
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

function hasLevelCenters(boxes: (Box | null)[]): boolean {
  const centers = boxes.map(box => (box === null ? Number.NaN : box.y + box.height / 2));
  return centers.every(center => Math.abs(center - (centers[0] ?? Number.NaN)) <= 2);
}

function isBoxLeftOf(left: Box | null, right: Box | null): boolean {
  return left !== null && right !== null && left.x + left.width <= right.x;
}

async function isInsideScreen(page: Page, locator: Locator): Promise<boolean> {
  const box = await locator.boundingBox();
  const size = page.viewportSize();
  return box !== null && size !== null && isBoxInside(box, { x: 0, y: 0, ...size });
}

async function isStacked(locators: Locator[]): Promise<boolean> {
  const boxes = await Promise.all(locators.map(locator => locator.boundingBox()));
  return boxes.slice(1).every((lower, index) => isBoxAbove(boxes[index] ?? null, lower));
}

async function isEachInside(items: Locator, outer: Locator): Promise<boolean> {
  const outerBox = await outer.boundingBox();
  const boxes = await Promise.all((await items.all()).map(item => item.boundingBox()));
  return boxes.length > 0 && boxes.every(box => isBoxWithin(box, outerBox));
}

async function isEachRoundInItsCell(items: Locator): Promise<boolean> {
  const results = await Promise.all((await items.all()).map(isRoundInItsCell));
  return results.length > 0 && results.every(Boolean);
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

function isBoxWithin(inner: Box | null, outer: Box | null): boolean {
  return inner !== null && outer !== null && isBoxInside(inner, outer);
}

function isBoxInside(inner: Box, outer: Box): boolean {
  const isLeftInside = inner.x >= outer.x && inner.y >= outer.y;
  const isRightInside = inner.x + inner.width <= outer.x + outer.width;
  return isLeftInside && isRightInside && inner.y + inner.height <= outer.y + outer.height;
}

function isBoxAbove(upper: Box | null, lower: Box | null): boolean {
  return upper !== null && lower !== null && upper.y + upper.height <= lower.y;
}
