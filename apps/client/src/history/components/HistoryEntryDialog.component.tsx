import { View } from 'react-native';

import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { HistoryEntryDialogProps } from '../history.domain';
import { HistoryFieldValue } from './HistoryFieldValue.component';
import { HistoryKindIcon } from './HistoryKindIcon.component';

export function HistoryEntryDialog({ entry, onClose }: HistoryEntryDialogProps) {
  const styles = useStyles();
  const title = entry?.details.title ?? '';

  return (
    <Dialog
      title={title}
      isOpen={entry !== null}
      isDismissible
      header={
        entry !== null && (
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <HistoryKindIcon kind={entry.kind} />
              <ThemedText role="heading" style={styles.title}>
                {title}
              </ThemedText>
            </View>
            <ThemedText variant="muted" style={styles.heading}>
              {entry.details.heading}
            </ThemedText>
          </View>
        )
      }
      footer={null}
      onClose={onClose}
    >
      {entry?.details.fields.map(field => (
        <View key={field.label} role="group" aria-label={field.label} style={styles.field}>
          <ThemedText style={styles.label}>{field.label}</ThemedText>
          {field.type === 'value' ? (
            <HistoryFieldValue value={field.value} />
          ) : (
            <View style={styles.pairs}>
              <View style={styles.pair}>
                <ThemedText variant="muted" style={styles.which}>
                  Before
                </ThemedText>
                <HistoryFieldValue value={field.before} />
              </View>
              <View style={styles.pair}>
                <ThemedText variant="muted" style={styles.which}>
                  After
                </ThemedText>
                <HistoryFieldValue value={field.after} />
              </View>
            </View>
          )}
        </View>
      ))}
    </Dialog>
  );
}

const useStyles = themedStyles(colors => ({
  header: { gap: spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: {
    flex: 1,
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.cardTitle,
  },
  heading: { fontSize: fontSize.caption },
  field: {
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  label: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.caption,
  },
  pairs: { gap: spacing.xs },
  pair: { flexDirection: 'row', gap: spacing.sm },
  which: { width: 52, paddingTop: 1, fontSize: fontSize.caption },
}));
