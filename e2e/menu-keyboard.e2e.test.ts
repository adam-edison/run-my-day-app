import { fillNewAccount } from './_fixtures/account';
import { holdNextRequest } from './_fixtures/held-request';
import { readMenuLayout } from './_fixtures/menu-layout';
import { quickAddForm } from './_fixtures/quick-add';
import { expect, test } from './_fixtures/test-with-server';
import { openAddWindow } from './_fixtures/tasks';
import { openSorts } from './_fixtures/task-view-tools';

test.use({ viewport: { width: 393, height: 659 } });

const laidOut = { isMenuOnScreen: true, areItemsInsideMenu: true, isFocusedItemInsideMenu: true };

const scrolled = { isMenuOnScreen: true, areItemsInsideMenu: false, isFocusedItemInsideMenu: true };

test.describe('menus by keyboard', () => {
  test('focuses the chosen or first item when a menu opens, and moves between items with Up, Down, Home, and End in every shared menu', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const account = {
      name: 'Ada',
      email: 'menu-keyboard@example.com',
      password: 'a-long-test-password',
    };
    const form = quickAddForm(page);
    const statusMenu = page.getByRole('menu', { name: 'Status' });
    const priorityMenu = page.getByRole('menu', { name: 'Priority' });
    const accountMenu = page.getByRole('menu', { name: 'Account' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await openAddWindow(page);
    const quickStatus = form.getByRole('button', { name: 'Status, Inbox' });
    await quickStatus.focus();
    await page.keyboard.press('Enter');
    await expect(statusMenu.getByRole('menuitem', { name: 'Inbox', exact: true })).toBeFocused();
    await expect.poll(() => readMenuLayout(page, 'Status')).toEqual(laidOut);

    await page.keyboard.press('ArrowDown');
    await expect(statusMenu.getByRole('menuitem', { name: 'Ready', exact: true })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(statusMenu.getByRole('menuitem', { name: 'Started', exact: true })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(statusMenu.getByRole('menuitem', { name: 'Started', exact: true })).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(statusMenu.getByRole('menuitem', { name: 'Ready', exact: true })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(statusMenu.getByRole('menuitem', { name: 'Inbox', exact: true })).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(statusMenu.getByRole('menuitem', { name: 'Inbox', exact: true })).toBeFocused();
    await page.keyboard.press('End');
    await expect(statusMenu.getByRole('menuitem', { name: 'Started', exact: true })).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(statusMenu).toHaveCount(0);
    await expect(form.getByRole('button', { name: 'Status, Started' })).toBeFocused();

    await page.keyboard.press(' ');
    await expect(statusMenu.getByRole('menuitem', { name: 'Started', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(statusMenu).toHaveCount(0);
    await expect(form.getByRole('button', { name: 'Status, Started' })).toBeFocused();

    await form.getByRole('button', { name: 'Status, Started' }).click();
    await expect(statusMenu.getByRole('menuitem', { name: 'Started', exact: true })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(statusMenu.getByRole('menuitem', { name: 'Inbox', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(statusMenu).toHaveCount(0);

    await form.getByRole('button', { name: 'Priority', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(priorityMenu.getByRole('menuitem', { name: 'No priority' })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(priorityMenu.getByRole('menuitem', { name: 'P1 - Urgent' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(form.getByRole('button', { name: 'Priority, P1 - Urgent' })).toBeFocused();

    await form.getByLabel('Task title').fill('Call the bank');
    await form.getByLabel('Task title').press('Enter');
    await expect(form).toBeHidden();

    await page.getByRole('button', { name: 'Account', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(accountMenu.getByRole('menuitem', { name: 'Settings' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(accountMenu.getByRole('menuitem', { name: 'Sign out' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(accountMenu).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeFocused();

    await page.getByRole('link', { name: /^Call the bank/ }).click();
    const editorStatus = page.getByRole('button', { name: 'Status, Started' });
    await editorStatus.focus();
    await page.keyboard.press('Enter');
    await expect(statusMenu.getByRole('menuitem', { name: 'Started', exact: true })).toBeFocused();
    await expect.poll(() => readMenuLayout(page, 'Status')).toEqual(laidOut);
    await page.keyboard.press('End');
    await expect(statusMenu.getByRole('menuitem', { name: 'Archived', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(editorStatus).toBeFocused();

    const editorPriority = page.getByRole('button', { name: 'Priority, P1 - Urgent' });
    await editorPriority.focus();
    await page.keyboard.press('Enter');
    await expect(priorityMenu.getByRole('menuitem', { name: 'P1 - Urgent' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(priorityMenu.getByRole('menuitem', { name: 'P2 - High' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Priority, P2 - High' })).toBeFocused();
    await expect(page.getByText('All changes saved')).toBeVisible();

    const releaseUpdate = await holdNextRequest(page, '**/rpc/tasks/update');
    await page.getByLabel('Title', { exact: true }).fill('Call the bank today');
    await editorStatus.focus();
    await page.keyboard.press('Enter');
    await expect(statusMenu.getByRole('menuitem', { name: 'Done', exact: true })).toBeDisabled();
    await expect(statusMenu.getByRole('menuitem', { name: 'Started', exact: true })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(statusMenu.getByRole('menuitem', { name: 'Done', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(statusMenu.getByRole('menuitem', { name: 'Done', exact: true })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(statusMenu.getByRole('menuitem', { name: 'Canceled', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(editorStatus).toBeFocused();
    await releaseUpdate();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.setViewportSize({ width: 393, height: 240 });
    await editorStatus.evaluate(element => element.scrollIntoView({ block: 'start' }));
    await editorStatus.focus();
    await page.keyboard.press('Enter');
    await expect(statusMenu.getByRole('menuitem', { name: 'Started', exact: true })).toBeFocused();
    await expect.poll(() => readMenuLayout(page, 'Status')).toEqual(scrolled);
    await page.keyboard.press('End');
    await expect(statusMenu.getByRole('menuitem', { name: 'Archived', exact: true })).toBeFocused();
    await expect.poll(() => readMenuLayout(page, 'Status')).toEqual(scrolled);
    await page.keyboard.press('Escape');
    await expect(editorStatus).toBeFocused();

    await page.setViewportSize({ width: 1280, height: 800 });
    await editorStatus.focus();
    await page.keyboard.press('Enter');
    await expect(statusMenu.getByRole('menuitem', { name: 'Started', exact: true })).toBeFocused();
    await expect.poll(() => readMenuLayout(page, 'Status')).toEqual(laidOut);
    await page.keyboard.press('Escape');
    await expect(editorStatus).toBeFocused();

    await page.getByRole('button', { name: 'Back' }).click();

    await page.getByRole('button', { name: 'Account', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(accountMenu.getByRole('menuitem', { name: 'Settings' })).toBeFocused();
    await expect.poll(() => readMenuLayout(page, 'Account')).toEqual(laidOut);
    await page.keyboard.press('Escape');

    const sorts = page.getByLabel('Sorts', { exact: true });
    await openSorts(page);
    await sorts.getByRole('button', { name: 'Add sort' }).click();
    await sorts.getByRole('button', { name: 'Direction, Ascending' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Ascending' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Descending' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(sorts.getByRole('button', { name: 'Direction, Descending' })).toBeFocused();
  });
});
