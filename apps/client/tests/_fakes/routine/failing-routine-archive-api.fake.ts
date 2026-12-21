import type { RoutineIdRequest } from '@run-my-day/core/routine';
import type { ArchiveRoutineResult } from '@run-my-day/core/routine-editor';

import { RoutineApiFake } from './routine-api.fake';

export class FailingRoutineArchiveApiFake extends RoutineApiFake {
  protected override async setArchived(
    { id }: RoutineIdRequest,
    isArchived: boolean
  ): Promise<ArchiveRoutineResult> {
    this.archiveRequests.push({ id, isArchived });
    throw new TypeError('Failed to fetch');
  }
}
