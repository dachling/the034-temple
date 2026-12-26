import type { Lang, StructureDef, Vec2, ZoneDef } from '../../engine/types';

// Phase 6: cooperative practice. Visitors in the same room do something together, relayed by the temple server
// (server/coop.ts), which holds each room's counts for the Malaysian day and checks every message.
//  · 共燃心灯 Lamps together: a stand of 108 lamps inside the 大雄宝殿, front left. Each visitor may light a few
//    lamps a minute; when the room's lamps reach the target everyone present receives a verse and a passport seal,
//    the stand shines in full for a while, and a new round begins.
//  · 绕塔 Round the pagoda together: clockwise laps of everyone present add up; three shared laps complete it.
//  · Bowing together: two or more visitors bowing at the same altar within a few seconds hear a soft bowl.
// Nothing personal is kept: the server counts lamps and laps per room, never who lit or walked them.

export const COOP = {
  /** the lamp stand: inside the Main Buddha Hall, beside the entrance on the left (hall floor at y 0.9) */
  lampStand: [-8.5, -31.5] as Vec2,
  lampY: 0.9,
  /** lamps on the stand, and the room's target (the server can lower the target for tests: COOP_LAMP_TARGET) */
  lamps: 108,
  lampTarget: 108,
  /** the temple's bank of lamps, along the west wall of the same hall: every lamp lit today in any room (Task 14) */
  bank: [-11.15, -35.2] as Vec2,
  bankLamps: 300,
  /** each visitor may light this many lamps a minute (checked by the server) */
  lampsPerMinute: 3,
  /** a visitor must stand within this distance of the stand to light a lamp (metres) */
  lampReach: 6,
  /** how long the full stand shines after the target is reached (seconds) */
  glowSeconds: 60,
  /** the pagoda (same as the temple config) and the ring where laps count */
  pagoda: [22, 30] as Vec2,
  ringMin: 4,
  ringMax: 16,
  lapTarget: 3,
  /** a lap shorter than this is not counted (seconds; a brisk walk round the ring takes longer) */
  minLapSeconds: 8,
  /** bows at the same altar within this window are bows together (seconds) */
  bowWindow: 6,
  /** bowing together: the others must be this close (metres) */
  bowReach: 15,
};

export const COOP_ZONE: ZoneDef = {
  id: 'lamps',
  name: { en: 'Lamps Together', 'zh-Hans': '共燃心灯', 'zh-Hant': '共燃心燈', ms: 'Pelita Bersama', ko: '함께 밝히는 마음등', ja: 'ともに灯す心の灯' },
  center: COOP.lampStand, radius: 3.2, actions: ['lamps'],
  stand: [COOP.lampStand[0], COOP.lampStand[1] + 1.9], face: COOP.lampStand,
};
export const COOP_STRUCTURES: StructureDef[] = [
  // the stand itself is static (merged with the temple); only its flames are live
  { type: 'lampStand', pos: COOP.lampStand, params: { y: COOP.lampY, lamps: COOP.lamps } },
  { type: 'lampFlames', pos: COOP.lampStand, params: { y: COOP.lampY, lamps: COOP.lamps, id: 'lampFlames' } },
  { type: 'lampBank', pos: COOP.bank, rot: Math.PI / 2, params: { y: COOP.lampY, lamps: COOP.bankLamps } },
  { type: 'lampBankLights', pos: COOP.bank, rot: Math.PI / 2, params: { y: COOP.lampY, lamps: COOP.bankLamps, id: 'lampBank' } },
];
/** Passport stamps: the first completed round of lamps, and of laps, that you were present for. */
export const COOP_STAMPS: [string, string][] = [['lampsTogether', 'coop.lampsSeal'], ['pagodaTogether', 'coop.pagodaSeal']];
export const COOP_ETIQUETTE: Record<string, string> = { lamps: 'lamps' };

const en = {
  'action.lamps': 'Light a lamp together',
  'coop.lampsSeal': 'Lamps lit together', 'coop.pagodaSeal': 'Round the pagoda together',
  'coop.lampTitle': 'Lighting a lamp', 'coop.lampHint': 'Light it with a wish that every being finds its way.',
  'coop.lampBar': 'Lamps lit together today: {n} / {total}', 'coop.lapBar': 'Laps round the pagoda together: {n} / {total}',
  'coop.glowBar': 'All {total} lamps are shining', 'coop.solo': 'The count stays all day, so you can add a few lamps at a time.',
  'coop.offline': 'Lighting lamps together needs a connection to the temple. Please try again in a moment.',
  'coop.lit': 'You lit a lamp: {n} / {total}.', 'coop.peerLit': '{name} lit a lamp: {n} / {total}.', 'coop.someoneLit': 'A lamp was lit: {n} / {total}.',
  'coop.slow': 'Light lamps unhurriedly: up to {n} a minute each. Others can add theirs too.',
  'coop.far': 'Come a little closer to the lamp stand.',
  'coop.rest': 'The lamps are shining in full. A new round begins soon.',
  'coop.lampsDone': 'Together you lit {total} lamps. May their light reach everyone.',
  'coop.lampsVerse': 'One lamp can end a thousand years of darkness; one moment of wisdom can end ten thousand years of ignorance.',
  'coop.lampsSource': 'The Platform Sutra',
  'coop.lap': 'One lap round the pagoda: {n} / {total} together.',
  'coop.lapsDone': 'Together you walked {total} laps round the pagoda.',
  'coop.lapsVerse': 'May this merit reach every being everywhere, and may we and all beings together realise the Buddha way.',
  'coop.lapsSource': 'The Lotus Sutra, chapter 7',
  'coop.bowed1': 'You bowed together with 1 other visitor.', 'coop.bowedN': 'You bowed together with {n} other visitors.',
  'lotus.et.lamps': 'Light one lamp at a time and let others add theirs. The room\u2019s count stays all day, so every lamp counts, even if you come alone.',
};
type Dict = typeof en;
const zhHans: Dict = {
  'action.lamps': '共燃心灯',
  'coop.lampsSeal': '共燃心灯', 'coop.pagodaSeal': '同绕宝塔',
  'coop.lampTitle': '点一盏灯', 'coop.lampHint': '点灯时发愿：愿一切众生都找到自己的路。',
  'coop.lampBar': '今天大家共点的灯：{n} / {total}', 'coop.lapBar': '大家共绕宝塔：{n} / {total} 圈',
  'coop.glowBar': '{total} 盏灯全部点亮', 'coop.solo': '灯数会保留一整天，你可以一次点几盏，慢慢点满。',
  'coop.offline': '共燃心灯需要连接寺院服务器，请稍后再试。',
  'coop.lit': '你点亮了一盏灯：{n} / {total}。', 'coop.peerLit': '{name} 点亮了一盏灯：{n} / {total}。', 'coop.someoneLit': '有人点亮了一盏灯：{n} / {total}。',
  'coop.slow': '请从容点灯：每人每分钟最多 {n} 盏，也让别人点上他们的灯。',
  'coop.far': '请再走近灯台一些。',
  'coop.rest': '灯火正全数明亮，新的一轮很快开始。',
  'coop.lampsDone': '大家一同点亮了 {total} 盏灯。愿灯光照亮每一个人。',
  'coop.lampsVerse': '一灯能除千年暗，一智能灭万年愚。',
  'coop.lampsSource': '《六祖坛经》',
  'coop.lap': '绕塔一圈：大家共 {n} / {total} 圈。',
  'coop.lapsDone': '大家一同绕塔 {total} 圈。',
  'coop.lapsVerse': '愿以此功德，普及于一切，我等与众生，皆共成佛道。',
  'coop.lapsSource': '《妙法莲华经·化城喻品》',
  'coop.bowed1': '你和另一位访客一同礼拜。', 'coop.bowedN': '你和另外 {n} 位访客一同礼拜。',
  'lotus.et.lamps': '一次点一盏，也让别人点上他们的灯。房间的灯数保留一整天，即使你独自来，每一盏都算数。',
};
const zhHant: Dict = {
  'action.lamps': '共燃心燈',
  'coop.lampsSeal': '共燃心燈', 'coop.pagodaSeal': '同繞寶塔',
  'coop.lampTitle': '點一盞燈', 'coop.lampHint': '點燈時發願：願一切眾生都找到自己的路。',
  'coop.lampBar': '今天大家共點的燈：{n} / {total}', 'coop.lapBar': '大家共繞寶塔：{n} / {total} 圈',
  'coop.glowBar': '{total} 盞燈全部點亮', 'coop.solo': '燈數會保留一整天，你可以一次點幾盞，慢慢點滿。',
  'coop.offline': '共燃心燈需要連接寺院伺服器，請稍後再試。',
  'coop.lit': '你點亮了一盞燈：{n} / {total}。', 'coop.peerLit': '{name} 點亮了一盞燈：{n} / {total}。', 'coop.someoneLit': '有人點亮了一盞燈：{n} / {total}。',
  'coop.slow': '請從容點燈：每人每分鐘最多 {n} 盞，也讓別人點上他們的燈。',
  'coop.far': '請再走近燈臺一些。',
  'coop.rest': '燈火正全數明亮，新的一輪很快開始。',
  'coop.lampsDone': '大家一同點亮了 {total} 盞燈。願燈光照亮每一個人。',
  'coop.lampsVerse': '一燈能除千年暗，一智能滅萬年愚。',
  'coop.lampsSource': '《六祖壇經》',
  'coop.lap': '繞塔一圈：大家共 {n} / {total} 圈。',
  'coop.lapsDone': '大家一同繞塔 {total} 圈。',
  'coop.lapsVerse': '願以此功德，普及於一切，我等與眾生，皆共成佛道。',
  'coop.lapsSource': '《妙法蓮華經·化城喻品》',
  'coop.bowed1': '你和另一位訪客一同禮拜。', 'coop.bowedN': '你和另外 {n} 位訪客一同禮拜。',
  'lotus.et.lamps': '一次點一盞，也讓別人點上他們的燈。房間的燈數保留一整天，即使你獨自來，每一盞都算數。',
};
const ms: Dict = {
  'action.lamps': 'Nyalakan pelita bersama',
  'coop.lampsSeal': 'Pelita dinyalakan bersama', 'coop.pagodaSeal': 'Mengelilingi pagoda bersama',
  'coop.lampTitle': 'Menyalakan pelita', 'coop.lampHint': 'Nyalakan dengan harapan agar setiap makhluk menemui jalannya.',
  'coop.lampBar': 'Pelita dinyalakan bersama hari ini: {n} / {total}', 'coop.lapBar': 'Pusingan pagoda bersama: {n} / {total}',
  'coop.glowBar': 'Kesemua {total} pelita bersinar', 'coop.solo': 'Kiraan kekal sepanjang hari, jadi anda boleh menambah beberapa pelita setiap kali.',
  'coop.offline': 'Menyalakan pelita bersama memerlukan sambungan ke kuil. Sila cuba sebentar lagi.',
  'coop.lit': 'Anda menyalakan sebuah pelita: {n} / {total}.', 'coop.peerLit': '{name} menyalakan sebuah pelita: {n} / {total}.', 'coop.someoneLit': 'Sebuah pelita dinyalakan: {n} / {total}.',
  'coop.slow': 'Nyalakan pelita dengan tenang: sehingga {n} seminit bagi setiap orang. Biar orang lain menambah pelita mereka juga.',
  'coop.far': 'Datang lebih dekat sedikit ke rak pelita.',
  'coop.rest': 'Semua pelita sedang bersinar. Pusingan baharu bermula tidak lama lagi.',
  'coop.lampsDone': 'Bersama-sama anda menyalakan {total} pelita. Semoga cahayanya sampai kepada semua.',
  'coop.lampsVerse': 'Sebuah pelita dapat menamatkan kegelapan seribu tahun; sedetik kebijaksanaan dapat menamatkan kejahilan sepuluh ribu tahun.',
  'coop.lampsSource': 'Sutra Platform',
  'coop.lap': 'Satu pusingan mengelilingi pagoda: {n} / {total} bersama.',
  'coop.lapsDone': 'Bersama-sama anda mengelilingi pagoda sebanyak {total} pusingan.',
  'coop.lapsVerse': 'Semoga jasa ini sampai kepada semua makhluk di mana-mana, dan semoga kita bersama semua makhluk mencapai jalan Buddha.',
  'coop.lapsSource': 'Sutra Teratai, bab 7',
  'coop.bowed1': 'Anda bersujud bersama seorang pengunjung lain.', 'coop.bowedN': 'Anda bersujud bersama {n} pengunjung lain.',
  'lotus.et.lamps': 'Nyalakan satu pelita pada satu masa dan biar orang lain menambah pelita mereka. Kiraan bilik kekal sepanjang hari, jadi setiap pelita dikira walaupun anda datang seorang diri.',
};
const ko: Dict = {
  'action.lamps': '함께 등 밝히기',
  'coop.lampsSeal': '함께 밝힌 등', 'coop.pagodaSeal': '함께 탑돌이',
  'coop.lampTitle': '등 하나 밝히기', 'coop.lampHint': '모든 존재가 제 길을 찾기를 바라며 밝혀 보세요.',
  'coop.lampBar': '오늘 함께 밝힌 등: {n} / {total}', 'coop.lapBar': '함께 돈 탑돌이: {n} / {total}바퀴',
  'coop.glowBar': '{total}개의 등이 모두 빛나요', 'coop.solo': '등 수는 하루 종일 남아 있으니 몇 개씩 나누어 밝혀도 돼요.',
  'coop.offline': '함께 등 밝히기는 사찰 서버에 연결되어 있어야 해요. 잠시 후 다시 시도해 주세요.',
  'coop.lit': '등 하나를 밝혔어요: {n} / {total}.', 'coop.peerLit': '{name} 님이 등 하나를 밝혔어요: {n} / {total}.', 'coop.someoneLit': '등 하나가 밝혀졌어요: {n} / {total}.',
  'coop.slow': '서두르지 말고 밝혀 주세요: 한 사람이 1분에 {n}개까지예요. 다른 분들도 등을 밝힐 수 있게요.',
  'coop.far': '등대에 조금 더 가까이 오세요.',
  'coop.rest': '모든 등이 환히 빛나고 있어요. 곧 새로운 차례가 시작돼요.',
  'coop.lampsDone': '함께 {total}개의 등을 밝혔어요. 그 빛이 모두에게 닿기를.',
  'coop.lampsVerse': '등불 하나가 천 년의 어둠을 없애고, 지혜 하나가 만 년의 어리석음을 없앤다.',
  'coop.lampsSource': '《육조단경》',
  'coop.lap': '탑돌이 한 바퀴: 함께 {n} / {total}바퀴.',
  'coop.lapsDone': '함께 탑을 {total}바퀴 돌았어요.',
  'coop.lapsVerse': '원컨대 이 공덕이 널리 모든 이에게 미쳐, 저희와 중생이 다 함께 불도를 이루어지이다.',
  'coop.lapsSource': '《법화경》 화성유품',
  'coop.bowed1': '다른 방문객 1명과 함께 절했어요.', 'coop.bowedN': '다른 방문객 {n}명과 함께 절했어요.',
  'lotus.et.lamps': '등은 하나씩 밝히고 다른 분들도 밝힐 수 있게 해 주세요. 방의 등 수는 하루 종일 남으니 혼자 와도 모든 등이 소중해요.',
};
const ja: Dict = {
  'action.lamps': 'ともに灯明をともす',
  'coop.lampsSeal': 'ともにともした灯明', 'coop.pagodaSeal': 'ともに塔をめぐる',
  'coop.lampTitle': '灯明をともす', 'coop.lampHint': 'すべてのいのちが自分の道を見つけられるよう願ってともしましょう。',
  'coop.lampBar': '今日みんなでともした灯明：{n} / {total}', 'coop.lapBar': 'みんなで塔をめぐった数：{n} / {total} 周',
  'coop.glowBar': '{total} の灯明がすべて輝いています', 'coop.solo': '数は一日中残るので、少しずつともしても大丈夫です。',
  'coop.offline': 'ともに灯明をともすには寺院のサーバーへの接続が必要です。少ししてからお試しください。',
  'coop.lit': '灯明をひとつともしました：{n} / {total}。', 'coop.peerLit': '{name} さんが灯明をひとつともしました：{n} / {total}。', 'coop.someoneLit': '灯明がひとつともされました：{n} / {total}。',
  'coop.slow': 'ゆっくりともしましょう：ひとり一分に {n} つまでです。ほかの方もともせるように。',
  'coop.far': '灯明台にもう少し近づいてください。',
  'coop.rest': '灯明がすべて輝いています。まもなく新しい一巡が始まります。',
  'coop.lampsDone': 'みんなで {total} の灯明をともしました。その光がすべての人に届きますように。',
  'coop.lampsVerse': '一灯よく千年の闇を除き、一智よく万年の愚を滅す。',
  'coop.lampsSource': '『六祖壇経』',
  'coop.lap': '塔を一周：みんなで {n} / {total} 周。',
  'coop.lapsDone': 'みんなで塔を {total} 周めぐりました。',
  'coop.lapsVerse': '願わくはこの功徳をもって、あまねく一切に及ぼし、我らと衆生と、皆ともに仏道を成ぜん。',
  'coop.lapsSource': '『法華経』化城喩品',
  'coop.bowed1': 'ほかの参拝者 1 人といっしょに礼拝しました。', 'coop.bowedN': 'ほかの参拝者 {n} 人といっしょに礼拝しました。',
  'lotus.et.lamps': '灯明はひとつずつともし、ほかの方にもともしてもらいましょう。部屋の数は一日中残るので、ひとりで来てもすべての灯明が数えられます。',
};

export const COOP_DICTS: Record<Lang, Record<string, string>> = { en, 'zh-Hans': zhHans, 'zh-Hant': zhHant, ms, ko, ja };
