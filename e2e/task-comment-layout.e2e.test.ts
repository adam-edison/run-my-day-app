import { readCommentsLayout } from './_fixtures/comment-layout';
import { createAccount } from './_fixtures/account';
import { isSectionBarLaidOut, readNoteHeadersLayout } from './_fixtures/notes-layout';
import {
  addCommentThroughApi,
  commentField,
  commentRows,
  openNotesPage,
  writeComment,
} from './_fixtures/notes-page';
import { readConfirmationDialogLayout } from './_fixtures/routine-archive';
import { checkRunElsewhere } from './_fixtures/run-elsewhere';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task comment layout', () => {
  test('keeps a short, a 2,000-character, a long-header, and an open comment apart and inside the page at phone size, also when a long comment arrives from another device, shows the comment where editing ended, and keeps the bars of runs on another device apart and above the bottom bar', async ({
    page,
    openOtherDevice,
  }) => {
    test.setTimeout(90_000);
    const rows = commentRows(page);
    const laidOut = {
      isPageInsideScreenWidth: true,
      areRowsInsideSection: true,
      areRowsApart: true,
      isDeleteOnDateLine: true,
      isEachTextInsideItsRow: true,
    };
    const dialogLaidOut = {
      isDialogInsideScreen: true,
      arePartsInsideDialog: true,
      arePartsApart: true,
    };

    await createAccount(page, 'comments-layout@example.com');
    await addAndOpenTask(page, 'Fix sink');
    await openNotesPage(page);
    await writeComment(page, 'Valve ordered');
    await expect(rows).toHaveCount(1);
    await expect.poll(() => readCommentsLayout(page)).toEqual(laidOut);

    await writeComment(page, 'x'.repeat(2000));
    await expect(rows).toHaveCount(2);
    await expect.poll(() => readCommentsLayout(page)).toEqual(laidOut);

    await writeComment(page, `## ${'Ask the plumber about the valve '.repeat(5)}\n\nWorn.`);
    await expect(rows).toHaveCount(3);
    await expect(rows.getByText('Worn.')).toBeVisible();
    await expect.poll(() => readCommentsLayout(page)).toEqual(laidOut);
    expect(await readNoteHeadersLayout(rows.first().getByRole('region'))).toEqual({
      isEachArrowLeftOfText: true,
      isEachArrowBesideFirstLine: true,
    });
    expect(
      await isSectionBarLaidOut(page, [
        'Collapse all headers of the comments',
        'Add image to the comment',
        'Add comment',
      ])
    ).toBe(true);

    await rows.getByText('Valve ordered').click();
    await expect(commentField(page)).toHaveValue('Valve ordered');
    await expect.poll(() => readCommentsLayout(page)).toEqual(laidOut);

    await page.getByRole('button', { name: 'Add comment', exact: true }).click();
    await commentField(page).fill('Ask Sam');
    await addCommentThroughApi(page, 'y'.repeat(2000));
    await expect(rows.getByText('y'.repeat(2000))).toBeVisible();
    await expect(commentField(page)).toHaveValue('Ask Sam');
    await expect.poll(() => readCommentsLayout(page)).toEqual(laidOut);
    await commentField(page).press('Escape');

    await rows.getByText('Valve ordered').click();
    await page.mouse.wheel(0, -9000);
    await expect(commentField(page)).not.toBeInViewport();
    await commentField(page).press('Escape');
    await expect(rows.getByText('Valve ordered')).toBeInViewport({ ratio: 1 });

    await rows.first().getByRole('button', { name: 'Delete comment' }).click();
    await expect
      .poll(() => readConfirmationDialogLayout(page, 'Delete this comment?', 'Delete'))
      .toEqual(dialogLaidOut);
    await page.keyboard.press('Escape');

    const laptop = await openOtherDevice();
    await checkRunElsewhere(page, laptop);
  });
});
