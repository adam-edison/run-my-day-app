import { randomUUID } from 'node:crypto';

import { createAccount } from './_fixtures/account';
import { addRoutine, addTask, expectStepNumber, startRoutine } from './_fixtures/routine-run';
import { addTabata, readGroupedTask, stopRun } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';

test.use({ timezoneId: 'America/New_York' });

test.describe('running loops', () => {
  test('confirms each loop of a step that waits for done, lets the other loops run out, and counts them all in the end time', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await page.clock.install({ time: new Date('2026-12-16T12:00:00.000Z') });
    await createAccount(page, 'run-loops-wait@example.com');
    const task = await addTask(page, {
      title: 'Workout',
      steps: [
        { title: 'Push-ups', estimateSeconds: 60, loopCount: 2, waitForDone: true },
        { title: 'Plank', estimateSeconds: 60, loopCount: 2 },
      ],
    });
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');

    await expectStepNumber(page, 'Step 1 of 4');
    await expect(current.getByText('Loop 1 of 2')).toBeVisible();
    await expect(page.getByText('ends 07:04')).toBeVisible();
    await page.clock.fastForward('01:30');
    await expect(current.getByText('Loop 1 of 2')).toBeVisible();
    await done.click();
    await expect(current.getByText('Loop 2 of 2')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Push-ups' })).toBeVisible();
    await done.click();

    await expect(current.getByRole('heading', { name: 'Plank' })).toBeVisible();
    await expect(current.getByText('Loop 1 of 2')).toBeVisible();
    await page.clock.fastForward('01:01');
    await expect(current.getByText('Loop 2 of 2')).toBeVisible();
    await page.clock.fastForward('01:01');

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect.poll(async () => (await readGroupedTask(page, task)).status).toBe('done');
  });

  test('plays 3 loops of a step in each of 2 rounds, keeps the loop through a pause, and starts the stopped loop over', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const timer = page.getByRole('timer', { name: 'Time left' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    const groupId = randomUUID();
    await page.clock.install({ time: new Date('2026-12-16T12:00:00.000Z') });
    await createAccount(page, 'run-loops-round@example.com');
    const task = await addTask(page, {
      title: 'Workout',
      steps: [{ title: 'Push-ups', estimateSeconds: 60, loopCount: 3, groupId }],
      groups: [{ id: groupId, name: 'Round', loopCount: 2, position: 0 }],
    });
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');

    await expectStepNumber(page, 'Step 1 of 6');
    await expect(current.getByText('1 of 2, Loop 1 of 3', { exact: true })).toBeVisible();
    await done.click();
    await expect(current.getByText('1 of 2, Loop 2 of 3', { exact: true })).toBeVisible();
    await page.clock.fastForward('00:20');
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    const timeLeft = await timer.innerText();
    await page.clock.fastForward('05:00');
    await page.getByRole('button', { name: 'Resume', exact: true }).click();
    await expect(current.getByText('1 of 2, Loop 2 of 3', { exact: true })).toBeVisible();
    expect(timeLeft).toMatch(/^0:[34]\d$/);

    await stopRun(page, 'Morning routine');
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps[0])
      .toMatchObject({ status: 'ready', finishedRounds: 0, finishedLoops: 1 });
    await startRoutine(page, 'Morning routine');
    await expect(current.getByText('1 of 2, Loop 2 of 3', { exact: true })).toBeVisible();
    await expect(timer).toHaveText(/^1:00$|^0:5\d$/);
    await done.click();
    await done.click();
    await expect(current.getByText('2 of 2, Loop 1 of 3', { exact: true })).toBeVisible();
  });

  test('shows the round of 1 and of 999 rounds under the step name, and skips an empty group', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await createAccount(page, 'run-loops-rounds@example.com');
    const single = await addTabata(page, 1);
    await addRoutine(page, 'Routine 1', [single]);
    await startRoutine(page, 'Routine 1');
    await expect(current.getByRole('heading', { name: 'Work' })).toBeVisible();
    await expect(current.getByText('Round', { exact: true })).toHaveCount(0);
    await expect(current.getByText(/of 1$/)).toHaveCount(0);
    await stopRun(page, 'Routine 1');

    const longest = await addTabata(page, 999);
    await addRoutine(page, 'Routine 999', [longest]);
    await startRoutine(page, 'Routine 999');
    await expect(current.getByText('Round', { exact: true })).toBeVisible();
    await expect(current.getByText('1 of 999', { exact: true })).toBeVisible();
    await stopRun(page, 'Routine 999');

    const empty = await addTask(page, {
      title: 'Stretch',
      steps: [{ title: 'Stretch', estimateSeconds: 60 }],
      groups: [{ id: randomUUID(), name: 'Round', loopCount: 8, position: 0 }],
    });
    await addRoutine(page, 'Evening routine', [empty]);
    await startRoutine(page, 'Evening routine');
    await expectStepNumber(page, 'Step 1 of 1');
    await done.click();
    await expect(page.getByRole('heading', { name: 'Evening routine complete' })).toBeVisible();
  });
});
