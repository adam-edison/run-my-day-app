import type { Locator, Page } from '@playwright/test';

import type { KeptRunControls } from './kept-run.domain';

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

function findRunBar(page: Page): Locator {
  return page.getByRole('link', { name: /^Open the run of / });
}
