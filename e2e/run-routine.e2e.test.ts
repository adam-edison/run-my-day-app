import { readRoutineListLayout } from './_fixtures/layout';
import {
  addRoutine,
  addTask,
  readTask,
  toTimesSpent,
  readRunScreenLayout,
  startRoutine,
} from './_fixtures/routine-run';
import { createAccount } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const laidOut = {
  isPageInsideScreenWidth: true,
  arePartsOnScreen: true,
  arePartsApart: true,
  areTextsInsideTheirCards: true,
};

test.describe('run a routine by hand', () => {
  test('runs a routine of two tasks, ends a step when its time runs out, confirms each other step done, and finds the run complete and both tasks Done', async ({
    page,
  }) => {
    const timer = page.getByRole('timer', { name: 'Time left' });
    const current = page.getByRole('region', { name: 'Current step' });
    const stepBar = page.getByRole('button', { name: /^Morning routine/ });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await page.clock.install();
    await createAccount(page, 'run-routine@example.com');
    const makeBed = await addTask(page, {
      title: 'Make bed',
      steps: [
        { title: 'Make bed', estimateSeconds: 60 },
        { title: 'Fold blanket', estimateSeconds: 300 },
      ],
    });
    const shower = await addTask(page, { title: 'Shower' });
    const routineId = await addRoutine(page, 'Morning routine', [makeBed, shower]);

    await page.goto('/routines');
    await expect(page.getByRole('button', { name: 'Start Morning routine' })).toBeVisible();
    await page.getByRole('button', { name: 'Start Morning routine' }).click();

    await expect(page).toHaveURL(`/routines/${routineId}/run`);
    await expect(current.getByText('Step 1 of 3')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await expect(timer).toHaveText('1:00');
    await expect(stepBar).toContainText('Up next: Fold blanket');
    await expect.poll(() => readRunScreenLayout(page)).toEqual(laidOut);

    await page.clock.fastForward('01:01');

    await expect(current.getByText('Step 2 of 3')).toBeVisible();
    await expect(current.getByText('Make bed', { exact: true })).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Fold blanket' })).toBeVisible();
    await expect(timer).toHaveText(/^4:5\d$|^5:00$/);
    await expect(stepBar).toContainText('Previous: Make bed');
    await expect(stepBar).toContainText('Up next: Shower');

    await page.clock.fastForward('00:20');
    await done.click();

    await expect(current.getByText('Step 3 of 3')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await expect(stepBar).toContainText('Last step');

    await page.setViewportSize({ width: 1280, height: 800 });
    const stepList = page.getByRole('list', { name: 'Steps in this run' });
    await expect(stepList.getByRole('listitem')).toHaveCount(3);
    await expect(stepList.getByRole('listitem').nth(2)).toHaveAttribute('aria-current', 'step');
    await expect.poll(() => readRunScreenLayout(page)).toEqual(laidOut);
    await page.setViewportSize({ width: 393, height: 659 });

    await page.clock.fastForward('00:10');
    await done.focus();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back to routines' }).last()).toBeVisible();
    await expect.poll(async () => (await readTask(page, makeBed)).status).toBe('done');
    await expect.poll(async () => (await readTask(page, shower)).status).toBe('done');
    expect(toTimesSpent(await readTask(page, makeBed))).toEqual([60, expect.any(Number)]);
    const [foldSeconds] = toTimesSpent(await readTask(page, makeBed)).slice(1);
    const [showerSeconds] = toTimesSpent(await readTask(page, shower));
    expect(foldSeconds).toBeGreaterThanOrEqual(20);
    expect(showerSeconds).toBeGreaterThanOrEqual(10);

    await page.getByRole('button', { name: 'Back to routines' }).last().click();
    await expect(page).toHaveURL('/routines');
    await startRoutine(page, 'Morning routine');

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(page.getByText('No task in this routine plays now.')).toBeVisible();
  });

  test('fits the routines list and the run screen with the longest names at desktop and phone sizes, with Done fully on screen', async ({
    page,
  }) => {
    const longTitle = `Make the bed ${'and fold the blanket neatly '.repeat(7)}`
      .slice(0, 200)
      .trim();
    const longStep = `Fold ${'the blanket into thirds carefully '.repeat(6)}`.slice(0, 200).trim();
    const longName = `Morning routine ${'before the early train on gym days '.repeat(3)}`.trim();
    const list = page.getByRole('list', { name: 'Routines' });
    const routineParts = {
      form: page.getByRole('form', { name: 'Add a routine' }),
      rows: list.getByRole('listitem'),
    };
    const routineLaidOut = {
      isPageInsideScreenWidth: true,
      areRowsInsideScreenWidth: true,
      areTextsInsideRows: true,
      arePartsApart: true,
    };
    await createAccount(page, 'run-routine-fit@example.com');
    const task = await addTask(page, {
      title: longTitle,
      steps: [
        { title: longStep, estimateSeconds: 3600 },
        { title: 'Shower', estimateSeconds: 300 },
      ],
    });
    await addRoutine(page, longName, [task]);
    await page.goto('/routines');

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => readRoutineListLayout(page, routineParts)).toEqual(routineLaidOut);
    }

    await page.getByRole('button', { name: `Start ${longName}` }).click();
    await expect(page.getByRole('timer', { name: 'Time left' })).toHaveText(/^1:00:00$|^59:5\d$/);

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => readRunScreenLayout(page)).toEqual(laidOut);
      await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeInViewport({
        ratio: 1,
      });
      await expect(page.getByRole('heading', { name: longStep })).toBeVisible();
    }
  });
});
