import { useNotice } from '../../layout/hooks/use-notice.hook';
import {
  FollowedSoundsContext,
  SoundNoticeContext,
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
  const notice = useNotice();
  const followed = useRunAnnouncements(actor, notice);

  return (
    <SpaceLimitContext value={spaceLimitState}>
      <SpeechPreparationContext value={actor}>
        <SoundNoticeContext value={notice}>
          <FollowedSoundsContext value={followed}>{children}</FollowedSoundsContext>
        </SoundNoticeContext>
      </SpeechPreparationContext>
    </SpaceLimitContext>
  );
}
