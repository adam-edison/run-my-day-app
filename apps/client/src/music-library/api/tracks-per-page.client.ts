import { defaultTracksPerPage, type TracksPerPage } from '@run-my-day/core/library-screen';

import type { TracksPerPageInterface } from '../music-library.domain';

export class TracksPerPageClient implements TracksPerPageInterface {
  read(): TracksPerPage {
    return defaultTracksPerPage;
  }

  save(): void {}
}
