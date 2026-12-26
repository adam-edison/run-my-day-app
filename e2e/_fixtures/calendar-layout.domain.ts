export interface CalendarCardLayout {
  isPageInsideScreenWidth: boolean;
  isHeadingOnScreen: boolean;
  isEachPartInsideCard: boolean;
  arePartsStacked: boolean;
  arePartsApart: boolean;
  isEachButtonOnOneLine: boolean;
}

export interface CalendarDialogLayout {
  isDialogOnScreen: boolean;
  isListInsideDialog: boolean;
  isCancelOnScreen: boolean;
  isLastCalendarReachable: boolean;
  isLastNameWhole: boolean;
}

export interface ReadAheadDialogLayout {
  isDialogOnScreen: boolean;
  isEachPartInsideDialog: boolean;
  arePartsApart: boolean;
  isUnitBesideField: boolean;
}
