import { useRef } from 'react';
import { ScrollView, View } from 'react-native';

export default {
  ScrollView,
  View,
  createAnimatedComponent: <Component>(component: Component): Component => component,
};

export function useAnimatedRef<Element>() {
  return useRef<Element>(null);
}

export function useSharedValue<Value>(initialValue: Value) {
  const value = useRef(initialValue);
  return {
    get: () => value.current,
    set: (nextValue: Value) => {
      value.current = nextValue;
    },
  };
}

export function useAnimatedReaction(): void {}
