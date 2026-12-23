import { View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** The title of the page, left-aligned on the page itself, with settings at the right. */
export function AppHeader({ title, subtitle, onSettings }: { title: string; subtitle?: string; onSettings?: () => void }) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: top + 14, paddingBottom: 10, paddingLeft: 20, paddingRight: 8, flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" variant="headlineMedium" style={{ fontWeight: '700', color: colors.onSurface }}>{title}</Text>
        {!!subtitle && <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>{subtitle}</Text>}
      </View>
      {onSettings && <IconButton icon="cog-outline" size={28} accessibilityLabel="設定" onPress={onSettings} />}
    </View>
  );
}
