import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Dialog } from '../../../src/layout/components/Dialog.component';

describe('a dialog whose middle scrolls', () => {
  it('shows the scroll arrow only while content is hidden below', async () => {
    await render(
      <Dialog title="Choose" isOpen footer={<Text>Footer</Text>} onClose={() => undefined}>
        <Text>Middle</Text>
      </Dialog>
    );
    const middle = screen.getByText('Middle');

    const arrowName = { name: 'Scroll to the bottom' };

    expect(screen.queryByRole('button', arrowName)).toBeNull();
    await fireEvent(middle, 'layout', { nativeEvent: { layout: { height: 300 } } });
    await fireEvent(middle, 'contentSizeChange', 360, 500);
    expect(screen.getByRole('button', arrowName)).toBeOnTheScreen();
    await fireEvent.scroll(middle, { nativeEvent: { contentOffset: { y: 200 } } });
    expect(screen.queryByRole('button', arrowName)).toBeNull();
  });
});
