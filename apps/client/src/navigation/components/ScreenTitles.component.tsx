import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { ScreenTitlesProps } from '../navigation.domain';

export function ScreenTitles({ title, titleNote, breadcrumbs }: ScreenTitlesProps) {
  const styles = useStyles();
  const place = titleNote?.place;
  const note = titleNote !== null && (
    <ThemedText
      variant="muted"
      numberOfLines={1}
      style={place === 'above' ? styles.noteAbove : styles.noteBelow}
    >
      {titleNote.text}
    </ThemedText>
  );

  return (
    <>
      {breadcrumbs}
      {place === 'above' && note}
      <ThemedText
        role="heading"
        aria-level={1}
        variant="sectionTitle"
        numberOfLines={1}
        style={[
          breadcrumbs !== undefined && styles.hiddenHeading,
          place === 'above' && styles.titleUnderNote,
          place === 'below' && styles.titleOverNote,
        ]}
      >
        {title}
      </ThemedText>
      {place === 'below' && note}
    </>
  );
}

const useStyles = themedStyles(() => ({
  noteAbove: { fontFamily: fontFamily.medium, fontSize: 12, lineHeight: 14 },
  noteBelow: { fontSize: fontSize.caption, lineHeight: 16, fontVariant: ['tabular-nums'] },
  titleUnderNote: { lineHeight: 21 },
  titleOverNote: { fontSize: fontSize.body, lineHeight: 19 },
  hiddenHeading: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    opacity: 0,
  },
}));
