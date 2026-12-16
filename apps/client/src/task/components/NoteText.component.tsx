import { type Href, Link } from 'expo-router';
import { Platform, Text } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { NoteTextProps } from '../notes.domain';

const monoFontFamily = Platform.select({ ios: 'Menlo', default: 'monospace' });

export function NoteText({ spans, ...textProps }: NoteTextProps) {
  const styles = useStyles();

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
            <Text key={index} style={spanStyle}>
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
            {span.text}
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
  link: { color: colors.accentForeground, textDecorationLine: 'underline' },
}));
