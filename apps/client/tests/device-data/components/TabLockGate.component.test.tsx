import { render, screen, userEvent } from '@testing-library/react-native';
import { Text } from 'react-native';

import { TabLockGate } from '../../../src/device-data/components/TabLockGate.component';
import { TabLockFake } from '../../_fakes/device-data/tab-lock.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { createAppClientsWrapper } from '../../_fixtures/app-clients-provider';

describe('the app in a second tab', () => {
  it('shows only the message and Use here, and the app after Use here is pressed', async () => {
    const clients = { ...createAppClientsFake(), tabLock: new TabLockFake() };
    await render(
      <TabLockGate>
        <Text>Call the bank</Text>
      </TabLockGate>,
      { wrapper: createAppClientsWrapper(clients) }
    );

    expect(screen.getByText('Run My Day is open in another tab.')).toBeOnTheScreen();
    expect(screen.queryByText('Call the bank')).not.toBeOnTheScreen();

    await userEvent.setup().press(screen.getByRole('button', { name: 'Use here' }));

    expect(screen.getByText('Call the bank')).toBeOnTheScreen();
    expect(screen.queryByText('Run My Day is open in another tab.')).not.toBeOnTheScreen();
  });
});
