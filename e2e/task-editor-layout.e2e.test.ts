import { createAccount } from './_fixtures/account';
import { isAbove, readBox } from './_fixtures/boxes';
import { changeNextRequest, withRepeatedStep } from './_fixtures/changed-request';
import { chooseInEditorMenu } from './_fixtures/editor-menu';
import { addFullTask, expectTimeZoneRowInPlace } from './_fixtures/full-task';
import { hasNoPlusOverATitle, isEachLineAbove, readSettledTops } from './_fixtures/insert-place';
import { expectPageNotShifted } from './_fixtures/outline-flow';
import { expectTallRows } from './_fixtures/parts-fit';
import { FLAG_COLORS, readFlagColors } from './_fixtures/priority-flags';
import { readOnlyLaidOut, readReadOnlyEditorLayout } from './_fixtures/read-only-layout';
import { readEditorRefusalLayout } from './_fixtures/refusal-layout';
import { checkScreen } from './_fixtures/screen-fit';
import { openTask } from './_fixtures/step-groups';
import { addToSteps, closeStep, openAdd } from './_fixtures/step-list';
import { checkMessageBelowStepName } from './_fixtures/step-message';
import { checkLabelPickers, checkLabelsOnTasksPage } from './_fixtures/label-layout';
import { openStatusesInLowWindow } from './_fixtures/low-window';
import { checkPlainTask, checkStepsFromOtherDevice } from './_fixtures/task-from-elsewhere';
import { chooseStatus } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

const SHOWN_UNDER_TITLE = {
  isPageInsideScreenWidth: true,
  isReasonInsideScreen: true,
  isReasonBelowSaveLineAndTitle: true,
};

test('nothing in the task editor, on the page of a step, in the choice of categories and tags, or in their dialogs is cut off, overlaps, or lies under a bar', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const appBar = page.getByRole('tablist', { name: 'Areas' });
  const selectionBar = page.getByRole('toolbar', { name: 'Selected steps' });
  const insertBar = page.getByRole('toolbar', { name: 'Insert between steps' });
  const settings = page.getByRole('button', { name: /^Settings of / });
  const start = page.getByRole('button', { name: 'Start', exact: true });
  const outline = page.getByRole('dialog', { name: 'Outline' });
  const background = page.getByRole('switch', { name: 'Runs in the background' });

  await createAccount(page, 'editor-layout@example.com');
  await checkPlainTask(page);

  const task = await addFullTask(page);
  await checkScreen(page, 'a task with every field at its longest', async () => {
    await openTask(page, task);
    await expect(page.getByRole('button', { name: /^Expand First / })).toBeVisible();
    await expect(start).toBeInViewport({ ratio: 1 });
    await expectTimeZoneRowInPlace(page);
  });

  await checkLabelPickers(page);

  await checkScreen(page, 'its groups when they are open', async () => {
    await page.getByRole('button', { name: /^Expand First / }).click();
    await page.getByRole('button', { name: /^Expand Second / }).click();
    await expect(settings).toHaveCount(14);
    await expectTallRows(page);
  });

  for (const kind of ['Step', 'Step group', 'Task'] as const) {
    await checkScreen(page, `the ${kind} tab of the add window`, () => openAdd(page, kind));
    await page.keyboard.press('Escape');
  }

  await checkScreen(page, 'the last step right after it is added', async () => {
    await addToSteps(page, 'Step', 'Garage');
    await readSettledTops(page);
    expect(await isAbove(settings.last(), appBar)).toBe(true);
    const bar = await readBox(appBar);
    expect(bar.y + bar.height).toBe(page.viewportSize()?.height);
  });

  await checkScreen(page, 'the menu of priorities with their flags', async () => {
    await page.getByRole('button', { name: /^Priority, / }).click();
    expect(await readFlagColors(page)).toEqual(FLAG_COLORS);
  });
  await page.keyboard.press('Escape');

  await test.step('a low window scrolls the menu of statuses to the item with the focus', () =>
    openStatusesInLowWindow(page));

  await checkScreen(page, 'the lines to insert a step', async () => {
    await chooseInEditorMenu(page, 'Insert between steps');
    await expect(insertBar).toBeVisible();
    await readSettledTops(page);
    expect(await hasNoPlusOverATitle(page)).toBe(true);
    await page.getByRole('button', { name: 'Insert at the end', exact: true }).hover();
    const listEnd = page.getByRole('button', { name: 'Insert at the end', exact: true });
    expect(await isEachLineAbove(listEnd, insertBar)).toBe(true);
  });
  await insertBar.getByRole('button', { name: 'Cancel' }).click();

  await checkScreen(page, 'the tools for selected steps', async () => {
    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: /^Select group First / }).click();
    await selectionBar.getByRole('button', { name: 'Copy', exact: true }).click();
  });

  await checkScreen(page, 'the places to paste copied steps', async () => {
    await selectionBar.getByRole('button', { name: 'Paste', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Paste copied steps' })).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the question before a group is deleted', async () => {
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await expect(page.getByRole('dialog', { name: /^Delete the group / })).toBeVisible();
  });
  await page.getByRole('button', { name: 'Cancel' }).click();

  await checkScreen(page, 'the task after the tools close', async () => {
    await selectionBar.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(appBar).toBeVisible();
  });

  await checkScreen(page, 'the page of a step', async () => {
    await settings.nth(1).click();
    await expect(page.getByRole('form', { name: 'Edit step' })).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Wait for done' })).toBeVisible();
    await expect(background).not.toBeChecked();
    await expect(page.getByRole('button', { name: 'Start this step now' })).toBeVisible();
  });

  await checkScreen(page, 'the statuses of a step', async () => {
    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await expect(page.getByRole('menu', { name: 'Status' }).getByRole('menuitem')).toHaveText([
      'Ready',
      'Done',
    ]);
  });

  await checkScreen(page, 'the question for the time that a step took', async () => {
    await page.getByRole('menuitem', { name: 'Done' }).click();
    await expect(page.getByRole('dialog', { name: 'How long did it take?' })).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the window for the loops of a step', async () => {
    await page.getByRole('button', { name: /^Loops, / }).click();
    await expect(page.getByRole('dialog', { name: 'Step loops' })).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the window for the length of a step, with an error', async () => {
    const dialog = page.getByRole('dialog', { name: 'Step length' });
    await page.getByRole('button', { name: /^Length, / }).click();
    await expect(dialog.getByLabel('Length', { exact: true })).toBeFocused();
    await page.keyboard.type('0');
    await page.keyboard.press('Enter');
    await expect(dialog.getByRole('alert')).toBeVisible();
  });
  await page.keyboard.press('Escape');
  await closeStep(page);

  await checkScreen(
    page,
    'the page of a step with a short name that runs in the background',
    async () => {
      await settings.last().click();
      await background.click();
      await expect(background).toBeChecked();
      await expect(page.getByRole('switch', { name: 'Wait for done' })).toBeHidden();
    }
  );
  await checkMessageBelowStepName(page, appBar);
  await closeStep(page);

  await checkScreen(page, 'the page of a group', async () => {
    await settings.first().click();
    await expect(page.getByRole('textbox', { name: 'Group name' })).toBeVisible();
  });
  await closeStep(page);

  await checkScreen(page, 'the outline', async () => {
    await chooseInEditorMenu(page, 'Outline');
    await expect(outline).toBeVisible();
    await expectTallRows(page);
  });

  await checkScreen(page, 'the task after a step is opened from the outline', async () => {
    await outline.getByRole('button', { name: 'Garage, Step' }).click();
    await expect(outline).toBeHidden();
    await expectPageNotShifted(page, false);
  });

  await checkScreen(page, 'the task with an error under an empty title', async () => {
    await page.getByRole('form', { name: 'Edit task' }).getByLabel('Title').fill('');
    await expect(page.getByText('Enter a title.', { exact: true })).toBeVisible();
    await expect(start).toBeDisabled();
  });
  await checkStepsFromOtherDevice(page, task);

  await checkScreen(page, 'the reason for a refused save', async () => {
    await changeNextRequest(page, '**/rpc/tasks/update', withRepeatedStep);
    await page.getByRole('form', { name: 'Edit task' }).getByLabel('Title').fill('Clean');
    await expect(page.getByRole('alert')).toContainText('one appears twice');
    await expect.poll(() => readEditorRefusalLayout(page)).toEqual(SHOWN_UNDER_TITLE);
  });
  await page.getByRole('form', { name: 'Edit task' }).getByLabel('Title').fill('Clean the house');
  await expect(page.getByText('All changes saved')).toBeVisible();

  await checkScreen(page, 'the menu of the task', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(page.getByRole('menuitem', { name: 'Archive task' })).toBeVisible();
  });

  await checkScreen(page, 'the question before the task is archived', async () => {
    await page.getByRole('menuitem', { name: 'Archive task' }).click();
    await expect(page.getByRole('dialog', { name: 'Archive this task?' })).toBeVisible();
  });
  await page.getByRole('button', { name: 'Cancel' }).click();

  await checkScreen(page, 'the question before the task is completed', async () => {
    await chooseStatus(page, 'Ready', 'Done');
    await expect(page.getByRole('button', { name: 'Complete all steps' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Complete task' })).toBeVisible();
  });
  await page.getByRole('button', { name: 'Cancel' }).click();

  await checkScreen(page, 'the question before a repeating task is canceled', async () => {
    await chooseStatus(page, 'Ready', 'Canceled');
    await expect(page.getByRole('button', { name: 'Keep task' })).toBeVisible();
  });

  await checkScreen(page, 'the task while it is canceled and read-only', async () => {
    await page.getByRole('button', { name: 'Cancel task' }).click();
    await expect(page.getByText('Canceled, read-only')).toBeVisible();
    await expect.poll(() => readReadOnlyEditorLayout(page)).toEqual(readOnlyLaidOut);
  });

  await checkLabelsOnTasksPage(page);
});
