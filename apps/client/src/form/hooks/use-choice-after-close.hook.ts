import { useRef } from 'react';
import { Platform } from 'react-native';

export function useChoiceAfterClose(onChoose: (value: string) => void, isAfterClose: boolean) {
  const pendingValue = useRef<string | null>(null);

  return {
    choose: (value: string) => {
      if (!isAfterClose || Platform.OS !== 'web') {
        onChoose(value);
        return;
      }

      pendingValue.current = value;
    },
    applyChoice: () => {
      const value = pendingValue.current;
      pendingValue.current = null;

      if (value !== null) {
        onChoose(value);
      }
    },
  };
}
