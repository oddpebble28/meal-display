/* ============================================================
   timer.js: kitchen timers for steps with a time.

   - A "Start timer" button on any step with a time.
   - Timers keep running when you move to another step or go home,
     and several can run at once (rice + salmon + broccoli).
   - Running timers show in the cooking view and on the home screen.
     Tap one to jump back to its step.
   - Stopping takes two taps ("Tap again to stop"), so a wet wrist
     can't cancel one by accident.
   - When one finishes: the whole screen turns terracotta with
     "Timer done", and a gentle chime repeats for 2 minutes. No
     flashing. "OK" closes it; "2 more mins" starts it again briefly.
   - Timers are saved on the iPad, so a reload doesn't lose them.

   Times are worked out from the clock ("ends at 18:42:10"), not by
   counting ticks, so they stay right even if the iPad is slow.
   ============================================================ */

var Timer = (function () {

  var SAVED_KEY = "meals.timers";
  var STOP_WINDOW = 3000;        // ms to make the second "stop" tap
  var CHIME_FOR = 120000;        // keep chiming for 2 minutes
  var CHIME_EVERY = 4000;

  var timers = [];               // running: { id, dayKey, dinner, stepIndex, text, mins, end }
  var finished = [];             // done, waiting for "OK"
  var view = null;               // what the cooking view shows: { dayKey, dinner, stepIndex, step }
  var stopArmed = {};            // timer id -> when "stop" was first tapped
  var clocks = [];               // [{ node, timer }] text to update every tick
  var openTimer = function () {};
  var goToStep = function () {};

  // ---------- Helpers ----------
  function now() { return new Date().getTime(); }
  function el(id) { return document.getElementById(id); }
  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text) { node.textContent = text; }
    return node;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  // 725000 ms -> "12:05"; over an hour -> "1:02:05"
  function clock(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? h + ":" + pad(m) : String(m)) + ":" + pad(sec);
  }

  function idFor(dayKey, dinner, stepIndex) {
    return dayKey + "|" + dinner + "|" + stepIndex;
  }

  function indexOf(id) {
    for (var i = 0; i < timers.length; i++) {
      if (timers[i].id === id) { return i; }
    }
    return -1;
  }

  // ---------- Saving (so a reload keeps them) ----------
  function save() {
    try { window.localStorage.setItem(SAVED_KEY, JSON.stringify({ running: timers, finished: finished })); }
    catch (e) { /* not saved */ }
  }
  function load() {
    try {
      var saved = JSON.parse(window.localStorage.getItem(SAVED_KEY) || "null");
      if (saved && saved.running) { timers = saved.running; }
      if (saved && saved.finished) { finished = saved.finished; }
    } catch (e) { timers = []; finished = []; }
  }

  // ---------- Sound ----------
  // iOS only lets a page make sound after a tap, so the sound is
  // "unlocked" on the first tap. It's a soft two-note chime made by
  // the iPad itself (no sound file to download).
  // Note: the iPad's side switch (if set to mute) and volume still apply.
  var audio = null;

  function unlockAudio() {
    if (audio) {
      if (audio.state === "suspended" && audio.resume) { audio.resume(); }
      return;
    }
    var Maker = window.AudioContext || window.webkitAudioContext;
    if (!Maker) { return; }
    try {
      audio = new Maker();
      // Playing a tiny silent sound during the tap is what unlocks it on iOS.
      var silent = audio.createBufferSource();
      silent.buffer = audio.createBuffer(1, 1, 22050);
      silent.connect(audio.destination);
      silent.start(0);
    } catch (e) { audio = null; }
  }

  function tone(freq, at, length) {
    var osc = audio.createOscillator();
    var gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.6, at + 0.04);   // soft start
    gain.gain.linearRampToValueAtTime(0, at + length);    // fade away
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  function chime() {
    if (!audio) { return; }
    try {
      var t = audio.currentTime + 0.05;
      tone(880, t, 0.5);
      tone(660, t + 0.5, 0.8);
    } catch (e) { /* no sound, the screen still shows it */ }
  }

  // ---------- Starting and stopping ----------
  function start(v) {
    unlockAudio(); // this runs during a tap, so sound is allowed from now on
    var id = idFor(v.dayKey, v.dinner, v.stepIndex);
    if (indexOf(id) !== -1) { return; }
    timers.push({
      id: id, dayKey: v.dayKey, dinner: v.dinner, stepIndex: v.stepIndex,
      text: v.step.text, mins: v.step.timerMins,
      end: now() + v.step.timerMins * 60000
    });
    save();
    draw();
  }

  // First tap arms it ("Tap again to stop"), second tap within 3 seconds stops it.
  function tapStop(id) {
    if (stopArmed[id] && now() - stopArmed[id] < STOP_WINDOW) {
      delete stopArmed[id];
      var i = indexOf(id);
      if (i !== -1) { timers.splice(i, 1); }
      save();
    } else {
      stopArmed[id] = now();
    }
    draw();
  }

  // ---------- The "Timer done" screen ----------
  var chimeStarted = 0;
  var chimeLoop = null;

  function showFinished() {
    var box = el("timer-alert");
    if (!finished.length) {
      box.className = "timer-alert";
      if (chimeLoop) { clearInterval(chimeLoop); chimeLoop = null; }
      return;
    }
    var t = finished[0];
    el("timer-alert-what").textContent = "Step " + (t.stepIndex + 1) + "  ·  " + t.dinner;
    el("timer-alert-text").textContent = t.text;
    el("timer-alert-more").textContent = finished.length > 1 ? "and " + (finished.length - 1) + " more finished" : "";
    box.className = "timer-alert showing";

    if (!chimeLoop) {
      chimeStarted = now();
      chime();
      chimeLoop = setInterval(function () {
        if (now() - chimeStarted > CHIME_FOR) { clearInterval(chimeLoop); chimeLoop = null; return; }
        chime();
      }, CHIME_EVERY);
    }
  }

  function okFinished() {
    finished.shift();
    save();
    if (chimeLoop) { clearInterval(chimeLoop); chimeLoop = null; } // the next one chimes afresh
    showFinished();
  }

  function moreFinished() {
    var t = finished.shift();
    if (t) {
      t.mins = 2;
      t.end = now() + 120000;
      timers.push(t);
    }
    save();
    if (chimeLoop) { clearInterval(chimeLoop); chimeLoop = null; }
    showFinished();
    draw();
  }

  // ---------- Drawing the timers ----------
  function runningChip(t, isCurrent) {
    var chip = make("div", "timer-run" + (isCurrent ? " current" : ""));
    var time = make("span", "timer-clock", clock(t.end - now()));
    clocks.push({ node: time, timer: t });

    if (isCurrent) {
      chip.appendChild(make("span", "timer-label", "Timer"));
      chip.appendChild(time);
      var armed = stopArmed[t.id] && now() - stopArmed[t.id] < STOP_WINDOW;
      var stop = make("span", "timer-stop" + (armed ? " armed" : ""), armed ? "Tap again to stop" : "Stop");
      stop.addEventListener("click", function (e) { e.stopPropagation(); tapStop(t.id); }, false);
      chip.appendChild(stop);
    } else {
      chip.appendChild(make("span", "timer-label", "Step " + (t.stepIndex + 1)));
      chip.appendChild(time);
      chip.addEventListener("click", function () {
        if (view && view.dayKey === t.dayKey && view.dinner === t.dinner) { goToStep(t.stepIndex); }
        else { openTimer(t); }
      }, false);
    }
    return chip;
  }

  function draw() {
    clocks = [];

    // In the cooking view: this step's button or countdown, then the others.
    var area = el("cook-timer");
    area.innerHTML = "";
    if (view) {
      var currentId = idFor(view.dayKey, view.dinner, view.stepIndex);
      var mine = indexOf(currentId);
      if (mine !== -1) {
        area.appendChild(runningChip(timers[mine], true));
      } else if (view.step && view.step.timerMins > 0) {
        var startButton = make("div", "timer-start", "Start timer  ·  " + Dates.duration(view.step.timerMins));
        var v = view;
        startButton.addEventListener("click", function () { start(v); }, false);
        area.appendChild(startButton);
      }
      for (var i = 0; i < timers.length; i++) {
        if (timers[i].id !== currentId) { area.appendChild(runningChip(timers[i], false)); }
      }
    }

    // On the home screen: every running timer, tap to go to its step.
    var home = el("home-timers");
    home.innerHTML = "";
    for (var j = 0; j < timers.length; j++) { home.appendChild(runningChip(timers[j], false)); }
  }

  // Every half second: update the countdowns, and catch any that have finished.
  function tick() {
    var changed = false;
    for (var i = timers.length - 1; i >= 0; i--) {
      if (timers[i].end <= now()) {
        finished.push(timers[i]);
        timers.splice(i, 1);
        changed = true;
      }
    }
    for (var id in stopArmed) {
      if (now() - stopArmed[id] >= STOP_WINDOW) { delete stopArmed[id]; changed = true; }
    }
    if (changed) {
      save();
      draw();
      showFinished();
      return;
    }
    for (var c = 0; c < clocks.length; c++) {
      clocks[c].node.textContent = clock(clocks[c].timer.end - now());
    }
  }

  // ---------- What the cooking view calls ----------
  // v: { dayKey, dinner, stepIndex, step }, or null when it closes.
  function showFor(v) {
    view = v;
    draw();
  }

  // ---------- Setting up, once ----------
  // open(timer): show the cooking view at that timer's step.
  // goTo(stepIndex): move the open cooking view to another step.
  function setUp(open, goTo) {
    openTimer = open;
    goToStep = goTo;
    load();

    el("timer-alert-ok").addEventListener("click", okFinished, false);
    el("timer-alert-plus").addEventListener("click", moreFinished, false);

    // Any tap unlocks sound, in case timers were restored after a reload.
    document.addEventListener("touchend", unlockAudio, false);
    document.addEventListener("click", unlockAudio, false);

    draw();
    showFinished(); // any that finished while the page was reloading
    tick();
    setInterval(tick, 500);
  }

  // True while a timer is running or a "Timer done" is waiting for OK.
  function isBusy() {
    return timers.length > 0 || finished.length > 0;
  }

  return { setUp: setUp, showFor: showFor, isBusy: isBusy };
})();
