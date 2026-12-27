import { type Href, Link } from 'expo-router';
import { Text } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { monoFontFamily } from '../../theme/font-family.config';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import { useNoteSourceRef } from '../hooks/use-note-source-ref.hook';
import type { NoteTextProps } from '../notes.domain';

export function NoteText({ spans, ...textProps }: NoteTextProps) {
  const styles = useStyles();
  const toSourceRef = useNoteSourceRef();

  return (
    <ThemedText {...textProps}>
      {spans.map((span, index) => {
        const spanStyle = [
          span.isBold && styles.bold,
          span.isItalic && styles.italic,
          span.isCode && styles.code,
        ];

        if (span.href === null) {
          return (
            <Text key={index} ref={toSourceRef(span)} style={spanStyle}>
              {span.text}
            </Text>
          );
        }

        return (
          <Link
            key={index}
            href={span.href as Href}
            target="_blank"
            rel="noopener noreferrer"
            style={[spanStyle, styles.link]}
            onPress={event => event.stopPropagation()}
          >
            <Text ref={toSourceRef(span)}>{span.text}</Text>
          </Link>
        );
      })}
    </ThemedText>
  );
}

const useStyles = themedStyles(colors => ({
  bold: { fontFamily: fontFamily.semibold },
  italic: { fontStyle: 'italic' },
  code: { fontFamily: monoFontFamily },
  link: { color: colors.foreground, textDecorationLine: 'underline' },
}));
