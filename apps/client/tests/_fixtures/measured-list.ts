import { act, fireEvent, screen } from '@testing-library/react-native';

export async function giveListItsHeight(listName: string): Promise<void> {
  const list = screen.getByLabelText(listName);
  await act(() =>
    fireEvent(list, 'layout', { nativeEvent: { layout: { width: 393, height: 500 } } })
  );
}
