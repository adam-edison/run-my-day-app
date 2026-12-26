import { createAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { addRoutine, addTask, readTask, startRoutine } from './_fixtures/routine-run';
import {
  addDailyTabata,
  finishRunSteps,
  openTask,
  readGroupedTask,
  setGroupLoops,
} from './_fixtures/step-groups';
import { completeAllSteps, setStepLoops } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { addToSteps } from './_fixtures/step-list';

test.describe('a run follows what was defined when it started', () => {
  for (const { change, loopCount } of [
    { change: 'lowered', loopCount: 3 },
    { change: 'raised', loopCount: 10 },
  ]) {
    test(`plays 5 rounds when "Round" is ${change} to ${loopCount} loops during the run, completes Tabata once, and plays ${loopCount} rounds in the next run`, async ({
      page,
      openOtherDevice,
    }) => {
      const current = page.getByRole('region', { name: 'Current step' });
      const yesterday = toIsoDate(dayFromToday(-1));
      const today = toIsoDate(dayFromToday(0));
      await createAccount(page, `run-rounds-${change}@example.com`);
      const task = await addDailyTabata(page, 5, yesterday);
      await addRoutine(page, 'Morning routine', [task]);
      await startRoutine(page, 'Morning routine');
      await finishRunSteps(page, { from: 1, to: 2, total: 11 });

      const otherDevice = await openOtherDevice();
      await openTask(otherDevice, task);
      await setGroupLoops(otherDevice, { name: 'Round', from: 5, to: loopCount });
      await expect(otherDevice.getByText('All changes saved')).toBeVisible();
      await finishRunSteps(page, { from: 3, to: 9, total: 11 });
      await expect(current.getByText('5 of 5', { exact: true })).toBeVisible();
      await finishRunSteps(page, { from: 10, to: 10, total: 11 });
      await expect
        .poll(async () =>
          (await readGroupedTask(page, task)).steps.map(step => step.finishedRounds)
        )
        .toEqual([5, 5, 0]);
      expect((await readTask(page, task)).due?.date).toBe(yesterday);
      await finishRunSteps(page, { from: 11, to: 11, total: 11 });

      await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
      await expect(page.getByText(/was not saved/)).toHaveCount(0);
      await expect.poll(async () => (await readTask(page, task)).due?.date).toBe(today);
      const saved = await readGroupedTask(page, task);
      expect(saved.steps.map(step => step.finishedRounds)).toEqual([0, 0, 0]);

      await startRoutine(page, 'Morning routine');
      await expect(current.getByText(`1 of ${loopCount}`, { exact: true })).toBeVisible();
      await expect(current.getByText(`Step 1 of ${loopCount * 2 + 1}`)).toBeVisible();
    });
  }

  test("completes the task after the run's 4 loops when its step is lowered to 2 loops during the run", async ({
    page,
    openOtherDevice,
  }) => {
    await createAccount(page, 'run-step-loops@example.com');
    const task = await addTask(page, {
      title: 'Workout',
      steps: [{ title: 'Push-ups', estimateSeconds: 60, loopCount: 4 }],
    });
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    await finishRunSteps(page, { from: 1, to: 1, total: 4 });

    const otherDevice = await openOtherDevice();
    await openTask(otherDevice, task);
    await setStepLoops(otherDevice, { stepTitle: 'Push-ups', from: 4, to: 2 });
    await expect(otherDevice.getByText('All changes saved')).toBeVisible();
    await finishRunSteps(page, { from: 2, to: 3, total: 4 });
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps[0]?.finishedLoops)
      .toBe(3);
    expect((await readTask(page, task)).status).toBe('ready');
    await finishRunSteps(page, { from: 4, to: 4, total: 4 });

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect.poll(async () => (await readTask(page, task)).status).toBe('done');
  });

  test('completes Tabata without the step "Stretch" that is added during the run, and plays it in the next run', async ({
    page,
    openOtherDevice,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const yesterday = toIsoDate(dayFromToday(-1));
    const today = toIsoDate(dayFromToday(0));
    await createAccount(page, 'run-added-step@example.com');
    const task = await addDailyTabata(page, 2, yesterday);
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    await finishRunSteps(page, { from: 1, to: 1, total: 5 });

    const otherDevice = await openOtherDevice();
    await openTask(otherDevice, task);
    await addToSteps(otherDevice, 'Step');
    const newStep = otherDevice.getByRole('list', { name: 'Steps' }).getByRole('textbox').last();
    await expect(newStep).toHaveValue('Step 4');
    await newStep.fill('Stretch');
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps.at(-1)?.title)
      .toBe('Stretch');
    await finishRunSteps(page, { from: 2, to: 5, total: 5 });

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect.poll(async () => (await readTask(page, task)).due?.date).toBe(today);

    await startRoutine(page, 'Morning routine');
    await expect(current.getByText('Step 1 of 6')).toBeVisible();
    await finishRunSteps(page, { from: 1, to: 5, total: 6 });
    await expect(current.getByRole('heading', { name: 'Stretch' })).toBeVisible();
  });

  test('plays on after Tabata is completed by hand during the run, records the other rounds only in History, and plays 3 rounds in the next run', async ({
    page,
    openOtherDevice,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const yesterday = toIsoDate(dayFromToday(-1));
    const today = toIsoDate(dayFromToday(0));
    await createAccount(page, 'run-by-hand@example.com');
    const task = await addDailyTabata(page, 3, yesterday);
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    await finishRunSteps(page, { from: 1, to: 2, total: 7 });

    const otherDevice = await openOtherDevice();
    await openTask(otherDevice, task);
    await completeAllSteps(otherDevice, 'Ready');
    await expect.poll(async () => (await readTask(page, task)).due?.date).toBe(today);
    await finishRunSteps(page, { from: 3, to: 7, total: 7 });

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(page.getByText(/was not saved/)).toHaveCount(0);
    await page.goto('/history');
    const entries = page.getByRole('listitem');
    await expect(entries.filter({ hasText: 'Morning routine' }).first()).toBeVisible();
    await expect(entries.filter({ hasText: /Work.*real .*Done/s })).toHaveCount(3);
    await expect(entries.filter({ hasText: /Rest.*real .*Done/s })).toHaveCount(3);
    expect((await readTask(page, task)).due?.date).toBe(today);
    const saved = await readGroupedTask(page, task);
    expect(saved.steps.map(step => step.finishedRounds)).toEqual([0, 0, 0]);

    await startRoutine(page, 'Morning routine');
    await expect(current.getByText('1 of 3', { exact: true })).toBeVisible();
    await expect(current.getByText('Step 1 of 7')).toBeVisible();
  });
});
