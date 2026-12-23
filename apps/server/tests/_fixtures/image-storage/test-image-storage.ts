import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

import { GenericContainer, type StartedTestContainer, Wait } from 'testcontainers';

import { S3ImageStorageClient } from '../../../src/image-storage/s3-image-storage.client';
import { findContainerAddress } from '../container-address';
import type { DatabaseTestSettings } from '../database/database.domain';
import { toDatabaseTestConfig } from '../server-config';
import type { ImageStorageTestSettings, TestImageStorage } from './image-storage.domain';

const GARAGE_IMAGE = 'dxflrs/garage:v2.6.0';
const GARAGE_CONFIG_PATH = resolve(import.meta.dirname, '../../../../../docker/garage/garage.toml');
const S3_PORT = 3900;
const BUCKET = 'run-my-day-images';

export function openTestImageStorage(
  databaseSettings: DatabaseTestSettings,
  imageStorageSettings: ImageStorageTestSettings
): S3ImageStorageClient {
  const config = toDatabaseTestConfig(databaseSettings, imageStorageSettings);
  return new S3ImageStorageClient({ config });
}

export async function startTestImageStorage(): Promise<TestImageStorage> {
  const accessKeyId = `GK${randomBytes(12).toString('hex')}`;
  const secretAccessKey = randomBytes(32).toString('hex');
  const container = await new GenericContainer(GARAGE_IMAGE)
    .withCopyFilesToContainer([{ source: GARAGE_CONFIG_PATH, target: '/etc/garage.toml' }])
    .withEnvironment({
      GARAGE_RPC_SECRET: randomBytes(32).toString('hex'),
      GARAGE_DEFAULT_ACCESS_KEY: accessKeyId,
      GARAGE_DEFAULT_SECRET_KEY: secretAccessKey,
      GARAGE_DEFAULT_BUCKET: BUCKET,
    })
    .withCommand(['/garage', 'server', '--single-node', '--default-bucket'])
    .withExposedPorts(S3_PORT)
    .withWaitStrategy(Wait.forLogMessage(/S3 API server listening/))
    .start();
  const settings = toImageStorageTestSettings(container, accessKeyId, secretAccessKey);
  return { settings, stop: stopContainer.bind(undefined, container) };
}

async function stopContainer(container: StartedTestContainer): Promise<void> {
  await container.stop();
}

function toImageStorageTestSettings(
  container: StartedTestContainer,
  accessKeyId: string,
  secretAccessKey: string
): ImageStorageTestSettings {
  const endpoint = new URL('http://localhost');
  const { host, port } = findContainerAddress(container, S3_PORT);
  endpoint.hostname = host;
  endpoint.port = String(port);
  return {
    IMAGE_STORAGE_ENDPOINT: endpoint.origin,
    IMAGE_STORAGE_REGION: 'garage',
    IMAGE_STORAGE_BUCKET: BUCKET,
    IMAGE_STORAGE_ACCESS_KEY_ID: accessKeyId,
    IMAGE_STORAGE_SECRET_ACCESS_KEY: secretAccessKey,
  };
}
