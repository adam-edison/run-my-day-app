import type { ClockClientInterface } from '../clock/clock.domain';
import type {
  ImageStorageClientInterface,
  ImageSweepServiceInterface,
  StoredImageKeyRepositoryInterface,
} from './image-storage.domain';

const UNSAVED_IMAGE_GRACE_MILLISECONDS = 3_600_000;

interface ImageSweepServiceInput {
  imageStorageClient: ImageStorageClientInterface;
  storedImageKeyRepository: StoredImageKeyRepositoryInterface;
  clockClient: ClockClientInterface;
}

export class ImageSweepService implements ImageSweepServiceInterface {
  private readonly imageStorageClient: ImageStorageClientInterface;
  private readonly storedImageKeyRepository: StoredImageKeyRepositoryInterface;
  private readonly clockClient: ClockClientInterface;

  constructor(input: ImageSweepServiceInput) {
    this.imageStorageClient = input.imageStorageClient;
    this.storedImageKeyRepository = input.storedImageKeyRepository;
    this.clockClient = input.clockClient;
  }

  async deleteUnusedImages(): Promise<number> {
    const storedImages = await this.imageStorageClient.listImageKeys();
    const storageKeys = await this.storedImageKeyRepository.listStorageKeys();
    const usedKeys = new Set(storageKeys);
    const oldestUnsaved = this.clockClient.now().getTime() - UNSAVED_IMAGE_GRACE_MILLISECONDS;
    const unusedKeys = storedImages
      .filter(({ key, storedAt }) => !usedKeys.has(key) && storedAt.getTime() < oldestUnsaved)
      .map(({ key }) => key);
    await this.imageStorageClient.deleteImages(unusedKeys);
    return unusedKeys.length;
  }
}
