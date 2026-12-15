import type { Locator, Page } from '@playwright/test';

import { dueDateDialog, dueTimeDialog } from './due';
import { hasLevelCenters, isBoxLeftOf, isBoxWithin, isInsideScreen, isStacked } from './layout';
import type { DueClockLayout, DueDialogLayout } from './layout.domain';
import { shadedDays } from './shading';

export async function readDueDialogLayout(page: Page): Promise<DueDialogLayout> {
  const dialog = dueDateDialog(page);
  const calendar = dialog.getByRole('group', { name: 'Calendar' });
  const shaded = shadedDays(calendar);
  const date = dialog.getByLabel('Date', { exact: true });
  const time = dialog.getByLabel('Time', { exact: true });
  const fields = [
    date,
    calendar,
    dialog.getByRole('button', { name: /^Repeat, / }),
    dialog.getByRole('button', { name: /^Repeat ends, / }),
    dialog.getByRole('button', { name: 'Set date' }),
  ];

  return {
    isDialogOnScreen: await isInsideScreen(page, dialog),
    isCalendarOnScreen: await isInsideScreen(page, calendar),
    isTimeBesideDate: await isBesideAndLevel(date, time),
    areDateAndTimeTextsUncut: (await Promise.all([date, time].map(isTextUncut))).every(Boolean),
    areFieldsStacked: await isStacked(fields),
    areShadedDaysInsideCalendar: await isEachInside(shaded, calendar),
    areShadedDaysRoundInTheirCells: await isEachRoundInItsCell(shaded),
  };
}

export async function readDueClockLayout(page: Page): Promise<DueClockLayout> {
  const dialog = dueTimeDialog(page);
  const dial = dialog.getByRole('radiogroup', { name: 'Hour' });
  const setTime = dialog.getByRole('button', { name: 'Set time' });
  const isPageInsideScreenWidth = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth
  );

  return {
    isDialogOnScreen: await isInsideScreen(page, dialog),
    isDialOnScreen: await isInsideScreen(page, dial),
    isPageInsideScreenWidth,
    isSetTimeBelowDial: await isStacked([dial, setTime]),
  };
}

async function isBesideAndLevel(left: Locator, right: Locator): Promise<boolean> {
  const boxes = await Promise.all([left.boundingBox(), right.boundingBox()]);
  return isBoxLeftOf(boxes[0], boxes[1]) && hasLevelCenters(boxes);
}

async function isTextUncut(field: Locator): Promise<boolean> {
  return field.evaluate(element => element.scrollWidth <= element.clientWidth);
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
