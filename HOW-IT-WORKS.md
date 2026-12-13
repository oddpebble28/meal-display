# How the kitchen display works, in plain English

A learning write-up: what the pieces are, what Tom did, what Claude did, and what happens every day now. (No secrets in here: the Apps Script address and Sheet ID never go in this repo.)

## The four pieces

Think of it as a restaurant:

| Piece | What it is | Restaurant version |
|---|---|---|
| **Google Sheet** "Family meal plan" | Where the plan and recipes live. Private, in your Google Drive. | The kitchen's order book |
| **Google Apps Script** "Meal display" | A small program that runs on Google's computers *as you*. It reads the Sheet and hands back just the plan. | A waiter who can go into the kitchen |
| **GitHub** (repo + Pages) | Stores the display's code, and serves it as a website. | The menu printer |
| **The iPad** | Loads the website, asks the script for the plan, draws the screen, keeps a copy. | The customer |

The important idea: **the code is public, the data is private, and the one thing connecting them is a secret address.**

## What you did, step by step

### 1. GitHub: getting the code online

- **Made a GitHub account** (`oddpebble28`). GitHub is a website for storing code.
- **Installed GitHub Desktop.** An app on your Mac that does the git work with buttons instead of typed commands.
- **Added this folder as a repository ("repo").** A repo is a folder that git keeps a history of. Every time Claude makes a **commit**, that's a named save point ("v8: tonight's dinner is bigger…"). You can see them all in GitHub Desktop's History tab, and go back to any of them.
- **Published the repo, as public.** This copied the folder and its whole history up to GitHub. Public means anyone can read the code, which is fine because there's nothing private in it.
- **Turned on GitHub Pages.** This is GitHub saying "I'll also show these files as a website", at `oddpebble28.github.io/meal-display`. Free, and always on, so your Mac doesn't need to be.
- **Set commits to use the "noreply" email.** Every commit records who made it. The public history would otherwise show your real email address; the noreply one is a stand-in GitHub gives you.

**Push origin** (the button you click after Claude commits) means "send the new save points from my Mac up to GitHub". Commits live only on your Mac until you push. GitHub Pages then rebuilds the website, usually within a minute or two.

### 2. Google Apps Script: reading the private Sheet

The problem: the Sheet is private, and the iPad isn't signed in to your Google account (and can't be). So how does the iPad read it without making the Sheet public?

The answer is a small script that runs on Google's computers, signed in as you.

- **Created the Apps Script project "Meal display"** in your Google account and pasted in the code (`google/Code.gs` in this folder is the same code).
- **Told it which Sheet to read** (first the TEST Sheet, then the real one, by putting the Sheet's ID at the top).
- **Ran `testReadPlan`** to check it could read the Sheet. The first time, Google asked you to **authorise** it: "this script wants to see your spreadsheets". That's you giving *your own script* permission to act as you. Nobody else gets that permission.
- **Deployed it as a web app**, set to "Execute as: me" and "Who has access: anyone". This gave the script its own web address. When anything visits that address, the script wakes up, reads the Sheet as you, and sends back only the plan: dates, dinners, recipes, steps. Nothing else in your Drive is reachable through it.
- **Deployed a new version** when you switched to the real Sheet. Apps Script runs a frozen snapshot of the code at the web address. Editing and saving the code doesn't change what the address does until you deploy a new version. Editing the existing deployment (as you did) keeps the *same address*. Choosing "New deployment" instead would make a *new* address, and the iPad would need it sent over again.

**Why that address is the secret:** "anyone with the link" really means anyone. Whoever has it can read your meal plan. Low harm, but it's the one key, so it never goes into the public code. Instead it goes on the end of the iPad's web address after a `#`, which browsers keep to themselves and never send to GitHub. The page reads it, then saves it on the iPad.

### 3. The iPad

- **AirDropped the full address from your Mac.** The iPad is on someone else's Apple ID, so there was no iCloud or Notes to sync it through, and typing it was error-prone. AirDrop ("Everyone") needs no sign-in.
- **Add to Home Screen.** Makes it open full screen like an app, with no Safari bars.
- **Auto-Lock: Never.** Keeps the screen on. A setting, not code.
- **One full close and reopen** to get it off an old cached copy (more on caching below). From v6 on it updates itself.

## What Claude did

Everything inside this folder: the page, the layout, the swipe strip, the cooking view, timers, the offline copy, the self-updating, the script code, testing it all at the iPad's screen size, and the commits. Claude never signed in to anything. Anything involving your accounts (GitHub, Google, deploying) you did, by design.

## What happens every day now

1. **The iPad opens the page** from GitHub Pages.
2. **It asks the Apps Script for the plan**, using the saved secret address.
3. **The script reads the Sheet** as you and sends the plan back.
4. **The iPad draws the screen and saves a copy** in its own storage (called localStorage).
5. **Every hour** it asks for the plan again (so Sheet changes show up within the hour), and checks whether there's a newer version of the display.
6. **At 3am** it reloads itself, as a fresh start each day.
7. **If Google or the Wi-Fi is down**, it keeps showing the saved copy, and after 3 hours the corner quietly says "Not updated since…".

## How a change gets to the iPad

1. Claude edits files on your Mac and bumps the **version number** (v7 → v8).
2. Claude commits (a save point on your Mac).
3. You click **Push origin**. GitHub Pages updates the website.
4. Within an hour, the iPad notices the version number has gone up and reloads itself, when nobody's mid-recipe.

**Why the version number?** Browsers keep copies of websites to load them faster (the **cache**). The old iPad held on to old copies for a long time. That's why timers didn't appear at first. Putting the version number on every file makes the iPad treat a new version as brand-new files it has to fetch.

## The one technical trick worth knowing

Browsers don't normally let a page on one website (GitHub) read data from another (Google). It's a safety rule. The usual way round it needs a modern browser. The old-browser way, which works on iOS 10, is called **JSONP**: the page loads the Apps Script's answer *as if it were a script file*, which browsers do allow, and the answer arrives wrapped in a call to a function the page has ready. Your V1 family calendar uses the same trick.

## Words worth knowing

- **Repo**: a folder with a history.
- **Commit**: a named save point in that history.
- **Push**: send save points from your Mac to GitHub.
- **GitHub Pages**: GitHub serving a repo as a website.
- **Apps Script**: small programs that run on Google's computers as you.
- **Deploy**: publish a snapshot of the script at a web address.
- **Cache**: copies the browser keeps to save time; sometimes stale.
- **localStorage**: a small storage space the iPad keeps for this page (the secret address, the last plan, running timers).

## If you ever need to…

- **Change the script code**: save it, then Deploy → Manage deployments → ✏️ → New version → Deploy. Don't use "New deployment" (that changes the address).
- **Get a new address onto the iPad**: open `https://oddpebble28.github.io/meal-display/#plan=` followed by the address in Safari on the Mac, then AirDrop it.
- **Make the iPad forget the address**: open the page with `#plan=off`.
- **See the demo plan** (no Google): `#plan=demo`.
