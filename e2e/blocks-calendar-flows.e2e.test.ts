import {
  blocksCalendarDialog,
  calendarCard,
  calendarTest,
  openSettingsAsNewUser,
  readAheadDialog,
  readCalendarCardLayout,
  readCalendarDialogLayout,
  readReadAheadDialogLayout,
} from './_fixtures/calendar';
import { expect } from './_fixtures/test-with-server';

const CARD_FITS = {
  isPageInsideScreenWidth: true,
  isHeadingOnScreen: true,
  isEachPartInsideCard: true,
  arePartsStacked: true,
  arePartsApart: true,
  isEachButtonOnOneLine: true,
};
const DIALOG_FITS = {
  isDialogOnScreen: true,
  isListInsideDialog: true,
  isCancelOnScreen: true,
  isLastCalendarReachable: true,
  isLastNameWhole: true,
};
const READ_AHEAD_DIALOG_FITS = {
  isDialogOnScreen: true,
  isEachPartInsideDialog: true,
  arePartsApart: true,
  isUnitBesideField: true,
};

calendarTest.describe('Blocks calendar flows with a fake Google service', () => {
  calendarTest(
    'keeps the choice when the server fails, and asks to connect again when Google refuses',
    async ({ page, google }) => {
      google.calendarList.calendars = [
        { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
        { id: 'workouts-id', summary: 'Workouts' },
      ];
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'blocks-calendar-refusals@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      const dialog = blocksCalendarDialog(page);
      await card.getByRole('button', { name: 'Connect Google Calendar' }).click();
      const emptyField = card.getByRole('button', { name: 'Blocks calendar, Choose a calendar' });

      await page.route('**/rpc/calendar/chooseBlocksCalendar', route =>
        route.fulfill({ status: 500 })
      );
      await emptyField.click();
      await dialog.getByRole('radio', { name: 'Workouts' }).click();

      await expect(card).toContainText('Your blocks calendar was not saved. Try again.');
      await expect(emptyField).toBeVisible();

      await page.unroute('**/rpc/calendar/chooseBlocksCalendar');
      await page.reload();

      await expect(emptyField).toBeVisible();

      await emptyField.click();
      google.rejectIssuedRefreshTokens();
      await dialog.getByRole('radio', { name: 'Workouts' }).click();

      await expect(card).toContainText(
        'Google no longer accepts the connection. Connect Google Calendar again.'
      );
    }
  );

  calendarTest(
    'chooses a blocks calendar with the keyboard alone and with touch',
    async ({ page, browser, baseURL, google }) => {
      google.calendarList.calendars = [
        { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
        { id: 'workouts-id', summary: 'Workouts' },
      ];
      await openSettingsAsNewUser(page, {
        name: 'Ada',
        email: 'blocks-calendar-keyboard@example.com',
        password: 'a-long-test-password',
      });
      const card = calendarCard(page);
      await card.getByRole('button', { name: 'Connect Google Calendar' }).click();

      await card.getByRole('button', { name: 'Blocks calendar, Choose a calendar' }).focus();
      await page.keyboard.press('Enter');
      await expect(blocksCalendarDialog(page)).toBeVisible();
      await blocksCalendarDialog(page).getByRole('radio', { name: 'Workouts' }).focus();
      await page.keyboard.press('Enter');

      await expect(card.getByRole('button', { name: 'Blocks calendar, Workouts' })).toBeVisible();

      const touchContext = await browser.newContext({ baseURL, hasTouch: true });
      const touchPage = await touchContext.newPage();
      await openSettingsAsNewUser(touchPage, {
        name: 'Bo',
        email: 'blocks-calendar-touch@example.com',
        password: 'a-long-test-password',
      });
      const touchCard = calendarCard(touchPage);
      await touchCard.getByRole('button', { name: 'Connect Google Calendar' }).tap();
      await touchCard.getByRole('button', { name: 'Blocks calendar, Choose a calendar' }).tap();
      await blocksCalendarDialog(touchPage).getByRole('radio', { name: 'Workouts' }).tap();

      await expect(
        touchCard.getByRole('button', { name: 'Blocks calendar, Workouts' })
      ).toBeVisible();
      await touchContext.close();
    }
  );

  calendarTest('fits the Calendar card and its dialogs on a phone', async ({ page, google }) => {
    const longName = 'Morning workouts, errands, and deep work blocks for the whole family plan';
    google.calendarList.calendars = [
      { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
      ...Array.from({ length: 30 }, (_, index) => ({
        id: `calendar-${index}`,
        summary: `${longName} ${String(index).padStart(2, '0')}`,
      })),
    ];
    await openSettingsAsNewUser(page, {
      name: 'Ada',
      email: 'blocks-calendar-fit@example.com',
      password: 'a-long-test-password',
    });
    const card = calendarCard(page);
    await card.getByRole('button', { name: 'Connect Google Calendar' }).click();
    const emptyField = card.getByRole('button', { name: 'Blocks calendar, Choose a calendar' });
    await expect(emptyField).toBeVisible();

    await expect.poll(() => readCalendarCardLayout(page)).toEqual(CARD_FITS);

    await emptyField.click();
    await blocksCalendarDialog(page)
      .getByRole('radio', { name: `${longName} 29` })
      .click();
    await expect(
      card.getByRole('button', { name: `Blocks calendar, ${longName} 29` })
    ).toBeVisible();

    await expect.poll(() => readCalendarCardLayout(page)).toEqual(CARD_FITS);

    await card.getByRole('button', { name: 'Read ahead, 2 days' }).click();
    const readAhead = readAheadDialog(page);
    await expect(readAhead.getByLabel('Number of days')).toHaveValue('2');
    expect(await readReadAheadDialogLayout(page)).toEqual(READ_AHEAD_DIALOG_FITS);

    await readAhead.getByLabel('Number of days').fill('91');
    await readAhead.getByRole('button', { name: 'Save' }).click();
    await expect(readAhead).toContainText('Use a number from 2 to 90.');
    expect(await readReadAheadDialogLayout(page)).toEqual(READ_AHEAD_DIALOG_FITS);

    google.calendarList.calendars = google.calendarList.calendars.filter(
      calendar => calendar.id !== 'calendar-29'
    );
    await page.reload();
    await expect(card).toContainText('is no longer in your Google calendars');

    await expect.poll(() => readCalendarCardLayout(page)).toEqual(CARD_FITS);
    await emptyField.click();
    await expect.poll(() => readCalendarDialogLayout(page)).toEqual(DIALOG_FITS);
  });
});
