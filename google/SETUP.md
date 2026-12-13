# Connecting the Google Sheet: setup steps

You only do this once. It takes about 10 minutes and costs nothing. It works the same way as Our Week's calendar script.

## 1. Create the script
1. Go to **script.google.com** (signed in as you) and click **New project**.
2. Click "Untitled project" at the top and rename it **Meal display**.
3. Delete everything in the editor, then paste in the whole of `google/Code.gs` from this project.
4. Click the **cog (Project Settings)** on the left. Under **Time zone**, choose **(GMT+00:00) London**.
5. Click the **disk icon** to save.

## 2. Make the test Sheet
1. In the function menu at the top (next to **Run**), choose **setUpTestSheet**, then click **Run**.
2. Google asks you to approve access. Click **Review permissions** and choose your account.
3. You'll see **"Google hasn't verified this app"**. That's expected: it's your own script. Click **Advanced** → **Go to Meal display (unsafe)** → **Allow**.
   It asks to **see, edit, create and delete your spreadsheets**. That's because it makes the test Sheet. The part the iPad uses only reads.
4. The log at the bottom shows a link to **"Family meal plan (TEST)"**, now in your Drive. Open it if you're curious: three tabs, Plan, Recipes and Steps, with 4 made-up dinners from yesterday onwards.

## 3. Check it can read the Sheet
Choose **testReadPlan** and click **Run**. The log shows the plan as text, starting `"ok": true`.

## 4. Turn it into a web address the iPad can use
1. Click **Deploy** (top right) → **New deployment**.
2. Click the cog next to "Select type" → **Web app**.
3. Description: `Meal display`. **Execute as: Me**. **Who has access: Anyone**.
   ("Anyone" means the iPad can read it without signing in. Only someone with the exact long address can, and they'd only see meal plans and recipes.)
4. Click **Deploy**, then copy the **Web app URL**. It looks like
   `https://script.google.com/macros/s/AKfy...long.../exec`

**Keep this address private.** Don't paste it into any file in this project: the GitHub repo is public.

## 5. Give the address to the display
On the iPad, the Home Screen app has its own storage, separate from Safari's. So the address has to be part of the Home Screen icon itself:

1. In **Safari**, open the display with the address added after `#plan=`:
   ```
   https://<your-github-name>.github.io/meal-display/#plan=https://script.google.com/macros/s/AKfy...long.../exec
   ```
   The part after `#` is never sent to GitHub. It stays on the iPad.
2. Check the page shows tonight's test dinner and, bottom right, **"Loaded from Google at …"**.
3. Tap **Share → Add to Home Screen**. The icon now carries the address every time it opens.

Typing the long address on the iPad is fiddly. Easier: put the full link in an Apple Note on your Mac and open it on the iPad.

## Later: switching to the real Sheet
When "Family meal plan" exists, open it, copy the long ID from its address (between `/d/` and `/edit`), and paste it into `SHEET_ID` near the top of the script **in Apps Script only**. Then make a new version of the deployment (below). The web address stays the same, so the iPad needs nothing.

## If something goes wrong
- **You change the script:** **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. The address stays the same.
- **The address leaks:** Deploy → Manage deployments → **Archive** it, make a new deployment, and redo step 5.
- **To disconnect a device:** delete its Home Screen icon, or open the display with `#plan=off`.
- **Test without Google:** open the display with `#plan=demo` to use a made-up plan built into the page.
