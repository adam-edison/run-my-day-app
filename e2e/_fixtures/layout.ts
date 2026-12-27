import type { Locator, Page } from '@playwright/test';

import { hasNoOverlaps, isEachInside, isInsideScreen, isPageInsideScreenWidth } from './boxes';
import type { RoutineListLayout, RoutineListParts } from './layout.domain';

export async function bottomEdge(locator: Locator): Promise<number> {
  const box = await locator.boundingBox();
  return box === null ? 0 : box.y + box.height;
}

export async function readRoutineListLayout(
  page: Page,
  { form, rows }: RoutineListParts
): Promise<RoutineListLayout> {
  const rowList = await rows.all();
  const rowBoxes = await Promise.all(rowList.map(row => row.boundingBox()));
  const formBox = await form.boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  const textsInside = await Promise.all(rowList.map(row => isEachInside(row.getByText(/./), row)));

  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    areRowsInsideScreenWidth: rowBoxes.every(
      box => box !== null && box.x >= 0 && box.x + box.width <= width
    ),
    areTextsInsideRows: textsInside.every(Boolean),
    arePartsApart: hasNoOverlaps([formBox, ...rowBoxes]),
  };
}

export async function isSignInFormLaidOut(page: Page): Promise<boolean> {
  const form = page.getByRole('form', { name: 'Sign in' });
  const parts = [
    form.getByRole('heading', { name: 'Sign in' }),
    form.getByLabel('Email', { exact: true }),
    form.getByLabel('Password', { exact: true }),
    form.getByRole('button', { name: 'Sign in', exact: true }),
  ];
  const alert = form.getByRole('alert');
  const shownParts = (await alert.isVisible()) ? [...parts, alert] : parts;
  const boxes = await Promise.all(shownParts.map(part => part.boundingBox()));
  const isEachInside = await Promise.all(shownParts.map(part => isInsideScreen(page, part)));

  return hasNoOverlaps(boxes) && isEachInside.every(Boolean) && (await isInsideScreen(page, form));
}
