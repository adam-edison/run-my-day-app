import { asClass } from 'awilix';

import { AgeClient } from './backup/age.client';
import { BackupFolderClient } from './backup/backup-folder.client';
import { TarClient } from './backup/tar.client';
import { S3ImageStorageClient } from './image-storage/s3-image-storage.client';

export const backupClientRegistrations = {
  ageClient: asClass(AgeClient).singleton(),
  archiveClient: asClass(TarClient).singleton(),
  backupFolderClient: asClass(BackupFolderClient).singleton(),
  imageStorageClient: asClass(S3ImageStorageClient)
    .singleton()
    .disposer(imageStorageClient => imageStorageClient.close()),
};
