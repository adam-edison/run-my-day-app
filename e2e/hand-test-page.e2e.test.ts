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
const PICTURE = 'docs/design/phone/screenshots/albums-light.webp';

test('the list shows a new test by itself, and its app opens in a new tab', async ({
  page,
  context,
  handTestPage,
}, testInfo) => {
  await page.goto(handTestPage.address);
  await expect(page.getByText('Nothing waits for you.')).toBeVisible();

  handTestPage.publish(HAND_TEST);

  const waiting = page.getByRole('region', { name: 'Waiting for you' });
  const row = waiting.getByRole('link', { name: '#140 Choose a clock' });
  await expect(row).toContainText('2 test cases', { timeout: 8000 });
  await expect(row).toContainText('Its app is starting');
  handTestPage.changeApp({ state: 'ready', address: `${handTestPage.address}/page.css` });
  await expect(row).toContainText(/Steps revised today, .+ \(just now\)/, { timeout: 8000 });

  await savePullRequestScreenshot(page, testInfo, '01-test-that-waits-in-the-list');
  await row.click();
  await expect(page.getByText('Use a new browser tab.')).toBeVisible();
  await expect(page.getByText('Sign in as hand-test@example.com.')).toBeVisible();
  await expect(page.getByText('assumption', { exact: true })).toBeVisible();
  await savePullRequestScreenshot(page, testInfo, '02-test-with-its-app');
  const newTab = context.waitForEvent('page');
  await page.getByRole('link', { name: 'Open the app of #140' }).click();
  await expect(await newTab).toHaveURL(`${handTestPage.address}/page.css`);
});

test('the copy button puts the exact text on the clipboard', async ({ page, handTestPage }) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);

  await page.getByRole('button', { name: 'Copy' }).click();

  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe('## Before Friday\n\n- Send the receipt at 17:30');
});

test('results and notes stay after a reload, and show on another device', async ({
  page,
  browser,
  handTestPage,
}) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);
  const firstCase = page.getByRole('region', { name: '1. Choose a 24-hour clock' });
  const secondCase = page.getByRole('region', { name: '2. Add notes to a task' });
  const passed = firstCase.getByRole('button', { name: 'Passed' });

  await passed.click();
  await expect(page.getByRole('status')).toHaveText('1 of 2 checked');
  await passed.click();
  await expect(page.getByRole('status')).toHaveText('0 of 2 checked');
  await expect(passed).toHaveAttribute('aria-pressed', 'false');
  await secondCase.getByRole('button', { name: 'Failed' }).click();
  const saved = page.waitForResponse(response => response.request().method() === 'PUT');
  await secondCase.getByLabel('Notes').fill('The heading is too small.');
  await saved;
  await page.reload();

  await expect(secondCase.getByLabel('Notes')).toHaveValue('The heading is too small.');
  await expect(secondCase.getByRole('button', { name: 'Failed' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  const otherDevice = await browser.newContext();
  const otherPage = await otherDevice.newPage();
  await otherPage.goto(`${handTestPage.address}/#140`);
  await expect(otherPage.getByRole('status')).toHaveText('1 of 2 checked');
  await expect(otherPage.getByLabel('Notes').last()).toHaveValue('The heading is too small.');
  await otherDevice.close();
});

test('screenshots can be pasted, added, opened, and removed one by one', async ({
  page,
  handTestPage,
}, testInfo) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);
  const firstCase = page.getByRole('region', { name: '1. Choose a 24-hour clock' });
  const pictures = firstCase.getByRole('button', { name: 'Open the screenshot' });

  await firstCase.getByLabel('Notes').evaluate(async field => {
    const canvas = document.createElement('canvas');
    const picture = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
    const clipboardData = new DataTransfer();
    clipboardData.items.add(new File([picture ?? ''], 'pasted.png', { type: 'image/png' }));
    field.dispatchEvent(new ClipboardEvent('paste', { clipboardData, cancelable: true }));
  });
  await expect(pictures).toHaveCount(1);
  await firstCase.locator('input[type=file]').setInputFiles(PICTURE);
  await expect(pictures).toHaveCount(2);

  await pictures.last().evaluate(picture => picture.scrollIntoView({ block: 'center' }));
  await savePullRequestScreenshot(page, testInfo, '01-small-pictures-in-the-notes');
  await pictures.last().click();
  const viewer = page.getByRole('dialog', { name: 'Screenshot' });
  await expect(viewer).toBeVisible();
  const fullSize = viewer.getByRole('img');
  await expect.poll(() => fullSize.evaluate(image => image.clientWidth)).toBeGreaterThan(200);
  await savePullRequestScreenshot(page, testInfo, '02-picture-at-full-size');
  await viewer.getByRole('button', { name: 'Close' }).click();
  await expect(viewer).toBeHidden();

  const kept = await pictures.last().getByRole('img').getAttribute('src');
  await firstCase.getByRole('button', { name: 'Remove the screenshot' }).first().click();
  await expect(pictures).toHaveCount(1);
  await page.reload();
  await expect(pictures).toHaveCount(1);
  expect(await pictures.getByRole('img').getAttribute('src')).toBe(kept);
});

test('an open test keeps the typed notes when its steps are revised', async ({
  page,
  handTestPage,
}) => {
  handTestPage.publish(HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);
  const notes = page.getByLabel('Notes').last();
  await notes.fill('Still typing');

  const refreshed = page.waitForResponse(response => response.url().endsWith('/api/tests/140'));
  handTestPage.publish(REVISED_HAND_TEST);
  await refreshed;

  await expect(notes).toHaveValue('Still typing');
  await expect(page.getByText('Paste this text.')).toBeVisible();
});
