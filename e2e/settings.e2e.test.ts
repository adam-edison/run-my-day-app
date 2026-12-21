import { chooseFromAccountMenu, fillNewAccount, fillSignIn } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ timezoneId: 'America/New_York' });

test.describe('day and time settings', () => {
  test('changes "day starts at" from 04:00 to 06:00 and finds 06:00 after reloading', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'settings@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await chooseFromAccountMenu(page, 'Settings');

    const dayStartsAt = page.getByRole('button', { name: 'Day starts at' });

    await expect(dayStartsAt).toHaveText('04:00');
    await expect(page.getByRole('button', { name: 'Time zone' })).toHaveText(
      /^Automatic: \(GMT-[45]\) Eastern Time - New York City$/
    );

    await dayStartsAt.click();
    await page.getByRole('radio', { name: '06:00', exact: true }).click();

    await expect(dayStartsAt).toHaveText('06:00');
    await expect(page.getByText('Saving…')).toHaveCount(0);

    await page.reload();

    await expect(dayStartsAt).toHaveText('06:00');
  });

  test('chooses Kolkata by typing "mumba" in the time zone search, and finds it after reloading', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'search-time-zone@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await chooseFromAccountMenu(page, 'Settings');

    const timeZone = page.getByRole('button', { name: 'Time zone' });
    await timeZone.click();
    await page.getByRole('textbox', { name: 'Search time zones' }).fill('mumba');

    const kolkata = page.getByRole('radio', { name: '(GMT+5:30) India Time - Mumbai' });
    await expect(page.getByRole('radio')).toHaveCount(1);
    await kolkata.click();

    await expect(timeZone).toHaveText('(GMT+5:30) India Time - Mumbai');
    await expect(page.getByText('Saving…')).toHaveCount(0);

    await page.reload();

    await expect(timeZone).toHaveText('(GMT+5:30) India Time - Mumbai');
  });

  test('follows a device in Los Angeles when the time zone is Automatic', async ({
    page,
    browser,
    baseURL,
  }) => {
    const account = {
      name: 'Ada',
      email: 'travel@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await chooseFromAccountMenu(page, 'Settings');
    await page.getByRole('button', { name: 'Day starts at' }).click();
    await page.getByRole('radio', { name: '06:00', exact: true }).click();
    await expect(page.getByText('Saving…')).toHaveCount(0);

    const losAngeles = await browser.newContext({
      baseURL,
      timezoneId: 'America/Los_Angeles',
    });
    const phone = await losAngeles.newPage();
    await phone.goto('/sign-in');
    await fillSignIn(phone, account);
    await phone.getByRole('button', { name: 'Sign in' }).click();
    await chooseFromAccountMenu(phone, 'Settings');

    await expect(phone.getByRole('button', { name: 'Time zone' })).toHaveText(
      /^Automatic: \(GMT-[78]\) Pacific Time - Los Angeles$/
    );
    await expect(phone.getByRole('button', { name: 'Day starts at' })).toHaveText('06:00');

    await losAngeles.close();
  });
});
