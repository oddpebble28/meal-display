/* ============================================================
   app.js: step 1, the hosting and data test.
   Shows tonight's dinner and a status line saying where the
   data came from. The real home screen replaces this in step 2.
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

(function () {

  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July",
                "August", "September", "October", "November", "December"];

  // "2026-12-14" for a Date, in the iPad's own time.
  // (Dates are always built from numbers, never parsed from text:
  // old Safari reads "2026-12-14" as UTC midnight, which can shift the day.)
  function dateKey(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }

  function el(id) { return document.getElementById(id); }
  function setText(id, value) { el(id).textContent = value; }

  function niceTime(ms) {
    var d = new Date(ms);
    var h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }

  function show(data, info) {
    var today = new Date();
    setText("today", DAYS[today.getDay()] + " " + today.getDate() + " " + MONTHS[today.getMonth()]);

    if (!data) {
      setText("dinner", MealData.source() === "none" ? "Not set up yet" : "Couldn't load the plan");
      setText("detail", MealData.source() === "none"
        ? "Open this page with #plan= and the Apps Script address on the end."
        : (info.error || "Check the Wi-Fi, then reload."));
    } else {
      var key = dateKey(today);
      var tonight = null;
      for (var i = 0; i < data.plan.length; i++) {
        if (data.plan[i].date === key) { tonight = data.plan[i]; }
      }
      if (tonight) {
        var recipe = data.recipes[tonight.dinner];
        setText("dinner", tonight.dinner);
        setText("detail", recipe
          ? recipe.ingredients.length + " ingredients, " + recipe.steps.length + " steps"
          : "No recipe found with this name");
      } else {
        setText("dinner", "Nothing planned tonight");
        setText("detail", data.plan.length + " dinners in the plan");
      }
    }

    // Status line: the point of step 1 is to see this on the iPad.
    var where = MealData.source() === "demo" ? "made-up demo plan" : "Google";
    var status;
    if (info.fresh) { status = "Loaded from " + where + " at " + niceTime(info.fetchedAt); }
    else if (info.fetchedAt) { status = (info.failed ? "Couldn't reach Google. " : "") + "Showing the copy saved at " + niceTime(info.fetchedAt); }
    else if (MealData.source() === "none") { status = ""; }
    else { status = info.failed ? "Couldn't reach Google" : "Loading…"; }
    setText("status", status);
  }

  MealData.load(show);
})();
