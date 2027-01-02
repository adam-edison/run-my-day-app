import { useState } from 'react';
import type * as Reanimated from 'react-native-reanimated';

const mock = jest.requireActual<typeof Reanimated>('react-native-reanimated/src/mock');

const { useSharedValue: createSharedValue } = mock;

module.exports = {
  ...mock,
  useAnimatedRef: useStableRef,
  useScrollOffset: () => useStableSharedValue(0),
  useSharedValue: useStableSharedValue,
};

function useStableRef() {
  const [ref] = useState(() => ({ current: null, observe: () => () => undefined }));
  return ref;
}

function useStableSharedValue<Value>(initial: Value) {
  const [sharedValue] = useState(() => createSharedValue(initial));
  return sharedValue;
}
