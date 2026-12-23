import { Component, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Listener = (error: Error) => void;
let listener: Listener | undefined;

/** Lets errors that happen outside drawing the screen (taps, timers, network) reach the same fallback. */
export function reportFatal(error: unknown): void {
  listener?.(error instanceof Error ? error : new Error(String(error)));
}

// A fatal JavaScript error would close the app. Showing the fallback keeps the saved data safe and
// gives a way to carry on. In development the usual red error screen is kept.
const utils = (globalThis as any).ErrorUtils;
if (utils?.setGlobalHandler && !__DEV__) utils.setGlobalHandler((error: unknown) => reportFatal(error));

/** Shown instead of a blank screen when something goes wrong. Plain components only, as the theme may be what failed. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidMount() {
    listener = (error) => this.setState({ error });
  }

  componentWillUnmount() {
    listener = undefined;
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <View accessibilityRole="alert" style={local.screen}>
        <Text style={local.title}>哎呀，出了點問題</Text>
        <Text style={local.body}>您的用藥資料都還在。請按下面的按鈕重新開始。</Text>
        <Pressable accessibilityRole="button" onPress={() => this.setState({ error: undefined })} style={local.button}>
          <Text style={local.buttonText}>重新開始</Text>
        </Pressable>
        <Text style={local.detail}>{this.state.error.message.slice(0, 200)}</Text>
      </View>
    );
  }
}

const local = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 20, backgroundColor: '#f4fbfa' },
  title: { fontSize: 30, fontWeight: '700', color: '#1b1b1b', textAlign: 'center' },
  body: { fontSize: 22, color: '#1b1b1b', textAlign: 'center' },
  button: { minHeight: 64, paddingHorizontal: 36, borderRadius: 32, backgroundColor: '#00696b', alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 24, fontWeight: '700', color: '#fff' },
  detail: { fontSize: 14, color: '#5c6b6b', textAlign: 'center' },
});
