import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { ChoiceSegmentProps } from '../form.domain';
import { useSpaceToggle } from '../hooks/use-space-toggle.hook';

export function ChoiceSegment({ label, isChosen, onChoose }: ChoiceSegmentProps) {
  const styles = useStyles();
  const segmentRef = useSpaceToggle(onChoose);

  return (
    <Pressable
      ref={segmentRef}
      role="radio"
      aria-checked={isChosen}
      style={[styles.segment, isChosen && styles.chosen]}
      onPress={onChoose}
    >
      <Text style={[styles.text, isChosen && styles.chosenText]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 3 },
  chosen: { backgroundColor: colors.now },
  text: { color: colors.mutedForeground, fontFamily: fontFamily.medium, fontSize: 14.5 },
  chosenText: { color: colors.foreground, fontFamily: fontFamily.semibold },
}));
