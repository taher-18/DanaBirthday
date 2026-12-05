const assert = require('assert');
const { timeLeft } = require('./countdown.js');
const t = Date.parse('2026-12-12T20:00:00+02:00');
assert.strictEqual(t, Date.UTC(2026, 11, 12, 18));
assert.deepStrictEqual(timeLeft(t, t - 90061000), {done:false,days:1,hours:1,minutes:1,seconds:1});
assert.strictEqual(timeLeft(t, t).done, true);
assert.strictEqual(timeLeft(t, t + 5000).seconds, 0);
console.log('countdown OK');
