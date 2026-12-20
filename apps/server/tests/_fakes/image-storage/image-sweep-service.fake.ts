import type { ImageSweepServiceInterface } from '../../../src/image-storage/image-storage.domain';

export class ImageSweepServiceFake implements ImageSweepServiceInterface {
  private readonly deletedCount: number;

  constructor(deletedCount = 0) {
    this.deletedCount = deletedCount;
  }

  async deleteUnusedImages(): Promise<number> {
    return this.deletedCount;
  }
}
