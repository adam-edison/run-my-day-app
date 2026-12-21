import { createAccount } from './_fixtures/account';
import {
  addTabata,
  dragRow,
  flickDragHandle,
  openTask,
  readOutline,
} from './_fixtures/step-groups';
import { readStepTitles } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('renaming a group after dragging its steps', () => {
  test.use({ viewport: { width: 393, height: 659 }, hasTouch: true });

  test('keeps the steps on the screen after a quick touch on each drag handle, then drags a step and renames the group', async ({
    page,
  }) => {
    const groupName = page.getByRole('textbox', { name: 'Group name' });
    await createAccount(page, 'group-flick@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await dragRow(page, { name: 'Set break', to: 'Rest', offset: 0 });
    await expect.poll(() => readOutline(page, task)).toEqual(['Round x 8: Work, Set break, Rest']);

    for (const name of ['Round', 'Work', 'Set break', 'Rest']) {
      await flickDragHandle(page, name);
      await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Work', 'Set break', 'Rest']);
      await expect(groupName).toBeEditable();
    }

    await dragRow(page, { name: 'Rest', to: 'Work', offset: 0 });
    await expect.poll(() => readOutline(page, task)).toEqual(['Round x 8: Rest, Work, Set break']);
    await groupName.fill('Sprint');
    await expect.poll(() => readOutline(page, task)).toEqual(['Sprint x 8: Rest, Work, Set break']);
    await page.reload();
    await page.getByRole('button', { name: 'Expand Sprint' }).click();
    await expect.poll(() => readStepTitles(page)).toEqual(['Sprint', 'Rest', 'Work', 'Set break']);
  });
});
