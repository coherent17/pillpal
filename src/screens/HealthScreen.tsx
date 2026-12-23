import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { IconButton, SegmentedButtons, Text, TextInput, useTheme } from 'react-native-paper';

import { Appointments } from '../components/Appointments';
import { WeekChart } from '../components/WeekChart';
import { TrendChart } from '../components/TrendChart';
import { BigButton, ChoiceChip, styles } from '../components/ui';
import { describeMeasurement, KINDS, readMeasurement, type Measurement, type MeasurementKind, type Profile } from '../lib/health';
import type { Appointment } from '../lib/daily';
import { tapFeedback } from '../lib/haptics';
import { shareText } from '../lib/share';
import { speak } from '../lib/speech';
import type { Data } from '../lib/storage';
import { emergencyText } from '../lib/summary';
import { Card } from '../components/Card';

const BLOOD_TYPES = ['A', 'B', 'O', 'AB', '不確定'];

const NO_INPUT = { value: '', value2: '', pulse: '' };

const ICONS = { bp: 'heart-pulse', sugar: 'water-outline', weight: 'scale-bathroom' } as const;

function Records({ records, onAdd, onRemove }: {
  records: Measurement[];
  onAdd: (record: Measurement) => void;
  onRemove: (id: string) => void;
}) {
  const { colors } = useTheme();
  const [kind, setKind] = useState<MeasurementKind>('bp');
  const [input, setInput] = useState(NO_INPUT);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState('');
  const [view, setView] = useState<'add' | 'trend'>('add');
  const mine = records.filter((r) => r.kind === kind).sort((a, b) => b.at.localeCompare(a.at));
  const info = KINDS[kind];

  function save() {
    const result = readMeasurement(kind, input, new Date());
    if (typeof result === 'string') return setError(result);
    setError('');
    setInput(NO_INPUT);
    onAdd(result);
  }

  const field = (key: keyof typeof NO_INPUT, label: string) => (
    <TextInput mode="outlined" label={label} keyboardType="decimal-pad" value={input[key]} onChangeText={(text) => setInput({ ...input, [key]: text })} />
  );

  return (
    <View style={styles.stack}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(Object.keys(KINDS) as MeasurementKind[]).map((k) => {
          const active = kind === k;
          const latest = records.filter((r) => r.kind === k).sort((a, b) => b.at.localeCompare(a.at))[0];
          return (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => { tapFeedback(); setKind(k); setInput(NO_INPUT); setError(''); }}
              style={{ flex: 1, alignItems: 'center', gap: 4, padding: 12, borderRadius: 14, borderWidth: active ? 2 : 1, borderColor: active ? colors.primary : colors.outlineVariant, backgroundColor: active ? colors.primaryContainer : colors.surface }}
            >
              <MaterialCommunityIcons name={ICONS[k]} size={30} color={colors.primary} />
              <Text variant="titleMedium" style={{ fontWeight: '700' }}>{KINDS[k].label}</Text>
              <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant, fontVariant: ['tabular-nums'] }}>
                {latest ? (k === 'bp' ? `${latest.value}/${latest.value2}` : `${latest.value}`) : '—'}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <SegmentedButtons
        value={view}
        onValueChange={(value) => setView(value as 'add' | 'trend')}
        buttons={[{ value: 'add', label: '新增紀錄' }, { value: 'trend', label: '趨勢與紀錄' }]}
      />
      {view === 'add' && (
      <Card>
        <Card.Content style={styles.stack}>
          <Text variant="titleLarge">記一筆{info.label}</Text>
          {field('value', `${info.first}（${info.unit}）`)}
          {kind === 'bp' && field('value2', '舒張壓（低壓）')}
          {kind === 'bp' && field('pulse', '脈搏（可不填）')}
          {!!error && <Text accessibilityRole="alert" variant="titleMedium" style={{ color: colors.error }}>{error}</Text>}
          <BigButton icon="content-save" onPress={save}>儲存紀錄</BigButton>
        </Card.Content>
      </Card>
      )}
      {view === 'trend' && (
      <Card>
        <Card.Content style={styles.stack}>
          <Text variant="titleLarge">趨勢</Text>
          <TrendChart records={mine} />
          {mine.slice(0, 10).map((r) => (
            <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: colors.outlineVariant, paddingTop: 6 }}>
              <View style={{ flex: 1 }}>
                <Text variant="titleMedium" style={{ fontVariant: ['tabular-nums'] }}>{describeMeasurement(r)}</Text>
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {new Date(r.at).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
              <IconButton
                icon={confirming === r.id ? 'delete-alert' : 'delete-outline'}
                iconColor={colors.error}
                accessibilityLabel={confirming === r.id ? '再按一次即刪除' : '刪除'}
                onPress={() => (confirming === r.id ? onRemove(r.id) : setConfirming(r.id))}
              />
            </View>
          ))}
          <Text variant="bodyMedium">數值是否正常因人而異，請與您的醫師討論。</Text>
        </Card.Content>
      </Card>
      )}
    </View>
  );
}

function Emergency({ data, onProfile, onNotice }: {
  data: Data;
  onProfile: (profile: Profile) => void;
  onNotice: (text: string) => void;
}) {
  const { colors } = useTheme();
  const { profile, medicines } = data;
  const [editing, setEditing] = useState(false);
  const text = emergencyText(profile, medicines);

  const field = (key: keyof Profile, label: string, numeric = false) => (
    <TextInput mode="outlined" label={label} keyboardType={numeric ? 'phone-pad' : 'default'} value={profile[key]} onChangeText={(value) => onProfile({ ...profile, [key]: value })} />
  );

  async function share() {
    try {
      const message = await shareText(text);
      if (message) onNotice(message);
    } catch {
      onNotice('無法分享。');
    }
  }

  return (
    <View style={styles.stack}>
      <Card style={{ borderWidth: 3, borderColor: colors.error }}>
        <Card.Content style={styles.stack}>
          <Text variant="headlineSmall" style={{ color: colors.error }}>🆘 緊急用藥卡</Text>
          <Text variant="bodyLarge">{text.split('\n').slice(1).join('\n')}</Text>
          {!!profile.contactPhone && (
            <BigButton icon="phone" buttonColor={colors.error} textColor={colors.onError} onPress={() => Linking.openURL(`tel:${profile.contactPhone.replace(/[^\d+]/g, '')}`).catch(() => onNotice('無法撥打電話。'))}>
              打給{profile.contactName || '緊急聯絡人'}
            </BigButton>
          )}
          <BigButton mode="contained-tonal" icon="share-variant" onPress={share}>傳給家人或醫師</BigButton>
          <BigButton mode="outlined" icon="volume-high" onPress={() => speak(text)}>唸出來</BigButton>
        </Card.Content>
      </Card>
      <BigButton mode="outlined" icon={editing ? 'check' : 'pencil'} onPress={() => setEditing(!editing)}>
        {editing ? '完成' : '填寫個人資料'}
      </BigButton>
      {editing && (
          <View style={styles.stack}>
            {field('name', '姓名')}
            {field('birthYear', '出生年', true)}
            <Text variant="titleMedium">血型</Text>
            <View style={styles.row}>
              {BLOOD_TYPES.map((type) => (
                <ChoiceChip key={type} label={type} selected={profile.bloodType === type} onPress={() => onProfile({ ...profile, bloodType: type })} />
              ))}
            </View>
            {field('allergies', '藥物或食物過敏')}
            {field('conditions', '慢性病')}
            {field('contactName', '緊急聯絡人姓名')}
            {field('contactPhone', '緊急聯絡人電話', true)}
          </View>
      )}
    </View>
  );
}

export function HealthScreen({ data, onAddRecord, onRemoveRecord, onProfile, onAppointments, onNotice }: {
  data: Data;
  onAppointments: (list: Appointment[]) => void;
  onAddRecord: (record: Measurement) => void;
  onRemoveRecord: (id: string) => void;
  onProfile: (profile: Profile) => void;
  onNotice: (text: string) => void;
}) {
  const [section, setSection] = useState('records');
  return (
    <View style={styles.stack}>
      <SegmentedButtons
        value={section}
        onValueChange={setSection}
        buttons={[{ value: 'records', label: '數值' }, { value: 'history', label: '服藥' }, { value: 'visits', label: '回診' }, { value: 'card', label: '緊急卡' }]}
      />
      {section === 'records' && (
        <Records records={data.measurements} onAdd={onAddRecord} onRemove={onRemoveRecord} />
      )}
      {section === 'history' && <WeekChart log={data.log} now={new Date()} />}
      {section === 'visits' && <Appointments list={data.appointments} onChange={onAppointments} />}
      {section === 'card' && <Emergency data={data} onProfile={onProfile} onNotice={onNotice} />}
    </View>
  );
}
