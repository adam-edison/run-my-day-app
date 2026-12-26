import { act } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

type StateListener = (state: AppStateStatus) => void;

export function watchAppState(): (state: AppStateStatus) => Promise<void> {
  const listeners = new Set<StateListener>();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    listeners.add(listener as StateListener);
    return { remove: () => listeners.delete(listener as StateListener) };
  });
  return state => act(async () => [...listeners].forEach(listener => listener(state)));
}
