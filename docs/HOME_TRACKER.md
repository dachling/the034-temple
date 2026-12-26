# 灵山心灵家园: feature table and task tracker

Branch `lingshan-home`. Nothing here is live until the owner approves publishing. Rule 1 of the brief applies: keep what
works, build only what is missing.

## Feature table (audit of the code at 0bdb8b1, 2026-12-26)

| Task | Feature | Already exists | Missing parts | Action taken |
|---|---|---|---|---|
| 1 | Arrival | Entry form (name, robe, language), loading bar | Live flight, three buttons, welcome home | Built; the form is unchanged and opens from Explore Temple |
| 2 | Personal garden | One plot, six plants, daily watering in the Field of Merit | Own garden, catalogue, placing, growth by date, decorations | Built (own garden, catalogue, placing, growth by date) |
| 3 | Companion | 3 cats and 3 puppies that follow, pat, bond | Rabbit, white kitten, free name, Play/Feed/Follow/Stay, behaviours, obstacle avoidance | Built (rabbit, white kitten, free name, Play/Feed/Follow/Stay) |
| 4 | Wisdom calendar | Nothing daily (fortune verses only) | All | Built (365 entries) |
| 5 | Year's journey | Passport with 63 seals | Days visited, stories, sessions, milestones | Built (days, stories, milestones) |
| 6 | Virtual guide | Ask a Monk, prepared answers | Guide in the Guest Hall with five choices and links | Built (rule-based: the owner decided "no AI for now") |
| 7 | Find Some Peace | The six places and their activities | The selector | Built |
| 8 | Day, night, seasons | Time of day, weather, seasons, stars, moon, leaves, fauna | Gaps to be checked one by one | Built (gaps closed) |
| 9 | Bell and drum rituals | Bell and drum actions | Daily offer, framing, fade, question, off switch | Built |
| 10 | Family sanctuary | Private family rooms, 24 hours, in memory | Persistence, permissions, shared garden, memories | Built (saved rooms, permissions, shared garden, memories) |
| 11 | Future letters | Private journal | Letters with an opening date | Built (letters with an opening date) |
| 12 | Photographs | Keepsake cards | Camera, album, memory book | Built (camera, album, memory book) |
| 13 | 53 chapters | Sudhana's shrine and one story | Chapters | Built (53 chapters) |
| 14 | Lamps | Lamps Together, per room and day | Dedication, lamp placed, site-wide count | Built (dedication, lamp placed, site-wide count) |
| 15 | Daily kindness | Nothing | All, joined to the wisdom calendar | Built (joined to the wisdom calendar) |
| 16 | 3D start-up failure | Error screen with light graphics and 2D links | Hang and lost-graphics cases, three buttons | Built |
| 17 | 2D interactions | Candle, incense, bell, fortune, meditation, offerings | Koi, garden, tea, pagoda, arhats, drum, guide, journal, lamps | Built (koi, garden, tea, pagoda, arhats, drum, guide, journal, lamps) |
| 18 | Privacy page | Complete except operator and contact | Operator name, contact email | Needs the owner's facts |

## Task 16: root cause

The 3D view could fail to start in three ways, and only the first reached the failure screen before:
1. the browser refuses a 3D canvas (no graphics chip, blocked driver, software rendering off): an error is thrown;
2. the graphics driver drops the canvas half-way: the shader compile then never answers, so the bar stood still for ever;
3. a canvas that was refused or lost once can never be used again, so "try again" on the same page always failed.
All three are now caught, a stalled start is given up after 90 seconds without progress, and each retry gets a new canvas.
