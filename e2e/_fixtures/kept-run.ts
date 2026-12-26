import type { Locator, Page } from '@playwright/test';

import { hasNoOverlaps, isAbove, isEachInside, isInsideScreen } from './boxes';
import type { KeptRunControls, RunBarLayout } from './kept-run.domain';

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
