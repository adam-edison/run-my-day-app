import type { AuthRequest, SelfHostedInstall } from './self-hosted-install.domain';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

export async function readWebPage({ baseUrl }: SelfHostedInstall): Promise<string> {
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);
  const response = await fetch(baseUrl, { signal, headers: { Connection: 'close' } });
  return response.text();
}

export function isServerResponding(install: SelfHostedInstall): Promise<boolean> {
  return readWebPage(install).then(
    () => true,
    () => false
  );
}

export function sendSignUp(install: SelfHostedInstall, email: string): Promise<Response> {
  const content = { name: 'Ada', email, password: 'a-long-test-password' };
  return sendAuthRequest({ install, path: 'sign-up/email', content });
}

export function sendSignIn(install: SelfHostedInstall, email: string): Promise<Response> {
  const content = { email, password: 'a-long-test-password' };
  return sendAuthRequest({ install, path: 'sign-in/email', content });
}

function sendAuthRequest({ install, path, content }: AuthRequest): Promise<Response> {
  const { baseUrl } = install;
  const headers = { 'Content-Type': 'application/json', Origin: baseUrl, Connection: 'close' };
  const body = JSON.stringify(content);
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);
  const options = { method: 'POST', headers, body, signal };
  return fetch(`${baseUrl}/api/auth/${path}`, options);
}
