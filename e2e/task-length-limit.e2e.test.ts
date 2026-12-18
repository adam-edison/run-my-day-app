import { fillNewAccount } from './_fixtures/account';
import { addRoutineThroughApi, saveRoutineThroughApi } from './_fixtures/routines';
import { readTaskRefusalLayout } from './_fixtures/task-refusal-layout';
import {
  addTaskWithLoopedStepsThroughApi,
  markStepDoneThroughApi,
  readTaskThroughApi,
  saveTaskStepsThroughApi,
  setStepLoops,
} from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

const fittingRefusal = {
  isPageInsideScreenWidth: true,
  isAlertInsideScreen: true,
  isAlertApartFromStepsAndBar: true,
};

test.describe('task length limit', () => {
  test('refuses a task save over 24 hours and a task save that makes a routine longer than 24 hours, keeping the change on screen', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-length@example.com',
      password: 'a-long-test-password',
    };
    const title = page.getByLabel('Title', { exact: true });
    const alert = page.getByRole('alert');
    const saved = page.getByText('All changes saved');
    const notSaved = page.getByText('Not saved.', { exact: true });
    const steps = page.getByRole('list', { name: 'Steps' }).getByRole('listitem');
    const taskMessage = 'A task can be at most 24 hours. Shorten the task to save again.';
    const drive = { title: 'Drive', estimateSeconds: 72_000, loopCount: 1 };

    await page.setViewportSize({ width: 393, height: 659 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();
    const roadTrip = await addTaskWithLoopedStepsThroughApi(page, 'Road trip', [
      drive,
      { title: 'Rest', estimateSeconds: 1800, loopCount: 8 },
    ]);
    await page.goto('/tasks/' + roadTrip);

    await expect(page.getByText('2 steps · 24 h', { exact: true })).toBeVisible();

    await setStepLoops(page, { stepTitle: 'Rest', from: 8, to: 9 });

    await expect(alert).toHaveText(taskMessage);
    await expect(notSaved).toBeVisible();
    await expect(steps.nth(1).getByText('× 9')).toBeVisible();
    await expect(page.getByText('2 steps · 24 h 30 min')).toBeVisible();
    await expect.poll(() => readTaskRefusalLayout(page)).toEqual(fittingRefusal);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readTaskRefusalLayout(page)).toEqual(fittingRefusal);
    await page.setViewportSize({ width: 393, height: 659 });

    await title.fill('Road trip now');

    await expect(alert).toHaveText(taskMessage);
    await expect(notSaved).toBeVisible();
    await expect(title).toHaveValue('Road trip now');

    await page.reload();

    await expect(steps.nth(1).getByText('× 8')).toBeVisible();
    await expect(page.getByText('2 steps · 24 h', { exact: true })).toBeVisible();
    await expect(title).toHaveValue('Road trip');

    await setStepLoops(page, { stepTitle: 'Rest', from: 8, to: 9 });

    await expect(alert).toHaveText(taskMessage);

    await page.getByRole('button', { name: 'Undo' }).click();

    await expect(steps.nth(1).getByText('× 8')).toBeVisible();
    await expect(alert).toHaveCount(0);
    await expect(saved).toBeVisible();

    await page.getByRole('button', { name: 'Add step' }).click();
    await steps.nth(2).getByRole('textbox').fill('Stretch');
    await steps
      .nth(2)
      .getByRole('button', { name: /^Change the length of / })
      .click();
    await page.keyboard.type('1');
    await page.keyboard.press('Enter');

    await expect(page.getByText('3 steps · 24 h 1 s')).toBeVisible();
    await expect(alert).toHaveText(taskMessage);

    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select Stretch' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(page.getByText('2 steps · 24 h', { exact: true })).toBeVisible();
    await expect(alert).toHaveCount(0);
    await expect(saved).toBeVisible();

    const dishes = await addTaskWithLoopedStepsThroughApi(page, 'Dishes', [
      { title: 'Wash', estimateSeconds: 300, loopCount: 1 },
    ]);
    await saveTaskStepsThroughApi(page, {
      id: roadTrip,
      title: 'Road trip',
      steps: [drive, { title: 'Rest', estimateSeconds: 1800, loopCount: 6 }],
    });
    const evening = await addRoutineThroughApi(page, 'Evening routine', [
      { taskId: roadTrip },
      { taskId: dishes },
    ]);
    await page.reload();
    await setStepLoops(page, { stepTitle: 'Rest', from: 6, to: 8 });

    await expect(alert).toHaveText(
      'Evening routine would be longer than 24 hours. Shorten the task to save again.'
    );
    await expect(notSaved).toBeVisible();
    await expect(page.getByText('2 steps · 24 h', { exact: true })).toBeVisible();

    const reading = await addRoutineThroughApi(page, 'Reading routine', [{ taskId: roadTrip }]);
    await saveRoutineThroughApi(page, {
      id: evening,
      name: 'Evening routine',
      entries: [{ taskId: dishes }, { routineId: reading }],
    });
    const weekend = await addRoutineThroughApi(page, 'Weekend routine', [{ routineId: evening }]);
    await page.reload();
    await setStepLoops(page, { stepTitle: 'Rest', from: 6, to: 8 });

    await expect(alert).toHaveText(
      'Evening routine and Weekend routine would be longer than 24 hours. ' +
        'Shorten the task to save again.'
    );

    const longName = 'W'.repeat(200);
    await saveRoutineThroughApi(page, {
      id: weekend,
      name: longName,
      entries: [{ routineId: evening }],
    });
    await page.reload();
    await setStepLoops(page, { stepTitle: 'Rest', from: 6, to: 8 });

    await expect(alert).toContainText(longName);
    await expect.poll(() => readTaskRefusalLayout(page)).toEqual(fittingRefusal);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readTaskRefusalLayout(page)).toEqual(fittingRefusal);
    await page.setViewportSize({ width: 393, height: 659 });

    const savedRoadTrip = await readTaskThroughApi(page, roadTrip);
    const driveId = savedRoadTrip.steps[0]?.id ?? '';
    await markStepDoneThroughApi(page, { id: roadTrip, stepId: driveId, timeSpentSeconds: 72_000 });
    await page.reload();
    await setStepLoops(page, { stepTitle: 'Rest', from: 6, to: 9 });

    await expect(alert).toHaveText(taskMessage);
    await expect(page.getByText('2 steps · 24 h 30 min')).toBeVisible();
  });
});
