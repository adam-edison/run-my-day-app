import type { Locator } from '@playwright/test';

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
