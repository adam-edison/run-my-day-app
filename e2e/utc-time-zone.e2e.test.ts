import { chooseFromAccountMenu, createAccount, fillSignIn } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';
import { readTimeZoneListLayout } from './_fixtures/time-zone-layout';

const utcLabel = '(GMT+0) Coordinated Universal Time';

const automaticUtcLabel = `Automatic: ${utcLabel}`;

const unlistedDeviceLabel = "Automatic: this device's time zone, Etc/GMT+11, is not in the list";

test.use({ viewport: { width: 393, height: 659 } });

const fittingLayout = {
  isDialogInsideScreen: true,
  areChoicesInsideDialog: true,
  isPageInsideScreenWidth: true,
  choiceLineCounts: [1],
  fieldLineCount: 1,
};

test.describe('UTC time zone', () => {
  test.use({ timezoneId: 'Etc/UTC' });

  test('stores UTC for a UTC device, keeps it under a grey Automatic row on a device at Etc/GMT+11, offers Automatic again once that device reports UTC, and saves a chosen UTC', async ({
    page,
    browser,
    baseURL,
  }) => {
    const email = 'utc-device@example.com';
    const timeZone = page.getByRole('button', { name: 'Time zone' });
    const search = page.getByRole('textbox', { name: 'Search time zones' });

    await createAccount(page, email);
    await chooseFromAccountMenu(page, 'Settings');

    await expect(timeZone).toHaveText(automaticUtcLabel);

    await timeZone.click();
    await search.fill('coordinated');

    await expect(page.getByRole('radio')).toHaveText([automaticUtcLabel, utcLabel]);

    await search.fill('utc');

    await expect(page.getByRole('radio').first()).toHaveText(automaticUtcLabel);
    await expect(page.getByRole('radio').nth(1)).toHaveText(utcLabel);
    expect(await readTimeZoneListLayout(page, utcLabel)).toEqual(fittingLayout);

    await page.setViewportSize({ width: 1280, height: 800 });

    expect(await readTimeZoneListLayout(page, utcLabel)).toEqual(fittingLayout);

    await page.setViewportSize({ width: 393, height: 659 });
    await page.getByRole('button', { name: 'Cancel' }).click();

    const elsewhere = await browser.newContext({
      baseURL,
      timezoneId: 'Etc/GMT+11',
      viewport: { width: 393, height: 659 },
    });
    const phone = await elsewhere.newPage();
    await phone.goto('/sign-in');
    await fillSignIn(phone, { name: 'Ada', email, password: 'a-long-test-password' });
    await phone.getByRole('button', { name: 'Sign in' }).click();
    await chooseFromAccountMenu(phone, 'Settings');
    const phoneTimeZone = phone.getByRole('button', { name: 'Time zone' });

    await expect(phoneTimeZone).toHaveText(utcLabel);

    await phoneTimeZone.click();

    const greyRow = phone.getByRole('radio', { name: unlistedDeviceLabel });

    await expect(phone.getByRole('radio').first()).toHaveText(unlistedDeviceLabel);
    await expect(greyRow).toBeDisabled();
    await expect(phone.getByRole('radio', { name: utcLabel })).toBeChecked();
    expect(await readTimeZoneListLayout(phone, unlistedDeviceLabel)).toEqual({
      ...fittingLayout,
      choiceLineCounts: [2, 1],
    });

    await phone.setViewportSize({ width: 1280, height: 800 });

    expect(await readTimeZoneListLayout(phone, unlistedDeviceLabel)).toEqual(fittingLayout);

    await phone.getByRole('button', { name: 'Cancel' }).click();
    const phoneDevTools = await elsewhere.newCDPSession(phone);
    await phoneDevTools.send('Emulation.setTimezoneOverride', { timezoneId: 'Etc/UTC' });
    await phone.reload();
    await phoneTimeZone.click();

    await expect(phone.getByRole('radio').first()).toHaveText(automaticUtcLabel);
    await expect(phone.getByRole('radio', { name: automaticUtcLabel })).toBeChecked();
    await expect(phone.getByRole('radio', { name: unlistedDeviceLabel })).toHaveCount(0);

    await elsewhere.close();

    await timeZone.click();
    await search.fill('coordinated');
    await page.getByRole('radio', { name: utcLabel, exact: true }).click();

    await expect(timeZone).toHaveText(utcLabel);
    await expect(page.getByText('Saving…')).toHaveCount(0);

    await page.reload();

    await expect(timeZone).toHaveText(utcLabel);
  });
});

test.describe('time zone labels', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('keeps the field and every row of the whole list on one line on a phone and a desktop', async ({
    page,
  }) => {
    const newYorkLabel = 'Automatic: (GMT-5) Eastern Time - New York City';
    const timeZone = page.getByRole('button', { name: 'Time zone' });

    await createAccount(page, 'one-line-time-zones@example.com');
    await chooseFromAccountMenu(page, 'Settings');
    await timeZone.click();

    await expect(page.getByRole('radio').first()).toHaveText(newYorkLabel);
    await expect(page.getByRole('radio', { name: newYorkLabel })).toBeChecked();
    expect(await readTimeZoneListLayout(page, newYorkLabel)).toEqual(fittingLayout);

    await page.setViewportSize({ width: 1280, height: 800 });

    expect(await readTimeZoneListLayout(page, newYorkLabel)).toEqual(fittingLayout);
  });
});

test.describe('device time zone outside the list', () => {
  test.use({ timezoneId: 'Etc/GMT+11' });

  test('shows the task list and asks for a time zone on a device at Etc/GMT+11', async ({
    page,
  }) => {
    await createAccount(page, 'gmt-plus-eleven@example.com');
    await page.getByLabel('Task title').fill('Pay rent');
    await page.getByLabel('Task title').press('Enter');

    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toBeVisible();

    await chooseFromAccountMenu(page, 'Settings');

    await expect(page.getByRole('button', { name: 'Time zone' })).toHaveText('Choose a time zone');
  });
});
