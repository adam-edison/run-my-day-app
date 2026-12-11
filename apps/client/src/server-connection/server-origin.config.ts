export function readServerOrigin(): string {
  const serverUrl = process.env.EXPO_PUBLIC_SERVER_URL?.trim();

  if (!serverUrl) {
    throw new Error('EXPO_PUBLIC_SERVER_URL is not set');
  }

  const origin = new URL(serverUrl);

  if (!isHttpOrigin(origin)) {
    throw new Error('EXPO_PUBLIC_SERVER_URL must be an HTTP or HTTPS origin');
  }

  return origin.origin;
}

function isHttpOrigin(url: URL): boolean {
  if (!['http:', 'https:'].includes(url.protocol)) {
    return false;
  }

  if (url.username !== '' || url.password !== '') {
    return false;
  }

  return url.pathname === '/' && url.search === '' && url.hash === '';
}
