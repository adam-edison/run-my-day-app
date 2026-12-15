import type { Page, Route } from '@playwright/test';

import type { RpcBody } from './changed-request.domain';

export async function changeNextRequest(
  page: Page,
  url: string,
  change: (body: RpcBody) => RpcBody
): Promise<void> {
  await page.route(url, route => continueChanged(route, change), { times: 1 });
}

async function continueChanged(route: Route, change: (body: RpcBody) => RpcBody): Promise<void> {
  const body: RpcBody = route.request().postDataJSON();
  const changed = change(body);
  await route.continue({ postData: JSON.stringify(changed) });
}
