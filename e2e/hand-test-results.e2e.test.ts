import { expect, test } from './_fixtures/hand-test-page';
import { savePullRequestScreenshot } from './_fixtures/screenshots';

const HAND_TEST = [
  '## Hand test for #140: Choose a clock',
  'Preconditions: Sign in as hand-test@example.com.',
  '### 1. Choose a 24-hour clock',
  'Steps:',
  '1. Set the clock to 24 hours.',
  'Expected:',
  '- The due time shows "17:30".',
  '- [assumption] The time picker shows 24 hours.',
  '### 2. Add notes to a task',
  'Steps:',
  '1. Paste this text.',
  '',
  '   ```text',
  '   ## Before Friday',
  '',
  '   - Send the receipt at 17:30',
  '   ```',
  '',
  'Expected:',
  '- The notes show a heading.',
].join('\n');
const REVISED_HAND_TEST = HAND_TEST.replace('Paste this text.', 'Paste this new text.');

test('a submitted test waits again only when its steps change', async ({
  page,
  handTestPage,
}, testInfo) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);
  await page.getByRole('button', { name: 'Passed' }).first().click();
  await page.getByRole('button', { name: 'Failed' }).last().click();
  await page.getByRole('button', { name: 'Submit results' }).click();
  await expect(page.getByRole('status')).toHaveText('Sent to the work stream');
  await savePullRequestScreenshot(page, testInfo, '01-results-sent');
  const messages = handTestPage.listMessages();
  expect(messages).toHaveLength(1);
  expect(messages[0]).toContain(
    '1. Choose a 24-hour clock: passed\n2. Add notes to a task: failed\n'
  );

  handTestPage.publish(HAND_TEST);
  await page.getByRole('link', { name: 'All hand tests' }).click();
  const submitted = page.getByRole('region', { name: 'Already submitted' });
  await expect(submitted.getByRole('link')).toContainText(
    /Submitted today, .+ · 1 passed, 1 failed/
  );
  await expect(page.getByText('Nothing waits for you.')).toBeVisible();

  await savePullRequestScreenshot(page, testInfo, '02-submitted-test-in-the-list');
  handTestPage.publish(REVISED_HAND_TEST);
  const waiting = page.getByRole('region', { name: 'Waiting for you' });
  await expect(waiting.getByRole('link')).toContainText('1 of 2 test cases to test', {
    timeout: 8000,
  });
  await waiting.getByRole('link').click();
  await expect(page.getByRole('heading', { name: /2\. Add notes to a task/ })).toContainText(
    'Changed'
  );
  const closedCase = page.getByRole('button', { name: /1\. Choose a 24-hour clock/ });
  await expect(closedCase).toContainText(/Passed .+, not changed/);
  await expect(closedCase).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByText('Set the clock to 24 hours.')).toBeHidden();
  await expect(page.getByRole('status')).toHaveText('1 of 2 checked');
  await savePullRequestScreenshot(page, testInfo, '03-changed-case-to-test-again');
});

test('sent notes show above an empty notes box when their test case comes back', async ({
  page,
  handTestPage,
}, testInfo) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);
  const changedCase = page.getByRole('region', { name: '2. Add notes to a task' });
  await changedCase.getByRole('button', { name: 'Failed' }).click();
  await changedCase.getByLabel('Notes').fill('The heading is missing.\nThe list is right.');
  await changedCase
    .locator('input[type=file]')
    .setInputFiles('docs/design/phone/screenshots/albums-light.webp');
  await expect(changedCase.getByRole('img', { name: 'Screenshot' })).toBeVisible();
  await page.getByRole('button', { name: 'Submit results' }).click();
  await expect(page.getByRole('status')).toHaveText('Sent to the work stream');

  handTestPage.publish(REVISED_HAND_TEST);
  await page.reload();

  await expect(changedCase.getByRole('heading', { name: 'Your last notes' })).toBeVisible();
  await expect(changedCase.locator('.last p')).toHaveText(
    'The heading is missing.\nThe list is right.'
  );
  await expect(changedCase.getByLabel('Notes')).toHaveValue('');
  await expect(changedCase.getByRole('button', { name: 'Remove the screenshot' })).toHaveCount(0);
  await changedCase.getByLabel('Notes').scrollIntoViewIfNeeded();
  await savePullRequestScreenshot(page, testInfo, '01-last-notes-above-an-empty-notes-box');
  await changedCase.getByRole('button', { name: 'Open the screenshot' }).click();
  await expect(page.getByRole('dialog').getByRole('img')).toBeVisible();
  await page.keyboard.press('Escape');
  await changedCase.getByRole('button', { name: 'Passed' }).click();
  await expect(page.getByRole('status')).toHaveText('1 of 2 checked');
  await page.getByRole('button', { name: 'Submit results' }).click();
  await expect(page.getByRole('status')).toHaveText('Sent to the work stream');
  expect(handTestPage.listMessages()[1]).toContain(
    '1. Choose a 24-hour clock: not checked\n2. Add notes to a task: passed\n\n'
  );
});

test('nothing is lost when the harness does not answer', async ({ page, handTestPage }) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);
  await page.getByRole('button', { name: 'Passed' }).first().click();
  await expect(page.getByRole('status')).toHaveText('1 of 2 checked');
  await handTestPage.stop();
  await page.getByLabel('Notes').last().fill('Written while the harness was off');

  await page.getByRole('button', { name: 'Submit results' }).click();

  await expect(page.getByRole('status')).toHaveText('Not sent. The harness does not answer.');
  await expect(page.getByLabel('Notes').last()).toHaveValue('Written while the harness was off');
  await handTestPage.start();
  await page.getByRole('button', { name: 'Submit results' }).click();
  await expect(page.getByRole('status')).toHaveText('Sent to the work stream');
  expect(handTestPage.listMessages()[0]).toContain('Notes: Written while the harness was off');
});
