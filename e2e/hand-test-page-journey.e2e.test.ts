import { hasSubmitBarInside, readHandTestPageLayout } from './_fixtures/hand-test-layout';
import { expect, pasteScreenshot, test } from './_fixtures/hand-test-page';

const LONG_WORD = 'https://example.com/a-very-long-address-that-has-no-space-to-wrap-at-all-in-it';
const HAND_TEST = [
  `## Hand test for #140: Choose a 12-hour or 24-hour clock, with every date format ${LONG_WORD}`,
  'Setup:',
  '1. Sign in.',
  `2. Keep this address at hand: ${LONG_WORD}`,
  '### 1. Choose a clock',
  'Steps:',
  `1. Open ${LONG_WORD}`,
  '',
  '   ```text',
  `   ${LONG_WORD} ${LONG_WORD}`,
  '   ```',
  '',
  'Expected:',
  `- [assumption] The page shows ${LONG_WORD}`,
  '### 2. Add notes to a task',
  'Steps:',
  '1. Type a note.',
  'Expected:',
  '- The notes show a heading.',
].join('\n');
const REVISED_HAND_TEST = HAND_TEST.replace('1. Open', '1. Show');
const PICTURE = 'docs/design/phone/screenshots/albums-light.webp';
const WHOLE = {
  isPageInsideScreenWidth: true,
  cutOffTexts: [],
  overlappingRows: 0,
  isCopyButtonApart: true,
};

test('the hand test page fits a phone, keeps results, notes, and screenshots while the harness is off, and sends them', async ({
  page,
  context,
  handTestPage,
}) => {
  const status = page.getByRole('status');
  const firstCase = page.getByRole('region', { name: '1. Choose a clock' });
  const secondCase = page.getByRole('region', { name: '2. Add notes to a task' });
  const firstNotes = firstCase.getByLabel('Notes');
  const pictures = firstCase.getByRole('button', { name: 'Open the screenshot' });
  const submit = page.getByRole('button', { name: 'Submit results' });

  await test.step('the list shows a new test by itself, and waits once its app is ready', async () => {
    await page.goto(handTestPage.address);
    await expect(page.getByText('Nothing waits for you.')).toBeVisible();
    handTestPage.publish(HAND_TEST);
    const unready = page.getByRole('region', { name: 'Working' }).getByRole('link').first();
    await expect(unready).toContainText('Its app is starting', { timeout: 8000 });
    handTestPage.changeApp({ state: 'ready', address: `${handTestPage.address}/page.css` });
    const row = page.getByRole('region', { name: 'Waiting for you' }).getByRole('link').first();
    await expect(row).toContainText('2 test cases', { timeout: 8000 });
    expect(await readHandTestPageLayout(page)).toEqual(WHOLE);
    await row.click();
  });

  await test.step('the setup is the first steps of the first test case', async () => {
    await expect(firstCase.getByRole('list').first().getByRole('listitem')).toContainText([
      'Open the app in a new browser tab.',
      'Sign in.',
      'Keep this address at hand',
      'Open https://example.com',
    ]);
  });

  await test.step('the app of the test opens in a new tab', async () => {
    const newTab = context.waitForEvent('page');
    await page.getByRole('link', { name: 'Open the app of #140' }).click({ timeout: 8000 });
    const appTab = await newTab;
    await expect(appTab).toHaveURL(`${handTestPage.address}/page.css`);
    await appTab.close();
  });

  await test.step('the copy button puts the exact text on the clipboard', async () => {
    await page.getByRole('button', { name: 'Copy' }).click();
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toBe(`${LONG_WORD} ${LONG_WORD}`);
  });

  await test.step('notes stay when the page is left or reloaded right after typing', async () => {
    await firstNotes.fill('Left at once');
    await page.getByRole('link', { name: 'All hand tests' }).click();
    await page.getByRole('link', { name: 'Test steps of #140' }).click();
    await expect(firstNotes).toHaveValue('Left at once');
    await firstNotes.fill(`${LONG_WORD}\n${LONG_WORD} ${LONG_WORD}`);
    await page.reload();
    await expect(firstNotes).toHaveValue(`${LONG_WORD}\n${LONG_WORD} ${LONG_WORD}`);
  });

  await test.step('screenshots can be pasted, added, opened, and removed', async () => {
    await pasteScreenshot(firstNotes);
    await expect(pictures).toHaveCount(1);
    const files = Array.from({ length: 10 }, () => PICTURE);
    await firstCase.locator('input[type=file]').setInputFiles(files);
    await expect(pictures).toHaveCount(11);
    const viewer = page.getByRole('dialog', { name: 'Screenshot' });
    await pictures.last().click();
    await expect
      .poll(() => viewer.getByRole('img').evaluate(image => image.clientWidth))
      .toBeGreaterThan(200);
    await viewer.getByRole('button', { name: 'Close' }).click();
    await expect(viewer).toBeHidden();
    await firstCase.getByRole('button', { name: 'Remove the screenshot' }).first().click();
    await page.reload();
    await expect(pictures).toHaveCount(10);
  });

  await test.step('a result waits while the harness is off, and the page still fits', async () => {
    await handTestPage.stop();
    await secondCase.getByRole('button', { name: 'Passed' }).click();
    await expect(status).toHaveText('Not saved. The harness does not answer.');
    await submit.click();
    await expect(status).toHaveText('Not sent. The harness does not answer.');
    expect(await readHandTestPageLayout(page)).toEqual(WHOLE);
    expect(await hasSubmitBarInside(page)).toBe(true);
  });

  await test.step('the results are sent once the harness answers', async () => {
    await handTestPage.start();
    await submit.click();
    await expect(status).toHaveText('Sent to the work stream');
    expect(handTestPage.listMessages()).toHaveLength(1);
    expect(handTestPage.listMessages()[0]).toContain('2. Add notes to a task: passed');
  });

  await test.step('the list shows the test under Working until its results are delivered', async () => {
    await page.getByRole('link', { name: 'All hand tests' }).click();
    const row = page.getByRole('region', { name: 'Working' }).getByRole('link').first();
    await expect(row).toContainText('Not delivered yet');
    expect(await readHandTestPageLayout(page)).toEqual(WHOLE);
    await row.click();
  });

  await test.step('a changed case comes back with its last notes above an empty box', async () => {
    handTestPage.publish(REVISED_HAND_TEST);
    await page.reload();
    await expect(firstCase.getByRole('heading', { name: 'Your last notes' })).toBeVisible();
    await expect(firstNotes).toHaveValue('');
    await expect(page.getByRole('button', { name: /2\. Add notes to a task/ })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    expect(await readHandTestPageLayout(page)).toEqual(WHOLE);
  });

  await test.step('the page follows the theme of the device', async () => {
    const main = page.locator('main');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(main).toHaveCSS('background-color', 'rgb(255, 253, 248)');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(main).toHaveCSS('background-color', 'rgb(51, 51, 51)');
  });
});
