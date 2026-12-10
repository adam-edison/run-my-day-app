export function readServerOrigin(): string {
  const serverUrl = process.env.EXPO_PUBLIC_SERVER_URL?.trim();
  if (!serverUrl) {
    throw new Error('EXPO_PUBLIC_SERVER_URL is not set');
  }

  const origin = new URL(serverUrl);
  if (
    (origin.protocol !== 'http:' && origin.protocol !== 'https:') ||
    origin.username ||
    origin.password ||
    origin.pathname !== '/' ||
    origin.search ||
    origin.hash
  ) {
    throw new Error('EXPO_PUBLIC_SERVER_URL must be an HTTP or HTTPS origin');
  }

  return origin.origin;
}
