import { imageTypes } from '@run-my-day/core/task-image';

import { pickFile } from '../../form/pick-file';
import type { ImagePickerInterface } from '../task-image.domain';

export class ImagePickerClient implements ImagePickerInterface {
  pickImage(): Promise<File | null> {
    const accepted = imageTypes.join(',');
    return pickFile(accepted);
  }
}
