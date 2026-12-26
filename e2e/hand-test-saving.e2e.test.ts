import { expect, test } from './_fixtures/hand-test-page';

const HAND_TEST = [
  '## Hand test for #140: Choose a clock',
  'Preconditions: Sign in.',
  '### 1. Choose a clock',
  'Steps:',
  '1. Set the clock.',
  '',
  '   ```text',
  '   copy me',
  '   ```',
  '',
  'Expected:',
  '- It shows.',
  '### 2. Same goal',
  'Steps:',
  '1. Do it.',
  'Expected:',
  '- Done.',
  '### 3. Same goal',
  'Steps:',
  '1. Do it.',
  'Expected:',
  '- Done.',
].join('\n');

test('notes stay when the developer leaves right after typing', async ({ page, handTestPage }) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(handTestPage.address);
  await page.getByRole('link').click();
  const notes = page.getByLabel('Notes').first();

  await notes.fill('Left at once');
  await page.getByRole('link', { name: 'All hand tests' }).click();
  await page.getByRole('link').click();
  await expect(notes).toHaveValue('Left at once');

  await notes.fill('Reloaded at once');
  await page.reload();
  await expect(notes).toHaveValue('Reloaded at once');
});

test('a result from one device keeps the notes from another', async ({
  page,
  browser,
  handTestPage,
}) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);
  const phone = await browser.newPage();
  await phone.goto(`${handTestPage.address}/#140`);
  const phoneSave = phone.waitForResponse(response => response.request().method() === 'PUT');
  await phone.getByLabel('Notes').first().fill('From the phone');
  await phoneSave;

  const save = page.waitForResponse(response => response.request().method() === 'PUT');
  await page.getByRole('button', { name: 'Passed' }).first().click();
  await save;
  await page.reload();

  await expect(page.getByLabel('Notes').first()).toHaveValue('From the phone');
  await expect(page.getByRole('status')).toHaveText('1 of 3 checked');
  await phone.close();
});

test('notes typed on a page opened before its steps changed stay after a reload', async ({
  page,
  handTestPage,
}) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);
  const firstCase = page.getByRole('region', { name: /1\. Choose a clock/ });
  await expect(firstCase.getByLabel('Notes')).toBeVisible();
  handTestPage.publish(HAND_TEST.replace('### 1. Choose a clock\nSteps:\n1. ', '$&First, '));
  await firstCase.getByLabel('Notes').fill('Typed on the older page');
  await firstCase
    .locator('input[type=file]')
    .setInputFiles('docs/design/phone/screenshots/albums-light.webp');
  await expect(firstCase.getByRole('img', { name: 'Screenshot' })).toBeVisible();
  await expect.poll(() => handTestPage.listNotes()).toContain('Typed on the older page');

  await page.reload();

  await expect(page.getByText('First, ')).toBeVisible();
  await expect(firstCase.getByLabel('Notes')).toHaveValue('Typed on the older page');
  await expect(firstCase.getByRole('img', { name: 'Screenshot' })).toBeVisible();
});

test('notes sent from a page opened before its steps changed become the last notes', async ({
  page,
  handTestPage,
}) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);
  const firstCase = page.getByRole('region', { name: /1\. Choose a clock/ });
  await expect(firstCase.getByLabel('Notes')).toBeVisible();
  handTestPage.publish(HAND_TEST.replace('### 1. Choose a clock\nSteps:\n1. ', '$&First, '));
  await firstCase.getByLabel('Notes').fill('Typed on the older page');
  await page.getByRole('button', { name: 'Submit results' }).click();
  await expect(page.getByRole('status')).toHaveText('Sent to the work stream');

  await page.reload();

  await expect(page.getByText('First, ')).toBeVisible();
  await expect(firstCase.locator('.last p')).toHaveText('Typed on the older page');
  await expect(firstCase.getByLabel('Notes')).toHaveValue('');
  expect(handTestPage.listMessages()[0]).toContain('Notes: Typed on the older page');
});

test('entries made while the harness is off are saved when it answers again', async ({
  page,
  handTestPage,
}) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);
  const passed = page.getByRole('button', { name: 'Passed' }).first();
  await expect(passed).toBeVisible();
  await handTestPage.stop();
  await passed.click();
  await expect(page.getByRole('status')).toHaveText('Not saved. The harness does not answer.');
  await page.getByRole('link', { name: 'All hand tests' }).click();
  await expect(page.getByRole('alert')).toHaveText('The harness does not answer.');

  await handTestPage.start();
  await page.getByRole('link').click({ timeout: 8000 });

  await expect(page.getByRole('status')).toHaveText('1 of 3 checked');
});

test('two equal test cases keep their own results', async ({ page, handTestPage }) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);
  const failed = page.getByRole('button', { name: 'Failed' });
  const save = page.waitForResponse(response => response.request().method() === 'PUT');

  await failed.nth(2).click();
  await save;
  await page.reload();

  await expect(failed.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await expect(failed.nth(1)).toHaveAttribute('aria-pressed', 'false');
});

test('a corrected result can be sent after the first submission', async ({
  page,
  handTestPage,
}) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);

  for (const passed of await page.getByRole('button', { name: 'Passed' }).all()) {
    await passed.click();
  }

  await page.getByRole('button', { name: 'Submit results' }).click();
  await expect(page.getByRole('status')).toHaveText('Sent to the work stream');
  await page.reload();
  await page.getByRole('button', { name: /1\. Choose a clock/ }).click();
  await page.getByRole('button', { name: 'Failed' }).first().click();
  await page.getByRole('button', { name: 'Submit results' }).click();
  await expect(page.getByRole('status')).toHaveText('Sent to the work stream');

  const messages = handTestPage.listMessages();
  expect(messages).toHaveLength(2);
  expect(messages[1]).toContain('1. Choose a clock: failed');
  expect(messages[1]).toContain('2. Same goal: passed, as sent before');
});
