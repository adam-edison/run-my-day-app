import type { Locator, Page } from '@playwright/test';

import {
  hasNoOverlaps,
  hasLevelCenters,
  isBoxAbove,
  isBoxLeftOf,
  isBoxWithin,
  isInsideScreen,
} from './boxes';
import { dueDateDialog } from './due';
import type {
  DueDialogLayout,
  EditorRepeatLayout,
  EditorRepeatParts,
  FilterRowLayout,
  FilterRowParts,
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

export async function readFilterRowLayout(
  page: Page,
  { row, buttons, barParts }: FilterRowParts
): Promise<FilterRowLayout> {
  const boxes = await Promise.all(buttons.map(button => button.boundingBox()));
  const barBoxes = await Promise.all(barParts.map(part => part.boundingBox()));
  const onScreen = await Promise.all(buttons.map(button => isInsideScreen(page, button)));
  const lineTops = boxes.map(box => Math.round(box?.y ?? Number.NaN));
  const lineStarts = boxes.filter(
    (_box, index) => lineTops.indexOf(lineTops[index] ?? 0) === index
  );
  const isPageInsideScreenWidth = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth
  );
  const isRowScrolledSideways = await row.evaluate(element => {
    const ancestors: Element[] = [];
    for (let node: Element | null = element; node !== null; node = node.parentElement) {
      ancestors.push(node);
    }
    return window.scrollX !== 0 || ancestors.some(node => node.scrollLeft !== 0);
  });

  return {
    areButtonsOnScreen: onScreen.every(Boolean),
    areButtonsApart: hasNoOverlaps(boxes),
    areButtonsInReadingOrder: boxes
      .slice(1)
      .every(
        (next, index) =>
          isBoxLeftOf(boxes[index] ?? null, next) || isBoxAbove(boxes[index] ?? null, next)
      ),
    areLinesLeftAligned: lineStarts.every(box => box?.x === lineStarts[0]?.x),
    isRowInsideItsWidth: await row.evaluate(element => element.scrollWidth <= element.clientWidth),
    isRowScrolledSideways,
    isPageInsideScreenWidth,
    buttonLineCount: new Set(lineTops).size,
    areBarPartsOnOneLine: hasLevelCenters(barBoxes),
  };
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
