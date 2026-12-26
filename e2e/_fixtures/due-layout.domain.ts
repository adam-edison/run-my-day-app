export interface DueDialogLayout {
  isDialogOnScreen: boolean;
  isCalendarOnScreen: boolean;
  isTimeBesideDate: boolean;
  areDateAndTimeTextsUncut: boolean;
  areFieldsStacked: boolean;
  areShadedDaysInsideCalendar: boolean;
  areShadedDaysRoundedInTheirCells: boolean;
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
