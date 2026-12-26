# Reference books

The two books the game is checked against. The app doesn't load anything in this folder.

| Book | Rules | Search the words | See the pages |
| --- | --- | --- | --- |
| *Pilot's Handbook of Aeronautical Knowledge*, FAA-H-8083-25C (2023) | American | [faa-handbook.txt](faa-handbook.txt) | [faa-handbook.pdf](faa-handbook.pdf), 461 pages |
| CASA *Visual Flight Rules Guide*, version 8.2 (2025) | Australian | [casa-vfr-guide.txt](casa-vfr-guide.txt) | `casa-vfr-guide.pdf`, 560 pages, in the private repository `heatrades-creator/Brumby---reference` |

CASA's licence covers the guide's words but not its photos and diagrams, so its PDF must stay out of this public repository. If you can't open the private one, get the guide from [CASA](https://www.casa.gov.au/visual-flight-rules-guide). The site may have a newer version.

## Finding something

Search the `.txt` file, then check the same page of the PDF if a table, a diagram or an exact number matters. Search for one or two words, because sentences run over several lines. Every page starts with a line like this:

```
=== page 14-25 (PDF page 344) ===
```

- In the handbook, `14-25` is chapter 14, page 25. It's the same number as `p` in `lessons.json`. Its text was read from pictures by computer, so it has slips, most of all in tables.
- In the CASA guide, the printed page is always 12 less than the PDF page. In its tables, a label can end up a line away from its row.
- The handbook PDF was rebuilt from the pages in `book-*.bin`. It has no cover, contents, glossary or index. The glossary is in `glossary.json`.

## Handbook chapters

| Chapter | PDF pages | Chapter | PDF pages |
| --- | --- | --- | --- |
| 1 Introduction to Flying | 1-24 | 11 Aircraft Performance | 242-269 |
| 2 Aeronautical Decision-Making | 25-56 | 12 Weather Theory | 270-295 |
| 3 Aircraft Construction | 57-72 | 13 Aviation Weather Services | 296-319 |
| 4 Principles of Flight | 73-82 | 14 Airport Operations | 320-360 |
| 5 Aerodynamics of Flight | 83-133 | 15 Airspace | 361-372 |
| 6 Flight Controls | 134-145 | 16 Navigation | 373-407 |
| 7 Aircraft Systems | 146-187 | 17 Aeromedical Factors | 408-437 |
| 8 Flight Instruments | 188-215 | A Aircraft performance data | 438-445 |
| 9 Flight Manuals and Other Documents | 216-229 | B Acronyms and abbreviations | 446-457 |
| 10 Weight and Balance | 230-241 | C Airport signs and markings | 458-461 |

## Where the Australian rules are

These are the page numbers printed in the CASA guide.

| Topic | Page | Topic | Page |
| --- | --- | --- | --- |
| Medicals | 011 | Flight plans, SARTIME, flight notes | 169-171 |
| Documents to carry | 020 | Visibility and distance from cloud | 205-206 |
| Alcohol and being fit to fly | 024-025 | Altimeter check | 216 |
| Right of way | 054-055 | Cruising levels | 217 |
| Density altitude | 092-093 | Airspace classes | 220, 224 |
| Fuel reserves | 098 | Prohibited, restricted and danger areas | 225 |
| Avgas weight | 105 | Transponder codes | 232 |
| Charts | 117-118 | Circuits | 243 |
| ATIS | 193-195 | Radio at places with no tower | 358-365 |
| Phonetic alphabet, numbers, standard words | 351-356 | Radio at places with a tower | 372-383 |
| What to read back | 378-379 | Taxi, take-off and landing calls | 402-413 |
| Radio failure | 380-381 | Flight following | 414-415 |
| Traffic information | 393 | Mayday and Pan-pan | 421-422 |
| Forecasts and METARs | 123-144 | Light signals | 468 |

## What has been checked

On 26 December 2026, the Australian notes in `lessons.json` (the `au` fields) were checked against version 8.2 and corrected.

The guide doesn't cover these, so they still need a flying instructor to confirm them: the compass turning rules, wind direction around highs and lows, magnetic variation around Bendigo, and schools asking for longer than 8 hours after alcohol.
