import { emptyAreaMemory, toShownArea } from '@run-my-day/core/area-pages';

import { navigationAreas } from '../../../src/navigation/navigation.domain';

describe('the lit button of the bottom bar', () => {
  it.each(navigationAreas.flatMap(({ name, pages }) => pages.map(({ path }) => ({ name, path }))))(
    'is $name on $path',
    ({ name, path }) => {
      const page = { name: path === '/' ? 'index' : `${path.slice(1)}/index` };

      expect(toShownArea({ routes: [page] }, emptyAreaMemory)).toBe(name);
    }
  );
});
