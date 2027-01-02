import { act, fireEvent, screen } from '@testing-library/react-native';

const frameMilliseconds = 20;

interface RowMove {
  top: number;
  distance: number;
}

export async function holdRow(key: string, { top, distance }: RowMove): Promise<void> {
  const list = getStepRows();
  await fireEvent(list, 'dragStart', { key });
  await act(() => jest.advanceTimersByTime(frameMilliseconds));
  await fireEvent(list, 'dragMove', { key, top: top + distance });
  await act(() => jest.advanceTimersByTime(frameMilliseconds));
}

export async function letRowGo(key: string): Promise<void> {
  const list = getStepRows();
  await fireEvent(list, 'dragEnd', { key });
}

export async function dropRow(key: string, move: RowMove): Promise<void> {
  await holdRow(key, move);
  await letRowGo(key);
}

function getStepRows() {
  const [list] = screen.getAllByTestId('sortable-list').slice(-1);

  if (list === undefined) {
    throw new Error('No list with rows to drag is on the screen');
  }

  return list;
}
