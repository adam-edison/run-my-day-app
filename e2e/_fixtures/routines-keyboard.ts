import { expect, type Page } from '@playwright/test';

import { addRoutine, addTask } from './routine-run';

export async function useRoutinesByKeyboard(page: Page): Promise<void> {
  const name = page.getByRole('textbox', { name: 'Name' });
  const stretch = await addTask(page, { title: 'Stretch', status: 'ready' });
  await addRoutine(page, 'Warm up', [stretch]);
  const evening = await addRoutine(page, 'Evening routine', []);
  await page.goto(`/routines/${evening}`);
  await expect(name).toHaveValue('Evening routine');

  await addThreeEntries(page);
  await moveAndRemoveEntry(page);

  await page.getByRole('link', { name: /^Warm up, Included routine/ }).focus();
  await page.keyboard.press('Enter');
  await expect(name).toHaveValue('Warm up');
  const trail = page.getByRole('navigation', { name: 'Breadcrumbs' }).filter({ visible: true });
  await trail.getByRole('link', { name: 'Evening routine' }).focus();
  await page.keyboard.press('Enter');
  await expect(name).toHaveValue('Evening routine');

  await archiveOpenRoutine(page);
}

async function addThreeEntries(page: Page): Promise<void> {
  const opener = page.getByRole('button', { name: 'Add a task or routine' });
  const field = page.getByRole('combobox', { name: 'Task or routine' });
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(field).toBeFocused();

  await page.keyboard.type('Warm');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Added "Warm up".')).toBeVisible();
  await expect(field).toBeFocused();
  await page.keyboard.type('Stretch');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Added "Stretch".')).toBeVisible();
  await expect(field).toBeFocused();
  await page.keyboard.type('Shower');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Added "Shower".')).toBeVisible();
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(field).toBeHidden();
  await expect(opener).toBeFocused();
}

async function moveAndRemoveEntry(page: Page): Promise<void> {
  const list = page.getByRole('list', { name: 'Tasks and routines in this routine' });
  const rows = list.getByRole('listitem');
  const handle = page.getByLabel('Move Stretch', { exact: true });
  const checkbox = page.getByRole('checkbox', { name: 'Select Stretch' });
  await expect(rows).toHaveText([/Warm up/, /Stretch/, /Shower/]);
  await handle.focus();
  await page.keyboard.press('Alt+ArrowUp');
  await expect(rows).toHaveText([/Stretch/, /Warm up/, /Shower/]);

  await page.getByRole('button', { name: 'More', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem', { name: 'Select', exact: true }).focus();
  await page.keyboard.press('Enter');
  await checkbox.focus();
  await page.keyboard.press('Space');
  await expect(checkbox).toBeChecked();
  await page.getByRole('button', { name: 'Remove from routine' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Done', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(rows).toHaveText([/Warm up/, /Shower/]);
}

async function archiveOpenRoutine(page: Page): Promise<void> {
  const more = page.getByRole('button', { name: 'More', exact: true });
  const question = page.getByRole('dialog', { name: 'Archive this routine?' });
  await more.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('menuitem', { name: 'Routine settings' })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: 'Archive routine' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(question).toBeVisible();
  await expect(more).not.toBeFocused();
  await question.getByRole('button', { name: 'Archive', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Restore', exact: true })).toBeVisible();
}
