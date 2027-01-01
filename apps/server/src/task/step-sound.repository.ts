import { type StartSound, startSoundSchema, type Step } from '@run-my-day/core/task';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type { TrackRepositoryInterface } from '../playlist/playlist.domain';
import { track, trackColumns } from '../playlist/track.schema';
import { stepSound } from './step-sound.schema';
import type { StepSoundRepositoryInput, StepSoundRepositoryInterface } from './task.domain';

const SOUNDS_PER_INSERT = 1000;

const soundColumns = {
  stepId: stepSound.stepId,
  id: stepSound.id,
  type: stepSound.type,
  name: stepSound.builtInSound,
  ownSoundId: stepSound.ownSoundId,
  track: trackColumns,
};

export class StepSoundRepository implements StepSoundRepositoryInterface {
  private readonly transaction: DatabaseTransaction;
  private readonly trackRepository: TrackRepositoryInterface;

  constructor({ databaseTransaction, trackRepository }: StepSoundRepositoryInput) {
    this.transaction = databaseTransaction;
    this.trackRepository = trackRepository;
  }

  async insertStartSounds(steps: Step[], userId: string): Promise<void> {
    const rows = steps.flatMap(({ id: stepId, startSounds = [] }) =>
      startSounds.map((sound, position) => this.toRow(sound, { stepId, position, userId }))
    );
    const tracks = steps.flatMap(({ startSounds = [] }) =>
      startSounds.flatMap(sound => (sound.type === 'track' ? [sound.track] : []))
    );

    for (let start = 0; start < tracks.length; start += SOUNDS_PER_INSERT) {
      const pageTracks = tracks.slice(start, start + SOUNDS_PER_INSERT);
      await this.trackRepository.saveTracks(pageTracks, userId);
    }

    for (let start = 0; start < rows.length; start += SOUNDS_PER_INSERT) {
      const pageRows = rows.slice(start, start + SOUNDS_PER_INSERT);
      await this.transaction.insert(stepSound).values(pageRows);
    }
  }

  async findStartSounds(stepIds: string[], userId: string): Promise<Map<string, StartSound[]>> {
    const soundsByStep = new Map<string, StartSound[]>();

    if (stepIds.length === 0) {
      return soundsByStep;
    }

    const ownedByUser = eq(stepSound.userId, userId);
    const inSteps = inArray(stepSound.stepId, stepIds);
    const ownedInSteps = and(ownedByUser, inSteps);
    const isTrackOfSound = eq(track.id, stepSound.trackId);
    const rows = await this.transaction
      .select(soundColumns)
      .from(stepSound)
      .leftJoin(track, isTrackOfSound)
      .where(ownedInSteps)
      .orderBy(stepSound.position, stepSound.id);

    for (const { stepId, ...row } of rows) {
      const sounds = soundsByStep.get(stepId) ?? [];
      const sound = toStartSound(row);
      sounds.push(sound);
      soundsByStep.set(stepId, sounds);
    }

    return soundsByStep;
  }

  private toRow(
    sound: StartSound,
    place: { stepId: string; position: number; userId: string }
  ): typeof stepSound.$inferInsert {
    const { id, type } = sound;
    return {
      ...place,
      id,
      type,
      builtInSound: sound.type === 'builtInSound' ? sound.name : null,
      ownSoundId: sound.type === 'ownSound' ? sound.ownSoundId : null,
      trackId:
        sound.type === 'track' ? this.trackRepository.toTrackId(sound.track, place.userId) : null,
    };
  }
}

function toStartSound(row: Record<string, unknown>): StartSound {
  const filled = Object.entries(row).filter(([, value]) => value !== null);
  const fields = Object.fromEntries(filled);
  return startSoundSchema.parse(fields);
}
