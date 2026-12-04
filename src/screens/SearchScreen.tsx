import { useRef, useState } from 'react';
import { View } from 'react-native';
import { ActivityIndicator, Card, Searchbar, SegmentedButtons, Text, useTheme } from 'react-native-paper';

import { BigButton, styles } from '../components/ui';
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
      <Text variant="titleMedium">{title}</Text>
      <Text variant="bodyLarge">{body.length > 1500 ? `${body.slice(0, 1500)}… (shortened)` : body}</Text>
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
    <Card>
      <Card.Content style={styles.stack}>
        <View>
          <Text variant="titleLarge">{drug.brandName}</Text>
          <Text variant="bodyLarge">{drug.genericName}</Text>
        </View>
        <BigButton mode="outlined" icon={open ? 'chevron-up' : 'chevron-down'} onPress={() => setOpen(!open)}>
          {open ? 'Hide details' : 'Show details'}
        </BigButton>
        {open && (
          <>
            <Section title="Used for" body={drug.uses} />
            <Section title="Side effects" body={drug.sideEffects} />
            <Section title="Warnings" body={drug.warnings} />
            {!!drug.genericName && <BigButton mode="text" onPress={loadReactions}>Most reported reactions</BigButton>}
            <Section title="Reported to the FDA (not proof of cause)" body={reactions} />
            <BigButton icon="plus" onPress={() => onAdd(drug.brandName)}>Add to my pills</BigButton>
          </>
        )}
      </Card.Content>
    </Card>
  );
}

export function SearchScreen({ onAdd }: { onAdd: (name: string) => void }) {
  const { colors } = useTheme();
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

  function changeMode(next: SearchMode) {
    latest.current++;
    setMode(next);
    setResults(null);
    setLoading(false);
    setError('');
  }

  return (
    <View style={styles.stack}>
      <Card mode="contained">
        <Card.Content>
          <Text variant="bodyMedium">
            Information from openFDA (US labels, English). It is not medical advice. Ask a doctor or pharmacist before taking or stopping any medicine.
          </Text>
        </Card.Content>
      </Card>
      <SegmentedButtons
        value={mode}
        onValueChange={(value) => changeMode(value as SearchMode)}
        buttons={MODES.map((m) => ({ value: m.mode, label: m.label }))}
      />
      <Searchbar
        accessibilityLabel="Search"
        placeholder={MODES.find((m) => m.mode === mode)!.hint}
        value={term}
        onChangeText={setTerm}
        onSubmitEditing={search}
        onIconPress={search}
      />
      <BigButton icon="magnify" onPress={search} disabled={loading}>Search</BigButton>
      {loading && <ActivityIndicator size="large" />}
      {!!error && <Text accessibilityRole="alert" variant="titleMedium" style={{ color: colors.error }}>{error}</Text>}
      {results?.length === 0 && <Text variant="bodyLarge">No results found.</Text>}
      {mode === 'symptom' && !!results?.length && <Text variant="bodyLarge">These labels mention your symptom. This is not a recommendation.</Text>}
      {results?.map((drug) => <Result key={drug.id} drug={drug} onAdd={onAdd} />)}
    </View>
  );
}
