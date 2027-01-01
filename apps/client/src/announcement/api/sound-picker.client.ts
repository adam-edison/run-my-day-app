import { pickFile } from '../../form/pick-file';
import type { MusicTagsInterface } from '../../music-library/music-library.domain';
import type {
  PickedFile,
  SoundPickerClientInput,
  SoundPickerInterface,
} from '../default-sound.domain';
import { readSoundFile } from '../sound-file-reader';

const ACCEPTED_FILES = 'audio/*,.mp3,.m4a,.aac,.wav,.aif,.aiff,.flac,.ogg,.opus';

export class SoundPickerClient implements SoundPickerInterface {
  private readonly musicTags: MusicTagsInterface;

  constructor({ musicTags }: SoundPickerClientInput) {
    this.musicTags = musicTags;
  }

  async pickSound(): Promise<PickedFile | null> {
    const file = await pickFile(ACCEPTED_FILES);

    if (file === null) {
      return null;
    }

    const sound = await readSoundFile(file);

    if (sound === null) {
      return { type: 'notASound' };
    }

    const read = await this.musicTags.readTags(file);
    const title = read.type === 'read' ? read.tags.title : undefined;
    return { type: 'sound', sound: { ...sound, name: file.name, title } };
  }
}
