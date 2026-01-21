# My One Special Friend — Website Prototype

This is a simple, static multi-page website prototype for the business idea:
**a personalized learning platform where kids create a favorite character + world, and learn through games with an AI “one special friend.”**

## What this website explains
- The problem: kids are bored by schoolwork, but love their “one special” character/toy/imagined friend.
- The solution: combine both—learning content delivered inside a themed world + AI companion.
- How it works: create → play games → chat for guidance → unlock progression.
- What we’re building: character/world generator, mini-games for school topics, AI tutoring, and future voice/animation.
- Safety: age-appropriate design, privacy-by-default, guidance over giving answers.

## Pages
- `index.html` — Homepage + interactive mini-lesson demo
- `how-it-works.html` — Step-by-step product flow
- `for-kids.html` — Kid-friendly overview
- `for-parents.html` — Parent trust + safety messaging
- `about.html` — Mission + product explanation
- `cta.html` — Primary call-to-action page

## Run locally (Windows)

### Option A: VS Code Live Server (recommended)
1. Install the extension **Live Server**.
2. Right-click `index.html` → **Open with Live Server**.

### Option B: Python built-in server
If Python is installed:
```powershell
cd d:\Business_val_project\BusVal_Project
python -m http.server 5173
```
Then open:
- http://localhost:5173

## Files
- `index.html` — homepage content + demo
- `how-it-works.html`, `for-kids.html`, `for-parents.html`, `about.html`, `cta.html` — additional pages
- `styles.css` — styling
- `script.js` — site interactions + interactive learning demo logic
- `background.js` — animated storybook background (canvas)
- `assets/` — SVG logo + illustration

## Note about the waitlist form
The waitlist form supports two modes:
- **Recommended (real signups):** configure a form endpoint in `waitlist-config.js` and the site will POST signups via `fetch`.
- **Fallback:** if no endpoint is configured, the form opens the user’s email client via `mailto:`.

### Enable real signups with Formspree (no backend)
1. Create a free form at https://formspree.io/
2. Copy your form endpoint URL (it looks like `https://formspree.io/f/xxxxxx`).
3. Open `waitlist-config.js` and set `endpoint` to that URL.

After that, submissions from `index.html` and `cta.html` will be collected in Formspree.
