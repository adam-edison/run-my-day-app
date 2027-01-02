import { chooseFromAccountMenu, fillNewAccount, fillSignIn } from './_fixtures/account';
import { checkBlockRun, checkEmptyOverbooked, checkSchedulePage } from './_fixtures/block-layout';
import { readBox } from './_fixtures/boxes';
import { blocksCalendarsSheet, calendarTest, readAheadDialog } from './_fixtures/calendar';
import { checkInvitationCode } from './_fixtures/invitation-layout';
import { checkLabelPages } from './_fixtures/label-layout';
import { waitForRequestsLeft } from './_fixtures/request-limit';
import { checkScreen } from './_fixtures/screen-fit';
import { expect } from './_fixtures/test-with-server';

calendarTest.use({ timezoneId: 'Etc/GMT+11' });

calendarTest(
  'nothing on the account pages, on the Settings pages, in their menus and dialogs, ' +
    'in the run of a calendar block, or in Schedule is cut off, overlaps, or lies under a bar',
  async ({ page, google }) => {
    calendarTest.setTimeout(210_000);
    const account = {
      name: 'Ada',
      email: 'settings-layout@example.com',
      password: 'a-long-test-password',
    };
    const longName = 'Morning workouts, errands, and deep work blocks for the whole family plan';
    const newAccount = page.getByRole('form', { name: 'Create an account' });
    const calendarLink = page.getByRole('link', { name: /^Calendar/ });
    const signIn = page.getByRole('form', { name: 'Sign in' });
    const connect = page.getByRole('button', { name: 'Connect Google Calendar' });
    const emptyField = page.getByRole('button', { name: 'Blocks calendars, Choose calendars' });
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
      await expect(
        newAccount.getByText(/^(Very weak|Weak|Fair|Strong|Very strong)$/)
      ).toBeVisible();
      expect(await readBox(password)).toEqual(emptyField);
    });

    await checkInvitationCode(page, account);

    await checkScreen(page, 'the account menu', async () => {
      await page.goto('/create-account');
      await fillNewAccount(page, account);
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

    await checkScreen(page, 'the Settings page', async () => {
      await fillSignIn(page, account);
      await signIn.getByRole('button', { name: 'Sign in', exact: true }).click();
      await chooseFromAccountMenu(page, 'Settings');
      await expect(calendarLink).toContainText('Not connected');
      await expect(page.getByText('Day starts at 04:00')).toBeVisible();
      expect((await readBox(calendarLink)).height).toBeGreaterThanOrEqual(44);
    });

    await checkScreen(page, 'the Display page', async () => {
      await page.getByRole('link', { name: /^Display/ }).click();
      const dark = page.getByRole('button', { name: 'Dark', exact: true });
      expect((await readBox(dark)).height).toBe(44);
    });

    await checkScreen(page, 'the Announcements page after a failed download', async () => {
      await page.goto('/settings/announcements');
      await expect(page.getByText('Could not download')).toBeVisible();
      const again = page.getByRole('button', { name: 'Download the voice again' });
      expect((await readBox(again)).height).toBeGreaterThanOrEqual(44);
      const freeTime = page.getByRole('switch', { name: 'When free time starts' });
      await expect(freeTime).toBeChecked();
      const volume = page.getByRole('slider', { name: 'Volume of the default sound' });
      expect((await readBox(volume)).height).toBeGreaterThanOrEqual(44);
      const voice = page.getByRole('slider', { name: 'Voice volume' });
      await expect(voice).toBeInViewport({ ratio: 1 });
      expect((await readBox(voice)).height).toBeGreaterThanOrEqual(44);
      const playVoice = page.getByRole('button', { name: 'Play the voice' });
      expect((await readBox(playVoice)).height).toBeGreaterThanOrEqual(44);
      const play = page.getByRole('button', { name: 'Play Magic' });
      expect((await readBox(play)).height).toBeGreaterThanOrEqual(44);
    });

    await checkScreen(page, 'the space limit with an error', async () => {
      await page.getByRole('button', { name: 'Space limit, 600 MB' }).click();
      const dialog = page.getByRole('dialog', { name: 'Space limit' });
      await dialog.getByRole('textbox', { name: 'Space limit' }).fill('99999');
      await dialog.getByRole('button', { name: 'Save' }).click();
      await expect(dialog.getByText(/^Use steps of 100 MB, from 400 MB/)).toBeVisible();
      const more = dialog.getByRole('button', { name: '100 MB more' });
      expect((await readBox(more)).height).toBeGreaterThanOrEqual(44);
    });
    await page.keyboard.press('Escape');

    await checkLabelPages(page);

    await checkScreen(page, 'the choice of the first day of the week', async () => {
      await page.goto('/settings/day-and-time');
      await page.getByRole('button', { name: /^First day of the week, / }).click();
      await expect(page.getByRole('menu', { name: 'First day of the week' })).toBeVisible();
    });
    await page.keyboard.press('Escape');

    await checkScreen(page, 'the list of time zones', async () => {
      await page.getByRole('button', { name: 'Time zone' }).click();
      await expect(page.getByRole('radio').first()).toHaveText(
        "Automatic: this device's time zone, Etc/GMT+11, is not in the list"
      );
    });

    await checkScreen(page, 'the Day and time page with a long time zone', async () => {
      const zones = await page.getByRole('radio').allTextContents();
      const longest = zones.slice(1).reduce((a, b) => (b.length > a.length ? b : a));
      await page.getByRole('radio', { name: longest, exact: true }).click();
      await expect(page.getByRole('button', { name: `Time zone, ${longest}` })).toBeVisible();
      await expect(page.getByText('Saving…')).toBeHidden();
      const icon = page.getByRole('button', { name: /^Time zone, / }).locator('svg');
      expect((await readBox(icon.first())).width).toBe(16);
    });

    await checkScreen(page, 'the Calendar page without a calendar', async () => {
      await page.getByRole('button', { name: 'Back' }).click();
      await calendarLink.click();
      await expect(page.getByText('Google Calendar is not connected.')).toBeVisible();
    });

    await checkScreen(page, 'the Calendar page after a permission is refused', async () => {
      google.consentAnswer = 'calendarListOnly';
      await connect.click();
      await expect(page.getByRole('alert')).toContainText('a permission was not allowed');
    });

    await checkScreen(page, 'the Calendar page when Google refuses the server', async () => {
      google.consentAnswer = 'allow';
      google.refusedClientError = 'invalid_client';
      await connect.click();
      await expect(page.getByRole('alert')).toContainText('Check GOOGLE_CLIENT_ID');
    });

    await checkScreen(page, 'the list of 31 calendars', async () => {
      google.refusedClientError = null;
      await connect.click();
      await emptyField.click();
      await expect(blocksCalendarsSheet(page).getByRole('checkbox')).toHaveCount(31);
    });

    await checkScreen(page, 'the Calendar page with a long calendar name', async () => {
      await blocksCalendarsSheet(page)
        .getByRole('checkbox', { name: `${longName} 29` })
        .click();
      await page.keyboard.press('Escape');
      await expect(
        page.getByRole('button', { name: `Blocks calendars, ${longName} 29` })
      ).toBeVisible();
    });

    await checkEmptyOverbooked(page);
    await checkBlockRun(page, { google, longName });
    await waitForRequestsLeft(page, 110);
    await checkSchedulePage(page, { google, longName });
    await waitForRequestsLeft(page, 110);

    await checkScreen(page, 'the window for days to read ahead, with an error', async () => {
      await page.goto('/settings/calendar');
      await page.getByRole('button', { name: 'Read ahead, 2 days' }).click();
      await readAheadDialog(page).getByLabel('Number of days').fill('91');
      await readAheadDialog(page).getByRole('button', { name: 'Save' }).click();
      await expect(readAheadDialog(page)).toContainText('Use a number from 2 to 90.');
    });

    await checkScreen(page, 'the Calendar page after its calendar is gone', async () => {
      google.calendarList.calendars = google.calendarList.calendars.slice(0, 5);
      await page.reload();
      await expect(page.getByRole('alert')).toContainText('is no longer in your Google calendars');
    });

    await checkScreen(page, 'the Calendar page after Google ends the access', async () => {
      google.rejectIssuedRefreshTokens();
      await page.reload();
      await expect(page.getByText('Reconnect needed')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Connect', exact: true })).toBeVisible();
    });

    await checkScreen(page, 'the Settings page after Google ends the access', async () => {
      await page.getByRole('button', { name: 'Back' }).click();
      await expect(calendarLink).toContainText('Reconnect needed');
    });
  }
);
