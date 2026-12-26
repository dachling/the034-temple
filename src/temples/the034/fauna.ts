import type { FaunaGroup } from '../../engine/fauna';

// The temple's wider living world (LW-08): 122 small animals of 10 kinds, each placed where it
// belongs. The named cats and puppies (pets.ts) and the legend animal pairs are separate.
//   where: 'roofs'  perch on the temple roofs (found from the roof tiles themselves)
//          'trees'  perch in the specimen trees' crowns (bare winter trees are skipped)
//          'ground' walk, peck or graze inside a circle
//          'shore'  stand or crawl at the edge of a round pond (radius r = the pond's radius)
//          'water'  over (dragonflies) or in (koi) a pond: round (r) or a rectangular pool (w x d)
//          'sky'    circle overhead
export const FAUNA_GROUPS: FaunaGroup[] = [
  // birds in trees and on roofs, pecking in the courtyards, swallows overhead
  { sp: 'sparrow', n: 12, where: 'trees' },
  { sp: 'sparrow', n: 6, where: 'roofs' },
  { sp: 'sparrow', n: 6, where: 'ground', at: [-9, 22], r: 3.5 },
  { sp: 'dove', n: 8, where: 'roofs' },
  { sp: 'dove', n: 6, where: 'ground', at: [8, 40], r: 4 },
  { sp: 'swallow', n: 12, where: 'sky', at: [0, 0], r: 70, y: 22 },
  // by the Lotus Pond: egrets wading, tortoises on the bank, dragonflies over the water
  { sp: 'egret', n: 6, where: 'shore', at: [-62, 30], r: 11, water: -0.25 },
  { sp: 'tortoise', n: 8, where: 'shore', at: [-62, 30], r: 11, water: -0.25 },
  { sp: 'dragonfly', n: 6, where: 'water', at: [-62, 30], r: 10, water: -0.25 },
  // koi in the two lotus pools beside the Main Buddha Hall (the Lotus Pond has its own feeding koi)
  { sp: 'koi', n: 5, where: 'water', at: [-20.5, -38], w: 4, d: 7, water: 0.36 },
  { sp: 'koi', n: 5, where: 'water', at: [20.5, -38], w: 4, d: 7, water: 0.36 },
  { sp: 'dragonfly', n: 2, where: 'water', at: [-20.5, -38], w: 4, d: 7, water: 0.36 },
  { sp: 'dragonfly', n: 2, where: 'water', at: [20.5, -38], w: 4, d: 7, water: 0.36 },
  // butterflies in the gardens
  { sp: 'butterfly', n: 6, where: 'ground', at: [-52, 36], r: 8 },
  { sp: 'butterfly', n: 6, where: 'ground', at: [-27, 47], r: 8 },
  { sp: 'butterfly', n: 6, where: 'ground', at: [0, -17], r: 7 },
  { sp: 'butterfly', n: 6, where: 'ground', at: [-10, 89], r: 8 },
  // squirrels under the specimen trees
  { sp: 'squirrel', n: 2, where: 'ground', at: [-19, 8], r: 3 },
  { sp: 'squirrel', n: 2, where: 'ground', at: [19, 8], r: 3 },
  { sp: 'squirrel', n: 2, where: 'ground', at: [-36, 18], r: 4 },
  { sp: 'squirrel', n: 2, where: 'ground', at: [-22, -46], r: 3 },
  // a small herd of deer in the meadow outside the east wall (north-east of the visitor's own garden, clear of its walls)
  { sp: 'deer', n: 6, where: 'ground', at: [91, 33], r: 7 },
];
