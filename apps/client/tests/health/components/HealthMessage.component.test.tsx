import { render, screen } from '@testing-library/react-native';

import { AppClientsContext } from '../../../src/app.context';
import { HealthMessage } from '../../../src/health/components/HealthMessage.component';
import { HealthApiFake } from '../../_fakes/health/health-api.fake';
import { UnendingHealthApiFake } from '../../_fakes/health/unending-health-api.fake';
import { createAppClientsWrapper } from '../../_fixtures/app-clients-provider';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';

describe('HealthMessage', () => {
  it('shows that it is getting the server version while waiting', async () => {
    const healthApi = new UnendingHealthApiFake();
    const clients = createAppClientsFake({ healthApi });

    await render(<HealthMessage />, { wrapper: createAppClientsWrapper(clients) });

    expect(screen.getByText('Getting the server version')).toBeOnTheScreen();
  });

  it('shows the version of the server', async () => {
    const healthApi = new HealthApiFake({ type: 'running', version: '1.2.3' });
    const clients = createAppClientsFake({ healthApi });

    await render(<HealthMessage />, { wrapper: createAppClientsWrapper(clients) });

    expect(await screen.findByText('The server is running version 1.2.3')).toBeOnTheScreen();
  });

  it('shows that the server is unreachable after a network error', async () => {
    const healthApi = new HealthApiFake({ type: 'unreachable' });
    const clients = createAppClientsFake({ healthApi });

    await render(<HealthMessage />, { wrapper: createAppClientsWrapper(clients) });

    expect(await screen.findByText('The server cannot be reached')).toBeOnTheScreen();
  });

  it('aborts the pending check on unmount and checks again on remount', async () => {
    const healthApi = new UnendingHealthApiFake();
    const checkHealth = jest.spyOn(healthApi, 'checkHealth');
    const clients = createAppClientsFake({ healthApi });
    const wrapper = createAppClientsWrapper(clients);

    const view = await render(<HealthMessage />, { wrapper });
    const [firstCall] = checkHealth.mock.calls;
    expect(firstCall?.[0].aborted).toBe(false);

    await view.unmount();

    expect(firstCall?.[0].aborted).toBe(true);

    await render(<HealthMessage />, { wrapper });
    const [, secondCall] = checkHealth.mock.calls;

    expect(checkHealth).toHaveBeenCalledTimes(2);
    expect(secondCall?.[0].aborted).toBe(false);
    expect(screen.getByText('Getting the server version')).toBeOnTheScreen();
  });

  it('shows that it is checking again when the health adapter changes', async () => {
    const runningHealthApi = new HealthApiFake({ type: 'running', version: '1.2.3' });
    const unendingHealthApi = new UnendingHealthApiFake();
    const first = createAppClientsFake({ healthApi: runningHealthApi });
    const second = createAppClientsFake({ healthApi: unendingHealthApi });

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
