import { laidOut, readPartsLayout } from './_fixtures/parts-layout';
import { openTaskWithSteps } from './_fixtures/step-selection-bar';
import { readStepTitles } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

const longTitle = 'Wipe the counters, the stove top, and the inside of the microwave';

test.describe('step selection bar', () => {
  test('selects all and none, enables Paste after a copy, pastes after the last selected step, and pastes nothing when the Paste dialog closes', async ({
    page,
  }) => {
    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    const pasteDialog = page.getByRole('dialog', { name: 'Paste copied steps' });
    await openTaskWithSteps(page, 'selection-bar@example.com', ['Dishes', 'Counters', 'Sweep']);

    await chooseInEditorMenu(page, 'Select steps');

    for (const name of [
      'Select all',
      'Copy',
      'Paste',
      'Delete selected steps',
      'Undo',
      'Redo',
      'Done',
    ]) {
      await expect(bar.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(bar.getByRole('button', { name: 'Paste', exact: true })).toBeDisabled();

    await bar.getByRole('button', { name: 'Select all' }).click();

    await expect(bar.getByText('3 selected')).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Select all' })).toHaveCount(0);

    await bar.getByRole('button', { name: 'Select none' }).click();

    await expect(bar.getByText('0 selected')).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Select all' })).toBeVisible();

    await page.getByRole('checkbox', { name: 'Select Dishes' }).click();
    await page.getByRole('checkbox', { name: 'Select Counters' }).click();
    await bar.getByRole('button', { name: 'Copy', exact: true }).click();

    await expect(bar.getByRole('button', { name: 'Paste', exact: true })).toBeEnabled();

    await bar.getByRole('button', { name: 'Paste', exact: true }).click();

    await expect(pasteDialog.getByRole('button', { name: /^Paste / })).toHaveText([
      'Paste before Dishes',
      'Paste after Counters',
      'Paste at the end',
    ]);

    await pasteDialog.getByRole('button', { name: 'Paste after Counters' }).click();

    await expect(pasteDialog).toHaveCount(0);
    await expect
      .poll(() => readStepTitles(page))
      .toEqual(['Dishes', 'Counters', 'Dishes', 'Counters', 'Sweep']);

    await bar.getByRole('button', { name: 'Paste', exact: true }).click();
    await pasteDialog.getByRole('button', { name: 'Close' }).click();

    await expect(pasteDialog).toHaveCount(0);

    await bar.getByRole('button', { name: 'Paste', exact: true }).click();
    await page.mouse.click(5, 5);

    await expect(pasteDialog).toHaveCount(0);
    await expect.poll(() => readStepTitles(page)).toHaveLength(5);
  });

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
