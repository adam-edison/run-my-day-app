import Hourglass from 'lucide-react-native/icons/hourglass';
import IterationCw from 'lucide-react-native/icons/iteration-cw';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import type { StepRowMarksProps } from '../step-list-row.domain';

export function StepRowMarks({ columns, loopsText, isWaiting }: StepRowMarksProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const iconProps = { color: colors.mutedForeground, strokeWidth: iconStrokeWidth };

  return (
    <View pointerEvents="none" style={styles.marks}>
      <View style={[styles.mark, { width: columns.loopsWidth }]}>
        {loopsText !== '' && (
          <View role="img" aria-label={`Loops: ${loopsText}`} style={styles.loops}>
            <IterationCw size={13} {...iconProps} aria-hidden />
            <ThemedText variant="muted" style={styles.loopsText}>
              {loopsText}
            </ThemedText>
          </View>
        )}
      </View>
      {columns.hasWaitMark && (
        <View style={[styles.mark, styles.waitMark]}>
          {isWaiting && (
            <View role="img" aria-label="Waits for done">
              <Hourglass size={14} {...iconProps} aria-hidden />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  marks: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
  mark: { flexDirection: 'row', justifyContent: 'flex-end' },
  waitMark: { width: 15 },
  loops: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  loopsText: { fontSize: fontSize.caption, lineHeight: 17 },
}));
