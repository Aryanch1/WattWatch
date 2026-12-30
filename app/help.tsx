import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { Screen, SolarCard } from '@/components/ui';
import { palette, type } from '@/lib/theme';
import { DEMO_NOTE, DISCLAIMER } from '@/lib/types';

const FAQS: { q: string; a: string }[] = [
  { q: 'How is monthly cost worked out?', a: 'Running energy is watts divided by 1000, times hours per day, times days per month. Standby energy uses your standby watts for the hours it is plugged in but not running. Cost is total kWh times your rate in cents per kWh, divided by 100.' },
  { q: 'Where do I find watts and my rate?', a: 'Watts are printed on the appliance label, the plug, or the manual. Your rate in cents per kWh is on your electricity bill; use the supply plus delivery total if your bill splits them.' },
  { q: 'What is phantom or standby load?', a: 'Many devices sip power while off but plugged in: TVs, consoles, chargers, microwaves with clocks. A few watts each, all day, adds up. A switchable power strip stops it with one click.' },
  { q: 'Why does my estimate differ from my bill?', a: 'Labels show maximum draw, and many appliances cycle. Heating and cooling swing with weather, and your bill may include fixed fees and taxes. Adjust hours until the estimate roughly matches a meter reading.' },
  { q: 'Are the demo appliances mine?', a: 'No. Three clearly labelled DEMO appliances seed the chart so you can see how it works. Remove them from the home screen or Profile whenever you like.' },
  { q: 'Is this professional advice?', a: 'No. WattWatch gives estimates only. Check your bill and meter for true numbers, and ask your utility or a qualified electrician about wiring or safety questions.' },
];

export default function HelpScreen() {
  return (
    <Screen eyebrow="WATTWATCH · HELP" title="How WattWatch works" sub="The math, the labels, and the honest limits." hideTabs>
      {FAQS.map((f) => (
        <SolarCard key={f.q}>
          <Text style={type.subtitle}>{f.q}</Text>
          <Text style={styles.body}>{f.a}</Text>
        </SolarCard>
      ))}
      <SolarCard>
        <Text style={type.subtitle}>About the coach</Text>
        <Text style={styles.body}>{DEMO_NOTE}</Text>
      </SolarCard>
      <Text style={styles.note}>{DISCLAIMER}</Text>
    </Screen>
  );
}
const styles = StyleSheet.create({
  body: { ...type.body, color: palette.body },
  note: { ...type.caption, color: palette.inkLight, lineHeight: 18, textAlign: 'center' },
});
