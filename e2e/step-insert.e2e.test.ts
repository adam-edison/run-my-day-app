import { addAndOpenTask, readStepTitles } from './_fixtures/tasks';
import { createAccount, fillNewAccount, fillSignIn } from './_fixtures/account';
import { changeNextRequest } from './_fixtures/changed-request';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('insert a step', () => {
  test('inserts at chosen positions and shows insert mode UI', async ({ page }) => {
    await createAccount(page, 'insert-step@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Neck rolls');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 3', exact: true }).fill('Shoulder stretch');
    await expect(page.getByText('All changes saved')).toBeVisible();

    const bar = page.getByRole('toolbar', { name: 'Task actions' });
    await expect(bar.getByRole('button', { name: 'Add step' })).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Insert step' })).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Select steps' })).toBeVisible();

    await page.getByRole('button', { name: 'Insert step' }).click();
    const insertBar = page.getByRole('toolbar', { name: 'Insert a step' });
    await expect(insertBar.getByText('Tap where the new step goes.')).toBeVisible();
    await expect(insertBar.getByRole('button', { name: 'Cancel' })).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Add step' })).toHaveCount(0);
    await expect(bar.getByRole('button', { name: 'Select steps' })).toHaveCount(0);

    const lines = page.getByRole('button', { name: /^Insert a step / });
    await expect(lines).toHaveCount(4);
    await expect(lines.nth(0)).toHaveAccessibleName('Insert a step before Fill water bottle');
    await expect(lines.nth(3)).toHaveAccessibleName('Insert a step at the end');
    for (let i = 0; i < 4; i++) {
      const box = await lines.nth(i).boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect(box?.width ?? 0).toBeGreaterThan(300);
    }
    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).not.toBeEditable();
    await expect(page.getByLabel('Move Fill water bottle', { exact: true })).not.toHaveAttribute(
      'tabindex',
      '0'
    );

    await lines.nth(2).click();
    await expect
      .poll(() => readStepTitles(page))
      .toEqual(['Fill water bottle', 'Neck rolls', 'Step 3', 'Shoulder stretch']);
    await expect(
      page.getByRole('button', { name: 'Change the length of Step 3, 5 min' })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Change the loop count of Step 3, 1 loop' })
    ).toBeVisible();
    await expect(page.getByText('4 steps · 20 min', { exact: true })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('inserts before first and at end, then cancel and escape keep steps', async ({ page }) => {
    await createAccount(page, 'insert-positions@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Neck rolls');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 3', exact: true }).fill('Shoulder stretch');
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.getByRole('button', { name: 'Insert step' }).click();
    await page.getByRole('button', { name: 'Insert a step before Fill water bottle' }).click();
    await expect.poll(() => readStepTitles(page)).toHaveLength(4);
    await expect(page.getByText('4 steps · 20 min', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Insert step' }).click();
    await page.getByRole('button', { name: 'Insert a step at the end' }).click();
    await expect.poll(() => readStepTitles(page)).toHaveLength(5);
    const titles = await readStepTitles(page);
    expect(titles[0]).toBe('Step 1');
    expect(titles[4]).toBe('Step 5');

    await page.getByRole('button', { name: 'Insert step' }).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect.poll(() => readStepTitles(page)).toHaveLength(5);
    await page.getByRole('button', { name: 'Insert step' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('toolbar', { name: 'Insert a step' })).toHaveCount(0);
    await expect.poll(() => readStepTitles(page)).toHaveLength(5);
  });

  test('Insert is absent in selection mode and disabled on a done task', async ({ page }) => {
    await createAccount(page, 'insert-disabled@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    await page.getByRole('button', { name: 'Select steps' }).click();
    const selection = page.getByRole('toolbar', { name: 'Selected steps' });
    await expect(selection.getByRole('button', { name: 'Insert step' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Complete all steps' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Insert step' })).toBeDisabled();
  });

  test('supports keyboard insert and keeps long titles inside the screen', async ({ page }) => {
    const longTitle = 'A'.repeat(200);
    await createAccount(page, 'insert-keyboard@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Neck rolls');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 3', exact: true }).fill('Shoulder stretch');
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.getByRole('button', { name: 'Insert step' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Insert a step before Neck rolls' }).focus();
    await page.keyboard.press('Enter');
    await expect
      .poll(() => readStepTitles(page))
      .toEqual(['Fill water bottle', 'Step 2', 'Neck rolls', 'Shoulder stretch']);

    await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill(longTitle);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Insert step' }).click();
    const longLine = page.getByRole('button', { name: `Insert a step before ${longTitle}` });
    const box = await longLine.boundingBox();
    expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 9999)).toBeLessThanOrEqual(393);
  });

  test('last insert line stays above the bar for a 40-step task', async ({ page }) => {
    await createAccount(page, 'insert-40@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    for (let i = 2; i <= 40; i++) {
      await page.getByRole('button', { name: 'Add step' }).click();
      await page.getByRole('textbox', { name: `Step ${i}`, exact: true }).fill(`Step ${i}`);
    }
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Insert step' }).click();
    const lastLine = page.getByRole('button', { name: 'Insert a step at the end' });
    await lastLine.scrollIntoViewIfNeeded();
    await expect(lastLine).toBeVisible();
    const lastBox = await lastLine.boundingBox();
    const barBox = await page.getByRole('toolbar', { name: 'Insert a step' }).boundingBox();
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
    await addAndOpenTask(page, 'Fill water bottle');
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Fill water bottle');

    await changeNextRequest(page, '**/rpc/tasks/update', body => ({
      ...body,
      json: { ...body.json, steps: [...body.json.steps, ...body.json.steps] },
    }));
    await page.getByRole('button', { name: 'Insert step' }).click();
    await page.getByRole('button', { name: 'Insert a step at the end' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect.poll(() => readStepTitles(page)).toEqual(['Fill water bottle', 'Step 2']);

    await page.goto('/tasks');
    await page.getByRole('link', { name: 'Fill water bottle', exact: true }).click();
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Fill water bottle');
    await expect.poll(() => readStepTitles(page)).toEqual(['Fill water bottle', 'Step 2']);
    const editorAddress = new URL(page.url()).pathname;
    await context.clearCookies();
    const refusedSave = page.waitForResponse('**/rpc/tasks/update');
    await page.getByRole('button', { name: 'Insert step' }).click();
    await page.getByRole('button', { name: 'Insert a step at the end' }).click();
    expect((await refusedSave).status()).toBe(401);
    await expect(page).toHaveURL('/sign-in');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(editorAddress);
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Fill water bottle');
    await expect
      .poll(() => readStepTitles(page))
      .toEqual(['Fill water bottle', 'Step 2', 'Step 3']);
  });
});
