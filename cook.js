/* ============================================================
   cook.js: the cooking view.

   Top bar: back home, the dinner, its times, "before you start".
   Left: ingredients, always visible.
   Right: the method, one step at a time, with big Back and Next.

   It takes the place of the home screen while open. If you go home
   and open the same dinner again the same day, it picks up at the
   step you were on.
   ============================================================ */

var Cook = (function () {

  var recipe = null;
  var steps = [];
  var stepIndex = 0;
  var openKey = "";              // which day's dinner is open
  var openDay = "", openDinner = "";
  var lastKey = "", lastStep = 0; // where we were, to pick up again

  // ---------- Small page helpers ----------
  function el(id) { return document.getElementById(id); }
  function setText(id, value) { el(id).textContent = value || ""; }
  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text) { node.textContent = text; }
    return node;
  }

  // "400g lamb mince" -> ["400g", "lamb mince"], so the amount can be bold.
  // "2 tsp cumin" -> ["2 tsp", "cumin"]. "Salt and pepper" -> ["", "Salt and pepper"].
  var AMOUNT = /^((?:\d+(?:[.,\/]\d+)?|[½¼¾])\s*(?:-\s*\d+\s*)?(?:kg|g|ml|l|tsp|tbsp|cups?|tins?|cans?|cloves?|heads?|handfuls?|bunch(?:es)?|packs?|slices?|pinch(?:es)?|x)?\.?(?=\s))\s+(.+)$/i;

  function splitAmount(line) {
    var m = line.match(AMOUNT);
    return m ? [m[1], m[2]] : ["", line];
  }

  // ---------- Drawing ----------
  function drawTop(entry, dayKey, today) {
    var n = Dates.daysBetween(today, dayKey);
    setText("cook-day", n === 0 ? "Tonight" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday's dinner"
            : Dates.dayName(dayKey) + "'s dinner");
    setText("cook-name", entry.dinner);

    var bits = [];
    if (recipe && recipe.prepMins) { bits.push("Prep " + Dates.duration(recipe.prepMins)); }
    if (recipe && recipe.cookMins) { bits.push("Cook " + Dates.duration(recipe.cookMins)); }
    if (entry.notes) { bits.push(entry.notes); }
    setText("cook-times", bits.join("   ·   "));

    var first = recipe ? recipe.beforeYouStart : "";
    setText("cook-first-text", first);
    el("cook-first").className = "cook-first" + (first ? "" : " hidden");
  }

  // "More below" shows while there's more of the list out of sight.
  function updateMore() {
    var list = el("cook-list");
    var hidden = list.scrollHeight - list.clientHeight - list.scrollTop > 4;
    el("cook-more").className = "cook-more" + (hidden ? " showing" : "");
  }

  function drawIngredients() {
    var list = el("cook-list");
    list.innerHTML = "";
    list.scrollTop = 0;
    var items = recipe ? recipe.ingredients : [];
    list.className = "cook-list scroll-y" + (items && items.length > 9 ? " compact" : "");
    if (!items || !items.length) {
      list.appendChild(make("li", "cook-empty", "No ingredients in the Sheet for this dinner."));
      updateMore();
      return;
    }
    for (var i = 0; i < items.length; i++) {
      var parts = splitAmount(items[i]);
      var li = make("li");
      if (parts[0]) {
        li.appendChild(make("span", "cook-qty", parts[0]));
        li.appendChild(document.createTextNode(" "));
      }
      li.appendChild(document.createTextNode(parts[1]));
      list.appendChild(li);
    }
  }

  function drawStep() {
    var box = el("cook-step-text");
    var back = el("cook-back");
    var next = el("cook-next");

    if (!steps.length) {
      setText("cook-step-count", "Method");
      box.className = "cook-step-text quiet";
      box.textContent = recipe ? "No method in the Sheet for this dinner." : "This dinner isn't in the Recipes tab of the Sheet, so there's no recipe to show.";
      back.className = "cook-button back off";
      next.textContent = "Done";
      Timer.showFor({ dayKey: openDay, dinner: openDinner, stepIndex: -1, step: null });
      return;
    }

    var step = steps[stepIndex];
    setText("cook-step-count", "Step " + (stepIndex + 1) + " of " + steps.length);
    box.className = "cook-step-text" + (step.text.length > 260 ? " long very" : step.text.length > 140 ? " long" : "");
    box.textContent = step.text;

    back.className = "cook-button back" + (stepIndex === 0 ? " off" : "");
    next.textContent = stepIndex === steps.length - 1 ? "Done ✓" : "Next ›";

    // The timer button for this step (if it has a time), and any running timers.
    Timer.showFor({ dayKey: openDay, dinner: openDinner, stepIndex: stepIndex, step: step });

    lastKey = openKey;
    lastStep = stepIndex;
  }

  // ---------- Moving around ----------
  function goNext() {
    if (!steps.length || stepIndex >= steps.length - 1) { close(true); return; }
    stepIndex += 1;
    drawStep();
  }

  function goBack() {
    if (stepIndex > 0) { stepIndex -= 1; drawStep(); }
  }

  // entry: the plan row for that day. recipe: from the Recipes tab (or null).
  function open(entry, theRecipe, dayKey, today) {
    recipe = theRecipe;
    steps = recipe && recipe.steps ? recipe.steps : [];
    openKey = dayKey + "|" + entry.dinner;
    openDay = dayKey;
    openDinner = entry.dinner;
    stepIndex = openKey === lastKey && lastStep < steps.length ? lastStep : 0;

    drawTop(entry, dayKey, today);
    drawIngredients();
    drawStep();

    el("home").className = "home screen hidden";
    el("cook").className = "cook screen";
    document.body.className = "cooking";
    updateMore(); // now it's on screen, its size is known
  }

  // finished: true when "Done" was pressed on the last step, so next
  // time this dinner opens it starts from step 1 again.
  function close(finished) {
    if (finished === true) { lastKey = ""; lastStep = 0; }
    el("cook").className = "cook screen hidden";
    el("home").className = "home screen";
    document.body.className = "";
    Timer.showFor(null);
    if (window.App) { App.fitBig(); } // the home screen can be measured again
  }

  // Jump to a step (used when a running timer is tapped).
  function goTo(index) {
    if (index >= 0 && index < steps.length) { stepIndex = index; drawStep(); }
  }

  function isOpen() {
    return document.body.className === "cooking";
  }

  // ---------- Setting up, once ----------
  function setUp() {
    el("cook-home").addEventListener("click", function () { close(false); }, false);
    el("cook-next").addEventListener("click", goNext, false);
    el("cook-back").addEventListener("click", goBack, false);
    el("cook-list").addEventListener("scroll", updateMore, false);

    // Arrow keys and Escape, for testing on the Mac.
    document.addEventListener("keydown", function (e) {
      if (!isOpen()) { return; }
      if (e.keyCode === 39) { goNext(); }
      else if (e.keyCode === 37) { goBack(); }
      else if (e.keyCode === 27) { close(false); }
    }, false);
  }

  return { setUp: setUp, open: open, close: close, isOpen: isOpen, goTo: goTo };
})();
