# Kitchen meal display

## What this is
A read-only display for our family meal plan, on an old iPad in the kitchen. It shows what's for dinner tonight, what to take out of the freezer today, and the next few nights, so Nicola and I stop checking our phones and stop missing meals. Tap a dinner and it becomes a simple cooking view, so there are no phones out while we're chopping.

What I want to learn from it: UX and interactivity (something that actually gets used, not just "can Claude Code build it"), getting live data onto the iPad, and proper hosting.

Done looks like: it sits on the shelf by the cooker, and while making toast in the morning one of us glances at it and goes "lamb tonight, get the mince out". It loads on its own every day without my Mac being on.

## Who it's for
Just me (Tom) and Nicola. Adults, no kids or grandparents. We glance at it from 1–2 metres while doing something else, and use the cooking view with messy hands. I get all my ingredients out first; Nicola gets them out as she goes.

## What it does

### V1 (MVP)
1. **Home screen**
   - Tonight's dinner, big and clear, tap to open the cooking view.
   - **Freezer box**: what needs taking out *today* for any dinner in the next couple of days (default: the day before it's eaten; some items have more days ahead). The boldest thing on screen. Hidden when nothing needs taking out.
   - **Swipeable strip of days**: the plan as a line of days with their dinner, scroll forwards and backwards (past days included), tap any day to open that recipe. This is how we cope with skipped meals in V1: we just open Wednesday's dinner on Thursday.
   - **"Plan runs to [date]"**: the last date in the plan.
   - **After the plan ends**: show "Plan finished: freezer food or leftovers tonight", with the past two weeks still swipeable.
2. **Cooking view** (landscape)
   - **Top bar**: dinner name, prep time, cook time, and a "before you start" line (e.g. "Oven on to 200°C").
   - **Left, about a third**: ingredients with quantities, always visible.
   - **Right, about two thirds**: the method, one step at a time, with big Back and Next buttons. Around 5 steps per recipe.
   - **Timer button** on any step that has a time ("simmer 20 mins"). It must be obvious when a timer finishes.
   - Easy way back to the home screen.
3. **Hard to break**
   - Keeps the last plan it loaded saved on the iPad and shows that if the internet or Google is down.
   - Refreshes the plan regularly, and reloads itself overnight.
   - Never shows a blank or broken screen. If the data is old, say so quietly.

### V2
Anything that saves data back. Don't build these now, but don't make choices in V1 that would make them hard.
- Marking meals as cooked or skipped, and swapping meals around. "Plan runs to" becomes smarter based on what's actually been eaten.
- Thumbs up / neutral / thumbs down on recipes.
- End-of-recipe check-in: up to 3 quick questions (liked it? smooth? anything break?).
- Usage tracking (how often it's opened, which views get used).
- Photos and images for recipes.
- Investigate turning the screen off, or blacking it out, at night and at set quiet times of day.

Later: mounting on the fridge.
Deliberately out: anything for the kids, a clock, shopping lists, editing the plan on the iPad.

## Look and feel
- **Warm kitchen**: cream background, terracotta accents, a serif for dinner names and recipe text, a clean sans-serif for labels, times and buttons.
- **Freezer box**: solid terracotta with white text. Bold, it must catch the eye.
- Larger text than a normal website (readable at 1–2 metres) but not huge.
- Big tap targets everywhere. Assume wet or messy fingers.
- Calm: no flashing, no busy animation. Feels like an app, not a web page: full screen, no browser bars, no scrolling on the home screen apart from the day strip.

## Hardware and limits
- **iPad 4, model MD510B/A, stuck on iOS 10.3.3 (Safari 10).** This is old, so:
  - Plain HTML, CSS and JavaScript. No frameworks, no build step that needs a modern browser.
  - No modern JavaScript Safari 10 lacks (e.g. `?.`, `??`, object spread `{...x}`, `Promise.allSettled`). Write it the older way when unsure. Check code is ES5/old-Safari safe before calling a step done.
  - Check any CSS feature works in Safari 10 before relying on it.
  - Swipe must work with touch on old Safari.
- **Landscape**, on a recipe-book stand on an eye-height shelf by the cooker. Plugged in all the time.
- Run as a home-screen web app (Add to Home Screen) so it opens full screen.
- Screen staying awake is handled by an iPad setting (Auto-Lock: Never), not code.
- **Budget: free.** Free hosting and free services only.
- **Hosting: GitHub Pages** (I want to learn this). If GitHub Pages won't load on iOS 10, fall back to serving the page from Google Apps Script.

## Data
- **Source: one Google Sheet, "Family meal plan"**, in a fixed Drive folder. Our food project (a separate Claude project) writes it and updates it in place every time we make a new plan. The display only reads it. Never write to it.
- **Read it through Google Apps Script**, the same way my V1 family calendar does: a small script running as me reads the private Sheet and returns only what the page needs. The Sheet is never published to the web. My V1 calendar project already does this for Google Calendar and it works on this iPad, so ask me for its folder and reuse its approach (secret link on the end of the home-screen address, data saved on the iPad as backup).
- **The Apps Script link is the only secret.** It must never be in code on GitHub. The GitHub repo will be public.
- **Sheet layout** (the food project will produce exactly this):
  - **Plan** tab, one row per dinner: `Date` (e.g. 14/12/2026) · `Dinner` (must match the Recipes tab) · `Take out` (freezer item, blank if none) · `Take out days ahead` (blank = 1) · `Notes`
  - **Recipes** tab, one row per dinner: `Dinner` · `Prep mins` · `Cook mins` · `Before you start` · `Ingredients` (one per line in the cell, quantity first, e.g. "400g lamb mince")
  - **Steps** tab, one row per step: `Dinner` · `Step` (1, 2, 3…) · `Instruction` · `Timer mins` (blank if no timer)
- Until the real Sheet exists, use a **test Sheet** with the same layout and 3–4 made-up dinners.
- Nothing else is private: it's meal plans and recipes.

## Open questions
- **Does GitHub Pages load on iOS 10?** LATER (answered in build step 1, with the Apps Script fallback ready).
- **Real Sheet exists and the food project keeps it updated.** Not a build blocker. Tom does this outside Claude Code (see "Before real data" below). Build with the test Sheet until then.
- Everything about saving data back is V2, so no blocking questions remain.

**Before real data (Tom, not Claude Code):**
1. Make a Drive folder for it, e.g. `Projects / Family meals`.
2. Ask the food project to create "Family meal plan" there in the layout above, and add "always update this Sheet in place, never a new file" to its instructions.
3. On the iPad: Settings > Display & Brightness > Auto-Lock > Never.

## How to work with me
- I'm learning. Explain your choices in plain language as you go, briefly.
- This brief is the plan. Don't stop to re-plan each step. Work through the build order on your own and make real progress while I'm away. Stop only when something genuinely needs me.
- **Always ask before** anything involving accounts: signing up to or signing into GitHub, publishing the repo, creating or deploying the Apps Script, anything touching my Google account, or any spending.
- Git commit after each working step, with a plain-English message.
- Keep a short NOTES.md: what's built, what's next, decisions made, and anything I need to do.
- If something won't work (especially on the old iPad), say so straight rather than quietly working around it.
- If a new open question comes up, note it in NOTES.md and carry on with what you can. Ask me when you need an answer to continue.

## Build order (V1 only)
1. **Hosting and data test**: a tiny page on GitHub Pages that reads the test Sheet through an Apps Script and shows one dinner. I open it on the iPad. If GitHub Pages fails on iOS 10, switch to Apps Script hosting.
2. **Home screen** with test data: tonight's dinner, freezer box, "plan runs to", and the after-plan-ends state.
3. **Swipeable strip of days**, past days included, tap to open.
4. **Cooking view**: top bar, ingredients left, one step at a time right.
5. **Timer buttons** on steps with a time.
6. **Hard to break**: saved copy on the iPad, regular refresh, overnight reload, "data is old" note.
7. **Switch to the real Sheet** (once Tom has done "Before real data").
8. **Feedback stage**: Tom and Nicola use it for a week. Tom runs a quick user test with Nicola, then we fix the UX issues that come out of it.

V2 gets its own build order once V1 is in use.
