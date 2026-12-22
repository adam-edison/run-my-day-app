import {
  defaultTracksPerPage,
  toTracksPerPage,
  type TracksPerPage,
} from '@run-my-day/core/library-screen';

import type { TracksPerPageInterface } from '../music-library.domain';

const TRACKS_PER_PAGE_KEY = 'run-my-day-tracks-per-page';

export class TracksPerPageClient implements TracksPerPageInterface {
  read(): TracksPerPage {
    try {
      const storedChoice = localStorage.getItem(TRACKS_PER_PAGE_KEY);
      return toTracksPerPage(storedChoice);
    } catch {
      return defaultTracksPerPage;
    }
  }

  save(choice: TracksPerPage): void {
    try {
      const storedChoice = String(choice);
      localStorage.setItem(TRACKS_PER_PAGE_KEY, storedChoice);
    } catch {
      return;
    }
  }
}
