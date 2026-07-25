// tests.js
// Run with: node tests.js
// Tests the pure logic in timerLogic.js (no DOM required).

const TimerLogic = require("../timerLogic.js");

let passed = 0;
let failed = 0;

function assertEqual(actual, expected, description) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  if (pass) {
    passed++;
    console.log(`✓ ${description}`);
  } else {
    failed++;
    console.log(`✗ ${description}`);
    console.log(`    expected: ${JSON.stringify(expected)}`);
    console.log(`    actual:   ${JSON.stringify(actual)}`);
  }
}

function assertTrue(value, description) {
  assertEqual(Boolean(value), true, description);
}

// --- formatTime ---
assertEqual(TimerLogic.formatTime(0), "00:00", "formatTime(0) is 00:00");
assertEqual(TimerLogic.formatTime(65), "01:05", "formatTime(65) is 01:05");
assertEqual(TimerLogic.formatTime(1500), "25:00", "formatTime(1500) is 25:00");
assertEqual(TimerLogic.formatTime(-5), "00:00", "formatTime clamps negative to 00:00");

// --- validateMinutes ---
assertEqual(TimerLogic.validateMinutes(25), 25, "validateMinutes(25) accepts a normal value");
assertEqual(TimerLogic.validateMinutes(0), null, "validateMinutes(0) is rejected");
assertEqual(TimerLogic.validateMinutes(-3), null, "validateMinutes(-3) is rejected");
assertEqual(TimerLogic.validateMinutes(200), null, "validateMinutes(200) exceeds max, rejected");
assertEqual(TimerLogic.validateMinutes("abc"), null, "validateMinutes('abc') is rejected");
assertEqual(TimerLogic.validateMinutes("12.6"), 13, "validateMinutes rounds decimal input");

// --- validateRounds ---
assertEqual(TimerLogic.validateRounds(4), 4, "validateRounds(4) accepts a normal value");
assertEqual(TimerLogic.validateRounds(0), null, "validateRounds(0) is rejected");
assertEqual(TimerLogic.validateRounds(50), null, "validateRounds(50) exceeds max, rejected");

// --- createInitialState ---
const settings = TimerLogic.createDefaultSettings();
const initial = TimerLogic.createInitialState(settings);
assertEqual(initial.mode, TimerLogic.MODES.WORK, "initial state starts in work mode");
assertEqual(initial.remainingSeconds, 25 * 60, "initial state has full work duration");
assertEqual(initial.isRunning, false, "initial state is not running");
assertEqual(initial.completedWorkSessions, 0, "initial state has 0 completed sessions");

// --- tick ---
const afterOneTick = TimerLogic.tick(initial);
assertEqual(afterOneTick.remainingSeconds, 25 * 60 - 1, "tick decrements remainingSeconds by 1");
const zeroState = { ...initial, remainingSeconds: 0 };
assertEqual(TimerLogic.tick(zeroState).remainingSeconds, 0, "tick does not go below 0");

// --- calculateProgress ---
assertEqual(TimerLogic.calculateProgress(1500, 1500), 0, "progress is 0 at the very start");
assertEqual(TimerLogic.calculateProgress(0, 1500), 1, "progress is 1 when finished");
assertEqual(TimerLogic.calculateProgress(750, 1500), 0.5, "progress is 0.5 halfway through");

// --- advanceSession: work -> short break ---
const afterWork1 = TimerLogic.advanceSession(
  { mode: TimerLogic.MODES.WORK, remainingSeconds: 0, isRunning: true, completedWorkSessions: 0 },
  settings
);
assertEqual(afterWork1.mode, TimerLogic.MODES.SHORT_BREAK, "work session 1 of 4 advances to short break");
assertEqual(afterWork1.completedWorkSessions, 1, "completedWorkSessions increments to 1");
assertEqual(afterWork1.isRunning, false, "advanceSession always leaves isRunning false (manual start)");
assertEqual(afterWork1.remainingSeconds, 5 * 60, "short break duration matches settings");

// --- advanceSession: 4th work session -> long break ---
const afterWork4 = TimerLogic.advanceSession(
  { mode: TimerLogic.MODES.WORK, remainingSeconds: 0, isRunning: true, completedWorkSessions: 3 },
  settings
);
assertEqual(afterWork4.mode, TimerLogic.MODES.LONG_BREAK, "4th work session advances to long break");
assertEqual(afterWork4.completedWorkSessions, 4, "completedWorkSessions increments to 4");
assertEqual(afterWork4.remainingSeconds, 15 * 60, "long break duration matches settings");

// --- advanceSession: break -> work ---
const afterShortBreak = TimerLogic.advanceSession(
  { mode: TimerLogic.MODES.SHORT_BREAK, remainingSeconds: 0, isRunning: true, completedWorkSessions: 1 },
  settings
);
assertEqual(afterShortBreak.mode, TimerLogic.MODES.WORK, "short break advances back to work");
assertEqual(afterShortBreak.completedWorkSessions, 1, "completedWorkSessions is unchanged after a break");

const afterLongBreak = TimerLogic.advanceSession(
  { mode: TimerLogic.MODES.LONG_BREAK, remainingSeconds: 0, isRunning: true, completedWorkSessions: 4 },
  settings
);
assertEqual(afterLongBreak.mode, TimerLogic.MODES.WORK, "long break advances back to work");

// --- getModeLabel ---
assertEqual(TimerLogic.getModeLabel(TimerLogic.MODES.WORK), "Focus", "work mode label is 'Focus'");
assertEqual(TimerLogic.getModeLabel(TimerLogic.MODES.SHORT_BREAK), "Short Break", "short break label");
assertEqual(TimerLogic.getModeLabel(TimerLogic.MODES.LONG_BREAK), "Long Break", "long break label");

// --- custom rounds setting ---
const customSettings = { ...settings, roundsBeforeLongBreak: 2 };
const afterWork2Custom = TimerLogic.advanceSession(
  { mode: TimerLogic.MODES.WORK, remainingSeconds: 0, isRunning: true, completedWorkSessions: 1 },
  customSettings
);
assertEqual(afterWork2Custom.mode, TimerLogic.MODES.LONG_BREAK, "with roundsBeforeLongBreak=2, 2nd session triggers long break");

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
