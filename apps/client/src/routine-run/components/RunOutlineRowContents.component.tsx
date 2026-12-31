import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { RunOutlineRowContentsProps } from '../run-steps.domain';
import { RunOutlineIcon } from './RunOutlineIcon.component';

export function RunOutlineRowContents({ line, timeText }: RunOutlineRowContentsProps) {
  const styles = useStyles();
  const isStrong = line.phase === 'current' || line.kind !== 'step';
  const textStyle = [styles.text, styles[line.phase]];

  return (
    <>
      <RunOutlineIcon line={line} />
      <ThemedText numberOfLines={2} style={[textStyle, styles.name, isStrong && styles.strong]}>
        {line.name}
      </ThemedText>
      {line.detail !== '' && (
        <ThemedText variant="muted" style={styles.detail}>
          {line.detail}
        </ThemedText>
      )}
      <ThemedText style={[textStyle, styles.time]}>{timeText}</ThemedText>
    </>
  );
}

const useStyles = themedStyles(colors => ({
  text: { fontSize: fontSize.button },
  done: { color: colors.mutedForeground },
  skipped: { color: colors.mutedForeground },
  stopped: { color: colors.mutedForeground },
  current: { color: colors.focus },
  background: { color: colors.foreground },
  left: { color: colors.foreground },
  name: { flex: 1, minWidth: 0 },
  strong: { fontFamily: fontFamily.semibold },
  detail: { fontSize: fontSize.caption, fontVariant: ['tabular-nums'] },
  time: { minWidth: 58, textAlign: 'right', fontVariant: ['tabular-nums'] },
}));
