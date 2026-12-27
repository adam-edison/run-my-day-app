import type { Locator } from '@playwright/test';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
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

export interface NoteHeadersLayout {
  isEachArrowLeftOfText: boolean;
  isEachArrowBesideFirstLine: boolean;
}

export interface NotesLayout {
  isHeadingAboveNotes: boolean;
  areNotesAboveComments: boolean;
  areNotesInsidePage: boolean;
  isPageInsideScreenWidth: boolean;
}
