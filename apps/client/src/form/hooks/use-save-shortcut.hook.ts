import { useCallback } from 'react';
import type { TextInputKeyPressEvent } from 'react-native';

export function useSaveShortcut(onSave: () => void) {
  return useCallback(
    (event: TextInputKeyPressEvent) => {
      if (event.nativeEvent.key === 'Enter') {
        event.preventDefault();
        saveWithCommandKey(event.nativeEvent, onSave);
      }
    },
    [onSave]
  );
}

function saveWithCommandKey(
  nativeEvent: TextInputKeyPressEvent['nativeEvent'],
  onSave: () => void
): void {
  const hasMetaKey = 'metaKey' in nativeEvent && nativeEvent.metaKey === true;
  const hasCtrlKey = 'ctrlKey' in nativeEvent && nativeEvent.ctrlKey === true;

  if (hasMetaKey || hasCtrlKey) {
    onSave();
  }
}
