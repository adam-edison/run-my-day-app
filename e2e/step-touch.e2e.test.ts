import { createAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { addCleaningTask, cleaningSteps } from './_fixtures/editor-tasks';
import { openTask, readOutline } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';

test.use({ hasTouch: true, isMobile: true });

test.describe('the step rows on a touch screen', () => {
  test('opens a step with a tap, scrolls the page with a swipe over the rows, and moves a step by its handle', async ({
    page,
  }) => {
    const heading = page.getByRole('heading', { name: 'Steps' });
    await createAccount(page, 'step-touch@example.com');
    const task = await addCleaningTask(page);
    await openTask(page, task);
    const touch = await page.context().newCDPSession(page);

    await page
      .getByRole('button', { name: 'Settings of Load the dishwasher', exact: true })
      .tap({ position: { x: 265, y: 20 } });
    await expect(page.getByLabel('Step name')).toHaveValue('Load the dishwasher');
    await page.getByRole('button', { name: 'Back to the task' }).tap();
    await expect(heading).toBeVisible();

    const headingBefore = await readBox(heading);
    await touch.send('Input.synthesizeScrollGesture', { x: 200, y: 520, yDistance: -150 });
    await expect
      .poll(async () => (await readBox(heading)).y)
      .toBeLessThanOrEqual(headingBefore.y - 100);
    expect(await readOutline(page, task)).toEqual(cleaningSteps);

    const handle = await readBox(page.getByLabel('Move Clean the sink', { exact: true }));
    const target = await readBox(page.getByLabel('Move Scrub the stove', { exact: true }));
    const x = handle.x + 10;
    const from = handle.y + 15;
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y: from }],
    });
    await page.waitForTimeout(400);
    for (let part = 1; part <= 10; part += 1) {
      const y = from + ((target.y + 5 - from) * part) / 10;
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(400);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    await expect
      .poll(() => readOutline(page, task))
      .toEqual([
        'Clear the counters',
        'Load the dishwasher',
        'Clean the sink',
        'Scrub the stove',
        'Wipe the counters',
        ...cleaningSteps.slice(5),
      ]);
  });
});
