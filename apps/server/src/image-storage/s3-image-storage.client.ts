import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

import type {
  ImageStorageClientInput,
  ImageStorageClientInterface,
  StoredImage,
  StoredImageKey,
} from './image-storage.domain';

const DELETE_BATCH_SIZE = 1000;

export class S3ImageStorageClient implements ImageStorageClientInterface {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor({ config }: ImageStorageClientInput) {
    const { endpoint, region, bucket, accessKeyId, secretAccessKey } = config.imageStorage;
    this.bucket = bucket;
    this.client = new S3Client({
      endpoint,
      region,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    });
  }

  async putImage({ key, bytes, contentType }: StoredImage): Promise<void> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: bytes,
      ContentType: contentType,
    });
    await this.client.send(command);
  }

  async readImage(key: string): Promise<Uint8Array> {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    const { Body } = await this.client.send(command);

    if (Body === undefined) {
      throw new Error(`The image storage returned no bytes for ${key}.`);
    }

    return Body.transformToByteArray();
  }

  async listImageKeys(): Promise<StoredImageKey[]> {
    const keys: StoredImageKey[] = [];
    let continuationToken: string | undefined;

    do {
      const command = new ListObjectsV2Command({
        Bucket: this.bucket,
        ContinuationToken: continuationToken,
      });
      const page = await this.client.send(command);
      const contents = page.Contents ?? [];
      keys.push(...contents.flatMap(toStoredImageKey));
      continuationToken = page.NextContinuationToken;
    } while (continuationToken !== undefined);

    return keys;
  }

  async deleteImages(keys: string[]): Promise<void> {
    for (let start = 0; start < keys.length; start += DELETE_BATCH_SIZE) {
      const batch = keys.slice(start, start + DELETE_BATCH_SIZE);
      const objects = batch.map(key => ({ Key: key }));
      const command = new DeleteObjectsCommand({
        Bucket: this.bucket,
        Delete: { Objects: objects, Quiet: true },
      });
      await this.client.send(command);
    }
  }

  close(): void {
    this.client.destroy();
  }
}

function toStoredImageKey({
  Key,
  LastModified,
}: {
  Key?: string;
  LastModified?: Date;
}): StoredImageKey[] {
  return Key === undefined ? [] : [{ key: Key, storedAt: LastModified ?? new Date(0) }];
}
