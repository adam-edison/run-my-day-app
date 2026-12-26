import { addAndOpenTask, openPlan, readStepTitles } from './_fixtures/tasks';
import { createAccount, fillNewAccount, fillSignIn } from './_fixtures/account';
import { changeNextRequest } from './_fixtures/changed-request';
import { expect, test } from './_fixtures/test-with-server';
import { addTask } from './_fixtures/routine-run';
import { openTask } from './_fixtures/step-groups';
import { addToSteps, fillNewStep, renameItem } from './_fixtures/step-list';
import { chooseInEditorMenu, openEditorMenu } from './_fixtures/editor-menu';

test.describe('insert a step', () => {
  test('inserts at chosen positions and shows insert mode UI', async ({ page }) => {
    await createAccount(page, 'insert-step@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    await addToSteps(page, 'Step', 'Neck rolls');
    await addToSteps(page, 'Step', 'Shoulder stretch');
    await expect(page.getByText('All changes saved')).toBeVisible();

    await chooseInEditorMenu(page, 'Insert between steps');
    const insertBar = page.getByRole('toolbar', { name: 'Insert between steps' });
    await expect(insertBar.getByText('Tap where to add.')).toBeVisible();
    await expect(insertBar.getByRole('button', { name: 'Cancel' })).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'Areas' })).toHaveCount(0);

    const lines = page.getByRole('button', { name: /^Insert (before|in|at) / });
    await expect(lines).toHaveCount(4);
    await expect(lines.nth(0)).toHaveAccessibleName('Insert before Fill water bottle');
    await expect(lines.nth(3)).toHaveAccessibleName('Insert at the end');
    for (let i = 0; i < 4; i++) {
      const box = await lines.nth(i).boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(40);
      expect(box?.width ?? 0).toBeGreaterThan(300);
    }
    await expect(page.getByLabel('Step 1', { exact: true })).toHaveText('Fill water bottle');
    await expect(page.getByRole('button', { name: /^Settings of / })).toHaveCount(0);
    await expect(page.getByLabel('Move Fill water bottle', { exact: true })).not.toHaveAttribute(
      'tabindex',
      '0'
    );

    await lines.nth(2).click();
    await fillNewStep(page, { name: 'Arm circles' });
    await expect
      .poll(() => readStepTitles(page))
      .toEqual(['Fill water bottle', 'Neck rolls', 'Arm circles', 'Shoulder stretch']);
    await expect(page.getByText('4 steps, 20 min', { exact: true })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('inserts a step before the first step and a step group at the end, then cancel and escape keep steps', async ({
    page,
  }) => {
    await createAccount(page, 'insert-positions@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    await addToSteps(page, 'Step', 'Neck rolls');
    await addToSteps(page, 'Step', 'Shoulder stretch');
    await expect(page.getByText('All changes saved')).toBeVisible();

    await chooseInEditorMenu(page, 'Insert between steps');
    await page.getByRole('button', { name: 'Insert before Fill water bottle' }).click();
    await fillNewStep(page, { name: 'Stand up' });
    await expect.poll(() => readStepTitles(page)).toHaveLength(4);
    await expect(page.getByText('4 steps, 20 min', { exact: true })).toBeVisible();

    await chooseInEditorMenu(page, 'Insert between steps');
    await page.getByRole('button', { name: 'Insert at the end' }).click();
    await page.getByRole('tab', { name: 'Step group', exact: true }).click();
    await fillNewStep(page, { isGroup: true, name: 'Cool down' });
    await expect
      .poll(() => readStepTitles(page))
      .toEqual(['Stand up', 'Fill water bottle', 'Neck rolls', 'Shoulder stretch', 'Cool down']);

    await chooseInEditorMenu(page, 'Insert between steps');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect.poll(() => readStepTitles(page)).toHaveLength(5);
    await chooseInEditorMenu(page, 'Insert between steps');
    await expect(page.getByRole('toolbar', { name: 'Insert between steps' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('toolbar', { name: 'Insert between steps' })).toHaveCount(0);
    await expect.poll(() => readStepTitles(page)).toHaveLength(5);
  });

  test('leaves Insert between steps out of the menu on a done task', async ({ page }) => {
    await createAccount(page, 'insert-disabled@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Complete all steps' }).click();
    await expect(page.getByText('Done, read-only')).toBeVisible();
    await openEditorMenu(page);
    await expect(page.getByRole('menuitem')).toHaveText(['Outline', 'Archive task']);
  });

  test('supports keyboard insert and keeps long titles inside the screen', async ({ page }) => {
    const longTitle = 'A'.repeat(200);
    await createAccount(page, 'insert-keyboard@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    await addToSteps(page, 'Step', 'Neck rolls');
    await addToSteps(page, 'Step', 'Shoulder stretch');
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.getByRole('button', { name: 'More', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Select steps' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Insert between steps' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu', { name: 'More' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'More', exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Insert before Neck rolls' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('textbox', { name: 'Step name' })).toBeFocused();
    await page.keyboard.type('Drink');
    await page.keyboard.press('Enter');
    await expect
      .poll(() => readStepTitles(page))
      .toEqual(['Fill water bottle', 'Drink', 'Neck rolls', 'Shoulder stretch']);

    await renameItem(page, 'Fill water bottle', longTitle);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await chooseInEditorMenu(page, 'Insert between steps');
    const longLine = page.getByRole('button', { name: `Insert before ${longTitle}` });
    const box = await longLine.boundingBox();
    expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 9999)).toBeLessThanOrEqual(393);
  });

  test('last insert line stays above the bar for a 40-step task', async ({ page }) => {
    await createAccount(page, 'insert-40@example.com');
    const task = await addTask(page, {
      title: 'Clean the house',
      steps: Array.from({ length: 40 }, (_, index) => ({
        title: `Room ${index + 1}`,
        estimateSeconds: 60,
      })),
    });
    await openTask(page, task);
    await chooseInEditorMenu(page, 'Insert between steps');
    const lastLine = page.getByRole('button', { name: 'Insert at the end' });
    await lastLine.scrollIntoViewIfNeeded();
    await expect(lastLine).toBeVisible();
    const lastBox = await lastLine.boundingBox();
    const barBox = await page.getByRole('toolbar', { name: 'Insert between steps' }).boundingBox();
    expect((lastBox?.y ?? 9999) + (lastBox?.height ?? 9999)).toBeLessThanOrEqual(
      (barBox?.y ?? 0) + 2
    );
  });

  test('keeps inserted step on refused save and after expired session', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Ada',
      email: 'insert-refused@example.com',
      password: 'a-long-test-password',
    };
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fill water bottle');
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Fill water bottle');

    await changeNextRequest(page, '**/rpc/tasks/update', body => ({
      ...body,
      json: { ...body.json, steps: [...body.json.steps, ...body.json.steps] },
    }));
    await chooseInEditorMenu(page, 'Insert between steps');
    await page.getByRole('button', { name: 'Insert at the end' }).click();
    await fillNewStep(page, { name: 'Neck rolls' });
    await expect(page.getByRole('alert')).toBeVisible();
    await expect.poll(() => readStepTitles(page)).toEqual(['Fill water bottle', 'Neck rolls']);

    await page.goto('/tasks');
    await page.getByRole('link', { name: 'Fill water bottle', exact: true }).click();
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Fill water bottle');
    await expect.poll(() => readStepTitles(page)).toEqual(['Fill water bottle', 'Neck rolls']);
    const editorAddress = new URL(page.url()).pathname;
    await context.clearCookies();
    const refusedSave = page.waitForResponse('**/rpc/tasks/update');
    await chooseInEditorMenu(page, 'Insert between steps');
    await page.getByRole('button', { name: 'Insert at the end' }).click();
    await fillNewStep(page, { name: 'Shoulder stretch' });
    expect((await refusedSave).status()).toBe(401);
    await expect(page).toHaveURL('/sign-in');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(editorAddress);
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Fill water bottle');
    await expect
      .poll(() => readStepTitles(page))
      .toEqual(['Fill water bottle', 'Neck rolls', 'Shoulder stretch']);
  });
});
