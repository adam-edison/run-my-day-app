import { useNotice } from '../../layout/hooks/use-notice.hook';
import { SoundNoticeContext, SpeechPreparationContext } from '../announcement.context';
import type { AnnouncementProviderProps } from '../announcement.domain';
import { useRunAnnouncements } from '../hooks/use-run-announcements.hook';
import { useSpeechPreparationActor } from '../hooks/use-speech-preparation-actor.hook';

export function AnnouncementProvider({ isShown, children }: AnnouncementProviderProps) {
  const actor = useSpeechPreparationActor(isShown);
  const notice = useNotice();
  useRunAnnouncements(actor, notice);
  return (
    <SpeechPreparationContext value={actor}>
      <SoundNoticeContext value={notice}>{children}</SoundNoticeContext>
    </SpeechPreparationContext>
  );
}
