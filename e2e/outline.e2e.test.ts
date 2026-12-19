import { createAccount } from './_fixtures/account';
import {
  createOutlineFixture,
  expectOutlineLayout,
  expectPageNotShifted,
} from './_fixtures/outline-flow';
import { expect, test } from './_fixtures/test-with-server';

test.setTimeout(90_000);
test.use({ viewport: { width: 393, height: 659 } });

test('opens the outline from task and routine editors and follows each hand-test case', async ({
  page,
}) => {
  await createAccount(page, 'outline-e2e@example.com');
  await createOutlineFixture(page);

  await page.getByRole('link', { name: /Circuit, Included routine/ }).click();
  await page.getByText('Tabata', { exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue('Tabata');
  await expect(page.getByRole('button', { name: 'Close outline' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Outline', exact: true }).click();

  const dialog = page.getByRole('dialog', { name: 'Outline' });
  await expect(dialog).toBeVisible();
  const lines = [
    'Morning routine, Routine',
    'Circuit, Routine',
    'Tabata, Task',
    'Work, Step',
    'Rest, Step',
    'Stretch, Task',
    'Stretch, Step',
  ];
  await expect(dialog.getByRole('button', { name: 'Stretch, Step' })).toBeVisible();
  expect(
    await dialog
      .getByRole('button')
      .evaluateAll(elements => elements.map(element => element.ariaLabel))
  ).toEqual(['Close outline', ...lines]);
  await expect(dialog.getByRole('button', { name: 'Work, Step' })).toContainText('× 3');
  await expect(dialog.getByRole('button', { name: 'Work, Step' })).toContainText('15 min');
  await expect(dialog.getByRole('button', { name: 'Tabata, Task' })).toContainText('20 min');
  await expect(dialog.getByRole('button', { name: 'Morning routine, Routine' })).toContainText(
    '25 min'
  );

  await expectOutlineLayout(page);

  await dialog.getByRole('button', { name: 'Work, Step' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Breadcrumbs' })).toContainText(
    'Morning routine'
  );
  await expect(page.getByRole('navigation', { name: 'Breadcrumbs' })).toContainText('Circuit');
  await expectPageNotShifted(page, false);

  await expect(page.getByRole('button', { name: 'Close outline' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Outline', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Outline' })
    .getByRole('button', { name: 'Morning routine, Routine' })
    .click();
  await expect(page.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue(
    'Morning routine'
  );
  await expectPageNotShifted(page, true);

  await expect(page.getByRole('button', { name: 'Close outline' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Outline', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Outline' })
    .getByRole('button', { name: 'Stretch, Task' })
    .click();
  await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue('Stretch');
  await expect(page.getByRole('navigation', { name: 'Breadcrumbs' })).toContainText(
    'Morning routine'
  );

  await expect(page.getByRole('button', { name: 'Close outline' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Outline', exact: true }).click();
  await page.getByRole('button', { name: 'Close outline' }).click();
  await expect(page.getByRole('dialog', { name: 'Outline' })).not.toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue('Stretch');

  await page.getByRole('link', { name: 'Routines' }).click();
  await page.getByRole('tab', { name: 'Tasks' }).click();
  await page.getByRole('link', { name: 'Tabata' }).click();
  await expect(page.getByRole('button', { name: 'Close outline' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Outline', exact: true }).click();
  const dialog2 = page.getByRole('dialog', { name: 'Outline' });
  await expect(dialog2.getByRole('button', { name: 'Tabata, Task' })).toBeVisible();
  await expect(dialog2.getByRole('button', { name: 'Work, Step' })).toBeVisible();
  await expect(dialog2.getByRole('button', { name: 'Rest, Step' })).toBeVisible();
  await expect(dialog2.getByRole('button', { name: /Routine$/ })).toHaveCount(0);

  await dialog2.getByRole('button', { name: 'Rest, Step' }).click();
  await expect(page.getByRole('navigation', { name: 'Breadcrumbs' })).toContainText('Tasks');
  await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue('Tabata');
});
