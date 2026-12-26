import type { Locator, Page } from '@playwright/test';

import { createAccount } from './account';
import { hasNoOverlaps, isAbove, isEachInside, isInsideScreen } from './boxes';
import type { KeptRunControls, MorningRoutine, RunBarLayout } from './kept-run.domain';
import { addRoutine, addTask } from './routine-run';

const SECONDS_PER_MINUTE = 60;

export const runBarLaidOut = {
  isRunBarOnScreen: true,
  isRunBarAboveTheBar: true,
  areTextsInsideRunBar: true,
  areTextsApart: true,
  isStepTitleCut: false,
};

export function keptRunControls(page: Page): KeptRunControls {
  return {
    current: page.getByRole('region', { name: 'Current step' }),
    timeLeft: page.getByRole('timer', { name: 'Time left' }),
    overtime: page.getByRole('timer', { name: /overtime$/ }),
    done: page.getByRole('button', { name: 'Done', exact: true }),
    pause: page.getByRole('button', { name: 'Pause', exact: true }),
    resume: page.getByRole('button', { name: 'Resume', exact: true }),
    minimize: page.getByRole('button', { name: 'Minimize routine' }),
    tasksTab: page.getByRole('tab', { name: 'Tasks' }),
    bottomBar: page.getByRole('tablist', { name: 'Areas' }),
    runBar: findRunBar(page),
  };
}

export async function addMorningRoutine(page: Page, email: string): Promise<MorningRoutine> {
  await page.clock.install({ time: new Date('2026-12-22T12:00:00.000Z') });
  await createAccount(page, email);
  const makeBed = await addTask(page, { title: 'Make bed' });
  const shower = await addTask(page, { title: 'Shower' });
  const getDressed = await addTask(page, { title: 'Get dressed' });
  const id = await addRoutine(page, 'Morning routine', [makeBed, shower, getDressed]);
  return { id, makeBed, shower, getDressed };
}

export async function archiveRoutine(page: Page, id: string): Promise<void> {
  await page.request.post(`/api/routines/${id}/archive`, {
    data: {},
    headers: { 'x-csrf-token': 'orpc' },
    failOnStatusCode: true,
  });
}

export async function readTimerSeconds(timer: Locator): Promise<number> {
  const text = await timer.innerText();
  const [minutes = 0, seconds = 0] = text.replace('+', '').split(':').map(Number);
  return minutes * SECONDS_PER_MINUTE + seconds;
}

export async function readRunBarLayout(page: Page, bar: Locator): Promise<RunBarLayout> {
  const runBar = findRunBar(page);
  const texts = runBar.getByText(/./);
  const boxes = await Promise.all((await texts.all()).map(text => text.boundingBox()));

  return {
    isRunBarOnScreen: await isInsideScreen(page, runBar),
    isRunBarAboveTheBar: await isAbove(runBar, bar),
    areTextsInsideRunBar: await isEachInside(texts, runBar),
    areTextsApart: hasNoOverlaps(boxes),
    isStepTitleCut: await texts
      .first()
      .evaluate(
        element =>
          element.scrollWidth > element.clientWidth &&
          getComputedStyle(element).textOverflow === 'ellipsis'
      ),
  };
}

function findRunBar(page: Page): Locator {
  return page.getByRole('link', { name: /^Open the run of / });
}
