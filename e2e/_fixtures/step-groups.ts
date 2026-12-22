import { randomUUID } from 'node:crypto';

import { expect, type Locator, type Page } from '@playwright/test';

import { isEachInside, isPageInsideScreenWidth, readBox } from './boxes';
import { addTask, readTask } from './routine-run';
import type { Box } from './layout.domain';
import type { CreatedTask, TaskSetup } from './routine-run.domain';
import type { GroupedTask } from './step-groups.domain';

export function addTabata(page: Page, loopCount: number): Promise<CreatedTask> {
  const setup = toTabataSetup(loopCount);
  return addTask(page, setup);
}

export function addDailyTabata(
  page: Page,
  loopCount: number,
  dueDate: string
): Promise<CreatedTask> {
  return addTask(page, {
    ...toTabataSetup(loopCount),
    due: { date: dueDate, time: null, isOptional: false },
    repeat: {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'daily', interval: 1, skipWeekends: false },
      ends: { type: 'never' },
    },
  });
}

export async function finishRunSteps(
  page: Page,
  { from, to, total }: { from: number; to: number; total: number }
): Promise<void> {
  const current = page.getByRole('region', { name: 'Current step' });

  for (let step = from; step <= to; step += 1) {
    await expect(current.getByText(`Step ${step} of ${total}`)).toBeVisible();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
  }
}

export async function readGroupedTask(page: Page, task: CreatedTask): Promise<GroupedTask> {
  const saved: unknown = await readTask(page, task);
  return saved as GroupedTask;
}

export async function readOutline(page: Page, task: CreatedTask): Promise<string[]> {
  const { groups, steps } = await readGroupedTask(page, task);
  const positions = [...steps.keys(), steps.length];
  return positions.flatMap(position => {
    const here = groups.filter(group => group.position === position);
    const groupLines = here.map(({ id, name, loopCount }) => {
      const inside = steps.filter(step => step.groupId === id);
      return `${name} x ${loopCount}: ${inside.map(step => step.title).join(', ')}`;
    });
    const plain = steps.slice(position, position + 1).filter(step => step.groupId === null);
    return [...groupLines, ...plain.map(step => step.title)];
  });
}

export async function openTask(page: Page, task: CreatedTask): Promise<void> {
  await page.goto(`/tasks/${task.id}`);
}

export async function dragRow(
  page: Page,
  { name, to, offset }: { name: string; to: string; offset: number }
): Promise<void> {
  const handle = page.getByLabel(`Move ${name}`, { exact: true });
  const target = page.getByLabel(`Move ${to}`, { exact: true });
  await handle.evaluate(element => element.scrollIntoView({ block: 'center' }));
  const start = await readSettledBox(page, handle);
  const x = start.x + 10;
  const y = start.y + 15;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(400);
  await page.mouse.move(x, y - 10, { steps: 3 });
  await page.waitForTimeout(400);
  const end = await target.boundingBox();
  expect(end).not.toBeNull();
  await page.mouse.move(x, (end?.y ?? 0) + 15 + offset, { steps: 15 });
  await page.waitForTimeout(500);
  await page.mouse.up();
}

export async function flickDragHandle(page: Page, name: string): Promise<void> {
  const handle = page.getByLabel(`Move ${name}`, { exact: true });
  const devTools = await page.context().newCDPSession(page);
  await handle.scrollIntoViewIfNeeded();
  const box = await readSettledBox(page, handle);
  const point = { x: box.x + 14, y: box.y + 15 };
  await devTools.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await devTools.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: point.x, y: point.y + 4 }],
  });
  await devTools.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(600);
}

export async function readStepListFit(page: Page) {
  const list = page.getByRole('list', { name: 'Steps' });
  return {
    isPageInside: await isPageInsideScreenWidth(page),
    areControlsInside: await isEachInside(
      list.locator('[role="button"]:not([aria-label^="Insert a step"])'),
      list
    ),
    areNamesInside: await isEachInside(list.getByRole('textbox'), list),
    areNamesWhole: await list
      .getByRole('textbox')
      .evaluateAll(fields =>
        fields.every(
          field =>
            field.scrollWidth <= field.clientWidth && field.scrollHeight <= field.clientHeight
        )
      ),
  };
}

export async function stopRun(page: Page, routineName: string): Promise<void> {
  const dialog = page.getByRole('dialog', { name: `Stop ${routineName}?` });
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await dialog.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByRole('heading', { name: `${routineName} stopped` })).toBeVisible();
}

export async function setGroupLoops(
  page: Page,
  { name, from, to }: { name: string; from: number; to: number }
): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'Group loops' });
  const loops = from === 1 ? '1 loop' : `${from} loops`;
  await page.getByRole('button', { name: `Change the loop count of ${name}, ${loops}` }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.type(String(to));
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

export async function checkOffStep(page: Page, name: string, digits: string): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'How long did it take?' });
  await page.getByRole('checkbox', { name: `Mark ${name} done`, exact: true }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.type(digits);
  await dialog.getByRole('button', { name: 'Mark done' }).click();
  await expect(dialog).toBeHidden();
}

function toTabataSetup(loopCount: number): TaskSetup {
  const roundId = randomUUID();
  return {
    title: 'Tabata',
    steps: [
      { title: 'Work', estimateSeconds: 20, groupId: roundId },
      { title: 'Rest', estimateSeconds: 10, groupId: roundId },
      { title: 'Set break', estimateSeconds: 60 },
    ],
    groups: [{ id: roundId, name: 'Round', loopCount, position: 0 }],
  };
}

async function readSettledBox(page: Page, locator: Locator): Promise<Box> {
  let box = await readBox(locator);
  await expect
    .poll(async () => {
      await page.waitForTimeout(400);
      const latest = await readBox(locator);
      const isSettled = latest.x === box.x && latest.y === box.y;
      box = latest;
      return isSettled;
    })
    .toBe(true);
  return box;
}
