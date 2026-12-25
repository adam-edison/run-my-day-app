import { hasSubmitBarInside, readHandTestPageLayout } from './_fixtures/hand-test-layout';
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
const PICTURE = 'docs/design/phone/screenshots/albums-light.webp';
const SECOND_PICTURE = 'docs/design/phone/screenshots/albums-dark.webp';
const LONG_WORD = 'https://example.com/a-very-long-address-that-has-no-space-to-wrap-at-all-in-it';
const HARDEST_HAND_TEST = [
  `## Hand test for #140: Choose a 12-hour or 24-hour clock, with every date format ${LONG_WORD}`,
  `Preconditions: Sign in, then keep this address at hand: ${LONG_WORD}`,
  `### 1. Show a long title that takes several lines on a phone, such as ${LONG_WORD}`,
  'Steps:',
  `1. Open ${LONG_WORD}`,
  '',
  '   ```text',
  `   ${LONG_WORD} ${LONG_WORD}`,
  '   ```',
  '',
  'Expected:',
  `- [assumption] The page shows ${LONG_WORD}`,
].join('\n');

test('long last notes with ten pictures fit a phone', async ({ page, handTestPage }) => {
  handTestPage.publish(HARDEST_HAND_TEST);
  await page.goto(`${handTestPage.address}/#140`);
  await page.getByLabel('Notes').fill(`${LONG_WORD}\n${LONG_WORD} ${LONG_WORD}`);
  await page.locator('input[type=file]').setInputFiles(Array.from({ length: 10 }, () => PICTURE));
  await expect(page.getByRole('button', { name: 'Open the screenshot' })).toHaveCount(10);
  await page.getByRole('button', { name: 'Submit results' }).click();
  await expect(page.getByRole('status')).toHaveText('Sent to the work stream');
  handTestPage.publish(HARDEST_HAND_TEST.replace('1. Open', '1. Show'));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your last notes' })).toBeVisible();

  const layout = await readHandTestPageLayout(page);

  expect(layout).toEqual({
    isPageInsideScreenWidth: true,
    cutOffTexts: [],
    overlappingRows: 0,
    isCopyButtonApart: true,
  });
});

for (const { name, text, pictures } of [
  { name: 'plain', text: HAND_TEST, pictures: 0 },
  { name: 'longest', text: HARDEST_HAND_TEST, pictures: 10 },
]) {
  test(`the ${name} test fits a phone in both themes`, async ({ page, handTestPage }, testInfo) => {
    handTestPage.publish(text);
    await page.goto(handTestPage.address);
    await expect(page.getByRole('link')).toBeVisible();
    const listLayout = await readHandTestPageLayout(page);
    await page.goto(`${handTestPage.address}/#140`);
    await page
      .locator('input[type=file]')
      .first()
      .setInputFiles(
        Array.from(
          { length: pictures },
          (_, index) => [PICTURE, SECOND_PICTURE][index % 2] ?? PICTURE
        )
      );
    await expect(page.getByRole('button', { name: 'Open the screenshot' })).toHaveCount(pictures);

    if (pictures > 0) {
      await handTestPage.stop();
      await page.getByRole('button', { name: 'Failed' }).first().click();
      await expect(page.getByRole('status')).toHaveText('Not saved. The harness does not answer.');
    }

    const whole = {
      isPageInsideScreenWidth: true,
      cutOffTexts: [],
      overlappingRows: 0,
      isCopyButtonApart: true,
    };
    expect(listLayout).toEqual(whole);
    expect(await readHandTestPageLayout(page)).toEqual(whole);
    expect(await hasSubmitBarInside(page)).toBe(true);
    await page.getByRole('button', { name: 'Copy' }).scrollIntoViewIfNeeded();
    const backgrounds: string[] = [];

    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      backgrounds.push(
        await page.locator('main').evaluate(main => getComputedStyle(main).backgroundColor)
      );
    }

    await savePullRequestScreenshot(page, testInfo, `01-${name}-test-in-the-dark-theme`);
    expect(backgrounds).toEqual(['rgb(255, 253, 248)', 'rgb(51, 51, 51)']);
  });
}
