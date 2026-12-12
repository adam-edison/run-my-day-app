import { useCallback } from 'react';
import type { TextInputKeyPressEvent } from 'react-native';

export function useSaveShortcut(onSave: () => void) {
  return useCallback(
    (event: TextInputKeyPressEvent) => {
      if (event.nativeEvent.key === 'Enter') {
        event.preventDefault();

        if (hasCommandKey(event.nativeEvent)) {
          onSave();
        }
      }
    },
    [onSave]
  );
}

export function useNewLineSaveShortcut(onSave: () => void) {
  return useCallback(
    (event: TextInputKeyPressEvent) => {
      if (event.nativeEvent.key === 'Enter' && hasCommandKey(event.nativeEvent)) {
        event.preventDefault();
        onSave();
      }
    },
    [onSave]
  );
}

function hasCommandKey(nativeEvent: TextInputKeyPressEvent['nativeEvent']): boolean {
  const hasMetaKey = 'metaKey' in nativeEvent && nativeEvent.metaKey === true;
  const hasCtrlKey = 'ctrlKey' in nativeEvent && nativeEvent.ctrlKey === true;
  return hasMetaKey || hasCtrlKey;
}
