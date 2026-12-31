import Check from 'lucide-react-native/icons/check';
import HardDrive from 'lucide-react-native/icons/hard-drive';
import Volume2 from 'lucide-react-native/icons/volume-2';
import { ScrollView, StyleSheet } from 'react-native';

import { WordButton } from '../../form/components/WordButton.component';
import { IconSettingRow } from '../../layout/components/IconSettingRow.component';
import { PageNote } from '../../layout/components/PageNote.component';
import { ProgressRow } from '../../layout/components/ProgressRow.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import {
  toDownloadText,
  toPreparedShareText,
  toPreparedText,
  toUsedSpaceText,
  toVoiceProblem,
  toVoiceReadyText,
} from '../announcement.messages';
import type { PreparedStateProps, VoiceStateProps } from '../announcement.domain';
import { useSpeechPreparation } from '../hooks/use-speech-preparation.hook';
import { DefaultSoundSettings } from './DefaultSoundSettings.component';
import { FreeTimeSwitch } from './FreeTimeSwitch.component';
import { SpaceLimitRow } from './SpaceLimitRow.component';
import { VoiceVolume } from './VoiceVolume.component';

export function AnnouncementsScreen() {
  const { state, tryAgain } = useSpeechPreparation();
  useScreenTitleNote({ text: 'Settings', place: 'above' });

  return (
    <ScrollView style={styles.settings}>
      <VoiceState state={state} onTryAgain={tryAgain} />
      <VoiceVolume />
      <PreparedState state={state} />
      <IconSettingRow icon={HardDrive} label="Space used" value={toUsedSpaceText(state)} />
      <SpaceLimitRow />
      {state.isSpaceFull && (
        <PageNote isLive>
          The space is full. The app keeps the announcements that you need first.
        </PageNote>
      )}
      <FreeTimeSwitch />
      <DefaultSoundSettings />
    </ScrollView>
  );
}

function VoiceState({ state, onTryAgain }: VoiceStateProps) {
  const { voice, download } = state;
  const problem = toVoiceProblem(voice);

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
      <IconSettingRow icon={Volume2} label="Voice">
        <ThemedText variant="error">{problem.text}</ThemedText>
        <WordButton text="Try again" label={problem.retryLabel} isStrong onPress={onTryAgain} />
      </IconSettingRow>
    );
  }

  return <IconSettingRow icon={Volume2} label="Voice" value={toVoiceReadyText(state)} />;
}

function PreparedState({ state }: PreparedStateProps) {
  const { preparedCount, textCount, isPrepared } = state;

  if (isPrepared) {
    return <IconSettingRow icon={Check} label="Prepared" value={toPreparedText(state)} />;
  }

  return (
    <ProgressRow
      icon={Volume2}
      label="Prepared"
      progressLabel="Prepared announcements"
      value={preparedCount}
      total={textCount}
      text={toPreparedShareText(state)}
    />
  );
}

const styles = StyleSheet.create({
  settings: { flex: 1, minHeight: 0 },
});
