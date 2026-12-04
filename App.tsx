import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { MedicineForm } from './src/components/MedicineForm';
import { Button, Chip, styles, theme } from './src/components/ui';
import { enableReminders, syncReminders } from './src/lib/reminders';
import { pruneLog } from './src/lib/schedule';
import { loadData, saveData, type Data } from './src/lib/storage';
import type { Medicine } from './src/lib/types';
import { MedicinesScreen } from './src/screens/MedicinesScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { TodayScreen } from './src/screens/TodayScreen';

const TABS = ['Today', 'My Pills', 'Search'] as const;

const blank = (name = ''): Medicine => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  name, dose: '', times: ['08:00'], color: 'White', shape: 'Round', notes: '',
});

export default function App() {
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Today');
  const [editing, setEditing] = useState<Medicine | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [now, setNow] = useState(new Date());
  const [error, setError] = useState('');

  useEffect(() => {
    // If loading fails, data stays null so nothing overwrites the saved medicines.
    loadData()
      .then((d) => setData({ ...d, log: pruneLog(d.log, new Date()) }))
      .catch(() => setError('Could not load your medicines. Please restart the app.'));
    const timer = setInterval(() => setNow(new Date()), 30_000);
    const listener = AppState.addEventListener('change', (state) => state === 'active' && setNow(new Date()));
    return () => { clearInterval(timer); listener.remove(); };
  }, []);

  useEffect(() => {
    if (data) saveData(data).catch(() => setError('Could not save. Your storage may be full.'));
  }, [data]);

  const medicines = data?.medicines;
  useEffect(() => {
    if (medicines && allowed) syncReminders(medicines).catch(() => setError('Could not set reminders.'));
  }, [medicines, allowed]);

  async function turnOnReminders() {
    try {
      const granted = await enableReminders();
      setAllowed(granted);
      setError(granted ? '' : 'Notifications are blocked. Please allow them in your settings.');
    } catch {
      setError('Reminders are not available on this device.');
    }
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
  }

  function remove(id: string) {
    setData((d) => d && { ...d, medicines: d.medicines.filter((m) => m.id !== id) });
    setEditing(null);
  }

  function toggle(key: string) {
    setData((d) => {
      if (!d) return d;
      const log = { ...d.log };
      if (log[key]) delete log[key];
      else log[key] = new Date().toISOString();
      return { ...d, log };
    });
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
        <StatusBar style="dark" />
        <ScrollView
          key={editing ? 'form' : tab}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.screen, { width: '100%', maxWidth: 640, alignSelf: 'center' }]}
        >
          {!!error && <Text accessibilityRole="alert" style={[styles.body, { color: theme.danger }]}>{error}</Text>}
          {!data ? (
            <Text style={styles.body}>Loading…</Text>
          ) : editing ? (
            <MedicineForm
              initial={editing}
              onSave={save}
              onCancel={() => setEditing(null)}
              onDelete={data.medicines.some((m) => m.id === editing.id) ? () => remove(editing.id) : undefined}
            />
          ) : (
            <>
              {!allowed && tab === 'Today' && <Button label="🔔 Turn on reminders" onPress={turnOnReminders} />}
              {tab === 'Today' && <TodayScreen medicines={data.medicines} log={data.log} now={now} onToggle={toggle} />}
              {tab === 'My Pills' && <MedicinesScreen medicines={data.medicines} onAdd={() => setEditing(blank())} onEdit={setEditing} />}
              {tab === 'Search' && <SearchScreen onAdd={(name) => setEditing(blank(name))} />}
            </>
          )}
        </ScrollView>
        {!editing && (
          <View style={[styles.row, { justifyContent: 'center', padding: 12, backgroundColor: theme.card }]}>
            {TABS.map((t) => <Chip key={t} label={t} selected={tab === t} onPress={() => setTab(t)} />)}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
