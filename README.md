# Brumby's Run

Learn pilot theory by flying valuable cargo around the globe with Brumby, a bush pilot with a mullet and a gum leaf.

125 short lessons, 746 exercises and 881 glossary terms, built from the FAA *Pilot's Handbook of Aeronautical Knowledge* (FAA-H-8083-25C). It installs on a phone like an app and works without internet.

![Your route around the globe](screenshot-1.png)

## Put it on your phone

1. In this repository, open **Settings**, then **Pages**. Under **Branch** choose `main` and `/ (root)`, then **Save**. This only needs doing once.
2. Wait a few minutes, then open `https://heatrades-creator.github.io/Brumby/` in Chrome on your phone.
3. Tap **Install app** on the first screen. If it isn't there, tap the three dots, scroll down and tap **Install and create shortcut** (or **Add to Home screen**), then **Install**. On an iPhone, use Safari: **Share**, then **Add to Home Screen**.

Once installed, the app saves every lesson and handbook page by itself on Wi-Fi (about 41 MB). The home screen says **Ready for flight mode** when it's done.

After changing any file, raise the number in `CORE` at the top of `sw.js` so phones pick up the new version.

## Your progress

Progress is stored on the phone, not on GitHub. Under **Me**, **Copy my progress code** makes a backup you can load on another phone. Clearing Chrome's data for the site clears your progress.

## Study notes

The handbook is American. The units on history, weather services, airports and airspace follow US rules and are labelled in the app, with Australian notes where they matter. For Australian rules use CASA's Visual Flight Rules Guide and your instructor. This app isn't made or approved by the FAA or CASA, and it isn't for flight planning.

## What each file does

| File | What it is |
| --- | --- |
| `index.html` | The page and its styles |
| `app.js` | Lessons, game rules, review and progress |
| `art.js` | Brumby, the cargo and the icons |
| `globe.js`, `world.json` | The spinning globe and its map |
| `lessons.json` | Every lesson and question, one lesson per line |
| `glossary.json` | Glossary terms |
| `book-*.bin`, `pics-*.bin`, `packs.json` | Handbook pages and diagrams, one file per chapter |
| `sw.js`, `app.webmanifest`, `icon-*.png` | Installing and offline use |

To try it on a computer, run `python3 -m http.server` in this folder and open `http://localhost:8000`. No build step.

If you change a file, upload it again. Phones show the new version the second time the app is opened.

## Credits

See [LICENSES.txt](LICENSES.txt). Game rules adapted from [LearnPlay](https://github.com/fxrg/LearnPlay) (MIT).
