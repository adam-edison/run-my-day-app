import type { Locator } from '@playwright/test';

export interface RoutineHeaderLayout {
  arePartsInsideScreenWidth: boolean;
  arePartsApart: boolean;
  isHintWhole: boolean;
}

export interface RoutineHeaderParts {
  heading: Locator;
  summary: Locator;
  field: Locator;
}
