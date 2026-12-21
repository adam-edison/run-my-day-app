import { Platform, type TextInputKeyPressEvent, type TextInputProps } from 'react-native';

import type { WebKeyPress } from '../form.domain';

const IME_KEY_CODE = 229;

export function useEnterKey(onEnter: () => void): Partial<TextInputProps> {
  if (Platform.OS !== 'web') {
    return { submitBehavior: 'submit', onSubmitEditing: onEnter };
  }

  return {
    onKeyPress: event => {
      if (isPlainEnter(event)) {
        event.preventDefault();
        onEnter();
      }
    },
  };
}

function isPlainEnter(event: TextInputKeyPressEvent): boolean {
  const { key, isComposing, keyCode, shiftKey }: WebKeyPress = event.nativeEvent;
  return key === 'Enter' && isComposing !== true && keyCode !== IME_KEY_CODE && shiftKey !== true;
}
