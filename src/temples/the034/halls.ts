import { SHENNONG_LEGEND } from './shennong';
import type { Lang, StructureDef, Vec2, ZoneDef } from '../../engine/types';
import { heightAt } from '../../engine/terrain';
import type { Legend } from './legends';

// WD-05: the seven halls of the brief that the temple did not have yet.
//
// Site plan. The walled compound is full, so the new halls go where the ground is still flat (the plateau runs out
// at ~82 m from the centre) and where a visitor would expect them:
//   - 鼓樓 Drum Tower: the bell tower's partner, on the east side of the incense courtyard (the pagoda already stands
//     opposite the bell, so the drum tower stands just east of it, in line with the east gate);
//   - west side court, through a new gate in the west wall: 地藏殿 Ksitigarbha Hall and 羅漢堂 Arhat Hall;
//   - east side court, through a new gate in the east wall: 藥師殿 Medicine Buddha Hall and 素食堂 the dining hall
//     (healing and nourishment side by side);
//   - the forecourt between the outer gate and the Mountain Gate: 客堂 the guest hall (east), where visitors are
//     received, and 茶室 the tea house (west), where they are offered tea.
// Side-court halls face the compound (their doors look towards the gates in the wall); forecourt halls face the axis.

const PI = Math.PI;
type Hall = { x: number; z: number; rot: number; w: number; d: number; base: number };
const hallAt = (x: number, z: number, rot: number, w: number, d: number, base = 0.6): Hall => ({ x, z, rot, w, d, base });
/** world position of a point given in the hall's own frame (+z = out of the front door) */
const at = (h: Hall, lx: number, lz: number): Vec2 => {
  const c = Math.cos(h.rot), s = Math.sin(h.rot);
  return [+(h.x + lx * c + lz * s).toFixed(2), +(h.z - lx * s + lz * c).toFixed(2)];
};
/** floor level inside a hall (the hall's platform sits on the ground at its centre) */
const floor = (h: Hall) => +(heightAt(h.x, h.z) + h.base).toFixed(3);

export const HALLS = {
  ksitigarbha: hallAt(-60, -31, PI / 2, 13, 9),
  arhats: hallAt(-60, -8.5, PI / 2, 14, 10),
  medicine: hallAt(60, -31, -PI / 2, 13, 9),
  dining: hallAt(60, -9.5, -PI / 2, 12, 9),
  guest: hallAt(28, 73, -PI / 2, 10, 8),
  teahouse: hallAt(-28, 74, PI / 2, 10, 8),
  guandi: hallAt(-28, -57.5, 0, 13, 9),
};
export const DRUM_TOWER: Vec2 = [36, 36];

const K = HALLS.ksitigarbha, A = HALLS.arhats, Y = HALLS.medicine, F = HALLS.dining, G = HALLS.guest, T = HALLS.teahouse, U = HALLS.guandi;
const hall = (h: Hall, plaque: string, extra: Record<string, unknown> = {}): StructureDef =>
  ({ type: 'hall', pos: [h.x, h.z], rot: h.rot, params: { w: h.w, d: h.d, h: 4.8, plaque, ...extra } });
const inside = (h: Hall, type: StructureDef['type'], lx: number, lz: number, params: Record<string, unknown> = {}): StructureDef =>
  ({ type, pos: at(h, lx, lz), rot: h.rot, params: { y: floor(h), ...params } });

/** the eighteen arhats' popular names, in the order they stand (see engine/arhats.ts) */
export const ARHAT_NAMES = ([
  ['Joyful Arhat', '欢喜罗汉', '歡喜羅漢', 'Arhat Gembira', '환희나한', '歓喜羅漢'],
  ['Bowl-lifting Arhat', '举钵罗汉', '舉鉢羅漢', 'Arhat Penjunjung Mangkuk', '거발나한', '挙鉢羅漢'],
  ['Pagoda-bearing Arhat', '托塔罗汉', '托塔羅漢', 'Arhat Pembawa Pagoda', '탁탑나한', '托塔羅漢'],
  ['Quietly Seated Arhat', '静坐罗汉', '靜坐羅漢', 'Arhat Duduk Tenang', '정좌나한', '静坐羅漢'],
  ['Open-heart Arhat', '开心罗汉', '開心羅漢', 'Arhat Berhati Terbuka', '개심나한', '開心羅漢'],
  ['Stretching Arhat', '探手罗汉', '探手羅漢', 'Arhat Mengangkat Tangan', '탐수나한', '探手羅漢'],
  ['Deer-riding Arhat', '坐鹿罗汉', '坐鹿羅漢', 'Arhat Penunggang Rusa', '좌록나한', '坐鹿羅漢'],
  ['Laughing Lion Arhat', '笑狮罗汉', '笑獅羅漢', 'Arhat Singa Ketawa', '소사나한', '笑獅羅漢'],
  ['Dragon-taming Arhat', '降龙罗汉', '降龍羅漢', 'Arhat Penjinak Naga', '항룡나한', '降龍羅漢'],
  ['Tiger-taming Arhat', '伏虎罗汉', '伏虎羅漢', 'Arhat Penjinak Harimau', '복호나한', '伏虎羅漢'],
  ['River-crossing Arhat', '过江罗汉', '過江羅漢', 'Arhat Penyeberang Sungai', '과강나한', '過江羅漢'],
  ['Elephant-riding Arhat', '骑象罗汉', '騎象羅漢', 'Arhat Penunggang Gajah', '기상나한', '騎象羅漢'],
  ['Contemplative Arhat', '沉思罗汉', '沉思羅漢', 'Arhat Bertafakur', '침사나한', '沈思羅漢'],
  ['Ear-cleaning Arhat', '挖耳罗汉', '挖耳羅漢', 'Arhat Mengorek Telinga', '알이나한', '挖耳羅漢'],
  ['Cloth-sack Arhat', '布袋罗汉', '布袋羅漢', 'Arhat Berkarung Kain', '포대나한', '布袋羅漢'],
  ['Plantain Arhat', '芭蕉罗汉', '芭蕉羅漢', 'Arhat Pokok Pisang', '파초나한', '芭蕉羅漢'],
  ['Long-eyebrow Arhat', '长眉罗汉', '長眉羅漢', 'Arhat Berkening Panjang', '장미나한', '長眉羅漢'],
  ['Doorkeeper Arhat', '看门罗汉', '看門羅漢', 'Arhat Penjaga Pintu', '간문나한', '看門羅漢'],
] as const).map(([en, hs, ht, ms, ko, ja]) => ({ en, 'zh-Hans': hs, 'zh-Hant': ht, ms, ko, ja }));

export const HALL_STRUCTURES: StructureDef[] = [
  // paths: through the new wall gates (z = -20) into each side court, a walk along the hall fronts, and a link from the
  // west court up to the tea pavilion; short paths from the approach to the two forecourt halls
  { type: 'path', pos: [0, 0], params: { points: [[-24, -16], [-36, -20], [-50, -20]], width: 2.4 } },
  { type: 'path', pos: [0, 0], params: { points: [[-50, -33], [-50, -4], [-53, 6], [-57, 9]], width: 2.4 } },
  { type: 'path', pos: [0, 0], params: { points: [[24, -16], [36, -20], [50, -20]], width: 2.4 } },
  { type: 'path', pos: [0, 0], params: { points: [[50, -33], [50, -4]], width: 2.4 } },
  { type: 'path', pos: [0, 0], params: { points: [[2, 73], [21, 73]], width: 2.4 } },
  { type: 'path', pos: [0, 0], params: { points: [[-2, 74], [-21, 74]], width: 2.4 } },

  // 鼓樓 Drum Tower and its great drum (struck from the west side)
  { type: 'drumTower', pos: DRUM_TOWER, params: { id: 'drumTower' } },
  { type: 'drum', pos: DRUM_TOWER, params: { id: 'drum' } },

  // 地藏殿 Ksitigarbha Hall: the bodhisattva with his ringed staff and glowing jewel, an offering altar for candles
  hall(K, '地藏殿', { look: { color: 0xffc48a, intensity: 9, fill: 0.42, range: 16 } }),
  inside(K, 'ksitigarbha', 0, -2.9, { scale: 1.6, plinth: 0.6, id: 'ksitigarbha' }),
  inside(K, 'altar', 0, -0.75, { w: 3.2, id: 'ksitigarbhaAltar' }),

  // 羅漢堂 Arhat Hall: the eighteen arhats along three walls
  hall(A, '羅漢堂', { look: { color: 0xffd6a0, intensity: 9, fill: 0.45, range: 18 } }),
  inside(A, 'arhats', 0, 0, { w: A.w, d: A.d, id: 'arhats', names: ARHAT_NAMES }),

  // 藥師殿 Medicine Buddha Hall: Bhaisajyaguru with his lapis medicine bowl, under a cool lapis-tinted light
  hall(Y, '藥師殿', { h: 5.4, look: { color: 0xdde6ff, intensity: 9, fill: 0.45, range: 16 } }),
  inside(Y, 'medicineBuddha', 0, -1.5, { scale: 0.72, id: 'medicineBuddha' }),
  inside(Y, 'altar', 0, -0.55, { w: 3.2, id: 'medicineAltar' }),

  // 關帝殿 Hall of Lord Guan, protector of the temple (owner, 2026-12-26), in the quiet north-west corner of the compound,
  // the partner of the Putuo shrine in the north-east corner
  { type: 'path', pos: [0, 0], params: { points: [[-15, -47.5], [-22, -48.6], [-28, -51]], width: 2 } },
  hall(U, '關帝殿', { h: 5.0, look: { color: 0xffcf98, intensity: 9, fill: 0.45, range: 16 } }),
  inside(U, 'guandi', -0.7, -2.55, { scale: 1.55, plinth: 0.9, id: 'guandi' }),
  inside(U, 'altar', -0.7, 0.05, { w: 3.0, id: 'guandiAltar' }),

  // 素食堂 vegetarian dining hall (五觀堂): long tables, bowls and chopsticks at every place
  hall(F, '素食堂', { h: 4.4, dougong: false, tileEnds: 'shou' }),
  inside(F, 'furnishing', 0, 0, { kind: 'dining', w: F.w, d: F.d, id: 'diningRoom' }),
  inside(F, 'duellingChefs', 0, -3.3, { id: 'chefs' }),

  // 客堂 guest hall: the guest master's desk and register, chairs and tea tables for guests
  hall(G, '客堂', { h: 4.2, dougong: false }),
  inside(G, 'furnishing', 0, 0, { kind: 'guest', w: G.w, d: G.d, id: 'guestRoom' }),

  // 茶室 tea house: low tables with tea sets and floor cushions, a tea counter along the back wall
  hall(T, '茶室', { h: 4.0, dougong: false, look: { color: 0xffe2b8, intensity: 8, fill: 0.45, range: 14 } }),
  inside(T, 'furnishing', 0, 0, { kind: 'tea', w: T.w, d: T.d, id: 'teaRoom' }),
];

/** Wall gates and tree-free ground for the new halls (merged into the existing wall and tree definitions). */
export const HALL_WALL_GAPS: [number, number, number][] = [[-45, -20, 4], [45, -20, 4]];
export const HALL_TREE_EXCLUDE: [number, number, number][] = [[-60, -20, 23], [60, -20, 23], [-28, 75, 11], [28, 74, 11], [-46, 76, 4]];

const z = (id: string, en: string, zhs: string, zht: string, ms: string, ko: string, ja: string, center: Vec2, radius: number, actions: ZoneDef['actions'], stand?: Vec2, face?: Vec2, gaze?: string): ZoneDef =>
  ({ id, name: { en, 'zh-Hans': zhs, 'zh-Hant': zht, ms, ko, ja }, center, radius, actions, stand, face, gaze });

export const HALL_ZONES: ZoneDef[] = [
  z('drum', 'Drum Tower', '鼓楼', '鼓樓', 'Menara Gendang', '법고루', '鼓楼', DRUM_TOWER, 6.5, ['drum', 'legend'], [33.3, 36], [36, 36]),
  z('ksitigarbha', 'Ksitigarbha Hall', '地藏殿', '地藏殿', 'Dewan Ksitigarbha', '지장전', '地蔵堂', at(K, 0, 0.5), 6, ['legend', 'candle', 'kneel', 'chant'], at(K, 0, 1.4), at(K, 0, -2.9), 'ksitigarbha'),
  z('arhats', 'Arhat Hall', '罗汉堂', '羅漢堂', 'Dewan Arhat', '나한전', '羅漢堂', at(A, 0, 0.5), 6.5, ['arhats', 'legend', 'kneel'], at(A, 0, 1.6), at(A, 0, -4)),
  z('medicine', 'Medicine Buddha Hall', '药师殿', '藥師殿', 'Dewan Buddha Penyembuh', '약사전', '薬師堂', at(Y, 0, 0.5), 6, ['legend', 'candle', 'kneel', 'chant'], at(Y, 0, 1.4), at(Y, 0, -2.6)),
  z('guandi', 'Hall of Lord Guan', '关帝殿', '關帝殿', 'Dewan Dewa Guan', '관제전', '関帝殿', at(U, 0, 0.5), 6, ['legend', 'candle', 'kneel'], at(U, 0, 2.2), at(U, 0, -2.6), 'guandi'),
  z('dining', 'Vegetarian Dining Hall', '素食堂', '素食堂', 'Dewan Makan Vegetarian', '공양간', '斎堂', at(F, 0, 0.5), 6, ['meal', 'legend', 'gratitude'], at(F, 0.6, -0.07), at(F, 0.6, -2.5)),
  z('guest', 'Guest Hall', '客堂', '客堂', 'Dewan Tetamu', '객당', '客殿', at(G, 0, 0.6), 5, ['ask', 'passport', 'legend'], at(G, 0, 0.4), at(G, 0, -1.44)),
  z('teahouse', 'Tea House', '茶室', '茶室', 'Rumah Teh', '다실', '茶室', at(T, 0, 0.4), 5, ['tea', 'legend', 'sit'], at(T, -2.4, 1.75), at(T, -2.4, 0.6)),
];

/** Little Lotus etiquette note per new zone (keys of lotus.et.*). */
export const HALL_ETIQUETTE: Record<string, string> = {
  drum: 'drum', ksitigarbha: 'memorial', arhats: 'arhats', medicine: 'healing', guandi: 'guandi', dining: 'dining', guest: 'guest', teahouse: 'tea',
};

/** Passport stamps for the three new practices (runner id → label key). */
export const HALL_STAMPS: [string, string][] = [['drum', 'action.drum'], ['arhats', 'action.arhats'], ['meal', 'action.meal']];

// ---------------------------------------------------------------------------------------------------------------
// Stories (all six languages)
// ---------------------------------------------------------------------------------------------------------------
export const HALL_LEGENDS: Record<string, Legend> = {
  garden: SHENNONG_LEGEND,
  guandi: {
    "title": {
      "en": "Lord Guan, protector of the temple",
      "zh-Hans": "伽蓝护法关圣帝君",
      "zh-Hant": "伽藍護法關聖帝君",
      "ms": "Dewa Guan, pelindung kuil",
      "ko": "가람을 지키는 관성제군",
      "ja": "伽藍を守る関聖帝君"
    },
    "body": {
      "en": "Guan Yu was a general at the end of the Han dynasty, remembered for loyalty. When Cao Cao held him and showered him with gifts, he sealed every gift, left it behind, and went back to his sworn lord. After his death, Buddhist tradition tells, the monk Zhiyi was meditating on Yuquan Mountain when Lord Guan appeared to him, offered to help build a monastery there, and asked to receive the precepts. So a man of war became a guardian of peace. Many Chinese Buddhist temples honour him as a Sangharama protector. Here he sits with his blade at rest, with Zhou Cang and Guan Ping beside him, and his horse, Red Hare. He invites a question: to whom, and to what, will you be true?",
      "zh-Hans": "关羽是东汉末年的将领，以忠义为后人敬重。曹操留他在营中，厚加赏赐，他却把所有赏赐封存留下，告辞而去，回到刘备身边。佛教传说，他去世之后，智者大师在玉泉山静坐，关公显现，愿意帮助兴建寺院，并请求受戒。从此，沙场上的武将成了安宁的守护者。许多汉传寺院尊他为伽蓝护法。在这里，他静坐而刀已止息，周仓与关平侍立两旁，赤兔马守在身边。他仿佛在问：你愿意忠于谁，又忠于什么？",
      "zh-Hant": "關羽是東漢末年的將領，以忠義為後人敬重。曹操留他在營中，厚加賞賜，他卻把所有賞賜封存留下，告辭而去，回到劉備身邊。佛教傳說，他去世之後，智者大師在玉泉山靜坐，關公顯現，願意幫助興建寺院，並請求受戒。從此，沙場上的武將成了安寧的守護者。許多漢傳寺院尊他為伽藍護法。在這裡，他靜坐而刀已止息，周倉與關平侍立兩旁，赤兔馬守在身邊。他彷彿在問：你願意忠於誰，又忠於什麼？",
      "ms": "Guan Yu ialah seorang jeneral pada akhir Dinasti Han yang dikenang kerana kesetiaannya. Apabila Cao Cao menahannya dan memberinya banyak hadiah, beliau mengunci semua hadiah itu, meninggalkannya, lalu kembali kepada tuannya. Menurut tradisi Buddha, selepas kematiannya, sami Zhiyi sedang bermeditasi di Gunung Yuquan apabila Dewa Guan muncul, menawarkan bantuan untuk membina biara, dan memohon menerima sila. Maka seorang pahlawan perang menjadi penjaga kedamaian. Banyak kuil Buddha Cina menghormatinya sebagai pelindung biara. Di sini beliau duduk dengan senjatanya direhatkan, ditemani Zhou Cang dan Guan Ping, serta kudanya, Arnab Merah. Beliau seolah-olah bertanya: kepada siapa, dan kepada apa, anda akan setia?",
      "ko": "관우는 후한 말의 장수로, 충의로 기억됩니다. 조조가 그를 붙잡아 두고 많은 선물을 주었지만, 그는 모든 선물을 봉해 남겨 두고 유비에게 돌아갔습니다. 불교 전승에 따르면 그가 세상을 떠난 뒤 지의 대사가 옥천산에서 좌선할 때 관우가 나타나 절을 짓는 일을 돕겠다고 하고 계를 받기를 청했습니다. 이렇게 전장의 장수는 평화의 수호자가 되었습니다. 많은 중국 사찰에서 그를 가람의 수호신으로 모십니다. 이곳에서 그는 칼을 쉬게 하고 앉아 있으며, 주창과 관평이 곁에 서 있고 적토마가 함께합니다. 그가 묻는 듯합니다. 당신은 누구에게, 무엇에 진실하겠습니까?",
      "ja": "関羽は後漢末の武将で、忠義の人として記憶されています。曹操は彼を引き留めて多くの品を贈りましたが、関羽はすべてに封をして残し、劉備のもとへ帰りました。仏教の伝承では、没後、智者大師が玉泉山で坐禅をしていると関羽が現れ、寺を建てる手助けを申し出て、戒を授かることを願ったといいます。こうして戦場の武将は安らぎの守り手となりました。多くの中国寺院が伽藍の護法神として敬っています。ここでは刀を休めて坐り、周倉と関平が傍らに立ち、赤兎馬が寄り添っています。あなたは誰に、何に、誠実でありたいですか。"
    },
    "source": {
      "en": "History: Chen Shou, Records of the Three Kingdoms (三国志), biography of Guan Yu. The Yuquan Mountain story: Zhipan, Fozu Tongji (佛祖统纪), life of Zhiyi. Zhou Cang and Red Hare as his companion belong to later storytelling.",
      "zh-Hans": "史事见陈寿《三国志·关羽传》；玉泉山受戒之说见宋志磐《佛祖统纪》智者大师传。周仓及关公骑赤兔马之事出自后世演义。",
      "zh-Hant": "史事見陳壽《三國志·關羽傳》；玉泉山受戒之說見宋志磐《佛祖統紀》智者大師傳。周倉及關公騎赤兔馬之事出自後世演義。",
      "ms": "Sejarah: Chen Shou, Catatan Tiga Negara (三国志), riwayat Guan Yu. Kisah Gunung Yuquan: Zhipan, Fozu Tongji (佛祖统纪), riwayat Zhiyi. Zhou Cang dan kuda Arnab Merah berasal daripada cerita kemudian.",
      "ko": "역사: 진수 『삼국지』 관우전. 옥천산 이야기: 지반 『불조통기』 지의전. 주창과 적토마를 탄 관우는 후대 이야기에서 나왔습니다.",
      "ja": "史実：陳寿『三国志』関羽伝。玉泉山の話：志磐『仏祖統紀』智者大師の伝。周倉と、赤兎馬に乗る関羽は後世の物語によります。"
    }
  },
  ksitigarbha: {
    title: { en: 'Ksitigarbha and his great vow', 'zh-Hans': '地藏菩萨的大愿', 'zh-Hant': '地藏菩薩的大願', ms: 'Ksitigarbha dan ikrar agungnya', ko: '지장보살의 큰 서원', ja: '地蔵菩薩の大願' },
    body: {
      en: 'Ksitigarbha (Dizang) is the bodhisattva of the great vow. Long ago, the sutra tells, he was a young Brahmin woman whose mother had died after a careless life. Grieving, she sold her home to make offerings and prayed day and night for her mother. In a vision she saw the realms of suffering, and learned that her mother had already been freed by her devotion. Moved, she vowed to help every suffering being find release.\n\nHis vow is remembered in a few words: \u201cUntil the hells are empty, I will not become a Buddha.\u201d So he appears as a simple monk, walking where suffering is greatest. The ringed staff opens the gates of darkness, and its rings warn small creatures on the path; the jewel in his palm lights the way.\n\nMany families come to this hall to remember parents and loved ones who have died, and to wish them peace.',
      'zh-Hans': '地藏菩萨以“大愿”著称。经中记载，久远劫前他曾是一位婆罗门女。她的母亲生前不信因果，去世后堕入恶道。婆罗门女悲痛不已，变卖家宅广设供养，日夜为母亲祈祷。后来她在定中见到受苦之处，得知母亲已因她的孝心与功德而得解脱。她深受感动，发愿救度一切受苦的众生。\n\n人们常以一句话记住他的愿力：“地狱不空，誓不成佛。”所以他以朴素的出家人形象示现，走向苦难最深的地方。手中锡杖震开黑暗之门，杖上的环声也提醒路上的小虫让开；掌中的宝珠照亮前路。\n\n许多家庭来到这座殿堂，追思已故的父母与亲人，祝愿他们安详。',
      'zh-Hant': '地藏菩薩以「大願」著稱。經中記載，久遠劫前他曾是一位婆羅門女。她的母親生前不信因果，去世後墮入惡道。婆羅門女悲痛不已，變賣家宅廣設供養，日夜為母親祈禱。後來她在定中見到受苦之處，得知母親已因她的孝心與功德而得解脫。她深受感動，發願救度一切受苦的眾生。\n\n人們常以一句話記住他的願力：「地獄不空，誓不成佛。」所以他以樸素的出家人形象示現，走向苦難最深的地方。手中錫杖震開黑暗之門，杖上的環聲也提醒路上的小蟲讓開；掌中的寶珠照亮前路。\n\n許多家庭來到這座殿堂，追思已故的父母與親人，祝願他們安詳。',
      ms: 'Ksitigarbha (Dizang) ialah bodhisattva ikrar agung. Menurut sutra, dahulu kala beliau seorang gadis Brahmin yang ibunya meninggal dunia selepas menjalani hidup yang lalai. Dalam kesedihan, gadis itu menjual rumahnya untuk membuat persembahan dan berdoa siang dan malam untuk ibunya. Dalam satu penglihatan dia melihat alam penderitaan, lalu mengetahui bahawa ibunya telah pun bebas berkat kebaktiannya. Terharu, dia berikrar untuk membantu setiap makhluk yang menderita.\n\nIkrarnya diingati dalam beberapa patah kata: \u201cSelagi neraka belum kosong, aku tidak akan menjadi Buddha.\u201d Maka beliau muncul sebagai seorang biarawan yang sederhana, berjalan ke tempat penderitaan paling berat. Tongkat bercincinnya membuka pintu kegelapan dan bunyi cincinnya memberi amaran kepada makhluk kecil di jalan; permata di tapak tangannya menerangi jalan.\n\nRamai keluarga datang ke dewan ini untuk mengenang ibu bapa dan orang tersayang yang telah meninggal dunia, dan mendoakan kesejahteraan mereka.',
      ko: '지장보살은 큰 서원의 보살입니다. 경전에 따르면 아주 먼 옛날 그는 한 바라문 집안의 딸이었습니다. 어머니가 인과를 믿지 않고 살다가 세상을 떠나자, 딸은 슬퍼하며 집을 팔아 공양을 올리고 밤낮으로 어머니를 위해 기도했습니다. 어느 날 선정 속에서 고통의 세계를 보았고, 어머니가 딸의 정성으로 이미 벗어났다는 것을 알게 되었습니다. 감동한 그녀는 고통받는 모든 중생을 구하겠다고 서원했습니다.\n\n그 서원은 한마디로 전해집니다. \u201c지옥이 비지 않으면 성불하지 않겠다.\u201d 그래서 그는 소박한 스님의 모습으로, 고통이 가장 깊은 곳을 찾아갑니다. 석장은 어둠의 문을 열고, 고리 소리는 길 위의 작은 생명들에게 비켜 가라고 알립니다. 손바닥의 보주는 길을 밝힙니다.\n\n많은 가족이 이 전각에 와서 세상을 떠난 부모와 가족을 기리며 그들의 평안을 빕니다.',
      ja: '地蔵菩薩は「大願」の菩薩です。経典によれば、遠い昔、地蔵菩薩はバラモンの娘でした。母は因果を信じずに亡くなり、娘は深く悲しんで家を売り、供養をして昼も夜も母のために祈りました。やがて禅定の中で苦しみの世界を見て、母がすでに娘の孝心によって救われていたことを知ります。心を動かされた娘は、苦しむすべての者を救うと誓いました。\n\nその誓いは短い言葉で伝えられています。「地獄が空になるまで、私は仏にならない。」だから地蔵菩薩は素朴な僧の姿で、苦しみの最も深い所へ歩いて行きます。錫杖は闇の門を開き、その輪の音は道の小さな生き物に知らせます。掌の宝珠は道を照らします。\n\n多くの家族がこのお堂を訪れ、亡くなった父母や大切な人をしのび、その安らぎを祈ります。',
    },
    source: {
      en: 'Sutra of the Past Vows of Ksitigarbha Bodhisattva (地藏菩萨本愿经), chapter 1. The one-line vow is the form traditionally quoted in Chinese temples.',
      'zh-Hans': '出处：《地藏菩萨本愿经》第一品。“地狱不空，誓不成佛”是汉传寺院传统的概括说法。',
      'zh-Hant': '出處：《地藏菩薩本願經》第一品。「地獄不空，誓不成佛」是漢傳寺院傳統的概括說法。',
      ms: 'Sumber: Sutra Ikrar Lampau Bodhisattva Ksitigarbha (地藏菩萨本愿经), bab 1. Ikrar satu baris itu ialah bentuk yang lazim dipetik di kuil-kuil Cina.',
      ko: '출전: 『지장보살본원경』 제1품. 한 줄의 서원은 중국 사찰에서 전통적으로 인용되는 요약입니다.',
      ja: '出典：『地蔵菩薩本願経』第一品。一行の誓願は、中国の寺院で伝統的に引かれる要約です。',
    },
  },
  medicine: {
    title: { en: 'The Medicine Buddha and his twelve vows', 'zh-Hans': '药师佛的十二大愿', 'zh-Hant': '藥師佛的十二大願', ms: 'Buddha Penyembuh dan dua belas ikrarnya', ko: '약사여래의 열두 가지 큰 서원', ja: '薬師如来の十二の大願' },
    body: {
      en: 'Far to the east, the sutra says, lies the Pure Land of Lapis Lazuli, where the Medicine Buddha, Bhaisajyaguru, teaches. Before he became a Buddha he made twelve great vows: that his body would be like lapis, clear inside and out, lighting the way for those in darkness; that the sick, the poor and those with no one to turn to would be healed and helped when they hear his name; that no one would go without food or clothing.\n\nHe sits holding a lidded bowl of medicine in his lap. In many temples two bodhisattvas stand beside him, Sunlight and Moonlight, so that healing shines by day and by night.\n\nPeople come here to pray for the health of family and friends, and for the courage to bear illness gently. Healing, the teaching says, is for the mind as well as the body.',
      'zh-Hans': '经中说，东方极远之处有琉璃净土，药师琉璃光如来在那里说法。他成佛以前发下十二大愿：愿身如琉璃，内外明彻，为黑暗中的众生照亮道路；愿病苦、贫穷、无依无靠的人，一闻他的名号便得疗愈与救助；愿众生不缺饮食与衣服。\n\n他端坐着，手托盛满药物的琉璃钵。许多寺院在他身旁供奉日光、月光两位菩萨，象征疗愈的光明日夜不息。\n\n人们来到这里，为家人和朋友的健康祈愿，也祈求有勇气平和地面对病苦。佛法说，疗愈不只是身体的，也是心灵的。',
      'zh-Hant': '經中說，東方極遠之處有琉璃淨土，藥師琉璃光如來在那裡說法。他成佛以前發下十二大願：願身如琉璃，內外明徹，為黑暗中的眾生照亮道路；願病苦、貧窮、無依無靠的人，一聞他的名號便得療癒與救助；願眾生不缺飲食與衣服。\n\n他端坐著，手托盛滿藥物的琉璃缽。許多寺院在他身旁供奉日光、月光兩位菩薩，象徵療癒的光明日夜不息。\n\n人們來到這裡，為家人和朋友的健康祈願，也祈求有勇氣平和地面對病苦。佛法說，療癒不只是身體的，也是心靈的。',
      ms: 'Jauh di timur, kata sutra, terletak Tanah Suci Lapis Lazuli, tempat Buddha Penyembuh, Bhaisajyaguru, mengajar. Sebelum menjadi Buddha beliau membuat dua belas ikrar agung: agar tubuhnya seperti lapis, jernih di dalam dan di luar, menerangi jalan bagi mereka yang dalam kegelapan; agar yang sakit, yang miskin dan yang tiada tempat bergantung sembuh dan dibantu apabila mendengar namanya; agar tiada sesiapa kekurangan makanan atau pakaian.\n\nBeliau duduk memegang mangkuk ubat bertudung di pangkuannya. Di banyak kuil dua bodhisattva berdiri di sisinya, Cahaya Matahari dan Cahaya Bulan, supaya penyembuhan bersinar siang dan malam.\n\nOrang datang ke sini untuk mendoakan kesihatan keluarga dan sahabat, dan memohon keberanian untuk menanggung kesakitan dengan tenang. Menurut ajaran, penyembuhan adalah untuk minda dan juga tubuh.',
      ko: '경전에 따르면 동쪽 아주 먼 곳에 유리광 정토가 있고, 그곳에서 약사유리광여래가 법을 설합니다. 부처가 되기 전에 그는 열두 가지 큰 서원을 세웠습니다. 몸이 유리처럼 안팎이 맑아 어둠 속 중생의 길을 밝히기를, 병들고 가난하고 의지할 곳 없는 이들이 그 이름을 들으면 치유와 도움을 얻기를, 누구도 먹을 것과 입을 것이 모자라지 않기를.\n\n그는 뚜껑 덮인 약그릇을 무릎 위에 들고 앉아 있습니다. 많은 사찰에서는 일광보살과 월광보살이 곁에 서서, 치유의 빛이 낮에도 밤에도 비추게 합니다.\n\n사람들은 이곳에 와서 가족과 친구의 건강을 빌고, 병을 담담히 견딜 용기를 구합니다. 가르침에 따르면 치유는 몸뿐 아니라 마음을 위한 것이기도 합니다.',
      ja: '経典によれば、はるか東に瑠璃光浄土があり、薬師瑠璃光如来がそこで法を説いています。仏になる前、薬師如来は十二の大願を立てました。身体が瑠璃のように内も外も澄みわたり、闇の中にいる者の道を照らすように。病む人、貧しい人、頼る人のない人が、その名を聞いて癒やされ助けられるように。だれも食べ物や着る物に困らないように。\n\n薬師如来はふたのある薬壺をひざに抱いて座っています。多くの寺では日光菩薩と月光菩薩が両脇に立ち、癒やしの光が昼も夜も絶えないことを表します。\n\n人々はここで家族や友人の健康を祈り、病を穏やかに受けとめる勇気を願います。教えでは、癒やしは身体だけでなく心のためのものでもあります。',
    },
    source: {
      en: 'Sutra of the Merits of the Past Vows of the Medicine Master, Lapis Lazuli Light Tathagata (药师琉璃光如来本愿功德经), translated by Xuanzang in the Tang dynasty (vows 2, 7, 11 and 12 paraphrased).',
      'zh-Hans': '出处：唐玄奘译《药师琉璃光如来本愿功德经》（意译第二、七、十一、十二愿）。',
      'zh-Hant': '出處：唐玄奘譯《藥師琉璃光如來本願功德經》（意譯第二、七、十一、十二願）。',
      ms: 'Sumber: Sutra Jasa Ikrar Lampau Guru Penyembuh, Tathagata Cahaya Lapis Lazuli (药师琉璃光如来本愿功德经), terjemahan Xuanzang zaman Tang (ikrar 2, 7, 11 dan 12 secara ringkas).',
      ko: '출전: 당나라 현장 역 『약사유리광여래본원공덕경』 (제2·7·11·12원 의역).',
      ja: '出典：唐・玄奘訳『薬師瑠璃光如来本願功徳経』（第二・七・十一・十二願の意訳）。',
    },
  },
  arhats: {
    title: { en: 'The arhats who stayed in the world', 'zh-Hans': '住世护法的罗汉', 'zh-Hant': '住世護法的羅漢', ms: 'Arhat yang tetap tinggal di dunia', ko: '세상에 머무는 나한', ja: 'この世にとどまる羅漢たち' },
    body: {
      en: 'Arhats (luohan) are disciples of the Buddha who freed their minds from greed, anger and confusion. An old record tells that before the Buddha passed away he asked sixteen great arhats not to leave the world, but to stay among people and protect the teaching until the coming Buddha, Maitreya. Chinese painters and carvers later added two more, and the Eighteen Arhats became favourite companions in temples.\n\nEach has his own character: one tames a dragon, one sits with a tiger, one laughs with long eyebrows, one is lost in thought. They remind us that awakened people come in every shape and temper.\n\nThere is an old custom of counting the arhats: begin at any figure, walk along the rows counting, and see where you stop. That face is a small mirror for the day. Here we walk past all eighteen and bow to each.',
      'zh-Hans': '罗汉是断除了贪、嗔、痴烦恼的佛弟子。古籍记载，佛陀入灭前嘱咐十六位大阿罗汉不要入涅槃，而要留在世间护持佛法，直到未来的弥勒佛出世。后来中国的画家与匠人又添了两位，“十八罗汉”便成了寺院里人们最熟悉的面孔。\n\n每位罗汉都有自己的性情：有的降龙，有的伏虎，有的长眉含笑，有的沉思入定。他们提醒我们：觉悟的人有各种模样与脾气。\n\n民间有“数罗汉”的习俗：从任意一尊开始，沿着行列一路数去，看看停在哪一尊面前，那张面孔就是今天的一面小镜子。在这里，我们走过全部十八尊，向每一位礼敬。',
      'zh-Hant': '羅漢是斷除了貪、嗔、癡煩惱的佛弟子。古籍記載，佛陀入滅前囑咐十六位大阿羅漢不要入涅槃，而要留在世間護持佛法，直到未來的彌勒佛出世。後來中國的畫家與匠人又添了兩位，「十八羅漢」便成了寺院裡人們最熟悉的面孔。\n\n每位羅漢都有自己的性情：有的降龍，有的伏虎，有的長眉含笑，有的沉思入定。他們提醒我們：覺悟的人有各種模樣與脾氣。\n\n民間有「數羅漢」的習俗：從任意一尊開始，沿著行列一路數去，看看停在哪一尊面前，那張面孔就是今天的一面小鏡子。在這裡，我們走過全部十八尊，向每一位禮敬。',
      ms: 'Arhat (luohan) ialah murid Buddha yang telah membebaskan minda daripada tamak, marah dan keliru. Satu catatan lama menceritakan bahawa sebelum Buddha wafat, beliau meminta enam belas arhat agung supaya tidak meninggalkan dunia, tetapi tinggal bersama manusia dan melindungi ajaran sehingga Buddha akan datang, Maitreya. Pelukis dan pengukir Cina kemudian menambah dua lagi, dan Lapan Belas Arhat menjadi teman kesayangan di kuil.\n\nSetiap seorang mempunyai wataknya sendiri: seorang menjinakkan naga, seorang duduk bersama harimau, seorang ketawa dengan kening panjang, seorang tenggelam dalam fikiran. Mereka mengingatkan kita bahawa insan yang tercerah datang dalam pelbagai rupa dan perangai.\n\nAda adat lama mengira arhat: mulakan pada mana-mana patung, berjalan sepanjang barisan sambil mengira, dan lihat di mana anda berhenti. Wajah itu menjadi cermin kecil untuk hari ini. Di sini kita berjalan melepasi kesemua lapan belas dan tunduk hormat kepada setiap seorang.',
      ko: '나한은 탐욕과 성냄과 어리석음에서 마음을 해방한 부처님의 제자입니다. 옛 기록에 따르면 부처님은 열반에 들기 전, 열여섯 큰 아라한에게 세상을 떠나지 말고 사람들 곁에 머물며 미래의 미륵불이 오실 때까지 가르침을 지키라고 부탁하셨습니다. 뒤에 중국의 화가와 조각가들이 두 분을 더해 십팔나한이 사찰에서 가장 친근한 얼굴이 되었습니다.\n\n나한마다 성품이 다릅니다. 용을 길들이는 이, 호랑이와 함께 앉은 이, 긴 눈썹으로 웃는 이, 생각에 잠긴 이. 깨달은 사람도 저마다 모습과 기질이 다르다는 것을 일깨워 줍니다.\n\n나한을 세는 옛 풍습이 있습니다. 아무 상에서나 시작해 줄을 따라 세어 가다가 멈춘 곳의 얼굴을 봅니다. 그 얼굴이 오늘의 작은 거울이 됩니다. 이곳에서는 열여덟 분을 모두 지나며 한 분 한 분께 절합니다.',
      ja: '羅漢は、貪り・怒り・迷いから心を解き放った仏弟子です。古い記録によれば、仏陀は入滅の前に十六人の大阿羅漢に、この世を去らずに人々の間にとどまり、未来の弥勒仏が現れるまで教えを守るよう頼みました。のちに中国の画家や彫り師が二人を加え、十八羅漢は寺で最も親しまれる顔ぶれになりました。\n\n羅漢にはそれぞれの個性があります。龍を鎮める者、虎と座る者、長い眉で笑う者、物思いにふける者。悟った人にもさまざまな姿と気質があることを教えてくれます。\n\n「羅漢を数える」という古い習わしがあります。どの像から始めてもよく、列に沿って数えながら歩き、止まった所の顔を見ます。その顔が今日の小さな鏡です。ここでは十八体すべての前を歩き、一体ずつ礼拝します。',
    },
    source: {
      en: 'Record of the Abiding of the Dharma spoken by the Great Arhat Nandimitra (法住记), translated by Xuanzang; the two added arhats and the counting custom are Chinese folk tradition.',
      'zh-Hans': '出处：唐玄奘译《大阿罗汉难提蜜多罗所说法住记》；增为十八位及“数罗汉”的习俗出自中国民间传统。',
      'zh-Hant': '出處：唐玄奘譯《大阿羅漢難提蜜多羅所說法住記》；增為十八位及「數羅漢」的習俗出自中國民間傳統。',
      ms: 'Sumber: Catatan Kekalnya Dharma oleh Arhat Agung Nandimitra (法住记), terjemahan Xuanzang; dua arhat tambahan dan adat mengira arhat ialah tradisi rakyat Cina.',
      ko: '출전: 현장 역 『대아라한난제밀다라소설법주기』. 두 분을 더한 십팔나한과 나한을 세는 풍습은 중국 민간 전통입니다.',
      ja: '出典：玄奘訳『大阿羅漢難提蜜多羅所説法住記』。二人を加えた十八羅漢と羅漢を数える習わしは中国の民間の伝統です。',
    },
  },
  drum: {
    title: { en: 'Morning bell, evening drum', 'zh-Hans': '晨钟暮鼓', 'zh-Hant': '晨鐘暮鼓', ms: 'Loceng pagi, gendang petang', ko: '새벽 종, 저녁 북', ja: '朝の鐘、夕べの太鼓' },
    body: {
      en: 'In Chinese monasteries the bell tower and the drum tower stand as a pair. An old saying speaks of \u201cthe morning bell and the evening drum\u201d: the bell leads at dawn and the drum at dusk, and each time the two answer each other to call the community together.\n\nThe sutras speak of \u201cbeating the great drum of the Dharma\u201d, a sound that wakes sleepers and carries far, like the teaching itself. So the great drum here is called the Dharma drum. Its deep, steady beat is felt as much as heard.\n\nStrike it slowly, listen to the sound roll out over the roofs, and let your own breath slow with it.',
      'zh-Hans': '中国寺院里，钟楼与鼓楼总是成对而立。古语说“晨钟暮鼓”：清晨以钟声为先，黄昏以鼓声为先，钟鼓相应，召集大众上殿。\n\n经中说“击大法鼓”，鼓声能唤醒沉睡的人，远远传开，就像佛法本身。所以这面大鼓称为法鼓。它低沉而稳定的鼓声，不只听得见，也感受得到。\n\n请慢慢地击鼓，听鼓声越过屋顶滚滚而去，让自己的呼吸也随之放缓。',
      'zh-Hant': '中國寺院裡，鐘樓與鼓樓總是成對而立。古語說「晨鐘暮鼓」：清晨以鐘聲為先，黃昏以鼓聲為先，鐘鼓相應，召集大眾上殿。\n\n經中說「擊大法鼓」，鼓聲能喚醒沉睡的人，遠遠傳開，就像佛法本身。所以這面大鼓稱為法鼓。它低沉而穩定的鼓聲，不只聽得見，也感受得到。\n\n請慢慢地擊鼓，聽鼓聲越過屋頂滾滾而去，讓自己的呼吸也隨之放緩。',
      ms: 'Di biara-biara Cina, menara loceng dan menara gendang berdiri berpasangan. Pepatah lama menyebut \u201cloceng pagi, gendang petang\u201d: loceng mendahului pada waktu subuh dan gendang pada waktu senja, dan setiap kali kedua-duanya saling menyahut untuk memanggil komuniti berhimpun.\n\nSutra menyebut \u201cmemalu gendang agung Dharma\u201d, bunyi yang membangunkan yang tidur dan bergema jauh, seperti ajaran itu sendiri. Maka gendang besar di sini dipanggil gendang Dharma. Paluannya yang dalam dan tetap dirasai sama seperti didengar.\n\nPalulah perlahan-lahan, dengar bunyinya bergulung melepasi bumbung, dan biarkan nafas anda turut menjadi perlahan.',
      ko: '중국 사찰에서는 종루와 고루가 짝을 이루어 섭니다. "새벽 종, 저녁 북"이라는 옛말처럼, 새벽에는 종이 먼저 울리고 저녁에는 북이 먼저 울리며, 그때마다 종과 북이 서로 화답해 대중을 법당으로 부릅니다.\n\n경전은 "큰 법고를 친다"고 말합니다. 잠든 이를 깨우고 멀리 퍼지는 소리, 바로 가르침과 같은 소리입니다. 그래서 이곳의 큰북을 법고라 부릅니다. 낮고 고른 북소리는 귀로 듣는 만큼 몸으로도 느껴집니다.\n\n천천히 치고, 소리가 지붕 너머로 굴러가는 것을 들으며 호흡도 함께 느려지게 해 보세요.',
      ja: '中国の寺院では、鐘楼と鼓楼が対になって建っています。「晨鐘暮鼓（朝の鐘、夕べの太鼓）」という古い言葉のとおり、夜明けには鐘が先に、日暮れには太鼓が先に鳴り、そのたびに鐘と太鼓が応え合って僧たちを集めます。\n\n経典は「大いなる法の太鼓を打つ」と説きます。眠る者を目覚めさせ遠くまで届く音、まさに教えそのもののような音です。そこでこの大太鼓は法鼓と呼ばれます。低く安定した響きは、耳で聞くだけでなく身体でも感じられます。\n\nゆっくりと打ち、音が屋根を越えて転がっていくのを聞き、自分の呼吸もゆるやかにしてみましょう。',
    },
    source: {
      en: '\u201cBeat the great Dharma drum\u201d (击大法鼓): Lotus Sutra, chapter 1. \u201cMorning bell, evening drum\u201d (晨钟暮鼓) is a traditional Chinese saying; monasteries differ in their exact routine.',
      'zh-Hans': '出处：“击大法鼓”见《妙法莲华经·序品》；“晨钟暮鼓”为中国传统说法，各寺院的具体规矩不尽相同。',
      'zh-Hant': '出處：「擊大法鼓」見《妙法蓮華經·序品》；「晨鐘暮鼓」為中國傳統說法，各寺院的具體規矩不盡相同。',
      ms: 'Sumber: \u201cMemalu gendang agung Dharma\u201d (击大法鼓): Sutra Teratai, bab 1. \u201cLoceng pagi, gendang petang\u201d (晨钟暮鼓) ialah pepatah tradisional Cina; amalan setiap biara berbeza-beza.',
      ko: '출전: "큰 법고를 친다(击大法鼓)"는 『묘법연화경』 서품. "새벽 종, 저녁 북(晨钟暮鼓)"은 중국의 전통적인 말이며, 사찰마다 의식 순서는 조금씩 다릅니다.',
      ja: '出典：「大法鼓を撃つ（击大法鼓）」は『妙法蓮華経』序品。「晨鐘暮鼓」は中国の伝統的な言い回しで、寺ごとに作法は少しずつ異なります。',
    },
  },
  teahouse: {
    title: { en: 'Go and have some tea', 'zh-Hans': '吃茶去', 'zh-Hant': '吃茶去', ms: 'Pergilah minum teh', ko: '차나 한잔 마시게', ja: '喫茶去' },
    body: {
      en: 'A monk once came to the Chan master Zhaozhou. \u201cHave you been here before?\u201d asked the master. \u201cYes.\u201d \u201cGo and have some tea.\u201d Another monk came. \u201cHave you been here before?\u201d \u201cNo.\u201d \u201cGo and have some tea.\u201d The temple steward was puzzled: \u201cWhy do you tell them both the same thing?\u201d \u201cSteward!\u201d called Zhaozhou. \u201cYes?\u201d \u201cGo and have some tea.\u201d\n\nTea has been part of Chan monastery life for more than a thousand years. It kept monks awake through long meditation, and serving it became a practice in itself. People say that Chan and tea are one taste.\n\nHere, simply make tea, hold the cup in both hands, and taste it fully. Nothing more is needed.',
      'zh-Hans': '有僧人来参访赵州禅师。禅师问：“曾到此间吗？”僧答：“曾到。”禅师说：“吃茶去。”又有一僧来，禅师问：“曾到此间吗？”僧答：“不曾到。”禅师说：“吃茶去。”院主不解：“为什么曾到也吃茶去，不曾到也吃茶去？”禅师唤：“院主！”院主应诺。禅师说：“吃茶去。”\n\n一千多年来，茶一直是禅寺生活的一部分。它帮助僧人在长时间的禅坐中保持清醒，奉茶本身也成了一种修行。人们说：禅茶一味。\n\n在这里，只要泡一壶茶，双手捧起茶杯，细细品尝。别的都不需要。',
      'zh-Hant': '有僧人來參訪趙州禪師。禪師問：「曾到此間嗎？」僧答：「曾到。」禪師說：「吃茶去。」又有一僧來，禪師問：「曾到此間嗎？」僧答：「不曾到。」禪師說：「吃茶去。」院主不解：「為什麼曾到也吃茶去，不曾到也吃茶去？」禪師喚：「院主！」院主應諾。禪師說：「吃茶去。」\n\n一千多年來，茶一直是禪寺生活的一部分。它幫助僧人在長時間的禪坐中保持清醒，奉茶本身也成了一種修行。人們說：禪茶一味。\n\n在這裡，只要泡一壺茶，雙手捧起茶杯，細細品嚐。別的都不需要。',
      ms: 'Seorang biarawan pernah datang kepada guru Chan, Zhaozhou. \u201cPernahkah kamu datang ke sini?\u201d tanya guru itu. \u201cPernah.\u201d \u201cPergilah minum teh.\u201d Seorang lagi biarawan datang. \u201cPernahkah kamu datang ke sini?\u201d \u201cTidak pernah.\u201d \u201cPergilah minum teh.\u201d Pengurus kuil hairan: \u201cMengapa guru berkata perkara yang sama kepada kedua-duanya?\u201d \u201cPengurus!\u201d panggil Zhaozhou. \u201cYa?\u201d \u201cPergilah minum teh.\u201d\n\nTeh telah menjadi sebahagian daripada kehidupan biara Chan selama lebih seribu tahun. Ia membantu para biarawan kekal berjaga sepanjang meditasi yang panjang, dan menghidangkannya menjadi satu amalan. Orang berkata Chan dan teh adalah satu rasa.\n\nDi sini, buatlah teh, pegang cawan dengan kedua-dua tangan, dan rasai sepenuhnya. Tiada apa lagi yang diperlukan.',
      ko: '한 스님이 조주 선사를 찾아왔습니다. 선사가 물었습니다. "여기 와 본 적이 있는가?" "있습니다." "차나 한잔 마시게." 또 한 스님이 왔습니다. "여기 와 본 적이 있는가?" "없습니다." "차나 한잔 마시게." 원주가 의아해 물었습니다. "어째서 두 사람에게 똑같이 말씀하십니까?" 선사가 불렀습니다. "원주!" "예." "차나 한잔 마시게."\n\n천 년이 넘도록 차는 선원 생활의 일부였습니다. 긴 좌선 동안 깨어 있게 해 주었고, 차를 대접하는 일 자체가 수행이 되었습니다. 사람들은 선과 차는 한 맛이라고 말합니다.\n\n이곳에서는 그저 차를 우리고, 두 손으로 잔을 들고, 온전히 맛보세요. 그 밖에는 필요한 것이 없습니다.',
      ja: 'ある僧が趙州禅師を訪ねました。「ここに来たことがあるか」と禅師。「あります」「喫茶去（お茶でも飲んでいきなさい）」。別の僧が来ました。「ここに来たことがあるか」「ありません」「喫茶去」。院主が不思議に思って尋ねました。「なぜどちらにも同じことをおっしゃるのですか」。禅師は「院主よ」と呼び、院主が「はい」と答えると、「喫茶去」。\n\n千年以上にわたり、茶は禅寺の暮らしの一部でした。長い坐禅のあいだ僧を目覚めさせ、茶をいれること自体が修行になりました。禅と茶は一つの味、と言われます。\n\nここではただ茶をいれ、両手で茶碗を持ち、心ゆくまで味わってください。ほかには何もいりません。',
    },
    source: {
      en: 'The dialogue of Chan master Zhaozhou Congshen (778\u2013897) as recorded in the Compendium of the Five Lamps (五灯会元). \u201cChan and tea are one taste\u201d (禅茶一味) is a later traditional saying.',
      'zh-Hans': '出处：赵州从谂禅师（778–897）“吃茶去”公案，见《五灯会元》；“禅茶一味”为后世流传的说法。',
      'zh-Hant': '出處：趙州從諗禪師（778–897）「吃茶去」公案，見《五燈會元》；「禪茶一味」為後世流傳的說法。',
      ms: 'Sumber: dialog guru Chan Zhaozhou Congshen (778\u2013897) seperti dicatat dalam Himpunan Lima Pelita (五灯会元). \u201cChan dan teh satu rasa\u201d (禅茶一味) ialah pepatah tradisional yang kemudian.',
      ko: '출전: 조주종심 선사(778–897)의 "끽다거" 공안, 『오등회원』. "선과 차는 한 맛(禅茶一味)"은 후대에 전해진 말입니다.',
      ja: '出典：趙州従諗禅師（778–897）の「喫茶去」の公案、『五灯会元』。「禅茶一味」は後世に伝わる言葉です。',
    },
  },
  dining: {
    title: { en: 'The five contemplations', 'zh-Hans': '食存五观', 'zh-Hant': '食存五觀', ms: 'Lima renungan', ko: '공양의 다섯 가지 관', ja: '食事の五観' },
    body: {
      en: 'Monastery dining halls are often called the Hall of Five Contemplations. Before eating, the community recalls five thoughts: the work that brought this food, and where it came from; whether my own conduct deserves the offering; guarding the mind against greed; taking food as good medicine that keeps the body well; and accepting it in order to follow the path.\n\nMeals are eaten together and in silence, and nothing is wasted. Plain vegetarian food, cooked with care, is itself an offering of kindness to all living beings.\n\nTake a seat at the long table and pause for the five contemplations before you eat.',
      'zh-Hans': '寺院的斋堂常被称为“五观堂”。用斋之前，大众先默念五种观想：这份食物来之不易，想一想它从哪里来；反省自己的德行，是否配得上这份供养；守护自心，远离贪等过失；把食物当作良药，滋养身体；为了成就道业，才接受这份饮食。\n\n大家一同用斋，安静无声，不浪费一粒米。用心烹煮的清淡素食，本身就是对一切众生的一份慈悲。\n\n请在长桌旁坐下，用斋之前，先作五观。',
      'zh-Hant': '寺院的齋堂常被稱為「五觀堂」。用齋之前，大眾先默念五種觀想：這份食物來之不易，想一想它從哪裡來；反省自己的德行，是否配得上這份供養；守護自心，遠離貪等過失；把食物當作良藥，滋養身體；為了成就道業，才接受這份飲食。\n\n大家一同用齋，安靜無聲，不浪費一粒米。用心烹煮的清淡素食，本身就是對一切眾生的一份慈悲。\n\n請在長桌旁坐下，用齋之前，先作五觀。',
      ms: 'Dewan makan biara sering dipanggil Dewan Lima Renungan. Sebelum makan, komuniti mengingati lima fikiran: usaha yang membawa makanan ini dan dari mana ia datang; adakah kelakuan sendiri layak menerima persembahan ini; menjaga minda daripada tamak; menerima makanan sebagai ubat yang menjaga tubuh; dan menerimanya untuk mengikuti jalan kebenaran.\n\nMakanan dinikmati bersama dan dalam senyap, dan tiada yang dibazirkan. Makanan vegetarian yang ringkas, dimasak dengan teliti, ialah persembahan kasih sayang kepada semua makhluk.\n\nDuduklah di meja panjang dan berhenti sejenak untuk lima renungan sebelum makan.',
      ko: '사찰의 공양간은 흔히 "오관당"이라 불립니다. 공양 전에 대중은 다섯 가지를 생각합니다. 이 음식이 오기까지의 수고와 그 내력, 나의 덕행이 이 공양을 받을 만한지, 탐욕 등 허물을 막고 마음을 지키는 것, 음식을 몸을 지키는 좋은 약으로 여기는 것, 그리고 도를 이루기 위해 이 음식을 받는다는 것.\n\n공양은 함께, 말없이 하며 아무것도 남기지 않습니다. 정성껏 지은 소박한 채식은 그 자체로 모든 생명에게 올리는 자비입니다.\n\n긴 상 앞에 앉아, 공양 전에 다섯 가지 관을 해 보세요.',
      ja: '寺の食堂はしばしば「五観堂」と呼ばれます。食事の前、僧たちは五つのことを思います。この食事が届くまでの手間とその来たところ、自分の行いがこの供養にふさわしいか、貪りから心を守ること、食事を身体を養う良薬とすること、そして道を成就するためにいただくこと。\n\n食事は皆で黙っていただき、何も無駄にしません。心をこめて調えた質素な精進料理は、それ自体があらゆる命への思いやりの供養です。\n\n長い食卓に座り、食べる前に五観を念じてみましょう。',
    },
    source: {
      en: 'The five contemplations at meals (食存五观), traditionally traced to the Tang-dynasty Vinaya master Daoxuan (596\u2013667) and recited in Chinese monasteries today.',
      'zh-Hans': '出处：“食存五观”，传统上溯源于唐代律宗道宣律师（596–667），至今仍在汉传寺院诵念。',
      'zh-Hant': '出處：「食存五觀」，傳統上溯源於唐代律宗道宣律師（596–667），至今仍在漢傳寺院誦念。',
      ms: 'Sumber: lima renungan ketika makan (食存五观), secara tradisi dikaitkan dengan guru Vinaya zaman Tang, Daoxuan (596\u2013667), dan masih dibaca di biara Cina hari ini.',
      ko: '출전: "식존오관(食存五观)", 전통적으로 당나라 율사 도선(596–667)에게서 비롯된 것으로 보며 오늘날에도 중국 사찰에서 염송합니다.',
      ja: '出典：「食存五観」。伝統的に唐代の律師・道宣（596–667）に由来するとされ、今も中国の寺院で唱えられています。',
    },
  },
  guest: {
    title: { en: 'The guest hall', 'zh-Hans': '客堂', 'zh-Hant': '客堂', ms: 'Dewan tetamu', ko: '객당', ja: '客殿' },
    body: {
      en: 'Every traditional monastery has a guest hall, kept by the guest master. Here visitors are welcomed, questions are answered, and travelling monks arrive to \u201chang up their bowl and robe\u201d, asking to stay for a time. The guest master knows the rules of the house and the way to every hall.\n\nA monastery has always been a place of hospitality: whoever arrives is offered a seat and a cup of tea before anything else.\n\nIf you are new here, you are welcome. Ask anything, look through your temple passport, and rest a while before you go on.',
      'zh-Hans': '传统寺院都有一座客堂，由知客师负责。来访的人在这里受到接待、得到解答，云游的僧人也在这里“挂单”，请求暂住一段时间。知客师熟悉寺里的规矩，也知道通往每一座殿堂的路。\n\n寺院向来是好客的地方：无论谁来，先请坐，奉上一杯茶。\n\n如果你是第一次来，欢迎你。有什么问题都可以问，看看你的寺院护照，歇一歇再继续走。',
      'zh-Hant': '傳統寺院都有一座客堂，由知客師負責。來訪的人在這裡受到接待、得到解答，雲遊的僧人也在這裡「掛單」，請求暫住一段時間。知客師熟悉寺裡的規矩，也知道通往每一座殿堂的路。\n\n寺院向來是好客的地方：無論誰來，先請坐，奉上一杯茶。\n\n如果你是第一次來，歡迎你。有什麼問題都可以問，看看你的寺院護照，歇一歇再繼續走。',
      ms: 'Setiap biara tradisional mempunyai dewan tetamu yang dijaga oleh guru penyambut tetamu. Di sini pelawat disambut, soalan dijawab, dan biarawan pengembara tiba untuk \u201cmenggantung mangkuk dan jubah\u201d mereka, memohon untuk tinggal seketika. Guru penyambut mengetahui peraturan rumah dan jalan ke setiap dewan.\n\nBiara sentiasa menjadi tempat yang meraikan tetamu: sesiapa yang tiba dipelawa duduk dan dihidangkan secawan teh terlebih dahulu.\n\nJika anda baru di sini, selamat datang. Tanyalah apa sahaja, lihat pasport kuil anda, dan berehatlah sebentar sebelum meneruskan perjalanan.',
      ko: '전통 사찰에는 지객 스님이 맡아 보는 객당이 있습니다. 이곳에서 방문객을 맞이하고 물음에 답하며, 행각하는 스님들은 "방부를 들이고" 한동안 머물기를 청합니다. 지객 스님은 절의 규칙과 모든 전각으로 가는 길을 잘 압니다.\n\n사찰은 언제나 손님을 반기는 곳이었습니다. 누가 오든 먼저 자리를 권하고 차 한 잔을 내어 줍니다.\n\n처음 오셨다면 환영합니다. 무엇이든 물어보고, 사찰 여권을 살펴보고, 잠시 쉬었다가 가세요.',
      ja: '伝統的な寺には、知客の僧が預かる客殿があります。ここで訪れた人を迎え、問いに答え、行脚の僧は「掛搭（かた）」をして、しばらく滞在させてほしいと願い出ます。知客はこの寺のきまりと、すべてのお堂への道を知っています。\n\n寺はいつも客をもてなす場所でした。だれが来ても、まず席を勧め、一杯のお茶を出します。\n\n初めての方も、ようこそ。何でも尋ね、お寺のパスポートを眺め、少し休んでから先へ進んでください。',
    },
    source: {
      en: 'Customs of Chinese monasteries. The guest master (知客) is one of the offices listed in the Imperial Edition of the Pure Rules of Baizhang (敕修百丈清规).',
      'zh-Hans': '出处：汉传寺院的传统规矩；“知客”为《敕修百丈清规》所列的僧职之一。',
      'zh-Hant': '出處：漢傳寺院的傳統規矩；「知客」為《敕修百丈清規》所列的僧職之一。',
      ms: 'Sumber: adat biara Cina. Guru penyambut tetamu (知客) ialah salah satu jawatan yang disenaraikan dalam Peraturan Suci Baizhang, Edisi Diraja (敕修百丈清规).',
      ko: '출전: 중국 사찰의 전통 규범. 지객(知客)은 『칙수백장청규』에 실린 소임 가운데 하나입니다.',
      ja: '出典：中国の寺院の伝統的な規則。知客は『勅修百丈清規』に挙げられる役職の一つです。',
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Strings: the three new practices, and Little Lotus's etiquette notes for the new zones
// ---------------------------------------------------------------------------------------------------------------
export const HALL_DICTS: Record<Lang, Record<string, string>> = {
  en: {
    'action.drum': 'Strike the drum', 'action.arhats': 'Count the arhats', 'action.meal': 'Five contemplations',
    'act.drumHint': 'Three slow beats. Feel each one roll out before the next.',
    'act.arhatsHint': 'Arhat {n} of {total}. Bow, then walk on to the next.',
    'done.drum': 'The last beat rolls away over the roofs.',
    'done.arhats': 'You have walked past all eighteen arhats and bowed to each one.',
    'done.meal': 'With these five thoughts, a simple meal becomes a practice.',
    'meal.c1': 'I think of the work it took to bring this food, and where it came from.',
    'meal.c2': 'I reflect on my own conduct, and whether I deserve this offering.',
    'meal.c3': 'I guard my mind against greed and other faults.',
    'meal.c4': 'I take this food as good medicine, to keep my body well.',
    'meal.c5': 'I accept this food in order to follow the path.',
    'lotus.et.drum': 'Strike the drum slowly and evenly, and let each beat roll away before the next.',
    'lotus.et.arhats': 'Walk along the rows quietly. Counting the arhats is a gentle custom: bow to each one as you pass.',
    'lotus.et.healing': 'Here people pray for the health of those they love. A quiet wish for someone who is unwell is a kind offering.',
    'lotus.et.guandi': 'Lord Guan stands for keeping your word. Bow once, and think of one promise you mean to keep.',
    'lotus.et.dining': 'Meals here are eaten in silence. Take only what you will finish, and give thanks before you eat.',
    'lotus.et.guest': 'Guests are welcome here. Greet the guest master with palms together, and ask anything you like.',
  },
  'zh-Hans': {
    'action.drum': '击鼓', 'action.arhats': '数罗汉', 'action.meal': '食存五观',
    'act.drumHint': '缓缓击三下，让每一声都滚滚传开再击下一声。',
    'act.arhatsHint': '第 {n} 尊，共 {total} 尊。礼敬后走向下一尊。',
    'done.drum': '最后一声鼓响越过屋顶，渐渐远去。',
    'done.arhats': '你走过了全部十八尊罗汉，向每一位都礼敬了。',
    'done.meal': '心存五观，一顿简单的饭也成了修行。',
    'meal.c1': '计功多少，量彼来处。', 'meal.c2': '忖己德行，全缺应供。', 'meal.c3': '防心离过，贪等为宗。',
    'meal.c4': '正事良药，为疗形枯。', 'meal.c5': '为成道业，应受此食。',
    'lotus.et.drum': '击鼓要慢而均匀，让每一声都传开了再击下一声。',
    'lotus.et.arhats': '沿着罗汉的行列静静地走。数罗汉是温和的习俗：经过每一尊时都礼敬一下。',
    'lotus.et.healing': '人们在这里为所爱的人祈求健康。为生病的人静静地许一个愿，就是一份温暖的供养。',
    'lotus.et.guandi': '关圣帝君代表信守诺言。礼敬一下，想一个你愿意守住的承诺。',
    'lotus.et.dining': '在这里用斋要保持安静。取用自己吃得完的份量，吃之前先心怀感恩。',
    'lotus.et.guest': '这里欢迎每一位客人。合掌向知客师问好，有什么都可以问。',
  },
  'zh-Hant': {
    'action.drum': '擊鼓', 'action.arhats': '數羅漢', 'action.meal': '食存五觀',
    'act.drumHint': '緩緩擊三下，讓每一聲都滾滾傳開再擊下一聲。',
    'act.arhatsHint': '第 {n} 尊，共 {total} 尊。禮敬後走向下一尊。',
    'done.drum': '最後一聲鼓響越過屋頂，漸漸遠去。',
    'done.arhats': '你走過了全部十八尊羅漢，向每一位都禮敬了。',
    'done.meal': '心存五觀，一頓簡單的飯也成了修行。',
    'meal.c1': '計功多少，量彼來處。', 'meal.c2': '忖己德行，全缺應供。', 'meal.c3': '防心離過，貪等為宗。',
    'meal.c4': '正事良藥，為療形枯。', 'meal.c5': '為成道業，應受此食。',
    'lotus.et.drum': '擊鼓要慢而均勻，讓每一聲都傳開了再擊下一聲。',
    'lotus.et.arhats': '沿著羅漢的行列靜靜地走。數羅漢是溫和的習俗：經過每一尊時都禮敬一下。',
    'lotus.et.healing': '人們在這裡為所愛的人祈求健康。為生病的人靜靜地許一個願，就是一份溫暖的供養。',
    'lotus.et.guandi': '關聖帝君代表信守諾言。禮敬一下，想一個你願意守住的承諾。',
    'lotus.et.dining': '在這裡用齋要保持安靜。取用自己吃得完的份量，吃之前先心懷感恩。',
    'lotus.et.guest': '這裡歡迎每一位客人。合掌向知客師問好，有什麼都可以問。',
  },
  ms: {
    'action.drum': 'Palu gendang', 'action.arhats': 'Kira arhat', 'action.meal': 'Lima renungan',
    'act.drumHint': 'Tiga paluan perlahan. Rasai setiap bunyi bergulung sebelum yang seterusnya.',
    'act.arhatsHint': 'Arhat {n} daripada {total}. Tunduk hormat, kemudian teruskan ke yang seterusnya.',
    'done.drum': 'Paluan terakhir bergulung pergi melepasi bumbung.',
    'done.arhats': 'Anda telah melepasi kesemua lapan belas arhat dan tunduk hormat kepada setiap seorang.',
    'done.meal': 'Dengan lima renungan ini, hidangan yang ringkas menjadi satu amalan.',
    'meal.c1': 'Saya mengenang usaha yang membawa makanan ini, dan dari mana ia datang.',
    'meal.c2': 'Saya merenung kelakuan saya, adakah saya layak menerima persembahan ini.',
    'meal.c3': 'Saya menjaga minda daripada tamak dan kesalahan lain.',
    'meal.c4': 'Saya menerima makanan ini sebagai ubat yang baik untuk menjaga tubuh.',
    'meal.c5': 'Saya menerima makanan ini untuk mengikuti jalan kebenaran.',
    'lotus.et.drum': 'Palu gendang perlahan-lahan dan sekata, dan biarkan setiap bunyi reda sebelum yang seterusnya.',
    'lotus.et.arhats': 'Berjalanlah dengan tenang di sepanjang barisan. Mengira arhat ialah adat yang lembut: tunduk hormat kepada setiap seorang semasa melintas.',
    'lotus.et.healing': 'Di sini orang mendoakan kesihatan insan tersayang. Doa yang tenang untuk seseorang yang sakit ialah persembahan yang baik.',
    'lotus.et.guandi': 'Dewa Guan melambangkan orang yang menepati janji. Tunduk sekali, dan fikirkan satu janji yang mahu anda tepati.',
    'lotus.et.dining': 'Makanan di sini dinikmati dalam senyap. Ambil hanya yang dapat dihabiskan, dan bersyukurlah sebelum makan.',
    'lotus.et.guest': 'Tetamu dialu-alukan di sini. Sapa guru penyambut dengan kedua tapak tangan dirapatkan, dan tanyalah apa sahaja.',
  },
  ko: {
    'action.drum': '법고 치기', 'action.arhats': '나한 세기', 'action.meal': '오관게',
    'act.drumHint': '천천히 세 번. 소리가 굴러가는 것을 느낀 뒤 다음을 칩니다.',
    'act.arhatsHint': '{total}분 가운데 {n}번째 나한. 절하고 다음 분께 갑니다.',
    'done.drum': '마지막 북소리가 지붕 너머로 굴러갑니다.',
    'done.arhats': '열여덟 나한을 모두 지나며 한 분 한 분께 절했습니다.',
    'done.meal': '다섯 가지 관으로, 소박한 공양도 수행이 됩니다.',
    'meal.c1': '이 음식이 오기까지의 수고와 그 내력을 헤아립니다.',
    'meal.c2': '나의 덕행이 이 공양을 받을 만한지 돌아봅니다.',
    'meal.c3': '탐욕 등 허물을 막고 마음을 지킵니다.',
    'meal.c4': '이 음식을 몸을 지키는 좋은 약으로 여깁니다.',
    'meal.c5': '도를 이루기 위해 이 음식을 받습니다.',
    'lotus.et.drum': '북은 천천히 고르게 치고, 소리가 잦아든 뒤에 다음을 치세요.',
    'lotus.et.arhats': '나한 줄을 따라 조용히 걸으세요. 나한 세기는 정다운 풍습이에요. 지날 때마다 한 분씩 절해요.',
    'lotus.et.healing': '이곳에서는 사랑하는 이의 건강을 빌어요. 아픈 사람을 위한 조용한 소원은 따뜻한 공양이에요.',
    'lotus.et.guandi': '관성제군은 약속을 지키는 마음을 상징합니다. 한 번 절하고, 지키고 싶은 약속 하나를 떠올려 보세요.',
    'lotus.et.dining': '이곳의 공양은 말없이 해요. 다 먹을 만큼만 덜고, 먹기 전에 감사해요.',
    'lotus.et.guest': '이곳은 손님을 반기는 곳이에요. 합장하고 지객 스님께 인사한 뒤 무엇이든 물어보세요.',
  },
  ja: {
    'action.drum': '太鼓を打つ', 'action.arhats': '羅漢を数える', 'action.meal': '五観の偈',
    'act.drumHint': 'ゆっくり三打。響きが転がっていくのを感じてから次を打ちます。',
    'act.arhatsHint': '{total}体のうち{n}体目の羅漢。礼拝して次へ進みます。',
    'done.drum': '最後の響きが屋根を越えて遠ざかっていきます。',
    'done.arhats': '十八体の羅漢すべての前を歩き、一体ずつ礼拝しました。',
    'done.meal': '五つの思いとともに、質素な食事も修行になります。',
    'meal.c1': 'この食事が届くまでの多くの手間と、その来たところを思います。',
    'meal.c2': '自分の行いが、この供養を受けるにふさわしいかを省みます。',
    'meal.c3': '貪りなどの過ちから心を守ります。',
    'meal.c4': 'この食事を、身体を養う良薬としていただきます。',
    'meal.c5': '道を成就するために、この食事をいただきます。',
    'lotus.et.drum': '太鼓はゆっくり均等に打ち、響きが消えてから次を打ちましょう。',
    'lotus.et.arhats': '羅漢の列に沿って静かに歩きましょう。羅漢を数えるのは穏やかな習わしです。通るたびに一体ずつ礼拝します。',
    'lotus.et.healing': 'ここでは大切な人の健康を祈ります。病む人へのひそかな願いは、温かな供養です。',
    'lotus.et.guandi': '関聖帝君は約束を守る心の象徴です。一度お辞儀をして、守りたい約束を一つ思い浮かべてください。',
    'lotus.et.dining': 'ここでの食事は静かにいただきます。食べきれる分だけ取り、食べる前に感謝しましょう。',
    'lotus.et.guest': 'ここはお客を歓迎する場所です。合掌して知客の僧にあいさつし、何でも尋ねてください。',
  },
};
