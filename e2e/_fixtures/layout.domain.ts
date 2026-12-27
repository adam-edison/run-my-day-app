import type { Locator } from '@playwright/test';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TaskRowLayout {
  isRowOnScreen: boolean;
  isPageInsideScreenWidth: boolean;
  arePartsInsideRow: boolean;
  arePartsSideBySide: boolean;
  areLinePartsCentered: boolean;
  areLinesStacked: boolean;
  isEachPartOnOneLine: boolean;
}

export interface TaskRowParts {
  row: Locator;
  lines: Locator[][];
}

export interface DigitDialogLayout {
  isDialogOnScreen: boolean;
  arePartsInsideDialog: boolean;
  arePartsApart: boolean;
  isFieldTextWhole: boolean;
}

export interface StepRowsLayout {
  areRowsInsideScreenWidth: boolean;
  isEachRowOnOneLine: boolean;
  arePartsApart: boolean;
  summaryLineCount: number;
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

export interface TaskViewsParts {
  parts: Locator[];
  list: Locator;
  rows: Locator;
}

export interface ReadOnlyEditorLayout {
  areFieldsClear: boolean;
  isEachFieldClosed: boolean;
  areFieldsApart: boolean;
  isPageInsideScreenWidth: boolean;
  isBarAtBottom: boolean;
}

export interface CommentsLayout {
  isPageInsideScreenWidth: boolean;
  areRowsInsideSection: boolean;
  areRowsApart: boolean;
  isDeleteOnDateLine: boolean;
  isEachTextInsideItsRow: boolean;
}

export interface NotesLayout {
  isHeadingAboveNotes: boolean;
  areNotesAboveComments: boolean;
  areNotesInsidePage: boolean;
  isPageInsideScreenWidth: boolean;
}
