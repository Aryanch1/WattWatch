import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Chip, EnergyBar, Field, GhostButton, PrimaryButton, Rise, Screen, SectionTitle, SolarCard, Stepper } from '@/components/ui';
import { costShare, hogOrder, kwhLabel, moneyLabel, monthlyCost, monthlyKwh, standbyCost, validateAppliance } from '@/lib/energy';
import { useApp } from '@/lib/store';
import { font, palette, type } from '@/lib/theme';
import { ROOM_SUGGESTIONS, type Appliance } from '@/lib/types';

export default function AppliancesScreen() {
  const { appliances, rateCents, addAppliance, updateAppliance, deleteAppliance, recordHistory } = useApp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [room, setRoom] = useState('Kitchen');
  const [watts, setWatts] = useState('100');
  const [hours, setHours] = useState(2);
  const [days, setDays] = useState(30);
  const [standby, setStandby] = useState('2');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const ordered = hogOrder(appliances, rateCents);

  const resetForm = () => {
    setEditingId(null); setName(''); setRoom('Kitchen'); setWatts('100');
    setHours(2); setDays(30); setStandby('2'); setError(null);
  };
  const startEdit = (a: Appliance) => {
    setEditingId(a.id); setName(a.name.replace(/^Demo:\s*/i, '')); setRoom(a.room);
    setWatts(String(a.watts)); setHours(a.hoursPerDay); setDays(a.daysPerMonth);
    setStandby(String(a.standbyWatts)); setError(null);
    setNotice('Editing ' + a.name + ' in the form at the top.');
  };
  const save = () => {
    const input = {
      name: name.trim(), room: room.trim() || 'Home',
      watts: Number(watts), hoursPerDay: hours, daysPerMonth: days,
      standbyWatts: Number(standby) || 0,
    };
    const problem = validateAppliance(input);
    if (problem) { setError(problem); return; }
    if (editingId) {
      updateAppliance(editingId, input);
      recordHistory('Updated appliance ' + input.name, 'appliance',
        moneyLabel(monthlyCost(input, rateCents)) + ' a month estimated');
      setNotice('Saved. ' + input.name + ' now estimates ' + moneyLabel(monthlyCost(input, rateCents)) + ' a month.');
    } else {
      addAppliance(input);
      recordHistory('Added appliance ' + input.name, 'appliance',
        moneyLabel(monthlyCost(input, rateCents)) + ' a month estimated');
      setNotice('Added. ' + input.name + ' estimates ' + moneyLabel(monthlyCost(input, rateCents)) + ' a month. See it in the list below.');
    }
    resetForm();
  };

  return (
    <Screen eyebrow="WATTWATCH · APPLIANCES" title="Log what plugs in" sub="Name, room, watts from the label, hours a day, days a month, and standby watts. The math is instant.">
      <View>
        <SolarCard highlight>
          <Text style={type.subtitle}>{editingId ? 'Edit appliance' : 'Add an appliance'}</Text>
          <Field label="Name" placeholder="For example Space heater" value={name} onChangeText={setName} autoCapitalize="words" />
          <Text style={styles.label}>ROOM</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {ROOM_SUGGESTIONS.map((r) => (
              <Chip key={r} label={r} selected={room === r} onPress={() => setRoom(r)} />
            ))}
          </ScrollView>
          <Field label="Room (or type your own)" placeholder="Kitchen" value={room} onChangeText={setRoom} autoCapitalize="words" />
          <Field label="Watts while running" placeholder="1500" value={watts} onChangeText={setWatts} keyboardType="numeric" />
          <View style={styles.row}>
            <Stepper label="Hours per day" value={hours} unit="h" step={0.5} min={0} max={24} onChange={setHours} format={(v) => v.toFixed(1)} />
            <Stepper label="Days per month" value={days} unit="days" step={1} min={0} max={31} onChange={setDays} />
          </View>
          <Field label="Standby watts (plugged in but off)" placeholder="2" value={standby} onChangeText={setStandby} keyboardType="numeric" />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}
          <PrimaryButton label={editingId ? 'Save changes' : 'Add appliance'} onPress={save} />
          {editingId ? <GhostButton label="Cancel editing" onPress={resetForm} /> : null}
        </SolarCard>
      </View>

      <SectionTitle>All appliances, biggest cost first</SectionTitle>
      {ordered.length === 0 ? (
        <SolarCard><Text style={styles.body}>Nothing logged yet. Add the thing that heats, cools, or runs all day first.</Text></SolarCard>
      ) : ordered.map((a, i) => (
        <Rise key={a.id} index={Math.min(i, 6)}>
          <SolarCard highlight={editingId === a.id}>
            <View style={styles.rowBetween}>
              <Text style={styles.name}>{a.name}</Text>
              <Text style={styles.cost}>{moneyLabel(monthlyCost(a, rateCents))}<Text style={styles.unit}>/mo</Text></Text>
            </View>
            <EnergyBar share={costShare(a, appliances, rateCents)}
              standbyShare={monthlyCost(a, rateCents) > 0 ? 0 : 0}
              label={a.name + ' share of home cost'} />
            <Text style={styles.caption}>
              {a.room} · {a.watts} W · {a.hoursPerDay} h/day · {a.daysPerMonth} days · standby {a.standbyWatts} W
            </Text>
            <Text style={styles.body}>
              {kwhLabel(monthlyKwh(a))} a month, of which standby is {moneyLabel(standbyCost(a, rateCents))}.
            </Text>
            {a.demo ? <Badge label="DEMO" /> : null}
            <View style={styles.row}>
              <View style={styles.flex}><GhostButton label="Edit" onPress={() => startEdit(a)} /></View>
              <View style={styles.flex}><GhostButton label="Remove" onPress={() => { deleteAppliance(a.id); recordHistory('Removed appliance ' + a.name, 'appliance'); }} /></View>
            </View>
          </SolarCard>
        </Rise>
      ))}
    </Screen>
  );
}
const styles = StyleSheet.create({
  body: { ...type.body, color: palette.body },
  caption: { ...type.caption, color: palette.inkSoft },
  label: { ...type.label, color: palette.inkSoft },
  chipRow: { gap: 8, paddingVertical: 4 },
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  name: { ...type.subtitle, color: palette.ink, flex: 1 },
  cost: { fontFamily: font.display, fontSize: 22, color: palette.amberDeep },
  unit: { fontFamily: font.bold, fontSize: 12, color: palette.inkSoft },
  error: { ...type.bodyStrong, color: palette.error },
  notice: { ...type.bodyStrong, color: palette.ok },
});
