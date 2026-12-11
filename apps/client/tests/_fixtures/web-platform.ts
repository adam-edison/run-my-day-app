import { Platform } from 'react-native';

export async function withWebPlatform(check: () => Promise<void>): Promise<void> {
  const platform = jest.replaceProperty(Platform, 'OS', 'web');

  await checkAndRestorePlatform(check, platform.restore);
}

async function checkAndRestorePlatform(
  check: () => Promise<void>,
  restore: () => void
): Promise<void> {
  try {
    await check();
  } finally {
    restore();
  }
}
