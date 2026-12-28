import Plus from 'lucide-react-native/icons/plus';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import { usePickRowStyles } from '../hooks/use-pick-row-styles.hook';
import type { CreateLabelRowProps } from '../label-picker.domain';
import { LABEL_KIND_TEXTS } from '../label.messages';

export function CreateLabelRow({ kind, name, isDisabled, onPress }: CreateLabelRowProps) {
  const styles = useStyles();
  const rowStyles = usePickRowStyles();
  const colors = useThemeColors();

  return (
    <Pressable
      role="button"
      aria-label={`Create "${name}"`}
      disabled={isDisabled}
      style={rowStyles.row}
      onPress={onPress}
    >
      <View style={styles.icon}>
        <Plus size={15} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      </View>
      <View style={styles.texts}>
        <ThemedText style={styles.name}>{`Create "${name}"`}</ThemedText>
        <ThemedText variant="muted" style={styles.kind}>
          {`New ${LABEL_KIND_TEXTS[kind].one}`}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const useStyles = themedStyles(() => ({
  icon: { alignItems: 'center', width: 28 },
  texts: { flex: 1, minWidth: 0 },
  name: { fontFamily: fontFamily.semibold, fontSize: 14.5, lineHeight: 20 },
  kind: { fontSize: 13, lineHeight: 17 },
}));
