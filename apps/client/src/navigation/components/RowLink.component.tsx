import { Link } from 'expo-router';
import { useContext } from 'react';
import { Pressable, View } from 'react-native';

import type { RowLinkProps } from '../navigation.domain';
import { TrailContext } from '../trail.context';
import { toTrailParams } from '../trail';

export function RowLink({ pathname, id, label, isDisabled, style, children }: RowLinkProps) {
  const trail = useContext(TrailContext);
  const trailParams = toTrailParams(trail);

  if (isDisabled) {
    return (
      <View aria-label={label} style={style}>
        {children}
      </View>
    );
  }

  return (
    <Link href={{ pathname, params: { id, ...trailParams } }} asChild>
      <Pressable aria-label={label} style={style}>
        {children}
      </Pressable>
    </Link>
  );
}
