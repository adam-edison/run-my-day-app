import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { radius } from '../../theme/theme.domain';
import { useNoteSourceRef } from '../hooks/use-note-source-ref.hook';
import type { NoteImageProps } from '../notes.domain';

const IMAGE_MAX_HEIGHT = 480;
const knownAspectRatios = new Map<string, number>();

export function NoteImage({ block }: NoteImageProps) {
  const toSourceRef = useNoteSourceRef();
  const [aspectRatio, setAspectRatio] = useState(knownAspectRatios.get(block.path) ?? null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    Image.getSize(
      block.path,
      (width, height) => {
        knownAspectRatios.set(block.path, width / height);
        setAspectRatio(width / height);
      },
      () => setHasFailed(true)
    );
  }, [block.path]);

  if (hasFailed) {
    return <ThemedText variant="muted">{block.altText}</ThemedText>;
  }

  return (
    <View ref={toSourceRef(block)} style={layout.frame}>
      <Image
        role="img"
        aria-label={block.altText}
        source={{ uri: block.path }}
        resizeMode="contain"
        style={[layout.image, aspectRatio === null ? layout.loading : { aspectRatio }]}
      />
    </View>
  );
}

const layout = StyleSheet.create({
  frame: { width: '100%', alignItems: 'flex-start' },
  image: { width: '100%', maxHeight: IMAGE_MAX_HEIGHT, borderRadius: radius.base },
  loading: { height: 0 },
});
