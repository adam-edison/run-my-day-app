import { expect, type Page } from '@playwright/test';

import { fillNewAccount } from './account';
import type { Account } from './account.domain';
import { checkScreen } from './screen-fit';

const RULES_ADDRESS = '**/rpc/signUpRules*';
const SIGN_UP_ADDRESS = '**/api/auth/sign-up/email';

export async function checkInvitationCode(page: Page, account: Account): Promise<void> {
  const form = page.getByRole('form', { name: 'Create an account' });
  const code = form.getByLabel('Invitation code');
  await page.route(RULES_ADDRESS, route =>
    route.fulfill({ json: { json: { needsInvitationCode: true } } })
  );
  await page.route(SIGN_UP_ADDRESS, route =>
    route.fulfill({ status: 403, json: { code: 'INVITATION_CODE_REFUSED' } })
  );

  await checkScreen(page, 'the form for a new account with an invitation code', async () => {
    await page.goto('/create-account?code=FRIENDS1');
    await expect(code).toHaveValue('FRIENDS1');
  });

  await checkScreen(page, 'the form for a new account with a refused long code', async () => {
    await page.goto(`/create-account?code=${'LONG-CODE-'.repeat(6)}`);
    await expect(code).toBeVisible();
    await fillNewAccount(page, account);
    await form.getByRole('button', { name: 'Create account' }).click();
    await expect(form.getByText(/^This invitation code does not work/)).toBeVisible();
  });

  await page.unroute(RULES_ADDRESS);
  await page.unroute(SIGN_UP_ADDRESS);
}
