import { act, render, screen } from '@testing-library/react-native';

import { apiClient } from '../../src/api/api.client';
import { HealthMessage } from '../../src/health/HealthMessage.component';

jest.mock('../../src/api/api.client', () => ({ apiClient: { health: jest.fn() } }));

const health = jest.mocked(apiClient.health);

describe('HealthMessage', () => {
  describe('when the server has not answered yet', () => {
    it('shows that it is getting the server version', async () => {
      health.mockReturnValue(new Promise(() => {}));
      await render(<HealthMessage />);
      const message = screen.getByText('Getting the server version');
      expect(message).toBeOnTheScreen();
    });
  });

  describe('when the server answers', () => {
    it('shows the version of the server', async () => {
      health.mockResolvedValue({ status: 'ok', version: '1.2.3' });
      await render(<HealthMessage />);
      const message = await screen.findByText('The server is running version 1.2.3');
      expect(message).toBeOnTheScreen();
    });
  });

  describe('when the server does not answer', () => {
    it('shows that the server is unreachable', async () => {
      health.mockRejectedValue(new Error('Network request failed'));
      await render(<HealthMessage />);
      const message = await screen.findByText('The server cannot be reached');
      expect(message).toBeOnTheScreen();
    });

    it('shows unreachable after ten seconds', async () => {
      jest.useFakeTimers();
      try {
        health.mockReturnValue(new Promise(() => {}));
        await render(<HealthMessage />);
        await act(() => jest.advanceTimersByTimeAsync(10_000));
        const message = screen.getByText('The server cannot be reached');
        expect(message).toBeOnTheScreen();
      } finally {
        jest.useRealTimers();
      }
    });
  });
});
