import type { AppClients } from '../../../src/app.domain';
import { AnnouncementPlayerFake } from './announcement-player.fake';
import { AnnouncementSettingsApiFake } from './announcement-settings-api.fake';
import { AnnouncementVolumeApiFake } from './announcement-volume-api.fake';
import { DefaultSoundApiFake } from './default-sound-api.fake';
import { OwnSoundApiFake } from '../own-sound/own-sound-api.fake';
import { StepTracksFake } from '../own-sound/step-tracks.fake';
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
  | 'ownSoundApi'
  | 'stepTracks'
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
  ...startSoundClients
}: Partial<AnnouncementClients>): AnnouncementClients {
  const soundClients = { announcementPlayer, defaultSoundApi, announcementVolumeApi, soundPicker };
  const voiceClients = { spaceLimit, voice, speechLibrary, speechTextApi };
  const startSounds = createStartSoundClientsFake(startSoundClients);
  return { announcementSettingsApi, ...voiceClients, ...soundClients, ...startSounds };
}

function createStartSoundClientsFake({
  ownSoundApi = new OwnSoundApiFake(),
  stepTracks = new StepTracksFake(),
}: Partial<AnnouncementClients>): Pick<AnnouncementClients, 'ownSoundApi' | 'stepTracks'> {
  return { ownSoundApi, stepTracks };
}
