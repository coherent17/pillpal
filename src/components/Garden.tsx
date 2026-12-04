import { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { Card, ProgressBar, Text } from 'react-native-paper';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { tapFeedback } from '../lib/haptics';
import { growth, streak } from '../lib/garden';
import { nativeDriver, useLoop } from '../lib/useMotion';
import type { DoseLog } from '../lib/types';
import { PressableScale } from './PressableScale';

const leaf = (x: number, y: number, angle: number, size: number) => (
  <Ellipse cx={x} cy={y} rx={size} ry={size * 0.46} fill="#5fb85a" transform={`rotate(${angle} ${x} ${y})`} />
);

function Plant({ stage }: { stage: number }) {
  const top = [128, 108, 84, 62, 52][stage];
  return (
    <Svg width={150} height={180} viewBox="0 0 150 180">
      {stage === 0 && <Ellipse cx={75} cy={128} rx={9} ry={7} fill="#a1724a" />}
      {stage > 0 && <Path d={`M75 134 C70 ${(134 + top) / 2 + 10} 80 ${(134 + top) / 2 - 10} 75 ${top}`} stroke="#3f8f45" strokeWidth={6} strokeLinecap="round" fill="none" />}
      {stage > 0 && <G>{leaf(63, top + 4, 28, 14)}{leaf(87, top + 4, -28, 14)}</G>}
      {stage > 1 && <G>{leaf(58, 108, 20, 18)}{leaf(94, 98, -24, 18)}</G>}
      {stage === 3 && <Path d="M75 36 C94 50 90 68 75 70 C60 68 56 50 75 36 Z" fill="#f28ab2" />}
      {stage === 4 && (
        <G>
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <Ellipse key={angle} cx={75} cy={30} rx={13} ry={22} fill="#ff8fb3" transform={`rotate(${angle} 75 52)`} />
          ))}
          <Circle cx={75} cy={52} r={14} fill="#ffd35c" />
        </G>
      )}
      <Path d="M42 132 h66 l-9 44 h-48 z" fill="#d9774a" />
      <Path d="M36 126 h78 v12 h-78 z" fill="#c4633a" />
    </Svg>
  );
}

/** The user's plant. It sways, grows as doses are recorded and wiggles when touched. */
export function Garden({ log, now }: { log: DoseLog; now: Date }) {
  const { doses, stage, name, remaining, progress } = growth(log);
  const days = streak(log, now);
  const sway = useLoop(2200);
  const size = useRef(new Animated.Value(1)).current;
  const [drops, setDrops] = useState(0);
  const bounce = () => {
    size.setValue(0.85);
    Animated.spring(size, { toValue: 1, friction: 3, useNativeDriver: nativeDriver }).start();
  };
  useEffect(bounce, [doses, size]);

  return (
    <Card style={{ overflow: 'hidden' }}>
      <Card.Content style={{ gap: 10 }}>
        <Text variant="titleLarge">我的健康小花園</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <PressableScale accessibilityLabel="摸摸我的植物" onPress={() => { tapFeedback(); setDrops((n) => n + 1); bounce(); }}>
            <Animated.View
              style={{
                borderRadius: 24,
                backgroundColor: '#e3f4fb',
                transform: [{ scale: size }, { rotate: sway.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] }) }],
              }}
            >
              <Plant stage={stage} />
            </Animated.View>
          </PressableScale>
          <View style={{ flex: 1, gap: 8 }}>
            <Text variant="headlineSmall">{name}</Text>
            {days > 0 && <Text variant="titleMedium">🔥 連續 {days} 天</Text>}
            <ProgressBar progress={progress} color="#5fb85a" style={{ height: 12, borderRadius: 6 }} />
            <Text variant="bodyMedium">{remaining ? `再吃 ${remaining} 次藥就會長大` : '花開得很漂亮！'}</Text>
            {drops > 0 && <Text variant="bodyMedium">{['謝謝您照顧我 💧', '我會慢慢長大 🌱', '今天天氣真好 ☀️'][(drops - 1) % 3]}</Text>}
          </View>
        </View>
      </Card.Content>
    </Card>
  );
}
