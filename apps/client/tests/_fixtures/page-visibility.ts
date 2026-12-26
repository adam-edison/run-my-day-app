import { act } from '@testing-library/react-native';

export function watchPageVisibility(): () => Promise<void> {
  const page = globalThis.document;
  const listen = jest.spyOn(page, 'addEventListener');
  return () =>
    act(async () => {
      Object.assign(page, { visibilityState: 'hidden' });
      const listeners = listen.mock.calls.filter(([type]) => type === 'visibilitychange');
      listeners.forEach(([, listener]) => (listener as () => void)());
      Object.assign(page, { visibilityState: 'visible' });
    });
}
