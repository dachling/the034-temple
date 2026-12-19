import type { Localised } from '../../engine/types';

// Fortune sticks (求签 / kau chim) for the Guanyin Hall.
// All twelve verses are original to this project (no licensing). They are written
// as gentle prompts for reflection, never as predictions, and there are no
// "bad" lots: the lowest grade is "Steady", which counsels patience.
// Grades: 1 = Great blessing (上上), 2 = Blessing (上), 3 = Steady (中).

export interface Lot { n: number; grade: 1 | 2 | 3; poem: { 'zh-Hans': string; 'zh-Hant': string }; meaning: Localised }

export const LOTS: Lot[] = [
  { n: 1, grade: 1,
    poem: { 'zh-Hans': '春风拂柳绿千枝，正是灵山花发时。心地光明无挂碍，所行顺遂莫迟疑。', 'zh-Hant': '春風拂柳綠千枝，正是靈山花發時。心地光明無掛礙，所行順遂莫遲疑。' },
    meaning: {
      en: 'Spring wind moves through the willows. When the heart is clear and unburdened, the way opens. Act with confidence and kindness.',
      'zh-Hans': '春风吹绿柳枝。心中光明、没有挂碍时，路自然打开。带着信心与善意去做吧。',
      'zh-Hant': '春風吹綠柳枝。心中光明、沒有掛礙時，路自然打開。帶著信心與善意去做吧。',
      ms: 'Angin musim bunga meniup pohon willow. Apabila hati jernih dan tidak terbeban, jalan akan terbuka. Bertindaklah dengan yakin dan baik hati.',
      ko: '봄바람이 버들가지를 스칩니다. 마음이 맑고 걸림이 없으면 길이 열립니다. 자신감과 친절로 나아가세요.',
      ja: '春風が柳を揺らします。心が澄み、こだわりがなければ道は開けます。自信と思いやりをもって進みましょう。' } },
  { n: 2, grade: 2,
    poem: { 'zh-Hans': '细雨无声润远山，春耕时节莫偷闲。一分汗水一分果，秋来自见稻金黄。', 'zh-Hant': '細雨無聲潤遠山，春耕時節莫偷閒。一分汗水一分果，秋來自見稻金黃。' },
    meaning: {
      en: 'Quiet rain feeds the distant hills. This is a season for steady work. Effort given now ripens in its own time.',
      'zh-Hans': '细雨无声滋润远山。此时适合踏实耕耘，现在付出的努力，到了时候自然成熟。',
      'zh-Hant': '細雨無聲滋潤遠山。此時適合踏實耕耘，現在付出的努力，到了時候自然成熟。',
      ms: 'Hujan renyai menyuburkan bukit yang jauh. Ini musim untuk bekerja dengan tekun. Usaha hari ini akan berbuah pada masanya.',
      ko: '소리 없는 비가 먼 산을 적십니다. 꾸준히 일할 때입니다. 지금의 노력은 때가 되면 열매를 맺습니다.',
      ja: '静かな雨が遠い山を潤します。こつこつ働く季節です。今の努力は、時が来れば実ります。' } },
  { n: 3, grade: 3,
    poem: { 'zh-Hans': '明月初升半掩云，莫因一时暗伤神。待到风来云散后，清光依旧照归人。', 'zh-Hant': '明月初昇半掩雲，莫因一時暗傷神。待到風來雲散後，清光依舊照歸人。' },
    meaning: {
      en: 'The moon is half behind cloud. Do not be troubled by a passing shadow. When the wind clears the sky, the light is still there.',
      'zh-Hans': '月亮半掩在云后。不必为一时的阴影烦恼。风来云散，月光依然明亮。',
      'zh-Hant': '月亮半掩在雲後。不必為一時的陰影煩惱。風來雲散，月光依然明亮。',
      ms: 'Bulan separuh terlindung awan. Jangan risau dengan bayang yang sementara. Apabila angin menyingkap langit, cahayanya masih ada.',
      ko: '달이 구름에 반쯤 가려 있습니다. 잠시의 그늘에 마음 상하지 마세요. 바람이 구름을 걷으면 빛은 여전히 그곳에 있습니다.',
      ja: '月が半ば雲に隠れています。一時の陰りに心を痛めないで。風が雲を払えば、光は変わらずそこにあります。' } },
  { n: 4, grade: 2,
    poem: { 'zh-Hans': '同舟共渡水悠悠，一语温和解百忧。退让三分天地阔，人间和气胜千秋。', 'zh-Hant': '同舟共渡水悠悠，一語溫和解百憂。退讓三分天地闊，人間和氣勝千秋。' },
    meaning: {
      en: 'We share the same boat. One gentle word can ease many worries. Give a little ground, and the world grows wider.',
      'zh-Hans': '大家同坐一条船。一句温和的话，能化解许多忧愁。退让一步，天地更宽。',
      'zh-Hant': '大家同坐一條船。一句溫和的話，能化解許多憂愁。退讓一步，天地更寬。',
      ms: 'Kita berkongsi perahu yang sama. Sepatah kata lembut boleh meredakan banyak kerisauan. Beralah sedikit, dunia terasa lebih luas.',
      ko: '우리는 같은 배를 탔습니다. 부드러운 한마디가 많은 근심을 풀어 줍니다. 조금 물러서면 세상이 더 넓어집니다.',
      ja: '私たちは同じ舟に乗っています。やさしい一言が多くの憂いを解きます。少し譲れば、世界は広がります。' } },
  { n: 5, grade: 3,
    poem: { 'zh-Hans': '行到山腰路渐长，回头已见好风光。莫嫌脚下多崎岖，一步一步上高冈。', 'zh-Hant': '行到山腰路漸長，回頭已見好風光。莫嫌腳下多崎嶇，一步一步上高岡。' },
    meaning: {
      en: 'Halfway up the mountain the path feels long. Look back: you have already come far. Keep walking, one step at a time.',
      'zh-Hans': '走到半山腰，路似乎更长了。回头看看，你已走了很远。一步一步，继续前行。',
      'zh-Hant': '走到半山腰，路似乎更長了。回頭看看，你已走了很遠。一步一步，繼續前行。',
      ms: 'Di pertengahan gunung, jalan terasa panjang. Toleh ke belakang: anda sudah jauh berjalan. Teruskan, selangkah demi selangkah.',
      ko: '산 중턱에서는 길이 멀게 느껴집니다. 뒤를 보세요. 이미 많이 왔습니다. 한 걸음씩 계속 걸어가세요.',
      ja: '山の中腹では道が長く感じられます。振り返れば、もうずいぶん来ました。一歩ずつ歩み続けましょう。' } },
  { n: 6, grade: 1,
    poem: { 'zh-Hans': '莲出淤泥自清香，不随风浪任飘扬。守得本心如静水，福田自在善中长。', 'zh-Hant': '蓮出淤泥自清香，不隨風浪任飄揚。守得本心如靜水，福田自在善中長。' },
    meaning: {
      en: 'The lotus rises clean from the mud. Keep your heart as still as clear water. Good things grow from good deeds.',
      'zh-Hans': '莲花出淤泥而清香。守住本心，如静水般安定。福报自会在善行中生长。',
      'zh-Hant': '蓮花出淤泥而清香。守住本心，如靜水般安定。福報自會在善行中生長。',
      ms: 'Teratai tumbuh bersih dari lumpur. Jaga hati setenang air yang jernih. Kebaikan tumbuh daripada perbuatan baik.',
      ko: '연꽃은 진흙에서 깨끗하게 피어납니다. 마음을 맑은 물처럼 고요히 지키세요. 좋은 일은 선한 행동에서 자랍니다.',
      ja: '蓮は泥から清らかに咲きます。心を澄んだ水のように静かに保ちましょう。良いことは善い行いから育ちます。' } },
  { n: 7, grade: 3,
    poem: { 'zh-Hans': '急水行舟莫逞强，且将帆落待天光。三思而后方移步，稳中自有好时光。', 'zh-Hant': '急水行舟莫逞強，且將帆落待天光。三思而後方移步，穩中自有好時光。' },
    meaning: {
      en: 'The current is fast; this is not a time to force your way. Lower the sail and wait for light. Think it through, then move.',
      'zh-Hans': '水流湍急，此时不宜勉强。先落下船帆，等待天明。三思之后再行动。',
      'zh-Hant': '水流湍急，此時不宜勉強。先落下船帆，等待天明。三思之後再行動。',
      ms: 'Arus deras; bukan masa untuk memaksa. Turunkan layar dan tunggu cahaya. Fikir dahulu, kemudian bergerak.',
      ko: '물살이 빠릅니다. 무리할 때가 아닙니다. 돛을 내리고 날이 밝기를 기다리세요. 깊이 생각한 뒤에 움직이세요.',
      ja: '流れが速く、無理をする時ではありません。帆を下ろし、夜明けを待ちましょう。よく考えてから動きましょう。' } },
  { n: 8, grade: 2,
    poem: { 'zh-Hans': '松下清风一盏茶，闲心静看日西斜。身安便是人间福，何必奔波到天涯。', 'zh-Hant': '松下清風一盞茶，閒心靜看日西斜。身安便是人間福，何必奔波到天涯。' },
    meaning: {
      en: 'A cup of tea in the breeze under the pines. A body at ease and a quiet mind are already a blessing. Allow yourself to rest.',
      'zh-Hans': '松下清风，一盏清茶。身心安稳，本身就是福气。允许自己好好休息。',
      'zh-Hant': '松下清風，一盞清茶。身心安穩，本身就是福氣。允許自己好好休息。',
      ms: 'Secawan teh di bawah pohon pain yang berangin. Badan yang tenang dan fikiran yang damai sudah satu rahmat. Izinkan diri berehat.',
      ko: '소나무 아래 맑은 바람과 차 한 잔. 몸이 편하고 마음이 고요한 것이 이미 복입니다. 스스로에게 쉼을 허락하세요.',
      ja: '松の下の風と一杯のお茶。体が安らぎ、心が静かなことは、それだけで福です。自分に休息を許しましょう。' } },
  { n: 9, grade: 3,
    poem: { 'zh-Hans': '落叶归根不必愁，花开花谢自春秋。放下心中千斤担，一身轻快好行舟。', 'zh-Hant': '落葉歸根不必愁，花開花謝自春秋。放下心中千斤擔，一身輕快好行舟。' },
    meaning: {
      en: 'Leaves fall and flowers fade as the seasons turn. Put down the heavy load you are carrying, and travel light.',
      'zh-Hans': '叶落花谢，四季自然流转。放下心中沉重的担子，轻装前行。',
      'zh-Hant': '葉落花謝，四季自然流轉。放下心中沉重的擔子，輕裝前行。',
      ms: 'Daun gugur dan bunga layu mengikut musim. Letakkan beban berat yang anda pikul, dan berjalanlah dengan ringan.',
      ko: '잎이 지고 꽃이 지는 것은 계절의 흐름입니다. 마음에 진 무거운 짐을 내려놓고 가볍게 길을 떠나세요.',
      ja: '葉は落ち、花は散り、季節はめぐります。心に背負った重荷を下ろし、身軽に進みましょう。' } },
  { n: 10, grade: 2,
    poem: { 'zh-Hans': '灯下读书夜未阑，一行一字细心看。今朝播下聪明种，他日枝头果满盘。', 'zh-Hant': '燈下讀書夜未闌，一行一字細心看。今朝播下聰明種，他日枝頭果滿盤。' },
    meaning: {
      en: 'Reading by lamplight, line by line. Patient learning is a seed planted today that will one day bear fruit.',
      'zh-Hans': '灯下读书，一行一字细细看。耐心的学习，是今天种下的种子，终有一天会结果。',
      'zh-Hant': '燈下讀書，一行一字細細看。耐心的學習，是今天種下的種子，終有一天會結果。',
      ms: 'Membaca di bawah cahaya pelita, baris demi baris. Belajar dengan sabar ialah benih yang disemai hari ini dan akan berbuah kelak.',
      ko: '등불 아래서 한 줄 한 줄 읽습니다. 인내하며 배우는 것은 오늘 심은 씨앗이며, 언젠가 열매를 맺습니다.',
      ja: '灯の下で一行ずつ読みます。根気強い学びは今日まく種であり、いつか実を結びます。' } },
  { n: 11, grade: 3,
    poem: { 'zh-Hans': '口中言语似春风，亦能成剑伤人重。说前先问三件事，是真是善可有用。', 'zh-Hant': '口中言語似春風，亦能成劍傷人重。說前先問三件事，是真是善可有用。' },
    meaning: {
      en: 'Words can be a spring breeze or a sword. Before you speak, ask three things: Is it true? Is it kind? Is it helpful?',
      'zh-Hans': '言语可以如春风，也可以如利剑。开口之前先问三件事：是真的吗？是善意的吗？有帮助吗？',
      'zh-Hant': '言語可以如春風，也可以如利劍。開口之前先問三件事：是真的嗎？是善意的嗎？有幫助嗎？',
      ms: 'Kata-kata boleh jadi angin lembut atau pedang. Sebelum bercakap, tanya tiga perkara: Adakah ia benar? Adakah ia baik? Adakah ia berguna?',
      ko: '말은 봄바람이 될 수도, 칼이 될 수도 있습니다. 말하기 전에 세 가지를 물어보세요. 사실인가? 친절한가? 도움이 되는가?',
      ja: '言葉は春風にも剣にもなります。話す前に三つ問いましょう。本当か、やさしいか、役に立つか。' } },
  { n: 12, grade: 1,
    poem: { 'zh-Hans': '一灯能破千年暗，一念慈心照四方。予人玫瑰手留香，善缘处处是吉祥。', 'zh-Hant': '一燈能破千年暗，一念慈心照四方。予人玫瑰手留香，善緣處處是吉祥。' },
    meaning: {
      en: 'One lamp can end a long darkness, and one kind thought can light the way for others. What you give away leaves its fragrance on your hands.',
      'zh-Hans': '一盏灯能破除长久的黑暗，一念慈心能照亮他人。赠人玫瑰，手有余香。',
      'zh-Hant': '一盞燈能破除長久的黑暗，一念慈心能照亮他人。贈人玫瑰，手有餘香。',
      ms: 'Sebuah pelita boleh menamatkan kegelapan yang lama, dan satu niat baik boleh menerangi jalan orang lain. Apa yang anda beri meninggalkan haruman di tangan anda.',
      ko: '등불 하나가 오랜 어둠을 걷어 내고, 자비로운 한 생각이 남의 길을 밝힙니다. 장미를 건네면 손에 향기가 남습니다.',
      ja: '一つの灯が長い闇を破り、一つの慈しみの思いが人の道を照らします。人に贈ったものは、手に香りを残します。' } },
];
