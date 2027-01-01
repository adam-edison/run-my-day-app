import type {
  CreateOwnSoundRequest,
  DeleteOwnSoundRequest,
  OwnSound,
  RenameOwnSoundRequest,
} from '@run-my-day/core/own-sound';
import { and, eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type { OwnSoundRepositoryInput, OwnSoundRepositoryInterface } from './own-sound.domain';
import { OwnSoundNotFoundError } from './own-sound.error';
import { ownSound } from './own-sound.schema';

const ownSoundColumns = { id: ownSound.id, createdAt: ownSound.createdAt, name: ownSound.name };

export class OwnSoundRepository implements OwnSoundRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: OwnSoundRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async createOwnSound(
    { operationId: id, name }: CreateOwnSoundRequest,
    userId: string
  ): Promise<void> {
    await this.transaction.insert(ownSound).values({ id, name, userId });
  }

  async findOwnSounds(userId: string): Promise<OwnSound[]> {
    const ownedByUser = eq(ownSound.userId, userId);
    const rows = await this.transaction
      .select(ownSoundColumns)
      .from(ownSound)
      .where(ownedByUser)
      .orderBy(ownSound.createdAt, ownSound.id);
    return rows.map(({ createdAt, ...row }) => ({ ...row, createdAt: createdAt.toISOString() }));
  }

  async renameOwnSound({ id, name }: RenameOwnSoundRequest, userId: string): Promise<void> {
    const matchesSound = ownedSound(id, userId);
    const renamed = await this.transaction
      .update(ownSound)
      .set({ name })
      .where(matchesSound)
      .returning({ id: ownSound.id });

    if (renamed.length === 0) {
      throw new OwnSoundNotFoundError();
    }
  }

  async deleteOwnSound({ id }: DeleteOwnSoundRequest, userId: string): Promise<void> {
    const matchesSound = ownedSound(id, userId);
    await this.transaction.delete(ownSound).where(matchesSound);
  }
}

function ownedSound(id: string, userId: string) {
  const matchesId = eq(ownSound.id, id);
  const ownedByUser = eq(ownSound.userId, userId);
  return and(matchesId, ownedByUser);
}
