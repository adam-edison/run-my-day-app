import Check from 'lucide-react-native/icons/check';
import Volume2 from 'lucide-react-native/icons/volume-2';

import { WordButton } from '../../form/components/WordButton.component';
import { IconSettingRow } from '../../layout/components/IconSettingRow.component';
import { ProgressRow } from '../../layout/components/ProgressRow.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import {
  toDownloadText,
  toPreparedShareText,
  toPreparedText,
  toVoiceProblem,
} from '../announcement.messages';
import { useSpeechPreparation } from '../hooks/use-speech-preparation.hook';

export function AnnouncementsScreen() {
  const { state, tryAgain } = useSpeechPreparation();
  const { voice, download, preparedCount, textCount, isPreparing } = state;
  const problem = toVoiceProblem(voice);
  useScreenTitleNote({ text: 'Settings', place: 'above' });

  if (voice === 'downloading') {
    return (
      <ProgressRow
        icon={Volume2}
        label="Voice"
        progressLabel="Voice download"
        value={download?.loadedBytes ?? 0}
        total={download?.totalBytes ?? 0}
        text={toDownloadText(download)}
      />
    );
  }

  if (problem !== null) {
    return (
      <>
        <IconSettingRow icon={Volume2} label="Voice">
          <ThemedText variant="error">{problem.text}</ThemedText>
          <WordButton text="Try again" label={problem.retryLabel} isStrong onPress={tryAgain} />
        </IconSettingRow>
        {voice === 'startFailed' && (
          <IconSettingRow icon={Volume2} label="Prepared" value={toPreparedShareText(state)} />
        )}
      </>
    );
  }

  return (
    <>
      <IconSettingRow icon={Volume2} label="Voice" value={voice === 'ready' ? 'Ready' : ''} />
      {isPreparing ? (
        <ProgressRow
          icon={Volume2}
          label="Prepared"
          progressLabel="Prepared announcements"
          value={preparedCount}
          total={textCount}
          text={toPreparedShareText(state)}
        />
      ) : (
        <IconSettingRow icon={Check} label="Prepared" value={toPreparedText(preparedCount)} />
      )}
    </>
  );
}
