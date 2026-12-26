# Written content (Tasks 4, 13 and 15)

Source files for the 365-day wisdom calendar and the fifty-three pilgrimage chapters.
`scripts/build-content.mjs` checks them and writes one file per language to `public/content/`.

All wisdom lines are original: never attribute a line to the Buddha, a sutra or a historical person.
The `en` text is the master. The other five languages still need a native reader's review.

## wisdom/part-N.json: an array of
{ "day": 1, "art": "lotus", "med": 3,
  "en": { "t": "Gratitude", "w": "...", "x": "...", "q": "...", "k": "..." },
  "zh-Hans": {...}, "zh-Hant": {...}, "ms": {...}, "ko": {...}, "ja": {...} }

t theme (1-4 words) · w the short wisdom line (max about 20 words) · x brief explanation (1-2 plain sentences)
q one reflection question · k one small practical act of kindness (free, safe, needs no proof)
art: lotus bodhi bamboo moon lantern bridge mountain tea koi bell stones rain sunrise boat path bird plum
     candle cloud pagoda stars river maple incense orchid butterfly
med: suggested meditation minutes, 3, 5 or 10

## pilgrim/part-N.json: an array of
{ "n": 1, "id": "manjushri", "sanskrit": "...", "zhName": "文殊師利菩薩",
  "ref": "T279, fascicle 62", "sources": ["https://..."], "scene": "forest", "figure": "bodhisattva", "tint": "#c9a24a",
  "en": { "name": "...", "place": "...", "story": "...", "gate": "...", "explain": "...", "q": "..." }, ...five more languages }
scene: sea mountain city palace forest garden night river temple market sky tower
figure: monk nun layman laywoman boy girl king brahmin merchant goddess bodhisattva ascetic couple
