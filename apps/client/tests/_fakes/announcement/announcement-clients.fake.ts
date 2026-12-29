import type { AppClients } from '../../../src/app.domain';
import { AnnouncementPlayerFake } from './announcement-player.fake';
import { SpeechLibraryFake } from './speech-library.fake';
import { VoiceFake } from './voice.fake';

type AnnouncementClients = Pick<AppClients, 'voice' | 'speechLibrary' | 'announcementPlayer'>;

export function createAnnouncementClientsFake({
  voice = new VoiceFake(),
  speechLibrary = new SpeechLibraryFake(),
  announcementPlayer = new AnnouncementPlayerFake(),
}: Partial<AnnouncementClients>): AnnouncementClients {
  return { voice, speechLibrary, announcementPlayer };
}
