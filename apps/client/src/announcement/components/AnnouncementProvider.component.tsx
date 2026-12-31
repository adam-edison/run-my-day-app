import { SpeechPreparationContext } from '../announcement.context';
import type { AnnouncementProviderProps } from '../announcement.domain';
import { useRunAnnouncements } from '../hooks/use-run-announcements.hook';
import { useSpeechPreparationActor } from '../hooks/use-speech-preparation-actor.hook';

export function AnnouncementProvider({ isShown, children }: AnnouncementProviderProps) {
  const actor = useSpeechPreparationActor(isShown);
  useRunAnnouncements(actor);
  return <SpeechPreparationContext value={actor}>{children}</SpeechPreparationContext>;
}
