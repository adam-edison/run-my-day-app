import { act, render, screen } from '@testing-library/react-native';

import { apiClient } from '../../src/api/api.client';
import { AuthenticationSendingProvider } from '../../src/authentication/AuthenticationSendingProvider.component';
import { HealthScreen } from '../../src/health/HealthScreen.screen';

jest.mock('../../src/api/api.client', () => ({ apiClient: { health: jest.fn() } }));
jest.mock('../../src/authentication/authentication.client', () => ({ authenticationClient: {} }));

const health = jest.mocked(apiClient.health);

describe('HealthScreen', () => {
  describe('when the server has not answered yet', () => {
    it('shows that it is getting the server version', async () => {
      health.mockReturnValue(new Promise(() => {}));
      await render(<HealthScreen />, { wrapper: AuthenticationSendingProvider });
      const message = screen.getByText('Getting the server version');
      expect(message).toBeOnTheScreen();
    });
  });

  describe('when the server answers', () => {
    it('shows the version of the server', async () => {
      health.mockResolvedValue({ status: 'ok', version: '1.2.3' });
      await render(<HealthScreen />, { wrapper: AuthenticationSendingProvider });
      const message = await screen.findByText('The server is running version 1.2.3');
      expect(message).toBeOnTheScreen();
    });
  });

  describe('when the server does not answer', () => {
    it('shows that the server is unreachable', async () => {
      health.mockRejectedValue(new Error('Network request failed'));
      await render(<HealthScreen />, { wrapper: AuthenticationSendingProvider });
      const message = await screen.findByText('The server cannot be reached');
      expect(message).toBeOnTheScreen();
    });

    it('shows unreachable after ten seconds', async () => {
      jest.useFakeTimers();
      try {
        health.mockReturnValue(new Promise(() => {}));
        await render(<HealthScreen />, { wrapper: AuthenticationSendingProvider });
        await act(() => jest.advanceTimersByTimeAsync(10_000));
        const message = screen.getByText('The server cannot be reached');
        expect(message).toBeOnTheScreen();
      } finally {
        jest.useRealTimers();
      }
    });
  });
});
