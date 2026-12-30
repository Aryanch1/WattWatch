import { biggestHog, costShare, homeTotals, kwhLabel, landlordMessage, moneyLabel, monthlyCost, monthlyKwh, savingsIdeas, standbyCost } from './energy';
import type { Appliance, CoachKind, CoachResult } from './types';

const TIPS = [
  'Check your bill for the real cents per kWh and put that rate in WattWatch; every number gets honest at once.',
  'Watts on the label are the maximum draw. If an appliance cycles on and off, lower its hours until the estimate matches your meter.',
  'Estimates only: check your bill and meter for the true numbers.',
];

/** Labelled DEMO coach: plain-words energy guidance over the saved numbers. */
export function demoCoach(kind: CoachKind, appliances: Appliance[], rateCents: number, note: string): CoachResult {
  const totals = homeTotals(appliances, rateCents);
  const hog = biggestHog(appliances, rateCents);
  let message: string;
  if (appliances.length === 0) {
    message = 'Add your first appliance and I can point at the biggest cost right away. Start with whatever heats, cools, or runs all day.';
  } else if (kind === 'message') {
    message = landlordMessage(appliances, rateCents);
  } else if (kind === 'plan') {
    const ideas = savingsIdeas(appliances, rateCents);
    message = 'Your home adds up to about ' + moneyLabel(totals.cost) + ' a month (' + kwhLabel(totals.kwh)
      + ' at ' + rateCents + ' cents per kWh). Start here: '
      + ideas.map((idea, i) => (i + 1) + '. ' + idea.title
        + (idea.estMonthlySaving > 0 ? ' (about ' + moneyLabel(idea.estMonthlySaving) + ' a month)' : '')).join(' ')
      + ' Mark each one done in Actions as you go.';
  } else if (hog) {
    const name = hog.name.replace(/^Demo:\s*/i, '');
    const share = Math.round(costShare(hog, appliances, rateCents) * 100);
    message = 'Your biggest energy hog is the ' + name + ' in the ' + hog.room.toLowerCase()
      + ': ' + hog.watts + ' W for ' + hog.hoursPerDay + ' hours a day, ' + hog.daysPerMonth
      + ' days a month, is ' + kwhLabel(monthlyKwh(hog)) + ' and about ' + moneyLabel(monthlyCost(hog, rateCents))
      + ' a month, roughly ' + share + ' percent of your whole home estimate of ' + moneyLabel(totals.cost)
      + '. Its standby draw adds ' + moneyLabel(standbyCost(hog, rateCents)) + ' a month. '
      + 'The fastest lever is hours: every hour less a day saves real money at ' + rateCents + ' cents per kWh. '
      + 'Phantom load across the home is ' + moneyLabel(totals.standbyCost) + ' a month.';
  } else {
    message = 'Your home estimate is ' + moneyLabel(totals.cost) + ' a month.';
  }
  if (note.trim()) message += ' ' + note.trim();
  return { message, tips: TIPS, source: 'demo' };
}

export function demoAnswer(question: string, appliances: Appliance[], rateCents: number): string {
  const q = question.toLowerCase();
  const totals = homeTotals(appliances, rateCents);
  const hog = biggestHog(appliances, rateCents);
  if (q.includes('standby') || q.includes('phantom') || q.includes('vampire')) {
    return 'Phantom load is about ' + moneyLabel(totals.standbyCost) + ' a month (' + kwhLabel(totals.standbyKwh)
      + '). A switchable power strip on the entertainment corner is the classic fix.';
  }
  if (q.includes('biggest') || q.includes('hog') || q.includes('most')) {
    return hog
      ? 'The ' + hog.name.replace(/^Demo:\s*/i, '') + ' costs the most: about ' + moneyLabel(monthlyCost(hog, rateCents)) + ' a month.'
      : 'Add an appliance first and I will rank them for you.';
  }
  if (q.includes('total') || q.includes('month') || q.includes('bill')) {
    return 'Your saved appliances add up to about ' + kwhLabel(totals.kwh) + ' and ' + moneyLabel(totals.cost)
      + ' a month at ' + rateCents + ' cents per kWh. Estimates only; your bill and meter hold the true numbers.';
  }
  if (q.includes('rate') || q.includes('cents') || q.includes('kwh')) {
    return 'Your rate is set to ' + rateCents + ' cents per kWh. Find the real rate on your electricity bill and update it on the home screen.';
  }
  return 'Start with the biggest hog, cut its hours, then kill the phantom load. Your current estimate is '
    + moneyLabel(totals.cost) + ' a month.';
}
