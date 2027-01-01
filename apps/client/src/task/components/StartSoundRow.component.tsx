import AudioLines from 'lucide-react-native/icons/audio-lines';
import Play from 'lucide-react-native/icons/play';
import Vibrate from 'lucide-react-native/icons/vibrate';
import Volume2 from 'lucide-react-native/icons/volume-2';
import X from 'lucide-react-native/icons/x';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { SortableEntryRow } from '../../form/components/SortableEntryRow.component';
import { MissingFileIcon } from '../../music-library/components/MissingFileIcon.component';
import { SoundName } from '../../own-sound/components/SoundName.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth, rowMinHeight } from '../../theme/theme.domain';
import type { StartSoundRowProps } from '../step-sounds.domain';

const soundIcons = {
  announcement: AudioLines,
  vibration: Vibrate,
  builtInSound: Volume2,
  ownSound: Volume2,
  track: Volume2,
};

export function StartSoundRow({
  shown,
  index,
  announcementText,
  canEdit,
  onMove,
  onPlay,
  onRemove,
}: StartSoundRowProps) {
  const { mutedForeground } = useThemeColors();
  const { key, sound, name, fileState } = shown;
  const Icon = soundIcons[sound.type];
  const isMissing = fileState === 'missing';

  return (
    <SortableEntryRow
      name={name}
      index={index}
      height={rowMinHeight}
      canEdit={canEdit}
      isSelected={false}
      onMove={toIndex => onMove(key, toIndex)}
      onToggle={null}
    >
      <View style={styles.contents}>
        <Icon size={17} color={mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
        <SoundName
          name={name}
          note={sound.type === 'announcement' ? `"${announcementText}"` : undefined}
          isMissing={isMissing && sound.type === 'ownSound'}
        />
        {isMissing && sound.type === 'track' && <MissingFileIcon />}
        {fileState === 'ready' && (
          <IconButton isInBar label={`Play ${name}`} icon={Play} onPress={() => onPlay(sound)} />
        )}
        <IconButton
          isInBar
          label={`Remove ${name}`}
          icon={X}
          disabled={!canEdit}
          onPress={() => onRemove(key)}
        />
      </View>
    </SortableEntryRow>
  );
}

const styles = StyleSheet.create({
  contents: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingRight: 4,
  },
});
