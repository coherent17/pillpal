import { useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { ActivityIndicator, SegmentedButtons, Text, useTheme } from 'react-native-paper';

import { translate as toChinese, TranslationLimit } from '../lib/translate';
import { FadeIn } from './FadeIn';
import { BigButton } from './ui';

const shorten = (text: string) => (text.length > 300 ? `${text.slice(0, 300)}…` : text);

/** A titled list that shows a few points first. English lists can be switched to Chinese in place. */
export function Bullets({ title, points, limit = 4, translate }: {
  title: string;
  points: string[];
  limit?: number;
  translate?: boolean;
}) {
  const { colors } = useTheme();
  const [all, setAll] = useState(false);
  const [language, setLanguage] = useState('en');
  const [chinese, setChinese] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Error | null>(null);
  const [retry, setRetry] = useState(0);
  const visible = (all ? points : points.slice(0, limit)).map(shorten);
  const wanted = useRef(visible);
  wanted.current = visible;

  // Only the points on screen are translated, to stay within the free daily allowance.
  useEffect(() => {
    if (language !== 'zh') return;
    let cancelled = false;
    (async () => {
      setBusy(true);
      setProblem(null);
      try {
        for (const point of wanted.current) {
          const result = await toChinese(point);
          if (cancelled) return;
          setChinese((done) => ({ ...done, [point]: result }));
        }
      } catch (e) {
        if (!cancelled) setProblem(e instanceof Error ? e : new Error('翻譯失敗。'));
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
      setBusy(false);
    };
  }, [language, all, retry]);

  if (points.length === 0) return null;

  return (
    <View style={{ gap: 10 }}>
      <Text variant="titleLarge">{title}</Text>
      {translate && (
        <SegmentedButtons
          value={language}
          onValueChange={setLanguage}
          buttons={[{ value: 'en', label: 'English 原文' }, { value: 'zh', label: '中文翻譯', icon: 'translate' }]}
        />
      )}
      {language === 'zh' && <Text variant="bodyMedium">機器翻譯可能有誤，請以英文原文及藥師說明為準。</Text>}
      {visible.map((point, index) => {
        const translated = language === 'zh' ? chinese[point] : undefined;
        return (
          <FadeIn key={`${index}-${translated ? 'zh' : 'en'}`}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Text variant="bodyLarge" style={{ color: colors.primary }}>●</Text>
              <Text variant="bodyLarge" style={{ flex: 1, opacity: language === 'zh' && !translated ? 0.5 : 1 }}>{translated ?? point}</Text>
            </View>
          </FadeIn>
        );
      })}
      {busy && <ActivityIndicator accessibilityLabel="翻譯中" />}
      {language === 'zh' && problem && (
        <>
          <Text accessibilityRole="alert" variant="titleMedium" style={{ color: colors.error }}>
            {problem instanceof TranslationLimit ? problem.message : '翻譯失敗，請檢查網路後再試。'}
          </Text>
          <BigButton mode="outlined" icon="refresh" onPress={() => setRetry(retry + 1)}>再試一次</BigButton>
          <BigButton
            mode="text"
            icon="open-in-new"
            onPress={() => Linking.openURL(`https://translate.google.com/?sl=en&tl=zh-TW&op=translate&text=${encodeURIComponent(visible.join('\n').slice(0, 1500))}`).catch(() => {})}
          >
            改用 Google 翻譯（開新頁面）
          </BigButton>
        </>
      )}
      {points.length > limit && (
        <BigButton mode="text" icon={all ? 'chevron-up' : 'chevron-down'} onPress={() => setAll(!all)}>
          {all ? '收合' : `顯示全部（${points.length} 點）`}
        </BigButton>
      )}
    </View>
  );
}
