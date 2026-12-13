/* ============================================================
   app.js: the home screen.
   Tonight's dinner, the freezer box, how far the plan runs, and
   the strip of days (strip.js). Tapping a dinner opens the
   cooking view (cook.js).
   Written in older-style JavaScript (var, function) for Safari 10.
   ============================================================ */

// Show any JavaScript error on screen: the iPad is hard to debug.
window.onerror = function (message, file, line) {
  var box = document.getElementById("error");
  if (box) {
    box.style.display = "block";
    box.appendChild(document.createTextNode(message + " (" + String(file).split("/").pop() + ":" + line + ") "));
  }
};

var App = (function () {

  var latestData = null;
  var latestInfo = null;
  var drawnForDay = "";

  // Short names for the shared date helpers (dates.js).
  var addDays = Dates.addDays, longDate = Dates.longDate, shortDate = Dates.shortDate,
      whenWord = Dates.whenWord, todayKey = Dates.todayKey;

  // ---------- Small page helpers ----------
  function el(id) { return document.getElementById(id); }
  function setText(id, value) { el(id).textContent = value || ""; }
  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text) { node.textContent = text; }
    return node;
  }

  function clockTime(ms) {
    var d = new Date(ms);
    var h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }

  // ---------- Working things out from the plan ----------

  // The plan entry for a day, or null.
  function entryFor(plan, key) {
    for (var i = 0; i < plan.length; i++) {
      if (plan[i].date === key) { return plan[i]; }
    }
    return null;
  }

  // What needs taking out of the freezer today: any dinner whose
  // take-out day (its date minus "days ahead") is today.
  function freezerToday(plan, today) {
    var out = [];
    for (var i = 0; i < plan.length; i++) {
      var p = plan[i];
      if (!p.takeOut) { continue; }
      var ahead = p.takeOutDaysAhead > 0 ? p.takeOutDaysAhead : 1;
      if (addDays(p.date, -ahead) === today) {
        out.push({ thing: p.takeOut, dinner: p.dinner, date: p.date });
      }
    }
    return out;
  }

  // ---------- Drawing ----------

  function drawTonight(data, today) {
    var card = el("tonight");
    var plan = data ? data.plan : [];
    var first = plan.length ? plan[0].date : "";
    var last = plan.length ? plan[plan.length - 1].date : "";
    var entry = entryFor(plan, today);

    card.className = "tonight";
    setText("tonight-label", "Tonight");
    setText("tonight-times", "");
    setText("tonight-notes", "");

    if (entry) {
      var recipe = data.recipes[entry.dinner];
      setText("tonight-dinner", entry.dinner);
      if (recipe) {
        var bits = [];
        if (recipe.prepMins) { bits.push("Prep " + Dates.duration(recipe.prepMins)); }
        if (recipe.cookMins) { bits.push("Cook " + Dates.duration(recipe.cookMins)); }
        setText("tonight-times", bits.join("   ·   "));
      }
      setText("tonight-notes", entry.notes);
      // Tappable only if there's a recipe. Nights like "Out for dinner" or
      // "Spare night" have none on purpose: their notes say what to do.
      if (recipe) { card.className = "tonight can-open"; }
      return;
    }

    card.className = "tonight quiet";
    if (!data) {
      setText("tonight-label", "");
      setText("tonight-dinner", MealData.source() === "none" ? "Not set up yet" : "Couldn't load the plan");
      setText("tonight-times", MealData.source() === "none"
        ? "Open this page with #plan= and the Apps Script address on the end."
        : "Check the Wi-Fi. It will keep trying.");
    } else if (!plan.length || today > last) {
      setText("tonight-dinner", "Plan finished");
      setText("tonight-times", "Freezer food or leftovers tonight");
    } else if (today < first) {
      setText("tonight-dinner", "Nothing planned tonight");
      setText("tonight-times", "The plan starts " + longDate(first));
    } else {
      setText("tonight-dinner", "Nothing planned tonight");
    }
  }

  function drawFreezer(data, today) {
    var box = el("freezer");
    var list = el("freezer-items");
    var items = data ? freezerToday(data.plan, today) : [];

    list.innerHTML = "";
    if (!items.length) { box.className = "freezer"; return; }

    for (var i = 0; i < items.length; i++) {
      var row = make("div", "freezer-item");
      row.appendChild(make("div", "freezer-thing", items[i].thing));
      row.appendChild(make("div", "freezer-for", "for " + whenWord(today, items[i].date) + ": " + items[i].dinner));
      list.appendChild(row);
    }
    box.className = "freezer showing";
  }

  function drawRunsTo(data, today) {
    var plan = data ? data.plan : [];
    if (!plan.length) { setText("runs-to", ""); return; }
    var last = plan[plan.length - 1].date;
    setText("runs-to", (today > last ? "Plan ended " : "Plan runs to ") + shortDate(last));
  }

  // The quiet line in the bottom corner: when the plan was last updated,
  // and the version. If Google hasn't answered for 3 hours (3 hourly
  // checks in a row), it says so in terracotta, still quietly.
  var OLD_AFTER = 3 * 3600000;

  function drawStatus(info) {
    var version = "v" + (window.APP_VERSION || "?");
    var box = el("status");
    var text, old = false;

    if (MealData.source() === "none") { text = version; }
    else if (MealData.source() === "demo") { text = "Demo plan  ·  " + version; }
    else if (!info) { text = "Loading…  ·  " + version; }
    else if (!info.fetchedAt) { text = (info.failed ? "Couldn't reach Google" : "Loading…") + "  ·  " + version; }
    else {
      var age = new Date().getTime() - info.fetchedAt;
      old = age > OLD_AFTER;
      text = (old ? "Not updated since " + whenUpdated(info.fetchedAt) + ". Showing the saved plan"
                  : "Updated " + clockTime(info.fetchedAt)) + "  ·  " + version;
    }
    box.textContent = text;
    box.className = "status" + (old ? " old" : "");
  }

  // "14:05", "yesterday 14:05" or "Sat 12 Dec"
  function whenUpdated(ms) {
    var then = Dates.keyOf(new Date(ms));
    var days = Dates.daysBetween(then, Dates.keyOf(new Date()));
    if (days === 0) { return clockTime(ms); }
    if (days === 1) { return "yesterday " + clockTime(ms); }
    return shortDate(then);
  }

  // ---------- Big text for across the room ----------
  // Tonight's dinner and the freezer item should be readable from the
  // other side of the kitchen. Names vary in length, so each starts very
  // large and steps down only as far as it needs to fit its box (and at
  // most 3 lines for the dinner). It can only measure while the home
  // screen is showing, so the cooking view calls this again on the way out.
  // Does everything in the box fit inside its padding? (Measured from the
  // first to the last child, because centred content that overflows
  // doesn't always show up in the browser's own overflow numbers.)
  function fits(box) {
    var kids = box.children;
    var style = window.getComputedStyle(box);
    var room = box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    var top = null, bottom = null;
    for (var i = 0; i < kids.length; i++) {
      if (!kids[i].offsetHeight) { continue; } // empty or hidden
      var r = kids[i].getBoundingClientRect();
      if (top === null) { top = r.top; }
      bottom = r.bottom;
    }
    return top === null || bottom - top <= room + 1;
  }

  function fitSize(text, box, sizes, maxLines, lineHeight) {
    for (var i = 0; i < sizes.length; i++) {
      text.style.fontSize = sizes[i] + "px";
      var lines = Math.round(text.offsetHeight / (sizes[i] * lineHeight));
      if (fits(box) && lines <= maxLines) { return; }
    }
  }

  function fitBig() {
    if (el("home").className.indexOf("hidden") !== -1) { return; }
    var card = el("tonight");
    var quiet = card.className.indexOf("quiet") !== -1;
    fitSize(el("tonight-dinner"), card,
      quiet ? [72, 64, 56, 48] : [104, 96, 88, 80, 72, 64, 56, 48], 3, 1.05);

    var box = el("freezer");
    if (box.className.indexOf("showing") === -1) { return; }
    var things = box.getElementsByClassName("freezer-thing");
    var sizes = [64, 58, 52, 46, 40, 34, 28];
    for (var i = 0; i < sizes.length; i++) {
      for (var j = 0; j < things.length; j++) { things[j].style.fontSize = sizes[i] + "px"; }
      if (fits(box)) { return; }
    }
  }

  function draw() {
    var today = todayKey();
    drawnForDay = today;
    setText("today", longDate(today));
    drawTonight(latestData, today);
    drawFreezer(latestData, today);
    drawRunsTo(latestData, today);
    Strip.draw(latestData ? latestData.plan : null, today, latestData ? latestData.recipes : {});
    drawStatus(latestInfo);
    fitBig();
  }

  // ---------- Opening a day's recipe ----------
  // Only dinners with a recipe open. Nights like "Out for dinner" have
  // no recipe on purpose, and a cooking view saying "no recipe" would
  // look like something had gone wrong.
  function openDay(key) {
    if (!latestData) { return; }
    var entry = entryFor(latestData.plan, key);
    var recipe = entry ? latestData.recipes[entry.dinner] : null;
    if (!recipe) { return; }
    Cook.open(entry, recipe, key, todayKey());
  }

  // ---------- Start ----------
  function start() {
    Strip.setUp(openDay);
    Cook.setUp();

    // Tapping a running timer on the home screen opens its recipe at its step.
    Timer.setUp(function (t) {
      openDay(t.dayKey);
      if (Cook.isOpen()) { Cook.goTo(t.stepIndex); }
    }, Cook.goTo);

    // Tapping tonight's card opens tonight's recipe.
    el("tonight").addEventListener("click", function () {
      openDay(todayKey());
    }, false);

    MealData.load(function (data, info) {
      latestData = data;
      latestInfo = info;
      draw();
    });

    // Redraw just after midnight, so "tonight" and the freezer box move on
    // even if the page has been open all day.
    // Also keeps the "Updated…" line honest as time passes.
    setInterval(function () {
      if (todayKey() !== drawnForDay) { draw(); }
      else { drawStatus(latestInfo); }
    }, 60000);
  }

  // The scripts sit at the end of the page, so everything is in place.
  var api = { freezerToday: freezerToday, fitBig: fitBig };
  start();
  return api;
})();
