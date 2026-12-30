// Node test for the WattWatch energy engine (lib/energy.ts).
// Run: node tests/energy.test.mjs  (Node type-strips the .ts import)
import assert from 'node:assert';
import {
  biggestHog, costShare, hogOrder, homeTotals, kwhLabel, landlordMessage,
  moneyLabel, monthlyCost, monthlyKwh, runningKwh, savingsIdeas,
  standbyCost, standbyHoursPerDay, standbyKwh, validateAppliance, validateRate,
} from '../lib/energy.ts';

let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log('ok -', name); }
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, a + ' !~= ' + b);
const mk = (id, extra) => ({
  id, name: id, room: 'Kitchen', watts: 1000, hoursPerDay: 2, daysPerMonth: 30,
  standbyWatts: 0, savedAt: 0, ...extra,
});

check('running kWh is watts/1000 * hours * days', () => {
  near(runningKwh(mk('a')), 60);
  near(runningKwh(mk('a', { watts: 150, hoursPerDay: 12 })), 54);
  near(runningKwh(mk('a', { watts: 0 })), 0);
});
check('standby runs the hours it is plugged in but off', () => {
  assert.equal(standbyHoursPerDay(mk('a', { hoursPerDay: 4 })), 20);
  assert.equal(standbyHoursPerDay(mk('a', { hoursPerDay: 24 })), 0);
  assert.equal(standbyHoursPerDay(mk('a', { hoursPerDay: 30 })), 0);
  near(standbyKwh(mk('a', { hoursPerDay: 4, standbyWatts: 18 })), 10.8);
});
check('monthly kWh and cost combine running plus standby at the rate', () => {
  const heater = mk('heater', { watts: 1500, hoursPerDay: 5, standbyWatts: 1 });
  near(monthlyKwh(heater), 225 + 0.57);
  near(monthlyCost(heater, 17), (225.57) * 0.17);
  near(standbyCost(heater, 17), 0.57 * 0.17);
  near(monthlyCost(heater, 0), 0);
});
check('negative and non-finite inputs clamp to zero', () => {
  near(monthlyKwh(mk('a', { watts: -500, standbyWatts: Number.NaN })), 0);
  near(monthlyCost(mk('a'), Number.NaN), 0);
});
check('home totals sum running, standby and cost', () => {
  const list = [mk('a'), mk('b', { watts: 500, standbyWatts: 10 })];
  const t = homeTotals(list, 20);
  near(t.runningKwh, 60 + 30);
  near(t.standbyKwh, 10 / 1000 * 22 * 30);
  near(t.kwh, t.runningKwh + t.standbyKwh);
  near(t.cost, t.kwh * 0.2);
  near(t.standbyCost, t.standbyKwh * 0.2);
  assert.equal(t.count, 2);
  assert.equal(homeTotals([], 17).cost, 0);
});
check('hog order is biggest cost first and shares sum to one', () => {
  const list = [mk('small', { watts: 100 }), mk('big', { watts: 2000 }), mk('mid', { watts: 500 })];
  assert.deepEqual(hogOrder(list, 17).map((a) => a.id), ['big', 'mid', 'small']);
  assert.equal(biggestHog(list, 17).id, 'big');
  assert.equal(biggestHog([], 17), null);
  near(list.reduce((s, a) => s + costShare(a, list, 17), 0), 1);
  assert.equal(costShare(list[0], [], 17), 0);
});
check('labels format money and kWh readably', () => {
  assert.equal(moneyLabel(38.3469), '$38.35');
  assert.equal(moneyLabel(0), '$0.00');
  assert.equal(kwhLabel(225.57), '226 kWh');
  assert.equal(kwhLabel(5.25), '5.3 kWh');
  assert.equal(kwhLabel(0.057), '0.057 kWh');
});
check('validation guards the form ranges', () => {
  assert.equal(validateAppliance(mk('a')), null);
  assert.ok(validateAppliance(mk('a', { name: '  ' })));
  assert.ok(validateAppliance(mk('a', { watts: 0 })));
  assert.ok(validateAppliance(mk('a', { watts: 60000 })));
  assert.ok(validateAppliance(mk('a', { hoursPerDay: 25 })));
  assert.ok(validateAppliance(mk('a', { daysPerMonth: 32 })));
  assert.ok(validateAppliance(mk('a', { standbyWatts: -1 })));
  assert.equal(validateRate(17), null);
  assert.ok(validateRate(0));
  assert.ok(validateRate(500));
});
check('savings ideas size from the numbers and stay capped', () => {
  const list = [
    mk('Demo: space heater', { watts: 1500, hoursPerDay: 5, standbyWatts: 1 }),
    mk('Demo: TV corner', { watts: 220, hoursPerDay: 4, standbyWatts: 18 }),
  ];
  const ideas = savingsIdeas(list, 17);
  assert.ok(ideas.length >= 2 && ideas.length <= 6);
  assert.ok(ideas[0].title.includes('space heater'));
  assert.ok(ideas[0].estMonthlySaving > 0);
  assert.ok(ideas.some((i) => i.title.toLowerCase().includes('phantom')));
});
check('landlord message carries totals, hog and standby', () => {
  const msg = landlordMessage([mk('Demo: space heater', { watts: 1500, hoursPerDay: 5, standbyWatts: 1 })], 17);
  assert.ok(msg.includes('space heater'));
  assert.ok(msg.includes('17 cents per kWh'));
  assert.ok(msg.includes('Standby'));
});

console.log(passed + ' tests passed');
