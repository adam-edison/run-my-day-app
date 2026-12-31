import { pickFile } from '../../form/pick-file';
import type { PickedFile, SoundPickerInterface } from '../default-sound.domain';
import { readSoundFile } from '../sound-file-reader';

const ACCEPTED_FILES = 'audio/*,.mp3,.m4a,.aac,.wav,.aif,.aiff,.flac,.ogg,.opus';

export class SoundPickerClient implements SoundPickerInterface {
  async pickSound(): Promise<PickedFile | null> {
    const file = await pickFile(ACCEPTED_FILES);

    if (file === null) {
      return null;
    }

    const sound = await readSoundFile(file);
    return sound === null
      ? { type: 'notASound' }
      : { type: 'sound', sound: { ...sound, name: file.name } };
  }
}
