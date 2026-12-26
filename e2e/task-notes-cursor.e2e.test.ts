import { fillNewAccount, fillSignIn } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { clickBeforeCharacter, endOf, readCaret } from './_fixtures/notes-cursor';
import { readNotesLayout } from './_fixtures/notes-layout';
import { expectSavedNotes, leaveNotesPage, openNotesPage } from './_fixtures/notes-page';
import { addAndOpenTask, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

const laidOut = {
  isHeadingAboveNotes: true,
  areNotesAboveComments: true,
  areNotesInsidePage: true,
  isPageInsideScreenWidth: true,
};

test.describe('task notes cursor', () => {
  test('puts the cursor where the formatted notes are clicked, closes the notes with Escape, and saves the change', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'notes-cursor@example.com',
      password: 'a-long-test-password',
    };
    const markdown = [
      '## Parts',
      '',
      '- Washer',
      '- **Wrench** for the nut',
      '',
      '1. Drain the pipe',
      '',
      '> Turn off the water',
      '',
      'Read the [sink manual](https://example.com/sink) first.',
      '',
      'Use 3 &amp; 4 \\*wide\\* rings',
      '',
      '    code line',
      '',
      '---',
    ].join('\n');
    const field = page.getByPlaceholder('Write notes in Markdown');
    const notes = page.getByRole('region', { name: 'Notes' });
    const saved = page.getByText('All changes saved');
    await page
      .context()
      .route('https://example.com/**', route => route.fulfill({ body: 'Manual' }));

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);
    await field.click();
    await field.fill(markdown);
    const fieldTop = (await readBox(field)).y;
    await field.press('Escape');
    await expect(field).toHaveCount(0);
    await expect(notes.getByRole('heading', { name: 'Parts', level: 2 })).toBeVisible();
    await expectSavedNotes(page, '**Wrench**');
    expect((await readBox(notes)).y).toBe(fieldTop);
    expect(await readNotesLayout(page, notes)).toEqual(laidOut);

    const clicks = [
      {
        text: notes.getByText('Parts', { exact: true }),
        index: 3,
        expected: endOf(markdown, '## Par'),
      },
      {
        text: notes.getByText('Wrench', { exact: true }),
        index: 3,
        expected: endOf(markdown, '- **Wre'),
      },
      {
        text: notes.getByText('Washer', { exact: true }),
        index: 4,
        expected: endOf(markdown, '- Wash'),
      },
      { text: notes.getByText('Drain the pipe'), index: 2, expected: endOf(markdown, '1. Dr') },
      { text: notes.getByText('Turn off the water'), index: 2, expected: endOf(markdown, '> Tu') },
      { text: notes.getByText('first.'), index: 4, expected: endOf(markdown, '/sink) fir') },
      { text: notes.getByText('code line'), index: 2, expected: endOf(markdown, '    co') },
      {
        text: notes.getByText('Use 3 & 4 *wide* rings'),
        index: 11,
        expected: markdown.indexOf('Use 3 &amp;'),
      },
    ];
    for (const { text, index, expected } of clicks) {
      await clickBeforeCharacter(text, index);
      await expect(field).toBeFocused();
      expect(await readCaret(field)).toBe(expected);
      await field.press('Escape');
      await expect(field).toHaveCount(0);
    }

    await notes.getByText('•').first().click();
    await expect(field).toBeFocused();
    expect(await readCaret(field)).toBe(markdown.length);
    await field.press('Escape');

    await notes.click({ position: { x: 4, y: 4 } });
    await expect(field).toBeFocused();
    expect(await readCaret(field)).toBe(markdown.length);
    await field.press('Escape');

    const tabOpened = page.context().waitForEvent('page');
    await notes.getByRole('link', { name: 'sink manual' }).click();
    const manual = await tabOpened;
    await expect(manual).toHaveURL('https://example.com/sink');
    await manual.close();
    await expect(field).toHaveCount(0);

    await expect(notes).toHaveAttribute('tabindex', '0');
    await notes.focus();
    await page.keyboard.press('Enter');
    await expect(field).toBeFocused();
    expect(await readCaret(field)).toBe(markdown.length);
    await field.press('Escape');

    await clickBeforeCharacter(notes.getByText('Wrench', { exact: true }), 3);
    await page.keyboard.type('X');
    await field.press('Escape');
    await expect(field).toHaveCount(0);
    await expect(notes.getByText('WreXnch', { exact: true })).toHaveCSS('font-family', /SemiBold/);
    await leaveNotesPage(page);
    await expect(saved).toBeVisible();
    await expectSavedNotes(page, markdown.replace('**Wrench**', '**WreXnch**'));

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(saved).toBeVisible();
    await openNotesPage(page);
    await expect(notes.getByText('Wrench', { exact: true })).toBeVisible();
  });

  test('keeps a change typed after the session expired when Escape closes the notes', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Lin',
      email: 'notes-cursor-expired@example.com',
      password: 'a-long-test-password',
    };
    const field = page.getByPlaceholder('Write notes in Markdown');
    const notes = page.getByRole('region', { name: 'Notes' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);
    await field.click();
    await field.fill('- Washer');
    await field.press('Escape');
    await leaveNotesPage(page);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await openNotesPage(page);
    const editorAddress = new URL(page.url()).pathname;

    await clickBeforeCharacter(notes.getByText('Washer', { exact: true }), 4);
    await context.clearCookies();
    await page.keyboard.type('Y');
    await field.press('Escape');
    await expect(page).toHaveURL('/sign-in');

    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(editorAddress);
    await expect(notes.getByText('WashYer')).toBeVisible();
    await leaveNotesPage(page);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('takes the focus away from the empty Notes field with Escape', async ({ page }) => {
    const account = {
      name: 'Ada',
      email: 'notes-cursor-empty@example.com',
      password: 'a-long-test-password',
    };
    const field = page.getByPlaceholder('Write notes in Markdown');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Fix the sink');
    await openNotesPage(page);
    await field.click();
    await expect(field).toBeFocused();
    await field.press('Escape');

    await expect(field).toBeVisible();
    await expect(field).not.toBeFocused();
  });
});
