# Meal display: notes

## What's built
**Step 1: hosting and data test** (13 December 2026). Done: the iPad reads the test Sheet through Apps Script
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
- `touch.js`: stops the page bouncing; lets the strip and ingredients list scroll
- `strip.js`: the strip of days
- `cook.js`: the cooking view
- `upkeep.js`: hourly refresh, spotting new versions, nightly reload, leaving a forgotten cooking view
- `version.txt`: the current version number, checked by the iPad
- `tools/bump-version.sh`: sets the version number everywhere
- `timer.js`: timers, the "Timer done" screen and its chime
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
- Cooking view buttons are 96px tall (Back/Next) and 72px (Home), for wet or messy fingers. No swiping between steps: buttons are harder to trigger by accident with a sleeve or a wrist.
- Ingredient amounts are found by a pattern (a number, then maybe a unit like g, tsp, tin, clove). Anything it doesn't recognise just shows unbolded, so an odd ingredient can't break it.
- Timer times are worked out from the clock (when it should end), not by counting seconds, so they stay right even if the old iPad is slow.
- The chime is made by the iPad itself (Web Audio), so there's no sound file to download. iOS only allows sound after someone has tapped the page; tapping "Start timer" does that. After a reload (e.g. overnight), the first tap unlocks it again.
- Hourly checks, not every 15 minutes (Tom's call): the plan only changes when the food project writes a new one, and the page also checks each time it starts.
- "Data is old" appears after 3 hours without a good update (3 missed hourly checks), so one Wi-Fi blip doesn't make it look worried.
- Updates are spotted with `version.txt` rather than by trusting the browser's own caching, because the Home Screen app kept an old copy for over 10 minutes. When a new version is found, the page reloads with `?v=7-<time>` added to its address, which forces a fresh copy. The `#plan=` part is kept.
- Dinners count by date only. A skipped meal doesn't shift the plan in V1 (that's V2).
- The script asks for full spreadsheet access (needed to create the test Sheet). Once the real Sheet is in use, we can delete `setUpTestSheet` and limit it to read-only.

**Step 4: cooking view** (13 December 2026), tested on the Mac with the demo plan
- Opens from tonight's card or any day in the strip, in place of the home screen.
- Top bar: a big "‹ Home" button, which day it is ("Tonight", "Wednesday's dinner"), the dinner name, prep and cook times, the plan's note, and a "Before you start" box (hidden if there's nothing to do first).
- Left third: ingredients, with the amount in bold ("**400g** lamb mince", "**2 tsp** cumin"). Lists of more than 9 get tighter spacing; if one still doesn't fit, it scrolls and says "More below ↓" until you reach the end.
- Right two thirds: one step at a time, big serif text, "Step 2 of 5", big Back and Next buttons. Back is hidden on step 1; Next becomes "Done ✓" on the last step and goes home. Long steps get smaller text so they fit.
- Going home mid-recipe and reopening the same dinner picks up at the same step. After "Done" it starts at step 1 again.
- A dinner missing from the Recipes tab still opens, and says so, rather than the tap doing nothing.
- Arrow keys and Escape work on the Mac, for testing.
- The "stop the page bouncing" code moved to `touch.js` and now also lets the ingredients list scroll up and down.

**Step 5: timers** (13 December 2026). Works on the iPad: Tom ran the 4-minute broccoli timer, the chime played, and going home and back returned to the step
- Steps with a time get a "Start timer · 12 mins" button. Once started it becomes a big countdown with a Stop button.
- Timers keep going when you move step or go home, and several can run at once. Other running timers show as small chips ("Step 1 11:49"); tap one to jump to its step. On the home screen they sit in the top bar; tap to reopen the recipe at that step.
- Stop takes two taps: the first changes it to "Tap again to stop" for 3 seconds.
- When a timer finishes, the whole screen turns terracotta: "Timer done", which step, the step's text, and big "OK" and "2 more mins" buttons. A soft two-note chime repeats every 4 seconds for up to 2 minutes. No flashing. If several finish together they're shown one after another.
- Timers are saved on the iPad, so a reload doesn't lose them; one that finished during a reload still shows "Timer done".

**Step 6: hard to break** (13 December 2026), tested on the Mac
- **Version number** in the bottom corner ("v6"). Every file link has `?v=6` on it, so after an update the iPad loads a matching set of new files, never a mix.
- **Every hour**: asks Google for the latest plan (about 24 requests a day), and asks GitHub whether there's a newer version (`version.txt`). A newer version loads by itself within the hour.
- **Every night between 3am and 4am**: a fresh reload, so each day starts clean.
- **Never mid-cooking**: no reload while the cooking view is open, a timer is running or "Timer done" is showing, or in the minute after someone touched the screen. It tries again a minute later.
- **No reload loops**: if a new version doesn't arrive straight away (GitHub can take a few minutes), it only tries again an hour later.
- **Cooking view left open for 2 hours** with no timer running: goes back to the home screen.
- **Corner note**: "Updated 14:12 · v6" normally. If Google hasn't answered for 3 hours: "Not updated since 10:12. Showing the saved plan" in terracotta. The saved plan always stays on screen.

**Step 7: the real Sheet** (done 13 December 2026)
- Checked "Family meal plan" (read only, with Tom's OK): tabs Plan, Recipes and Steps, with every heading spelled exactly as the script expects. Every dinner with a recipe matches its name in Recipes exactly. Plan runs 5–18 Dec 2026.
- Real recipes are longer than the test ones (up to 15 ingredients, 4-line "Before you start", timers up to 100 mins). Checked on screen: it all fits; long ingredient lists scroll with "More below".
- Change (v7): nights with no recipe on purpose ("Beige night", "Out for dinner", "Spare night") no longer open the cooking view, which would have said "no recipe" as if something were wrong. Their notes show on the home screen; their strip tiles are in italics and don't respond to taps.
- Tom put the real Sheet's ID into `SHEET_ID` in Apps Script and deployed a new version. The iPad shows the real plan (13 Dec 2026). The test Sheet is no longer used.

**Step 8: feedback week** (started 13 Dec 2026)
- First evening (Tom): cooked from it, acted on the freezer box, timers and Back/Next worked well, readable. Seeing ingredients and the step together beats the recipe in Sheets. Taps occasionally unresponsive: Tom is watching to see if it's the iPad before calling it a problem.
- Change (v8): tonight's dinner and the freezer item were too small to read from across the room. They now start very large (dinner 104px, freezer item 64px) and step down only as far as needed to fit (dinner: at most 3 lines). The cooking view stays the same size, because you're right in front of it.
- 14 Dec morning: v8 arrived on the iPad by itself overnight (after Tom pushed). Self-updating confirmed working.
- Added to V2 in CLAUDE.md (Tom, 14 Dec): investigate turning the screen off or blacking it out at night and at set quiet times.

## Publishing changes
Commits use Tom's GitHub noreply address (set for this project only). After each commit, Tom opens GitHub Desktop and clicks **Push origin**.
- **Every change to the page needs a new version number**: `sh tools/bump-version.sh 7` (one higher each time). It updates `index.html` and `version.txt` together. Without it, the iPad won't know there's an update.
- From v6 on, the iPad picks up a new version by itself within an hour (or at the 3am reload). Closing and reopening the app also works.

## Step 1 setup (done 13 Dec 2026)
- GitHub repo and Pages: done.
- Apps Script "Meal display" in Tom's account, deployed as a web app, reading "Family meal plan (TEST)". Checked: it returns the test plan.
- Getting the address onto the iPad: the iPad is signed in to someone else's Apple ID (password unknown), so no iCloud, Notes or Google sign-in. Typing the long address by hand was too error-prone. What worked: open the full address in Safari on the Mac, then Share → AirDrop to the iPad (iPad AirDrop set to "Everyone", which needs no sign-in). Use this for any future address change.
- If AirDrop ever stops working: serve a one-off setup page from the Mac on the home Wi-Fi (a short address to type), kept out of git.

## Open questions
- ~~Can you hear the chime on the iPad?~~ **Yes** (13 Dec 2026).
- ~~Does GitHub Pages load on iOS 10?~~ **Yes** (13 Dec 2026). No need for the Apps Script hosting fallback.
- ~~Does the strip swipe on the real iPad?~~ **Yes** (13 Dec 2026). Still to check once the cooking view exists: a tap on a tile doesn't count as a swipe, and the page doesn't bounce in the Home Screen app.

## What's next
Step 8: the feedback week. Tom and Nicola use it for a week, then Tom runs a quick user test with Nicola, and we fix what comes out of it. Things worth watching for:
- Does anyone actually glance at the freezer box in the morning, and act on it?
- Do taps work first time with wet hands (tiles, Next/Back, timers)?
- Is the text readable from where you stand at the hob?
- Does it look right every morning without anyone touching it (3am reload, hourly refresh)?
- Anything confusing when the plan runs out on 18 Dec.

Later tidy-up (optional): delete `setUpTestSheet` from the Apps Script so it only needs read-only access.
