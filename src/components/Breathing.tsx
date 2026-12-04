import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, View } from 'react-native';
import { Text } from 'react-native-paper';

import { successFeedback } from '../lib/haptics';
import { nativeDriver } from '../lib/useMotion';
import { MascotFigure } from './Mascot';
import { BigButton } from './ui';

const ROUNDS = 5;

/** A calm pause: breathe in while the circle grows, out while it shrinks. */
export function Breathing({ onClose }: { onClose: () => void }) {
  const size = useRef(new Animated.Value(0)).current;
  const [round, setRound] = useState(1);
  const [inhale, setInhale] = useState(true);
  const finished = round > ROUNDS;

  useEffect(() => {
    if (finished) {
      successFeedback();
      return;
    }
    const animation = Animated.timing(size, {
      toValue: inhale ? 1 : 0,
      duration: inhale ? 4000 : 6000,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: nativeDriver,
    });
    animation.start(({ finished: complete }) => {
      if (!complete) return;
      if (!inhale) setRound((n) => n + 1);
      setInhale(!inhale);
    });
    return () => animation.stop();
  }, [inhale, finished, size]);

  return (
    <Modal animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#0b2f3a', alignItems: 'center', justifyContent: 'center', gap: 28, padding: 24 }}>
        <Text variant="titleLarge" style={{ color: '#fff' }}>{finished ? '很好，放輕鬆了' : `第 ${round} / ${ROUNDS} 次`}</Text>
        <View style={{ width: 280, height: 280, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View
            style={{ position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: '#4db6ac66', transform: [{ scale: size.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }}
          />
          <MascotFigure mood={finished ? 'happy' : 'sleepy'} width={110} />
        </View>
        <Text variant="headlineMedium" style={{ color: '#fff', textAlign: 'center' }}>
          {finished ? '現在可以量血壓了' : inhale ? '慢慢吸氣…' : '慢慢吐氣…'}
        </Text>
        <BigButton mode="contained" buttonColor="#ffffff" textColor="#0b2f3a" onPress={onClose}>{finished ? '完成' : '結束'}</BigButton>
        {!finished && <Text variant="bodyMedium" style={{ color: '#cfe8e6' }}>如果覺得頭暈或不舒服，請停止。</Text>}
      </View>
    </Modal>
  );
}
