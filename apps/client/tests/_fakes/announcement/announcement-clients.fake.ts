import type { AppClients } from '../../../src/app.domain';
import { AnnouncementPlayerFake } from './announcement-player.fake';
import { SpeechLibraryFake } from './speech-library.fake';
import { SpeechTextApiFake } from './speech-text-api.fake';
import { VoiceFake } from './voice.fake';

export type AnnouncementClients = Pick<
  AppClients,
  'voice' | 'speechLibrary' | 'speechTextApi' | 'announcementPlayer'
>;

export function createAnnouncementClientsFake({
  voice = new VoiceFake(),
  speechLibrary = new SpeechLibraryFake(),
  speechTextApi = new SpeechTextApiFake(),
  announcementPlayer = new AnnouncementPlayerFake(),
}: Partial<AnnouncementClients>): AnnouncementClients {
  return { voice, speechLibrary, speechTextApi, announcementPlayer };
}
