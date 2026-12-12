import type { UpdateRoutineRequest } from '@run-my-day/core/routine';
import type {
  RoutineEditorApiInterface,
  RoutineEditorRejection,
  SaveRoutineResult,
} from '@run-my-day/core/routine-editor';

import { RoutineApiFake } from './routine-api.fake';

export class FailingRoutineSaveApiFake extends RoutineApiFake implements RoutineEditorApiInterface {
  private readonly failure: RoutineEditorRejection | SaveRoutineResult | Error;

  constructor(
    routines: ConstructorParameters<typeof RoutineApiFake>[0],
    failure: RoutineEditorRejection | SaveRoutineResult | Error
  ) {
    super(routines);
    this.failure = failure;
  }

  override async saveRoutine(request: UpdateRoutineRequest): Promise<SaveRoutineResult> {
    this.savedRequests.push(request);

    if (this.failure instanceof Error) {
      throw this.failure;
    }

    if (typeof this.failure === 'object') {
      return this.failure;
    }

    return { type: 'rejected', rejection: this.failure };
  }
}
