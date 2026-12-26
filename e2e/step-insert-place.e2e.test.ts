import { randomUUID } from 'node:crypto';

import { createAccount } from './_fixtures/account';
import { isInsideScreen, isPageInsideScreenWidth, readBox } from './_fixtures/boxes';
import {
  addTabataWithRoundAtTheEnd,
  hasNoPlusOverATitle,
  isCenterInside,
  isEachLineAbove,
  isEachLineTappable,
  readCenterGap,
  readSettledTops,
  readTopShift,
  scrollToBottom,
  tabataSteps,
  tapLowerEdge,
} from './_fixtures/insert-place';
import { addTask } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { openTask, readStepListFit } from './_fixtures/step-groups';
import { addAndOpenTask, readStepTitles } from './_fixtures/tasks';
import { fillNewStep } from './_fixtures/step-list';
import { expect, test } from './_fixtures/test-with-server';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

const fitting = {
  isPageInside: true,
  areControlsInside: true,
  areNamesInside: true,
};

test.describe('insert keeps your place', () => {
  test('shows a line at every place above the insert tools, and moves the rows only by the extra room at the end of the group and of the list when the insert is cancelled', async ({
    page,
  }, testInfo) => {
    await createAccount(page, 'insert-keep-place@example.com');
    const task = await addTask(page, {
      title: 'Tabata',
      steps: tabataSteps.map(title => ({ title, estimateSeconds: 60 })),
    });
    await openTask(page, task);
    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select Work' }).click();
    await page.getByRole('checkbox', { name: 'Select Rest' }).click();
    await page.getByRole('button', { name: 'Group selected steps' }).click();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await scrollToBottom(page);

    const normalBar = await readBox(page.getByRole('tablist', { name: 'Areas' }));
    await savePullRequestScreenshot(page, testInfo, '01-group-at-the-end-before-insert');
    await chooseInEditorMenu(page, 'Insert between steps');
    const insertBar = page.getByRole('toolbar', { name: 'Insert between steps' });
    await savePullRequestScreenshot(page, testInfo, '02-inserting');
    const tops = await readSettledTops(page);
    const cancel = insertBar.getByRole('button', { name: 'Cancel' });
    const status = insertBar.getByText('Tap where to add.');
    const insertBarBox = await readBox(insertBar);
    expect(Math.abs(insertBarBox.height - normalBar.height)).toBeLessThanOrEqual(1);
    expect(await isCenterInside(status, cancel)).toBe(true);
    expect(await isInsideScreen(page, status)).toBe(true);
    expect(await isInsideScreen(page, cancel)).toBe(true);
    expect((await readBox(cancel)).width).toBeGreaterThanOrEqual(44);

    const lines = page.getByRole('button', { name: /^Insert (before|in|at) / });
    await expect(lines).toHaveCount(10);
    expect(await isEachLineTappable(lines)).toBe(true);
    const groupEnd = page.getByRole('button', {
      name: 'Insert at the end of the group Group 1',
    });
    const listEnd = page.getByRole('button', { name: 'Insert at the end', exact: true });
    const beforeGroup = page.getByRole('button', {
      name: 'Insert before the group Group 1',
    });
    const groupStart = page.getByRole('button', {
      name: 'Insert in the group Group 1 before Work',
    });
    expect(await readCenterGap(groupEnd, listEnd)).toBeGreaterThanOrEqual(30);
    expect(await readCenterGap(beforeGroup, groupStart)).toBeGreaterThanOrEqual(40);
    const listEndBox = await readBox(listEnd);
    expect(listEndBox.y + listEndBox.height / 2).toBeLessThanOrEqual(insertBarBox.y);
    expect(await isPageInsideScreenWidth(page)).toBe(true);

    await cancel.click();
    await expect(insertBar).toHaveCount(0);
    await expect.poll(() => readTopShift(page, tops)).toBeLessThanOrEqual(31);
    await savePullRequestScreenshot(page, testInfo, '03-cancel-keeps-every-step-in-place');
  });

  test('shows no line inside a collapsed group', async ({ page }) => {
    await createAccount(page, 'insert-collapsed@example.com');
    await openTask(page, await addTabataWithRoundAtTheEnd(page));
    await expect(page.getByRole('button', { name: 'Expand Round' })).toBeVisible();
    await chooseInEditorMenu(page, 'Insert between steps');
    await expect(page.getByRole('button', { name: /^Insert (before|in|at) / })).toHaveCount(7);
    await expect(page.getByRole('button', { name: /^Insert .*group Round/ })).toHaveCount(1);
  });

  test('shows both lines of a one-step task above the insert tools', async ({ page }) => {
    await createAccount(page, 'insert-one-step@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await chooseInEditorMenu(page, 'Insert between steps');
    const lines = page.getByRole('button', { name: /^Insert (before|in|at) / });
    await expect(lines).toHaveCount(2);
    const bar = page.getByRole('toolbar', { name: 'Insert between steps' });
    expect(await isEachLineAbove(lines, bar)).toBe(true);
  });

  test('inserts when a tap lands on the part of a line that covers the next step', async ({
    page,
  }) => {
    await createAccount(page, 'insert-line-edge@example.com');
    await addAndOpenTask(page, 'Fill water bottle');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await chooseInEditorMenu(page, 'Insert between steps');
    const line = page.getByRole('button', { name: 'Insert before Fill water bottle' });
    await tapLowerEdge(page, line);
    await fillNewStep(page, { name: 'Wash hands' });
    await expect.poll(() => readStepTitles(page)).toEqual(['Wash hands', 'Fill water bottle']);
  });

  test('moves the steps of a long task to the top when an insert starts, with long titles inside the screen and clear of the lines', async ({
    page,
  }) => {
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

    await chooseInEditorMenu(page, 'Insert between steps');
    const heading = page.getByRole('heading', { name: 'Steps', exact: true });
    await expect.poll(async () => (await readBox(heading)).y).toBeLessThan(90);
    await expect.poll(() => readStepListFit(page)).toEqual(fitting);
    expect(await hasNoPlusOverATitle(page)).toBe(true);
  });
});
