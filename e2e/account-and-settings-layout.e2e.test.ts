import { chooseFromAccountMenu, fillNewAccount, fillSignIn } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import {
  blocksCalendarDialog,
  calendarCard,
  calendarTest,
  readAheadDialog,
} from './_fixtures/calendar';
import { chooseLongestPause, openMediaButtonMenu } from './_fixtures/media-buttons';
import { checkScreen } from './_fixtures/screen-fit';
import { expect } from './_fixtures/test-with-server';

calendarTest.use({ timezoneId: 'Etc/GMT+11' });

calendarTest(
  'nothing on the account pages, on the Settings page, or ' +
    'in their dialogs is cut off, overlaps, or lies under a bar',
  async ({ page, google }) => {
    calendarTest.setTimeout(60_000);
    const account = {
      name: 'Ada',
      email: 'settings-layout@example.com',
      password: 'a-long-test-password',
    };
    const longName = 'Morning workouts, errands, and deep work blocks for the whole family plan';
    const newAccount = page.getByRole('form', { name: 'Create an account' });
    const signIn = page.getByRole('form', { name: 'Sign in' });
    const card = calendarCard(page);
    const connect = card.getByRole('button', { name: 'Connect Google Calendar' });
    const emptyField = card.getByRole('button', { name: 'Blocks calendar, Choose a calendar' });
    google.calendarList.calendars = [
      { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
      ...Array.from({ length: 30 }, (_, index) => ({
        id: `calendar-${index}`,
        summary: `${longName} ${index}`,
      })),
    ];

    await checkScreen(page, 'the form for a new account', async () => {
      await page.goto('/create-account');
      const password = newAccount.getByLabel('Password', { exact: true });
      const emptyField = await readBox(password);
      await fillNewAccount(page, account);
      await expect(newAccount.getByText(/^Strength: /)).toBeVisible();
      expect(await readBox(password)).toEqual(emptyField);
    });

    await checkScreen(page, 'the account menu', async () => {
      await newAccount.getByRole('button', { name: 'Create account' }).click();
      await page.getByRole('button', { name: 'Account', exact: true }).click();
      await expect(page.getByRole('menu', { name: 'Account' })).toBeVisible();
    });
    await page.keyboard.press('Escape');

    await checkScreen(page, 'the form for a new account with a refused email', async () => {
      await chooseFromAccountMenu(page, 'Sign out');
      await expect(signIn).toBeVisible();
      await page.goto('/create-account');
      await fillNewAccount(page, account);
      await newAccount.getByRole('button', { name: 'Create account' }).click();
      await expect(newAccount.getByRole('alert')).toBeVisible();
    });

    await checkScreen(page, 'the sign-in form with a refused password', async () => {
      await page.goto('/sign-in');
      await fillSignIn(page, { ...account, password: 'a-wrong-password' });
      await signIn.getByRole('button', { name: 'Sign in', exact: true }).click();
      await expect(signIn.getByRole('alert')).toBeVisible();
    });

    await checkScreen(page, 'the Settings page without a calendar', async () => {
      await fillSignIn(page, account);
      await signIn.getByRole('button', { name: 'Sign in', exact: true }).click();
      await chooseFromAccountMenu(page, 'Settings');
      await expect(card).toContainText('Google Calendar is not connected.');
    });

    await checkScreen(page, 'the choice of the first day of the week', async () => {
      await page.getByRole('button', { name: /^First day of the week, / }).click();
      await expect(page.getByRole('dialog', { name: 'First day of the week' })).toBeVisible();
    });
    await page.getByRole('button', { name: 'Cancel' }).click();

    await checkScreen(page, 'the list of time zones', async () => {
      await page.getByRole('button', { name: 'Time zone' }).click();
      await expect(page.getByRole('radio').first()).toHaveText(
        "Automatic: this device's time zone, Etc/GMT+11, is not in the list"
      );
    });
    await page.keyboard.press('Escape');

    await checkScreen(page, 'the media buttons with their first actions', async () => {
      await page.getByRole('link', { name: 'Media buttons' }).click();
      const rewind = page.getByRole('button', { name: 'Rewind, Do nothing' });
      const label = rewind.getByText('Rewind', { exact: true });
      await expect(label).toBeVisible();
      expect(await readBox(rewind)).toMatchObject({ x: 0, width: 393 });
      expect((await readBox(label)).x).toBe(15);
    });

    await checkScreen(page, 'the actions of the first media button', async () => {
      await openMediaButtonMenu(page, 'Play/pause');
    });
    await page.keyboard.press('Escape');

    await checkScreen(page, 'the actions of the last media button', async () => {
      await openMediaButtonMenu(page, 'Rewind');
    });

    await checkScreen(page, 'the window for the length of an action, with an error', async () => {
      await page.getByRole('menuitem', { name: 'Pause for a set time' }).click();
      const dialog = page.getByRole('dialog', { name: 'Pause for a set time' });
      await dialog.getByRole('button', { name: 'Choose' }).click();
      await expect(dialog.getByRole('alert')).toBeVisible();
    });
    await page.keyboard.press('Escape');

    await checkScreen(page, 'the media buttons with the longest action in every row', async () => {
      for (const button of [
        'Play/pause',
        'Next track',
        'Previous track',
        'Fast forward',
        'Rewind',
      ]) {
        await chooseLongestPause(page, button);
      }
    });
    await page.getByRole('button', { name: 'Back', exact: true }).click();

    await checkScreen(page, 'the Calendar card after a permission is refused', async () => {
      google.consentAnswer = 'calendarListOnly';
      await connect.click();
      await expect(card.getByRole('alert')).toContainText('a permission was not allowed');
    });

    await checkScreen(page, 'the Calendar card when Google refuses the server', async () => {
      google.consentAnswer = 'allow';
      google.refusedClientError = 'invalid_client';
      await connect.click();
      await expect(card.getByRole('alert')).toContainText('Check GOOGLE_CLIENT_ID');
    });

    await checkScreen(page, 'the list of 31 calendars', async () => {
      google.refusedClientError = null;
      await connect.click();
      await emptyField.click();
      await expect(blocksCalendarDialog(page).getByRole('radio')).toHaveCount(31);
    });

    await checkScreen(page, 'the Calendar card with a long calendar name', async () => {
      await blocksCalendarDialog(page)
        .getByRole('radio', { name: `${longName} 29` })
        .click();
      await expect(
        card.getByRole('button', { name: `Blocks calendar, ${longName} 29` })
      ).toBeVisible();
    });

    await checkScreen(page, 'the window for days to read ahead, with an error', async () => {
      await card.getByRole('button', { name: 'Read ahead, 2 days' }).click();
      await readAheadDialog(page).getByLabel('Number of days').fill('91');
      await readAheadDialog(page).getByRole('button', { name: 'Save' }).click();
      await expect(readAheadDialog(page)).toContainText('Use a number from 2 to 90.');
    });

    await checkScreen(page, 'the Calendar card after its calendar is gone', async () => {
      google.calendarList.calendars = google.calendarList.calendars.slice(0, 5);
      await page.reload();
      await expect(card).toContainText('is no longer in your Google calendars');
    });
  }
);
