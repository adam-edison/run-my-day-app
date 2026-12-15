import type { Locator, Page } from '@playwright/test';

import {
  countTextLines,
  hasLevelCenters,
  hasNoOverlaps,
  isBoxAbove,
  isBoxLeftOf,
  isBoxWithin,
  isEachInside,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import type {
  CompletionToastLayout,
  EditorRepeatLayout,
  EditorRepeatParts,
  FilterRowLayout,
  FilterRowParts,
  HistoryLayout,
  HistoryParts,
  RoutineListLayout,
  RoutineListParts,
  StepLengthDialogLayout,
  TaskRowLayout,
  TaskRowParts,
} from './layout.domain';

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

export async function readTaskRowLayout(
  page: Page,
  { row, lineParts, estimate }: TaskRowParts
): Promise<TaskRowLayout> {
  const parts = [...lineParts, estimate];
  const rowBox = await row.boundingBox();
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const lineBoxes = boxes.slice(0, lineParts.length);
  const lineCounts = await Promise.all(parts.map(countTextLines));

  return {
    isRowOnScreen: await isInsideScreen(page, row),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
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
  const lineCounts = await Promise.all(parts.map(countTextLines));

  return {
    isRepeatOnScreen: await isInsideScreen(page, repeat),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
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
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    buttonLineCount: new Set(lineTops).size,
    areBarPartsOnOneLine: hasLevelCenters(barBoxes),
  };
}

export async function readHistoryLayout(
  page: Page,
  { search, filters, entries }: HistoryParts
): Promise<HistoryLayout> {
  const parts = [search, ...(await filters.all()), ...(await entries.all())];
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const onScreen = await Promise.all(parts.map(part => isInsideScreen(page, part)));

  return {
    arePartsOnScreen: onScreen.every(Boolean),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsApart: hasNoOverlaps(boxes),
    isSearchTextWhole: await search.evaluate(element => element.scrollWidth <= element.clientWidth),
  };
}

export async function readStepLengthDialogLayout(page: Page): Promise<StepLengthDialogLayout> {
  const dialog = page.getByRole('dialog', { name: 'Step length' });
  const length = dialog.getByLabel('Length', { exact: true });
  const parts = dialog.getByRole('button').or(length).or(dialog.getByRole('alert'));
  const boxes = await Promise.all((await parts.all()).map(part => part.boundingBox()));

  return {
    isDialogOnScreen: await isInsideScreen(page, dialog),
    arePartsInsideDialog: await isEachInside(parts, dialog),
    arePartsApart: hasNoOverlaps(boxes),
    isLengthTextWhole: await length.evaluate(element => element.scrollWidth <= element.clientWidth),
  };
}

export async function readRoutineListLayout(
  page: Page,
  { form, rows }: RoutineListParts
): Promise<RoutineListLayout> {
  const rowList = await rows.all();
  const rowBoxes = await Promise.all(rowList.map(row => row.boundingBox()));
  const formBox = await form.boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  const textsInside = await Promise.all(rowList.map(row => isEachInside(row.getByText(/./), row)));

  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    areRowsInsideScreenWidth: rowBoxes.every(
      box => box !== null && box.x >= 0 && box.x + box.width <= width
    ),
    areTextsInsideRows: textsInside.every(Boolean),
    arePartsApart: hasNoOverlaps([formBox, ...rowBoxes]),
  };
}

export async function isSignInFormLaidOut(page: Page): Promise<boolean> {
  const form = page.getByRole('form', { name: 'Sign in' });
  const parts = [
    form.getByRole('heading', { name: 'Sign in' }),
    form.getByLabel('Email', { exact: true }),
    form.getByLabel('Password', { exact: true }),
    form.getByRole('button', { name: 'Sign in', exact: true }),
  ];
  const alert = form.getByRole('alert');
  const shownParts = (await alert.isVisible()) ? [...parts, alert] : parts;
  const boxes = await Promise.all(shownParts.map(part => part.boundingBox()));
  const isEachInside = await Promise.all(shownParts.map(part => isInsideScreen(page, part)));

  return hasNoOverlaps(boxes) && isEachInside.every(Boolean) && (await isInsideScreen(page, form));
}

export async function readCompletionToastLayout(page: Page): Promise<CompletionToastLayout> {
  const toast = page.getByRole('status').filter({ hasText: 'Completed. Next due' });
  const parts = [
    toast.getByText(/^Completed\. Next due/),
    toast.getByRole('button', { name: 'Undo the completion' }),
    toast.getByRole('button', { name: 'Close' }),
  ];
  const toastBox = await toast.boundingBox();
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const bar = page.getByRole('toolbar', { name: 'Task actions' });

  return {
    isToastOnScreen: await isInsideScreen(page, toast),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsInsideToast: boxes.every(box => isBoxWithin(box, toastBox)),
    arePartsApart: hasNoOverlaps(boxes),
    isToastAboveBar: isBoxAbove(toastBox, await bar.boundingBox()),
  };
}
