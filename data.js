/* ============================================================
   data.js: getting the meal plan onto the page.

   The plan comes from a small Google Apps Script in Tom's account
   (see google/SETUP.md). Its web address is the only secret, so it's
   never in this code. Each device gets it from a setup link:
     https://<display address>/#plan=<the script's web address>
   On the iPad that link is the Home Screen icon's address. The part
   after # is never sent to GitHub, it stays on the iPad.

   Other setup links:
     #plan=demo   use the made-up plan in sample-data.js (no Google)
     #plan=off    forget the address and the saved plan

   The last plan that loaded is saved on the device, so a Wi-Fi or
   Google outage never blanks the screen.
   ============================================================ */

var MealData = (function () {

  var URL_KEY = "meals.planUrl";
  var SAVED_KEY = "meals.plan";

  // ---------- Small storage helpers (old Safari can refuse storage) ----------
  function read(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function write(key, value) {
    try {
      if (value === null) { window.localStorage.removeItem(key); }
      else { window.localStorage.setItem(key, value); }
    } catch (e) { /* not saved */ }
  }

  // ---------- The setup link ----------
  // Returns true if the saved address changed.
  function readSetupLink() {
    var hash = window.location.hash;
    if (hash.indexOf("#plan=") !== 0) { return false; }

    var value = decodeURIComponent(hash.substring("#plan=".length));
    if (value === "off") {
      var hadOne = !!read(URL_KEY);
      write(URL_KEY, null);
      write(SAVED_KEY, null);
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", window.location.pathname);
      }
      return hadOne;
    }

    var allowed = value === "demo" || value.indexOf("https://script.google.com/") === 0;
    if (!allowed || value === read(URL_KEY)) { return false; }

    write(URL_KEY, value);
    write(SAVED_KEY, null); // a new address: start fresh
    return true;
  }

  function source() {
    var url = read(URL_KEY);
    if (!url) { return "none"; }
    return url === "demo" ? "demo" : "google";
  }

  // ---------- Fetching: the JSONP trick (same as Our Week) ----------
  // We add a <script> tag pointing at the Apps Script. It replies with a
  // line of JavaScript that calls the function name we gave it.
  var requestNumber = 0;

  function fetchJsonp(url, done) {
    requestNumber += 1;
    var name = "mealPlan" + requestNumber;
    var script = document.createElement("script");
    var finished = false;
    var timer;

    function finish(data) {
      if (finished) { return; }
      finished = true;
      clearTimeout(timer);
      window[name] = function () {}; // in case a late reply arrives
      if (script.parentNode) { script.parentNode.removeChild(script); }
      done(data);
    }

    window[name] = function (data) { finish(data); };
    script.onerror = function () { finish(null); };
    timer = setTimeout(function () { finish(null); }, 20000); // give up after 20 seconds

    script.src = url + (url.indexOf("?") === -1 ? "?" : "&") + "callback=" + name +
                 "&t=" + new Date().getTime(); // stop any cache serving an old plan
    document.body.appendChild(script);
  }

  // ---------- Saved plan ----------
  function loadSaved() {
    var text = read(SAVED_KEY);
    if (!text) { return null; }
    try { return JSON.parse(text); } catch (e) { return null; }
  }

  // ---------- What app.js calls ----------
  // load(done): done(plan, info) is called with the saved plan straight
  // away (if any), then again each time a fresh one arrives (or fails).
  // info: { fresh: true/false, fetchedAt: time of last good fetch, failed: true/false }
  var onData = function () {};
  var fetching = false;

  function load(done) {
    onData = done;
    var url = read(URL_KEY);

    if (url === "demo") { refresh(); return; }

    var saved = loadSaved();
    if (saved && saved.data) {
      done(saved.data, { fresh: false, fetchedAt: saved.fetchedAt, failed: false });
    }
    if (!url) { if (!saved) { done(null, { fresh: false, fetchedAt: 0, failed: false }); } return; }
    refresh();
  }

  // Ask Google for the latest plan. upkeep.js calls this once an hour.
  function refresh() {
    var url = read(URL_KEY);
    if (!url || fetching) { return; }

    if (url === "demo") {
      var demo = window.SAMPLE_PLAN ? window.SAMPLE_PLAN() : null;
      onData(demo, { fresh: true, fetchedAt: new Date().getTime(), failed: !demo });
      return;
    }

    fetching = true;
    fetchJsonp(url, function (data) {
      fetching = false;
      var saved = loadSaved();
      if (!data || !data.ok || !data.plan) {
        // Failed: keep showing the saved plan, and say when it's from.
        onData(saved ? saved.data : null, {
          fresh: false, fetchedAt: saved ? saved.fetchedAt : 0, failed: true,
          error: data && data.error ? data.error : ""
        });
        return;
      }
      var now = new Date().getTime();
      write(SAVED_KEY, JSON.stringify({ fetchedAt: now, data: data }));
      onData(data, { fresh: true, fetchedAt: now, failed: false });
    });
  }

  readSetupLink();

  // If only the #plan= part of the address changes, the browser doesn't
  // reload by itself. So handle the link, then reload to start fresh.
  window.addEventListener("hashchange", function () {
    if (readSetupLink()) { window.location.reload(); }
  }, false);

  return { load: load, refresh: refresh, source: source };
})();
