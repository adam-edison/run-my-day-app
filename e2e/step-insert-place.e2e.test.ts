import { randomUUID } from 'node:crypto';

import { createAccount } from './_fixtures/account';
import { isPageInsideScreenWidth, readBox } from './_fixtures/boxes';
import {
  addTabataSteps,
  isEachLineAbove,
  isEachLineTappable,
  isCenterInside,
  readCenterGap,
  readSettledTops,
  readTopShift,
  scrollToBottom,
  tapLowerEdge,
  tabataSteps,
} from './_fixtures/insert-place';
import { addTask } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { openTask, readStepListFit } from './_fixtures/step-groups';
import { addAndOpenTask, readStepTitles } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const groupedSteps = [...tabataSteps.slice(0, 5), 'Group 1', ...tabataSteps.slice(5)];

const fitting = {
  isPageInside: true,
  areControlsInside: true,
  areNamesInside: true,
  areNamesWhole: true,
};

test.describe('insert keeps your place', () => {
  test('keeps every row in place when Insert starts and when it is cancelled', async ({
    page,
  }, testInfo) => {
    await createAccount(page, 'insert-keep-place@example.com');
    await openTask(page, await addTabataSteps(page));
    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select Work' }).click();
    await page.getByRole('checkbox', { name: 'Select Rest' }).click();
    await page.getByRole('button', { name: 'Group selected steps' }).click();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await scrollToBottom(page);

    const normalBar = await readBox(page.getByRole('toolbar', { name: 'Task actions' }));
    const tops = await readSettledTops(page);
    await savePullRequestScreenshot(page, testInfo, '01-group-at-the-end-before-insert');
    await page.getByRole('button', { name: 'Insert step' }).click();
    await expect.poll(() => readTopShift(page, tops)).toBeLessThanOrEqual(1);

    const insertBar = page.getByRole('toolbar', { name: 'Insert a step' });
    await savePullRequestScreenshot(page, testInfo, '02-inserting-keeps-every-step-in-place');
    const cancel = insertBar.getByRole('button', { name: 'Cancel' });
    const insertBarBox = await readBox(insertBar);
    expect(Math.abs(insertBarBox.height - normalBar.height)).toBeLessThanOrEqual(1);
    const status = insertBar.getByText('Tap where the new step goes.');
    expect(await isCenterInside(status, cancel)).toBe(true);

    const lines = page.getByRole('button', { name: /^Insert a step / });
    await expect(lines).toHaveCount(10);
    expect(await isEachLineTappable(lines)).toBe(true);
    const groupEnd = page.getByRole('button', {
      name: 'Insert a step at the end of the group Group 1',
    });
    const listEnd = page.getByRole('button', { name: 'Insert a step at the end', exact: true });
    const beforeGroup = page.getByRole('button', {
      name: 'Insert a step before the group Group 1',
    });
    const groupStart = page.getByRole('button', {
      name: 'Insert a step in the group Group 1 before Work',
    });
    expect(await readCenterGap(groupEnd, listEnd)).toBeGreaterThanOrEqual(44);
    expect(await readCenterGap(beforeGroup, groupStart)).toBeGreaterThanOrEqual(44);
    const listEndBox = await readBox(listEnd);
    expect(listEndBox.y + listEndBox.height / 2).toBeLessThanOrEqual(insertBarBox.y);
    expect(await isPageInsideScreenWidth(page)).toBe(true);

    await cancel.click();
    await expect(insertBar).toHaveCount(0);
    await expect.poll(() => readTopShift(page, tops)).toBeLessThanOrEqual(1);
    await savePullRequestScreenshot(page, testInfo, '03-cancel-keeps-every-step-in-place');

    await page.getByRole('button', { name: 'Insert step' }).click();
    await groupEnd.click();
    await expect.poll(() => readStepTitles(page)).toEqual([...groupedSteps, 'Step 8']);
    await savePullRequestScreenshot(page, testInfo, '04-new-step-at-the-end-of-the-group');
    await page.getByRole('button', { name: 'Insert step' }).click();
    await expect(
      page.getByRole('button', { name: 'Insert a step in the group Group 1 before Step 8' })
    ).toBeVisible();
    await cancel.click();

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(() => readStepTitles(page)).toEqual(groupedSteps);
  });

  test('keeps a collapsed group in place and shows no line inside it', async ({ page }) => {
    const groupId = randomUUID();
    await createAccount(page, 'insert-collapsed@example.com');
    const task = await addTask(page, {
      title: 'Tabata',
      steps: tabataSteps.map((title, index) => ({
        title,
        estimateSeconds: 60,
        ...(index >= 5 ? { groupId } : {}),
      })),
      groups: [{ id: groupId, name: 'Round', loopCount: 8, position: 5 }],
    });
    await openTask(page, task);
    await expect(page.getByRole('button', { name: 'Expand Round' })).toBeVisible();
    await scrollToBottom(page);

    const tops = await readSettledTops(page);
    await page.getByRole('button', { name: 'Insert step' }).click();
    await expect.poll(() => readTopShift(page, tops)).toBeLessThanOrEqual(1);
    await expect(page.getByRole('button', { name: /^Insert a step / })).toHaveCount(7);
    await expect(page.getByRole('button', { name: /^Insert a step .*group Round/ })).toHaveCount(1);
  });

  test('keeps a one-step task in place with both lines above the bar', async ({ page }) => {
    await createAccount(page, 'insert-one-step@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await scrollToBottom(page);

    const tops = await readSettledTops(page);
    await page.getByRole('button', { name: 'Insert step' }).click();
    await expect.poll(() => readTopShift(page, tops)).toBeLessThanOrEqual(1);
    const lines = page.getByRole('button', { name: /^Insert a step / });
    await expect(lines).toHaveCount(2);
    const bar = page.getByRole('toolbar', { name: 'Insert a step' });
    expect(await isEachLineAbove(lines, bar)).toBe(true);
  });

  test('inserts when a tap lands on the part of a line that covers the next step', async ({
    page,
  }) => {
    await createAccount(page, 'insert-line-edge@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Insert step' }).click();
    const line = page.getByRole('button', { name: 'Insert a step before Fill water bottle' });
    await tapLowerEdge(page, line);
    await expect.poll(() => readStepTitles(page)).toEqual(['Step 1', 'Fill water bottle']);
  });

  test('keeps a long list with long titles in place and inside the screen', async ({ page }) => {
    const groupId = randomUUID();
    const titles = Array.from({ length: 15 }, (_, index) =>
      `Step ${index + 1} ${'with a long and careful description '.repeat(3)}`.slice(0, 80)
    );
    await createAccount(page, 'insert-long-list@example.com');
    const task = await addTask(page, {
      title: 'Long list',
      steps: titles.map((title, index) => ({
        title,
        estimateSeconds: 60,
        ...(index >= 12 ? { groupId } : {}),
      })),
      groups: [{ id: groupId, name: titles[12] ?? 'Round', loopCount: 99, position: 12 }],
    });
    await openTask(page, task);
    await page.getByRole('button', { name: /^Expand / }).click();
    await scrollToBottom(page);

    const tops = await readSettledTops(page);
    await page.getByRole('button', { name: 'Insert step' }).click();
    await expect.poll(() => readTopShift(page, tops)).toBeLessThanOrEqual(1);
    await expect.poll(() => readStepListFit(page)).toEqual(fitting);
  });
});
