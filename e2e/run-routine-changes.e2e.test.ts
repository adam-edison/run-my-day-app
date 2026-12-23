import { dayFromToday, toIsoDate } from './_fixtures/dates';
import {
  addRoutine,
  addTask,
  readTask,
  toTimesSpent,
  archiveTask,
  markFirstStepDone,
  startRoutine,
} from './_fixtures/routine-run';
import { createAccount } from './_fixtures/account';
import { failNextRequest } from './_fixtures/failed-request';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('which entries a run plays, and changes during a run', () => {
  test('passes over an Inbox task and a task due in two days, plays a task due yesterday that repeats every 7 days, and moves its due date past today', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const yesterday = toIsoDate(dayFromToday(-1));
    const inTwoDays = toIsoDate(dayFromToday(2));
    const today = toIsoDate(dayFromToday(0));
    await createAccount(page, 'run-routine-plays@example.com');
    const vitamins = await addTask(page, { title: 'Vitamins', status: 'inbox' });
    const stretch = await addTask(page, {
      title: 'Stretch',
      due: { date: inTwoDays, time: null, isOptional: false },
    });
    const waterPlants = await addTask(page, {
      title: 'Water plants',
      due: { date: yesterday, time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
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
    await expect
      .poll(async () => (await readTask(page, waterPlants)).due?.date)
      .not.toBe(yesterday);
    const movedDue = (await readTask(page, waterPlants)).due?.date ?? '';
    expect(movedDue > today).toBe(true);
    expect((await readTask(page, waterPlants)).status).toBe('ready');
    expect(toTimesSpent(await readTask(page, waterPlants))).toEqual([null]);

    await startRoutine(page, 'Evening routine');

    await expect(page.getByText('No task in this routine plays now.')).toBeVisible();
  });

  test('plays the tasks of a routine inside the routine in their place, and names the next step in the step bar', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const stepBar = page.getByRole('button', { name: /^Morning routine/ });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await createAccount(page, 'run-routine-inside@example.com');
    const makeBed = await addTask(page, { title: 'Make bed' });
    const dishes = await addTask(page, { title: 'Dishes' });
    const counter = await addTask(page, { title: 'Wipe counter' });
    const shower = await addTask(page, { title: 'Shower' });
    const kitchenId = await addRoutine(page, 'Kitchen routine', [dishes, counter]);
    await addRoutine(page, 'Morning routine', [makeBed, { routineId: kitchenId }, shower]);

    await startRoutine(page, 'Morning routine');

    await expect(current.getByText('Step 1 of 4')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await expect(stepBar).toContainText('Up next: Dishes');

    await done.click();

    await expect(current.getByText('Step 2 of 4')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Dishes' })).toBeVisible();
    await expect(stepBar).toContainText('Up next: Wipe counter');

    await done.click();

    await expect(current.getByText('Step 3 of 4')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Wipe counter' })).toBeVisible();
    await expect(stepBar).toContainText('Up next: Shower');

    await done.click();

    await expect(current.getByText('Step 4 of 4')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await expect(stepBar).toContainText('Last step');
  });

  test('moves a task that the run marked Done back to Ready, and resets both of its steps to Ready with no time spent', async ({
    page,
  }) => {
    await createAccount(page, 'run-routine-move-back@example.com');
    const cleanKitchen = await addTask(page, {
      title: 'Clean kitchen',
      steps: [
        { title: 'Dishes', estimateSeconds: 600 },
        { title: 'Counters', estimateSeconds: 300 },
      ],
    });
    await addRoutine(page, 'Evening routine', [cleanKitchen]);
    await startRoutine(page, 'Evening routine');
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(
      page.getByRole('region', { name: 'Current step' }).getByText('Step 2 of 2')
    ).toBeVisible();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Evening routine complete' })).toBeVisible();
    await expect.poll(async () => (await readTask(page, cleanKitchen)).status).toBe('done');
    await page.goto(`/tasks/${cleanKitchen.id}`);

    await page.getByRole('button', { name: 'Status, Done' }).click();
    await page.getByRole('menuitem', { name: 'Ready' }).click();

    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Mark Dishes done' })).toBeEnabled();
    await expect(page.getByRole('checkbox', { name: 'Mark Counters done' })).toBeEnabled();
    await expect.poll(async () => (await readTask(page, cleanKitchen)).status).toBe('ready');
    const movedBack = await readTask(page, cleanKitchen);
    expect(movedBack.steps.map(step => step.timeSpentSeconds)).toEqual([null, null]);
  });

  test('starts a partly done task at its next step, and keeps the step and its time left after a reload', async ({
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
    await expect
      .poll(async () => toTimesSpent(await readTask(page, cleanKitchen)))
      .toEqual([60, 1, null]);
    await page.clock.fastForward('02:00');
    await expect(timer).toHaveText(/^7:5\d$|^8:00$/);

    await page.reload();

    await expect(current.getByText('Step 2 of 2')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Floor' })).toBeVisible();
    await expect(timer).toHaveText(/^7:5\d$|^8:00$/);
  });

  test('keeps running when a task is archived elsewhere or a save cannot reach the server, says which step was not saved, and sends the other step later', async ({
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
    await archiveTask(page, makeBed);
    await done.click();

    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await expect(
      page.getByText('“Make bed” was not saved, because its task is Done, Canceled, or Archived.')
    ).toBeVisible();

    await failNextRequest(page, '**/rpc/tasks/markStepDone');
    await done.click();

    await expect(current.getByRole('heading', { name: 'Stretch' })).toBeVisible();
    await expect(page.getByText('“Shower”', { exact: false })).toBeHidden();
    await expect.poll(async () => (await readTask(page, shower)).status).toBe('done');

    await done.click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect.poll(async () => (await readTask(page, stretch)).status).toBe('done');
  });

  test('says a routine that does not exist could not be found, and tries a failed first load on another device again', async ({
    page,
    openOtherDevice,
  }) => {
    await createAccount(page, 'run-routine-missing@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    const routineId = await addRoutine(page, 'Morning routine', [shower]);

    await page.goto(`/routines/${crypto.randomUUID()}/run`);

    await expect(page.getByText('This routine could not be found.')).toBeVisible();

    await page.getByRole('button', { name: 'Back to routines' }).last().click();
    await expect(page).toHaveURL('/routines');

    const otherDevice = await openOtherDevice();
    await otherDevice.route('**/rpc/routines/list', route => route.abort('internetdisconnected'));
    await otherDevice.goto(`/routines/${routineId}/run`);

    await expect(otherDevice.getByText('The routine could not be loaded.')).toBeVisible();

    await otherDevice.unroute('**/rpc/routines/list');
    await otherDevice.getByRole('button', { name: 'Try again' }).click();

    await expect(otherDevice.getByRole('heading', { name: 'Shower' })).toBeVisible();
  });
});
