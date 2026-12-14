import { Platform, type TextInputProps } from 'react-native';

export function useEnterKey(onEnter: () => void): Partial<TextInputProps> {
  if (Platform.OS !== 'web') {
    return { submitBehavior: 'submit', onSubmitEditing: onEnter };
  }

  return {
    onKeyPress: event => {
      if (event.nativeEvent.key === 'Enter') {
        event.preventDefault();
        onEnter();
      }
    },
  };
}
