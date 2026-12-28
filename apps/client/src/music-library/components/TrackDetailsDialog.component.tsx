import { toTrackText } from '@run-my-day/core/library-screen';
import { View } from 'react-native';

import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import { trackDetailLines } from '../library.messages';
import type { TrackDetailsDialogProps } from '../music-library.domain';

export function TrackDetailsDialog({ track, day, onClose }: TrackDetailsDialogProps) {
  const styles = useStyles();

  return (
    <Dialog title="Track details" isOpen={track !== null} footer={null} onClose={onClose}>
      {track !== null &&
        trackDetailLines.map(line => (
          <View key={line.map(({ label }) => label).join()} style={styles.line}>
            {line.map(({ property, label }) => {
              const text = toTrackText(track, property, day);
              return (
                <View key={property} role="group" aria-label={label} style={styles.detail}>
                  <ThemedText style={styles.label}>{label}</ThemedText>
                  <ThemedText variant={text === '' ? 'muted' : undefined}>
                    {text === '' ? 'None' : text}
                  </ThemedText>
                </View>
              );
            })}
          </View>
        ))}
    </Dialog>
  );
}

const useStyles = themedStyles(colors => ({
  line: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detail: { flex: 1, minWidth: 0 },
  label: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.caption,
  },
}));
