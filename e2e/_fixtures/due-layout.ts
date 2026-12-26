import type { Locator, Page } from '@playwright/test';

import { dueDateDialog, dueTimeDialog } from './due';
import {
  hasLevelCenters,
  isBoxLeftOf,
  isEachInside,
  isEachRoundedInItsCell,
  isInsideScreen,
  isPageInsideScreenWidth,
  isStacked,
} from './boxes';
import type {
  CheckboxLayout,
  DueClockLayout,
  DueDialogFrame,
  DueDialogLayout,
  DueDialogScroll,
} from './due-layout.domain';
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
    areShadedDaysRoundedInTheirCells: await isEachRoundedInItsCell(shaded),
  };
}

export async function readDueDialogFrame(page: Page): Promise<DueDialogFrame> {
  const dialog = dueDateDialog(page);
  const rows = [
    dialog.getByRole('group', { name: 'Calendar' }),
    dialog.getByText('Repeat', { exact: true }),
    dialog.getByRole('button', { name: /^Repeat, / }),
    dialog.getByText('If missed', { exact: true }),
    dialog.getByRole('button', { name: /^If missed, / }),
    dialog.getByText('Repeat ends', { exact: true }),
    dialog.getByRole('button', { name: /^Repeat ends, / }),
  ];
  const shownRows = [];
  for (const row of rows) {
    if ((await row.count()) > 0) {
      shownRows.push(row);
    }
  }

  return {
    isTitleOnScreen: await isInsideScreen(page, dialog.getByText('Due', { exact: true })),
    isCloseOnScreen: await isInsideScreen(page, dialog.getByRole('button', { name: 'Close' })),
    isSetDateOnScreen: await isInsideScreen(page, dialog.getByRole('button', { name: 'Set date' })),
    isFillingScreen: await isFillingScreen(page, dialog),
    areRowGapsClosed: await isEachGapAtMost(shownRows, maxRowGap),
  };
}

export async function readDueDialogScroll(
  page: Page,
  anchor: Locator = dueDateDialog(page).getByRole('group', { name: 'Calendar' })
): Promise<DueDialogScroll> {
  const dialog = dueDateDialog(page);
  const edges = await anchor.evaluate(part => {
    let middle = part.parentElement;
    while (middle !== null && !['auto', 'scroll'].includes(getComputedStyle(middle).overflowY)) {
      middle = middle.parentElement;
    }
    const frame = middle?.parentElement;
    if (middle === null || frame === null || frame === undefined) {
      return { isMiddleScrolling: false, isTopShadowShown: false, isBottomShadowShown: false };
    }
    const box = middle.getBoundingClientRect();
    const shadows = Array.from(frame.children)
      .filter(child => getComputedStyle(child).boxShadow !== 'none')
      .map(child => child.getBoundingClientRect());
    return {
      isMiddleScrolling: middle.scrollHeight > middle.clientHeight,
      isTopShadowShown: shadows.some(shadow => Math.abs(shadow.top - box.top) <= 2),
      isBottomShadowShown: shadows.some(shadow => Math.abs(shadow.bottom - box.bottom) <= 2),
    };
  });
  const arrows = await dialog.getByRole('button', { name: 'Scroll to the bottom' }).count();
  return { ...edges, isScrollArrowShown: arrows > 0 };
}

export async function readCheckboxLayout(checkbox: Locator): Promise<CheckboxLayout> {
  const box = await checkbox.locator('svg').boundingBox();
  const label = await checkbox.getByText(/./).boundingBox();
  return {
    isBoxSquare: box !== null && Math.abs(box.width - box.height) <= 1,
    isLabelBesideBox: isBoxLeftOf(box, label) && hasLevelCenters([box, label]),
  };
}

export async function isShownInDialogMiddle(part: Locator): Promise<boolean> {
  return part.evaluate(element => {
    let middle = element.parentElement;
    while (middle !== null && !['auto', 'scroll'].includes(getComputedStyle(middle).overflowY)) {
      middle = middle.parentElement;
    }
    const box = element.getBoundingClientRect();
    const shown = middle?.getBoundingClientRect();
    return shown !== undefined && box.top >= shown.top - 1 && box.bottom <= shown.bottom + 1;
  });
}

export async function readDueClockLayout(page: Page): Promise<DueClockLayout> {
  const dialog = dueTimeDialog(page);
  const dial = dialog.getByRole('radiogroup', { name: 'Hour' });
  const setTime = dialog.getByRole('button', { name: 'Set time' });
  return {
    isDialogOnScreen: await isInsideScreen(page, dialog),
    isDialOnScreen: await isInsideScreen(page, dial),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    isSetTimeBelowDial: await isStacked([dial, setTime]),
  };
}

async function isFillingScreen(page: Page, locator: Locator): Promise<boolean> {
  const box = await locator.boundingBox();
  const size = page.viewportSize();
  return (
    box !== null &&
    size !== null &&
    Math.abs(box.x) <= 1 &&
    Math.abs(box.y) <= 1 &&
    Math.abs(box.width - size.width) <= 1 &&
    Math.abs(box.height - size.height) <= 1
  );
}

async function isEachGapAtMost(locators: Locator[], most: number): Promise<boolean> {
  const boxes = await Promise.all(locators.map(locator => locator.boundingBox()));
  return boxes.slice(1).every((lower, index) => {
    const upper = boxes[index] ?? null;
    return upper !== null && lower !== null && lower.y - (upper.y + upper.height) <= most;
  });
}

async function isBesideAndLevel(left: Locator, right: Locator): Promise<boolean> {
  const boxes = await Promise.all([left.boundingBox(), right.boundingBox()]);
  return isBoxLeftOf(boxes[0], boxes[1]) && hasLevelCenters(boxes);
}

async function isTextUncut(field: Locator): Promise<boolean> {
  return field.evaluate(element => element.scrollWidth <= element.clientWidth);
}

const maxRowGap = 12;
