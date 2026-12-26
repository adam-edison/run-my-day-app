import { createAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { readPopupLayout } from './_fixtures/popup-layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

const laidOut = {
  isOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsInside: true,
  arePartsApart: true,
};

test.describe('the dialog for archiving a task', () => {
  test('shows Archive as a red outline button the size of Cancel, and closes on a press outside it and on Cancel without archiving the task', async ({
    page,
  }) => {
    const dialog = page.getByRole('dialog', { name: 'Archive this task?' });
    const archive = dialog.getByRole('button', { name: 'Archive', exact: true });
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });
    await createAccount(page, 'archive-task-dialog@example.com');
    await addAndOpenTask(page, 'Call the bank');

    await page.getByRole('button', { name: 'Archive task' }).click();
    await expect(dialog).toBeVisible();
    await expect(archive).toHaveCSS('border-top-width', '1px');
    await expect(archive).toHaveCSS('border-top-style', 'solid');
    await expect(archive).toHaveCSS('border-top-color', 'rgb(168, 50, 31)');
    await expect(archive.getByText('Archive', { exact: true })).toHaveCSS(
      'color',
      'rgb(168, 50, 31)'
    );
    const archiveBox = await readBox(archive);
    const cancelBox = await readBox(cancel);
    expect(archiveBox.height).toBe(cancelBox.height);
    expect(archiveBox.width).toBe(cancelBox.width);
    const cancelRadius = await cancel.evaluate(element => getComputedStyle(element).borderRadius);
    await expect(archive).toHaveCSS('border-radius', cancelRadius);

    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Archive task' }).click();
    await cancel.click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('form', { name: 'Edit task' }).getByLabel('Title')).toHaveValue(
      'Call the bank'
    );
  });

  test('fits the dialog at 393 by 659', async ({ page }) => {
    const dialog = page.getByRole('dialog', { name: 'Archive this task?' });
    await page.setViewportSize({ width: 393, height: 659 });
    await createAccount(page, 'archive-task-fit@example.com');
    await addAndOpenTask(page, 'Call the bank');
    await page.getByRole('button', { name: 'Archive task' }).click();
    await expect.poll(() => readPopupLayout(page, dialog)).toEqual(laidOut);
  });
});
