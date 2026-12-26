import { expect, test } from './_fixtures/test-with-server';

test.describe('email sign-in', () => {
  test('shows the length rule and the strength meter between the label and the password field', async ({
    page,
  }) => {
    await page.goto('/create-account');
    const form = page.getByRole('form', { name: 'Create an account' });
    const passwordField = form.getByLabel('Password', { exact: true });

    const label = await form.getByText('Password', { exact: true }).boundingBox();
    const hint = await form.getByText('Use at least 16 characters.').boundingBox();
    const meter = await form.getByText('Strength:', { exact: true }).boundingBox();
    const field = await passwordField.boundingBox();

    expect(label!.y).toBeLessThan(hint!.y);
    expect(hint!.y).toBeLessThan(meter!.y);
    expect(meter!.y + meter!.height).toBeLessThanOrEqual(field!.y);
  });

  test('keeps the password field in place when typing starts', async ({ page }) => {
    await page.goto('/create-account');
    const form = page.getByRole('form', { name: 'Create an account' });
    const passwordField = form.getByLabel('Password', { exact: true });
    const emptyField = await passwordField.boundingBox();

    await passwordField.pressSequentially('x');
    await expect(form.getByText(/^Strength: /)).toBeVisible();

    const typedField = await passwordField.boundingBox();
    expect(typedField!.y).toBe(emptyField!.y);
  });
});
