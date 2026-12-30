import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, EnergyBar, GhostButton, GlassCard, PrimaryButton, Rise, Screen, SectionTitle, SolarCard, Stepper } from '@/components/ui';
import { costShare, hogOrder, homeTotals, kwhLabel, moneyLabel, monthlyCost, monthlyKwh, standbyCost, standbyKwh } from '@/lib/energy';
import { useApp } from '@/lib/store';
import { font, palette, type, useResponsive } from '@/lib/theme';
import { DISCLAIMER } from '@/lib/types';

export default function HomeScreen() {
  const router = useRouter();
  const { appliances, rateCents, setRateCents, demoActive, clearDemo, recordHistory } = useApp();
  const r = useResponsive();
  const [refreshing, setRefreshing] = useState(false);
  const totals = homeTotals(appliances, rateCents);
  const hogs = hogOrder(appliances, rateCents).slice(0, 5);
  const onRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 700); };

  return (
    <Screen eyebrow="WATTWATCH · HOME" title="Your month in watts" sub="Every appliance you log, priced at your real rate. Estimates only; check your bill and meter."
      refreshing={refreshing} onRefresh={onRefresh}>
      <Rise index={0}>
        <GlassCard>
          <Text style={styles.heroLabel}>ESTIMATED MONTHLY COST</Text>
          <Text style={[type.heroNumber, styles.heroNumber]}>{moneyLabel(totals.cost)}</Text>
          <Text style={styles.body}>
            {kwhLabel(totals.kwh)} a month across {totals.count} appliance{totals.count === 1 ? '' : 's'} at {rateCents} cents per kWh.
            Running {kwhLabel(totals.runningKwh)}, standby {kwhLabel(totals.standbyKwh)}.
          </Text>
          {demoActive ? <Badge label="DEMO DATA" /> : null}
        </GlassCard>
      </Rise>

      <Rise index={1}>
        <SolarCard highlight={totals.standbyCost > 2}>
          <Text style={type.subtitle}>Phantom load</Text>
          <Text style={styles.bigSky}>{moneyLabel(totals.standbyCost)}<Text style={styles.bigUnit}> / month</Text></Text>
          <Text style={styles.body}>
            Standby draw while things sit plugged in but off: {kwhLabel(totals.standbyKwh)} a month.
            A switchable power strip is the classic fix.
          </Text>
        </SolarCard>
      </Rise>

      <SectionTitle>Top energy hogs</SectionTitle>
      {hogs.length === 0 ? (
        <SolarCard>
          <Text style={styles.body}>No appliances yet. Add your first one and its energy bar appears here, biggest cost first.</Text>
          <PrimaryButton label="Add an appliance" onPress={() => router.replace('/appliances')} />
        </SolarCard>
      ) : hogs.map((a, i) => (
        <Rise key={a.id} index={i + 2}>
          <SolarCard highlight={i === 0}>
            <View style={styles.rowBetween}>
              <Text style={styles.hogName}>{a.name}</Text>
              <Text style={styles.hogCost}>{moneyLabel(monthlyCost(a, rateCents))}</Text>
            </View>
            <EnergyBar share={costShare(a, appliances, rateCents)}
              standbyShare={totals.cost > 0 ? standbyCost(a, rateCents) / totals.cost : 0}
              label={a.name + ' share of home cost'} />
            <Text style={styles.caption}>
              {a.room} · {a.watts} W · {a.hoursPerDay} h/day · {a.daysPerMonth} days · {kwhLabel(monthlyKwh(a))} a month
              {a.standbyWatts > 0 ? ' · standby ' + a.standbyWatts + ' W (' + kwhLabel(standbyKwh(a)) + ')' : ''}
            </Text>
            {a.demo ? <Badge label="DEMO" /> : null}
          </SolarCard>
        </Rise>
      ))}
      <Text style={styles.caption}>Amber is running cost. Sky blue tail is standby cost.</Text>

      <SectionTitle>Your electricity rate</SectionTitle>
      <SolarCard>
        <Text style={styles.body}>Find cents per kWh on your bill. Every number in WattWatch reprices the moment you change it.</Text>
        <View style={r.twoPane ? styles.row : styles.col}>
          <Stepper label="Rate" value={rateCents} unit="cents/kWh" step={1} min={1} max={200}
            onChange={(v) => { setRateCents(v); }} />
          <Stepper label="Fine tune" value={rateCents} unit="cents/kWh" step={0.5} min={0.5} max={200}
            onChange={(v) => { setRateCents(v); }} format={(v) => v.toFixed(1)} />
        </View>
        <GhostButton label="Save rate to history" onPress={() => recordHistory('Rate set to ' + rateCents + ' cents per kWh', 'appliance')} />
      </SolarCard>

      {demoActive ? (
        <SolarCard>
          <Text style={type.subtitle}>Demo appliances are showing</Text>
          <Text style={styles.body}>Three labelled DEMO appliances seed the chart so you can see how it works. Remove them any time; your own appliances stay.</Text>
          <GhostButton label="Remove demo appliances" onPress={clearDemo} />
        </SolarCard>
      ) : null}

      <Text style={styles.disclaimer}>{DISCLAIMER}</Text>
    </Screen>
  );
}
const styles = StyleSheet.create({
  heroLabel: { ...type.label, color: palette.amberDeep },
  heroNumber: { color: palette.ink },
  body: { ...type.body, color: palette.body },
  caption: { ...type.caption, color: palette.inkSoft },
  bigSky: { fontFamily: font.display, fontSize: 34, lineHeight: 38, color: palette.sky },
  bigUnit: { fontFamily: font.bold, fontSize: 14, color: palette.inkSoft },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  hogName: { ...type.subtitle, color: palette.ink, flex: 1 },
  hogCost: { fontFamily: font.display, fontSize: 22, color: palette.amberDeep },
  row: { flexDirection: 'row', gap: 12 },
  col: { gap: 12 },
  disclaimer: { ...type.caption, color: palette.inkLight, lineHeight: 18, textAlign: 'center' },
});
