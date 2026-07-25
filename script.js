// script.js — wires timerLogic.js up to the DOM.
// All timing/session math lives in timerLogic.js; this file only
// reads/writes the page and handles intervals, audio, and events.

(function () {
  const RING_RADIUS = 112;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  const modeAccentVar = {
    work: { accent: "--work-accent", soft: "--work-accent-soft" },
    shortBreak: { accent: "--short-break-accent", soft: "--short-break-accent-soft" },
    longBreak: { accent: "--long-break-accent", soft: "--long-break-accent-soft" },
  };

  let settings = TimerLogic.createDefaultSettings();
  let state = TimerLogic.createInitialState(settings);
  let intervalId = null;

  // --- DOM refs ---
  const modeLabelEl = document.getElementById("mode-label");
  const roundIndicatorEl = document.getElementById("round-indicator");
  const timeDisplayEl = document.getElementById("time-display");
  const ringProgressEl = document.getElementById("ring-progress");
  const ringSeedLinesEl = document.getElementById("ring-seed-lines");
  const startPauseBtn = document.getElementById("start-pause-btn");
  const resetBtn = document.getElementById("reset-btn");
  const skipBtn = document.getElementById("skip-btn");
  const settingsToggleBtn = document.getElementById("settings-toggle-btn");
  const settingsPanel = document.getElementById("settings-panel");
  const settingsErrorEl = document.getElementById("settings-error");
  const workInput = document.getElementById("work-input");
  const shortBreakInput = document.getElementById("short-break-input");
  const longBreakInput = document.getElementById("long-break-input");
  const roundsInput = document.getElementById("rounds-input");
  const lightBtn = document.getElementById("light-btn");
  const darkBtn = document.getElementById("dark-btn");

  ringProgressEl.style.strokeDasharray = String(RING_CIRCUMFERENCE);

  // Draw the tomato "seed" wedge lines once, purely decorative.
  function drawSeedLines(count) {
    ringSeedLinesEl.innerHTML = "";
    const cx = 130;
    const cy = 130;
    const inner = RING_RADIUS - 10;
    const outer = RING_RADIUS + 10;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const x1 = cx + inner * Math.cos(angle);
      const y1 = cy + inner * Math.sin(angle);
      const x2 = cx + outer * Math.cos(angle);
      const y2 = cy + outer * Math.sin(angle);
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", x1.toFixed(1));
      line.setAttribute("y1", y1.toFixed(1));
      line.setAttribute("x2", x2.toFixed(1));
      line.setAttribute("y2", y2.toFixed(1));
      ringSeedLinesEl.appendChild(line);
    }
  }
  drawSeedLines(8);

  function applyModeColors(mode) {
    const vars = modeAccentVar[mode];
    document.documentElement.style.setProperty(
      "--mode-accent",
      `var(${vars.accent})`
    );
    document.documentElement.style.setProperty(
      "--mode-accent-soft",
      `var(${vars.soft})`
    );
  }

  function render() {
    const total = TimerLogic.getDurationForMode(state.mode, settings);
    const progress = TimerLogic.calculateProgress(state.remainingSeconds, total);

    modeLabelEl.textContent = TimerLogic.getModeLabel(state.mode);
    timeDisplayEl.textContent = TimerLogic.formatTime(state.remainingSeconds);

    const roundInCycle =
      (state.completedWorkSessions % settings.roundsBeforeLongBreak) + 1;
    roundIndicatorEl.textContent =
      state.mode === TimerLogic.MODES.WORK
        ? `Round ${roundInCycle} of ${settings.roundsBeforeLongBreak}`
        : "Take a breather";

    const offset = RING_CIRCUMFERENCE * (1 - progress);
    ringProgressEl.style.strokeDashoffset = String(offset);

    applyModeColors(state.mode);

    startPauseBtn.textContent = state.isRunning ? "Pause" : "Start";
  }

  function playAlertSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [0, 0.22].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.2, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.22);
      });
    } catch (err) {
      // Audio isn't critical to the timer working; fail silently.
      console.warn("Could not play alert sound:", err);
    }
  }

  function flashScreen() {
    document.body.classList.remove("flash");
    // Force reflow so the animation can restart if triggered again quickly.
    void document.body.offsetWidth;
    document.body.classList.add("flash");
  }

  function stopInterval() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function handleSessionEnd() {
    stopInterval();
    state = TimerLogic.advanceSession(state, settings);
    render();
    playAlertSound();
    flashScreen();
    // isRunning is always false after advanceSession — waits for manual start.
  }

  function startInterval() {
    stopInterval();
    intervalId = setInterval(() => {
      state = TimerLogic.tick(state);
      if (state.remainingSeconds <= 0) {
        handleSessionEnd();
      } else {
        render();
      }
    }, 1000);
  }

  function toggleStartPause() {
    if (state.isRunning) {
      state.isRunning = false;
      stopInterval();
    } else {
      state.isRunning = true;
      startInterval();
    }
    render();
  }

  function resetTimer() {
    stopInterval();
    state = {
      mode: state.mode,
      remainingSeconds: TimerLogic.getDurationForMode(state.mode, settings),
      isRunning: false,
      completedWorkSessions: state.completedWorkSessions,
    };
    render();
  }

  function skipSession() {
    stopInterval();
    state = TimerLogic.advanceSession(
      { ...state, remainingSeconds: 0 },
      settings
    );
    render();
  }

  // --- Settings ---
  function readSettingsFromInputs() {
    const work = TimerLogic.validateMinutes(workInput.value);
    const shortBreak = TimerLogic.validateMinutes(shortBreakInput.value);
    const longBreak = TimerLogic.validateMinutes(longBreakInput.value);
    const rounds = TimerLogic.validateRounds(roundsInput.value);

    const invalidFields = [];
    if (work === null) invalidFields.push([workInput, "Focus"]);
    if (shortBreak === null) invalidFields.push([shortBreakInput, "Short break"]);
    if (longBreak === null) invalidFields.push([longBreakInput, "Long break"]);
    if (rounds === null) invalidFields.push([roundsInput, "Rounds"]);

    [workInput, shortBreakInput, longBreakInput, roundsInput].forEach((el) =>
      el.classList.remove("invalid")
    );

    if (invalidFields.length > 0) {
      invalidFields.forEach(([el]) => el.classList.add("invalid"));
      const names = invalidFields.map(([, name]) => name).join(", ");
      settingsErrorEl.textContent = `${names}: enter a whole number between 1 and 180 (rounds: 1–12).`;
      return null;
    }

    settingsErrorEl.textContent = "";
    return {
      workMinutes: work,
      shortBreakMinutes: shortBreak,
      longBreakMinutes: longBreak,
      roundsBeforeLongBreak: rounds,
    };
  }

  function applySettingsChange() {
    const newSettings = readSettingsFromInputs();
    if (!newSettings) return;
    settings = newSettings;
    // If the timer isn't running, refresh the current session's length
    // immediately so the display matches the new setting.
    if (!state.isRunning) {
      state.remainingSeconds = TimerLogic.getDurationForMode(state.mode, settings);
    }
    render();
  }

  // --- Theme ---
  function setTheme(theme) {
    document.body.setAttribute("data-theme", theme);
    lightBtn.classList.toggle("active", theme === "light");
    darkBtn.classList.toggle("active", theme === "dark");
    lightBtn.setAttribute("aria-pressed", String(theme === "light"));
    darkBtn.setAttribute("aria-pressed", String(theme === "dark"));
  }

  // --- Event listeners ---
  startPauseBtn.addEventListener("click", toggleStartPause);
  resetBtn.addEventListener("click", resetTimer);
  skipBtn.addEventListener("click", skipSession);

  settingsToggleBtn.addEventListener("click", () => {
    settingsPanel.classList.toggle("open");
  });

  [workInput, shortBreakInput, longBreakInput, roundsInput].forEach((el) => {
    el.addEventListener("change", applySettingsChange);
  });

  lightBtn.addEventListener("click", () => setTheme("light"));
  darkBtn.addEventListener("click", () => setTheme("dark"));

  // --- Init ---
  setTheme("light");
  render();
})();
