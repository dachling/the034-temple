import type { StructureDef, TempleConfig, ZoneDef } from '../../engine/types';
import { SCRIPTURES } from './scriptures';
import { HIDDEN } from './hidden';
import { HALL_STRUCTURES, HALL_TREE_EXCLUDE, HALL_WALL_GAPS, HALL_ZONES } from './halls';
import { GARDEN_LEVEL, GARDEN_STRUCTURES, GARDEN_TREE_CLEAR, GARDEN_TREE_EXCLUDE, GARDEN_ZONE } from './garden';

// Layout: the visitor arrives from the south (+z) and walks north (-z) along the
// central axis: gate -> lantern garden -> incense courtyard (bell tower & pagoda)
// -> Great Compassion Hall (Thousand-Armed Guanyin) -> reflection courtyard -> Main Buddha Hall (the three
// Buddhas) -> monastery quarters.
// Six legend corners around the grounds tell stories of Guanyin.
const PI = Math.PI;

const structures: StructureDef[] = [
  // ground paths
  { type: 'path', pos: [0, 0], params: { points: [[0, 106], [0, 12]], width: 4 } },
  { type: 'path', pos: [0, 0], params: { points: [[-28, 16], [28, 16]], width: 3 } },
  { type: 'path', pos: [0, 0], params: { points: [[-28, 16], [-24, 3]], width: 2.6 } },
  { type: 'path', pos: [0, 0], params: { points: [[28, 16], [24, 3]], width: 2.6 } },
  { type: 'path', pos: [0, 0], params: { points: [[-15, 12], [-15, -48], [15, -48], [15, 12]], width: 2.6 } },
  { type: 'path', pos: [0, 0], params: { points: [[-15, -32], [-24, -32]], width: 2.4 } },
  { type: 'path', pos: [0, 0], params: { points: [[15, -32], [24, -32]], width: 2.4 } },
  { type: 'path', pos: [0, 0], params: { points: [[-45, 30], [-52, 24], [-58, 18]], width: 2.4 } },
  { type: 'path', pos: [0, 0], params: { points: [[45, 30], [64, 30], [64, 4]], width: 2.2 } },
  { type: 'path', pos: [0, 0], params: { points: [[-15, -48], [-40, -58], [-55, -56]], width: 2.2 } },
  // perimeter wall with openings (gate, west to the pond, east to bamboo, north-east to the mountain trail, north-west to the waterfall)
  { type: 'wall', pos: [0, 0], params: { points: [[-45, 62], [-45, -68], [45, -68], [45, 62], [-45, 62]], gaps: [[0, 62, 7], [-45, 30, 4], [45, 30, 4], [45, -45, 4], [-38, -68, 5], ...HALL_WALL_GAPS] } },
  { type: 'gate', pos: [0, 62], params: { w: 10, h: 6, plaque: '灵山寺' } },
  { type: 'gate', pos: [0, 84], params: { w: 7, h: 5, plaque: '一心' } },
  // stone guardian lions (石狮) on plinths outside the Mountain Gate: male with the ball on the visitor's right
  { type: 'guardianLions', pos: [0, 65.6], params: { gap: 14, id: 'lionsGate' } },
  // lantern garden & wishing tree
  { type: 'lanternString', pos: [0, 0], params: { points: [[-4, 57], [-4, 47], [-4, 37]] } },
  { type: 'lanternString', pos: [0, 0], params: { points: [[4, 57], [4, 47], [4, 37]] } },
  { type: 'lanternString', pos: [0, 0], params: { points: [[-38, 56], [-27, 56], [-16, 56]] } },
  { type: 'lanternString', pos: [0, 0], params: { points: [[-38, 38], [-27, 38], [-16, 38]] } },
  { type: 'wishTree', pos: [-27, 47], params: { id: 'wishTree' } },
  { type: 'bench', pos: [-20, 44], rot: PI / 2 },
  { type: 'bench', pos: [-34, 44], rot: PI / 2 },
  // incense courtyard
  { type: 'incenseBurner', pos: [0, 28], params: { id: 'burner' } },
  { type: 'bellTower', pos: [-22, 30], params: { id: 'bell' } },
  { type: 'pagoda', pos: [22, 30], params: { tiers: 7 } },
  { type: 'stoneLantern', pos: [-6, 44] }, { type: 'stoneLantern', pos: [6, 44] },
  { type: 'stoneLantern', pos: [-6, 18] }, { type: 'stoneLantern', pos: [6, 18] },
  // Great Compassion Hall: Thousand-Armed, Thousand-Eyed Guanyin with the Golden Boy (Sudhana) and Jade Girl (Longnü)
  { type: 'hall', pos: [0, 0], params: { w: 22, d: 16, h: 5.8, double: true, plaque: '大悲殿', look: { color: 0xffe4cc, intensity: 10, fill: 0.45, range: 18 } } },
  { type: 'thousandArmGuanyin', pos: [0, -4.8], params: { y: 0.6, scale: 0.9, id: 'thousandArm' } },
  { type: 'attendant', pos: [-4.4, -1.8], scale: 1.3, params: { y: 0.6, kind: 'sudhana', id: 'goldenBoy' } },
  { type: 'attendant', pos: [4.4, -1.8], scale: 1.3, params: { y: 0.6, kind: 'longnu', id: 'jadeGirl' } },
  { type: 'altar', pos: [0, -1.0], params: { y: 0.6, w: 5.5, id: 'mainAltar' } },
  // Guanyin Hall (west), Meditation Hall (east)
  { type: 'hall', pos: [-32, 0], rot: PI / 2, params: { w: 14, d: 13, h: 4.8, plaque: '觀音殿', look: { color: 0xeef0ff, intensity: 8, fill: 0.4, range: 16 } } },
  { type: 'guanyinDragon', pos: [-36.1, 0], rot: PI / 2, params: { y: 0.6, scale: 1.42, plinth: 0.55, id: 'guanyinDragon' } },
  { type: 'altar', pos: [-33.3, 0], rot: PI / 2, params: { y: 0.6, w: 3.6, id: 'guanyinAltar', lit: true } },
  { type: 'hall', pos: [32, 0], rot: -PI / 2, params: { w: 14, d: 13, h: 4.8, plaque: '禪堂', interior: 'meditation' } },
  { type: 'lapisBuddha', pos: [37, 0], rot: -PI / 2, params: { y: 0.9, scale: 1.45, id: 'lapisBuddha' } },
  // Scripture Library (north-west), Memorial Hall (north-east)
  { type: 'hall', pos: [-32, -32], rot: PI / 2, params: { w: 14, d: 12, h: 4.6, double: true, plaque: '藏經閣', interior: 'library' } },
  // 扫地僧: the old sweeping monk practises his forms on the open floor beside the reading table
  { type: 'sweeperMonk', pos: [-34.6, -32], rot: PI / 2, params: { y: 0.6, id: 'sweeper' } },
  { type: 'hall', pos: [32, -32], rot: -PI / 2, params: { w: 14, d: 12, h: 4.6, plaque: '念恩堂', interior: 'memorial' } },
  { type: 'altar', pos: [34.2, -32], rot: -PI / 2, params: { y: 0.6, w: 4, id: 'memorialAltar' } },
  // Reflection courtyard and monastery quarters
  { type: 'zenGarden', pos: [-8.5, -16.5], params: { w: 8, d: 6 } },
  { type: 'zenGarden', pos: [8.5, -16.5], params: { w: 8, d: 6 } },
  { type: 'bench', pos: [-8.5, -21] }, { type: 'bench', pos: [8.5, -21] },
  { type: 'path', pos: [0, 0], params: { points: [[0, -10.5], [0, -23.5]], width: 3 } },
  { type: 'path', pos: [0, 0], params: { points: [[-15, -23.5], [15, -23.5]], width: 3 } },
  // 大雄宝殿 Main Buddha Hall: the grandest hall, on a raised white-stone terrace with golden roof tiles, two tiers of
  // dougong brackets and ridge ornaments. Inside, the three Buddhas on a lotus dais: Amitabha (west), Shakyamuni
  // (centre, right hand raised in blessing) and the Medicine Buddha (east), with an offering table and kneeling cushions.
  { type: 'hall', pos: [0, -36], params: { y: 0, w: 24, d: 16, h: 7.2, base: 0.9, double: true, grand: true, lift: 2.6, roofH: 3.8, roofTint: 'gold', balustrade: true, plaque: '大雄寶殿', interior: 'mahavira' } },
  { type: 'buddhaTriad', pos: [0, -39.85], params: { y: 0.9, id: 'buddhaTriad', cushionZ: 3.9 } },
  { type: 'altar', pos: [0, -38.6], params: { y: 0.9, w: 6.5, id: 'mahaviraAltar' } },
  { type: 'stoneLantern', pos: [-5.5, -23] }, { type: 'stoneLantern', pos: [5.5, -23] },
  // guardian lions on white-marble plinths at the foot of the 大雄寶殿 terrace steps (inside the stone lanterns)
  { type: 'guardianLions', pos: [0, -25], params: { gap: 9.8, plinth: 'white', id: 'lionsMahavira' } },
  { type: 'hall', pos: [0, -56], params: { w: 28, d: 8, h: 3.8, plaque: '雲水寮', base: 0.4, roofH: 2.6, dougong: false, doors: false, tileEnds: 'shou' } },
  // Outside the walls: lotus pond & tea pavilion (west), bamboo forest (east), waterfall (north-west), mountain trail (north-east)
  { type: 'pond', pos: [-62, 30], params: { r: 11, id: 'pond', y: 0 } },
  { type: 'pavilion', pos: [-60, 12], params: { r: 3.4, sides: 6, tea: true } },
  { type: 'bench', pos: [-48, 38], rot: 0.6 }, { type: 'bench', pos: [-70, 44], rot: -0.4 },
  { type: 'bamboo', pos: [64, 16], params: { w: 22, d: 34, clear: [[0, -8, 5.4, 5], [0, -1, 3, 4]] } },
  { type: 'bambooDuel', pos: [64, 9], params: { id: 'bambooDuel' } },
  { type: 'waterfall', pos: [-64, -70], rot: PI / 4, params: { h: 16, w: 5 } },
  { type: 'bench', pos: [-54, -60], rot: PI / 4 },
  { type: 'mountainPath', pos: [0, 0], params: { points: [[45, -45], [58, -56], [72, -62], [86, -74], [100, -84]] } },
  { type: 'trees', pos: [0, 0], params: { rMin: 72, rMax: 175, exclude: [[0, 0, 70], [-62, 30, 16], [-60, 12, 7], [64, 16, 18], [-64, -70, 12], [100, -84, 8], [0, 80, 14], [0, 98, 12], [0, 112, 10], [-60, 50, 8], [-16, 74, 9], [58, 42, 8], [-52, -50, 7], [-28, 70, 7], [16, 76, 7], [-73, 22, 5], [-66, 42, 5], [56, 2, 6], [-40, 70, 6], [40, 68, 6], ...HALL_TREE_EXCLUDE, ...GARDEN_TREE_EXCLUDE], clear: [...GARDEN_TREE_CLEAR, /* the family garden */ [-78.5, -37, 15.5]] } },
  // Specimen trees: the Bodhi tree, blossoms, maples, ginkgos and willows by the pond
  { type: 'gardenTrees', pos: [0, 0], params: { trees: [
    ['bodhi', -36, 18, 1], ['cherry', -11, 51, 0.95], ['cherry', 12, 40, 0.9], ['ginkgo', -19, 8, 1], ['ginkgo', 19, 8, 1],
    ['maple', -22, -44, 1], ['maple', 22, -44, 0.95], ['jacaranda', 39, 55, 0.95], ['goldenShower', -41, -47, 0.9], ['magnolia', 38, -47, 0.9],
    ['willow', -73, 22, 1.1], ['willow', -66, 42, 1], ['poinciana', 16, 76, 1], ['birch', -40, 70, 0.9], ['cherry', 40, 68, 1],
  ] } },

  // Legend corners: stories of Guanyin, each with a painted screen and a small scene
  { type: 'path', pos: [0, 0], params: { points: [[15, -16], [31, -16]], width: 2 } },
  { type: 'legendShrine', pos: [34, -16], rot: -PI / 2, params: { kind: 'miaoshan', title: '妙善公主', sub: 'Princess Miaoshan · 千手千眼的由来' } },
  { type: 'path', pos: [0, 0], params: { points: [[-15, -16], [-31, -16]], width: 2 } },
  { type: 'legendShrine', pos: [-34, -16], rot: PI / 2, params: { kind: 'longnu', title: '龙女献珠', sub: 'The Dragon Girl offers her pearl' } },
  { type: 'path', pos: [0, 0], params: { points: [[2, 48], [27, 48]], width: 2 } },
  { type: 'legendShrine', pos: [30, 48], rot: -PI / 2, params: { kind: 'sudhana', title: '善财五十三参', sub: "Sudhana's pilgrimage to fifty-three teachers" } },
  { type: 'legendShrine', pos: [-60, 50], rot: PI, params: { kind: 'fishbasket', title: '鱼篮观音', sub: 'Guanyin with the fish basket' } },
  { type: 'path', pos: [0, 0], params: { points: [[15, -48], [22, -56], [27, -56]], width: 2 } },
  { type: 'legendShrine', pos: [30, -56], rot: -PI / 2, params: { kind: 'putuo', title: '不肯去观音', sub: 'The Guanyin who would not leave Putuo' } },
  { type: 'path', pos: [0, 0], params: { points: [[28, 16], [35, 18]], width: 2 } },
  { type: 'legendShrine', pos: [38, 18], rot: -PI / 2, params: { kind: 'willow', title: '杨枝甘露', sub: 'Willow branch and the sweet dew of compassion' } },

  // The white dragon (the Dragon Girl in dragon form) circling the temple with her pearl
  { type: 'whiteDragon', pos: [0, 0], params: { id: 'dragon', speed: 7, label: 'Dragon Girl · 龙女', // low flight: she skims the courtyards and the lotus pond, rising only to clear roofs, trees and the bamboo
    points: [[0, 80, 12.5], [0, 52, 13], [-5, 32, 6], [-12, 19, 6], [-26, 19, 13.5], [-46, 30, 9], [-60, 30, 10], [-64, -6, 9.5], [-44, -58, 14.5], [0, -44, 20.5], [30, -62, 13], [54, -24, 6], [62, 16, 20.5], [38, 54, 6], [14, 76, 11.5]] } },

  // Pairs of animals dear to Buddhist stories (male and female)
  { type: 'animalPair', pos: [16, 54], params: { kind: 'peafowl', r: 3 } },
  { type: 'animalPair', pos: [-14, 67], params: { kind: 'elephant', r: 3, speed: 0.07 } },
  { type: 'animalPair', pos: [72, 38.5], params: { kind: 'deer', r: 4 } }, // east of the Field of Merit garden
  { type: 'animalPair', pos: [-22, -20], params: { kind: 'mouse', r: 1.5 } },
  { type: 'animalPair', pos: [-38, 52], params: { kind: 'rabbit', r: 3 } },
  { type: 'animalPair', pos: [-52, -50], params: { kind: 'crane', r: 2.5, speed: 0.1 } },
  { type: 'animalPair', pos: [-62, 30], params: { kind: 'duck', r: 6, y: 0, waterY: -0.22, speed: 0.08 } },
  { type: 'animalPair', pos: [-46, 76], params: { kind: 'fox', r: 2.2, speed: 0.08 } },
  { type: 'animalPair', pos: [60, 8], params: { kind: 'redPanda', r: 2.5, speed: 0.1 } },

  // Lotus everywhere: glazed lotus pots, lotus pools and glowing lotus lamps
  { type: 'lotusPots', pos: [0, 0], params: { points: [[-2.9, 90], [2.9, 90], [-2.9, 76], [2.9, 76], [-2.9, 70], [2.9, 70], [-10, 24], [10, 24], [-10, 36], [10, 36], [-9, 12], [9, 12], [-11, -21], [11, -21]] } },
  { type: 'lotusPool', pos: [-20.5, -38], params: { w: 4, d: 7 } },
  { type: 'lotusPool', pos: [20.5, -38], params: { w: 4, d: 7 } },
  { type: 'lotusLamps', pos: [0, 0], params: { points: [[-3.4, 100], [3.4, 100], [-3.4, 94], [3.4, 94], [-3.4, 80], [3.4, 80], [-6.5, 56], [6.5, 56], [-6.5, 40], [6.5, 40], [-17, 20], [17, 20], [-17, -10], [17, -10], [-17, -40], [17, -40], [-51, 22], [-52, 40], [32, 22], [24, -16], [-24, -16], [20, 48], [-60, 56]] } },

  // Hidden places (Phase 4): small finds recorded in the Explorer's Journal and the passport (see hidden.ts)
  { type: 'hiddenPlaces', pos: [0, 0], params: { id: 'hiddenPlaces', places: HIDDEN } },
];

const z = (id: string, en: string, zhs: string, zht: string, ms: string, ko: string, ja: string, center: [number, number], radius: number, actions: ZoneDef['actions'], stand?: [number, number], face?: [number, number], gaze?: string): ZoneDef =>
  ({ id, name: { en, 'zh-Hans': zhs, 'zh-Hant': zht, ms, ko, ja }, center, radius, actions, stand, face, gaze });

const zones: ZoneDef[] = [
  z('entrance', 'Mountain Gate', '山门', '山門', 'Gerbang Gunung', '일주문', '山門', [0, 80], 22, []),
  z('lanterns', 'Lantern Garden', '灯笼园', '燈籠園', 'Taman Tanglung', '연등 정원', '灯籠の庭', [-27, 47], 12, ['lantern', 'plaque'], [-27, 51], [-27, 47]),
  z('incense', 'Incense Courtyard', '香炉庭院', '香爐庭院', 'Halaman Colok', '향로 마당', '香炉の庭', [0, 28], 6, ['incense'], [0, 32.5], [0, 28]),
  z('bell', 'Bell Tower', '钟楼', '鐘樓', 'Menara Loceng', '범종각', '鐘楼', [-22, 30], 7, ['bell'], [-27.5, 30], [-22, 30]),
  z('pagoda', 'Seven-Storey Pagoda', '七层宝塔', '七層寶塔', 'Pagoda Tujuh Tingkat', '칠층석탑', '七重塔', [22, 30], 10, ['circumambulate'], [22, 37.5], [22, 30]),
  z('mainHall', 'Great Compassion Hall', '大悲殿', '大悲殿', 'Dewan Belas Kasihan Agung', '대비전', '大悲殿', [0, 2], 9, ['legend', 'prostrate108', 'candle', 'woodfish', 'chant', 'kneel'], [0, 3.4], [0, -4.8]),
  z('guanyin', 'Guanyin Hall', '观音殿', '觀音殿', 'Dewan Guanyin', '관음전', '観音堂', [-30, 0], 7, ['fortune', 'kneel', 'candle', 'prostrate108'], [-30.2, 0], [-35.6, 0], 'guanyinDragon'),
  z('meditation', 'Meditation Hall', '禅堂', '禪堂', 'Dewan Meditasi', '선원', '禅堂', [30, 0], 7, ['meditate'], [30, 0], [37, 0], 'lapisBuddha'),
  z('library', 'Scripture Library', '藏经阁', '藏經閣', 'Perpustakaan Kitab', '장경각', '経蔵', [-30, -32], 7, ['scripture'], [-30, -33.1], [-36, -33.1]),
  z('memorial', 'Memorial Hall', '念恩堂', '念恩堂', 'Dewan Peringatan', '추모관', '追悼堂', [30, -32], 7, ['memorial', 'candle'], [30.8, -32], [36, -32]),
  z('reflection', 'Reflection Courtyard', '静思庭院', '靜思庭院', 'Halaman Renungan', '성찰의 뜰', '内省の庭', [0, -17], 6.5, ['meditate', 'gratitude', 'journal'], [0, -13.5], [0, -36]),
  z('mahavira', 'Main Buddha Hall', '大雄宝殿', '大雄寶殿', 'Dewan Utama Buddha', '대웅전', '大雄宝殿', [0, -34], 8, ['legend', 'prostrate108', 'candle', 'chant', 'kneel'], [0, -35.7], [0, -41.7]),
  z('quarters', 'Monastery Quarters', '僧寮', '僧寮', 'Kuarters Biara', '요사채', '僧坊', [0, -52], 12, ['sit']),
  z('pond', 'Lotus Pond', '莲花池', '蓮花池', 'Kolam Teratai', '연못', '蓮池', [-62, 30], 15, ['koi', 'lotus'], [-52, 36], [-62, 30]),
  z('tea', 'Tea Pavilion', '茶亭', '茶亭', 'Pavilion Teh', '찻집 정자', '茶亭', [-60, 12], 6, ['tea'], [-60, 13.6], [-60, 12]),
  z('bamboo', 'Bamboo Forest', '竹林', '竹林', 'Hutan Buluh', '대나무 숲', '竹林', [64, 16], 18, ['meditate'], [64, 17.5], [64, 9], 'bambooDuel'),
  z('waterfall', 'Waterfall', '瀑布', '瀑布', 'Air Terjun', '폭포', '滝', [-60, -64], 12, ['meditate']),
  z('summit', 'Mountain Lookout', '山顶观景亭', '山頂觀景亭', 'Tinjauan Puncak', '산 전망대', '山頂の東屋', [100, -84], 7, ['meditate']),
  // legend corners (stand = in front of the story screen)
  z('miaoshan', 'Princess Miaoshan', '妙善公主', '妙善公主', 'Puteri Miaoshan', '묘선 공주', '妙善公主', [32.5, -16], 4.5, ['legend'], [30.8, -16], [34, -16]),
  z('longnu', 'The Dragon Girl\u2019s Pearl', '龙女献珠', '龍女獻珠', 'Mutiara Puteri Naga', '용녀의 구슬', '龍女献珠', [-32.5, -16], 4.5, ['legend'], [-30.8, -16], [-34, -16]),
  z('sudhana', 'Sudhana\u2019s Pilgrimage', '善财五十三参', '善財五十三參', 'Ziarah Sudhana', '선재동자의 구도', '善財童子の旅', [28.5, 48], 4.5, ['legend'], [26.8, 48], [30, 48]),
  z('fishbasket', 'Fish-Basket Guanyin', '鱼篮观音', '魚籃觀音', 'Guanyin Bakul Ikan', '어람관음', '魚籃観音', [-60, 48.5], 4.5, ['legend'], [-60, 46.8], [-60, 50]),
  z('putuo', 'The Guanyin Who Would Not Leave', '不肯去观音', '不肯去觀音', 'Guanyin Yang Enggan Pergi', '불긍거관음', '不肯去観音', [28.5, -56], 4.5, ['legend'], [26.8, -56], [30, -56]),
  z('willow', 'Willow and Sweet Dew', '杨枝甘露', '楊枝甘露', 'Ranting Willow & Embun Manis', '버들가지와 감로', '楊枝と甘露', [36.5, 18], 4.5, ['legend'], [34.8, 18], [38, 18]),
];

/** Closed walks for the legendary guests, clear of trees, halls and the monks' own rounds (south court, west, east, north) */
const LOOPS: Record<'S' | 'W' | 'E' | 'N', [number, number][]> = {
  S: [[-8, 54], [2, 48], [9, 28], [-9, 20], [-7, 28], [-9, 46], [-6, 52]],
  W: [[-24, 54], [-23, 33], [-41, 20], [-29, 50]],
  E: [[13, 50], [34, 52], [42, 39], [40, 24], [19, 13], [14, 22], [14, 35], [17, 43]],
  N: [[-22, 11], [-23, 9], [-22, -20], [-40, -23], [-40, -41], [-17, -51], [-7, -49], [16, -50], [34, -44], [41, -39], [40, -23], [21, -10], [24, 10], [13, 15], [-20, 14]],
};
/** and one in the air, over the roofs of the inner court */
const SKY_Y = 21, SKY: [number, number][] = Array.from({ length: 24 }, (_, i) => [-3 + Math.sin((i / 24) * PI * 2) * 31, -9 + Math.cos((i / 24) * PI * 2) * 30]);

export const THE034: TempleConfig = {
  id: 'the034',
  name: { en: 'Lingshan Temple', 'zh-Hans': '灵山寺', 'zh-Hant': '靈山寺', ms: 'Kuil Lingshan', ko: '영산사', ja: '霊山寺' },
  tagline: {
    en: 'A quiet online temple, open to everyone, anywhere',
    'zh-Hans': '一座向所有人开放的宁静网上寺院',
    'zh-Hant': '一座向所有人開放的寧靜網上寺院',
    ms: 'Kuil dalam talian yang tenang, terbuka kepada semua',
    ko: '누구에게나 열려 있는 고요한 온라인 사찰',
    ja: 'だれでも訪れられる、静かなオンライン寺院',
  },
  spawn: [0, 97],
  spawnFacing: PI,
  worldRadius: 132,
  level: GARDEN_LEVEL,
  // WD-05 halls (drum tower, side courts, forecourt) are defined in halls.ts
  structures: [...structures, ...HALL_STRUCTURES, ...GARDEN_STRUCTURES], zones: [...zones, ...HALL_ZONES, GARDEN_ZONE],
  scriptures: SCRIPTURES,
  pagodaCenter: [22, 30], pagodaRadius: 7.5,
  pondCenter: [-62, 30],
  waterfallPos: [-64, -70],
  npcs: [
    { name: { en: 'Venerable Jing', 'zh-Hans': '净法师', 'zh-Hant': '淨法師', ko: '정 스님', ja: '浄法師' }, route: [[0, 50], [0, 20], [-12, 16], [-12, 40], [0, 50]], robe: 0xb9b4a8, speed: 0.9 },
    { name: { en: 'Venerable Hui', 'zh-Hans': '慧法师', 'zh-Hant': '慧法師', ko: '혜 스님', ja: '慧法師' }, route: [[22, 37.5], [29.5, 30], [22, 22.5], [14.5, 30]], robe: 0xc98b3a, speed: 0.7 },
    { name: { en: 'Venerable Ming', 'zh-Hans': '明法师', 'zh-Hant': '明法師', ko: '명 스님', ja: '明法師' }, route: [[3.6, 2.6]], robe: 0x8f9a8a, speed: 0, pose: 'woodfish' },
    { name: { en: 'Venerable An', 'zh-Hans': '安法师', 'zh-Hant': '安法師', ko: '안 스님', ja: '安法師' }, route: [[32.5, 2.2]], robe: 0xb9b4a8, speed: 0, pose: 'meditate' },
    { name: { en: 'Venerable Shan', 'zh-Hans': '善法师', 'zh-Hant': '善法師', ko: '선 스님', ja: '善法師' }, route: [[-58, 13.2]], robe: 0xc98b3a, speed: 0, pose: 'tea' },
    { name: { en: 'Venerable Yuan', 'zh-Hans': '圆法师', 'zh-Hant': '圓法師', ko: '원 스님', ja: '円法師' }, route: [[-15, 8], [-15, -46], [15, -46], [15, 8]], robe: 0x8f9a8a, speed: 0.8 },
  ],
  // Legendary guests (owner, 2026-12-26): the Eight Immortals (八仙) on clouds, and four more on a cloud or their own animals
  guests: [
    { id: 'tieguai', name: { en: 'Li Tieguai', 'zh-Hans': '李铁拐', 'zh-Hant': '李鐵拐', ko: '이철괴', ja: '李鉄拐' }, route: LOOPS.E, fly: 0.95, phase: 0.67, speed: 0.75 },
    { id: 'xiangu', name: { en: 'He Xiangu', 'zh-Hans': '何仙姑', 'zh-Hant': '何仙姑', ko: '하선고', ja: '何仙姑' }, route: LOOPS.S, fly: 1.15, phase: 0.25, speed: 0.75 },
    { id: 'dongbin', name: { en: 'Lü Dongbin', 'zh-Hans': '吕洞宾', 'zh-Hant': '呂洞賓', ko: '여동빈', ja: '呂洞賓' }, route: LOOPS.S, fly: 1.3, phase: 0, speed: 0.75 },
    { id: 'guolao', name: { en: 'Zhang Guolao', 'zh-Hans': '张果老', 'zh-Hant': '張果老', ko: '장과로', ja: '張果老' }, route: LOOPS.W, fly: 0.9, phase: 0, speed: 0.75 },
    { id: 'caihe', name: { en: 'Lan Caihe', 'zh-Hans': '蓝采和', 'zh-Hant': '藍采和', ko: '남채화', ja: '藍采和' }, route: LOOPS.W, fly: 1.2, phase: 0.67, speed: 0.75 },
    { id: 'zhongli', name: { en: 'Zhongli Quan', 'zh-Hans': '汉钟离', 'zh-Hant': '漢鍾離', ko: '한종리', ja: '漢鍾離' }, route: LOOPS.E, fly: 1, phase: 0, speed: 0.75 },
    { id: 'xiangzi', name: { en: 'Han Xiangzi', 'zh-Hans': '韩湘子', 'zh-Hant': '韓湘子', ko: '한상자', ja: '韓湘子' }, route: LOOPS.E, fly: 1.25, phase: 0.33, speed: 0.75 },
    { id: 'guojiu', name: { en: 'Cao Guojiu', 'zh-Hans': '曹国舅', 'zh-Hant': '曹國舅', ko: '조국구', ja: '曹国舅' }, route: LOOPS.N, fly: 1.1, phase: 0, speed: 0.75 },
    { id: 'change', name: { en: "Chang'e", 'zh-Hans': '嫦娥', 'zh-Hant': '嫦娥', ko: '항아', ja: '嫦娥' }, route: LOOPS.S, fly: 1.5, phase: 0.75, speed: 0.75 },
    { id: 'shouxing', name: { en: "Shouxing, Longevity Star", 'zh-Hans': '寿星', 'zh-Hant': '壽星', ko: '수성노인', ja: '寿老人' }, route: LOOPS.N, fly: 1.9, phase: 0.5, speed: 0.75 },
    { id: 'magu', name: { en: "Magu", 'zh-Hans': '麻姑', 'zh-Hant': '麻姑', ko: '마고', ja: '麻姑' }, route: LOOPS.W, fly: 0, phase: 0.33, speed: 0.75 },
    { id: 'caishen', name: { en: "Caishen, God of Wealth", 'zh-Hans': '财神', 'zh-Hant': '財神', ko: '재물신', ja: '財神' }, route: LOOPS.S, fly: 0, phase: 0.5, speed: 0.75 },
    // twenty-four more (owner, 2026-12-26)
    { id: 'mazu', name: { en: "Mazu, Protector of Seafarers", 'zh-Hans': '妈祖', 'zh-Hant': '媽祖', ko: '마조', ja: '媽祖' }, route: LOOPS.S, fly: 1.1, phase: 0, speed: 0.75 },
    { id: 'niulang', name: { en: "Niulang, the Cowherd", 'zh-Hans': '牛郎', 'zh-Hant': '牛郎', ko: '견우', ja: '牽牛（彦星）' }, route: LOOPS.S, fly: 0, phase: 0, speed: 0.75 },
    { id: 'zhinu', name: { en: "Zhinü, the Weaver", 'zh-Hans': '织女', 'zh-Hant': '織女', ko: '직녀', ja: '織女（織姫）' }, route: LOOPS.S, fly: 1.3, phase: 0, speed: 0.75 },
    { id: 'shennong', name: { en: "Shennong, the Divine Farmer", 'zh-Hans': '神农', 'zh-Hant': '神農', ko: '신농', ja: '神農' }, route: LOOPS.W, fly: 0.95, phase: 0, speed: 0.75 },
    { id: 'yuelao', name: { en: "Yue Lao, the Matchmaker", 'zh-Hans': '月老', 'zh-Hant': '月老', ko: '월하노인', ja: '月下老人' }, route: LOOPS.W, fly: 1.1, phase: 0, speed: 0.75 },
    { id: 'tudi', name: { en: "Tudigong, Lord of the Land", 'zh-Hans': '土地公', 'zh-Hant': '土地公', ko: '토지신', ja: '土地公' }, route: LOOPS.W, fly: 0, phase: 0, speed: 0.75 },
    { id: 'nezha', name: { en: "Nezha", 'zh-Hans': '哪吒', 'zh-Hant': '哪吒', ko: '나타', ja: '哪吒' }, route: LOOPS.E, fly: 1.35, phase: 0, speed: 0.75 },
    { id: 'laozi', name: { en: "Taishang Laojun", 'zh-Hans': '太上老君', 'zh-Hant': '太上老君', ko: '태상노군', ja: '太上老君' }, route: LOOPS.E, fly: 0, phase: 0, speed: 0.75 },
    { id: 'guandi', name: { en: "Guan Gong", 'zh-Hans': '关公', 'zh-Hant': '關公', ko: '관우', ja: '関羽（関帝）' }, route: LOOPS.E, fly: 0, phase: 0, speed: 0.75 },
    { id: 'houyi', name: { en: "Hou Yi, the Archer", 'zh-Hans': '后羿', 'zh-Hant': '后羿', ko: '후예', ja: '后羿' }, route: LOOPS.E, fly: 0, phase: 0, speed: 0.75 },
    { id: 'erlang', name: { en: "Erlang Shen", 'zh-Hans': '二郎神', 'zh-Hant': '二郎神', ko: '이랑신', ja: '二郎神' }, route: LOOPS.N, fly: 1.2, phase: 0, speed: 0.75 },
    { id: 'fengpo', name: { en: "Feng Po, Granny Wind", 'zh-Hans': '风婆婆', 'zh-Hant': '風婆婆', ko: '풍파파', ja: '風婆婆' }, route: LOOPS.N, fly: 0, phase: 0, speed: 0.75 },
    { id: 'longwang', name: { en: "Dragon King of the Sea", 'zh-Hans': '龙王', 'zh-Hant': '龍王', ko: '용왕', ja: '龍王' }, route: LOOPS.N, fly: 1.3, phase: 0, speed: 0.75 },
    { id: 'nuwa', name: { en: "Nüwa, Mender of the Sky", 'zh-Hans': '女娲', 'zh-Hant': '女媧', ko: '여와', ja: '女媧' }, route: LOOPS.N, fly: 1.1, phase: 0, speed: 0.75 },
    { id: 'wenchang', name: { en: "Wenchang, Patron of Learning", 'zh-Hans': '文昌帝君', 'zh-Hant': '文昌帝君', ko: '문창제군', ja: '文昌帝君' }, route: LOOPS.N, fly: 0, phase: 0, speed: 0.75 },
    { id: 'zhongkui', name: { en: "Zhong Kui", 'zh-Hans': '钟馗', 'zh-Hant': '鍾馗', ko: '종규', ja: '鍾馗' }, route: LOOPS.N, fly: 1.15, phase: 0, speed: 0.75 },
    { id: 'songzi', name: { en: "Songzi Niangniang", 'zh-Hans': '送子娘娘', 'zh-Hant': '送子娘娘', ko: '송자낭랑', ja: '送子娘娘' }, route: LOOPS.N, fly: 0, phase: 0, speed: 0.75 },
    { id: 'xuanwu', name: { en: "Xuanwu, Warrior of the North", 'zh-Hans': '玄武大帝', 'zh-Hant': '玄武大帝', ko: '현무대제', ja: '玄武大帝' }, route: LOOPS.N, fly: 0, phase: 0, speed: 0.75 },
    { id: 'wukong', name: { en: "Sun Wukong, the Monkey King", 'zh-Hans': '孙悟空', 'zh-Hant': '孫悟空', ko: '손오공', ja: '孫悟空' }, route: SKY, fly: 0, phase: 0, speed: 1.2, sky: SKY_Y },
    { id: 'leigong', name: { en: "Lei Gong, Duke of Thunder", 'zh-Hans': '雷公', 'zh-Hant': '雷公', ko: '뇌공', ja: '雷公' }, route: SKY, fly: 0, phase: 0, speed: 1.2, sky: SKY_Y },
    { id: 'dianmu', name: { en: "Dian Mu, Mother of Lightning", 'zh-Hans': '电母', 'zh-Hant': '電母', ko: '전모', ja: '電母' }, route: SKY, fly: 0, phase: 0, speed: 1.2, sky: SKY_Y },
    { id: 'yushi', name: { en: "Yu Shi, Master of Rain", 'zh-Hans': '雨师', 'zh-Hant': '雨師', ko: '우사', ja: '雨師' }, route: SKY, fly: 0, phase: 0, speed: 1.2, sky: SKY_Y },
    { id: 'xiwangmu', name: { en: "Queen Mother of the West", 'zh-Hans': '西王母', 'zh-Hant': '西王母', ko: '서왕모', ja: '西王母' }, route: SKY, fly: 0, phase: 0, speed: 1.2, sky: SKY_Y },
    { id: 'jiutian', name: { en: "Jiutian Xuannü", 'zh-Hans': '九天玄女', 'zh-Hant': '九天玄女', ko: '구천현녀', ja: '九天玄女' }, route: SKY, fly: 0, phase: 0, speed: 1.2, sky: SKY_Y },
  ],
  // The eight giant guardians outside the walls (owner, 2026-12-26): the Four Heavenly Kings, and four Vajra warriors at the corners
  giants: {
    east: { en: 'Dhritarashtra, King of the East', 'zh-Hans': '东方持国天王', 'zh-Hant': '東方持國天王', ms: 'Dhritarashtra, Raja Timur', ko: '동방 지국천왕', ja: '東方 持国天' },
    south: { en: 'Virudhaka, King of the South', 'zh-Hans': '南方增长天王', 'zh-Hant': '南方增長天王', ms: 'Virudhaka, Raja Selatan', ko: '남방 증장천왕', ja: '南方 増長天' },
    west: { en: 'Virupaksha, King of the West', 'zh-Hans': '西方广目天王', 'zh-Hant': '西方廣目天王', ms: 'Virupaksha, Raja Barat', ko: '서방 광목천왕', ja: '西方 広目天' },
    north: { en: 'Vaishravana, King of the North', 'zh-Hans': '北方多闻天王', 'zh-Hant': '北方多聞天王', ms: 'Vaishravana, Raja Utara', ko: '북방 다문천왕', ja: '北方 多聞天' },
    azure: { en: 'The Azure Vajra', 'zh-Hans': '青除灾金刚', 'zh-Hant': '青除災金剛', ms: 'Vajra Biru', ko: '청제재금강', ja: '青除災金剛' },
    yellow: { en: 'The Yellow Vajra', 'zh-Hans': '黄随求金刚', 'zh-Hant': '黃隨求金剛', ms: 'Vajra Kuning', ko: '황수구금강', ja: '黄随求金剛' },
    scarlet: { en: 'The Scarlet Vajra', 'zh-Hans': '赤声火金刚', 'zh-Hant': '赤聲火金剛', ms: 'Vajra Merah', ko: '적성화금강', ja: '赤声火金剛' },
    white: { en: 'The White Vajra', 'zh-Hans': '白净水金刚', 'zh-Hant': '白淨水金剛', ms: 'Vajra Putih', ko: '백정수금강', ja: '白浄水金剛' },
  },
  // Sacred animals flying above the roofs beside the white dragon (owner, 2026-12-26); see engine/skybeasts.ts
  sky: {
    phoenix: { en: 'Phoenix', 'zh-Hans': '凤凰', 'zh-Hant': '鳳凰', ms: 'Burung Feniks', ko: '봉황', ja: '鳳凰' },
    garuda: { en: 'Golden-winged Garuda', 'zh-Hans': '大鹏金翅鸟', 'zh-Hant': '大鵬金翅鳥', ms: 'Garuda Bersayap Emas', ko: '금시조', ja: '金翅鳥' },
    qilin: { en: 'Qilin', 'zh-Hans': '麒麟', 'zh-Hant': '麒麟', ms: 'Qilin', ko: '기린', ja: '麒麟' },
    pixiu: { en: 'Winged Pixiu', 'zh-Hans': '貔貅', 'zh-Hant': '貔貅', ms: 'Pixiu Bersayap', ko: '비휴', ja: '貔貅' },
    cranes: { en: 'Celestial Cranes', 'zh-Hans': '仙鹤', 'zh-Hant': '仙鶴', ms: 'Burung Jenjang Kayangan', ko: '선학', ja: '仙鶴' },
  },
};
// guests who share a route set out evenly spaced along it
for (const r of new Set(THE034.guests.map((g) => g.route))) { const on = THE034.guests.filter((g) => g.route === r); on.forEach((g, i) => { g.phase = i / on.length; }); }
// Phase 6: cooperative practice. The 共燃心灯 lamp stand in the Main Buddha Hall and its place (see coop.ts)
import { COOP_STRUCTURES, COOP_ZONE } from './coop';
THE034.structures.push(...COOP_STRUCTURES); THE034.zones.push(COOP_ZONE);
