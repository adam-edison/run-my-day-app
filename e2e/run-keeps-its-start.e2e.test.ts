import { randomUUID } from 'node:crypto';

import { stepRunRow } from './_fixtures/history';
import { createAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import {
  addRoutine,
  addTask,
  expectStepNumber,
  readTask,
  startRoutine,
} from './_fixtures/routine-run';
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
    test(`plays 8 rounds when "Round" is ${change} to ${loopCount} loops during the run, completes Tabata once, and plays ${loopCount} rounds in the next run`, async ({
      page,
      openOtherDevice,
    }) => {
      const current = page.getByRole('region', { name: 'Current step' });
      const yesterday = toIsoDate(dayFromToday(-1));
      const today = toIsoDate(dayFromToday(0));
      await createAccount(page, `run-rounds-${change}@example.com`);
      const groupId = randomUUID();
      const task = await addTask(page, {
        title: 'Tabata',
        steps: [
          { title: 'Work', estimateSeconds: 20, groupId },
          { title: 'Set break', estimateSeconds: 60 },
        ],
        groups: [{ id: groupId, name: 'Round', loopCount: 8, position: 0 }],
        due: { date: yesterday, time: null, isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'never' },
        },
      });
      await addRoutine(page, 'Morning routine', [task]);
      await startRoutine(page, 'Morning routine');
      await finishRunSteps(page, 1);

      const otherDevice = await openOtherDevice();
      await openTask(otherDevice, task);
      await setGroupLoops(otherDevice, { name: 'Round', from: 8, to: loopCount });
      await expect(otherDevice.getByText('All changes saved')).toBeVisible();
      await finishRunSteps(page, 6);
      await expect(current.getByText('8 of 8', { exact: true })).toBeVisible();
      await finishRunSteps(page, 1);
      await expect
        .poll(async () =>
          (await readGroupedTask(page, task)).steps.map(step => step.finishedRounds)
        )
        .toEqual([8, 0]);
      expect((await readTask(page, task)).due?.date).toBe(yesterday);
      await finishRunSteps(page, 1);

      await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
      await expect(page.getByText(/was not saved/)).toHaveCount(0);
      await expect.poll(async () => (await readTask(page, task)).due?.date).toBe(today);
      const saved = await readGroupedTask(page, task);
      expect(saved.steps.map(step => step.finishedRounds)).toEqual([0, 0]);

      await startRoutine(page, 'Morning routine');
      await expect(current.getByText(`1 of ${loopCount}`, { exact: true })).toBeVisible();
      await expectStepNumber(page, `Step 1 of ${loopCount + 1}`);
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
    await finishRunSteps(page, 1);

    const otherDevice = await openOtherDevice();
    await openTask(otherDevice, task);
    await setStepLoops(otherDevice, { stepTitle: 'Push-ups', from: 4, to: 2 });
    await expect(otherDevice.getByText('All changes saved')).toBeVisible();
    await finishRunSteps(page, 2);
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps[0]?.finishedLoops)
      .toBe(3);
    expect((await readTask(page, task)).status).toBe('ready');
    await finishRunSteps(page, 1);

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
    await finishRunSteps(page, 1);

    const otherDevice = await openOtherDevice();
    await openTask(otherDevice, task);
    await addToSteps(otherDevice, 'Step');
    const newStep = otherDevice.getByRole('list', { name: 'Steps' }).getByRole('textbox').last();
    await expect(newStep).toHaveValue('Step 4');
    await newStep.fill('Stretch');
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps.at(-1)?.title)
      .toBe('Stretch');
    await finishRunSteps(page, 4);

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect.poll(async () => (await readTask(page, task)).due?.date).toBe(today);

    await startRoutine(page, 'Morning routine');
    await expectStepNumber(page, 'Step 1 of 6');
    await finishRunSteps(page, 5);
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
    await finishRunSteps(page, 2);

    const otherDevice = await openOtherDevice();
    await openTask(otherDevice, task);
    await completeAllSteps(otherDevice, 'Ready');
    await expect.poll(async () => (await readTask(page, task)).due?.date).toBe(today);
    await finishRunSteps(page, 5);

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(page.getByText(/was not saved/)).toHaveCount(0);
    await page.goto('/history');
    const entries = page.getByRole('listitem');
    await expect(entries.filter({ hasText: 'Morning routine' }).first()).toBeVisible();
    await expect(stepRunRow(page, 'Work')).toHaveCount(3);
    await expect(stepRunRow(page, 'Rest')).toHaveCount(3);
    expect((await readTask(page, task)).due?.date).toBe(today);
    const saved = await readGroupedTask(page, task);
    expect(saved.steps.map(step => step.finishedRounds)).toEqual([0, 0, 0]);

    await startRoutine(page, 'Morning routine');
    await expect(current.getByText('1 of 3', { exact: true })).toBeVisible();
    await expectStepNumber(page, 'Step 1 of 7');
  });
});
