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

test.describe('the dialog for deleting a task', () => {
  test('shows Delete as a red outline button the size of Cancel, stays open on a press outside it, and closes on Cancel', async ({
    page,
  }) => {
    const dialog = page.getByRole('dialog', { name: 'Delete this task?' });
    const remove = dialog.getByRole('button', { name: 'Delete', exact: true });
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });
    await createAccount(page, 'delete-task-dialog@example.com');
    await addAndOpenTask(page, 'Call the bank');

    await page.getByRole('button', { name: 'Delete task' }).click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Close' })).toHaveCount(0);
    await expect(remove).toHaveCSS('border-top-width', '1px');
    await expect(remove).toHaveCSS('border-top-style', 'solid');
    await expect(remove).toHaveCSS('border-top-color', 'rgb(168, 50, 31)');
    await expect(remove.getByText('Delete', { exact: true })).toHaveCSS(
      'color',
      'rgb(168, 50, 31)'
    );
    const removeBox = await readBox(remove);
    const cancelBox = await readBox(cancel);
    expect(removeBox.height).toBe(cancelBox.height);
    expect(removeBox.width).toBe(cancelBox.width);
    const cancelRadius = await cancel.evaluate(element => getComputedStyle(element).borderRadius);
    await expect(remove).toHaveCSS('border-radius', cancelRadius);

    await page.mouse.click(5, 5);
    await expect(dialog).toBeVisible();
    await cancel.click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('form', { name: 'Edit task' }).getByLabel('Title')).toHaveValue(
      'Call the bank'
    );
  });

  for (const size of [
    { width: 1280, height: 800 },
    { width: 393, height: 659 },
  ]) {
    test(`fits the dialog at ${size.width} by ${size.height}`, async ({ page }) => {
      const dialog = page.getByRole('dialog', { name: 'Delete this task?' });
      await page.setViewportSize(size);
      await createAccount(page, `delete-task-fit-${size.width}@example.com`);
      await addAndOpenTask(page, 'Call the bank');
      await page.getByRole('button', { name: 'Delete task' }).click();
      await expect.poll(() => readPopupLayout(page, dialog)).toEqual(laidOut);
    });
  }
});
