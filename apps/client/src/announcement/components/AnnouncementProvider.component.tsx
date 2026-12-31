import {
  FollowedSoundsContext,
  SpaceLimitContext,
  SpeechPreparationContext,
} from '../announcement.context';
import type { AnnouncementProviderProps } from '../announcement.domain';
import { useSpaceLimitState } from '../hooks/use-space-limit-state.hook';
import { useRunAnnouncements } from '../hooks/use-run-announcements.hook';
import { useSpeechPreparationActor } from '../hooks/use-speech-preparation-actor.hook';

export function AnnouncementProvider({ isShown, children }: AnnouncementProviderProps) {
  const spaceLimitState = useSpaceLimitState();
  const actor = useSpeechPreparationActor(isShown, spaceLimitState.spaceLimit);
  const followed = useRunAnnouncements(actor);

  return (
    <SpaceLimitContext value={spaceLimitState}>
      <SpeechPreparationContext value={actor}>
        <FollowedSoundsContext value={followed}>{children}</FollowedSoundsContext>
      </SpeechPreparationContext>
    </SpaceLimitContext>
  );
}
