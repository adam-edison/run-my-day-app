import type { Locator, Page } from '@playwright/test';

import {
  countTextLines,
  hasNoOverlaps,
  isBoxAbove,
  isBoxWithin,
  isEachInside,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import { dueDateDialog } from './due';
import type { Box } from './layout.domain';

export function quickAddForm(scope: Page | Locator): Locator {
  return scope.getByRole('dialog', { name: 'Add a task' });
}

export async function chooseQuickAddDate(form: Locator, page: Page, date: string): Promise<void> {
  await form.getByRole('button', { name: /^Date/ }).click();
  await dueDateDialog(page).getByLabel('Date', { exact: true }).fill(date);
  await dueDateDialog(page).getByLabel('Time', { exact: true }).fill('12:00');
}

export async function readQuickAddLayout(page: Page, form: Locator) {
  const chips = form.getByRole('button');
  const lines = await Promise.all((await chips.all()).map(chip => countTextLines(chip)));
  const dateChip = form.getByRole('button', { name: /^Date/ });

  return {
    ...(await readQuickAddBoxLayout(page, form, { field: 'Task title', add: 'Add task' })),
    isEachChipOnOneLine: lines.every(count => count <= 1),
    isDateTextWhole: await dateChip.evaluate(element =>
      [...element.querySelectorAll('div')].every(part => part.scrollWidth <= part.clientWidth)
    ),
  };
}

export async function readQuickAddBoxLayout(
  page: Page,
  form: Locator,
  names: { field: string; add: string }
) {
  const buttons = form.getByRole('button');
  const field = form.getByLabel(names.field);
  const parts = buttons.or(field).or(form.getByRole('alert'));
  const apartParts = buttons.or(form.getByRole('alert'));
  const boxes = await Promise.all((await apartParts.all()).map(part => part.boundingBox()));
  const fieldBox = await field.boundingBox();
  const closeBox = await form.getByRole('button', { name: /^(Close|Clear)$/ }).boundingBox();
  const addBox = await form.getByRole('button', { name: names.add }).boundingBox();

  return {
    isFormOnScreen: await isInsideScreen(page, form),
    arePartsInsideForm: await isEachInside(parts, form),
    arePartsApart: hasNoOverlaps(boxes),
    isCloseInTitleRow: isBoxWithin(closeBox, fieldBox),
    isSendAtEnd: isLastBox(addBox, await chipBoxes(form)),
    isTitleAboveChips: isBoxAbove(fieldBox, addBox),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
  };
}

function isLastBox(last: Box | null, boxes: (Box | null)[]): boolean {
  return (
    last !== null &&
    boxes.every(
      box =>
        box === null ||
        (box.x + box.width <= last.x + last.width + 1 &&
          box.y + box.height <= last.y + last.height + 1)
    )
  );
}

async function chipBoxes(form: Locator) {
  const all = await form.getByRole('button').all();
  const names = await Promise.all(all.map(chip => chip.getAttribute('aria-label')));
  const kept = all.filter((_, index) => !/^(Close|Clear)$/.test(names[index] ?? ''));
  return Promise.all(kept.map(chip => chip.boundingBox()));
}
