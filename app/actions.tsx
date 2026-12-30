import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GhostButton, Rise, Screen, SectionTitle, SolarCard } from '@/components/ui';
import { moneyLabel } from '@/lib/energy';
import { useApp } from '@/lib/store';
import { font, palette, type } from '@/lib/theme';
import { dateLabel } from '@/lib/types';

export default function ActionsScreen() {
  const { actions, refreshActions, toggleAction, recordHistory, appliances } = useApp();
  useEffect(() => { if (actions.length === 0 && appliances.length > 0) refreshActions(); }, [actions.length, appliances.length, refreshActions]);
  const done = actions.reduce<typeof actions>((acc, a) => (a.done ? [...acc, a] : acc), []);
  const open = actions.reduce<typeof actions>((acc, a) => (!a.done ? [...acc, a] : acc), []);
  const savedSoFar = done.reduce((sum, a) => sum + a.estMonthlySaving, 0);

  const toggle = (id: string, title: string, wasDone: boolean) => {
    toggleAction(id);
    if (!wasDone) recordHistory('Savings action done: ' + title, 'action');
  };

  return (
    <Screen eyebrow="WATTWATCH · ACTIONS" title="Savings checklist" sub="Small moves sized from your own numbers. Mark each one done and watch the estimate shrink.">
      <SolarCard highlight>
        <Text style={type.subtitle}>Saved so far</Text>
        <Text style={styles.big}>{moneyLabel(savedSoFar)}<Text style={styles.unit}> / month</Text></Text>
        <Text style={styles.body}>{done.length} of {actions.length} actions done. Estimates only; your meter is the referee.</Text>
        <GhostButton label="Refresh ideas from my numbers" onPress={refreshActions} />
      </SolarCard>

      <SectionTitle>To do</SectionTitle>
      {open.length === 0 ? (
        <SolarCard><Text style={styles.body}>All clear. Refresh the ideas after you log more appliances, or enjoy the lower bill.</Text></SolarCard>
      ) : open.map((a, i) => (
        <Rise key={a.id} index={Math.min(i, 6)}>
          <SolarCard>
            <View style={styles.rowTop}>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: false }}
                accessibilityLabel={'Mark done: ' + a.title}
                onPress={() => toggle(a.id, a.title, false)} style={styles.check}>
                <Ionicons name="ellipse-outline" size={26} color={palette.amberDeep} />
              </Pressable>
              <View style={styles.flex}>
                <Text style={styles.title}>{a.title}</Text>
                <Text style={styles.body}>{a.detail}</Text>
                {a.estMonthlySaving > 0 ? <Text style={styles.saving}>About {moneyLabel(a.estMonthlySaving)} a month</Text> : null}
              </View>
            </View>
          </SolarCard>
        </Rise>
      ))}

      <SectionTitle>Done</SectionTitle>
      {done.length === 0 ? (
        <SolarCard><Text style={styles.body}>Nothing marked done yet. The first check is the satisfying one.</Text></SolarCard>
      ) : done.map((a) => (
        <SolarCard key={a.id}>
          <View style={styles.rowTop}>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: true }}
              accessibilityLabel={'Mark not done: ' + a.title}
              onPress={() => toggle(a.id, a.title, true)} style={styles.check}>
              <Ionicons name="checkmark-circle" size={26} color={palette.ok} />
            </Pressable>
            <View style={styles.flex}>
              <Text style={[styles.title, styles.doneTitle]}>{a.title}</Text>
              <Text style={styles.caption}>
                Done{a.doneAt ? ' ' + dateLabel(a.doneAt) : ''}
                {a.estMonthlySaving > 0 ? ' · about ' + moneyLabel(a.estMonthlySaving) + ' a month' : ''}
              </Text>
            </View>
          </View>
        </SolarCard>
      ))}
    </Screen>
  );
}
const styles = StyleSheet.create({
  body: { ...type.body, color: palette.body },
  caption: { ...type.caption, color: palette.inkSoft },
  big: { fontFamily: font.display, fontSize: 36, lineHeight: 40, color: palette.ok },
  unit: { fontFamily: font.bold, fontSize: 14, color: palette.inkSoft },
  rowTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  check: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 4 },
  title: { ...type.subtitle, color: palette.ink },
  doneTitle: { color: palette.inkSoft, textDecorationLine: 'line-through' },
  saving: { ...type.bodyStrong, color: palette.amberDeep },
});
