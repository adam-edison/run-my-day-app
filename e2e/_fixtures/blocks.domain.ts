import type { GoogleServiceFake } from '../../apps/server/tests/_fakes/google/google-service.fake';

export type BlockContent = { routineId: string } | { taskViewId: string };

export interface BlockSetup {
  name: string;
  contents: BlockContent[];
}

export interface BlockPagesSetup {
  longName: string;
  routineId: string;
}

export interface CalendarBlockSetup {
  google: GoogleServiceFake;
  longName: string;
}
