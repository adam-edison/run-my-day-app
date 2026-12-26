import { randomUUID } from 'node:crypto';

import { createAccount } from './_fixtures/account';
import { isEachInside, isInsideScreen, isPageInsideScreenWidth } from './_fixtures/boxes';
import { addRoutine, addTask, readRunScreenLayout, startRoutine } from './_fixtures/routine-run';
import { openTask, readStepListFit } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';
import { addToSteps, openStep } from './_fixtures/step-list';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

const longText = `Round ${'of slow squats with a long hold '.repeat(8)}`.slice(0, 200).trim();
const longTitle = `Squat ${'and hold the lowest place for a while '.repeat(6)}`
  .slice(0, 200)
  .trim();
const cases = [
  { size: 'one short step', name: 'Round', title: 'Work', loopCount: 1, estimateSeconds: 20 },
  { size: '200 characters', name: longText, title: longTitle, loopCount: 999, estimateSeconds: 86 },
];

const fitting = {
  isPageInside: true,
  areControlsInside: true,
  areNamesInside: true,
};

test.describe('step groups on a phone', () => {
  for (const { size, name, title, loopCount, estimateSeconds } of cases) {
    test(`fits the editor modes, the dialogs, the run screen, and its list with ${size}`, async ({
      page,
    }) => {
      const list = page.getByRole('list', { name: 'Steps' });
      const card = page.getByRole('region', { name: 'Current step' });
      const loops = `${loopCount} ${loopCount === 1 ? 'loop' : 'loops'}`;
      const groupId = randomUUID();
      await createAccount(page, `group-fit-${loopCount}@example.com`);
      const task = await addTask(page, {
        title,
        steps: [{ title, estimateSeconds, waitForDone: true, groupId }],
        groups: [{ id: groupId, name, loopCount, position: 0 }],
      });
      await addRoutine(page, 'Morning routine', [task]);
      await openTask(page, task);

      await expect.poll(() => readStepListFit(page)).toEqual(fitting);
      await page.getByRole('button', { name: `Expand ${name}` }).click();
      await expect(list.getByRole('textbox')).toHaveCount(2);
      await expect.poll(() => readStepListFit(page)).toEqual(fitting);
      await chooseInEditorMenu(page, 'Insert between steps');
      await expect.poll(() => readStepListFit(page)).toEqual(fitting);
      await page.getByRole('button', { name: 'Cancel' }).click();

      await openStep(page, name);
      await expect.poll(() => readStepListFit(page)).toEqual(fitting);
      await page
        .getByRole('button', { name: `Change the loop count of ${name}, ${loops}` })
        .click();
      const loopDialog = page.getByRole('dialog', { name: 'Group loops' });
      await expect.poll(() => isInsideScreen(page, loopDialog)).toBe(true);
      await loopDialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(loopDialog).toBeHidden();

      await addToSteps(page, 'Step');
      await chooseInEditorMenu(page, 'Select steps');
      await page.getByRole('checkbox', { name: `Select group ${name}` }).click();
      await expect.poll(() => readStepListFit(page)).toEqual(fitting);
      const bar = page.getByRole('toolbar', { name: 'Selected steps' });
      expect(await isEachInside(bar.getByRole('button'), bar)).toBe(true);
      await page.getByRole('button', { name: 'Delete selected steps' }).click();
      const question = page.getByRole('dialog', { name: /^Delete the group / });
      await expect.poll(() => isInsideScreen(page, question)).toBe(true);
      await question.getByRole('button', { name: 'Cancel' }).click();

      await startRoutine(page, 'Morning routine');
      await expect(card).toBeVisible();
      await expect
        .poll(() => readRunScreenLayout(page))
        .toEqual({
          isPageInsideScreenWidth: true,
          arePartsOnScreen: true,
          arePartsApart: true,
          areTextsInsideTheirCards: true,
        });
      await page.getByRole('button', { name: /^Morning routine/ }).click();
      const sheet = page.getByRole('dialog', { name: 'Morning routine steps' });
      const rows = sheet.getByRole('listitem');
      await expect(rows.first()).toBeVisible();
      await expect.poll(() => isPageInsideScreenWidth(page)).toBe(true);
      await expect.poll(() => isEachInside(rows.nth(2).getByText(/./), rows.nth(2))).toBe(true);
    });
  }
});
