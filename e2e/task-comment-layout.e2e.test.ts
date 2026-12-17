import { fillNewAccount } from './_fixtures/account';
import { readCommentsLayout } from './_fixtures/comment-layout';
import { readDeleteDialogLayout } from './_fixtures/routine-delete';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('task comment layout', () => {
  test('keeps the comment parts apart and inside the editor at desktop and phone sizes', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'comments-layout@example.com',
      password: 'a-long-test-password',
    };
    const comments = page.getByRole('group', { name: 'Comments' });
    const newComment = comments.getByLabel('New comment');
    const editField = comments.getByRole('textbox', { name: 'Comment text' });
    const laidOut = {
      isPageInsideScreenWidth: true,
      arePartsInsideEditor: true,
      arePartsApart: true,
      areActionsOnDateLine: true,
      isEachTextInsideItsRow: true,
      areEditButtonsSideBySide: true,
    };
    const dialogLaidOut = {
      isDialogInsideScreen: true,
      arePartsInsideDialog: true,
      arePartsApart: true,
    };
    const sizes = [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ];

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Fix sink');
    await newComment.fill('Valve ordered');
    await newComment.press('Enter');
    await expect(comments.getByRole('listitem')).toHaveCount(1);

    for (const size of sizes) {
      await page.setViewportSize(size);
      await expect.poll(() => readCommentsLayout(page)).toEqual(laidOut);
    }

    await newComment.fill('x'.repeat(2000));
    await newComment.press('Enter');
    await expect(comments.getByRole('listitem')).toHaveCount(2);
    await comments
      .getByRole('listitem')
      .filter({ hasText: 'Valve ordered' })
      .getByRole('button', { name: 'Edit comment' })
      .click();
    await editField.fill('');
    await comments.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(comments.getByText('Enter a comment.')).toBeVisible();

    for (const size of sizes) {
      await page.setViewportSize(size);
      await expect.poll(() => readCommentsLayout(page)).toEqual(laidOut);
    }

    await comments.getByRole('button', { name: 'Cancel' }).click();
    await comments.getByRole('button', { name: 'Delete comment' }).first().click();

    for (const size of sizes) {
      await page.setViewportSize(size);
      await expect
        .poll(() => readDeleteDialogLayout(page, 'Delete this comment?'))
        .toEqual(dialogLaidOut);
    }
  });
});
