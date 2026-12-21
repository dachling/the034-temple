import type { Lang } from '../../engine/types';
import type { PetDef } from '../../engine/pets';

// The temple's resident cats and puppies (Phase 3, first part). Original characters.
// Routes are short loops on open ground; rests are seconds spent at each waypoint.
// Order matters: the index is what travels over the network.

export const PET_DEFS: PetDef[] = [
  {
    id: 'doudou', kind: 'puppy', personality: 'playful',
    name: { en: 'Doudou', 'zh-Hans': '豆豆', 'zh-Hant': '豆豆', ms: 'Doudou', ko: '콩이', ja: 'まめ' },
    fur: 0xd98a3c, light: 0xfff1de, markings: 'maro', ears: 'pointy', tail: 'curl', collar: 0xd8343e,
    route: [[5.5, 88], [8.5, 84], [5.5, 81.5], [4, 85]], rests: [7, 5, 8, 4], speed: 1.1,
  },
  {
    id: 'mochi', kind: 'cat', personality: 'sleepy',
    name: { en: 'Mochi', 'zh-Hans': '麻糬', 'zh-Hant': '麻糬', ms: 'Mochi', ko: '모찌', ja: 'もち' },
    fur: 0xfbf6ee, mark: 0xf0c890, light: 0xffffff, markings: 'calico', ears: 'pointy', tail: 'long', collar: 0xe86a9a, iris: 0x4a8ad0,
    route: [[-5, 22.5], [-7.5, 20]], rests: [40, 25], speed: 0.4,
  },
  {
    id: 'juzi', kind: 'cat', personality: 'curious',
    name: { en: 'Tangerine', 'zh-Hans': '橘子', 'zh-Hant': '橘子', ms: 'Oren', ko: '귤이', ja: 'みかん' },
    fur: 0xf0a04a, mark: 0xc8642a, light: 0xfff2e0, markings: 'tabby', ears: 'pointy', tail: 'long', collar: 0x3a8ad8,
    route: [[-19, 44], [-21, 52], [-28, 54], [-34, 47], [-27, 41]], rests: [6, 5, 7, 5, 6], speed: 0.75,
  },
  {
    id: 'sesame', kind: 'cat', personality: 'shy',
    name: { en: 'Sesame', 'zh-Hans': '芝麻', 'zh-Hant': '芝麻', ms: 'Bijan', ko: '참깨', ja: 'ごま' },
    fur: 0x2c2a30, light: 0xffffff, markings: 'tuxedo', ears: 'pointy', tail: 'long', collar: 0x4ab07a, iris: 0xe0b030,
    route: [[-23, -27], [-23, -37], [-21, -32]], rests: [10, 9, 6], speed: 0.6,
  },
  {
    id: 'cloud', kind: 'cat', personality: 'playful',
    name: { en: 'Cloud', 'zh-Hans': '小云', 'zh-Hant': '小雲', ms: 'Awan', ko: '구름이', ja: 'くも' },
    fur: 0xa9b0bc, light: 0xf4f6fa, markings: 'none', ears: 'pointy', tail: 'long', collar: 0xf2b134, iris: 0x8a6ad0,
    route: [[-54, 16], [-55, 8.5], [-64.5, 8], [-66, 16]], rests: [6, 4, 6, 4], speed: 1.0,
  },
  {
    id: 'bao', kind: 'puppy', personality: 'sleepy',
    name: { en: 'Bao', 'zh-Hans': '包子', 'zh-Hant': '包子', ms: 'Pau', ko: '만두', ja: 'まんじゅう' },
    fur: 0xf6e8d0, mark: 0xe2c49a, light: 0xffffff, markings: 'none', ears: 'floppy', tail: 'puff', collar: 0x6a9ad8, size: 0.95,
    route: [[6, -45], [9, -47]], rests: [45, 20], speed: 0.35,
  },
  {
    id: 'fufu', kind: 'puppy', personality: 'curious',
    name: { en: 'Lucky', 'zh-Hans': '福福', 'zh-Hant': '福福', ms: 'Tuah', ko: '복이', ja: 'ふく' },
    fur: 0x8a5a3a, mark: 0x5a3622, light: 0xfff6ea, markings: 'none', ears: 'floppy', tail: 'long', collar: 0xe2c23a,
    route: [[-50, 38], [-48, 32], [-50, 25], [-46, 30]], rests: [7, 6, 7, 5], speed: 0.8,
  },
];

type D = Record<string, string>;
const en: D = {
  'action.pet': 'Pet {name}', 'action.feedPet': 'Feed {name}', 'pets.seal': 'Fed a temple animal',
  'pets.kind.cat': 'temple cat', 'pets.kind.puppy': 'temple puppy',
  'pets.p.sleepy': 'sleepy', 'pets.p.curious': 'curious', 'pets.p.shy': 'shy', 'pets.p.playful': 'playful',
  'pets.meet': '{name} · {personality} {kind}. {bio}',
  'pets.petted.cat': '{name} purrs happily.', 'pets.petted.puppy': '{name} wags happily!',
  'pets.fed.cat': '{name} enjoys a little fish treat.', 'pets.fed.puppy': '{name} munches a little biscuit.',
  'pets.full': '{name} has had enough treats for now. A gentle pet is welcome.',
  'pets.peer.pet': '{who} is petting {name}.', 'pets.peer.feed': '{who} is feeding {name}.',
  'pets.hint': 'Gently, gently…',
  'pets.bio.doudou': 'Greets everyone at the Mountain Gate with a wagging tail.',
  'pets.bio.mochi': 'Naps on the warm steps by the incense burner and wakes only for a gentle pet.',
  'pets.bio.juzi': 'Peeks at every lantern and follows visitors to see what they are doing.',
  'pets.bio.sesame': 'Hides near the Scripture Library. Stay still, and Sesame may come closer.',
  'pets.bio.cloud': 'Chases falling leaves around the Tea Pavilion and loves to play.',
  'pets.bio.bao': 'A round, fluffy puppy who dozes outside the Monastery Quarters.',
  'pets.bio.fufu': 'Watches the koi at the Lotus Pond and sniffs out every new friend.',
};
const zhHans: D = {
  'action.pet': '抚摸{name}', 'action.feedPet': '喂{name}', 'pets.seal': '喂过寺院小动物',
  'pets.kind.cat': '寺院猫咪', 'pets.kind.puppy': '寺院小狗',
  'pets.p.sleepy': '爱睡觉的', 'pets.p.curious': '好奇的', 'pets.p.shy': '害羞的', 'pets.p.playful': '爱玩的',
  'pets.meet': '{name} · {personality}{kind}。{bio}',
  'pets.petted.cat': '{name}舒服地呼噜呼噜。', 'pets.petted.puppy': '{name}开心地摇着尾巴！',
  'pets.fed.cat': '{name}津津有味地吃着小鱼干。', 'pets.fed.puppy': '{name}嘎嘣嘎嘣地吃着小饼干。',
  'pets.full': '{name}现在吃饱了，轻轻摸摸它吧。',
  'pets.peer.pet': '{who}正在抚摸{name}。', 'pets.peer.feed': '{who}正在喂{name}。',
  'pets.hint': '轻轻地……',
  'pets.bio.doudou': '在山门迎接每一位访客，尾巴摇个不停。',
  'pets.bio.mochi': '总在香炉边温暖的台阶上打盹，只有轻轻抚摸才会醒来。',
  'pets.bio.juzi': '每盏灯笼都要看一看，还喜欢跟着访客看他们在做什么。',
  'pets.bio.sesame': '常躲在藏经阁附近。安静地待着，芝麻也许会靠近你。',
  'pets.bio.cloud': '在茶亭边追着落叶跑，最爱玩耍。',
  'pets.bio.bao': '圆滚滚、毛茸茸的小狗，常在僧寮外打瞌睡。',
  'pets.bio.fufu': '在莲花池边看锦鲤，见到新朋友就凑过去闻一闻。',
};
const zhHant: D = {
  'action.pet': '撫摸{name}', 'action.feedPet': '餵{name}', 'pets.seal': '餵過寺院小動物',
  'pets.kind.cat': '寺院貓咪', 'pets.kind.puppy': '寺院小狗',
  'pets.p.sleepy': '愛睡覺的', 'pets.p.curious': '好奇的', 'pets.p.shy': '害羞的', 'pets.p.playful': '愛玩的',
  'pets.meet': '{name} · {personality}{kind}。{bio}',
  'pets.petted.cat': '{name}舒服地呼嚕呼嚕。', 'pets.petted.puppy': '{name}開心地搖著尾巴！',
  'pets.fed.cat': '{name}津津有味地吃著小魚乾。', 'pets.fed.puppy': '{name}嘎嘣嘎嘣地吃著小餅乾。',
  'pets.full': '{name}現在吃飽了，輕輕摸摸牠吧。',
  'pets.peer.pet': '{who}正在撫摸{name}。', 'pets.peer.feed': '{who}正在餵{name}。',
  'pets.hint': '輕輕地……',
  'pets.bio.doudou': '在山門迎接每一位訪客，尾巴搖個不停。',
  'pets.bio.mochi': '總在香爐邊溫暖的台階上打盹，只有輕輕撫摸才會醒來。',
  'pets.bio.juzi': '每盞燈籠都要看一看，還喜歡跟著訪客看他們在做什麼。',
  'pets.bio.sesame': '常躲在藏經閣附近。安靜地待著，芝麻也許會靠近你。',
  'pets.bio.cloud': '在茶亭邊追著落葉跑，最愛玩耍。',
  'pets.bio.bao': '圓滾滾、毛茸茸的小狗，常在僧寮外打瞌睡。',
  'pets.bio.fufu': '在蓮花池邊看錦鯉，見到新朋友就湊過去聞一聞。',
};
const ms: D = {
  'action.pet': 'Usap {name}', 'action.feedPet': 'Beri makan {name}', 'pets.seal': 'Memberi makan haiwan kuil',
  'pets.kind.cat': 'kucing kuil', 'pets.kind.puppy': 'anak anjing kuil',
  'pets.p.sleepy': 'mengantuk', 'pets.p.curious': 'ingin tahu', 'pets.p.shy': 'pemalu', 'pets.p.playful': 'suka bermain',
  'pets.meet': '{name} · {kind} yang {personality}. {bio}',
  'pets.petted.cat': '{name} berdengkur gembira.', 'pets.petted.puppy': '{name} mengibas ekor dengan gembira!',
  'pets.fed.cat': '{name} menikmati sedikit ikan kering.', 'pets.fed.puppy': '{name} mengunyah sekeping biskut kecil.',
  'pets.full': '{name} sudah kenyang buat masa ini. Usapan lembut dialu-alukan.',
  'pets.peer.pet': '{who} sedang mengusap {name}.', 'pets.peer.feed': '{who} sedang memberi makan {name}.',
  'pets.hint': 'Perlahan-lahan…',
  'pets.bio.doudou': 'Menyambut semua orang di Gerbang Gunung sambil mengibas ekor.',
  'pets.bio.mochi': 'Suka tidur di tangga hangat dekat tempat colok dan hanya bangun apabila diusap lembut.',
  'pets.bio.juzi': 'Suka mengintai setiap tanglung dan mengekori pelawat untuk melihat apa yang mereka lakukan.',
  'pets.bio.sesame': 'Suka bersembunyi dekat Perpustakaan Kitab. Duduk diam-diam, mungkin Bijan akan datang dekat.',
  'pets.bio.cloud': 'Suka mengejar daun gugur di sekitar Pavilion Teh dan gemar bermain.',
  'pets.bio.bao': 'Anak anjing bulat dan gebu yang suka terlelap di luar Kuarters Biara.',
  'pets.bio.fufu': 'Suka memerhati ikan koi di Kolam Teratai dan menghidu setiap kawan baharu.',
};
const ko: D = {
  'action.pet': '{name} 쓰다듬기', 'action.feedPet': '{name}에게 간식 주기', 'pets.seal': '절 동물에게 간식 주기',
  'pets.kind.cat': '절 고양이', 'pets.kind.puppy': '절 강아지',
  'pets.p.sleepy': '잠꾸러기', 'pets.p.curious': '호기심 많은', 'pets.p.shy': '수줍은', 'pets.p.playful': '장난꾸러기',
  'pets.meet': '{name} · {personality} {kind}. {bio}',
  'pets.petted.cat': '{name}: 골골골… 기분이 좋아요!', 'pets.petted.puppy': '{name}: 꼬리를 살랑살랑 흔들어요!',
  'pets.fed.cat': '{name}: 생선 간식을 냠냠 맛있게 먹어요.', 'pets.fed.puppy': '{name}: 작은 비스킷을 오독오독 먹어요.',
  'pets.full': '{name}: 지금은 배불러요. 살살 쓰다듬어 주세요.',
  'pets.peer.pet': '{who} 님이 {name}(을)를 쓰다듬고 있어요.', 'pets.peer.feed': '{who} 님이 {name}에게 간식을 주고 있어요.',
  'pets.hint': '살살, 살살…',
  'pets.bio.doudou': '일주문에서 꼬리를 흔들며 모두를 반겨요.',
  'pets.bio.mochi': '향로 옆 따뜻한 계단에서 낮잠을 자다가 살살 쓰다듬어 주면 깨어나요.',
  'pets.bio.juzi': '등불마다 기웃거리고, 방문객이 무엇을 하는지 따라다니며 구경해요.',
  'pets.bio.sesame': '장경각 근처에 숨어 지내요. 가만히 있으면 참깨가 다가올지도 몰라요.',
  'pets.bio.cloud': '찻집 정자 주변에서 떨어지는 나뭇잎을 쫓으며 노는 걸 좋아해요.',
  'pets.bio.bao': '요사채 밖에서 꾸벅꾸벅 조는 동글동글 복슬복슬한 강아지예요.',
  'pets.bio.fufu': '연못가에서 잉어를 구경하고, 새 친구가 오면 킁킁 냄새를 맡아요.',
};
const ja: D = {
  'action.pet': '{name}をなでる', 'action.feedPet': '{name}におやつ', 'pets.seal': 'お寺の動物におやつ',
  'pets.kind.cat': 'お寺の猫', 'pets.kind.puppy': 'お寺の子犬',
  'pets.p.sleepy': 'ねぼすけな', 'pets.p.curious': '好奇心いっぱいの', 'pets.p.shy': '恥ずかしがり屋の', 'pets.p.playful': '遊び好きな',
  'pets.meet': '{name} · {personality}{kind}。{bio}',
  'pets.petted.cat': '{name}は気持ちよさそうにゴロゴロ。', 'pets.petted.puppy': '{name}はうれしそうにしっぽをふりふり！',
  'pets.fed.cat': '{name}は小魚のおやつをおいしそうに食べています。', 'pets.fed.puppy': '{name}は小さなビスケットをカリカリ。',
  'pets.full': '{name}はおなかいっぱい。やさしくなでてあげてね。',
  'pets.peer.pet': '{who}さんが{name}をなでています。', 'pets.peer.feed': '{who}さんが{name}におやつをあげています。',
  'pets.hint': 'そっと、やさしく…',
  'pets.bio.doudou': '山門でしっぽを振って、みんなをお出迎え。',
  'pets.bio.mochi': '香炉のそばの暖かい石段でお昼寝。やさしくなでると目を覚まします。',
  'pets.bio.juzi': '灯籠をひとつずつのぞき込み、参拝者のあとをついて回ります。',
  'pets.bio.sesame': '経蔵の近くに隠れています。じっとしていると、ごまが寄ってくるかも。',
  'pets.bio.cloud': '茶亭のまわりで落ち葉を追いかける、遊ぶのが大好きな子。',
  'pets.bio.bao': '僧坊の外でうとうとする、まんまるふわふわの子犬。',
  'pets.bio.fufu': '蓮池で鯉をながめ、新しいお友だちのにおいをくんくん。',
};

export const PET_DICTS: Record<Lang, D> = { en, 'zh-Hans': zhHans, 'zh-Hant': zhHant, ms, ko, ja };
