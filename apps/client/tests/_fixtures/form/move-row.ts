import { fireEvent, screen } from '@testing-library/react-native';

export async function moveRow(name: string, actionName: 'moveUp' | 'moveDown'): Promise<void> {
  const handle = screen.getByLabelText(`Move ${name}`);
  await fireEvent(handle, 'accessibilityAction', { nativeEvent: { actionName } });
}
