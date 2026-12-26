import { createAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import {
  addRoutine,
  addTask,
  findNextStep,
  openRunSteps,
  startRoutine,
} from './_fixtures/routine-run';
import { addTabata } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the page of steps of a run', () => {
  test('opens only what holds the current step, opens and closes another task by press and by keyboard, moves on as a step runs out, and returns to the run', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    const nextStep = findNextStep(page);
    await page.clock.install();
    await createAccount(page, 'run-steps-page@example.com');
    const makeBed = await addTask(page, {
      title: 'Make bed',
      steps: [
        { title: 'Straighten sheet', estimateSeconds: 60 },
        { title: 'Fold blanket', estimateSeconds: 180, loopCount: 2 },
      ],
    });
    const shower = await addTask(page, { title: 'Shower' });
    const workout = await addTabata(page, 8);
    await addRoutine(page, 'Morning routine', [makeBed, shower, workout]);
    await startRoutine(page, 'Morning routine');
    await expect(nextStep).toHaveAccessibleName('Next Fold blanket');
    await done.click();
    await expect(nextStep).toHaveAccessibleName('Next Fold blanket');

    const steps = await openRunSteps(page);
    const rows = steps.getByRole('listitem');

    await expect(page).toHaveURL(/\/run\/steps$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Step 2 of 21' })).toBeVisible();
    await expect(rows).toHaveCount(5);
    await expect(rows.nth(0)).toContainText('Make bed');
    await expect(rows.nth(0)).toContainText('2 steps');
    await expect(rows.nth(0)).toContainText('7 min');
    await expect(rows.nth(0).getByRole('button')).toHaveCount(0);
    await expect(rows.nth(1)).toContainText('Straighten sheet');
    await expect(rows.nth(1).getByLabel('Done')).toBeVisible();
    await expect(rows.nth(2)).toContainText('Fold blanket');
    await expect(rows.nth(2)).toContainText('loop 1 of 2');
    await expect(rows.nth(2)).toContainText(/[23]:\d\d left/);
    await expect(rows.nth(2)).toHaveAttribute('aria-current', 'step');
    await expect(steps.locator('[aria-current="step"]')).toHaveCount(1);

    const tabata = rows.nth(4).getByRole('button');
    await expect(tabata).toHaveAttribute('aria-expanded', 'false');
    await tabata.click();
    await expect(tabata).toHaveAttribute('aria-expanded', 'true');
    await expect(rows).toHaveCount(7);
    await expect(rows.nth(5)).toContainText('8 loops');
    await expect(rows.nth(6)).toContainText('Set break');
    await tabata.focus();
    await page.keyboard.press('Enter');
    await expect(rows).toHaveCount(5);

    await page.clock.fastForward('03:01');
    await expect(page.getByRole('heading', { level: 1, name: 'Step 3 of 21' })).toBeVisible();
    await expect(rows.nth(2)).toContainText('loop 2 of 2');
    await page.clock.fastForward('03:01');
    await expect(page.getByRole('heading', { level: 1, name: 'Step 4 of 21' })).toBeVisible();
    await expect(rows.nth(0).getByLabel('Done')).toBeVisible();
    await expect(rows.nth(2)).toHaveAttribute('aria-current', 'step');
    await expect(rows.nth(2)).toContainText('Shower');

    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await expect(nextStep).toHaveAccessibleName('Next Work');

    await openRunSteps(page);
    await page.goBack();
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  });

  test('shows a routine inside the routine as a row that opens and closes', async ({ page }) => {
    await createAccount(page, 'run-steps-inner@example.com');
    const makeBed = await addTask(page, { title: 'Make bed' });
    const dishes = await addTask(page, { title: 'Dishes' });
    const counter = await addTask(page, { title: 'Wipe counter' });
    const kitchenId = await addRoutine(page, 'Kitchen routine', [dishes, counter]);
    await addRoutine(page, 'Morning routine', [makeBed, { routineId: kitchenId }]);
    await startRoutine(page, 'Morning routine');

    const rows = (await openRunSteps(page)).getByRole('listitem');

    await expect(rows).toHaveText([/Make bed/, /Make bed/, /Kitchen routine/]);
    await rows.nth(2).getByRole('button').click();
    await expect(rows).toHaveText([
      /Make bed/,
      /Make bed/,
      /Kitchen routine/,
      /Dishes/,
      /Wipe counter/,
    ]);
    await rows.nth(2).getByRole('button').click();
    await expect(rows).toHaveCount(3);
  });

  test('continues after a reload of the page of steps, shows the end of the run there, and starts no run from its address', async ({
    page,
  }) => {
    await page.clock.install();
    await createAccount(page, 'run-steps-reload@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);
    await startRoutine(page, 'Morning routine');
    await expect(findNextStep(page)).toHaveAccessibleName('All steps');
    const rows = (await openRunSteps(page)).getByRole('listitem');
    await page.clock.fastForward('01:00');

    await page.reload();

    await expect(page.getByRole('heading', { level: 1, name: 'Step 1 of 1' })).toBeVisible();
    await expect(rows.nth(1)).toContainText(/4:00 left|3:5\d left/);

    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page.getByRole('timer', { name: 'Time left' })).toHaveText(/^4:00$|^3:5\d$/);
    await openRunSteps(page);
    await page.clock.fastForward('04:01');

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();

    const stepsAddress = page.url();
    await page.getByRole('button', { name: 'Back to routines' }).click();
    await expect(page).toHaveURL('/routines');
    await page.goto(stepsAddress);

    await expect(page.getByText('Start a routine from the Routines page.')).toBeVisible();
    await page.getByRole('button', { name: 'Back to routines' }).click();
    await expect(page).toHaveURL('/routines');
    await expect(page.getByRole('link', { name: /^Open the run of / })).toHaveCount(0);
  });

  test('returns to the run after a reload, and never opens the run again with the Back of the browser after the end', async ({
    page,
  }) => {
    const timer = page.getByRole('timer');
    await createAccount(page, 'run-steps-browser-back@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);
    await startRoutine(page, 'Morning routine');
    await openRunSteps(page);
    await page.reload();

    await expect(page.getByRole('heading', { level: 1, name: 'Step 1 of 1' })).toBeVisible();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(timer).toBeVisible();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await page.getByRole('button', { name: 'Back to routines' }).click();
    await expect(page).toHaveURL('/routines');
    await page.goBack();

    await expect(page).not.toHaveURL(/\/run/);
    await expect(page.getByText('Morning routine complete')).toHaveCount(0);
  });

  test('keeps the top bar in place while 40 steps scroll, and opens at the current step', async ({
    page,
  }) => {
    await page.clock.install({ time: new Date('2026-12-21T15:00:00Z') });
    await createAccount(page, 'run-steps-scroll@example.com');
    const task = await addTask(page, {
      title: 'Stretch',
      steps: Array.from({ length: 40 }, (_, index) => ({
        title: `Stretch ${index + 1}`,
        estimateSeconds: 60,
      })),
    });
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    for (let finished = 0; finished < 29; finished += 1) {
      await page.getByRole('button', { name: 'Done', exact: true }).click();
    }

    const rows = (await openRunSteps(page)).getByRole('listitem');

    await expect(rows.nth(30)).toHaveAttribute('aria-current', 'step');
    await expect(rows.nth(30)).toBeInViewport({ ratio: 1 });
    await expect(rows.nth(0)).not.toBeInViewport();
    const title = page.getByRole('heading', { level: 1, name: 'Step 30 of 40' });
    const before = await readBox(title);
    await rows.nth(40).scrollIntoViewIfNeeded();
    await expect(rows.nth(40)).toBeInViewport({ ratio: 1 });
    await rows.nth(0).scrollIntoViewIfNeeded();
    await expect(rows.nth(0)).toBeInViewport({ ratio: 1 });
    expect(await readBox(title)).toEqual(before);
    await page.clock.runFor(5000);
    await expect(rows.nth(0)).toBeInViewport({ ratio: 1 });
  });
});
