import { randomUUID } from 'node:crypto';

import type { Page, Route } from '@playwright/test';

import type { RpcBody } from './changed-request.domain';

export async function changeNextRequest(
  page: Page,
  url: string,
  change: (body: RpcBody) => RpcBody
): Promise<void> {
  await page.route(url, route => continueChanged(route, change), { times: 1 });
}

export function withRepeatedStep(body: RpcBody): RpcBody {
  const step = { id: randomUUID(), title: 'Repeated step', estimateSeconds: 60 };
  const { stepChanges: _stepChanges, ...json } = body.json;
  return { ...body, json: { ...json, steps: [step, step] } };
}

export function withTooLongSteps(body: RpcBody): RpcBody {
  const { stepChanges } = body.json;

  if (stepChanges === undefined) {
    throw new Error('Expected a save that changes a step.');
  }

  const changed = stepChanges.steps.changed.map(step => ({
    ...step,
    estimateSeconds: 2_147_483_648,
  }));
  const steps = { ...stepChanges.steps, changed };
  return { ...body, json: { ...body.json, stepChanges: { ...stepChanges, steps } } };
}

async function continueChanged(route: Route, change: (body: RpcBody) => RpcBody): Promise<void> {
  const body: RpcBody = route.request().postDataJSON();
  const changed = change(body);
  await route.continue({ postData: JSON.stringify(changed) });
}
