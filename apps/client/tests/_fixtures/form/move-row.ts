import { fireEvent, screen } from '@testing-library/react-native';

type RowMove = 'moveUp' | 'moveDown' | 'moveIn' | 'moveOut';

export async function moveRow(name: string, actionName: RowMove): Promise<void> {
  const handle = screen.getByLabelText(`Move ${name}`);
  await fireEvent(handle, 'accessibilityAction', { nativeEvent: { actionName } });
}
