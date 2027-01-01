import { DerivedIdClient } from '../../src/activity-log/derived-id.client';
import { TrackRepository } from '../../src/playlist/track.repository';
import { StepSoundRepository } from '../../src/task/step-sound.repository';
import { StepGroupRepository } from '../../src/task/step-group.repository';
import type { DatabaseTransaction } from '../../src/database/database.domain';
import { TaskTagRepository } from '../../src/task/task-tag.repository';
import { TaskRepository } from '../../src/task/task.repository';

export function createTaskRepository(databaseTransaction: DatabaseTransaction): TaskRepository {
  const stepGroupRepository = new StepGroupRepository({ databaseTransaction });
  const taskTagRepository = new TaskTagRepository({ databaseTransaction });
  const derivedIdClient = new DerivedIdClient();
  const trackRepository = new TrackRepository({ databaseTransaction, derivedIdClient });
  const stepSoundRepository = new StepSoundRepository({ databaseTransaction, trackRepository });
  return new TaskRepository({
    databaseTransaction,
    stepGroupRepository,
    stepSoundRepository,
    taskTagRepository,
    trackRepository,
  });
}
