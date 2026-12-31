import type {
  PickedFile,
  SoundPickerInterface,
} from '../../../src/announcement/default-sound.domain';

export class SoundPickerFake implements SoundPickerInterface {
  private readonly files: (PickedFile | null)[];

  constructor(files: (PickedFile | null)[] = []) {
    this.files = [...files];
  }

  async pickSound(): Promise<PickedFile | null> {
    return this.files.shift() ?? null;
  }
}
