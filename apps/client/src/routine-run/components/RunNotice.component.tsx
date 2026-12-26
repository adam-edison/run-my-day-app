import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import { View } from 'react-native';

import { TextButton } from '../../form/components/TextButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import { toSaveNoteText } from '../routine-run.messages';
import type { RunNoticeProps } from '../routine-run.domain';

export function RunNotice({ notes, onClose }: RunNoticeProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const [note] = notes;

  if (note === undefined) {
    return null;
  }

  return (
    <View style={styles.notice}>
      <TriangleAlert
        size={17}
        color={colors.destructive}
        strokeWidth={iconStrokeWidth}
        aria-hidden
      />
      <ThemedText role="alert" numberOfLines={5} style={styles.text}>
        {toSaveNoteText(note)}
      </ThemedText>
      <TextButton title="OK" onPress={onClose} />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    paddingLeft: 15,
    paddingRight: 4,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.now,
  },
  text: { flex: 1, minWidth: 0, fontSize: fontSize.label, lineHeight: 19 },
}));
