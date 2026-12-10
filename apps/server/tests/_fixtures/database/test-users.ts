import { randomUUID } from 'node:crypto';

import { TestUserRepository } from '../../_repositories/test-user.repository';
import { createOwnerDatabaseClient } from './test-database';

export async function createTestUser(): Promise<string> {
  const userId = randomUUID();
  const databaseClient = createOwnerDatabaseClient();
  const userRepository = new TestUserRepository({ databaseClient });
  await userRepository.createUser({
    userId,
    name: `User ${userId}`,
    email: `${userId}@example.com`,
  });
  return userId;
}

export async function deleteTestUser(userId: string): Promise<void> {
  const databaseClient = createOwnerDatabaseClient();
  const userRepository = new TestUserRepository({ databaseClient });
  await userRepository.deleteUser(userId);
}
