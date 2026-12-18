import type { ImagePickerInterface } from '../../../src/task-image/task-image.domain';

export class ImagePickerFake implements ImagePickerInterface {
  private readonly images: (File | null)[];

  constructor(images: (File | null)[] = []) {
    this.images = [...images];
  }

  async pickImage(): Promise<File | null> {
    return this.images.shift() ?? null;
  }
}
