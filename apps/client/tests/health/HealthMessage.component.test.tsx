import { render, screen } from '@testing-library/react-native';

import { HealthMessage } from '../../src/health/HealthMessage.component';
import { createAppClientsWrapper } from '../_fixtures/app-clients-provider';
import { createAppClientsFake } from '../_fixtures/app-clients.fake';

const clients = createAppClientsFake();
const wrapper = createAppClientsWrapper(clients);
const health = clients.healthApi.checkHealth;

describe('HealthMessage', () => {
  describe('when the server has not answered yet', () => {
    it('shows that it is getting the server version', async () => {
      health.mockReturnValue(new Promise(() => {}));
      await render(<HealthMessage />, { wrapper });
      const message = screen.getByText('Getting the server version');
      expect(message).toBeOnTheScreen();
    });
  });

  describe('when the server answers', () => {
    it('shows the version of the server', async () => {
      health.mockResolvedValue({ status: 'ok', version: '1.2.3' });
      await render(<HealthMessage />, { wrapper });
      const message = await screen.findByText('The server is running version 1.2.3');
      expect(message).toBeOnTheScreen();
    });
  });

  describe('when the server does not answer', () => {
    it('shows that the server is unreachable', async () => {
      health.mockRejectedValue(new Error('Network request failed'));
      await render(<HealthMessage />, { wrapper });
      const message = await screen.findByText('The server cannot be reached');
      expect(message).toBeOnTheScreen();
    });
  });
});
