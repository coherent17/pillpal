import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';

import { nativeDriver, useReducedMotion } from '../lib/useMotion';

const PALETTE = ['#ffc148', '#ff6f61', '#4db6ac', '#7e57c2', '#42a5f5', '#9ccc65'];

/** A shower of paper whenever `burst` goes up. It never blocks touches. */
export function Confetti({ burst }: { burst: number }) {
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const [running, setRunning] = useState(false);
  const pieces = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => ({
        color: PALETTE[i % PALETTE.length],
        start: Math.random(),
        drift: (Math.random() - 0.5) * 160,
        rise: 80 + Math.random() * 180,
        spin: (Math.random() - 0.5) * 1440,
        size: 7 + Math.random() * 8,
      })),
    [burst],
  );

  useEffect(() => {
    if (!burst || reduced) return;
    setRunning(true);
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: 1700, easing: Easing.linear, useNativeDriver: nativeDriver })
      .start(({ finished }) => finished && setRunning(false));
  }, [burst, reduced, progress]);

  if (!running) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', zIndex: 20 }]}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: p.start * width,
            top: height * 0.35,
            width: p.size,
            height: p.size * 1.6,
            borderRadius: 2,
            backgroundColor: p.color,
            opacity: progress.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
              { translateY: progress.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, -p.rise, height * 0.6] }) },
              { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}
