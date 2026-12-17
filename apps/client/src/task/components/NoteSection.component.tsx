import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { NoteSectionProps } from '../notes.domain';

export function NoteSection({ summary, children }: NoteSectionProps) {
  const colors = useThemeColors();
  const [isOpen, setIsOpen] = useState(false);
  const ToggleIcon = isOpen ? ChevronDown : ChevronRight;

  return (
    <View style={styles.section}>
      <Pressable
        role="button"
        aria-expanded={isOpen}
        style={styles.summary}
        onPress={() => setIsOpen(current => !current)}
      >
        <ToggleIcon
          size={16}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
        <ThemedText variant="label" style={styles.summaryText}>
          {summary}
        </ThemedText>
      </Pressable>
      {isOpen && <View style={styles.contents}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'flex-start' },
  summaryText: { flexShrink: 1 },
  contents: { paddingLeft: spacing.xl, gap: spacing.sm },
});
