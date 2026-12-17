import { laidOut, readPartsLayout } from './_fixtures/app-areas';
import { openTaskWithSteps } from './_fixtures/step-selection-bar';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

const longTitle = 'Wipe the counters, the stove top, and the inside of the microwave';

test.describe('step selection bar', () => {
  test('selects all and none, enables Paste after a copy, pastes after the last selected step, and pastes nothing when the Paste dialog closes', async ({
    page,
  }) => {
    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    const pasteDialog = page.getByRole('dialog', { name: 'Paste copied steps' });
    const stepFields = page.getByRole('textbox', { name: /^Step \d+$/ });
    await openTaskWithSteps(page, 'selection-bar@example.com', ['Dishes', 'Counters', 'Sweep']);

    await page.getByRole('button', { name: 'Select steps' }).click();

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
      .poll(() =>
        stepFields.evaluateAll((fields: HTMLTextAreaElement[]) => fields.map(field => field.value))
      )
      .toEqual(['Dishes', 'Counters', 'Dishes', 'Counters', 'Sweep']);

    await bar.getByRole('button', { name: 'Paste', exact: true }).click();
    await pasteDialog.getByRole('button', { name: 'Close' }).click();

    await expect(pasteDialog).toHaveCount(0);

    await bar.getByRole('button', { name: 'Paste', exact: true }).click();
    await page.mouse.click(5, 5);

    await expect(pasteDialog).toHaveCount(0);
    await expect(stepFields).toHaveCount(5);
  });

  test('adds a step from a press at the top edge of Add, opens the selection bar from a press at the bottom edge under Select, and undoes from a press at the right edge of Undo', async ({
    page,
  }) => {
    const editorBar = page.getByRole('toolbar', { name: 'Task actions' });
    await openTaskWithSteps(page, 'selection-bar-edges@example.com', ['Dishes']);

    const add = editorBar.getByRole('button', { name: 'Add step' });
    const addBox = (await add.boundingBox()) ?? { width: 0, height: 0 };
    await add.click({ position: { x: addBox.width / 2, y: 2 } });

    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toBeVisible();

    const undo = editorBar.getByRole('button', { name: 'Undo', exact: true });
    const undoBox = (await undo.boundingBox()) ?? { width: 0, height: 0 };
    await undo.click({ position: { x: undoBox.width - 1, y: undoBox.height / 2 } });

    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toHaveCount(0);

    const select = editorBar.getByRole('button', { name: 'Select steps' });
    const selectBox = (await select.boundingBox()) ?? { width: 0, height: 0 };
    await select.click({ position: { x: selectBox.width / 2, y: selectBox.height - 2 } });

    await expect(page.getByRole('toolbar', { name: 'Selected steps' })).toBeVisible();
  });

  test('fits the selection bar and the Paste dialog at desktop and phone width with a long step title', async ({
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
    await page.setViewportSize({ width: 1280, height: 800 });
    await openTaskWithSteps(page, 'selection-bar-fit@example.com', ['Dishes', longTitle]);
    await page.getByRole('button', { name: 'Select steps' }).click();

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => readPartsLayout(page, shortLabels, bar)).toEqual(laidOut);
    }

    await page.getByRole('checkbox', { name: `Select ${longTitle}` }).click();
    await bar.getByRole('button', { name: 'Copy', exact: true }).click();
    await bar.getByRole('button', { name: 'Paste', exact: true }).click();
    await expect(pasteDialog).toBeVisible();

    for (const viewport of [
      { width: 393, height: 659 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      await expect
        .poll(() => readPartsLayout(page, [pasteDialog, ...pasteButtons]))
        .toMatchObject({
          isPageInsideScreenWidth: true,
          arePartsOnScreen: true,
        });
      await expect
        .poll(() => readPartsLayout(page, pasteButtons, pasteDialog))
        .toMatchObject({ arePartsApart: true, arePartsInsideFrame: true });
    }
  });
});
