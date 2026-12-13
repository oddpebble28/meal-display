/* ============================================================
   strip.js: the swipeable strip of days along the bottom.

   One tile per day, from up to two weeks ago to the end of the
   plan. Swiping uses the iPad's own scrolling (smooth, with the
   natural glide), so there's no hand-made swipe code to go wrong.
   Tapping a tile opens that day's recipe.

   If someone swipes away and walks off, the strip drifts back to
   today after a minute, so the next glance shows the right days.
   ============================================================ */

var Strip = (function () {

  var PAST_DAYS = 14;          // how far back the strip goes
  var IDLE_MS = 60000;         // go back to today after a minute untouched

  var scroller = null;
  var homeTile = null;         // the tile the strip rests on (yesterday's)
  var lastTouched = 0;
  var drawnOnce = false;
  var openDay = function () {};

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text) { node.textContent = text; }
    return node;
  }

  // The scroll position that shows yesterday at the left edge,
  // then today, then the days ahead.
  function homeLeft() {
    if (!homeTile) { return 0; }
    return Math.max(0, homeTile.offsetLeft - parseInt(window.getComputedStyle(scroller).paddingLeft, 10));
  }

  function goHome() {
    scroller.scrollLeft = homeLeft();
  }

  function touched() {
    lastTouched = new Date().getTime();
  }

  // ---------- Drawing ----------
  // plan: the list of dinners (sorted by date). today: "2026-12-14".
  // recipes: by dinner name; only days with a recipe can be tapped.
  function draw(plan, today, recipes) {
    var row = document.getElementById("strip-row");
    var keepLeft = scroller.scrollLeft;
    row.innerHTML = "";
    homeTile = null;

    if (!plan || !plan.length) {
      document.getElementById("strip").className = "strip empty-strip";
      return;
    }
    document.getElementById("strip").className = "strip";

    var first = plan[0].date;
    var last = plan[plan.length - 1].date;
    var earliest = Dates.addDays(today, -PAST_DAYS);
    var start = first > earliest ? first : earliest;
    if (start > last) { start = last; } // a very old plan: still show its last day

    // Dinners by date, for quick lookup.
    var byDate = {};
    for (var i = 0; i < plan.length; i++) { byDate[plan[i].date] = plan[i]; }

    var yesterday = Dates.addDays(today, -1);
    var key = start;
    var lastTile = null;
    while (key <= last) {
      var entry = byDate[key];
      var n = Dates.daysBetween(today, key);
      var label = n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : Dates.shortDate(key);

      var tile = make("div", "tile" + (n === 0 ? " today" : n < 0 ? " past" : "") + (entry ? "" : " empty"));
      tile.appendChild(make("div", "tile-day", label));
      tile.appendChild(make("div", "tile-dinner", entry ? entry.dinner : "Nothing planned"));
      if (entry && recipes && recipes[entry.dinner]) { tile.setAttribute("data-date", key); }
      else if (entry) { tile.className += " no-recipe"; }
      row.appendChild(tile);

      if (key === yesterday || (!homeTile && key >= yesterday)) { homeTile = tile; }
      lastTile = tile;
      key = Dates.addDays(key, 1);
    }
    // After the plan ends, rest on the last few days of it.
    if (!homeTile) { homeTile = lastTile; }

    // A spacer, because Safari ignores right-hand padding in scrolling boxes.
    row.appendChild(make("div", "strip-end"));

    // First draw, or nobody has touched it for a while: show today.
    // Otherwise someone may be mid-swipe, so leave it where it is.
    var idle = new Date().getTime() - lastTouched > IDLE_MS;
    if (!drawnOnce || idle) { goHome(); } else { scroller.scrollLeft = keepLeft; }
    drawnOnce = true;
  }

  // ---------- Setting up, once ----------
  // open(dateKey) is called when a day is tapped.
  function setUp(open) {
    openDay = open;
    scroller = document.getElementById("strip-scroller");

    scroller.addEventListener("touchstart", touched, false);
    scroller.addEventListener("touchend", touched, false);
    scroller.addEventListener("wheel", touched, false);      // for testing on the Mac
    scroller.addEventListener("mousedown", touched, false);

    // A tap: iOS only sends "click" for a tap, not at the end of a swipe.
    scroller.addEventListener("click", function (e) {
      var node = e.target;
      while (node && node !== scroller) {
        var date = node.getAttribute && node.getAttribute("data-date");
        if (date) { touched(); openDay(date); return; }
        node = node.parentNode;
      }
    }, false);

    // Drift back to today once nobody's touched it for a minute.
    setInterval(function () {
      if (new Date().getTime() - lastTouched > IDLE_MS && Math.abs(scroller.scrollLeft - homeLeft()) > 2) {
        goHome();
      }
    }, 15000);
  }

  return { setUp: setUp, draw: draw };
})();
