import type { Appliance, ApplianceInput } from './types';

/**
 * WattWatch energy engine. Pure functions, no platform imports, so
 * the Node test suite imports this file directly.
 *
 * Monthly energy for one appliance:
 *   running kWh = watts / 1000 * hoursPerDay * daysPerMonth
 *   standby kWh = standbyWatts / 1000 * standbyHours * daysPerMonth
 * where standbyHours = max(0, 24 - hoursPerDay): the phantom draw
 * runs whenever the appliance is plugged in but not running.
 * Cost = kWh * rateCents / 100 dollars.
 */

function clampNonNegative(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function runningKwh(a: ApplianceInput): number {
  return (clampNonNegative(a.watts) / 1000) * clampNonNegative(a.hoursPerDay) * clampNonNegative(a.daysPerMonth);
}

export function standbyHoursPerDay(a: ApplianceInput): number {
  return Math.max(0, 24 - clampNonNegative(a.hoursPerDay));
}

export function standbyKwh(a: ApplianceInput): number {
  return (clampNonNegative(a.standbyWatts) / 1000) * standbyHoursPerDay(a) * clampNonNegative(a.daysPerMonth);
}

export function monthlyKwh(a: ApplianceInput): number {
  return runningKwh(a) + standbyKwh(a);
}

export function monthlyCost(a: ApplianceInput, rateCents: number): number {
  return monthlyKwh(a) * clampNonNegative(rateCents) / 100;
}

export function standbyCost(a: ApplianceInput, rateCents: number): number {
  return standbyKwh(a) * clampNonNegative(rateCents) / 100;
}

export interface HomeTotals {
  kwh: number;
  cost: number;
  runningKwh: number;
  standbyKwh: number;
  standbyCost: number;
  count: number;
}

export function homeTotals(appliances: Appliance[], rateCents: number): HomeTotals {
  let run = 0;
  let stand = 0;
  for (const a of appliances) {
    run += runningKwh(a);
    stand += standbyKwh(a);
  }
  const rate = clampNonNegative(rateCents) / 100;
  return {
    kwh: run + stand,
    cost: (run + stand) * rate,
    runningKwh: run,
    standbyKwh: stand,
    standbyCost: stand * rate,
    count: appliances.length,
  };
}

/** Appliances sorted biggest monthly cost first (the energy hogs). */
export function hogOrder(appliances: Appliance[], rateCents: number): Appliance[] {
  return [...appliances].sort((x, y) => monthlyCost(y, rateCents) - monthlyCost(x, rateCents));
}

export function biggestHog(appliances: Appliance[], rateCents: number): Appliance | null {
  const ordered = hogOrder(appliances, rateCents);
  return ordered.length > 0 ? ordered[0] : null;
}

/** Share of the home total cost for one appliance, 0 to 1. */
export function costShare(a: Appliance, appliances: Appliance[], rateCents: number): number {
  const total = homeTotals(appliances, rateCents).cost;
  if (total <= 0) return 0;
  return monthlyCost(a, rateCents) / total;
}

export function moneyLabel(dollars: number): string {
  const v = Number.isFinite(dollars) ? dollars : 0;
  return '$' + v.toFixed(2);
}

export function kwhLabel(kwh: number): string {
  const v = Number.isFinite(kwh) ? kwh : 0;
  if (v > 0 && v < 0.1) return v.toFixed(3) + ' kWh';
  if (v < 10) return v.toFixed(1) + ' kWh';
  return Math.round(v) + ' kWh';
}

export function validateAppliance(input: ApplianceInput): string | null {
  if (!input.name.trim()) return 'Give the appliance a name.';
  if (!(input.watts > 0) || input.watts > 50000) return 'Watts must be between 1 and 50000. Check the label on the appliance.';
  if (!(input.hoursPerDay >= 0) || input.hoursPerDay > 24) return 'Hours per day must be between 0 and 24.';
  if (!(input.daysPerMonth >= 0) || input.daysPerMonth > 31) return 'Days per month must be between 0 and 31.';
  if (!(input.standbyWatts >= 0) || input.standbyWatts > 1000) return 'Standby watts must be between 0 and 1000.';
  return null;
}

export function validateRate(rateCents: number): string | null {
  if (!Number.isFinite(rateCents) || rateCents <= 0 || rateCents > 200) {
    return 'Rate must be between 0.1 and 200 cents per kWh. Find it on your bill.';
  }
  return null;
}

/** Plain-words savings ideas sized from the actual numbers. */
export function savingsIdeas(appliances: Appliance[], rateCents: number): { title: string; detail: string; estMonthlySaving: number }[] {
  const ideas: { title: string; detail: string; estMonthlySaving: number }[] = [];
  const totals = homeTotals(appliances, rateCents);
  const hog = biggestHog(appliances, rateCents);
  if (hog) {
    const name = hog.name.replace(/^Demo:\s*/i, '');
    const oneHourLess: ApplianceInput = { ...hog, hoursPerDay: Math.max(0, hog.hoursPerDay - 1) };
    const saving = monthlyCost(hog, rateCents) - monthlyCost(oneHourLess, rateCents);
    if (saving > 0.05) {
      ideas.push({
        title: 'Run the ' + name + ' one hour less a day',
        detail: 'It is your biggest cost at ' + moneyLabel(monthlyCost(hog, rateCents)) + ' a month. One hour less a day saves about ' + moneyLabel(saving) + ' a month at your rate.',
        estMonthlySaving: Math.round(saving * 100) / 100,
      });
    }
  }
  if (totals.standbyCost > 0.25) {
    ideas.push({
      title: 'Cut the phantom load with a power strip',
      detail: 'Standby draw costs about ' + moneyLabel(totals.standbyCost) + ' a month (' + kwhLabel(totals.standbyKwh) + '). One switchable strip for the entertainment corner can stop most of it.',
      estMonthlySaving: Math.round(totals.standbyCost * 0.8 * 100) / 100,
    });
  }
  for (const a of hogOrder(appliances, rateCents)) {
    if (ideas.length >= 5) break;
    const name = a.name.replace(/^Demo:\s*/i, '');
    if (a.standbyWatts >= 5 && standbyCost(a, rateCents) > 0.3) {
      ideas.push({
        title: 'Unplug or switch off the ' + name + ' when idle',
        detail: 'Its standby draw is ' + a.standbyWatts + ' W, about ' + moneyLabel(standbyCost(a, rateCents)) + ' a month for doing nothing.',
        estMonthlySaving: Math.round(standbyCost(a, rateCents) * 100) / 100,
      });
    } else if (a.hoursPerDay >= 8 && monthlyCost(a, rateCents) > 5) {
      ideas.push({
        title: 'Check the settings on the ' + name,
        detail: 'It runs ' + a.hoursPerDay + ' hours a day and costs ' + moneyLabel(monthlyCost(a, rateCents)) + ' a month. Eco mode, a timer, or a slightly gentler setting often cuts this with no comfort loss.',
        estMonthlySaving: Math.round(monthlyCost(a, rateCents) * 0.15 * 100) / 100,
      });
    }
  }
  ideas.push({
    title: 'Read your meter once a week',
    detail: 'A weekly meter photo turns surprises into small, early corrections. Compare it with the estimate here and adjust hours until they roughly agree.',
    estMonthlySaving: 0,
  });
  return ideas;
}

export function landlordMessage(appliances: Appliance[], rateCents: number): string {
  const totals = homeTotals(appliances, rateCents);
  const hog = biggestHog(appliances, rateCents);
  const hogName = hog ? hog.name.replace(/^Demo:\s*/i, '') : 'our appliances';
  return 'Hello, I have been tracking our electricity use at home. Our appliances add up to about '
    + kwhLabel(totals.kwh) + ' a month, roughly ' + moneyLabel(totals.cost)
    + ' at ' + rateCents + ' cents per kWh, and the ' + hogName + ' is the biggest part. '
    + 'Standby draw alone is about ' + moneyLabel(totals.standbyCost) + ' a month. '
    + 'Could we look at simple fixes together, like a switchable power strip, checking appliance settings, or servicing anything that runs hard? '
    + 'Happy to share the numbers. Thank you.';
}
