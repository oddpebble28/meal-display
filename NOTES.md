# Meal display: notes

## What's built
**Step 1: hosting and data test** (13 December 2026). Hosting works on the iPad; the Google side isn't set up yet
- Live at https://oddpebble28.github.io/meal-display/ (GitHub Pages, public repo `oddpebble28/meal-display`). Tom opened it on the iPad with `#plan=demo` on 13 Dec: it looks the same as on the Mac and the strip swipes.
- A tiny page showing today's date and tonight's dinner, with a status line bottom right saying where the data came from ("Loaded from Google at 11:44" or "Showing the copy saved at…").
- `google/Code.gs`: the Apps Script. It reads the Plan, Recipes and Steps tabs and sends everything the page will ever need (whole plan, all recipes and steps) in one go. It only reads the Sheet.
- `setUpTestSheet()` in the script makes "Family meal plan (TEST)" in Tom's Drive with 4 made-up dinners, dated from the day it's run.
- `#plan=demo` uses a made-up plan built into the page (`sample-data.js`), so I can build steps 2–6 without Google.
- The last plan that loaded is saved on the device and shown if Google can't be reached.
- JavaScript errors show on screen in a yellow bar (the iPad is hard to debug).

**Step 2: home screen** (13 December 2026), tested on the Mac with the demo plan
- Top bar: today's date (terracotta) and "Plan runs to Sat 19 Dec" (or "Plan ended…" once it's over).
- Tonight's dinner on a big card, with prep and cook times and any notes. It's marked as tappable, ready for the cooking view in step 4.
- Freezer box: solid terracotta, white text, on the right. Each item says what it's for ("for tomorrow: Chicken traybake"). Hidden when nothing needs taking out, and tonight's card then fills the width.
- Other states: "Plan finished: freezer food or leftovers tonight", "Nothing planned tonight" (with "The plan starts…" if it hasn't yet), "Not set up yet", "Couldn't load the plan".
- Redraws itself just after midnight, so tonight and the freezer box move on without a reload.
- Room is left at the bottom for the strip of days (step 3).

**Step 3: strip of days** (13 December 2026), tested on the Mac with the demo plan (mouse, not touch)
- A row of day tiles along the bottom, edge to edge: "Yesterday", "Today", "Tomorrow", then "Tue 15 Dec" and so on, each with its dinner.
- Today has a terracotta border; past days are faded; days with no dinner show a dashed "Nothing planned" tile.
- Goes back up to 14 days and forward to the end of the plan. It rests with yesterday on the left and today next to it. After the plan ends, it rests on the plan's last days.
- Swipe with the iPad's own scrolling. Tap a tile (or tonight's card) to open that day's recipe. Nothing visible happens on tap yet: the cooking view is step 4.
- If left swiped away, it drifts back to today after a minute, so the next glance is right.

## Files
- `index.html`: page skeleton and full-screen settings
- `style.css`: colours and layout
- `dates.js`: date helpers shared by everything (and `?today=` for testing)
- `strip.js`: the strip of days
- `data.js`: the setup link, fetching from Apps Script, saving the last plan
- `app.js`: drawing the page
- `sample-data.js`: the demo plan
- `google/Code.gs`: the Apps Script (reference copy; the real one lives in Tom's Google account)
- `google/SETUP.md`: how to set up the Google side

## Running it on the Mac
In this folder: `python3 -m http.server 8001`, then open `http://localhost:8001/#plan=demo`.

To test a different day, add `?today=` before the `#`: `http://localhost:8001/?today=2026-12-21#plan=demo`. The demo plan always runs from yesterday to 6 days ahead of the real date.

## Decisions
- Same approach as Our Week: plain HTML/CSS/JS in older-style JavaScript (`var`, `function`), flexbox not grid, dates built from numbers never parsed from text.
- Data via JSONP (a `<script>` tag) from Apps Script, as Our Week does. Proven on this iPad.
- The Apps Script address is the only secret. It lives in the Home Screen icon's link after `#plan=`. The part after `#` is never sent to any server, so GitHub never sees it, and it's never in the repo.
- The script finds columns by their header name, so a reordered column in the Sheet won't break anything. Dates can be real dates or text like 14/12/2026.
- Blank "Take out days ahead" becomes 1 in the script, so the page never has to guess.
- The test Sheet is made by a script function rather than by hand, so its dates are always current and its layout matches exactly.
- The freezer box only shows things whose take-out day is exactly today. If one was missed yesterday, it doesn't nag today. Reason: the page can't tell "missed" from "already taken out", and showing something that's already in the fridge would make the box less trustworthy. Worth checking with Nicola in the feedback week.
- The strip uses the iPad's built-in scrolling (`-webkit-overflow-scrolling: touch`), not hand-written swipe code: smoother on old Safari, with the natural flick-and-glide, and iOS only sends a tap when it wasn't a swipe.
- The whole page is blocked from dragging (as in Our Week) except sideways drags that start on the strip. An up-down drag on the strip is blocked too, or the page would bounce.
- The strip drifts back to today after a minute untouched. It jumps there rather than sliding (calm, and smooth scrolling isn't in Safari 10).
- Dinners count by date only. A skipped meal doesn't shift the plan in V1 (that's V2).
- The script asks for full spreadsheet access (needed to create the test Sheet). Once the real Sheet is in use, we can delete `setUpTestSheet` and limit it to read-only.

## Publishing changes
Commits use Tom's GitHub noreply address (set for this project only). After each commit, Tom opens GitHub Desktop and clicks **Push origin**. The iPad gets the update a minute or two later (reload the page).

## What Tom needs to do (step 1)
1. ~~GitHub repo and Pages~~ Done 13 Dec 2026.
2. **Set up the Apps Script**: follow `google/SETUP.md` steps 1–4.
3. **On the iPad**: open `https://oddpebble28.github.io/meal-display/#plan=<script address>` in Safari. Check the corner says "Loaded from Google at…". Then Share → Add to Home Screen.

## Open questions
- ~~Does GitHub Pages load on iOS 10?~~ **Yes** (13 Dec 2026). No need for the Apps Script hosting fallback.
- ~~Does the strip swipe on the real iPad?~~ **Yes** (13 Dec 2026). Still to check once the cooking view exists: a tap on a tile doesn't count as a swipe, and the page doesn't bounce in the Home Screen app.

## What's next
Step 4: the cooking view (top bar, ingredients on the left, one step at a time on the right).
