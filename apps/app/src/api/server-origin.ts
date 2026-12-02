export function readServerOrigin(): string {
  const serverUrl = process.env.EXPO_PUBLIC_SERVER_URL;

  if (serverUrl === undefined) {
    throw new Error('EXPO_PUBLIC_SERVER_URL is not set');
  }

  return serverUrl;
}
