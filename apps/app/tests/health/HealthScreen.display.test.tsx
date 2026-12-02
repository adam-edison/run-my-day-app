import { render, screen } from '@testing-library/react-native';

import { apiClient } from '../../src/api/api-client';
import { HealthScreen } from '../../src/health/HealthScreen';

jest.mock('../../src/api/api-client', () => ({ apiClient: { health: jest.fn() } }));

const health = jest.mocked(apiClient.health);

describe('when the server has not answered yet', () => {
  it('shows that the check is running', async () => {
    health.mockReturnValue(new Promise(() => {}));
    await render(<HealthScreen />);
    const message = screen.getByText('Checking the server');
    expect(message).toBeOnTheScreen();
  });
});

describe('when the server answers', () => {
  it('shows the version of the server', async () => {
    health.mockResolvedValue({ status: 'ok', version: '1.2.3' });
    await render(<HealthScreen />);
    const message = await screen.findByText('The server is running version 1.2.3');
    expect(message).toBeOnTheScreen();
  });
});

describe('when the server does not answer', () => {
  it('shows that the server is unreachable', async () => {
    health.mockRejectedValue(new Error('Network request failed'));
    await render(<HealthScreen />);
    const message = await screen.findByText('The server cannot be reached');
    expect(message).toBeOnTheScreen();
  });
});
