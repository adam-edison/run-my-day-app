import type { MusicFolderSupport } from '@run-my-day/core/music-library-screen';
import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClipboardFake } from '../../_fakes/clipboard/clipboard.fake';
import { MusicFolderAccessFake } from '../../_fakes/music-library/music-folder-access.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

describe('music folders in a browser without a folder picker', () => {
  it('offers the instructions, and no folder buttons, in Brave on a computer', async () => {
    const musicFolderAccess = new MusicFolderAccessFake();
    jest.spyOn(musicFolderAccess, 'readSupport').mockReturnValue('needsBraveSetting');
    await openSettings(createAppClientsFake({ musicFolderAccess }), '/settings/music-library');

    expect(await screen.findByText('Show me how')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add folder' })).not.toBeOnTheScreen();
  });

  it.each<[MusicFolderSupport, string]>([
    [
      'needsChromeOnAndroid',
      "This browser can't read music folders. " +
        'Open Run My Day in Chrome on this phone to use your music.',
    ],
    ['unsupported', "This browser can't read music folders. Use Chrome or Brave on a computer."],
  ])('says which browser to use, with no buttons, when support is %s', async (support, text) => {
    const musicFolderAccess = new MusicFolderAccessFake();
    jest.spyOn(musicFolderAccess, 'readSupport').mockReturnValue(support);
    await openSettings(createAppClientsFake({ musicFolderAccess }), '/settings/music-library');

    expect(await screen.findByText(text)).toBeOnTheScreen();
    expect(screen.queryByText('Show me how')).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add folder' })).not.toBeOnTheScreen();
  });

  it('copies the address of the Brave setting, and says "Copied"', async () => {
    const clipboard = new ClipboardFake();
    await openSettings(createAppClientsFake({ clipboard }), '/brave-music-folders');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Copy' }));

    expect(await screen.findByRole('button', { name: 'Copied' })).toBeOnTheScreen();
    expect(clipboard.copiedTexts).toEqual(['brave://flags/#file-system-access-api']);
  });

  it('says to copy the address by hand when the browser refuses the copy', async () => {
    const clipboard = new ClipboardFake();
    jest.spyOn(clipboard, 'copyText').mockRejectedValue(new Error('The copy was refused'));
    await openSettings(createAppClientsFake({ clipboard }), '/brave-music-folders');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Copy' }));

    expect(
      await screen.findByText('The address could not be copied. Select it, and copy it yourself.')
    ).toBeOnTheScreen();
  });
});
