import { createAccount } from './_fixtures/account';
import { bottomEdge } from './_fixtures/layout';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('task editor bar at the bottom of the screen', () => {
  test('keeps the Task actions bar at the bottom of a phone screen after Undo removes a step and after Done closes the selection bar', async ({
    page,
  }) => {
    const editorBar = page.getByRole('toolbar', { name: 'Task actions' });
    await createAccount(page, 'editor-bar-phone@example.com');
    await page.getByLabel('Task title').fill('Clean kitchen');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();
    await page.getByRole('button', { name: 'Add step' }).click();
    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toBeVisible();

    await editorBar.getByRole('button', { name: 'Undo', exact: true }).click();

    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toHaveCount(0);
    await expect.poll(() => bottomEdge(editorBar)).toBe(844);

    await page.getByRole('button', { name: 'Select steps' }).click();
    await page
      .getByRole('toolbar', { name: 'Selected steps' })
      .getByRole('button', { name: 'Done', exact: true })
      .click();

    await expect(editorBar).toBeVisible();
    await expect.poll(() => bottomEdge(editorBar)).toBe(844);
  });

  test('centers the Task actions bar under the editor and keeps it at the bottom of a desktop window when its height changes from 600 to 800', async ({
    page,
  }) => {
    const editorBar = page.getByRole('toolbar', { name: 'Task actions' });
    await page.setViewportSize({ width: 1280, height: 600 });
    await createAccount(page, 'editor-bar-desktop@example.com');
    await page.getByLabel('Task title').fill('Clean kitchen');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    await expect.poll(() => bottomEdge(editorBar)).toBe(600);
    const barBox = await editorBar.boundingBox();
    const formBox = await page.getByRole('form', { name: 'Edit task' }).boundingBox();
    expect(Math.round((barBox?.x ?? 0) + (barBox?.width ?? 0) / 2)).toBe(
      Math.round((formBox?.x ?? 0) + (formBox?.width ?? 0) / 2)
    );

    await page.setViewportSize({ width: 1280, height: 800 });

    await expect.poll(() => bottomEdge(editorBar)).toBe(800);
  });
});
