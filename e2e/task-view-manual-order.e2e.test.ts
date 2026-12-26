import { fillNewAccount } from './_fixtures/account';
import {
  addFirstSort,
  chooseSortField,
  dragTaskOnto,
  findHandles,
  findTaskRows,
  makeViewManual,
} from './_fixtures/manual-order';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { createTaskView } from './_fixtures/task-views';
import { chooseView, closeSheet, openSorts } from './_fixtures/task-view-tools';
import { addReadyTask, addTask, chooseStatus } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('sorting a task view by a manual order', () => {
  test('orders a saved view by dragging and by the keyboard, and keeps the order after a reload', async ({
    page,
  }, testInfo) => {
    const account = {
      name: 'Ada',
      email: 'manual-order@example.com',
      password: 'a-long-test-password',
    };
    const manualItem = page.getByRole('menuitem', { name: 'Manual', exact: true });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    for (const title of ['Pay rent', 'Buy milk', 'Call bank']) {
      await addReadyTask(page, title);
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }

    const newSorts = await addFirstSort(page);
    await newSorts.getByRole('button', { name: 'Sort field, Title' }).click();
    await expect(page.getByRole('menuitem', { name: 'Status', exact: true })).toBeVisible();
    await expect(manualItem).toHaveCount(0);
    await page.keyboard.press('Escape');
    await closeSheet(page);
    await page.getByRole('button', { name: 'Save view' }).click();
    await page.getByLabel('Name', { exact: true }).fill('My order');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('button', { name: 'View, My order, 3 tasks' })).toBeVisible();
    await expect(findHandles(page)).toHaveCount(0);
    await savePullRequestScreenshot(page, testInfo, '01-saved-view-without-handles');

    const sorts = await chooseSortField(page, 'Title', 'Manual');
    await expect(sorts.getByRole('button', { name: 'Sort field, Manual' })).toBeVisible();
    await expect(sorts.getByRole('button', { name: /^Direction/ })).toHaveCount(0);
    await expect(sorts.getByRole('button', { name: 'Add sort' })).toHaveCount(0);
    await expect(page.getByText('Use your last manual order?')).toHaveCount(0);
    await savePullRequestScreenshot(page, testInfo, '02-sort-sheet-with-manual');
    await closeSheet(page);
    await expect(page.getByRole('button', { name: 'Manual', exact: true })).toBeVisible();
    await expect(findTaskRows(page)).toHaveText([/^Buy milk/, /^Call bank/, /^Pay rent/]);

    await dragTaskOnto(page, 'Pay rent', 'Buy milk');
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/, /^Call bank/]);
    await savePullRequestScreenshot(page, testInfo, '03-task-dragged-to-the-top');
    await page.reload();
    await chooseView(page, 'My order');
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/, /^Call bank/]);

    await page.getByLabel('Move Call bank', { exact: true }).focus();
    await page.keyboard.press('Alt+ArrowUp');
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Call bank/, /^Buy milk/]);
    await page.reload();
    await chooseView(page, 'My order');
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Call bank/, /^Buy milk/]);

    await page.getByLabel('Move Pay rent', { exact: true }).focus();
    await page.keyboard.press('Alt+ArrowDown');
    await expect(findTaskRows(page)).toHaveText([/^Call bank/, /^Pay rent/, /^Buy milk/]);
    await expect(page.getByLabel('Move Pay rent', { exact: true })).toBeFocused();
    await page.keyboard.press('Alt+ArrowDown');
    await expect(findTaskRows(page)).toHaveText([/^Call bank/, /^Buy milk/, /^Pay rent/]);
  });

  test('puts a new task last, returns a task to its old place, and drags only without a search', async ({
    page,
  }, testInfo) => {
    const account = {
      name: 'Ada',
      email: 'manual-order-places@example.com',
      password: 'a-long-test-password',
    };
    const readyFilter = {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'status', operator: 'is', value: 'ready' }],
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    for (const title of ['Pay rent', 'Call bank', 'Buy milk']) {
      await addReadyTask(page, title);
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }
    await createTaskView(page, 'My order', readyFilter);
    await page.reload();
    await chooseView(page, 'My order');
    await makeViewManual(page);
    await dragTaskOnto(page, 'Buy milk', 'Pay rent');
    await expect(findTaskRows(page)).toHaveText([/^Call bank/, /^Pay rent/, /^Buy milk/]);

    await addTask(page, 'Fix sink');
    await expect(findTaskRows(page)).toHaveText([
      /^Call bank/,
      /^Pay rent/,
      /^Buy milk/,
      /^Fix sink/,
    ]);

    await page.getByRole('link', { name: 'Pay rent', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    const taskAddress = page.url();
    await chooseStatus(page, 'Ready', 'Canceled');
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(findTaskRows(page)).toHaveText([/^Call bank/, /^Buy milk/, /^Fix sink/]);
    await page.goto(taskAddress);
    await chooseStatus(page, 'Canceled', 'Ready');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.goto('/');
    await chooseView(page, 'My order');
    await expect(findTaskRows(page)).toHaveText([
      /^Call bank/,
      /^Pay rent/,
      /^Buy milk/,
      /^Fix sink/,
    ]);

    await page.getByRole('button', { name: 'Search tasks' }).click();
    await page.getByRole('textbox', { name: 'Search tasks' }).fill('rent');
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/]);
    await expect(findHandles(page)).toHaveCount(0);
    await savePullRequestScreenshot(page, testInfo, '05-no-handles-during-a-search');
    await page.getByRole('textbox', { name: 'Search tasks' }).fill('');
    await expect(findHandles(page)).toHaveCount(4);
  });

  test('asks which order to use when an earlier manual order exists', async ({
    page,
  }, testInfo) => {
    const account = {
      name: 'Ada',
      email: 'manual-order-question@example.com',
      password: 'a-long-test-password',
    };
    const question = page.getByRole('dialog', { name: 'Use your last manual order?' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    for (const title of ['Buy milk', 'Call bank', 'Pay rent']) {
      await addReadyTask(page, title);
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }
    await createTaskView(page, 'My order', { type: 'group', match: 'all', conditions: [] });
    await page.reload();
    await chooseView(page, 'My order');
    await makeViewManual(page);
    await dragTaskOnto(page, 'Pay rent', 'Buy milk');
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/, /^Call bank/]);
    const sorts = await chooseSortField(page, 'Manual', 'Title');

    await sorts.getByRole('button', { name: 'Sort field, Title' }).click();
    await page.getByRole('menuitem', { name: 'Manual', exact: true }).click();
    await expect(question).toBeVisible();
    await savePullRequestScreenshot(page, testInfo, '06-question-about-the-last-order');
    await question.getByRole('button', { name: 'Cancel' }).click();
    await expect(sorts.getByRole('button', { name: 'Sort field, Title' })).toBeVisible();

    await sorts.getByRole('button', { name: 'Sort field, Title' }).click();
    await page.getByRole('menuitem', { name: 'Manual', exact: true }).click();
    await question.getByRole('button', { name: 'Use last order' }).click();
    await closeSheet(page);
    await expect(findTaskRows(page)).toHaveText([/^Pay rent/, /^Buy milk/, /^Call bank/]);

    await chooseSortField(page, 'Manual', 'Title');
    await closeSheet(page);
    const sortsAgain = await openSorts(page);
    await sortsAgain.getByRole('button', { name: 'Sort field, Title' }).click();
    await page.getByRole('menuitem', { name: 'Manual', exact: true }).click();
    await question.getByRole('button', { name: 'Use this order' }).click();
    await closeSheet(page);
    await expect(findTaskRows(page)).toHaveText([/^Buy milk/, /^Call bank/, /^Pay rent/]);
    await expect(findHandles(page)).toHaveCount(3);
  });
});
