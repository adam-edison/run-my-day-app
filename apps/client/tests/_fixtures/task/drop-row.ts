import { fireEvent, screen } from '@testing-library/react-native';

export async function dropRow(key: string, indexToKey: string[]): Promise<void> {
  const [list] = screen.getAllByTestId('sortable-list').slice(-1);

  if (list === undefined) {
    throw new Error('No list with rows to drag is on the screen');
  }

  await fireEvent(list, 'dragStart', { key });
  await fireEvent(list, 'dragEnd', { key, indexToKey });
}
