/* ============================================================
   Meal display: Google Apps Script

   This runs inside Tom's Google account (script.google.com), not
   on the iPad. When the iPad asks, it reads the "Family meal plan"
   Sheet and sends back the plan, recipes and steps. It only ever
   READS the Sheet. It never changes it.

   This file is a copy kept in the project for reference. The real
   one lives in Apps Script. See google/SETUP.md for how to set it up.
   ============================================================ */

// ---- SETTINGS ----
// Which Sheet to read. Leave this blank while testing: setUpTestSheet()
// makes a test Sheet and remembers it by itself. When the real
// "Family meal plan" exists, paste its ID here IN APPS SCRIPT ONLY
// (the long part of its address between /d/ and /edit).
var SHEET_ID = "";

var TIME_ZONE = "Europe/London";

// ---- Called when the iPad (or a browser) opens the script's web address ----
function doGet(e) {
  var params = (e && e.parameter) || {};
  var payload;
  try {
    payload = readPlan();
  } catch (err) {
    payload = { ok: false, error: String(err) };
  }

  var json = JSON.stringify(payload);

  // The iPad asks with a "callback" name and gets back a tiny bit of
  // JavaScript that hands it the data (the JSONP trick, same as Our Week).
  // Opened in a browser without one, it just shows the data, for checking.
  var callback = params.callback || "";
  if (/^[A-Za-z0-9_]+$/.test(callback)) {
    return ContentService.createTextOutput(callback + "(" + json + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

// ---- Read the three tabs and turn them into what the page needs ----
function readPlan() {
  var id = SHEET_ID || PropertiesService.getScriptProperties().getProperty("TEST_SHEET_ID");
  if (!id) { throw new Error("No Sheet set. Run setUpTestSheet, or fill in SHEET_ID."); }
  var book = SpreadsheetApp.openById(id);

  // Plan: Date · Dinner · Take out · Take out days ahead · Notes
  var plan = [];
  var planRows = rowsOf(book, "Plan");
  for (var i = 0; i < planRows.length; i++) {
    var r = planRows[i];
    var date = dateKey(r["date"]);
    if (!date || !text(r["dinner"])) { continue; } // skip blank or broken rows
    var ahead = parseInt(r["take out days ahead"], 10);
    plan.push({
      date: date,
      dinner: text(r["dinner"]),
      takeOut: text(r["take out"]),
      takeOutDaysAhead: ahead > 0 ? ahead : 1,
      notes: text(r["notes"])
    });
  }
  plan.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });

  // Recipes: Dinner · Prep mins · Cook mins · Before you start · Ingredients
  var recipes = {};
  var recipeRows = rowsOf(book, "Recipes");
  for (var j = 0; j < recipeRows.length; j++) {
    var rr = recipeRows[j];
    var name = text(rr["dinner"]);
    if (!name) { continue; }
    recipes[name] = {
      name: name,
      prepMins: number(rr["prep mins"]),
      cookMins: number(rr["cook mins"]),
      beforeYouStart: text(rr["before you start"]),
      ingredients: lines(rr["ingredients"]),
      steps: []
    };
  }

  // Steps: Dinner · Step · Instruction · Timer mins
  var stepRows = rowsOf(book, "Steps");
  for (var k = 0; k < stepRows.length; k++) {
    var s = stepRows[k];
    var recipe = recipes[text(s["dinner"])];
    if (!recipe || !text(s["instruction"])) { continue; }
    recipe.steps.push({
      step: number(s["step"]),
      text: text(s["instruction"]),
      timerMins: number(s["timer mins"])
    });
  }
  for (var key in recipes) {
    recipes[key].steps.sort(function (a, b) { return (a.step || 0) - (b.step || 0); });
  }

  return {
    ok: true,
    version: 1,
    generatedAt: new Date().getTime(),
    plan: plan,
    recipes: recipes
  };
}

// A tab's rows as objects, keyed by lower-case header ("take out days ahead").
// Matching by header name means a reordered column doesn't break anything.
function rowsOf(book, tabName) {
  var sheet = book.getSheetByName(tabName);
  if (!sheet) { throw new Error("The Sheet has no '" + tabName + "' tab."); }
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) { return []; }
  var headers = [];
  for (var c = 0; c < values[0].length; c++) {
    headers.push(String(values[0][c]).replace(/^\s+|\s+$/g, "").toLowerCase());
  }
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var row = {};
    for (var h = 0; h < headers.length; h++) { row[headers[h]] = values[r][h]; }
    rows.push(row);
  }
  return rows;
}

// A date cell -> "2026-12-14". Copes with real dates and with text like "14/12/2026".
function dateKey(value) {
  if (value instanceof Date) { return Utilities.formatDate(value, TIME_ZONE, "yyyy-MM-dd"); }
  var m = String(value).match(/^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/);
  if (!m) { return ""; }
  return m[3] + "-" + pad(m[2]) + "-" + pad(m[1]);
}
function pad(n) { n = String(n); return n.length < 2 ? "0" + n : n; }
function text(value) { return value === null || value === undefined ? "" : String(value).replace(/^\s+|\s+$/g, ""); }
function number(value) { var n = parseFloat(value); return isNaN(n) ? null : n; }
function lines(value) {
  var out = [];
  var parts = text(value).split(/\r?\n/);
  for (var i = 0; i < parts.length; i++) {
    var line = parts[i].replace(/^\s+|\s+$/g, "");
    if (line) { out.push(line); }
  }
  return out;
}

// ---- For checking in the Apps Script editor: choose "testReadPlan" and press Run ----
function testReadPlan() {
  Logger.log(JSON.stringify(readPlan(), null, 2));
}

// ---- Makes a TEST Sheet with the right layout and 4 made-up dinners ----
// Run once from the editor. It creates "Family meal plan (TEST)" in your
// Drive and remembers it, so doGet reads it with no copy-pasting.
// Run it again any time to make a fresh one with dates from today.
// (This is the only thing in the script that writes, and it only
// writes to the new test Sheet it has just made.)
function setUpTestSheet() {
  var book = SpreadsheetApp.create("Family meal plan (TEST)");
  book.setSpreadsheetTimeZone(TIME_ZONE);

  var dinners = ["Lamb kofta flatbreads", "Chicken traybake", "Salmon, rice and greens", "Veggie chilli"];
  var takeOut = [["Lamb mince", ""], ["Chicken thighs", ""], ["Salmon fillets", ""], ["Frozen chilli base", "2"]];

  // Plan: yesterday plus the next 6 days, so it's always current when made.
  var plan = book.getSheets()[0];
  plan.setName("Plan");
  var planRows = [["Date", "Dinner", "Take out", "Take out days ahead", "Notes"]];
  var today = new Date();
  for (var d = -1; d <= 6; d++) {
    var day = new Date(today.getTime() + d * 86400000);
    var n = (d + 4) % 4;
    planRows.push([Utilities.formatDate(day, TIME_ZONE, "dd/MM/yyyy"), dinners[n], takeOut[n][0], takeOut[n][1],
                   n === 3 ? "Make double, freeze half" : ""]);
  }
  plan.getRange(1, 1, planRows.length, 5).setNumberFormat("@").setValues(planRows);

  var recipes = book.insertSheet("Recipes");
  var recipeRows = [
    ["Dinner", "Prep mins", "Cook mins", "Before you start", "Ingredients"],
    [dinners[0], 15, 15, "Grill on high", "400g lamb mince\n1 red onion\n2 tsp cumin\n4 flatbreads\n150g Greek yoghurt\n1 cucumber"],
    [dinners[1], 10, 40, "Oven on to 200°C", "8 chicken thighs\n500g new potatoes\n2 peppers\n1 red onion\n2 tbsp olive oil\n1 tsp smoked paprika"],
    [dinners[2], 5, 20, "Oven on to 180°C", "2 salmon fillets\n150g basmati rice\n1 head broccoli\n1 lemon\n1 tbsp soy sauce"],
    [dinners[3], 10, 30, "", "1 frozen chilli base\n1 tin kidney beans\n1 tin chopped tomatoes\n1 tsp chilli powder\n150g basmati rice"]
  ];
  recipes.getRange(1, 1, recipeRows.length, 5).setValues(recipeRows);

  var steps = book.insertSheet("Steps");
  var stepRows = [
    ["Dinner", "Step", "Instruction", "Timer mins"],
    [dinners[0], 1, "Grate the onion and mix with the mince, cumin and a pinch of salt.", ""],
    [dinners[0], 2, "Shape into 8 long koftas.", ""],
    [dinners[0], 3, "Grill, turning halfway.", 12],
    [dinners[0], 4, "Meanwhile, grate the cucumber into the yoghurt.", ""],
    [dinners[0], 5, "Warm the flatbreads and serve.", ""],
    [dinners[1], 1, "Halve the potatoes, chop the peppers and onion into chunks.", ""],
    [dinners[1], 2, "Toss everything with the oil, paprika and salt in a big tray.", ""],
    [dinners[1], 3, "Put the chicken on top, skin up, and roast.", 40],
    [dinners[1], 4, "Check the chicken is cooked through, then rest.", 5],
    [dinners[1], 5, "Serve straight from the tray.", ""],
    [dinners[2], 1, "Rinse the rice and put it on to simmer.", 12],
    [dinners[2], 2, "Put the salmon on a lined tray with lemon slices and soy, then bake.", 15],
    [dinners[2], 3, "Steam the broccoli.", 4],
    [dinners[2], 4, "Fluff the rice and serve with the salmon and broccoli.", ""],
    [dinners[3], 1, "Put the chilli base in a big pan over a medium heat.", ""],
    [dinners[3], 2, "Add the beans, tomatoes and chilli powder.", ""],
    [dinners[3], 3, "Simmer, stirring now and then.", 20],
    [dinners[3], 4, "Meanwhile, cook the rice.", 12],
    [dinners[3], 5, "Serve, and freeze half the chilli once cool.", ""]
  ];
  steps.getRange(1, 1, stepRows.length, 4).setValues(stepRows);

  PropertiesService.getScriptProperties().setProperty("TEST_SHEET_ID", book.getId());
  Logger.log("Made the test Sheet: " + book.getUrl());
}
