import { expect, type Locator, type Page } from '@playwright/test';

import { dueDateDialog } from './due';
import { holdNextRequest } from './held-request';
import { useHistoryByKeyboard } from './history-keyboard';
import { findTaskRows } from './manual-order';
import { pressTabUntilFocused } from './repeat-count';
import { openStep } from './step-list';

export async function useTasksByKeyboard(page: Page): Promise<void> {
  await searchTasks(page);
  await filterAndSaveView(page);
  await chooseRepeatOfNewTask(page);
  await addTwoTasks(page);
  await page.getByRole('link', { name: 'Pay rent', exact: true }).click();
  await moveInStatusMenu(page);
  await insertStep(page);
  await typeStepLength(page);
  await typeStepLoops(page);
  await useHistoryByKeyboard(page);
}

async function searchTasks(page: Page): Promise<void> {
  const search = page.getByRole('button', { name: 'Search tasks' });
  await search.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('textbox', { name: 'Search tasks' })).toBeFocused();
  await page.keyboard.type('milk');
  await expect(findTaskRows(page)).toHaveText([/^Buy milk/]);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Close search' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();
}

async function filterAndSaveView(page: Page): Promise<void> {
  const more = page.getByRole('button', { name: 'More', exact: true });
  const filters = page.getByLabel('Filters', { exact: true });
  const condition = filters.getByRole('button', { name: 'Condition, contains' });
  const viewTitle = page.getByRole('button', { name: /^View, / });
  const saveDialog = page.getByRole('dialog', { name: 'Save view' });
  await more.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Filter' })).toBeFocused();
  await page.keyboard.press('Enter');
  await pressTabUntilFocused(page, filters.getByRole('button', { name: 'Add filter' }));
  await page.keyboard.press('Enter');
  await filters.getByLabel('Value').focus();
  await page.keyboard.type('pay');
  await condition.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'contains', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(condition).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(filters).toBeHidden();
  await expect(more).toBeFocused();

  await page.getByRole('button', { name: 'Save view' }).focus();
  await page.keyboard.press('Enter');
  await expect(saveDialog.getByLabel('Name')).toBeFocused();
  await page.keyboard.type('Bills');
  await page.keyboard.press('Enter');
  await expect(viewTitle).toHaveAccessibleName('View, Bills, 1 task');

  await viewTitle.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'All tasks', exact: true }).focus();
  await page.keyboard.press('Space');
  await expect(viewTitle).toHaveAccessibleName(/^View, All tasks, /);
  await expect(viewTitle).toBeFocused();
}

async function chooseRepeatOfNewTask(page: Page): Promise<void> {
  const window = page.getByRole('dialog', { name: 'Add a task' });
  const dialog = dueDateDialog(page);
  await page.getByRole('button', { name: 'Add', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(window.getByLabel('Task title')).toBeFocused();
  await window.getByRole('button', { name: 'Repeat', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('button', { name: "Repeat, Doesn't repeat" })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: "Doesn't repeat" })).toBeFocused();
  await page.getByRole('menuitem', { name: 'Daily' }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('button', { name: 'Repeat, Daily' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await window.getByLabel('Task title').focus();
  await page.keyboard.type('Pay gas');
  await window.getByRole('button', { name: 'Clear' }).focus();
  await page.keyboard.press('Enter');
  await expect(window.getByLabel('Task title')).toBeFocused();
  await expect(window.getByLabel('Task title')).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(window).toBeHidden();
}

async function addTwoTasks(page: Page): Promise<void> {
  const window = page.getByRole('dialog', { name: 'Add a task' });
  const add = page.getByRole('button', { name: 'Add', exact: true });
  await add.focus();
  for (const title of ['Water plants', 'Sweep floor']) {
    await page.keyboard.press('Enter');
    await expect(window.getByLabel('Task title')).toBeFocused();
    await page.keyboard.type(title);
    await page.keyboard.press('Enter');
    await expect(window).toBeHidden();
    await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    await expect(add).toBeFocused();
  }
}

async function typeStepLoops(page: Page): Promise<void> {
  const row = page.getByRole('button', { name: /^Loops, / });
  const dialog = page.getByRole('dialog', { name: 'Step loops' });
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByLabel('Loops', { exact: true })).toBeFocused();
  await page.keyboard.type('12');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(row).toHaveAccessibleName('Loops, 12');
}

async function moveInStatusMenu(page: Page): Promise<void> {
  const status = page.getByRole('button', { name: 'Status, Ready' });
  const moves = [
    ['End', 'Archived'],
    ['ArrowDown', 'Archived'],
    ['Home', 'Ready'],
    ['ArrowUp', 'Ready'],
    ['ArrowDown', 'Started'],
  ] as const;
  await status.focus();
  await page.keyboard.press('Enter');
  await expect(statusItem(page, 'Ready')).toBeFocused();

  for (const [key, name] of moves) {
    await page.keyboard.press(key);
    await expect(statusItem(page, name)).toBeFocused();
  }

  await page.keyboard.press('Escape');
  await expect(status).toBeFocused();
  const releaseSave = await holdNextRequest(page, '**/rpc/tasks/update');
  await page.getByLabel('Title', { exact: true }).fill('Pay the rent');
  await status.focus();
  await page.keyboard.press('Enter');
  await expect(statusItem(page, 'Done')).toBeDisabled();
  await expect(statusItem(page, 'Ready')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(statusItem(page, 'Done')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(statusItem(page, 'Done')).toBeFocused();
  await page.keyboard.press('Escape');
  await releaseSave();
  await expect(page.getByText('All changes saved')).toBeVisible();
}

async function insertStep(page: Page): Promise<void> {
  const insertBar = page.getByRole('toolbar', { name: 'Insert between steps' });
  await startInsertMode(page);
  await page.getByRole('button', { name: 'Insert at the end' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('textbox', { name: 'Step name' })).toBeFocused();
  await page.keyboard.type('Log out');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Step 2', { exact: true })).toHaveText('Log out');

  await startInsertMode(page);
  await expect(insertBar).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(insertBar).toHaveCount(0);
  await expect(page.getByLabel('Step 3', { exact: true })).toHaveCount(0);
}

async function startInsertMode(page: Page): Promise<void> {
  const more = page.getByRole('button', { name: 'More', exact: true });
  await more.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Select steps' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Insert between steps' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(more).toBeFocused();
}

async function typeStepLength(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'Step length' });
  const length = dialog.getByLabel('Length', { exact: true });
  const deleteDigit = dialog.getByRole('button', { name: 'Delete the last digit' });
  await openStep(page, 'Log out');
  await page.getByRole('button', { name: /^Length, / }).click();
  await expect(length).toBeFocused();
  await dialog.getByRole('button', { name: '1', exact: true }).click();
  await page.keyboard.type('2');
  await expect(length).toHaveValue('00h 00m 12s');
  await deleteDigit.click();
  await page.keyboard.press('Backspace');
  await expect(deleteDigit).toBeDisabled();
  await deleteDigit.click({ force: true });
  await page.keyboard.type('34');
  await dialog.getByText('Step length', { exact: true }).click();
  await page.keyboard.type('5');
  await expect(length).toBeFocused();
  await expect(length).toHaveValue('00h 03m 45s');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Length, 3 min 45 s' })).toBeVisible();
}

function statusItem(page: Page, name: string): Locator {
  return page.getByRole('menuitem', { name, exact: true });
}
