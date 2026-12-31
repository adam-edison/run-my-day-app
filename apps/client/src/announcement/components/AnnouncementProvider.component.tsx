import { FollowedSoundsContext, SpeechPreparationContext } from '../announcement.context';
import type { AnnouncementProviderProps } from '../announcement.domain';
import { useRunAnnouncements } from '../hooks/use-run-announcements.hook';
import { useSpeechPreparationActor } from '../hooks/use-speech-preparation-actor.hook';

export function AnnouncementProvider({ isShown, children }: AnnouncementProviderProps) {
  const actor = useSpeechPreparationActor(isShown);
  const followed = useRunAnnouncements(actor);
  return (
    <SpeechPreparationContext value={actor}>
      <FollowedSoundsContext value={followed}>{children}</FollowedSoundsContext>
    </SpeechPreparationContext>
  );
}
