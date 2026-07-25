// timerLogic.js
// Pure, DOM-free functions for the Pomodoro timer.
// Kept separate from script.js so they can be unit tested in isolation.

const MODES = {
  WORK: "work",
  SHORT_BREAK: "shortBreak",
  LONG_BREAK: "longBreak",
};

// Default durations are in MINUTES; everything internal uses SECONDS.
function createDefaultSettings() {
  return {
    workMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    roundsBeforeLongBreak: 4,
  };
}

// Builds a fresh timer state from a settings object.
function createInitialState(settings) {
  return {
    mode: MODES.WORK,
    remainingSeconds: settings.workMinutes * 60,
    isRunning: false,
    completedWorkSessions: 0,
  };
}

// Clamps/validates a duration in minutes. Returns null if invalid.
function validateMinutes(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  if (num < 1) return null;
  if (num > 180) return null;
  return Math.round(num);
}

// Validates the "rounds before long break" setting.
function validateRounds(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  if (num < 1) return null;
  if (num > 12) return null;
  return Math.round(num);
}

// Formats seconds as MM:SS
function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

// Returns the total seconds for a given mode based on settings.
function getDurationForMode(mode, settings) {
  switch (mode) {
    case MODES.WORK:
      return settings.workMinutes * 60;
    case MODES.SHORT_BREAK:
      return settings.shortBreakMinutes * 60;
    case MODES.LONG_BREAK:
      return settings.longBreakMinutes * 60;
    default:
      throw new Error(`Unknown mode: ${mode}`);
  }
}

// Given the state when a session finishes, figures out what the next
// mode should be and updates the completed work session count.
// Does NOT start the timer running — the app waits for manual start.
function advanceSession(state, settings) {
  if (state.mode === MODES.WORK) {
    const completedWorkSessions = state.completedWorkSessions + 1;
    const isLongBreakDue =
      completedWorkSessions % settings.roundsBeforeLongBreak === 0;
    const nextMode = isLongBreakDue ? MODES.LONG_BREAK : MODES.SHORT_BREAK;
    return {
      mode: nextMode,
      remainingSeconds: getDurationForMode(nextMode, settings),
      isRunning: false,
      completedWorkSessions,
    };
  }

  // Any break (short or long) always returns to work.
  return {
    mode: MODES.WORK,
    remainingSeconds: getDurationForMode(MODES.WORK, settings),
    isRunning: false,
    completedWorkSessions: state.completedWorkSessions,
  };
}

// Decrements the timer by one second. Returns the same shape of state.
// Does not itself trigger advanceSession — the caller checks for 0.
function tick(state) {
  return {
    ...state,
    remainingSeconds: Math.max(0, state.remainingSeconds - 1),
  };
}

// Fraction of the current session that has elapsed, 0 (just started)
// to 1 (finished). Used to drive the progress ring.
function calculateProgress(remainingSeconds, totalSeconds) {
  if (totalSeconds <= 0) return 0;
  const elapsed = totalSeconds - remainingSeconds;
  return Math.min(1, Math.max(0, elapsed / totalSeconds));
}

// Human-readable label for a mode, for display purposes.
function getModeLabel(mode) {
  switch (mode) {
    case MODES.WORK:
      return "Focus";
    case MODES.SHORT_BREAK:
      return "Short Break";
    case MODES.LONG_BREAK:
      return "Long Break";
    default:
      return "";
  }
}

// Export for both browser (script.js via <script> tag, attaches to window)
// and Node (tests.js via require), without needing a bundler.
const TimerLogic = {
  MODES,
  createDefaultSettings,
  createInitialState,
  validateMinutes,
  validateRounds,
  formatTime,
  getDurationForMode,
  advanceSession,
  tick,
  calculateProgress,
  getModeLabel,
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = TimerLogic;
}
if (typeof window !== "undefined") {
  window.TimerLogic = TimerLogic;
}
