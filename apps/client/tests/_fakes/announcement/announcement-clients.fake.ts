import type { AppClients } from '../../../src/app.domain';
import { AnnouncementPlayerFake } from './announcement-player.fake';
import { AnnouncementVolumeApiFake } from './announcement-volume-api.fake';
import { DefaultSoundApiFake } from './default-sound-api.fake';
import { SoundPickerFake } from './sound-picker.fake';
import { SpeechLibraryFake } from './speech-library.fake';
import { SpeechTextApiFake } from './speech-text-api.fake';
import { VoiceFake } from './voice.fake';

export type AnnouncementClients = Pick<
  AppClients,
  | 'voice'
  | 'speechLibrary'
  | 'speechTextApi'
  | 'announcementPlayer'
  | 'defaultSoundApi'
  | 'announcementVolumeApi'
  | 'soundPicker'
>;

export function createAnnouncementClientsFake({
  voice = new VoiceFake(),
  speechLibrary = new SpeechLibraryFake(),
  speechTextApi = new SpeechTextApiFake(),
  announcementPlayer = new AnnouncementPlayerFake(),
  defaultSoundApi = new DefaultSoundApiFake(),
  announcementVolumeApi = new AnnouncementVolumeApiFake(),
  soundPicker = new SoundPickerFake(),
}: Partial<AnnouncementClients>): AnnouncementClients {
  const soundClients = { announcementPlayer, defaultSoundApi, announcementVolumeApi, soundPicker };
  return { voice, speechLibrary, speechTextApi, ...soundClients };
}
