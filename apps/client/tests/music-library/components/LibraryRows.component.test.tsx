import { screen } from 'expo-router/testing-library';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { ThemeChoiceFake } from '../../_fakes/theme/theme-choice.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the rows of the library list', () => {
  it.each([
    { theme: 'light', plain: '#FFFDF8', striped: '#F9F4E9' },
    { theme: 'dark', plain: '#333333', striped: '#434343' },
  ] as const)(
    'have the background $plain, and $striped on every second row, in the $theme theme',
    async ({ theme, plain, striped }) => {
      const tracks = [
        toCatalogTrack('a.mp3', { title: 'Burning Heart' }),
        toCatalogTrack('b.mp3', { title: 'Green Hour' }),
        toCatalogTrack('c.mp3', { title: 'Slow Kettle' }),
      ];
      const musicCatalog = new MusicCatalogFake([], [], tracks);
      const themeChoice = new ThemeChoiceFake(theme);
      await openTasks(createAppClientsFake({ musicCatalog, themeChoice }), '/library');

      const first = await screen.findByLabelText('Add Burning Heart to a playlist');
      const second = screen.getByLabelText('Add Green Hour to a playlist');
      const third = screen.getByLabelText('Add Slow Kettle to a playlist');

      expect(first.parent).toHaveStyle({ backgroundColor: plain });
      expect(second.parent).toHaveStyle({ backgroundColor: striped });
      expect(third.parent).toHaveStyle({ backgroundColor: plain });
    }
  );
});
