import { useRef } from 'react';

module.exports = {
  ...jest.requireActual<object>('react-native-reanimated/src/mock'),
  useAnimatedRef: useStableRef,
};

function useStableRef() {
  return useRef(null);
}
