import { Link } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useChildTrailParams } from '../hooks/use-child-trail-params.hook';
import type { RowLinkProps } from '../navigation.domain';

export function RowLink({ pathname, id, label, isDisabled, style, children }: RowLinkProps) {
  const trailParams = useChildTrailParams();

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
