import type { Locator } from '@playwright/test';

import type { CreatedTask } from './routine-run.domain';

export interface RunBarLayout {
  isRunBarOnScreen: boolean;
  isRunBarAboveTheBar: boolean;
  areTextsInsideRunBar: boolean;
  areTextsApart: boolean;
  isStepTitleCut: boolean;
}

export interface KeptRunControls {
  current: Locator;
  timeLeft: Locator;
  overtime: Locator;
  done: Locator;
  pause: Locator;
  resume: Locator;
  minimize: Locator;
  tasksTab: Locator;
  bottomBar: Locator;
  runBar: Locator;
}

export interface MorningRoutine {
  id: string;
  makeBed: CreatedTask;
  shower: CreatedTask;
  getDressed: CreatedTask;
}
