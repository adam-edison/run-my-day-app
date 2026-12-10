import { randomUUID } from 'node:crypto';

import { TestUserRepository } from '../../_repositories/test-user.repository';
import { createOwnerDatabaseClient } from './test-database';

export async function createTestUser(): Promise<string> {
  const email = `${randomUUID()}@example.com`;
  const databaseClient = createOwnerDatabaseClient();
  const userRepository = new TestUserRepository({ databaseClient });
  return userRepository.createUser({ name: 'Test user', email });
}

export async function deleteTestUser(userId: string): Promise<void> {
  const databaseClient = createOwnerDatabaseClient();
  const userRepository = new TestUserRepository({ databaseClient });
  await userRepository.deleteUser(userId);
}
