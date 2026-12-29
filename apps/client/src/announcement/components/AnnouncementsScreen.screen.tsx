import Check from 'lucide-react-native/icons/check';
import Volume2 from 'lucide-react-native/icons/volume-2';

import { WordButton } from '../../form/components/WordButton.component';
import { IconSettingRow } from '../../layout/components/IconSettingRow.component';
import { ProgressRow } from '../../layout/components/ProgressRow.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import {
  DOWNLOAD_AGAIN_LABEL,
  DOWNLOAD_FAILED_TEXT,
  toDownloadText,
  toPreparedShareText,
  toPreparedText,
} from '../announcement.messages';
import { useSpeechPreparation } from '../hooks/use-speech-preparation.hook';

export function AnnouncementsScreen() {
  const { state, downloadAgain } = useSpeechPreparation();
  const { voice, download, preparedCount, textCount, isPreparing } = state;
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

  if (voice === 'failed') {
    return (
      <IconSettingRow icon={Volume2} label="Voice">
        <ThemedText variant="error">{DOWNLOAD_FAILED_TEXT}</ThemedText>
        <WordButton
          text="Try again"
          label={DOWNLOAD_AGAIN_LABEL}
          isStrong
          onPress={downloadAgain}
        />
      </IconSettingRow>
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
