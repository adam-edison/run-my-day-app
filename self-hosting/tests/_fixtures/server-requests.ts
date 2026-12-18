import assert from 'node:assert/strict';

import type {
  AuthRequest,
  ImageRequest,
  RestoredAccess,
  SelfHostedInstall,
} from './self-hosted-install.domain';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

const TEST_JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);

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

export async function signUpWithImage(install: SelfHostedInstall, email: string): Promise<string> {
  const signUp = await sendSignUp(install, email);
  assert.equal(signUp.status, 200);
  const headers = await signInHeaders(install, email);
  const task = await sendApiRequest({
    install,
    path: 'tasks',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Fix the bike light' }),
  });
  const { id: taskId } = (await task.json()) as { id: string };
  const form = new FormData();
  form.append('image', new File([TEST_JPEG], 'bike-light.jpg', { type: 'image/jpeg' }));
  const upload = await sendApiRequest({
    install,
    path: `tasks/${taskId}/images`,
    headers,
    body: form,
  });
  assert.equal(upload.status, 200, await upload.clone().text());
  const { id } = (await upload.json()) as { id: string };
  return id;
}

export async function readRestoredAccess(
  install: SelfHostedInstall,
  emails: string[],
  imageId: string
): Promise<RestoredAccess> {
  const signIns = await Promise.all(emails.map(email => sendSignIn(install, email)));
  const signInStatuses = signIns.map(signIn => signIn.status);
  const [firstEmail = ''] = emails;
  const isImageServed = await isTestImageServed(install, firstEmail, imageId);
  return { signInStatuses, isImageServed };
}

async function isTestImageServed(
  install: SelfHostedInstall,
  email: string,
  imageId: string
): Promise<boolean> {
  const headers = await signInHeaders(install, email);
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);
  const response = await fetch(`${install.baseUrl}/api/images/${imageId}`, { headers, signal });
  const bytes = new Uint8Array(await response.arrayBuffer());
  return response.ok && Buffer.from(bytes).equals(Buffer.from(TEST_JPEG));
}

async function signInHeaders(install: SelfHostedInstall, email: string) {
  const signIn = await sendSignIn(install, email);
  const cookie = signIn.headers.getSetCookie().map(toCookiePair).join('; ');
  return { Cookie: cookie, Origin: install.baseUrl, Connection: 'close', 'X-CSRF-Token': 'orpc' };
}

function toCookiePair(setCookie: string): string {
  return setCookie.split(';')[0] ?? '';
}

function sendApiRequest({ install, path, headers, body }: ImageRequest): Promise<Response> {
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);
  return fetch(`${install.baseUrl}/api/${path}`, { method: 'POST', headers, body, signal });
}

function sendAuthRequest({ install, path, content }: AuthRequest): Promise<Response> {
  const { baseUrl } = install;
  const headers = { 'Content-Type': 'application/json', Origin: baseUrl, Connection: 'close' };
  const body = JSON.stringify(content);
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);
  const options = { method: 'POST', headers, body, signal };
  return fetch(`${baseUrl}/api/auth/${path}`, options);
}
