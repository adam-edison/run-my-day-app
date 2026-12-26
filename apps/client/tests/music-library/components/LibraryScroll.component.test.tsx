import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { FlatList } from 'react-native';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { openTasks } from '../../_fixtures/task/task-routes';
import { closeSheet, openSorts } from '../../_fixtures/task-view/view-tools';

describe('the scroll position of the library list', () => {
  it('scrolls the list to its top after a sort, after Clear, and after a search', async () => {
    const tracks = Array.from({ length: 60 }, (_, index) => toCatalogTrack(`${index}.mp3`));
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    const scrollToOffset = jest.spyOn(FlatList.prototype, 'scrollToOffset');
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');
    const user = userEvent.setup();
    await screen.findByRole('button', { name: 'More' });

    await openSorts(user);
    expect(scrollToOffset).not.toHaveBeenCalled();
    await user.press(screen.getByRole('button', { name: 'Add sort' }));
    expect(scrollToOffset.mock.calls).toEqual([[{ offset: 0, animated: false }]]);
    await closeSheet(user);

    await user.press(screen.getByRole('button', { name: 'Clear' }));
    expect(scrollToOffset).toHaveBeenCalledTimes(2);

    await user.press(screen.getByRole('button', { name: 'Search tracks' }));
    await user.type(screen.getByLabelText('Search tracks'), '5');
    expect(scrollToOffset).toHaveBeenCalledTimes(3);
    expect(scrollToOffset).toHaveBeenLastCalledWith({ offset: 0, animated: false });
    scrollToOffset.mockRestore();
  });

  it('scrolls the list to its top after Next', async () => {
    const tracks = Array.from({ length: 120 }, (_, index) => toCatalogTrack(`${index}.mp3`));
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    const scrollToOffset = jest.spyOn(FlatList.prototype, 'scrollToOffset');
    await openTasks(createAppClientsFake({ musicCatalog }), '/library');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Next' }));

    expect(scrollToOffset.mock.calls).toEqual([[{ offset: 0, animated: false }]]);
    scrollToOffset.mockRestore();
  });
});
