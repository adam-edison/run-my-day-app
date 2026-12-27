import type { Locator, Page } from '@playwright/test';

import {
  dayFromToday,
  toShortDayLabel,
  toShortWeekdayName,
  toWeekdayAndOrdinalLabel,
} from './dates';

export function dueRow(page: Page): Locator {
  return readRow(page, /^Due, /);
}

export function repeatRow(page: Page): Locator {
  return readRow(page, /^Repeat, /);
}

export function toRowDayText(date: Date): string {
  const daysAway = Math.round((toMidnight(date) - toMidnight(dayFromToday(0))) / 86_400_000);
  const nearbyWord = daysAway === 0 ? 'Today' : 'Tomorrow';

  if (daysAway === 0 || daysAway === 1) {
    return `${nearbyWord} (${toWeekdayAndOrdinalLabel(date)})`;
  }

  return Math.abs(daysAway) <= 6 ? toShortWeekdayName(date) : toShortDayLabel(date);
}

export function toDueRowName(date: Date, time?: string): string {
  const day = `Due, ${toRowDayText(date)}`;
  return time === undefined ? day : `${day} ${time}`;
}

function readRow(page: Page, name: RegExp): Locator {
  return page.getByRole('button', { name }).or(page.getByRole('group', { name }));
}

function toMidnight(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}
