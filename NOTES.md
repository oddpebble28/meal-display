# Meal display: notes

## What's built
**Step 1: hosting and data test** (13 December 2026), built and tested on the Mac, not yet on the iPad
- A tiny page showing today's date and tonight's dinner, with a status line bottom right saying where the data came from ("Loaded from Google at 11:44" or "Showing the copy saved at…").
- `google/Code.gs`: the Apps Script. It reads the Plan, Recipes and Steps tabs and sends everything the page will ever need (whole plan, all recipes and steps) in one go. It only reads the Sheet.
- `setUpTestSheet()` in the script makes "Family meal plan (TEST)" in Tom's Drive with 4 made-up dinners, dated from the day it's run.
- `#plan=demo` uses a made-up plan built into the page (`sample-data.js`), so I can build steps 2–6 without Google.
- The last plan that loaded is saved on the device and shown if Google can't be reached.
- JavaScript errors show on screen in a yellow bar (the iPad is hard to debug).

## Files
- `index.html`: page skeleton and full-screen settings
- `style.css`: colours and layout
- `data.js`: the setup link, fetching from Apps Script, saving the last plan
- `app.js`: drawing the page
- `sample-data.js`: the demo plan
- `google/Code.gs`: the Apps Script (reference copy; the real one lives in Tom's Google account)
- `google/SETUP.md`: how to set up the Google side

## Running it on the Mac
In this folder: `python3 -m http.server 8001`, then open `http://localhost:8001/#plan=demo`.

## Decisions
- Same approach as Our Week: plain HTML/CSS/JS in older-style JavaScript (`var`, `function`), flexbox not grid, dates built from numbers never parsed from text.
- Data via JSONP (a `<script>` tag) from Apps Script, as Our Week does. Proven on this iPad.
- The Apps Script address is the only secret. It lives in the Home Screen icon's link after `#plan=`. The part after `#` is never sent to any server, so GitHub never sees it, and it's never in the repo.
- The script finds columns by their header name, so a reordered column in the Sheet won't break anything. Dates can be real dates or text like 14/12/2026.
- Blank "Take out days ahead" becomes 1 in the script, so the page never has to guess.
- The test Sheet is made by a script function rather than by hand, so its dates are always current and its layout matches exactly.
- The script asks for full spreadsheet access (needed to create the test Sheet). Once the real Sheet is in use, we can delete `setUpTestSheet` and limit it to read-only.

## What Tom needs to do (step 1)
1. **Say yes to GitHub**: create a public repo `meal-display` and turn on GitHub Pages (I'll do it with you, or you can).
2. **Set up the Apps Script**: follow `google/SETUP.md` steps 1–4.
3. **On the iPad**: open `https://<github-name>.github.io/meal-display/#plan=<script address>` in Safari. Tell me what you see. If it works: Share → Add to Home Screen.

## Open questions
- **Does GitHub Pages load on iOS 10?** Answered once Tom tries it. If not, the fallback is serving the page from Apps Script too.

## What's next
Step 2: home screen (tonight's dinner, freezer box, "plan runs to", after-plan-ends), built against the demo plan.
