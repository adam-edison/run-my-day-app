import { imageTypes } from '@run-my-day/core/task-image';

import type { ImagePickerInterface } from '../task-image.domain';

export class ImagePickerClient implements ImagePickerInterface {
  pickImage(): Promise<File | null> {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = imageTypes.join(',');

    const chosen = new Promise<File | null>(resolve => {
      input.addEventListener('change', () => resolve(input.files?.[0] ?? null), { once: true });
      input.addEventListener('cancel', () => resolve(null), { once: true });
    });
    input.click();
    return chosen;
  }
}
