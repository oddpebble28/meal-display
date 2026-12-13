/* ============================================================
   upkeep.js: keeps the display fresh by itself, with no one
   touching it and no Mac switched on.

   - Every hour: asks Google for the latest plan, and asks GitHub
     whether there's a newer version of the display.
   - A newer version: the page reloads itself with it.
   - Every night between 3am and 4am: a fresh reload, so each day
     starts clean.
   - Cooking view left open for 2 hours untouched: back to the
     home screen, so the morning glance shows today.

   It never reloads or leaves the cooking view while someone is
   cooking or a timer is running or finished. It waits and tries
   again a minute later.
   ============================================================ */

(function () {

  var HOUR = 3600000;
  var NIGHT_HOUR = 3;            // the nightly reload happens between 3am and 4am
  var LEAVE_COOKING_AFTER = 2 * HOUR;
  var TRIED_KEY = "meals.reloadTried";
  var NIGHTLY_KEY = "meals.nightlyDone";

  var lastTouch = new Date().getTime();
  var lastHourly = new Date().getTime(); // the page has just loaded the plan
  var newVersion = "";           // set when GitHub has a newer version

  function now() { return new Date().getTime(); }
  function read(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }
  function write(key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* not saved */ } }

  // Someone is using it: cooking, a timer going, or "Timer done" showing.
  function busy() {
    return Cook.isOpen() || Timer.isBusy() || now() - lastTouch < 60000;
  }

  // ---------- Is there a newer version on GitHub? ----------
  function checkVersion() {
    var xhr = new XMLHttpRequest();
    // The ?t= makes sure we get the real current file, not a saved copy.
    xhr.open("GET", "version.txt?t=" + now(), true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4 || xhr.status !== 200) { return; }
      var latest = String(xhr.responseText).replace(/\s+/g, "");
      if (/^\d+$/.test(latest) && latest !== window.APP_VERSION) { newVersion = latest; }
    };
    try { xhr.send(); } catch (e) { /* offline: try next hour */ }
  }

  // ---------- Reloading ----------
  // Adding ?v=7 to the address makes the iPad fetch the page itself
  // afresh, not a saved copy. The #plan=... part is kept as it is.
  function reloadFresh(version) {
    var search = window.location.search.replace(/^\?/, "").replace(/(^|&)v=[^&]*/g, "").replace(/^&/, "");
    var stamp = "v=" + (version || window.APP_VERSION) + "-" + now();
    window.location.replace(window.location.pathname + "?" + (search ? search + "&" : "") + stamp + window.location.hash);
  }

  // Load a new version, but only try once an hour for the same version,
  // in case GitHub is slow to hand out the new files (no reload loops).
  function updateIfWaiting() {
    if (!newVersion || busy()) { return; }
    var tried = (read(TRIED_KEY) || "").split("@");
    if (tried[0] === newVersion && now() - Number(tried[1]) < HOUR) { return; }
    write(TRIED_KEY, newVersion + "@" + now());
    reloadFresh(newVersion);
  }

  // Once a night, between 3am and 4am.
  function nightlyIfDue() {
    var d = new Date();
    if (d.getHours() !== NIGHT_HOUR || busy()) { return; }
    var today = Dates.keyOf(d);
    if (read(NIGHTLY_KEY) === today) { return; }
    write(NIGHTLY_KEY, today);
    reloadFresh(newVersion);
  }

  // ---------- Left in the cooking view ----------
  function leaveCookingIfForgotten() {
    if (Cook.isOpen() && !Timer.isBusy() && now() - lastTouch > LEAVE_COOKING_AFTER) {
      Cook.close(false);
    }
  }

  // ---------- Every minute ----------
  function everyMinute() {
    if (now() - lastHourly >= HOUR) {
      lastHourly = now();
      MealData.refresh();
      checkVersion();
    }
    leaveCookingIfForgotten();
    updateIfWaiting();
    nightlyIfDue();
  }

  function touched() { lastTouch = now(); }
  document.addEventListener("touchstart", touched, false);
  document.addEventListener("mousedown", touched, false);
  document.addEventListener("keydown", touched, false);

  checkVersion();
  setInterval(everyMinute, 60000);

  // For testing on the Mac.
  window.Upkeep = {
    pretendHourPassed: function () { lastHourly = 0; everyMinute(); },
    pretendIdle: function (ms) { lastTouch = now() - ms; },
    status: function () { return { newVersion: newVersion, busy: busy(), lastTouch: lastTouch }; },
    everyMinute: everyMinute
  };
})();
