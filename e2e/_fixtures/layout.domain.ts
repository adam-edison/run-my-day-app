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
