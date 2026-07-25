# Pomodoro Timer

A little Pomodoro timer I built to actually get things done. No frameworks, no build step — just open the HTML file and go.

## What it does

- 25 min focus / 5 min short break / 15 min long break (all adjustable)
- Long break kicks in automatically after 4 focus rounds
- Plays a sound + flashes the screen when a session ends
- Waits for you to hit Start on the next session — it won't just barrel ahead without you
- Light/dark toggle, top right
- Progress ring styled like a sliced tomato because... it's a *pomo*doro timer

## Running it

Just open `index.html` in a browser. That's it, there's no server or install step.

```
open index.html
```

(or double-click it, or drag it into a browser tab, whatever works)

## Files

```
index.html      structure/markup
style.css       all the styling, themes, the ring animation
timerLogic.js   the actual timer math — pure functions, no DOM stuff
script.js       hooks timerLogic.js up to the page (buttons, sound, intervals)
tests.js        test suite for timerLogic.js
```

I split the timing logic out from the DOM code on purpose — makes it way easier to test and to reuse if you ever want to build a different UI on top of it.

## Running the tests

```
node tests.js
```

36 tests, all pure logic (formatting time, session math, input validation, that kind of thing). No browser needed for these.

## Adjusting settings

Click "Adjust durations" under the buttons. It'll reject anything under 1 minute or over 180 (or non-numbers) and tell you what's wrong instead of just quietly breaking.

## Ideas for later

- Browser notifications when a session ends (in case the tab's in the background)
- Save session history / a daily streak count
- Keyboard shortcuts (space to start/pause, etc.)

Didn't build these yet — figured better to keep it simple first and add stuff if it's actually useful.
