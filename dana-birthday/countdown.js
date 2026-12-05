function timeLeft(targetMs, nowMs) {
  const ms = Math.max(0, targetMs - nowMs);
  const s = Math.floor(ms / 1000);
  return {
    done: ms === 0,
    days: Math.floor(s / 86400),
    hours: Math.floor(s / 3600) % 24,
    minutes: Math.floor(s / 60) % 60,
    seconds: s % 60,
  };
}
if (typeof module !== 'undefined') module.exports = { timeLeft };
