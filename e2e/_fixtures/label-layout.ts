import { expect, type Locator, type Page } from '@playwright/test';

import { readBox } from './boxes';
import { dueDateDialog } from './due';
import { addLabel, addLongLabels, longCategory } from './labels';
import { checkScreen } from './screen-fit';
import { openFilters, openViews } from './task-view-tools';
import { openAddWindow } from './tasks';

export async function checkLabelPages(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'Edit tag' });
  const third = page.getByRole('button', { name: /^More for Third / });

  await checkScreen(page, 'the Tags page without tags', async () => {
    await page.goto('/settings/tags');
    await expect(page.getByText('No tags yet.')).toBeVisible();
  });

  await checkScreen(page, 'the Tags page with one tag', async () => {
    await addLabel(page, { kind: 'tag', name: 'Calls' });
    await page.reload();
    await expect(page.getByRole('listitem', { name: 'Calls' })).toBeVisible();
    await expectNameGap(page.getByRole('listitem', { name: 'Calls' }), 'Calls');
  });

  await checkScreen(page, 'the Tags page with long names on three levels', async () => {
    await addLongLabels(page);
    await page.reload();
    await expect(third).toBeVisible();
  });

  await checkScreen(page, 'the window to edit a tag, with an error', async () => {
    await third.click();
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    await dialog.getByLabel('Name').fill('');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog.getByText('Enter a name.')).toBeVisible();
    await expect(dialog.getByRole('radio')).toHaveCount(20);
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the question before a tag is deleted', async () => {
    await third.click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await expect(page.getByRole('dialog', { name: 'Delete this tag?' })).toBeVisible();
  });
  await page.getByRole('button', { name: 'Cancel' }).click();

  await checkScreen(page, 'the Categories page with a long name', async () => {
    await page.goto('/settings/categories');
    await expect(page.getByRole('listitem', { name: longCategory })).toBeVisible();
  });
}

export async function checkLabelPickers(page: Page): Promise<void> {
  const picker = page.getByRole('dialog', { name: 'Tags', exact: true });
  await checkScreen(page, 'the picker for ten tags', async () => {
    await page.getByRole('button', { name: /^Tags, / }).click();
    await expect(page.getByRole('list', { name: 'On this task' })).toBeVisible();
    await expect(picker.getByRole('checkbox')).toHaveCount(10);
  });

  await checkScreen(page, 'a search in the picker for tags', async () => {
    await page.getByLabel('Search tags').fill('third');
    await expect(page.getByRole('button', { name: 'Create "third"' })).toBeVisible();
    await expect(picker.getByRole('checkbox')).toHaveCount(1);
  });
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  await checkScreen(page, 'the picker for a category', async () => {
    await page.getByRole('button', { name: /^Category, / }).click();
    await expect(page.getByRole('radio', { name: longCategory })).toBeChecked();
  });
  await page.getByRole('button', { name: 'Close', exact: true }).click();
}

export async function checkLabelsOnTasksPage(page: Page): Promise<void> {
  await page.goto('/tasks');

  await checkScreen(page, 'the window after a task with a short title was added', async () => {
    const form = await openAddWindow(page);
    await addWithEnter(form, 'Water the plants');
  });

  await checkScreen(page, 'the window after a long title was added, with every value', async () => {
    const form = page.getByRole('dialog', { name: 'Add a task' });
    await addWithEnter(form, longCategory);
    await chooseWeekdayRepeat(page, form);
    await chooseEveryLabel(page, form);
  });

  await checkScreen(
    page,
    'the window to capture a task with every value and an error',
    async () => {
      const form = page.getByRole('dialog', { name: 'Add a task' });
      await form.getByLabel('Task title').press('Enter');
      await expect(form.getByLabel('Task title')).toHaveAttribute('aria-invalid', 'true');
    }
  );
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the end of the tags below the views', async () => {
    const drawer = await openViews(page);
    const last = drawer.getByRole('listitem', { name: 'Tag 10', exact: true });
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the Filter sheet with ten tags', async () => {
    const filters = await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await filterByEveryTag(page, filters);
  });
}

async function addWithEnter(form: Locator, title: string): Promise<void> {
  await form.getByLabel('Task title').fill(title);
  await form.getByLabel('Task title').press('Enter');
  await expect(form.getByText(`Added "${title}".`)).toBeVisible();
}

async function chooseWeekdayRepeat(page: Page, form: Locator): Promise<void> {
  const dialog = dueDateDialog(page);
  await form.getByRole('button', { name: 'Repeat', exact: true }).click();
  await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
  await page.getByRole('menuitem', { name: 'Every weekday' }).click();
  await dialog.getByRole('button', { name: 'Set date' }).click();
}

async function chooseEveryLabel(page: Page, form: Locator): Promise<void> {
  await form.getByRole('button', { name: 'Category', exact: true }).click();
  await page.getByRole('radio', { name: longCategory }).click();
  await form.getByRole('button', { name: 'Tags', exact: true }).click();

  await tickEveryTag(page);
  await expect(form.getByRole('button', { name: /^Tags, First / })).toBeVisible();
}

async function filterByEveryTag(page: Page, filters: Locator): Promise<void> {
  await filters.getByRole('button', { name: 'Field, Title' }).click();
  await page.getByRole('menuitem', { name: 'Tags' }).click();
  await filters.getByRole('button', { name: 'Add Tags' }).click();

  await tickEveryTag(page);
}

async function tickEveryTag(page: Page): Promise<void> {
  const picker = page.getByRole('dialog', { name: 'Tags', exact: true });
  await expect(picker.getByRole('checkbox')).toHaveCount(10);

  for (const tag of await picker.getByRole('checkbox').all()) {
    await tag.click();
  }

  await picker.getByRole('button', { name: 'Close', exact: true }).click();
}

async function expectNameGap(row: Locator, name: string): Promise<void> {
  const text = row.getByText(name, { exact: true });
  const icon = await readBox(text.locator('xpath=preceding-sibling::*[1]'));
  const { x } = await readBox(text);
  expect(x - icon.x - icon.width).toBe(8);
}
