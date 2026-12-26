import { act, cleanup } from '@testing-library/react-native';
import { Platform } from 'react-native';

export async function withWebPlatform(check: () => Promise<void>): Promise<void> {
  const platform = jest.replaceProperty(Platform, 'OS', 'web');
  await checkAndRestorePlatform(check, platform.restore);
}

export async function withWebDocument(check: () => Promise<void>): Promise<void> {
  const webDocument = new EventTarget();
  Object.assign(webDocument, { visibilityState: 'visible', getElementById: () => null });
  Object.assign(globalThis, { document: webDocument });
  await checkAndRestorePlatform(
    () => withWebPlatform(() => checkAndUnmount(check)),
    () => Reflect.deleteProperty(globalThis, 'document')
  );
}

export async function showPageAgain(): Promise<void> {
  await act(async () => globalThis.document.dispatchEvent(new Event('visibilitychange')));
}

export async function pressEscape(): Promise<void> {
  const keyDown = Object.assign(new Event('keydown'), { key: 'Escape' });
  await act(async () => globalThis.document.dispatchEvent(keyDown));
}

async function checkAndUnmount(check: () => Promise<void>): Promise<void> {
  await check();
  await act(async () => cleanup());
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
