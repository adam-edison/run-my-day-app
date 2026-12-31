import Play from 'lucide-react-native/icons/play';
import { Pressable, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { useSpaceToggle } from '../../form/hooks/use-space-toggle.hook';
import { ChosenMark } from '../../layout/components/ChosenMark.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { SoundRowProps } from '../default-sound.domain';

export function SoundRow({ name, isPicked, onPick, onPlay }: SoundRowProps) {
  const styles = useStyles();
  const pickRef = useSpaceToggle(onPick);

  return (
    <View style={styles.row}>
      <Pressable
        ref={pickRef}
        role="radio"
        aria-label={name}
        aria-checked={isPicked}
        style={styles.pick}
        onPress={onPick}
      >
        <ThemedText numberOfLines={1} style={[styles.name, isPicked && styles.pickedName]}>
          {name}
        </ThemedText>
        <ChosenMark isShown={isPicked} />
      </Pressable>
      <IconButton isInBar label={`Play ${name}`} icon={Play} onPress={onPlay} />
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
    backgroundColor: colors.card,
  },
  pick: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: 10,
    paddingLeft: cardPadding,
  },
  name: { flex: 1, minWidth: 0, fontFamily: fontFamily.medium },
  pickedName: { fontFamily: fontFamily.semibold },
}));
