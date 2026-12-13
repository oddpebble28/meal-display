/* ============================================================
   sample-data.js: a made-up plan, shaped exactly like what the
   Apps Script sends. Used with the setup link #plan=demo, so the
   page can be built and tested without Google.

   Dates are worked out from today, so the demo is always current.
   ============================================================ */

window.SAMPLE_PLAN = function () {
  function key(offset) {
    var now = new Date();
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }

  var dinners = ["Lamb kofta flatbreads", "Chicken traybake", "Salmon, rice and greens", "Veggie chilli"];
  var takeOut = [["Lamb mince", 1], ["Chicken thighs", 1], ["Salmon fillets", 1], ["Frozen chilli base", 2]];

  var plan = [];
  for (var d = -1; d <= 6; d++) {
    var n = (d + 4) % 4;
    plan.push({
      date: key(d),
      dinner: dinners[n],
      takeOut: takeOut[n][0],
      takeOutDaysAhead: takeOut[n][1],
      notes: n === 3 ? "Make double, freeze half" : ""
    });
  }

  function steps(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      out.push({ step: i + 1, text: list[i][0], timerMins: list[i][1] || null });
    }
    return out;
  }

  var recipes = {};
  recipes[dinners[0]] = {
    name: dinners[0], prepMins: 15, cookMins: 15, beforeYouStart: "Grill on high",
    ingredients: ["400g lamb mince", "1 red onion", "2 tsp cumin", "4 flatbreads", "150g Greek yoghurt", "1 cucumber"],
    steps: steps([
      ["Grate the onion and mix with the mince, cumin and a pinch of salt."],
      ["Shape into 8 long koftas."],
      ["Grill, turning halfway.", 12],
      ["Meanwhile, grate the cucumber into the yoghurt."],
      ["Warm the flatbreads and serve."]
    ])
  };
  recipes[dinners[1]] = {
    name: dinners[1], prepMins: 10, cookMins: 40, beforeYouStart: "Oven on to 200°C",
    ingredients: ["8 chicken thighs", "500g new potatoes", "2 peppers", "1 red onion", "2 tbsp olive oil", "1 tsp smoked paprika"],
    steps: steps([
      ["Halve the potatoes, chop the peppers and onion into chunks."],
      ["Toss everything with the oil, paprika and salt in a big tray."],
      ["Put the chicken on top, skin up, and roast.", 40],
      ["Check the chicken is cooked through, then rest.", 5],
      ["Serve straight from the tray."]
    ])
  };
  recipes[dinners[2]] = {
    name: dinners[2], prepMins: 5, cookMins: 20, beforeYouStart: "Oven on to 180°C",
    ingredients: ["2 salmon fillets", "150g basmati rice", "1 head broccoli", "1 lemon", "1 tbsp soy sauce"],
    steps: steps([
      ["Rinse the rice and put it on to simmer.", 12],
      ["Put the salmon on a lined tray with lemon slices and soy, then bake.", 15],
      ["Steam the broccoli.", 4],
      ["Fluff the rice and serve with the salmon and broccoli."]
    ])
  };
  recipes[dinners[3]] = {
    name: dinners[3], prepMins: 10, cookMins: 30, beforeYouStart: "",
    ingredients: ["1 frozen chilli base", "1 tin kidney beans", "1 tin chopped tomatoes", "1 tsp chilli powder", "150g basmati rice"],
    steps: steps([
      ["Put the chilli base in a big pan over a medium heat."],
      ["Add the beans, tomatoes and chilli powder."],
      ["Simmer, stirring now and then.", 20],
      ["Meanwhile, cook the rice.", 12],
      ["Serve, and freeze half the chilli once cool."]
    ])
  };

  return { ok: true, version: 1, generatedAt: new Date().getTime(), plan: plan, recipes: recipes };
};
