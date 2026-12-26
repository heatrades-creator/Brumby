# Brumby's Run

An offline pilot-theory game that installs on a phone. Plain HTML, CSS and JavaScript, with no build step and no packages. `README.md` explains how it plays and what each file does.

## Finishing work

- When the work is done and the checks below pass, always merge it to `main` and push. No pull request is needed unless the owner asks for one.
- `main` is the live site. GitHub Pages publishes it to https://heatrades-creator.github.io/Brumby/ within a few minutes, so never merge anything untested.
- If `main` has moved on, merge it into your branch and test again first. Never force-push `main`.
- After merging, check that the site published and still opens.

## Before merging

1. Run `node tools/check.js`. It must say "All good."
2. Run `python3 -m http.server`, open the game in a browser at phone size (390 wide, and 320 for small phones), and play what you changed. There should be no errors in the console.
3. If any file the app loads has changed, raise the number in `CORE` at the top of `sw.js`, or phones will keep the old version. Raise it once per merge.
4. If you added a file the app loads, add it to `FILES` in `sw.js`. If it's a script, also add it to `index.html` before `app.js`.

## Rules that are easy to break

- **Saved progress.** Never rename the `gale-ground-school-1` key or change existing question `i` or lesson `id` values, because people's progress depends on them. If you add a saved field, add it to `fresh()`, `norm()` and `merge()` in `app.js`, so old saves and progress codes still load.
- **Everything is free to play.** Never sell or limit crates, lessons or retries. Things in the hangar are only for looks.
- **Ranks use all the gold ever earned.** Spending gold must not lower a rank.
- **Review.** A question only moves up when it's due. The one exception is putting a mistake right. Don't make it possible to master a question in a day.
- **Fonts.** The font files only hold basic Latin letters and a few symbols. Arrows, ticks and emoji won't show properly, so draw them as icons in `art.js`.
- **Offline.** Don't load anything from another website.

## Reference books

Check facts in these before writing or changing a question. Don't rely on memory. `reference/README.md` lists which page covers what.

| Book | Search this | Full pages |
| --- | --- | --- |
| FAA handbook (American, what the lessons are built from) | `reference/faa-handbook.txt` | `reference/faa-handbook.pdf` |
| CASA Visual Flight Rules Guide 8.2 (Australian, for the `au` notes) | `reference/casa-vfr-guide.txt` | `casa-vfr-guide.pdf` in the private repository `heatrades-creator/Brumby---reference` |

- Search the text for one or two words, then open that page of the PDF. Both books are far too long to read whole.
- To open the CASA PDF, add the `heatrades-creator/Brumby---reference` repository to the chat first (three hyphens). The text is usually enough.
- Never put the CASA PDF or its pictures in this repository. It's public, and CASA only licenses the words.
- The app doesn't load this folder, so keep it out of `FILES` in `sw.js`.

## Writing questions

`lessons.json` has one lesson per line, and `x` holds its cards and questions. The type is in `k`:

| `k` | What it is | Main fields |
| --- | --- | --- |
| `t` | Teaching card | `t` title, `b` text |
| `q` | Pick one | `q`, `a` answer, `w` three wrong answers |
| `f` | Fill the gap | `q` with `___`, `a`, `w` |
| `b` | True or false | `q`, `a` |
| `m` | Matching pairs | `m` |
| `o` | Put in order | `q`, `n` the steps in order |
| `h` | Hands-on challenge | `g` its name in `drills.js` |

- `i` is a unique 7 character id, using 0 to 9 and a to f. `p` is the handbook page to read, `au` is an Australian note and `f` is a handbook diagram. The page a diagram is on is the third value beside its name in `packs.json`.
- Explain every `q`, `f` and `b` question, with `n` (a plain explanation) or `s` (an exact handbook quote). On an `o` question, `n` is the list of steps instead.
- Teach something before testing it. Start each lesson with a teaching card.
- Make wrong answers believable and about as long as the right one. Keep true and false about even.
- The handbook is American. Where Australian rules differ, say so. Never suggest the app is approved by the FAA or CASA, or that the practice exam is an official one.

## Style

- Australian spelling and plain, friendly words. Brumby is dry, kind and never talks down to anyone.
- Match the compact code style already in the files.
- The repository is public, so keep personal details, keys and business plans out of it.
