import { createAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { readPopupLayout } from './_fixtures/popup-layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

const laidOut = {
  isOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsInside: true,
  arePartsApart: true,
};

test.describe('the dialog for archiving a task', () => {
  test('fits at 393 by 659, and shows Archive as a red outline button the size of Cancel', async ({
    page,
  }) => {
    const dialog = page.getByRole('dialog', { name: 'Archive this task?' });
    const archive = dialog.getByRole('button', { name: 'Archive', exact: true });
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });
    await createAccount(page, 'archive-task-dialog@example.com');
    await addAndOpenTask(page, 'Call the bank');

    await chooseInEditorMenu(page, 'Archive task');
    await expect.poll(() => readPopupLayout(page, dialog)).toEqual(laidOut);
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
  });
});
