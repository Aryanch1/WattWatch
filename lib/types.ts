import Constants from 'expo-constants';

export interface Appliance {
  id: string; name: string; room: string;
  /** Power draw while running, in watts. */
  watts: number;
  /** Hours per day it actually runs. */
  hoursPerDay: number;
  /** Days per month it is used. */
  daysPerMonth: number;
  /** Standby (phantom) draw in watts while plugged in but off. */
  standbyWatts: number;
  demo?: boolean; savedAt: number;
}
export type ApplianceInput = Omit<Appliance, 'id' | 'savedAt' | 'demo'>;

export interface SavingsAction {
  id: string; title: string; detail: string;
  /** Estimated monthly saving in dollars, 0 when unknown. */
  estMonthlySaving: number;
  done: boolean; doneAt: number | null; demo?: boolean;
}

export type HistoryKind = 'coach' | 'appliance' | 'action';
export interface HistoryEntry { id: string; at: number; title: string; kind: HistoryKind; detail: string | null; }
export type CoachKind = 'hog' | 'plan' | 'message';
export interface CoachResult { message: string; tips: string[]; source: 'live' | 'demo'; }
export const COACH_KINDS: { id: CoachKind; label: string }[] = [
  { id: 'hog', label: 'Biggest hog' },
  { id: 'plan', label: 'Savings plan' },
  { id: 'message', label: 'Landlord message' },
];
export const ROOM_SUGGESTIONS: string[] = ['Kitchen', 'Living room', 'Bedroom', 'Bathroom', 'Office', 'Laundry', 'Garage', 'Whole home'];
export const DEFAULT_RATE_CENTS = 17;
export const DISCLAIMER = 'WattWatch gives estimates only, based on the watts, hours and rate you enter. Real use varies with settings, weather and the appliance itself. Check your electricity bill and meter for the true numbers, and ask your utility or a qualified electrician about wiring or safety questions.';
export const DEMO_NOTE = 'The coach runs on a labelled DEMO on-device engine until the server backend is connected with its server side key. Energy math, the hog chart, phantom load, saved appliances, actions and history work fully on device either way. Demo appliances are labelled DEMO and are not your real appliances.';
export function timeLabel(at: number): string {
  const d = new Date(at); const h24 = d.getHours(); const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return h + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + (h24 >= 12 ? 'PM' : 'AM');
}
export function dateLabel(at: number): string {
  return new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export const appVersionLabel: string = Constants.expoConfig?.version ?? '1.0.0';
