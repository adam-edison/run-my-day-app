import { LOWEST_SUPPORTED_CONTRACT_VERSION_HEADER } from '@run-my-day/core/contract-version';

export function createVersionedResponse(lowestSupportedVersion: string): Response {
  const headers = { [LOWEST_SUPPORTED_CONTRACT_VERSION_HEADER]: lowestSupportedVersion };
  return Response.json({}, { headers });
}
