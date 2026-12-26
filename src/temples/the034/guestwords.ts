import type { RoamerId } from '../../engine/immortals';
import type { Lang } from '../../engine/types';

// What the legendary guests say: each one's own spell, and blessings and kind thoughts they all share.
// Storybook wishes, not promises: no cures, no lottery numbers, no predictions.
type Six = [en: string, hans: string, hant: string, ms: string, ko: string, ja: string];
const ORDER: Lang[] = ['en', 'zh-Hans', 'zh-Hant', 'ms', 'ko', 'ja'];

export const SPELL_WORDS: Record<RoamerId, Six> = {
  tieguai: ['Gourd, open! Let a warm mist carry tiredness away.', '葫芦开！一缕暖雾，带走疲惫。', '葫蘆開！一縷暖霧，帶走疲憊。', 'Labu, terbukalah! Biar kabus hangat membawa pergi keletihan.', '호리병아, 열려라! 따뜻한 안개야, 피로를 거두어 가렴.', 'ひょうたんよ、開け！温かな霧よ、疲れを運び去れ。'],
  zhongli: ['One wave of my fan, and worries drift off like clouds.', '宝扇一挥，烦恼如云散。', '寶扇一揮，煩惱如雲散。', 'Sekali kipasku dikibas, kerisauan hanyut bagai awan.', '부채를 한 번 부치니 근심이 구름처럼 흩어지네.', '扇をひとあおぎ、悩みは雲のように流れゆく。'],
  guolao: ['I ride backwards, so that I can thank the road behind me.', '倒骑而行，只为谢谢来时的路。', '倒騎而行，只為謝謝來時的路。', 'Aku menunggang ke belakang supaya dapat berterima kasih kepada jalan yang telah dilalui.', '거꾸로 타고 가는 것은 지나온 길에 고마움을 전하려 함이라네.', '後ろ向きに乗るのは、来た道に礼を言うためさ。'],
  dongbin: ['Sword of light, cut only through doubt.', '慧剑出鞘，只斩迷惑。', '慧劍出鞘，只斬迷惑。', 'Pedang cahaya, potonglah keraguan sahaja.', '빛의 검이여, 오직 미혹만을 베어라.', '光の剣よ、迷いだけを断て。'],
  xiangu: ['Lotus, bloom. Clean and bright, even out of mud.', '莲花开，出淤泥而不染。', '蓮花開，出淤泥而不染。', 'Mekarlah teratai, bersih dan berseri walau dari lumpur.', '연꽃아 피어라. 진흙 속에서도 맑고 환하게.', '蓮よ、咲け。泥の中からも清らかに。'],
  caihe: ['A basket of flowers for whoever needs one today!', '一篮鲜花，送给今天需要它的人！', '一籃鮮花，送給今天需要它的人！', 'Sebakul bunga untuk sesiapa yang memerlukannya hari ini!', '오늘 꽃이 필요한 분께 꽃 한 바구니를!', '今日、花が必要なあなたへ、花籠ひとつ！'],
  xiangzi: ['Listen. My flute can coax a bud to open.', '听，笛声一起，花苞也会绽放。', '聽，笛聲一起，花苞也會綻放。', 'Dengarlah. Serulingku mampu memujuk kudup untuk mekar.', '들어 보세요. 제 피리 소리에 꽃봉오리도 피어난답니다.', '聴いて。私の笛はつぼみも開かせるのです。'],
  guojiu: ['Jade clappers, sound! Let every heart settle.', '玉板一响，众心安定。', '玉板一響，眾心安定。', 'Berbunyilah bilah jed! Biar setiap hati menjadi tenang.', '옥판아 울려라! 모든 마음이 가라앉기를.', '玉板よ、響け！みなの心が静まるように。'],
  change: ['Moonlight, fall softly on everyone far from home.', '月光轻轻，照着每一位离家的人。', '月光輕輕，照著每一位離家的人。', 'Cahaya bulan, turunlah lembut pada semua yang jauh dari rumah.', '달빛아, 집을 떠나 있는 모든 이를 포근히 비추렴.', '月の光よ、故郷を離れたすべての人をやさしく照らして。'],
  magu: ['Seas become fields and fields become seas. Be patient.', '沧海桑田，慢慢来就好。', '滄海桑田，慢慢來就好。', 'Laut menjadi ladang, ladang menjadi laut. Bersabarlah.', '바다가 밭이 되고 밭이 바다가 되지요. 천천히 가요.', '海は畑に、畑は海に。ゆっくりでいいのです。'],
  shouxing: ['Old stars, lend this child a little of your light.', '南极星辉，借一点光给你。', '南極星輝，借一點光給你。', 'Wahai bintang tua, pinjamkan sedikit cahayamu.', '남극성이여, 이 사람에게 빛을 조금 나누어 주오.', '南極星よ、この人に少し光を貸しておくれ。'],
  caishen: ['Gold coins, rain down! The best wealth is a generous heart.', '金钱如雨！最大的财富，是慷慨的心。', '金錢如雨！最大的財富，是慷慨的心。', 'Turunlah hujan syiling! Kekayaan terbaik ialah hati yang pemurah.', '금화야 내려라! 가장 큰 재물은 베푸는 마음이라네.', '金貨よ、降れ！いちばんの富は、分け合う心じゃ。'],
  wukong: ['Change! Seventy-two shapes, and still one true heart.', '变！七十二变，不变的是真心。', '變！七十二變，不變的是真心。', 'Berubah! Tujuh puluh dua rupa, tetap satu hati yang jujur.', '변해라! 일흔두 가지로 변해도 참된 마음은 하나!', '変われ！七十二の姿でも、真心はひとつ。'],
  nezha: ['Wheels of wind and fire, spin! Courage has no age.', '风火轮，转！勇气不分年纪。', '風火輪，轉！勇氣不分年紀。', 'Roda angin dan api, berpusinglah! Keberanian tidak mengenal usia.', '풍화륜아, 돌아라! 용기에는 나이가 없어.', '風火輪、回れ！勇気に年は関係ない。'],
  erlang: ['My third eye opens, and it looks for the good in you.', '天眼一开，看见的是你的善良。', '天眼一開，看見的是你的善良。', 'Mata ketigaku terbuka, dan ia mencari kebaikan dalam dirimu.', '하늘의 눈을 뜨니, 그대 안의 선함이 보이는구나.', '天眼を開けば、あなたの善き心が見える。'],
  leigong: ['Drums, roll! Thunder is only the sky clearing its throat.', '雷鼓响！雷声，不过是天空清清嗓子。', '雷鼓響！雷聲，不過是天空清清嗓子。', 'Bergemalah gendang! Guruh hanyalah langit berdeham.', '북아, 울려라! 천둥은 하늘이 목을 가다듬는 소리일 뿐.', '太鼓よ、鳴れ！雷は空のせきばらいにすぎぬ。'],
  dianmu: ['Mirrors up! One flash, and the path is clear.', '宝镜一照，前路分明。', '寶鏡一照，前路分明。', 'Angkat cermin! Sekali kilat, jalan pun jelas.', '거울을 들어라! 번쩍하면 앞길이 환해지지.', '鏡よ、輝け！ひとすじの光で道が見える。'],
  fengpo: ['Out you come, little breezes. Take the dust, leave the calm.', '小风儿，出来吧。带走尘埃，留下清凉。', '小風兒，出來吧。帶走塵埃，留下清涼。', 'Keluarlah angin kecil. Bawa pergi debu, tinggalkan ketenangan.', '산들바람들아, 나오렴. 먼지는 가져가고 고요는 남겨 두렴.', 'そよ風たち、出ておいで。塵を払い、静けさを残しておくれ。'],
  yushi: ['Sweet rain, fall gently, just enough for every root.', '甘霖轻落，润泽每一条根。', '甘霖輕落，潤澤每一條根。', 'Hujan yang manis, turunlah lembut, cukup untuk setiap akar.', '단비야, 뿌리마다 알맞게 살며시 내려라.', '恵みの雨よ、すべての根にちょうどよく降れ。'],
  longwang: ['Rise, clear water! Four seas, one family.', '清波起！四海本一家。', '清波起！四海本一家。', 'Bangkitlah air jernih! Empat lautan, satu keluarga.', '맑은 물이여 솟아라! 사해가 한 가족이니.', '清き水よ、湧け！四海は一つの家族。'],
  mazu: ['Waves, be still. May every traveller come home safely.', '风平浪静，愿每位远行人平安归来。', '風平浪靜，願每位遠行人平安歸來。', 'Tenanglah ombak. Semoga setiap pengembara pulang dengan selamat.', '파도야 잔잔하여라. 길 떠난 이 모두 무사히 돌아오기를.', '波よ、静まれ。旅人がみな無事に帰れますように。'],
  xiwangmu: ['My peaches ripen in three thousand years. Good things take time.', '蟠桃三千年一熟，好事不怕慢。', '蟠桃三千年一熟，好事不怕慢。', 'Pic milikku masak dalam tiga ribu tahun. Perkara yang baik memerlukan masa.', '반도는 삼천 년에 한 번 익는다오. 좋은 일에는 시간이 걸리지요.', '蟠桃は三千年に一度実るもの。良いことには時がかかります。'],
  jiutian: ['Star chart, open! The wisest battle is the one never fought.', '星图展开！上上之策，是不战而和。', '星圖展開！上上之策，是不戰而和。', 'Terbukalah peta bintang! Peperangan paling bijak ialah yang tidak pernah berlaku.', '별의 지도여, 펼쳐져라! 가장 지혜로운 싸움은 싸우지 않는 것.', '星図よ、開け！最上の策は、戦わずして和すること。'],
  zhinu: ['Seven threads of cloud, and here is a rainbow for you.', '织云为线，送你一道彩虹。', '織雲為線，送你一道彩虹。', 'Tujuh benang awan, dan inilah pelangi untukmu.', '구름을 실로 자아 무지개를 드릴게요.', '雲を糸に紡いで、あなたに虹を贈ります。'],
  niulang: ['A slow song for a slow walk. The ox knows the way.', '慢慢走，慢慢吹，老牛认得路。', '慢慢走，慢慢吹，老牛認得路。', 'Lagu perlahan untuk langkah perlahan. Lembu tahu jalannya.', '느린 걸음엔 느린 노래. 소가 길을 안답니다.', 'ゆっくり歩けば、ゆっくりの歌。牛が道を知っています。'],
  laozi: ['Soft water wears down stone. Let things turn as they turn.', '上善若水，顺其自然。', '上善若水，順其自然。', 'Air yang lembut melekukkan batu. Biarlah segalanya bergerak seadanya.', '부드러운 물이 돌을 뚫는 법. 흐르는 대로 두게나.', '柔らかな水が石をうがつ。なるがままに。'],
  nuwa: ['Five coloured stones mended the sky. What is cracked can be whole.', '五色石可补天，裂痕也能圆满。', '五色石可補天，裂痕也能圓滿。', 'Lima batu berwarna membaiki langit. Yang retak boleh pulih semula.', '오색 돌로 하늘도 기웠지요. 금이 간 것도 온전해질 수 있답니다.', '五色の石で天も繕えました。ひび割れも、また満ちるのです。'],
  shennong: ['Grow, little seeds! Kind hands make good harvests.', '小种子，长吧！勤善之手，必有好收成。', '小種子，長吧！勤善之手，必有好收成。', 'Tumbuhlah benih kecil! Tangan yang baik menghasilkan tuaian yang baik.', '작은 씨앗아, 자라라! 고운 손길이 좋은 열매를 맺는단다.', '小さな種よ、育て！やさしい手が良い実りを生む。'],
  houyi: ['One arrow, one aim: keep a single warm sun for everyone.', '一箭一心，为众生留一轮暖阳。', '一箭一心，為眾生留一輪暖陽。', 'Satu panah, satu tujuan: simpan satu matahari hangat untuk semua.', '화살 하나, 마음 하나. 모두를 위해 따뜻한 해 하나를 남기리.', '一矢一心。みなのために、温かな太陽をひとつ残そう。'],
  wenchang: ['Pages, fly! May what you study today stay with you.', '书页飞扬，愿你今日所学，常记心中。', '書頁飛揚，願你今日所學，常記心中。', 'Terbanglah helaian buku! Semoga ilmu hari ini kekal bersamamu.', '책장아, 날아라! 오늘 배운 것이 늘 마음에 남기를.', '書よ、舞え！今日の学びが、いつも心に残りますように。'],
  guandi: ['Crescent blade, guard the honest. Keep your word, and stand tall.', '青龙偃月，护佑忠义。守信者，自挺立。', '青龍偃月，護佑忠義。守信者，自挺立。', 'Bilah bulan sabit, lindungilah yang jujur. Kota janji dan berdirilah teguh.', '청룡언월도여, 의로운 이를 지켜라. 신의를 지키면 당당해지는 법.', '青龍偃月刀よ、義の人を守れ。約束を守る者は胸を張れる。'],
  yuelao: ['Red thread, find your way. Kindness ties the strongest knot.', '红线牵，善意系成最牢的结。', '紅線牽，善意繫成最牢的結。', 'Benang merah, carilah jalanmu. Kebaikan mengikat simpulan paling kukuh.', '붉은 실아, 길을 찾아가렴. 다정함이 가장 단단한 매듭이란다.', '赤い糸よ、たどってゆけ。思いやりが一番かたい結び目じゃ。'],
  zhongkui: ['Shadows, be off! No bad dream passes my lantern.', '暗影退散！噩梦过不了我的灯。', '暗影退散！噩夢過不了我的燈。', 'Bayang-bayang, pergi! Tiada mimpi buruk melepasi tanglungku.', '그림자야, 물러가라! 나쁜 꿈은 내 등불을 지나지 못한다.', '影よ、去れ！悪い夢は、わしの灯りを越えられぬ。'],
  tudi: ['Good earth, wake up! Look after the ground, and it looks after you.', '土地醒来！你爱护大地，大地也照顾你。', '土地醒來！你愛護大地，大地也照顧你。', 'Bangunlah bumi! Jagalah tanah, dan tanah akan menjagamu.', '땅아, 깨어나렴! 땅을 돌보면 땅도 그대를 돌본다네.', '大地よ、目覚めよ！大地を大切にすれば、大地も守ってくれる。'],
  songzi: ['Soft now, little one is sleeping. May every child be loved.', '轻一点，小宝宝睡了。愿每个孩子都被爱。', '輕一點，小寶寶睡了。願每個孩子都被愛。', 'Perlahan-lahan, si kecil sedang tidur. Semoga setiap kanak-kanak disayangi.', '쉿, 아기가 자고 있어요. 모든 아이가 사랑받기를.', 'しーっ、赤ちゃんが眠っています。すべての子が愛されますように。'],
  xuanwu: ['Shell of the north, close around us. Slow and steady is strong.', '玄甲护身，稳而有力。', '玄甲護身，穩而有力。', 'Cangkerang utara, lindungilah kami. Perlahan dan teguh itulah kekuatan.', '북방의 등껍질이여, 우리를 감싸라. 느리고 꾸준함이 곧 힘이니.', '北の甲羅よ、我らを包め。ゆっくり着実こそ強さ。'],
};

export const BLESSINGS: Six[] = [
  ['May you be safe and well today.', '愿你今天平安健康。', '願你今天平安健康。', 'Semoga anda selamat dan sihat hari ini.', '오늘 평안하고 건강하시길.', '今日も無事で健やかでありますように。'],
  ['May your family sit down to dinner smiling.', '愿你一家人笑着共进晚餐。', '願你一家人笑著共進晚餐。', 'Semoga keluarga anda makan malam bersama dengan senyuman.', '온 가족이 웃으며 저녁을 함께하시길.', 'ご家族が笑顔で食卓を囲めますように。'],
  ['May your sleep tonight be deep and quiet.', '愿你今夜安睡到天明。', '願你今夜安睡到天明。', 'Semoga tidur anda malam ini lena dan tenang.', '오늘 밤 깊고 고요히 주무시길.', '今夜、深く静かに眠れますように。'],
  ['May help arrive just when you need it.', '愿你需要时，总有人相助。', '願你需要時，總有人相助。', 'Semoga bantuan tiba tepat pada masanya.', '필요할 때 꼭 도움이 닿기를.', '必要なとき、助けが訪れますように。'],
  ['May the road ahead be level and bright.', '愿前路平坦而明亮。', '願前路平坦而明亮。', 'Semoga jalan di hadapan rata dan terang.', '앞길이 평탄하고 밝기를.', 'この先の道が平らかで明るくありますように。'],
  ['May the ones you miss be happy too.', '愿你思念的人，也都快乐。', '願你思念的人，也都快樂。', 'Semoga mereka yang anda rindui turut bahagia.', '그리운 이들도 행복하기를.', '会いたい人も、幸せでありますように。'],
  ['May your work bear good fruit.', '愿你的努力结出好果实。', '願你的努力結出好果實。', 'Semoga usaha anda membuahkan hasil yang baik.', '애쓴 일이 좋은 열매를 맺기를.', 'あなたの努力が良い実を結びますように。'],
  ['May laughter find you before the day ends.', '愿今天结束前，笑声来找你。', '願今天結束前，笑聲來找你。', 'Semoga gelak tawa menemui anda sebelum hari berakhir.', '하루가 끝나기 전에 웃을 일이 찾아오기를.', '一日の終わりまでに、笑いが訪れますように。'],
  ['May your heart be as wide as the sky.', '愿你的心如天空般宽广。', '願你的心如天空般寬廣。', 'Semoga hati anda seluas langit.', '그대의 마음이 하늘처럼 넓기를.', 'あなたの心が空のように広くありますように。'],
  ['May every elder be cared for, and every child be safe.', '愿老有所依，幼有所护。', '願老有所依，幼有所護。', 'Semoga setiap warga tua dijaga dan setiap kanak-kanak selamat.', '어르신은 보살핌을, 아이는 보호를 받기를.', 'お年寄りが大切にされ、子どもが守られますように。'],
  ['May peace go with you when you leave this gate.', '愿你走出山门时，平安同行。', '願你走出山門時，平安同行。', 'Semoga kedamaian mengiringi anda apabila meninggalkan pintu ini.', '산문을 나설 때 평화가 함께하기를.', '山門を出るときも、安らぎが共にありますように。'],
  ['May all beings be happy, near and far.', '愿远近众生，皆得安乐。', '願遠近眾生，皆得安樂。', 'Semoga semua makhluk bahagia, yang dekat dan yang jauh.', '가깝고 먼 모든 중생이 행복하기를.', '遠くも近くも、生きとし生けるものが幸せでありますように。'],
];

export const THOUGHTS: Six[] = [
  ['You have come a long way. Notice that.', '你已经走了很远，记得肯定自己。', '你已經走了很遠，記得肯定自己。', 'Anda telah pergi jauh. Hargailah itu.', '참 먼 길을 왔네요. 스스로를 알아주세요.', 'ここまで来た自分を、認めてあげましょう。'],
  ['One slow breath is already a fresh start.', '一次慢慢的呼吸，就是新的开始。', '一次慢慢的呼吸，就是新的開始。', 'Satu nafas perlahan sudah pun permulaan baharu.', '느린 숨 한 번이 이미 새로운 시작이에요.', 'ゆっくりの一呼吸が、もう新しい始まり。'],
  ['A small kindness is never wasted.', '再小的善意，也不会白费。', '再小的善意，也不會白費。', 'Kebaikan kecil tidak pernah sia-sia.', '작은 친절도 결코 헛되지 않아요.', '小さな親切は、決して無駄になりません。'],
  ['Even the moon is only full now and then.', '月亮也不是天天都圆。', '月亮也不是天天都圓。', 'Bulan pun hanya sekali-sekala mengambang penuh.', '달도 늘 둥글지는 않답니다.', '月だって、いつも満ちているわけではありません。'],
  ['It is all right to rest before you are worn out.', '不必等到累坏了，才休息。', '不必等到累壞了，才休息。', 'Tidak mengapa berehat sebelum terlalu letih.', '지치기 전에 쉬어도 괜찮아요.', '疲れきる前に、休んでいいのです。'],
  ['Somebody is glad that you exist.', '有人因为有你而高兴。', '有人因為有你而高興。', 'Ada seseorang yang gembira kerana anda wujud.', '당신이 있어 기쁜 사람이 있어요.', 'あなたがいることを、喜んでいる人がいます。'],
  ['Rain now, flowers later.', '今日有雨，来日有花。', '今日有雨，來日有花。', 'Hujan sekarang, bunga kemudian.', '지금은 비, 나중엔 꽃.', '今日は雨、やがて花。'],
  ['You may put the heavy thing down for a minute.', '沉重的事，可以先放下一会儿。', '沉重的事，可以先放下一會兒。', 'Anda boleh letakkan beban itu seketika.', '무거운 짐은 잠시 내려놓아도 돼요.', '重い荷物は、少しだけ下ろしてもいいのです。'],
  ['Try again tomorrow is also a brave answer.', '“明天再试”，也是勇敢的回答。', '「明天再試」，也是勇敢的回答。', '"Cuba lagi esok" juga jawapan yang berani.', '"내일 다시 해 보자"도 용감한 대답이에요.', '「明日また試そう」も、勇気ある答えです。'],
  ['Look up. The sky has room for everyone.', '抬头看看，天空容得下每一个人。', '抬頭看看，天空容得下每一個人。', 'Pandang ke atas. Langit ada ruang untuk semua.', '하늘을 보세요. 모두를 위한 자리가 있어요.', '見上げてごらん。空にはみんなの場所があります。'],
  ['Thank your feet. They carried you here.', '谢谢你的双脚，带你来到这里。', '謝謝你的雙腳，帶你來到這裡。', 'Ucapkan terima kasih kepada kaki anda yang membawa anda ke sini.', '여기까지 데려다준 두 발에 고마워하세요.', 'ここまで運んでくれた足に、ありがとうを。'],
  ['The best moment to be gentle is this one.', '温柔的最好时刻，就是现在。', '溫柔的最好時刻，就是現在。', 'Saat terbaik untuk berlembut ialah sekarang.', '다정해지기 가장 좋은 때는 바로 지금.', 'やさしくなるのに一番よい時は、今です。'],
];

export const say = (w: Six, lang: Lang) => w[Math.max(0, ORDER.indexOf(lang))];
