import type { Locator, Page } from '@playwright/test';

import {
  FAKE_GOOGLE_CLIENT_ID,
  FAKE_GOOGLE_CLIENT_SECRET,
  FAKE_TOKEN_ENCRYPTION_KEY,
  GoogleServiceFake,
} from '../../apps/server/tests/_fakes/google/google-service.fake';
import { chooseFromAccountMenu, fillNewAccount } from './account';
import type { Account } from './account.domain';
import {
  countTextLines,
  hasLevelCenters,
  hasNoOverlaps,
  isBoxLeftOf,
  isBoxWithin,
  isInsideScreen,
  isPageInsideScreenWidth,
  isStacked,
} from './boxes';
import type {
  CalendarCardLayout,
  CalendarDialogLayout,
  ReadAheadDialogLayout,
} from './calendar-layout.domain';
import { expect, test } from './test-with-server';

export const calendarTest = test.extend<{ google: GoogleServiceFake }>({
  google: async ({ browser: _browser }, use) => {
    const google = new GoogleServiceFake();
    await google.start();
    try {
      await use(google);
    } finally {
      await google.stop();
    }
  },
  serverEnv: async ({ google }, use) => {
    const fakeGoogleEnv = toFakeGoogleEnv(google);
    await use(fakeGoogleEnv);
  },
  serverScript: 'tests/_fixtures/fake-google-server.script.ts',
});

export function toFakeGoogleEnv(google: GoogleServiceFake): Record<string, string> {
  return {
    GOOGLE_CLIENT_ID: FAKE_GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: FAKE_GOOGLE_CLIENT_SECRET,
    CALENDAR_TOKEN_ENCRYPTION_KEY: FAKE_TOKEN_ENCRYPTION_KEY,
    FAKE_GOOGLE_ORIGIN: google.address,
  };
}

export function calendarCard(page: Page): Locator {
  return page.getByRole('region', { name: 'Calendar' });
}

export async function openSettingsAsNewUser(page: Page, account: Account): Promise<void> {
  await page.goto('/create-account');
  await fillNewAccount(page, account);
  await page.getByRole('button', { name: 'Create account' }).click();
  await chooseFromAccountMenu(page, 'Settings');
}

export async function readCallbackAddress(page: Page, google: GoogleServiceFake): Promise<string> {
  const consentPattern = `${google.address}/o/oauth2/v2/auth**`;
  let consentAddress = '';
  await page.route(consentPattern, route => {
    consentAddress = route.request().url();
    return route.abort();
  });
  await calendarCard(page).getByRole('button', { name: 'Connect Google Calendar' }).click();
  await expect.poll(() => consentAddress).not.toBe('');
  await page.unroute(consentPattern);
  const consent = await fetch(consentAddress, { redirect: 'manual' });
  return consent.headers.get('location') ?? '';
}

export async function readCalendarCardLayout(page: Page): Promise<CalendarCardLayout> {
  const card = calendarCard(page);
  const parts = card.locator(':scope > *');
  const partList = await parts.all();
  const cardBox = await card.boundingBox();
  const boxes = await Promise.all(partList.map(part => part.boundingBox()));
  const buttons = await card.getByRole('button').all();
  const buttonLines = await Promise.all(buttons.map(countTextLines));

  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    isHeadingOnScreen: await isInsideScreen(page, card.getByRole('heading')),
    isEachPartInsideCard: boxes.every(box => isBoxWithin(box, cardBox)),
    arePartsStacked: await isStacked(partList),
    arePartsApart: hasNoOverlaps(boxes),
    isEachButtonOnOneLine: buttonLines.every(lines => lines === 1),
  };
}

export function blocksCalendarDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Blocks calendar' });
}

export async function readCalendarDialogLayout(page: Page): Promise<CalendarDialogLayout> {
  const dialog = blocksCalendarDialog(page);
  const list = dialog.getByRole('radiogroup');
  const cancel = dialog.getByRole('button', { name: 'Cancel' });
  const lastCalendar = dialog.getByRole('radio').last();
  const listBox = await list.boundingBox();
  const dialogBox = await dialog.boundingBox();
  await lastCalendar.scrollIntoViewIfNeeded();
  const lastCalendarBox = await lastCalendar.boundingBox();

  return {
    isDialogOnScreen: await isInsideScreen(page, dialog),
    isListInsideDialog: isBoxWithin(listBox, dialogBox),
    isCancelOnScreen: await isInsideScreen(page, cancel),
    isLastCalendarReachable: isBoxWithin(lastCalendarBox, listBox),
    isLastNameWhole: await lastCalendar.evaluate(element => {
      const text = element.querySelector('div') ?? element;
      const style = getComputedStyle(text);
      return style.webkitLineClamp === 'none' && text.scrollHeight <= text.clientHeight + 1;
    }),
  };
}

export function readAheadDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Read ahead' });
}

export async function saveDaysAhead(page: Page, days: string): Promise<void> {
  const dialog = readAheadDialog(page);
  await dialog.getByLabel('Number of days').fill(days);
  await dialog.getByRole('button', { name: 'Save' }).click();
}

export async function readReadAheadDialogLayout(page: Page): Promise<ReadAheadDialogLayout> {
  const dialog = readAheadDialog(page);
  const field = dialog.getByLabel('Number of days');
  const unit = dialog.getByText('days', { exact: true });
  const save = dialog.getByRole('button', { name: 'Save' });
  const messages = await dialog.getByRole('alert').all();
  const parts = [field, unit, save, ...messages];
  const dialogBox = await dialog.boundingBox();
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));

  return {
    isDialogOnScreen: await isInsideScreen(page, dialog),
    isEachPartInsideDialog: boxes.every(box => isBoxWithin(box, dialogBox)),
    arePartsApart: hasNoOverlaps(boxes),
    isUnitBesideField:
      hasLevelCenters(boxes.slice(0, 2)) && isBoxLeftOf(boxes[0] ?? null, boxes[1] ?? null),
  };
}
