import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { AppState, BackHandler, ScrollView, View } from 'react-native';
import { BottomNavigation, PaperProvider, Snackbar, Text } from 'react-native-paper';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from './src/components/AppHeader';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { MedicineForm } from './src/components/MedicineForm';
import { SettingsSheet } from './src/components/SettingsSheet';
import { IconNotice } from './src/components/IconNotice';
import { UpdateNotice } from './src/components/UpdateNotice';
import { VoiceReminder } from './src/components/VoiceReminder';
import { BigButton, styles } from './src/components/ui';
import { setDoses } from './src/lib/doses';
import { successFeedback } from './src/lib/haptics';
import { enableReminders, remindersEnabled, syncReminders } from './src/lib/reminders';
import { dateKey, dosesForDay, formatDay, greeting, groupByTime, pruneLog } from './src/lib/schedule';
import { DEFAULT_SETTINGS, type Settings } from './src/lib/settings';
import { loadData, loadSettings, saveData, saveSettings, type Data } from './src/lib/storage';
import type { Medicine } from './src/lib/types';
import { EasyTodayScreen } from './src/screens/EasyTodayScreen';
import { HealthScreen } from './src/screens/HealthScreen';
import { MedicinesScreen } from './src/screens/MedicinesScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { makeTheme } from './src/theme';

const TABS = [
  { key: 'Today', title: '今天', focusedIcon: 'calendar-check' },
  { key: 'My Pills', title: '我的藥', focusedIcon: 'pill' },
  { key: 'Search', title: '查藥', focusedIcon: 'magnify' },
  { key: 'Health', title: '健康', focusedIcon: 'heart-pulse' },
] as const;

const blank = (prefill: Partial<Medicine> = {}): Medicine => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  name: '', dose: '', times: ['08:00'], color: 'White', shape: 'Round', notes: '',
  ...prefill,
});

function Page({ hidden, children }: { hidden?: boolean; children: ReactNode }) {
  return (
    <View style={{ flex: 1, display: hidden ? 'none' : 'flex' }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.stack, { padding: 16, paddingTop: 8, width: '100%', maxWidth: 640, alignSelf: 'center' }]}
      >
        {children}
      </ScrollView>
    </View>
  );
}

function Main() {
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('Today');
  // Pages stay mounted after the first visit, so search results and scroll position are kept.
  const [visited, setVisited] = useState<string[]>(['Today']);
  const [editing, setEditing] = useState<Medicine | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [now, setNow] = useState(new Date());
  const [error, setError] = useState('');
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'display' | 'reminders' | 'data'>('display');
  const theme = makeTheme(settings);
  const [notice, setNotice] = useState<{ text: string; undo?: () => void } | null>(null);

  useEffect(() => {
    // If loading fails, data stays null so nothing overwrites the saved medicines.
    loadData()
      .then((d) => setData({ ...d, log: pruneLog(d.log, new Date()) }))
      .catch(() => setError('無法讀取藥品資料，請重新開啟 App。'));
    loadSettings().then(setSettings).catch(() => {});
    // Permission persists between launches, so keep alarms in sync without asking again.
    remindersEnabled().then(setAllowed).catch(() => {});
    const timer = setInterval(() => setNow(new Date()), 30_000);
    const listener = AppState.addEventListener('change', (state) => state === 'active' && setNow(new Date()));
    return () => { clearInterval(timer); listener.remove(); };
  }, []);

  useEffect(() => {
    if (data) saveData(data).catch(() => setError('無法儲存，儲存空間可能已滿。'));
  }, [data]);

  // The phone's Back button steps out of a form or back to Today instead of closing the app.
  useEffect(() => {
    const press = BackHandler.addEventListener('hardwareBackPress', () => {
      if (editing) setEditing(null);
      else if (tab !== 'Today') setTab('Today');
      else return false;
      return true;
    });
    return () => press.remove();
  }, [editing, tab]);

  useEffect(() => {
    setVisited((seen) => (seen.includes(tab) ? seen : [...seen, tab]));
  }, [tab]);

  const medicines = data?.medicines;
  const appointments = data?.appointments;
  const today = dateKey(now);
  const log = data?.log;
  useEffect(() => {
    // Runs again when a dose is marked, to drop its follow-up, and each new day to schedule further ahead.
    if (medicines && appointments && log && allowed) {
      syncReminders(medicines, appointments, log, settings.followUp).catch(() => setError('無法設定提醒。'));
    }
  }, [medicines, appointments, log, settings.followUp, allowed, today]);

  async function turnOnReminders() {
    try {
      const granted = await enableReminders();
      setAllowed(granted);
      setError(granted ? '' : '通知已被封鎖，請到設定中允許通知。');
    } catch {
      setError('此裝置不支援提醒功能。');
    }
  }

  function changeSettings(next: Settings) {
    setSettings(next);
    saveSettings(next).catch(() => setError('無法儲存設定。'));
  }

  function restore(backup: Data) {
    setData({ ...backup, log: pruneLog(backup.log, new Date()) });
    setShowSettings(false);
    setNotice({ text: `已還原 ${backup.medicines.length} 種藥` });
  }

  function save(medicine: Medicine) {
    setData((d) => d && {
      ...d,
      medicines: d.medicines.some((m) => m.id === medicine.id)
        ? d.medicines.map((m) => (m.id === medicine.id ? medicine : m))
        : [...d.medicines, medicine],
    });
    setEditing(null);
    setTab('My Pills');
    setNotice({ text: `已儲存「${medicine.name}」` });
  }

  function remove(id: string) {
    setData((d) => d && { ...d, medicines: d.medicines.filter((m) => m.id !== id) });
    setEditing(null);
    setNotice({ text: '已刪除藥品' });
  }

  function record(keys: string[], taken: boolean, time: Date) {
    setData((d) => d && setDoses(d, keys, taken, time));
  }

  /** Records one dose, or all the medicines taken together at one time. */
  function mark(keys: string[], taken: boolean) {
    if (!data) return;
    const changed = keys.filter((key) => !!data.log[key] !== taken);
    if (changed.length === 0) return;
    const time = new Date();
    record(changed, taken, time);
    if (taken) {
      successFeedback();
    }
    const done = changed.length > 1 ? `已記錄 ${changed.length} 種藥` : '已記錄';
    setNotice({ text: taken ? done : '已改為尚未服用', undo: () => record(changed, !taken, new Date()) });
  }

  const due = data ? groupByTime(dosesForDay(data.medicines, data.log, now)).filter((g) => g.status === 'due').map((g) => `${today} ${g.time}`).join() : '';

  const title = !editing
    ? TABS.find((t) => t.key === tab)!.title
    : data?.medicines.some((m) => m.id === editing.id) ? '編輯藥品' : '新增藥品';

  return (
    <SafeAreaProvider>
      <PaperProvider
        theme={theme}
        settings={{ icon: ({ name, color, size }) => <MaterialCommunityIcons name={name as any} color={color} size={size} /> }}
      >
        <SafeAreaView edges={editing ? ['left', 'right', 'bottom'] : ['left', 'right']} style={{ flex: 1, backgroundColor: theme.colors.background }}>
          <StatusBar style="dark" />
          <AppHeader
            title={title}
            subtitle={!editing && tab === 'Today' ? `${greeting(now)}，${formatDay(now)}` : undefined}
            onSettings={data && !editing ? () => { setSettingsTab('display'); setShowSettings(true); } : undefined}
          />
          {(!data || !!error) && (
            <View style={{ padding: 16 }}>
              {!!error && <Text accessibilityRole="alert" variant="titleMedium" style={{ color: theme.colors.error }}>{error}</Text>}
              {!data && !error && <Text variant="bodyLarge">載入中…</Text>}
            </View>
          )}
          {/* Clips the page slide-in: on phones, overflow to the right widens the whole web page. */}
          <View style={{ flex: 1, overflow: 'hidden' }}>
            {data && editing && (
              <MedicineForm
                initial={editing}
                onSave={save}
                onCancel={() => setEditing(null)}
                onFindDrug={data.medicines.some((m) => m.id === editing.id) ? undefined : () => { setEditing(null); setTab('Search'); }}
                onDelete={data.medicines.some((m) => m.id === editing.id) ? () => remove(editing.id) : undefined}
              />
            )}
            {data && TABS.filter((t) => visited.includes(t.key)).map(({ key }) => (
              <Page key={key} hidden={!!editing || tab !== key}>
                {key === 'Today' && (
                  <>
                    {!settings.easy && <UpdateNotice />}
                    <IconNotice onSteps={() => { setSettingsTab('data'); setShowSettings(true); }} />
                    {!allowed && !settings.easy && <BigButton mode="contained-tonal" icon="bell-ring" onPress={turnOnReminders}>開啟提醒</BigButton>}
                    {settings.easy ? (
                      <EasyTodayScreen voice={<VoiceReminder voice={settings.voice} due={due} />} data={data} now={now} onMark={mark} onAdd={() => setEditing(blank())} onNotice={(text) => setNotice({ text })} />
                    ) : (
                      <>
                        <VoiceReminder voice={settings.voice} due={due} />
                        <TodayScreen data={data} now={now} onMark={mark} onAdd={() => setEditing(blank())} onNotice={(text) => setNotice({ text })} />
                      </>
                    )}
                    {/* In easy mode this goes last, leaving the top of the screen to the medicine. */}
                    {!allowed && settings.easy && <BigButton mode="contained-tonal" icon="bell-ring" onPress={turnOnReminders}>開啟提醒</BigButton>}
                    {settings.easy && <UpdateNotice large />}
                  </>
                )}
                {key === 'My Pills' && <MedicinesScreen medicines={data.medicines} onAdd={() => setEditing(blank())} onEdit={setEditing} />}
                {key === 'Search' && <SearchScreen onAdd={(prefill) => setEditing(blank(prefill))} />}
                {key === 'Health' && (
                  <HealthScreen
                    data={data}
                    onAddRecord={(record) => { setData((d) => d && { ...d, measurements: [...d.measurements, record] }); setNotice({ text: '已儲存紀錄' }); }}
                    onRemoveRecord={(id) => setData((d) => d && { ...d, measurements: d.measurements.filter((m) => m.id !== id) })}
                    onProfile={(profile) => setData((d) => d && { ...d, profile })}
                    onAppointments={(appointments) => setData((d) => d && { ...d, appointments })}
                    onNotice={(text) => setNotice({ text })}
                  />
                )}
              </Page>
            ))}
          </View>
          {data && showSettings && (
            <SettingsSheet settings={settings} data={data} initialTab={settingsTab} onChange={changeSettings} onRestore={restore} onClose={() => setShowSettings(false)} />
          )}
          <Snackbar
            visible={!!notice}
            onDismiss={() => setNotice(null)}
            duration={5000}
            wrapperStyle={{ bottom: editing ? 0 : 88 }}
            action={notice?.undo ? { label: '復原', onPress: notice.undo } : undefined}
          >
            {notice?.text ?? ''}
          </Snackbar>
          {!editing && (
            <BottomNavigation.Bar
              navigationState={{ index: TABS.findIndex((t) => t.key === tab), routes: [...TABS] }}
              onTabPress={({ route }) => setTab(route.key as (typeof TABS)[number]['key'])}
            />
          )}
        </SafeAreaView>
      </PaperProvider>
    </SafeAreaProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Main />
    </ErrorBoundary>
  );
}
