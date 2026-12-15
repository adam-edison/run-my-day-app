import type { Locator, Page } from '@playwright/test';

import {
  countTextLines,
  hasLevelCenters,
  hasNoOverlaps,
  isBoxAbove,
  isBoxWithin,
  isEachInside,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import { dueDateDialog } from './due';

export function quickAddForm(scope: Page | Locator): Locator {
  return scope.getByRole('form', { name: 'Add a task' });
}

export async function chooseQuickAddDate(form: Locator, page: Page, date: string): Promise<void> {
  await form.getByRole('button', { name: /^Date/ }).click();
  await dueDateDialog(page).getByLabel('Date', { exact: true }).fill(date);
  await dueDateDialog(page).getByLabel('Time', { exact: true }).fill('12:00');
}

export async function readQuickAddLayout(page: Page, form: Locator) {
  const chips = form.getByRole('button');
  const title = form.getByLabel('Task title');
  const parts = chips.or(title).or(form.getByRole('alert'));
  const apartParts = chips.or(form.getByRole('alert'));
  const boxes = await Promise.all((await apartParts.all()).map(part => part.boundingBox()));
  const lines = await Promise.all((await chips.all()).map(chip => countTextLines(chip)));
  const titleBox = await title.boundingBox();
  const closeBox = await form.getByRole('button', { name: /^(Close|Clear)$/ }).boundingBox();
  const addBox = await form.getByRole('button', { name: 'Add task' }).boundingBox();
  const dateChip = form.getByRole('button', { name: /^Date/ });

  return {
    isFormOnScreen: await isInsideScreen(page, form),
    arePartsInsideForm: await isEachInside(parts, form),
    arePartsApart: hasNoOverlaps(boxes),
    isCloseInTitleRow: isBoxWithin(closeBox, titleBox),
    areChipsInOneRow: hasLevelCenters(await chipBoxes(form)),
    isTitleAboveChips: isBoxAbove(titleBox, addBox),
    isEachChipOnOneLine: lines.every(count => count <= 1),
    isDateTextWhole: await dateChip.evaluate(element =>
      [...element.querySelectorAll('div')].every(part => part.scrollWidth <= part.clientWidth)
    ),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
  };
}

function chipBoxes(form: Locator) {
  const names = ['More properties', /^Status/, /^Date/, /^Repeat/, 'Add task'];
  return Promise.all(names.map(name => form.getByRole('button', { name }).boundingBox()));
}
