import { fillNewAccount } from './_fixtures/account';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('task comments in Markdown', () => {
  test('adds a comment with a heading, a list, a link, and a code block, shows it formatted after a reload, and edits its Markdown', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'comment-markdown@example.com',
      password: 'a-long-test-password',
    };
    const comments = page.getByRole('group', { name: 'Comments' });
    const newComment = comments.getByLabel('New comment');
    const editField = comments.getByRole('textbox', { name: 'Comment text' });
    const list = comments.getByRole('list', { name: 'Comments' });
    const link = list.getByRole('link', { name: 'Sink manual' });
    const markdown =
      '## Parts\n\n- Washer\n- **Wrench**\n\n[Sink manual](https://example.com/sink)\n\n' +
      '```\nWX-12\n```';

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Fix sink');
    await newComment.click();
    await newComment.pressSequentially('## Parts\n\n- Washer\n- **Wrench**\n\n');
    await newComment.pressSequentially('[Sink manual](https://example.com/sink)\n\n');
    await newComment.pressSequentially('```\nWX-12\n```');
    await expect(newComment).toHaveValue(markdown);
    await expect(list).toHaveCount(0);
    await comments.getByRole('button', { name: 'Add comment' }).click();

    await expect(list.getByRole('heading', { name: 'Parts', level: 2 })).toBeVisible();
    await expect(list.getByRole('list').getByRole('listitem')).toHaveText(['•Washer', '•Wrench']);
    await expect(list.getByText('Wrench', { exact: true })).toHaveCSS('font-family', /SemiBold/);
    await expect(link).toHaveAttribute('href', 'https://example.com/sink');
    await expect(list.getByText('WX-12', { exact: true })).toBeVisible();
    await expect(list.getByText(/##|```|\*\*/)).toHaveCount(0);
    await expect(newComment).toHaveValue('');

    await page.reload();
    await expect(list.getByRole('heading', { name: 'Parts', level: 2 })).toBeVisible();
    await expect(link).toBeVisible();

    await comments.getByRole('button', { name: 'Edit comment' }).click();
    await expect(editField).toHaveValue(markdown);
    await editField.press('Enter');
    await editField.pressSequentially('Call the plumber');
    await expect(editField).toHaveValue(`${markdown}\nCall the plumber`);
    await comments.getByRole('button', { name: 'Save', exact: true }).click();

    await expect(editField).toHaveCount(0);
    await expect(list.getByText('Call the plumber', { exact: true })).toBeVisible();
    await expect(list.getByRole('heading', { name: 'Parts', level: 2 })).toBeVisible();
  });
});
