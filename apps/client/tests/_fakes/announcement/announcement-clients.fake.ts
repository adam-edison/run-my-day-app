import type { AppClients } from '../../../src/app.domain';
import { AnnouncementPlayerFake } from './announcement-player.fake';
import { AnnouncementSettingsApiFake } from './announcement-settings-api.fake';
import { AnnouncementVolumeApiFake } from './announcement-volume-api.fake';
import { DefaultSoundApiFake } from './default-sound-api.fake';
import { SoundPickerFake } from './sound-picker.fake';
import { SpaceLimitFake } from './space-limit.fake';
import { SpeechLibraryFake } from './speech-library.fake';
import { SpeechTextApiFake } from './speech-text-api.fake';
import { VoiceFake } from './voice.fake';

export type AnnouncementClients = Pick<
  AppClients,
  | 'spaceLimit'
  | 'voice'
  | 'speechLibrary'
  | 'speechTextApi'
  | 'announcementPlayer'
  | 'announcementSettingsApi'
  | 'defaultSoundApi'
  | 'announcementVolumeApi'
  | 'soundPicker'
>;

export function createAnnouncementClientsFake({
  spaceLimit = new SpaceLimitFake(),
  voice = new VoiceFake(),
  speechLibrary = new SpeechLibraryFake(),
  speechTextApi = new SpeechTextApiFake(),
  announcementPlayer = new AnnouncementPlayerFake(),
  announcementSettingsApi = new AnnouncementSettingsApiFake(),
  defaultSoundApi = new DefaultSoundApiFake(),
  announcementVolumeApi = new AnnouncementVolumeApiFake(),
  soundPicker = new SoundPickerFake(),
}: Partial<AnnouncementClients>): AnnouncementClients {
  const soundClients = { announcementPlayer, defaultSoundApi, announcementVolumeApi, soundPicker };
  const speechClients = { spaceLimit, voice, speechLibrary, speechTextApi };
  return { announcementSettingsApi, ...speechClients, ...soundClients };
}
