/* ============================================================
   dates.js: small date helpers used everywhere.

   Days are passed around as text keys like "2026-12-14".
   Dates are always built from numbers, never parsed from text:
   old Safari reads "2026-12-14" as UTC midnight, which can shift
   the day.

   Testing a different day: add ?today=2026-12-20 to the address
   (before any #plan=...). Only for testing; leave it off on the iPad.
   ============================================================ */

var Dates = (function () {

  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July",
                "August", "September", "October", "November", "December"];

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
    return DAYS[d.getDay()].substring(0, 3) + " " + d.getDate() + " " + MONTHS[d.getMonth()].substring(0, 3);
  }

  // "Saturday"
  function dayName(key) {
    return DAYS[dateOf(key).getDay()];
  }

  // How a dinner day reads from today: "tonight", "tomorrow", "Tuesday".
  function whenWord(fromKey, key) {
    var n = daysBetween(fromKey, key);
    if (n === 0) { return "tonight"; }
    if (n === 1) { return "tomorrow"; }
    return dayName(key);
  }

  // 20 -> "20 mins", 60 -> "1 hr", 75 -> "1 hr 15 mins"
  function duration(n) {
    if (!n) { return ""; }
    if (n < 60) { return n + " mins"; }
    var h = Math.floor(n / 60), m = n % 60;
    return h + " hr" + (m ? " " + m + " mins" : "");
  }

  return { duration: duration, keyOf: keyOf, dateOf: dateOf, daysBetween: daysBetween, addDays: addDays,
           todayKey: todayKey, longDate: longDate, shortDate: shortDate,
           dayName: dayName, whenWord: whenWord };
})();
