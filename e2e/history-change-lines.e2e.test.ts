import { fillNewAccount } from './_fixtures/account';
import { countPhraseLines, isPageInsideScreenWidth } from './_fixtures/boxes';
import { addAndOpenTask, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('History change lines', () => {
  test('keeps each change of a step edit on one line on a phone, and wraps only between changes', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'history-change-lines@example.com',
      password: 'a-long-test-password',
    };
    const steps = page.getByRole('list', { name: 'Steps' }).getByRole('listitem');
    const lengthDialog = page.getByRole('dialog', { name: 'Step length' });
    const loopDialog = page.getByRole('dialog', { name: 'Step loops' });
    const change = page
      .getByRole('listitem')
      .filter({ hasText: '10 push-ups' })
      .getByText(/^Renamed\sfrom\sPush-ups/);

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Push-ups');
    await steps.nth(0).getByRole('textbox').fill('10 push-ups');
    await steps
      .nth(0)
      .getByRole('button', { name: /^Change the length of / })
      .click();
    await lengthDialog.getByRole('button', { name: '2', exact: true }).click();
    await lengthDialog.getByRole('button', { name: '0', exact: true }).click();
    await lengthDialog.getByRole('button', { name: '0', exact: true }).click();
    await lengthDialog.getByRole('button', { name: 'OK' }).click();
    await steps
      .nth(0)
      .getByRole('button', { name: /^Change the loop count of / })
      .click();
    await loopDialog.getByRole('button', { name: '3', exact: true }).click();
    await loopDialog.getByRole('button', { name: 'OK' }).click();
    await expect(page.getByText('1 step · 6 min')).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await openHistory(page);

    await expect(change).toHaveText('Renamed from Push-ups · Length 5 min → 2 min · Loops 1 → 3');
    expect(await countPhraseLines(change, 'Renamed from Push-ups')).toBe(1);
    expect(await countPhraseLines(change, 'Length 5 min → 2 min')).toBe(1);
    expect(await countPhraseLines(change, 'Loops 1 → 3')).toBe(1);
    expect(
      await countPhraseLines(change, 'Renamed from Push-ups · Length 5 min → 2 min · Loops 1 → 3')
    ).toBe(3);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
  });
});
