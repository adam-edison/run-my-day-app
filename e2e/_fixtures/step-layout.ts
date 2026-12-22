import type { Locator, Page } from '@playwright/test';

import {
  countTextLines,
  hasLevelCenters,
  hasNoOverlaps,
  isBoxAbove,
  isBoxLeftOf,
  isEachInside,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import type { DigitDialogLayout, StepRowsLayout } from './layout.domain';

export async function readDigitDialogLayout(
  page: Page,
  title: string,
  label: string
): Promise<DigitDialogLayout> {
  const dialog = page.getByRole('dialog', { name: title });
  const field = dialog.getByLabel(label, { exact: true });
  const parts = dialog.getByRole('button').or(field).or(dialog.getByRole('alert'));
  const boxes = await Promise.all((await parts.all()).map(part => part.boundingBox()));

  return {
    isDialogOnScreen: await isInsideScreen(page, dialog),
    arePartsInsideDialog: await isEachInside(parts, dialog),
    arePartsApart: hasNoOverlaps(boxes),
    isFieldTextWhole: await field.evaluate(element => element.scrollWidth <= element.clientWidth),
  };
}

export async function readStepRowsLayout(page: Page): Promise<StepRowsLayout> {
  const rows = await page.getByRole('list', { name: 'Steps' }).getByRole('listitem').all();
  const rowLayouts = await Promise.all(rows.map(readStepRowLayout));
  const summary = page.getByRole('form', { name: 'Edit task' }).getByText(/^\d+ steps? · /);

  return {
    areRowsInsideScreenWidth: await isPageInsideScreenWidth(page),
    areLoopButtonsBesideMoveButtons: rowLayouts.every(row => row.isLoopBesideMove),
    areLengthButtonsAboveLoopButtons: rowLayouts.every(row => row.isLengthAboveLoop),
    arePartsApart: rowLayouts.every(row => row.arePartsApart),
    summaryLineCount: await countTextLines(summary),
  };
}

async function readStepRowLayout(row: Locator) {
  const length = row.getByRole('button', { name: /^Change the length of / });
  const loop = row.getByRole('button', { name: /^Change the loop count of / });
  const settings = row.getByRole('button', { name: /^Step settings of / });
  const moveUp = row.getByRole('button', { name: / up$/ });
  const moveDown = row.getByRole('button', { name: / down$/ });
  const lengthBox = await length.boundingBox();
  const loopBox = await loop.boundingBox();
  const settingsBox = await settings.boundingBox();
  const upBox = await moveUp.boundingBox();
  const downBox = await moveDown.boundingBox();
  const actionBoxes = [loopBox, settingsBox, upBox, downBox];
  const isInOrder = isBoxLeftOf(loopBox, settingsBox) && isBoxLeftOf(settingsBox, upBox);

  return {
    isLoopBesideMove: isInOrder && hasLevelCenters(actionBoxes),
    isLengthAboveLoop: isBoxAbove(lengthBox, loopBox),
    arePartsApart: hasNoOverlaps([lengthBox, ...actionBoxes]),
  };
}
