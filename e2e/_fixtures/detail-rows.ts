import type { Locator, Page } from '@playwright/test';

import { readBox } from './boxes';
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

export function endsRow(page: Page): Locator {
  return readRow(page, /^Ends, /);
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

export function toDueRowPattern(date: Date, time?: string): RegExp {
  const name = toDueRowName(date, time).replace(/[()]/g, '\\$&');
  return new RegExp(`^${name}`);
}

export async function readRowPlaces(
  row: Locator,
  { title, due, repeat }: { title: string; due: string; repeat: string }
): Promise<Record<string, number>> {
  const rowBox = await readBox(row);
  const titleBox = await readBox(row.getByText(title, { exact: true }));
  const dueBox = await readBox(row.getByText(due, { exact: true }));
  const stepsBox = await readBox(row.getByText(/^\d+ steps? · /));
  const repeatBox = await readBox(row.getByText(repeat, { exact: true }));

  return {
    height: rowBox.height,
    titleLeft: titleBox.x - rowBox.x,
    titleTop: titleBox.y - rowBox.y,
    dueTop: dueBox.y - rowBox.y,
    stepsRight: rowBox.x + rowBox.width - (stepsBox.x + stepsBox.width),
    stepsTop: stepsBox.y - rowBox.y,
    repeatLeft: repeatBox.x - rowBox.x,
    repeatTop: repeatBox.y - rowBox.y,
  };
}

function readRow(page: Page, name: RegExp): Locator {
  return page.getByRole('button', { name }).or(page.getByRole('group', { name }));
}

function toMidnight(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}
