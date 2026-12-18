import { createAccount, fillSignIn } from './_fixtures/account';
import { addRoutine, addTask, readRunScreenLayout, startRoutine } from './_fixtures/routine-run';
import { openAddPicker } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

const phone = { width: 393, height: 659 };

test.use({ viewport: phone });

test.describe('a run keeps the routine it started with', () => {
  test('adds Stretch from another device during a run, finishes the run without Stretch, and plays Stretch in the next run', async ({
    page,
    browser,
    baseURL,
  }) => {
    const account = {
      name: 'Ada',
      email: 'run-keeps-routine@example.com',
      password: 'a-long-test-password',
    };
    const current = page.getByRole('region', { name: 'Current step' });
    const stepBar = page.getByRole('button', { name: /^Morning routine/ });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await createAccount(page, account.email);
    const shower = await addTask(page, { title: 'Shower' });
    const vitamins = await addTask(page, { title: 'Vitamins' });
    await addTask(page, { title: 'Stretch' });
    await addRoutine(page, 'Morning routine', [shower, vitamins]);
    await startRoutine(page, 'Morning routine');
    await expect(current.getByText('Step 1 of 2')).toBeVisible();

    const otherDevice = await browser.newContext({ baseURL, viewport: phone });
    const editor = await otherDevice.newPage();
    await editor.goto('/sign-in');
    await fillSignIn(editor, account);
    await editor.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(editor.getByRole('tablist', { name: 'Areas' })).toBeVisible();
    await editor.goto('/routines');
    await editor.getByRole('link', { name: 'Morning routine' }).click();
    await openAddPicker(editor);
    await editor.getByRole('combobox', { name: 'Task or routine' }).fill('Stretch');
    await editor.getByRole('option', { name: 'Add Stretch' }).click();
    const entries = editor.getByRole('list', { name: 'Tasks and routines in this routine' });
    await expect(entries.getByRole('listitem')).toHaveText([/Shower/, /Vitamins/, /Stretch/]);
    await expect(editor.getByText('All changes saved')).toBeVisible();
    await otherDevice.close();

    await expect(current.getByText('Step 1 of 2')).toBeVisible();
    await expect(stepBar).toContainText('Up next: Vitamins');
    await expect.poll(() => readRunScreenLayout(page)).toMatchObject({ arePartsOnScreen: true });
    await done.click();
    await expect(current.getByText('Step 2 of 2')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Vitamins' })).toBeVisible();
    await expect(stepBar).toContainText('Last step');
    await done.click();
    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();

    await startRoutine(page, 'Morning routine');

    await expect(current.getByText('Step 1 of 1')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Stretch' })).toBeVisible();
  });
});
