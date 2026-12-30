import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GhostButton, Rise, Screen, SectionTitle, SolarCard } from '@/components/ui';
import { moneyLabel } from '@/lib/energy';
import { useApp } from '@/lib/store';
import { palette, type } from '@/lib/theme';
import { dateLabel, timeLabel, type HistoryKind } from '@/lib/types';

const KIND_ICON: Record<HistoryKind, string> = {
  coach: 'chatbubbles-outline', appliance: 'flash-outline', action: 'checkmark-circle-outline',
};

export default function HistoryScreen() {
  const { history, actions, clearHistory } = useApp();
  const done = actions.reduce<typeof actions>((acc, a) => (a.done ? [...acc, a] : acc), []);

  return (
    <Screen eyebrow="WATTWATCH · HISTORY" title="What changed" sub="Appliances logged, savings actions finished, and coach visits, newest first.">
      <SectionTitle>Savings actions finished</SectionTitle>
      {done.length === 0 ? (
        <SolarCard><Text style={styles.body}>Nothing finished yet. Mark an action done in the Actions tab and it lands here.</Text></SolarCard>
      ) : done.map((a) => (
        <SolarCard key={a.id}>
          <Text style={styles.title}>{a.title}</Text>
          <Text style={styles.caption}>
            {a.doneAt ? dateLabel(a.doneAt) : ''}
            {a.estMonthlySaving > 0 ? ' · about ' + moneyLabel(a.estMonthlySaving) + ' a month' : ''}
          </Text>
        </SolarCard>
      ))}

      <SectionTitle>Activity</SectionTitle>
      {history.length === 0 ? (
        <SolarCard><Text style={styles.body}>No activity yet. Add an appliance or ask the coach and it will show up here.</Text></SolarCard>
      ) : history.map((h, i) => (
        <Rise key={h.id} index={Math.min(i, 6)}>
          <SolarCard>
            <View style={styles.row}>
              <Ionicons name={KIND_ICON[h.kind] as never} size={22} color={palette.amberDeep} />
              <View style={styles.flex}>
                <Text style={styles.title}>{h.title}</Text>
                {h.detail ? <Text style={styles.body}>{h.detail}</Text> : null}
                <Text style={styles.caption}>{dateLabel(h.at)} · {timeLabel(h.at)}</Text>
              </View>
            </View>
          </SolarCard>
        </Rise>
      ))}
      {history.length > 0 ? <GhostButton label="Clear history" onPress={clearHistory} /> : null}
    </Screen>
  );
}
const styles = StyleSheet.create({
  body: { ...type.body, color: palette.body },
  caption: { ...type.caption, color: palette.inkSoft },
  title: { ...type.bodyStrong, color: palette.ink },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  flex: { flex: 1, gap: 2 },
});
