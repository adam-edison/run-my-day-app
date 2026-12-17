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
  isTimeBesideDate: boolean;
  areDateAndTimeTextsUncut: boolean;
  areFieldsStacked: boolean;
  areShadedDaysInsideCalendar: boolean;
  areShadedDaysRoundInTheirCells: boolean;
}

export interface DueDialogFrame {
  isTitleOnScreen: boolean;
  isCloseOnScreen: boolean;
  isSetDateOnScreen: boolean;
  isFillingScreen: boolean;
  areRowGapsClosed: boolean;
}

export interface CheckboxLayout {
  isBoxSquare: boolean;
  isLabelBesideBox: boolean;
}

export interface DueDialogScroll {
  isMiddleScrolling: boolean;
  isTopShadowShown: boolean;
  isBottomShadowShown: boolean;
  isScrollArrowShown: boolean;
}

export interface DueClockLayout {
  isDialogOnScreen: boolean;
  isDialOnScreen: boolean;
  isPageInsideScreenWidth: boolean;
  isSetTimeBelowDial: boolean;
}

export interface TaskRowLayout {
  isRowOnScreen: boolean;
  isPageInsideScreenWidth: boolean;
  arePartsInsideRow: boolean;
  arePartsSideBySide: boolean;
  areLinePartsCentered: boolean;
  isEachPartOnOneLine: boolean;
}

export interface CrowdedTaskRowLayout {
  isRowOnScreen: boolean;
  isPageInsideScreenWidth: boolean;
  arePartsInsideRow: boolean;
  arePartsApart: boolean;
  isEachPartOnOneLine: boolean;
}

export interface CrowdedTaskRowParts {
  row: Locator;
  parts: Locator[];
}

export interface TaskRowParts {
  row: Locator;
  lineParts: Locator[];
  estimate: Locator;
}

export interface EditorRepeatLayout {
  isRepeatOnScreen: boolean;
  isPageInsideScreenWidth: boolean;
  arePartsInsideCard: boolean;
  arePartsSideBySide: boolean;
  isEachPartOnOneLine: boolean;
  isRepeatBelowDueFields: boolean;
  isRepeatAboveSteps: boolean;
}

export interface EditorRepeatParts {
  card: Locator;
  repeat: Locator;
  dueFields: Locator[];
  steps: Locator;
}

export interface FilterRowLayout {
  areButtonsOnScreen: boolean;
  areButtonsApart: boolean;
  areLabelsWhole: boolean;
  areButtonsInReadingOrder: boolean;
  areLinesLeftAligned: boolean;
  isRowInsideItsWidth: boolean;
  isRowScrolledSideways: boolean;
  isPageInsideScreenWidth: boolean;
  buttonLineCount: number;
  areBarPartsOnOneLine: boolean;
}

export interface FilterRowParts {
  row: Locator;
  buttons: Locator[];
  barParts: Locator[];
}

export interface HistoryLayout {
  arePartsOnScreen: boolean;
  isPageInsideScreenWidth: boolean;
  arePartsApart: boolean;
  isSearchTextWhole: boolean;
}

export interface HistoryParts {
  search: Locator;
  filters: Locator;
  entries: Locator;
}

export interface DigitDialogLayout {
  isDialogOnScreen: boolean;
  arePartsInsideDialog: boolean;
  arePartsApart: boolean;
  isFieldTextWhole: boolean;
}

export interface StepRowsLayout {
  areRowsInsideScreenWidth: boolean;
  areLoopButtonsBesideMoveButtons: boolean;
  areLengthButtonsAboveLoopButtons: boolean;
  arePartsApart: boolean;
  summaryLineCount: number;
}

export interface StepLengthDialogLayout {
  isDialogOnScreen: boolean;
  arePartsInsideDialog: boolean;
  arePartsApart: boolean;
  isLengthTextWhole: boolean;
}

export interface RoutineListLayout {
  isPageInsideScreenWidth: boolean;
  areRowsInsideScreenWidth: boolean;
  areTextsInsideRows: boolean;
  arePartsApart: boolean;
}

export interface RoutineListParts {
  form: Locator;
  rows: Locator;
}

export interface CompletionToastLayout {
  isToastOnScreen: boolean;
  isPageInsideScreenWidth: boolean;
  arePartsInsideToast: boolean;
  arePartsApart: boolean;
  isToastAboveBar: boolean;
}

export interface PriorityMenuLayout {
  isFieldOnScreen: boolean;
  isMenuOnScreen: boolean;
  areItemsInsideMenu: boolean;
  areItemsApart: boolean;
  isEachItemOnOneLine: boolean;
  isEachFlagBeforeItsText: boolean;
  isPageInsideScreenWidth: boolean;
}

export interface MenuLayout {
  isMenuOnScreen: boolean;
  areItemsInsideMenu: boolean;
  isFocusedItemInsideMenu: boolean;
}

export interface TaskViewsLayout {
  arePartsOnScreen: boolean;
  isPageInsideScreenWidth: boolean;
  arePartsApart: boolean;
  isEachViewRowOnOneLine: boolean;
  areViewRowsApart: boolean;
  areViewRowsInsideTheList: boolean;
}

export interface TaskViewDialogPlace {
  isJustUnderTheTitle: boolean;
  isOnScreen: boolean;
}

export interface TaskViewsParts {
  parts: Locator[];
  list: Locator;
  rows: Locator;
}

export interface ReadOnlyEditorLayout {
  areFieldsGreyed: boolean;
  isStatusClear: boolean;
  areFieldsApart: boolean;
  isPageInsideScreenWidth: boolean;
  isBarAtBottom: boolean;
}

export interface TimeZoneListLayout {
  isDialogInsideScreen: boolean;
  areChoicesInsideDialog: boolean;
  isPageInsideScreenWidth: boolean;
  choiceLineCounts: number[];
  fieldLineCount: number;
}

export interface DeleteDialogLayout {
  isDialogInsideScreen: boolean;
  arePartsInsideDialog: boolean;
  arePartsApart: boolean;
}

export interface RoutineEditorErrorLayout {
  isPageInsideScreenWidth: boolean;
  arePartsInsideScreenWidth: boolean;
  arePartsApart: boolean;
}

export interface PartsLayout {
  isPageInsideScreenWidth: boolean;
  arePartsOnScreen: boolean;
  arePartsApart: boolean;
  arePartsInsideFrame: boolean;
  isEachPartOnOneLine: boolean;
}
