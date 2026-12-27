import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useContext } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { fontFamily, fontSize, iconStrokeWidth, spacing } from '../../theme/theme.domain';
import { NoteHeadersContext } from '../note-headers.context';
import type { NoteHeaderProps } from '../notes.domain';
import { NoteText } from './NoteText.component';

const headingSizes = [
  fontSize.noteTitle,
  fontSize.cardTitle,
  fontSize.button,
  fontSize.body,
  fontSize.body,
  fontSize.body,
];

export function NoteHeader({ heading, children }: NoteHeaderProps) {
  const colors = useThemeColors();
  const headers = useContext(NoteHeadersContext);
  const { key, level, spans, blocks } = heading;
  const size = headingSizes[level - 1] ?? fontSize.body;
  const lineHeight = Math.round(size * 1.3);
  const textStyle = [styles.text, { fontSize: size, lineHeight }];

  if (blocks.length === 0) {
    return <NoteText role="heading" aria-level={level} spans={spans} style={textStyle} />;
  }

  const hasText = spans.some(span => span.text.trim() !== '');
  const isExpanded = headers?.expandedKeys.includes(key) ?? false;
  const Arrow = isExpanded ? ChevronDown : ChevronRight;

  return (
    <View style={styles.section}>
      <View role="heading" aria-level={level}>
        <Pressable
          role="button"
          aria-label={hasText ? undefined : 'Header without text'}
          aria-expanded={isExpanded}
          style={styles.header}
          onPress={() => headers?.switchHeader(key)}
        >
          <View style={[styles.arrow, { height: lineHeight }]}>
            <Arrow
              size={16}
              color={colors.mutedForeground}
              strokeWidth={iconStrokeWidth}
              aria-hidden
            />
          </View>
          <NoteText spans={spans} style={[textStyle, styles.shrinking]} />
        </Pressable>
      </View>
      {isExpanded && children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  header: { flexDirection: 'row', gap: spacing.xs },
  arrow: { justifyContent: 'center' },
  text: { fontFamily: fontFamily.semibold },
  shrinking: { flexShrink: 1, minWidth: 0 },
});
