import type { Locator, Page } from '@playwright/test';

import { readBox } from './boxes';
import { toShortDayLabel, toShortWeekdayName } from './dates';

export function dueRow(page: Page): Locator {
  return page.getByRole('button', { name: /^Due, / });
}

export function repeatRow(page: Page): Locator {
  return page.getByRole('button', { name: /^Repeat, / });
}

export function endsRow(page: Page): Locator {
  return page.getByRole('button', { name: /^Ends, / });
}

export function toFullDayText(date: Date): string {
  const [month, day, year] = toShortDayLabel(date).split(' ');
  const yearText = year === undefined ? '' : `, ${year}`;
  return `${toShortWeekdayName(date)}, ${month} ${day}${yearText}`;
}

export function toDueRowName(date: Date, time?: string): string {
  const day = `Due, ${toFullDayText(date)}`;
  return time === undefined ? day : `${day}, ${time}`;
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
