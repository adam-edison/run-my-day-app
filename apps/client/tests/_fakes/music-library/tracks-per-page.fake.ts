import { defaultTracksPerPage, type TracksPerPage } from '@run-my-day/core/library-screen';

import type { TracksPerPageInterface } from '../../../src/music-library/music-library.domain';

export class TracksPerPageFake implements TracksPerPageInterface {
  private choice: TracksPerPage = defaultTracksPerPage;

  read(): TracksPerPage {
    return this.choice;
  }

  save(choice: TracksPerPage): void {
    this.choice = choice;
  }
}
