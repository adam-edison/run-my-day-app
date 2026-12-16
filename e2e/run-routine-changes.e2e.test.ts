import { dayFromToday, toIsoDate } from './_fixtures/dates';
import {
  addRoutine,
  addTask,
  createAccount,
  deleteTask,
  failNextRequest,
  markFirstStepDone,
  readDueDate,
  readTaskStatus,
  readTimesSpent,
  startRoutine,
} from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('which entries a run plays, and changes during a run', () => {
  test('passes over a Backlog task and a task due in two days, plays a weekly task due yesterday, and moves it a week on', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const yesterday = toIsoDate(dayFromToday(-1));
    const inTwoDays = toIsoDate(dayFromToday(2));
    const today = toIsoDate(dayFromToday(0));
    await createAccount(page, 'run-routine-plays@example.com');
    const vitamins = await addTask(page, { title: 'Vitamins', status: 'backlog' });
    const stretch = await addTask(page, { title: 'Stretch', due: { date: inTwoDays, time: null } });
    const waterPlants = await addTask(page, {
      title: 'Water plants',
      due: { date: yesterday, time: null },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 7, skipWeekends: false },
        ends: { type: 'never' },
      },
    });
    await addRoutine(page, 'Evening routine', [vitamins, stretch, waterPlants]);

    await startRoutine(page, 'Evening routine');

    await expect(current.getByText('Step 1 of 1')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Water plants' })).toBeVisible();

    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Evening routine complete' })).toBeVisible();
    await expect.poll(() => readDueDate(page, waterPlants)).not.toBe(yesterday);
    const movedDue = (await readDueDate(page, waterPlants)) ?? '';
    expect(movedDue > today).toBe(true);
    expect(await readTaskStatus(page, waterPlants)).toBe('ready');
    expect(await readTimesSpent(page, waterPlants)).toEqual([null]);

    await startRoutine(page, 'Evening routine');

    await expect(page.getByText('No task in this routine plays now.')).toBeVisible();
  });

  test('starts a partly done task at its next step, and starts the run again after a reload', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const timer = page.getByRole('timer', { name: 'Time left' });
    await page.clock.install();
    await createAccount(page, 'run-routine-partly@example.com');
    const cleanKitchen = await addTask(page, {
      title: 'Clean kitchen',
      steps: [
        { title: 'Dishes', estimateSeconds: 600 },
        { title: 'Counters', estimateSeconds: 300 },
        { title: 'Floor', estimateSeconds: 600 },
      ],
    });
    await markFirstStepDone(page, cleanKitchen);
    await addRoutine(page, 'Evening routine', [cleanKitchen]);

    await startRoutine(page, 'Evening routine');

    await expect(current.getByText('Step 1 of 2')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Counters' })).toBeVisible();

    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(current.getByRole('heading', { name: 'Floor' })).toBeVisible();
    await expect.poll(() => readTimesSpent(page, cleanKitchen)).toEqual([60, 1, null]);
    await page.clock.fastForward('02:00');
    await expect(timer).toHaveText(/^7:5\d$|^8:00$/);

    await page.reload();

    await expect(current.getByText('Step 1 of 1')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Floor' })).toBeVisible();
    await expect(timer).toHaveText(/^9:5\d$|^10:00$/);
  });

  test('keeps running when a task is deleted elsewhere or a save goes unanswered, and says which step was not saved', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await createAccount(page, 'run-routine-changes@example.com');
    const makeBed = await addTask(page, { title: 'Make bed' });
    const shower = await addTask(page, { title: 'Shower' });
    const stretch = await addTask(page, { title: 'Stretch' });
    await addRoutine(page, 'Morning routine', [makeBed, shower, stretch]);

    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await deleteTask(page, makeBed);
    await done.click();

    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await expect(page.getByText('“Make bed” was not saved, because it was deleted.')).toBeVisible();

    await failNextRequest(page, '**/rpc/tasks/markStepDone');
    await done.click();

    await expect(current.getByRole('heading', { name: 'Stretch' })).toBeVisible();
    await expect(
      page.getByText('Not saved yet. The app keeps trying to reach the server.')
    ).toBeVisible();
    await expect.poll(() => readTaskStatus(page, shower)).toBe('done');
    await expect(
      page.getByText('Not saved yet. The app keeps trying to reach the server.')
    ).toBeHidden();

    await done.click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect.poll(() => readTaskStatus(page, stretch)).toBe('done');
  });

  test('says a routine that does not exist could not be found, and tries a failed load again', async ({
    page,
  }) => {
    await createAccount(page, 'run-routine-missing@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    const routineId = await addRoutine(page, 'Morning routine', [shower]);

    await page.goto(`/routines/${crypto.randomUUID()}/run`);

    await expect(page.getByText('This routine could not be found.')).toBeVisible();

    await page.getByRole('button', { name: 'Back to routines' }).last().click();
    await expect(page).toHaveURL('/routines');

    await failNextRequest(page, '**/rpc/routines/get');
    await page.goto(`/routines/${routineId}/run`);

    await expect(page.getByText('The routine could not be loaded.')).toBeVisible();

    await page.getByRole('button', { name: 'Try again' }).click();

    await expect(page.getByRole('heading', { name: 'Shower' })).toBeVisible();
  });
});
