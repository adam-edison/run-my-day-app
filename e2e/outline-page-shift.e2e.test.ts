import { createAccount } from './_fixtures/account';
import { createOutlineFixture, expectPageNotShifted } from './_fixtures/outline-flow';
import { expect, test } from './_fixtures/test-with-server';

const sizes = [
  { width: 393, height: 659 },
  { width: 700, height: 1160 },
];

for (const { width, height } of sizes) {
  test(`keeps the page in place after the outline opens a step at ${width} by ${height}`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height });
    await createAccount(page, `outline-shift-${width}@example.com`);
    await createOutlineFixture(page);
    await page.getByRole('link', { name: /Circuit, Included routine/ }).click();
    await page.getByText('Tabata', { exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue('Tabata');

    await page.getByRole('button', { name: 'Outline', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Outline' })
      .getByRole('button', { name: 'Work, Step' })
      .click();
    await expect(page.getByRole('button', { name: 'Close outline' })).toHaveCount(0);
    await expectPageNotShifted(page, false);

    await page.getByRole('button', { name: 'Outline', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Outline' })
      .getByRole('button', { name: 'Morning routine, Routine' })
      .click();
    await expect(page.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue(
      'Morning routine'
    );
    await expectPageNotShifted(page, true);
  });
}
