import type { AppClients } from '../../../src/app.domain';
import { AnnouncementPlayerFake } from './announcement-player.fake';
import { DefaultSoundApiFake } from './default-sound-api.fake';
import { OwnSoundApiFake } from '../own-sound/own-sound-api.fake';
import { StepTracksFake } from '../own-sound/step-tracks.fake';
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
  | 'soundPicker'
  | 'ownSoundApi'
  | 'stepTracks'
>;

export function createAnnouncementClientsFake({
  voice = new VoiceFake(),
  speechLibrary = new SpeechLibraryFake(),
  speechTextApi = new SpeechTextApiFake(),
  announcementPlayer = new AnnouncementPlayerFake(),
  defaultSoundApi = new DefaultSoundApiFake(),
  soundPicker = new SoundPickerFake(),
  ownSoundApi = new OwnSoundApiFake(),
  stepTracks = new StepTracksFake(),
}: Partial<AnnouncementClients>): AnnouncementClients {
  const soundClients = { announcementPlayer, defaultSoundApi, soundPicker };
  const startSoundClients = { ownSoundApi, stepTracks };
  return { voice, speechLibrary, speechTextApi, ...soundClients, ...startSoundClients };
}
