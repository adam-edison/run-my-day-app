import { laidOut, readPartsLayout } from './_fixtures/parts-layout';
import { openTaskWithSteps } from './_fixtures/step-selection-bar';
import { expect, test } from './_fixtures/test-with-server';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

const longTitle = 'Wipe the counters, the stove top, and the inside of the microwave';

test.describe('step selection bar', () => {
  test('fits the selection bar and the Paste dialog at phone size with a long step title', async ({
    page,
  }) => {
    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    const pasteDialog = page.getByRole('dialog', { name: 'Paste copied steps' });
    const shortLabels = ['All', 'Copy', 'Paste', 'Delete', 'Undo', 'Redo', 'Done'].map(label =>
      bar.getByText(label, { exact: true })
    );
    const pasteButtons = [
      `Paste before ${longTitle}`,
      `Paste after ${longTitle}`,
      'Paste at the end',
    ].map(name => pasteDialog.getByRole('button', { name }));
    await openTaskWithSteps(page, 'selection-bar-fit@example.com', ['Dishes', longTitle]);
    await chooseInEditorMenu(page, 'Select steps');

    await expect.poll(() => readPartsLayout(page, shortLabels, bar)).toEqual(laidOut);

    await page.getByRole('checkbox', { name: `Select ${longTitle}` }).click();
    await bar.getByRole('button', { name: 'Copy', exact: true }).click();
    await bar.getByRole('button', { name: 'Paste', exact: true }).click();
    await expect(pasteDialog).toBeVisible();

    await expect
      .poll(() => readPartsLayout(page, [pasteDialog, ...pasteButtons]))
      .toMatchObject({
        isPageInsideScreenWidth: true,
        arePartsOnScreen: true,
      });
    await expect
      .poll(() => readPartsLayout(page, pasteButtons, pasteDialog))
      .toMatchObject({ arePartsApart: true, arePartsInsideFrame: true });
  });
});
