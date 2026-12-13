/* ============================================================
   app.js: the home screen.
   Tonight's dinner, the freezer box, and how far the plan runs.
   Written in older-style JavaScript (var, function) for Safari 10.

   Testing a different day: add ?today=2026-12-20 to the address
   (before any #plan=...). Only for testing; leave it off on the iPad.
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

  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July",
                "August", "September", "October", "November", "December"];
  var SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  var latestData = null;
  var latestInfo = null;
  var drawnForDay = "";

  // ---------- Dates ----------
  // Dates are always built from numbers, never parsed from text:
  // old Safari reads "2026-12-14" as UTC midnight, which can shift the day.

  // Date -> "2026-12-14", in the iPad's own time.
  function keyOf(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }

  // "2026-12-14" -> a Date at midnight, local time.
  function dateOf(key) {
    var p = key.split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  // Whole days from one key to another (rounding copes with clock changes).
  function daysBetween(fromKey, toKey) {
    return Math.round((dateOf(toKey).getTime() - dateOf(fromKey).getTime()) / 86400000);
  }

  function addDays(key, n) {
    var d = dateOf(key);
    return keyOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
  }

  function todayKey() {
    var m = window.location.search.match(/[?&]today=(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : keyOf(new Date());
  }

  // "Sunday 13 December"
  function longDate(key) {
    var d = dateOf(key);
    return DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()];
  }

  // "Sat 19 Dec"
  function shortDate(key) {
    var d = dateOf(key);
    return DAYS[d.getDay()].substring(0, 3) + " " + d.getDate() + " " + SHORT_MONTHS[d.getMonth()];
  }

  // How a dinner day reads from today: "tonight", "tomorrow", "Tuesday".
  function whenWord(fromKey, key) {
    var n = daysBetween(fromKey, key);
    if (n === 0) { return "tonight"; }
    if (n === 1) { return "tomorrow"; }
    return DAYS[dateOf(key).getDay()];
  }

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

  // "20 mins", "1 hr", "1 hr 15 mins"
  function minutesText(n) {
    if (!n) { return ""; }
    if (n < 60) { return n + " mins"; }
    var h = Math.floor(n / 60), m = n % 60;
    return h + " hr" + (m ? " " + m + " mins" : "");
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
        if (recipe.prepMins) { bits.push("Prep " + minutesText(recipe.prepMins)); }
        if (recipe.cookMins) { bits.push("Cook " + minutesText(recipe.cookMins)); }
        setText("tonight-times", bits.join("   ·   "));
      }
      setText("tonight-notes", entry.notes);
      // The cooking view arrives in step 4; this marks the card as tappable.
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

  function drawStatus(info) {
    var where = MealData.source() === "demo" ? "demo plan" : "Google";
    var status;
    if (!info || MealData.source() === "none") { status = ""; }
    else if (info.fresh) { status = "Loaded from " + where + " at " + clockTime(info.fetchedAt); }
    else if (info.fetchedAt) { status = (info.failed ? "Couldn't reach Google. " : "") + "Showing the copy saved at " + clockTime(info.fetchedAt); }
    else { status = info.failed ? "Couldn't reach Google" : "Loading…"; }
    setText("status", status);
  }

  function draw() {
    var today = todayKey();
    drawnForDay = today;
    setText("today", longDate(today));
    drawTonight(latestData, today);
    drawFreezer(latestData, today);
    drawRunsTo(latestData, today);
    drawStatus(latestInfo);
  }

  // ---------- Start ----------
  function start() {
    MealData.load(function (data, info) {
      latestData = data;
      latestInfo = info;
      draw();
    });

    // Redraw just after midnight, so "tonight" and the freezer box move on
    // even if the page has been open all day.
    setInterval(function () {
      if (todayKey() !== drawnForDay) { draw(); }
    }, 60000);
  }

  start();

  // Date helpers, for later steps (the strip of days, the cooking view).
  return { keyOf: keyOf, dateOf: dateOf, addDays: addDays, daysBetween: daysBetween,
           freezerToday: freezerToday, whenWord: whenWord };
})();
