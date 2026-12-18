import { StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { monoFontFamily } from '../../theme/font-family.config';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import { useNoteSourceRef } from '../hooks/use-note-source-ref.hook';
import type { NoteBlockViewProps, NoteBlocksProps } from '../notes.domain';
import { NoteImage } from './NoteImage.component';
import { NoteSection } from './NoteSection.component';
import { NoteText } from './NoteText.component';

const headingSizes = [
  fontSize.sectionTitle,
  fontSize.cardTitle,
  fontSize.button,
  fontSize.body,
  fontSize.body,
  fontSize.body,
];

export function NoteBlocks({ blocks }: NoteBlocksProps) {
  return (
    <View style={layout.blocks}>
      {blocks.map((block, index) => (
        <NoteBlockView key={index} block={block} />
      ))}
    </View>
  );
}

function NoteBlockView({ block }: NoteBlockViewProps) {
  const styles = useStyles();
  const toSourceRef = useNoteSourceRef();

  if (block.type === 'heading') {
    const size = headingSizes[block.level - 1] ?? fontSize.body;
    return (
      <NoteText
        role="heading"
        aria-level={block.level}
        spans={block.spans}
        style={[styles.heading, { fontSize: size }]}
      />
    );
  }

  if (block.type === 'paragraph') {
    return <NoteText spans={block.spans} />;
  }

  if (block.type === 'list') {
    return (
      <View role="list" style={layout.blocks}>
        {block.items.map((item, index) => (
          <View key={index} role="listitem" style={layout.item}>
            <ThemedText variant="muted" aria-hidden>
              {block.isOrdered ? `${block.start + index}.` : '•'}
            </ThemedText>
            <View style={layout.itemBlocks}>
              <NoteBlocks blocks={item} />
            </View>
          </View>
        ))}
      </View>
    );
  }

  if (block.type === 'quote') {
    return (
      <View style={styles.quote}>
        <NoteBlocks blocks={block.blocks} />
      </View>
    );
  }

  if (block.type === 'code') {
    return (
      <Text ref={toSourceRef(block)} style={styles.code}>
        {block.text}
      </Text>
    );
  }

  if (block.type === 'rule') {
    return <View role="separator" style={styles.rule} />;
  }

  if (block.type === 'image') {
    return <NoteImage key={block.path} block={block} />;
  }

  return (
    <NoteSection summary={block.summary}>
      <NoteBlocks blocks={block.blocks} />
    </NoteSection>
  );
}

const layout = StyleSheet.create({
  blocks: { gap: spacing.sm },
  item: { flexDirection: 'row', gap: spacing.sm },
  itemBlocks: { flex: 1, minWidth: 0 },
});

const useStyles = themedStyles(colors => ({
  heading: { fontFamily: fontFamily.semibold },
  quote: { borderLeftWidth: 3, borderLeftColor: colors.border, paddingLeft: spacing.md },
  code: {
    padding: spacing.md,
    borderRadius: radius.row,
    backgroundColor: colors.background,
    color: colors.foreground,
    fontFamily: monoFontFamily,
    fontSize: fontSize.caption,
  },
  rule: { height: 1, backgroundColor: colors.border },
}));
