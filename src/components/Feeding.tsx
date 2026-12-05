import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import type { Outfit } from '../lib/badges';
import { nativeDriver } from '../lib/useMotion';
import type { Medicine } from '../lib/types';
import { MascotFigure } from './Mascot';
import { PillIcon } from './PillIcon';

export interface Meal {
  /** Everything taken in this mouthful. */
  medicines: Medicine[];
  days: number;
  allDone: boolean;
}

/** The reward for taking a dose: the pill drops in, the mascot gulps it and cheers. Tap to skip. */
export function Feeding({ meal, outfit, onDone }: { meal: Meal; outfit: Outfit; onDone: () => void }) {
  const drop = useRef(new Animated.Value(0)).current;
  const gulp = useRef(new Animated.Value(1)).current;
  const hearts = useRef(new Animated.Value(0)).current;
  const [eaten, setEaten] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  const several = meal.medicines.length > 1;

  useEffect(() => {
    Animated.timing(drop, { toValue: 1, duration: 650, easing: Easing.in(Easing.quad), useNativeDriver: nativeDriver }).start(() => {
      setEaten(true);
      gulp.setValue(1.28);
      Animated.spring(gulp, { toValue: 1, friction: 3, useNativeDriver: nativeDriver }).start();
      Animated.timing(hearts, { toValue: 1, duration: 1400, useNativeDriver: nativeDriver }).start();
    });
    const timer = setTimeout(() => done.current(), 2600);
    return () => clearTimeout(timer);
  }, [drop, gulp, hearts]);

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="關閉" onPress={onDone} style={[StyleSheet.absoluteFill, local.shade]}>
      <View style={local.stage}>
        {!eaten && (
          <Animated.View
            style={[local.pill, {
              transform: [
                { translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-190, 70] }) },
                // A single pill tumbles; a handful falls side by side.
                { rotate: drop.interpolate({ inputRange: [0, 1], outputRange: ['0deg', several ? '0deg' : '300deg'] }) },
                { scale: drop.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 0.9, 0.3] }) },
              ],
            }]}
          >
            {meal.medicines.slice(0, 5).map((m) => <PillIcon key={m.id} color={m.color} shape={m.shape} size={several ? 52 : 72} />)}
          </Animated.View>
        )}
        <Animated.View style={{ transform: [{ scale: gulp }] }}>
          <MascotFigure mood={eaten ? 'happy' : 'calm'} width={170} outfit={outfit} />
        </Animated.View>
        {eaten && ['💚', '✨', '💛', '⭐', '💚'].map((heart, i) => (
          <Animated.Text
            key={i}
            style={[local.heart, {
              left: 20 + i * 55,
              opacity: hearts.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
              transform: [{ translateY: hearts.interpolate({ inputRange: [0, 1], outputRange: [80 + (i % 2) * 40, -90 - (i % 3) * 30] }) }],
            }]}
          >
            {heart}
          </Animated.Text>
        ))}
      </View>
      <View accessibilityLiveRegion="polite" style={local.words}>
        <Text variant="headlineMedium" style={local.title}>{!eaten ? '啊——' : meal.allDone ? '今天全部完成！🎉' : '好棒！'}</Text>
        <Text variant="titleLarge" style={local.title}>
          {eaten ? (meal.days > 1 ? `🔥 連續 ${meal.days} 天` : '小花喝到水了 🌱') : several ? `${meal.medicines.length} 種藥一起吃` : meal.medicines[0].name}
        </Text>
      </View>
    </Pressable>
  );
}

const local = StyleSheet.create({
  shade: { backgroundColor: '#06282aee', alignItems: 'center', justifyContent: 'center', zIndex: 10, gap: 24 },
  stage: { width: 300, height: 300, alignItems: 'center', justifyContent: 'center' },
  pill: { position: 'absolute', top: 70, zIndex: 2, flexDirection: 'row', gap: 4 },
  heart: { position: 'absolute', top: 110, fontSize: 34 },
  words: { alignItems: 'center', gap: 8, minHeight: 100, paddingHorizontal: 24 },
  title: { color: '#ffffff', textAlign: 'center' },
});
