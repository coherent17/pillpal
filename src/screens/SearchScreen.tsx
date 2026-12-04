import { useRef, useState } from 'react';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';

import { Button, Chip, styles, theme } from '../components/ui';
import { reportedReactions, searchDrugs, type DrugInfo, type SearchMode } from '../lib/openfda';

const MODES: { mode: SearchMode; label: string; hint: string }[] = [
  { mode: 'name', label: 'Drug name', hint: 'e.g. ibuprofen' },
  { mode: 'symptom', label: 'Symptom', hint: 'e.g. headache' },
  { mode: 'sideEffect', label: 'Side effect', hint: 'e.g. dizziness' },
];

function Section({ title, body }: { title: string; body: string }) {
  if (!body) return null;
  return (
    <>
      <Text style={styles.heading}>{title}</Text>
      <Text style={styles.body}>{body.length > 1500 ? `${body.slice(0, 1500)}… (shortened)` : body}</Text>
    </>
  );
}

function Result({ drug, onAdd }: { drug: DrugInfo; onAdd: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [reactions, setReactions] = useState('');

  async function loadReactions() {
    try {
      setReactions('Loading…');
      const list = await reportedReactions(drug.genericName);
      setReactions(list.join('\n') || 'No reports found.');
    } catch {
      setReactions('Could not load reports.');
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>{drug.brandName}</Text>
      <Text style={styles.body}>{drug.genericName}</Text>
      <Button kind="plain" label={open ? 'Hide details' : 'Show details'} onPress={() => setOpen(!open)} />
      {open && (
        <>
          <Section title="Used for" body={drug.uses} />
          <Section title="Side effects" body={drug.sideEffects} />
          <Section title="Warnings" body={drug.warnings} />
          {!!drug.genericName && <Button kind="plain" label="Most reported reactions" onPress={loadReactions} />}
          <Section title="Reported to the FDA (not proof of cause)" body={reactions} />
          <Button label="Add to my pills" onPress={() => onAdd(drug.brandName)} />
        </>
      )}
    </View>
  );
}

export function SearchScreen({ onAdd }: { onAdd: (name: string) => void }) {
  const [mode, setMode] = useState<SearchMode>('name');
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<DrugInfo[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const latest = useRef(0);

  async function search() {
    if (!term.trim()) return;
    const request = ++latest.current;
    setLoading(true);
    setError('');
    setResults(null);
    try {
      const found = await searchDrugs(mode, term);
      if (request === latest.current) setResults(found);
    } catch (e) {
      if (request === latest.current) setError(e instanceof Error ? e.message : 'Search failed.');
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }

  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.title}>Drug Search</Text>
      <Text style={[styles.body, { color: theme.danger }]}>
        Information from openFDA (US labels, English). It is not medical advice. Ask a doctor or pharmacist before taking or stopping any medicine.
      </Text>
      <View style={styles.row}>
        {MODES.map((m) => (
          <Chip key={m.mode} label={m.label} selected={mode === m.mode} onPress={() => { latest.current++; setMode(m.mode); setResults(null); setLoading(false); setError(''); }} />
        ))}
      </View>
      <TextInput
        accessibilityLabel="Search"
        style={styles.input}
        placeholder={MODES.find((m) => m.mode === mode)!.hint}
        value={term}
        onChangeText={setTerm}
        onSubmitEditing={search}
        returnKeyType="search"
      />
      <Button label="Search" onPress={search} disabled={loading} />
      {loading && <ActivityIndicator size="large" color={theme.primary} />}
      {!!error && <Text accessibilityRole="alert" style={[styles.body, { color: theme.danger }]}>{error}</Text>}
      {results?.length === 0 && <Text style={styles.body}>No results found.</Text>}
      {mode === 'symptom' && !!results?.length && <Text style={styles.body}>These labels mention your symptom. This is not a recommendation.</Text>}
      {results?.map((drug) => <Result key={drug.id} drug={drug} onAdd={onAdd} />)}
    </View>
  );
}
