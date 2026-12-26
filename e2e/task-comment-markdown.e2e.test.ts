import { createAccount } from './_fixtures/account';
import { commentField, leaveNotesPage, openNotesPage } from './_fixtures/notes-page';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task comments in Markdown', () => {
  test('types a comment with a heading, a list, a link, and a code block, shows it formatted after a reload, and changes its Markdown in place', async ({
    page,
  }) => {
    const comments = page.getByRole('group', { name: 'Comments' });
    const field = commentField(page);
    const list = comments.getByRole('list', { name: 'Comments' });
    const link = list.getByRole('link', { name: 'Sink manual' });
    const markdown =
      '## Parts\n\n- Washer\n- **Wrench**\n\n[Sink manual](https://example.com/sink)\n\n' +
      '```\nWX-12\n```';

    await createAccount(page, 'comment-markdown@example.com');
    await addAndOpenTask(page, 'Fix sink');
    await openNotesPage(page);
    await comments.getByRole('button', { name: 'Add comment', exact: true }).click();
    await field.pressSequentially('## Parts\n\n- Washer\n- **Wrench**\n\n');
    await field.pressSequentially('[Sink manual](https://example.com/sink)\n\n');
    await field.pressSequentially('```\nWX-12\n```');
    await expect(field).toHaveValue(markdown);
    await field.press('Escape');

    await expect(field).toHaveCount(0);
    await expect(list.getByRole('heading', { name: 'Parts', level: 2 })).toBeVisible();
    await expect(list.getByRole('list').getByRole('listitem')).toHaveText(['•Washer', '•Wrench']);
    await expect(list.getByText('Wrench', { exact: true })).toHaveCSS('font-family', /SemiBold/);
    await expect(link).toHaveAttribute('href', 'https://example.com/sink');
    await expect(list.getByText('WX-12', { exact: true })).toBeVisible();
    await expect(list.getByText(/##|```|\*\*/)).toHaveCount(0);
    await expect(list.getByRole('button', { name: 'Delete comment' })).toBeVisible();

    await page.reload();
    await expect(list.getByRole('heading', { name: 'Parts', level: 2 })).toBeVisible();
    await expect(link).toBeVisible();

    await list.getByText('WX-12', { exact: true }).click();
    await expect(field).toHaveValue(markdown);
    await field.fill(`${markdown}\nCall the plumber`);
    await leaveNotesPage(page);
    await openNotesPage(page);

    await expect(field).toHaveCount(0);
    await expect(list.getByText('Call the plumber', { exact: true })).toBeVisible();
    await expect(list.getByRole('heading', { name: 'Parts', level: 2 })).toBeVisible();
  });
});
