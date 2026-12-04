import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { FadeIn } from './FadeIn';
import { BigButton, styles } from './ui';

export function EmptyState({ icon, title, message, action, onAction }: {
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  message: string;
  action?: string;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <FadeIn>
      <View style={[styles.stack, { alignItems: 'center', paddingVertical: 32 }]}>
        <View style={[styles.center, { width: 112, height: 112, borderRadius: 56, backgroundColor: colors.primaryContainer }]}>
          <MaterialCommunityIcons name={icon} size={60} color={colors.primary} />
        </View>
        <Text variant="headlineSmall" style={{ textAlign: 'center' }}>{title}</Text>
        <Text variant="bodyLarge" style={{ textAlign: 'center' }}>{message}</Text>
        {action && <BigButton icon="plus" onPress={onAction}>{action}</BigButton>}
      </View>
    </FadeIn>
  );
}
