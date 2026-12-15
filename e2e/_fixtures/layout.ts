import type { Locator, Page } from '@playwright/test';

import { dueDateDialog } from './due';
import type { Box, DueDialogLayout } from './layout.domain';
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
