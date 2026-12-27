import type { Lang } from '../../engine/types';
import type { SpriteHome, SpriteId } from '../../engine/sprites';

// The ten groups of 精灵: where each lives, how it moves, its name and one line about it. Made up for 灵山寺; not from any scripture or story.
const W = (en: string, zhs: string, zht: string, ms: string, ko: string, ja: string): Record<Lang, string> => ({ en, 'zh-Hans': zhs, 'zh-Hant': zht, ms, ko, ja });
const ring = (x: number, z: number, r: number, k = 1): [number, number][] => Array.from({ length: 8 }, (_, i) => [x + Math.sin((i / 8) * Math.PI * 2) * r, z + Math.cos((i / 8) * Math.PI * 2) * r * k]);

export const SPRITE_HOMES: SpriteHome[] = [
  { id: 'ink', way: 'run', n: 16, loop: [[-2, 73], [2, 71], [2.4, 64], [0.5, 60], [-2.2, 62], [-2.4, 68]], speed: 0.62, wide: 0.6 },
  { id: 'moonseed', way: 'walk', n: 18, loop: ring(64, 23, 2.6, 0.8), speed: 0.2, wide: 0.7 },
  { id: 'sprout', way: 'walk', n: 12, loop: [[52.6, 52.1], [58, 52.1], [65, 52.1], [65.2, 55.9], [59, 55.9], [52.6, 55.9]], speed: 0.3, wide: 0.3 },
  { id: 'fluff', way: 'drift', n: 9, loop: [[-55, 18], [-51, 21], [-49, 27], [-50, 21], [-53, 16]], speed: 0.22, wide: 1.3, air: [0.12, 1.3] },
  { id: 'jade', way: 'crawl', n: 14, loop: ring(-51, -56, 2.4), speed: 0.13, wide: 0.6 },
  { id: 'elf', way: 'run', n: 12, loop: ring(-27, 52.5, 3, 0.6), speed: 0.55, wide: 0.45 },
  { id: 'leaf', way: 'fly', n: 11, loop: ring(40, 30, 3), speed: 0.3, wide: 1.4, air: [0.5, 1.9] },
  { id: 'lotus', way: 'float', n: 9, loop: ring(-54.7, 34.1, 0.7), speed: 0.03, wide: 1.25, water: -0.225, view: [-52, 35.4] },
  { id: 'dandelion', way: 'drift', n: 12, loop: ring(0, -20.5, 3, 0.6), speed: 0.2, wide: 1.8, air: [0.35, 2.3] },
  { id: 'bell', way: 'fly', n: 11, loop: ring(11, 45, 2.6), speed: 0.35, wide: 1.3, air: [0.6, 1.9] },
];
export const SPRITE_NAMES: Record<SpriteId, Record<Lang, string>> = {
  ink: W('Ink Puffs', '墨绒精', '墨絨精', 'Bebola Dakwat', '먹방울 정령', '墨わた精'), moonseed: W('Moonseed Folk', '月籽精', '月籽精', 'Warga Benih Bulan', '달씨 정령', '月の実の精'), sprout: W('Sprout-Ears', '芽耳精', '芽耳精', 'Si Telinga Tunas', '새싹귀 정령', '芽みみ精'), fluff: W('Night Fluffs', '夜绒精', '夜絨精', 'Gebu Malam', '밤솜털 정령', '夜わた精'), jade: W('Jade Buds', '玉芽精', '玉芽精', 'Tunas Jed', '옥새싹 정령', '玉の芽の精'),
  elf: W('Little Caps', '小帽精', '小帽精', 'Si Topi Kecil', '꼬마모자 요정', '小さな帽子の精'), leaf: W('Leaf Fairies', '绿叶仙', '綠葉仙', 'Pari-pari Daun', '잎새 요정', '若葉の妖精'), lotus: W('Lotus Babies', '莲花宝宝', '蓮花寶寶', 'Bayi Teratai', '연꽃 아기', '蓮の赤ちゃん'), dandelion: W('Dandelion Riders', '蒲公英精', '蒲公英精', 'Penunggang Dandelion', '민들레 정령', 'たんぽぽの精'), bell: W('Bellflower Fairies', '铃花精', '鈴花精', 'Pari-pari Bunga Loceng', '초롱꽃 요정', '鈴花の妖精'),
};
export const SPRITE_NOTES: Record<SpriteId, Record<Lang, string>> = {
  ink: W('They run along the gate avenue, each with a small star.', '捧着小星星，在山门大道上奔跑。', '捧著小星星，在山門大道上奔跑。', 'Berlari di laluan gerbang, setiap satu membawa bintang kecil.', '작은 별을 들고 산문 길을 뛰어다녀요.', '小さな星を手に、山門の道を走ります。'),
  moonseed: W('They walk and crawl quietly in the bamboo forest.', '在竹林里静静地走，慢慢地爬。', '在竹林裡靜靜地走，慢慢地爬。', 'Berjalan dan merangkak perlahan di hutan buluh.', '대숲에서 조용히 걷고 기어 다녀요.', '竹林を静かに歩き、はいはいします。'),
  sprout: W('They patrol the Field of Merit garden.', '在福田花园里巡逻。', '在福田花園裡巡邏。', 'Meronda di Taman Ladang Jasa.', '복밭 정원을 돌아다녀요.', '福田の庭を見回ります。'),
  fluff: W('They drift under leaf umbrellas near the tea pavilion.', '撑着叶子伞，飘在茶亭旁边。', '撐著葉子傘，飄在茶亭旁邊。', 'Terapung di bawah payung daun dekat pavilion teh.', '나뭇잎 우산을 쓰고 차 정자 곁을 떠다녀요.', '葉っぱの傘で、茶亭のそばを漂います。'),
  jade: W('They crawl and glow near the waterfall.', '在瀑布附近爬行，发出微光。', '在瀑布附近爬行，發出微光。', 'Merangkak dan bercahaya dekat air terjun.', '폭포 가까이에서 빛을 내며 기어요.', '滝の近くで光りながら、はいはいします。'),
  elf: W('They chase one another round the Lantern Garden.', '在灯笼园里你追我赶。', '在燈籠園裡你追我趕。', 'Berkejaran di Taman Tanglung.', '연등 정원에서 서로 쫓아다녀요.', '灯籠の庭で追いかけっこをします。'),
  leaf: W('They fly over the east lawn.', '在东边的草地上飞舞。', '在東邊的草地上飛舞。', 'Terbang di atas halaman timur.', '동쪽 잔디 위를 날아요.', '東の芝生の上を飛びます。'),
  lotus: W('They float on the Lotus Pond, each on its own leaf.', '坐在自己的荷叶上，漂在莲花池。', '坐在自己的荷葉上，漂在蓮花池。', 'Terapung di Kolam Teratai di atas daun sendiri.', '저마다 잎을 타고 연못에 떠 있어요.', 'それぞれの葉に乗って、蓮池に浮かびます。'),
  dandelion: W('They ride the breeze over the Reflection Courtyard.', '乘着微风，飘在静思庭院。', '乘著微風，飄在靜思庭院。', 'Menunggang bayu di Halaman Renungan.', '산들바람을 타고 성찰의 뜰을 떠다녀요.', 'そよ風に乗って、内省の庭を漂います。'),
  bell: W('They dance in the air by the south cherry tree.', '在南院樱花树旁的空中起舞。', '在南院櫻花樹旁的空中起舞。', 'Menari di udara dekat pokok ceri selatan.', '남쪽 벚나무 곁에서 하늘하늘 춤춰요.', '南の桜のそばで、空中を舞います。'),
};
export const SPRITE_UI = {
  title: W('Find the little sprites', '寻找小精灵', '尋找小精靈', 'Cari pari-pari kecil', '작은 정령 찾기', '小さな精霊をさがす'),
  hint: W('Ten groups live in the temple, only as tall as your hand. Choose one to go and see it.', '寺里住着十群小精灵，只有手掌那么高。选一群，去看看它们。', '寺裡住著十群小精靈，只有手掌那麼高。選一群，去看看牠們。', 'Sepuluh kumpulan tinggal di kuil ini, setinggi tapak tangan sahaja. Pilih satu untuk melihatnya.', '손바닥만 한 정령 열 무리가 절에 살아요. 하나를 골라 만나 보세요.', '手のひらほどの精霊が十組、寺に住んでいます。選んで会いに行きましょう。'),
  set: W('Show the little sprites', '显示小精灵', '顯示小精靈', 'Tunjuk pari-pari kecil', '작은 정령 표시', '小さな精霊を表示'),
};
