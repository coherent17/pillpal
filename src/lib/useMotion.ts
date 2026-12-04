import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';

export const nativeDriver = Platform.OS !== 'web';

/** True when the user asked their phone to cut down on movement. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => listener.remove();
  }, []);
  return reduced;
}

/** A value that glides to each new target, for drawings that cannot be animated directly. */
export function useGlide(target: number, duration = 700): number {
  const animated = useRef(new Animated.Value(0)).current;
  const [value, setValue] = useState(0);
  useEffect(() => {
    const id = animated.addListener((state) => setValue(state.value));
    Animated.timing(animated, { toValue: target, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => animated.removeListener(id);
  }, [animated, target, duration]);
  return value;
}

/** Repeats 0 → 1 → 0 for gentle floating or pulsing. Stays at 0 when motion is reduced. */
export function useLoop(duration: number): Animated.Value {
  const value = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return value.setValue(0);
    const step = (toValue: number) =>
      Animated.timing(value, { toValue, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver });
    const loop = Animated.loop(Animated.sequence([step(1), step(0)]));
    loop.start();
    return () => loop.stop();
  }, [value, duration, reduced]);
  return value;
}
