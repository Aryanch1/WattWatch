import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, BouncingDots, Chip, Field, GhostButton, PrimaryButton, Screen, SolarCard } from '@/components/ui';
import { coachAnswer, coachMessage } from '@/lib/ai';
import { useApp } from '@/lib/store';
import { palette, type } from '@/lib/theme';
import { COACH_KINDS, DEMO_NOTE, DISCLAIMER, type CoachKind, type CoachResult } from '@/lib/types';

export default function CoachScreen() {
  const { appliances, rateCents, recordHistory } = useApp();
  const [kind, setKind] = useState<CoachKind>('hog');
  const [note, setNote] = useState('');
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<CoachResult | null>(null);
  const [answer, setAnswer] = useState<{ text: string; source: 'live' | 'demo' } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const res = await coachMessage(kind, appliances, rateCents, note);
      setResult(res);
      recordHistory('Coach: ' + (COACH_KINDS.find((k) => k.id === kind)?.label ?? kind), 'coach',
        res.source === 'live' ? 'Live answer' : 'DEMO answer');
    } finally { setBusy(false); }
  };
  const ask = async () => {
    if (!question.trim()) return;
    setBusy(true);
    try {
      setAnswer(await coachAnswer(question, appliances, rateCents));
      recordHistory('Coach question', 'coach', question.trim());
    } finally { setBusy(false); }
  };

  return (
    <Screen eyebrow="WATTWATCH · COACH" title="Plain words coach" sub="Your biggest hog explained, a savings plan, or a polite message for your landlord or roommates.">
      <SolarCard highlight>
        <Text style={type.subtitle}>What do you need?</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {COACH_KINDS.map((k) => (
            <Chip key={k.id} label={k.label} selected={kind === k.id} onPress={() => setKind(k.id)} />
          ))}
        </ScrollView>
        <Field label="Anything to add? (optional)" placeholder="For example We rent, so no new appliances"
          value={note} onChangeText={setNote} multiline />
        {busy ? <BouncingDots /> : <PrimaryButton label="Ask the coach" onPress={() => void run()} />}
      </SolarCard>

      {result ? (
        <SolarCard>
          <Badge label={result.source === 'live' ? 'LIVE' : 'DEMO'} tone={result.source === 'live' ? 'live' : 'demo'} />
          <Text style={styles.message}>{result.message}</Text>
          {result.tips.map((tip) => (
            <Text key={tip} style={styles.tip}>· {tip}</Text>
          ))}
        </SolarCard>
      ) : null}

      <SolarCard>
        <Text style={type.subtitle}>Ask anything</Text>
        <Field label="Your question" placeholder="For example What is phantom load costing me?"
          value={question} onChangeText={setQuestion} />
        {busy ? <BouncingDots /> : <GhostButton label="Get an answer" onPress={() => void ask()} />}
        {answer ? (
          <View style={styles.answerWrap}>
            <Badge label={answer.source === 'live' ? 'LIVE' : 'DEMO'} tone={answer.source === 'live' ? 'live' : 'demo'} />
            <Text style={styles.message}>{answer.text}</Text>
          </View>
        ) : null}
      </SolarCard>

      <Text style={styles.note}>{DEMO_NOTE}</Text>
      <Text style={styles.note}>{DISCLAIMER}</Text>
    </Screen>
  );
}
const styles = StyleSheet.create({
  chipRow: { gap: 8, paddingVertical: 4 },
  message: { ...type.body, color: palette.body, fontSize: 16, lineHeight: 24 },
  tip: { ...type.body, color: palette.inkSoft },
  answerWrap: { gap: 8, marginTop: 8 },
  note: { ...type.caption, color: palette.inkLight, lineHeight: 18, textAlign: 'center' },
});
