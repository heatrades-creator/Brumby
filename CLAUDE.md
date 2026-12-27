# Brumby's Run

An offline pilot-theory game that installs on a phone. Plain HTML, CSS and JavaScript, with no build step and no packages. `README.md` explains how it plays and what each file does.

## Finishing work

- When the work is done and the checks below pass, always merge it to `main` and push. No pull request is needed unless the owner asks for one.
- `main` is the live site. GitHub Pages publishes it to https://heatrades-creator.github.io/Brumby/ within a few minutes, so never merge anything untested.
- If `main` has moved on, merge it into your branch and test again first. Never force-push `main`.
- After merging, check that the site published and still opens. GitHub does this too: open **Actions**, then **Check the game**. Its **live** job goes green once every file on the live site matches.

## Before merging

1. Run `node tools/check.js`. It must say "All good."
2. Run `node tools/play.js shots`. (While you're working, `node tools/play.js shots radio` runs only the checks with "radio" in their name.) It plays the game at 390 and 320 wide and tries what has gone wrong before. It must say "All good." Then look at the pictures in `shots` and play what you changed yourself.
3. Run `node tools/stamp.js` last, after every change. It raises the version number once per merge, in `app.js` and `sw.js`, and writes a fingerprint of each file. Without it phones keep the old version. Never edit the number or `SUMS` by hand. `check.js` tells you if you forgot.
4. If you added a file the app loads, add it to `FILES` in `sw.js`. If it's a script, also add it to `index.html` before `app.js`.
5. When you fix a fault, add a check for it to `tools/play.js` or `tools/check.js`, so it can't come back.

## Rules that are easy to break

- **Saved progress.** Never rename the `gale-ground-school-1` key or change existing question `i` or lesson `id` values, because people's progress depends on them. If you add a saved field, add it to `fresh()`, `norm()` and `merge()` in `app.js`, so old saves and progress codes still load.
- **Everything is free to play.** Never sell or limit crates, lessons or retries. Paint, outfits and things for the hangar are only for looks. Planes and parts change side trips and nothing else, so they never touch a question, a lesson or a rank.
- **Ranks use all the gold ever earned.** Spending gold must not lower a rank.
- **Review.** A question only moves up when it's due. The one exception is putting a mistake right. Don't make it possible to master a question in a day.
- **Fonts.** The font files only hold basic Latin letters and a few symbols. Arrows, ticks and emoji won't show properly, so draw them as icons in `art.js`.
- **Offline.** Don't load anything from another website.
- **The version shows on the opening screen,** top right, so a screenshot says what's on a phone. It also says `getting 17` while a new one downloads, and `17 failed` if it didn't finish. Keep it there, and keep it going up with every change people can see. When the owner sends a screenshot, read it first.
- **GitHub marks every file as new each time it publishes,** changed or not, and can hand out an old copy for a while. So `sw.js` goes by the fingerprints in `SUMS`, copies what the phone already has, and only downloads the rest. The pretend site in `play.js` does the same as GitHub, so keep it that way.
- **Updates arrive whole.** `sw.js` never swaps one saved file for a newer one. The files only work as a set, and half an update stops the game opening in flight mode. Versions 1 to 7 did swap them, and phones still on one can end up with an old page running new code. `MEND` at the top of `app.js` and the reload in `sw.js`'s `activate` repair those, so leave both in, and keep `MEND` free of anything from the page or the other files. The short script at the top of `index.html` starts the app again if a new version takes over while it's still opening, or once if a file won't load. Keep it above every other file. `swap()` in `app.js` is there because a phone can have a new version ready and not use it.
- **Reminders stay kind and stay on the phone.** One a day at most, never in quiet hours, never on a day they've flown, and they fade out if someone stops playing. There's no server. `app.js` leaves a note in the `brumby-bell` cache and `sw.js` reads it, so never delete that cache in an update.
- **Say what a phone really does.** Android picks when a reminder comes, and iPhones can't do them at all. Don't promise a time.
- **Two windows share one save.** The installed app and a browser tab can both be open. Save with `save()`, never straight to `localStorage`, or one wipes out the other.
- **Say when something fails.** Don't swallow an error. Pass it to `note()`, or `oops()` if someone's waiting on it. Never tell people something is saved when it might not be.
- **Reports are public.** A problem report can be posted on GitHub, so it never includes progress or anything about the person.

## Reference books

Check facts in these before writing or changing a question. Don't rely on memory. `reference/README.md` lists which page covers what.

| Book | Search this | Full pages |
| --- | --- | --- |
| FAA handbook (American, what the lessons are built from) | `reference/faa-handbook.txt` | `reference/faa-handbook.pdf` |
| CASA Visual Flight Rules Guide 8.2 (Australian, for the `au` notes) | `reference/casa-vfr-guide.txt` | `casa-vfr-guide.pdf` in the private repository `heatrades-creator/Brumby---reference` |

- Search the text for one or two words, then open that page of the PDF. Both books are far too long to read whole.
- To open the CASA PDF, add the `heatrades-creator/Brumby---reference` repository to the chat first (three hyphens). The text is usually enough.
- Never put the CASA PDF or its pictures in this repository. It's public, and CASA only licenses the words.
- The app doesn't load this folder or `planes-src`, so keep them out of `FILES` in `sw.js`.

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

## The radio

`radio.js` has every call, `tower.js` is the screen, and `radio.bin` is the sound. Dot is the controller: silver bob, red glasses, tea. She's dry and kind, like Brumby, and she never shames anyone.

- **Every spoken line needs a recording.** After changing what anyone says in `radio.js`, run `tools/voice.py` (the top of the file says how). It only records what's new. `check.js` says if one's missing.
- **Nothing on the radio can be heard by Claude.** The tool checks each line with a speech recogniser, which can't judge how it sounds. Ask the owner to listen to anything new.
- **Check calls in chapter 5 of the CASA guide** and put the page in `p`. It covers Australian calls. Don't copy American ones.
- **Critical (`c:1`) is for what would matter in the air**, like runways, holding points, clearances, levels and codes. Everything else is a small slip.
- **Tapping must always work.** Talking depends on the phone and usually a signal. Never ask for the microphone before explaining why, or without a tap, and never keep what's heard.
- **Text only means silent.** With `set.txt` on, nothing plays and the microphone is never touched, so use `loud()` and the radio's own `snd()`. 1 is tapping and 2 is typing. Keep the words on screen making sense with and without sound.
- **Never rename a flight** (`strip`, `dep`, `arr`, `ff`, `del`, `ifr`, `sos`). People's stars are saved under those names.

## The capitals

`capitals.json` has one capital per line: city, country, latitude, longitude, a note and a time zone. The names people look for first are at the top, and win when two won't both fit.

- **Never rename a city** once it's live. Passport stamps are saved under its name. `check.js` says if one's gone.
- It covers the 193 countries in the UN, with Kosovo, Palestine, Taiwan and Vatican City. A country with more than one capital has them all, each with a note saying why.
- **Every city has a note,** one or two short lines worth knowing. Something about flying is best. Look up every fact, and pick ones that won't go out of date. Keep it to 85 letters, so it fits on two lines on most phones. If a country has more than one capital, or the capital is odd in some way, that's what the note is for.
- **Capitals change, so look them up** before editing. Indonesia's stays Jakarta until its president signs the decree for Nusantara.
- Where a capital's disputed, the note says so plainly and doesn't take a side.
- Every name has to show once you zoom right in on it. `play.js` tries all of them.

## Side trips and planes

`fleet.js` has the planes and the sums, `models.js` draws them and `trips.js` has the screens. `rockets.js` has the drawings of the rockets.

- **Never rename a plane's id or a part's letter.** They're saved as `air:id` and `fit:id.letter`. You can add planes anywhere in the list, but the furthest one someone owns is the one they fly.
- **Real planes, real figures.** Look up every figure, good point, bad point and fact before adding or changing one, and never guess. The top of `fleet.js` says what each number means. Say plainly in the app what's made up, which is what the parts add.
- **`specs.json` has the full table and the history,** one plane per line, in the same order as `fleet.js`. Speed, range, load and ceiling live in `fleet.js` and are never repeated there. `of` says which version the figures are for. `s` is seats, `z` is length, span, height and wing area in metres, `w` is empty and maximum weight in kg, `fu` is litres of fuel (a 1 after it means usable), or `fk` is kg if that's how it's published. `e`, `p` and `pr` are engine, power and propeller. `vt`, `vs` and `cl` are top speed, stall and climb. `to` and `ld` are metres of runway: `r` is the ground run, `o` is over 15 metres and `f` is the full length she needs. `n` is how many were built and `h` is her history.
- **Leave a figure out if the sources don't agree.** Use 0 for a size or an empty weight, and drop the others. The app doesn't show the row, and says why. Write history in your own words, never copied.
- **Dragging turns the side facing you.** Swipe right and she goes right. `play.js` checks it.
- **Loot shows before you go.** People choose a trip for its part, so what a city has must never change by chance. It comes from the city's name and the plane's id.
- **The plane is where she landed.** `sky.c` in the save says where, and the globe has to show her there, on Learn as well as the big one. Until the first side trip she's on the run. After that, a little crate marks how far the run has got.
- **Nobody flies further than one tank.** `plan()` in `fleet.js` finds the hops, `quote()` prices one, and a trip is only ever one hop. Never let anyone set off for somewhere out of range. Trips saved before this rule can be longer, and still land.
- **`fields.json` is the fuel stops,** one per line: name, country, latitude, longitude, time zone. They're real airfields, there because capitals are too far apart for small planes. No part, no stamp and nothing to find. Never rename one, because people are parked there. They only show for planes that go less than 1,500 nautical miles, or on the way to the city you've tapped.
- **Nobody's ever stuck.** If a plane can't fly to every part she needs from where she is, `boat()` finds her a ship. `check.js` tries every plane at every place.
- **Gold is counted, never spent,** to fly. Most planes take 5 to 9 legs of lessons to fit out from Coober Pedy, and the two with the shortest legs take about 12. `check.js` fits out all of them and says if one's too quick or too slow.
- **Landing teaches.** The globe never shows a name before they've found the city, a wrong go says which way to go, and nobody's ever stuck.
- **They have to look like the real plane.** People learn from them, so check photos for the wing, tail, engines, wheels and number of blades. If a shape isn't quite hers, `SHAPE` in `fleet.js` says so in the app.
- **A new plane needs a model,** with the same id. `planes-src/README.md` says how. It makes `planes/ID.bin`, her side view in `sides.bin` and the view from above in `tops.bin`. They all go together, so never change one by hand. Look at her in the hangar at both sizes.
- **Credit every model** in `LICENSES.txt`, and only use ones whose licence allows it. Most are GPL, so anything made from them is too. Never copy one into the rest of the app.
- **Keep `planes/` out of `FILES`.** All 41 are 12 MB, so a phone only fetches the ones it's earned, and `models.js` keeps them in the `brumby-plane-1` cache. Never delete that cache in an update.
- **The side view always works.** It's in the app from the start, and 3D goes on top once it's ready. If 3D can't start or a model doesn't download, she's still there side on and it says why. `three.min.js` only loads when 3D is about to show.
- Rockets are in `SPACE`. They're only to look at for now, and say so.

## When to leave

`when.js` has the sums: clocks, the sun, last light and the questions. `trips.js` has the screens (look for "when to leave") and `globe.js` draws the night and the hour lines.

- **New players see none of it.** It turns up after the lesson on time (`cb0c8cd`), or one go at the `clocks` challenge. It only asks on a hop to a capital, in a plane with a piston engine. Fuel stops, jets and ships never ask.
- **One thing at a time.** It asks one question a trip at most, and it gets harder with practice: slide the clock, hop the lines, down to Zulu and back, then on your own. `mv.when` in the save counts them. Anything new like this, such as weight or wind, should turn up the same way and share the same trip, never pile on top.
- **Nobody's ever stuck.** If no time works, or they all do, she just goes. A wrong answer says why and lets them try again. `check.js` tries every hop a small plane can make, in three seasons.
- **Last light is when the sun's 6 degrees below the horizon,** not sunset (CASA guide, page 112). `check.js` tests it against the guide's own example. Hills and cloud make it dark sooner, and Brumby says so when it's close.
- **Every place needs a real time zone name,** like `Asia/Dili`. The phone looks up the clocks, daylight saving and all, so never write an offset by hand. Use the older name if there are two, because old phones don't know the new one.

## How heavy

`load.js` has the sums: fuel, weight, runways and the questions. `trips.js` has the screens (look for "how heavy").

- **New players see none of it.** It turns up after the last lesson on weight (`5c60ec8`), or one go at the `fuel` challenge, and only on a hop to a capital. `mv.heavy` in the save counts them. It shares the trip with when to leave: `snag()` picks the one they've done least, and never both.
- **Too little or too much.** She needs enough to get there with the spare still in the tanks, and has to be light enough to go. Small planes run out of weight, so they get the scales. Big jets can run out of runway first, so they get that.
- **The picture tells it first.** She's parked on scales with a dial: green and a tick is light enough, red and a cross is too heavy, and the red end of the bar is the same limit. On a short runway she clears the fence or smashes it. The words only back that up, so never add a coloured line or a shape people would have to ask about. `allClear()` in `play.js` checks the dial and the fence say the same as the numbers.
- **The load's never by chance.** It comes from the two cities and the plane, and it's picked so full tanks are too heavy but there's always a gap to aim for. If there isn't one, or a figure's missing, she just goes. `check.js` tries every plane, bare and fitted out.
- **The spare is CASA's final reserve** (guide, page 98): 30 minutes for a small plane by day, and more for big ones. Check it there before changing it.
- **Look up every runway,** in the country's own airport guide if you can. Leave a city out if the sources don't agree. Then the runway just never comes into it.
- **What she burns is worked out** from her tanks and range, so it's close, not exact. The hangar says so.
- **Keep the numbers on screen.** A wrong answer takes the question's place, so anything they need for the sum has to be in the tiles, the bar or the answer itself.

## Which way

`wind.js` has the sums: the wind, how far to turn and the questions. `trips.js` has the screens (look for "which way"), and `flat()` in `globe.js` draws the map.

- **New players see none of it.** It turns up after the lesson on wind (`1073801`), or one go at the `crab` challenge, and only on a hop to a capital of 40 to 1,500 nautical miles. The three fastest planes never ask, because no wind bothers them. `mv.way` in the save counts them. `snag()` still picks one question a trip, the one they've done least.
- **The map's turned so the way there is straight up.** Left on the slider is left on the map and left out of her window. Keep it that way.
- **The picture tells it first.** The dotted line is the way there. The solid one is where she'd really go, and it swings as she turns: onto the flag with a tick, or past it with a cross and how many miles off. A wrong answer moves her too, so people see what it would do. `mapClear()` in `play.js` checks the line, the nose and the marks say the same as the numbers.
- **The map's real,** so the coast has to be where it really is. `play.js` compares it with `world.json`.
- **The wind's never by chance.** It comes from the two cities, the plane and how many they've done, and it's always worth 5 to 14 degrees. It never stops her getting there on one tank. `check.js` tries every plane.
- **The sums are the wind triangle** (handbook, pages 16-13 to 16-15), and `check.js` tests them against the handbook's own example. The one people do in their heads is a mile off in 60 is about one degree. That isn't in either book, so don't say CASA or the FAA teaches it. `check.js` makes sure it always gets her there.
- **Headings are true.** Magnetic north is left out, and the hangar says so.

## Style

- Australian spelling and plain, friendly words. Brumby is dry, kind and never talks down to anyone.
- Match the compact code style already in the files.
- The repository is public, so keep personal details, keys and business plans out of it.
