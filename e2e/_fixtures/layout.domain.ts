import type { Locator } from '@playwright/test';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DueDialogLayout {
  isDialogOnScreen: boolean;
  isCalendarOnScreen: boolean;
  areFieldsStacked: boolean;
  areShadedDaysInsideCalendar: boolean;
  areShadedDaysRoundInTheirCells: boolean;
}

export interface TaskRowLayout {
  isRowOnScreen: boolean;
  isPageInsideScreenWidth: boolean;
  arePartsInsideRow: boolean;
  arePartsSideBySide: boolean;
  areLinePartsCentered: boolean;
  isEachPartOnOneLine: boolean;
}

export interface TaskRowParts {
  row: Locator;
  lineParts: Locator[];
  estimate: Locator;
}
