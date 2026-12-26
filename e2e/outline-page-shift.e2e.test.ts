import { createAccount } from './_fixtures/account';
import {
  createOutlineFixture,
  expectOutlineLayout,
  expectPageNotShifted,
} from './_fixtures/outline-flow';
import { expect, test } from './_fixtures/test-with-server';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test('fits the outline on the screen, and keeps the page in place after the outline opens a step', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await createAccount(page, 'outline-shift@example.com');
  await createOutlineFixture(page);
  await page.getByRole('link', { name: /Circuit, Included routine/ }).click();
  await page.getByText('Tabata', { exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue('Tabata');

  await chooseInEditorMenu(page, 'Outline');
  await expect(
    page.getByRole('dialog', { name: 'Outline' }).getByRole('button', { name: 'Stretch, Step' })
  ).toBeVisible();
  await expectOutlineLayout(page);
  await page
    .getByRole('dialog', { name: 'Outline' })
    .getByRole('button', { name: 'Work, Step' })
    .click();
  await expect(page.getByRole('button', { name: 'Close outline' })).toHaveCount(0);
  await expectPageNotShifted(page, false);

  await chooseInEditorMenu(page, 'Outline');
  await page
    .getByRole('dialog', { name: 'Outline' })
    .getByRole('button', { name: 'Morning routine, Routine' })
    .click();
  await expect(page.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue(
    'Morning routine'
  );
  await expectPageNotShifted(page, true);
});
