import { act, screen, userEvent, within } from '@testing-library/react-native';

import { MediaButtonsApiFake } from '../../_fakes/media-buttons/media-buttons-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';
import { chooseAction } from '../../_fixtures/media-buttons/media-button-run';

describe('Media buttons in Settings', () => {
  it('opens from Settings, and shows what each button does at first', async () => {
    await openSettings(createAppClientsFake());

    await userEvent.setup().press(await screen.findByRole('link', { name: 'Media buttons' }));

    expect(
      await screen.findByRole('button', { name: 'Play/pause, Pause or resume' })
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Next track, Mark the step done' })
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Previous track, Add 1 min' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Fast forward, Skip the step' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Rewind, Do nothing' })).toBeOnTheScreen();
  });

  it.each(['Play/pause', 'Next track', 'Previous track', 'Fast forward', 'Rewind'])(
    'lists all nine actions for %s',
    async button => {
      await openSettings(createAppClientsFake(), '/settings/media-buttons');

      await userEvent
        .setup()
        .press(await screen.findByRole('button', { name: new RegExp(`^${button}, `) }));

      const items = await screen.findAllByRole('menuitem');
      expect(items.map(item => item.props['aria-label'] ?? item.props.accessibilityLabel)).toEqual([
        'Mark the step done',
        'Pause or resume',
        'Pause for a set time',
        'Add time',
        'Skip the step',
        'Skip the whole task',
        'Stop the run',
        'Keep the screen on or off',
        'Do nothing',
      ]);
    }
  );

  it('saves "Skip the whole task" for rewind', async () => {
    const user = userEvent.setup();
    const mediaButtonsApi = new MediaButtonsApiFake();
    await openSettings(createAppClientsFake({ mediaButtonsApi }), '/settings/media-buttons');

    await chooseAction(user, 'Rewind', 'Skip the whole task');

    expect(
      await screen.findByRole('button', { name: 'Rewind, Skip the whole task' })
    ).toBeOnTheScreen();
    expect((await mediaButtonsApi.readMediaButtons()).rewind).toEqual({ type: 'skipTask' });
  });

  it('asks for the length of "Add time", and shows 1 min 30 s', async () => {
    const user = userEvent.setup();
    await openSettings(createAppClientsFake(), '/settings/media-buttons');

    await chooseAction(user, 'Rewind', 'Add time');
    const dialog = within(await screen.findByLabelText('Add time'));
    for (const digit of '130') {
      await user.press(dialog.getByRole('button', { name: digit }));
    }
    await user.press(dialog.getByRole('button', { name: 'Choose' }));

    expect(await screen.findByRole('button', { name: 'Rewind, Add 1 min 30 s' })).toBeOnTheScreen();
  });

  it('keeps the earlier action when the length is empty, and after the dialog closes', async () => {
    const user = userEvent.setup();
    const mediaButtonsApi = new MediaButtonsApiFake();
    await openSettings(createAppClientsFake({ mediaButtonsApi }), '/settings/media-buttons');

    await chooseAction(user, 'Rewind', 'Pause for a set time');
    const dialog = within(await screen.findByLabelText('Pause for a set time'));
    await user.press(dialog.getByRole('button', { name: 'Choose' }));
    const error = await screen.findByRole('alert');
    await user.press(dialog.getByRole('button', { name: 'Close' }));

    expect(error).toHaveTextContent(/at least 1 second/);
    expect(screen.getByRole('button', { name: 'Rewind, Do nothing' })).toBeOnTheScreen();
    expect((await mediaButtonsApi.readMediaButtons()).rewind).toEqual({ type: 'doNothing' });
  });

  it('shows a choice from another device after the next copy from the server', async () => {
    const mediaButtonsApi = new MediaButtonsApiFake();
    const clients = createAppClientsFake({ mediaButtonsApi });
    await openSettings(clients, '/settings/media-buttons');
    await screen.findByRole('button', { name: 'Rewind, Do nothing' });
    await mediaButtonsApi.saveMediaButton({ button: 'rewind', action: { type: 'stopRun' } });

    await act(async () => clients.deviceData.notify('copyReplaced'));

    expect(await screen.findByRole('button', { name: 'Rewind, Stop the run' })).toBeOnTheScreen();
  });

  it('says that a choice was not saved, and shows the saved action again', async () => {
    const user = userEvent.setup();
    const mediaButtonsApi = new MediaButtonsApiFake();
    await openSettings(createAppClientsFake({ mediaButtonsApi }), '/settings/media-buttons');
    await screen.findByRole('button', { name: 'Rewind, Do nothing' });
    mediaButtonsApi.isFailing = true;

    await chooseAction(user, 'Rewind', 'Stop the run');

    expect(
      await screen.findByText('Your choice was not saved. Choose it again.')
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Rewind, Do nothing' })).toBeOnTheScreen();
  });

  it('offers to load the settings again after a failed load', async () => {
    const mediaButtonsApi = new MediaButtonsApiFake({ rewind: { type: 'stopRun' } });
    mediaButtonsApi.isFailing = true;
    await openSettings(createAppClientsFake({ mediaButtonsApi }), '/settings/media-buttons');
    await screen.findByText('Your settings could not be loaded.');
    mediaButtonsApi.isFailing = false;

    await userEvent.setup().press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('button', { name: 'Rewind, Stop the run' })).toBeOnTheScreen();
  });
});
