import { randomUUID } from 'node:crypto';

import { createAccount } from './_fixtures/account';
import { addTask } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { holdRowOver, openTask, readOutline } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';

test.describe('dragging a step into a group', () => {
  test('puts a step last in a collapsed group from every place on the group', async ({
    page,
  }, testInfo) => {
    const drops = [
      { name: 'Squats', part: 0.1 },
      { name: 'Squats', part: 0.4 },
      { name: 'Squats', part: 0.7 },
      { name: 'Stretch', part: 0.9 },
      { name: 'Stretch', part: 0.6 },
      { name: 'Stretch', part: 0.3 },
    ];
    const groupId = randomUUID();
    await createAccount(page, 'drag-into-collapsed@example.com');
    const task = await addTask(page, {
      title: 'Morning workout',
      steps: [
        { title: 'Squats', estimateSeconds: 60 },
        { title: 'Rest', estimateSeconds: 60, groupId },
        { title: 'Lunges', estimateSeconds: 60, groupId },
        { title: 'Stretch', estimateSeconds: 60 },
      ],
      groups: [{ id: groupId, name: 'Circuit', loopCount: 2, position: 1 }],
    });
    await openTask(page, task);

    for (const { name, part } of drops) {
      await holdRowOver(page, { name, to: 'Circuit', part });
      await savePullRequestScreenshot(page, testInfo, '01-step-over-a-group');
      await page.mouse.up();

      const inside = `Circuit x 2: Rest, Lunges, ${name}`;
      await expect
        .poll(() => readOutline(page, task), { message: `${name} at ${part}` })
        .toEqual(name === 'Squats' ? [inside, 'Stretch'] : ['Squats', inside]);
      await page.getByRole('button', { name: 'Undo', exact: true }).click();
      await expect
        .poll(() => readOutline(page, task))
        .toEqual(['Squats', 'Circuit x 2: Rest, Lunges', 'Stretch']);
    }
  });

  test('puts a step first in an open group from every place on the name of the group', async ({
    page,
  }) => {
    const drops = [
      { name: 'Squats', part: 0.1 },
      { name: 'Squats', part: 0.4 },
      { name: 'Squats', part: 0.7 },
      { name: 'Stretch', part: 0.9 },
      { name: 'Stretch', part: 0.6 },
      { name: 'Stretch', part: 0.3 },
    ];
    const groupId = randomUUID();
    await createAccount(page, 'drag-into-open@example.com');
    const task = await addTask(page, {
      title: 'Morning workout',
      steps: [
        { title: 'Squats', estimateSeconds: 60 },
        { title: 'Rest', estimateSeconds: 60, groupId },
        { title: 'Stretch', estimateSeconds: 60 },
      ],
      groups: [{ id: groupId, name: 'Circuit', loopCount: 2, position: 1 }],
    });
    await openTask(page, task);
    await page.getByRole('button', { name: 'Expand Circuit' }).click();

    for (const { name, part } of drops) {
      await holdRowOver(page, { name, to: 'Circuit', part });
      await page.mouse.up();

      const inside = `Circuit x 2: ${name}, Rest`;
      await expect
        .poll(() => readOutline(page, task), { message: `${name} at ${part}` })
        .toEqual(name === 'Squats' ? [inside, 'Stretch'] : ['Squats', inside]);
      await page.getByRole('button', { name: 'Undo', exact: true }).click();
      await expect
        .poll(() => readOutline(page, task))
        .toEqual(['Squats', 'Circuit x 2: Rest', 'Stretch']);
    }
  });

  test('puts a step into an empty group, and past a group that it is dragged beyond', async ({
    page,
  }) => {
    await createAccount(page, 'drag-into-empty@example.com');
    const task = await addTask(page, {
      title: 'Morning workout',
      steps: [
        { title: 'Squats', estimateSeconds: 60 },
        { title: 'Rest', estimateSeconds: 60 },
      ],
      groups: [{ id: randomUUID(), name: 'Circuit', loopCount: 1, position: 2 }],
    });
    await openTask(page, task);

    for (const part of [0.1, 0.4, 0.7]) {
      await holdRowOver(page, { name: 'Rest', to: 'Circuit', part });
      await page.mouse.up();

      await expect
        .poll(() => readOutline(page, task), { message: `Rest at ${part}` })
        .toEqual(['Squats', 'Circuit x 1: Rest']);
      await page.getByRole('button', { name: 'Undo', exact: true }).click();
      await expect.poll(() => readOutline(page, task)).toEqual(['Squats', 'Rest', 'Circuit x 1: ']);
    }

    await holdRowOver(page, { name: 'Rest', to: 'Circuit', part: 1.1 });
    await page.mouse.up();

    await expect.poll(() => readOutline(page, task)).toEqual(['Squats', 'Circuit x 1: ', 'Rest']);
  });
});
