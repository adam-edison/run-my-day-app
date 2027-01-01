import Play from 'lucide-react-native/icons/play';
import { Pressable, View } from 'react-native';

import { useAppClients } from '../../app.context';
import { IconButton } from '../../form/components/IconButton.component';
import { cardPadding } from '../../layout/layout.domain';
import { SoundName } from '../../own-sound/components/SoundName.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { rowMinHeight } from '../../theme/theme.domain';
import type { SoundChoiceProps } from '../step-sounds.domain';

export function SoundChoice({ name, sound, isMissing = false, onAdd }: SoundChoiceProps) {
  const styles = useStyles();
  const { announcementPlayer } = useAppClients();

  return (
    <View role="listitem" style={styles.row}>
      <Pressable
        role="button"
        aria-label={isMissing ? `Add ${name}, not on this device` : `Add ${name}`}
        style={styles.choice}
        onPress={() => onAdd(sound)}
      >
        <SoundName name={name} isMissing={isMissing} />
      </Pressable>
      {!isMissing && (
        <IconButton
          isInBar
          label={`Play ${name}`}
          icon={Play}
          onPress={() => announcementPlayer.tryOut({ ...sound, id: name })}
        />
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: rowMinHeight,
    paddingRight: 2,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  choice: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    paddingLeft: cardPadding,
  },
}));
