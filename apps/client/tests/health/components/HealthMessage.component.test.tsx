import { render, screen } from '@testing-library/react-native';

import { ServerRequestError } from '../../../src/server-connection/server-connection.error';
import { AppClientsContext } from '../../../src/app.context';
import { HealthMessage } from '../../../src/health/components/HealthMessage.component';
import { createAppClientsWrapper } from '../../_fixtures/app-clients-provider';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';

describe('HealthMessage', () => {
  it('shows that it is getting the server version while waiting', async () => {
    const clients = createAppClientsFake();
    clients.healthApi.checkHealth.mockReturnValue(new Promise(() => {}));

    await render(<HealthMessage />, { wrapper: createAppClientsWrapper(clients) });

    expect(screen.getByText('Getting the server version')).toBeOnTheScreen();
  });

  it('shows the version of the server', async () => {
    const clients = createAppClientsFake();
    clients.healthApi.checkHealth.mockResolvedValue({ status: 'ok', version: '1.2.3' });

    await render(<HealthMessage />, { wrapper: createAppClientsWrapper(clients) });

    expect(await screen.findByText('The server is running version 1.2.3')).toBeOnTheScreen();
  });

  it('shows that the server is unreachable after a network error', async () => {
    const clients = createAppClientsFake();
    clients.healthApi.checkHealth.mockRejectedValue(
      new ServerRequestError(new TypeError('Failed to fetch'))
    );

    await render(<HealthMessage />, { wrapper: createAppClientsWrapper(clients) });

    expect(await screen.findByText('The server cannot be reached')).toBeOnTheScreen();
  });

  it('shows that it is checking again when the health adapter changes', async () => {
    const first = createAppClientsFake();
    first.healthApi.checkHealth.mockResolvedValue({ status: 'ok', version: '1.2.3' });
    const second = createAppClientsFake();
    second.healthApi.checkHealth.mockReturnValue(new Promise(() => {}));

    const view = await render(
      <AppClientsContext value={first}>
        <HealthMessage />
      </AppClientsContext>
    );

    expect(await screen.findByText('The server is running version 1.2.3')).toBeOnTheScreen();

    await view.rerender(
      <AppClientsContext value={second}>
        <HealthMessage />
      </AppClientsContext>
    );

    expect(screen.getByText('Getting the server version')).toBeOnTheScreen();
  });
});
