import type { Lang } from '../../engine/types';

// Accessibility pass 2 (PL-07) and the no-3D tour (EN-07): chant captions, the skip link and
// the strings of the /tour/ pages. Everything else the tour shows (place names, legends, actions,
// fortunes, scriptures, passport and offering strings) is reused from the other dictionaries.

/**
 * The chanted phrase, one entry per synthesised syllable (audio.ts beats once per syllable).
 * `script` is the phrase as written in the visitor's language, `reading` how it is pronounced.
 */
export interface ChantLine { script: string[]; reading: string[] }
const HANS: ChantLine = { script: [...'南无阿弥陀佛'], reading: ['nā', 'mó', 'ā', 'mí', 'tuó', 'fó'] };
export const CHANT: Record<Lang, ChantLine> = {
  en: HANS, ms: HANS, 'zh-Hans': HANS,
  'zh-Hant': { script: [...'南無阿彌陀佛'], reading: HANS.reading },
  ko: { script: [...'南無阿彌陀佛'], reading: ['나', '무', '아', '미', '타', '불'] },
  ja: { script: ['南', '無', '阿', '弥', '陀', '仏'], reading: ['な', 'む', 'あ', 'み', 'だ', 'ぶつ'] },
};

export const ACCESS_DICTS: Record<Lang, Record<string, string>> = {
  en: {
    'cc.toggle': 'Chant captions on/off', 'cc.label': 'Chant captions',
    'cc.meaning': 'Namo Amituofo: “I take refuge in Amitabha Buddha”, the Buddha of boundless light.',
    'skip.temple': 'Skip to the temple', 'entry.no3d': 'Visit without 3D',
    'tour.title': 'Lingshan Temple without 3D: a guided tour', 'tour.short': 'Tour without 3D',
    'tour.desc': 'Walk through 灵山寺 Lingshan Temple page by page: every hall with its picture and story, plus candles, fortune sticks, scriptures and meditation that work on any device.',
    'tour.intro': 'Walk through the temple place by place: each hall with its picture and story, and simple practices that work on any device, with or without 3D graphics. Seals you collect here are shared with the 3D temple on this device.',
    'tour.skip': 'Skip to the tour', 'tour.contents': 'Places in the temple', 'tour.enter3d': 'Enter the 3D temple', 'tour.langs': 'Languages',
    'tour.place': 'Place {n} of {total}', 'tour.next': 'Next place', 'tour.prev': 'Previous place', 'tour.top': 'Back to the list of places',
    'tour.practices': 'Practices', 'tour.begin': 'Begin', 'tour.left': '{time} left',
    'tour.sealed': 'Seal collected', 'tour.recent': 'Recent offerings', 'tour.kind': 'Kind of offering', 'tour.bellRung': 'The bell rings out. Listen until it fades.',
    'tour.alt': 'The {place} in the 3D temple', 'tour.footer': 'This tour works without WebGL and with a keyboard or screen reader. Pictures are views of the 3D temple.',
  },
  'zh-Hans': {
    'cc.toggle': '诵经字幕开关', 'cc.label': '诵经字幕',
    'cc.meaning': '南无阿弥陀佛：皈依无量光明的阿弥陀佛。',
    'skip.temple': '跳到寺院', 'entry.no3d': '不用3D参访',
    'tour.title': '不用3D参访灵山寺：图文导览', 'tour.short': '无3D导览',
    'tour.desc': '一页一页走遍灵山寺：每座殿堂都有图片和故事，还能点灯、求签、读经、静坐，任何设备都能用。',
    'tour.intro': '一处一处走遍寺院：每座殿堂都有图片和故事，还有简单的修行，不论有没有3D画面，任何设备都能用。在这里盖的印章与这台设备上的3D寺院共用。',
    'tour.skip': '跳到导览', 'tour.contents': '寺院各处', 'tour.enter3d': '进入3D寺院', 'tour.langs': '语言',
    'tour.place': '第 {n} 处，共 {total} 处', 'tour.next': '下一处', 'tour.prev': '上一处', 'tour.top': '回到地点列表',
    'tour.practices': '修行', 'tour.begin': '开始', 'tour.left': '还剩 {time}',
    'tour.sealed': '已盖印', 'tour.recent': '最近的供奉', 'tour.kind': '供奉类型', 'tour.bellRung': '钟声响起，请静听它慢慢消散。',
    'tour.alt': '3D寺院中的{place}', 'tour.footer': '本导览不需要WebGL，可用键盘或读屏软件浏览。图片取自3D寺院。',
  },
  'zh-Hant': {
    'cc.toggle': '誦經字幕開關', 'cc.label': '誦經字幕',
    'cc.meaning': '南無阿彌陀佛：皈依無量光明的阿彌陀佛。',
    'skip.temple': '跳到寺院', 'entry.no3d': '不用3D參訪',
    'tour.title': '不用3D參訪靈山寺：圖文導覽', 'tour.short': '無3D導覽',
    'tour.desc': '一頁一頁走遍靈山寺：每座殿堂都有圖片和故事，還能點燈、求籤、讀經、靜坐，任何裝置都能用。',
    'tour.intro': '一處一處走遍寺院：每座殿堂都有圖片和故事，還有簡單的修行，不論有沒有3D畫面，任何裝置都能用。在這裡蓋的印章與這台裝置上的3D寺院共用。',
    'tour.skip': '跳到導覽', 'tour.contents': '寺院各處', 'tour.enter3d': '進入3D寺院', 'tour.langs': '語言',
    'tour.place': '第 {n} 處，共 {total} 處', 'tour.next': '下一處', 'tour.prev': '上一處', 'tour.top': '回到地點列表',
    'tour.practices': '修行', 'tour.begin': '開始', 'tour.left': '還剩 {time}',
    'tour.sealed': '已蓋印', 'tour.recent': '最近的供奉', 'tour.kind': '供奉類型', 'tour.bellRung': '鐘聲響起，請靜聽它慢慢消散。',
    'tour.alt': '3D寺院中的{place}', 'tour.footer': '本導覽不需要WebGL，可用鍵盤或讀屏軟體瀏覽。圖片取自3D寺院。',
  },
  ms: {
    'cc.toggle': 'Sari kata laungan hidup/mati', 'cc.label': 'Sari kata laungan',
    'cc.meaning': 'Namo Amituofo: “Saya berlindung kepada Buddha Amitabha”, Buddha cahaya tanpa batas.',
    'skip.temple': 'Langkau ke kuil', 'entry.no3d': 'Lawati tanpa 3D',
    'tour.title': 'Kuil Lingshan tanpa 3D: lawatan berpandu', 'tour.short': 'Lawatan tanpa 3D',
    'tour.desc': 'Jelajahi 灵山寺 Kuil Lingshan halaman demi halaman: setiap dewan dengan gambar dan kisahnya, serta lilin, batang tilikan, kitab dan meditasi yang berfungsi pada semua peranti.',
    'tour.intro': 'Jelajahi kuil dari satu tempat ke satu tempat: setiap dewan dengan gambar dan kisahnya, dan amalan ringkas yang berfungsi pada semua peranti, dengan atau tanpa grafik 3D. Cop yang anda kumpul di sini dikongsi dengan kuil 3D pada peranti ini.',
    'tour.skip': 'Langkau ke lawatan', 'tour.contents': 'Tempat di kuil', 'tour.enter3d': 'Masuk kuil 3D', 'tour.langs': 'Bahasa',
    'tour.place': 'Tempat {n} daripada {total}', 'tour.next': 'Tempat seterusnya', 'tour.prev': 'Tempat sebelumnya', 'tour.top': 'Kembali ke senarai tempat',
    'tour.practices': 'Amalan', 'tour.begin': 'Mula', 'tour.left': '{time} lagi',
    'tour.sealed': 'Cop dikumpul', 'tour.recent': 'Persembahan terkini', 'tour.kind': 'Jenis persembahan', 'tour.bellRung': 'Loceng berbunyi. Dengarlah sehingga bunyinya hilang.',
    'tour.alt': '{place} di kuil 3D', 'tour.footer': 'Lawatan ini berfungsi tanpa WebGL dan dengan papan kekunci atau pembaca skrin. Gambar ialah pemandangan kuil 3D.',
  },
  ko: {
    'cc.toggle': '염불 자막 켜기/끄기', 'cc.label': '염불 자막',
    'cc.meaning': '나무아미타불: 끝없는 빛의 부처님이신 아미타불께 귀의합니다.',
    'skip.temple': '사찰로 건너뛰기', 'entry.no3d': '3D 없이 둘러보기',
    'tour.title': '3D 없이 보는 영산사: 안내 순례', 'tour.short': '3D 없이 둘러보기',
    'tour.desc': '영산사(灵山寺)를 한 페이지씩 둘러보세요. 전각마다 사진과 이야기가 있고, 어떤 기기에서도 되는 연등, 점대, 경전 읽기, 명상이 있습니다.',
    'tour.intro': '사찰을 한 곳씩 둘러보세요. 전각마다 사진과 이야기가 있고, 3D 그래픽이 있든 없든 어떤 기기에서도 할 수 있는 간단한 수행이 있습니다. 여기서 모은 인장은 이 기기의 3D 사찰과 함께 씁니다.',
    'tour.skip': '순례로 건너뛰기', 'tour.contents': '사찰의 장소', 'tour.enter3d': '3D 사찰 입장', 'tour.langs': '언어',
    'tour.place': '{total}곳 중 {n}번째', 'tour.next': '다음 장소', 'tour.prev': '이전 장소', 'tour.top': '장소 목록으로 돌아가기',
    'tour.practices': '수행', 'tour.begin': '시작', 'tour.left': '{time} 남음',
    'tour.sealed': '인장 받음', 'tour.recent': '최근 공양', 'tour.kind': '공양 종류', 'tour.bellRung': '종소리가 울립니다. 소리가 사라질 때까지 들어 보세요.',
    'tour.alt': '3D 사찰의 {place}', 'tour.footer': '이 순례는 WebGL 없이, 키보드나 화면 낭독기로도 이용할 수 있습니다. 사진은 3D 사찰의 모습입니다.',
  },
  ja: {
    'cc.toggle': '読経の字幕 オン/オフ', 'cc.label': '読経の字幕',
    'cc.meaning': '南無阿弥陀仏：限りない光の仏、阿弥陀仏に帰依します。',
    'skip.temple': 'お寺へスキップ', 'entry.no3d': '3Dなしで参拝',
    'tour.title': '3Dなしで巡る霊山寺：案内ツアー', 'tour.short': '3Dなしのツアー',
    'tour.desc': '霊山寺（灵山寺）を1ページずつ巡りましょう。お堂ごとに写真と物語があり、どの端末でもできる灯明、おみくじ、読経、瞑想があります。',
    'tour.intro': 'お寺を一か所ずつ巡りましょう。お堂ごとに写真と物語があり、3D画面があってもなくても、どの端末でもできる簡単な修行があります。ここで集めた印は、この端末の3Dのお寺と共有されます。',
    'tour.skip': 'ツアーへスキップ', 'tour.contents': 'お寺の場所', 'tour.enter3d': '3Dのお寺に入る', 'tour.langs': '言語',
    'tour.place': '{total}か所中 {n}か所目', 'tour.next': '次の場所', 'tour.prev': '前の場所', 'tour.top': '場所の一覧に戻る',
    'tour.practices': '修行', 'tour.begin': '始める', 'tour.left': '残り {time}',
    'tour.sealed': '印をいただきました', 'tour.recent': '最近のお供え', 'tour.kind': 'お供えの種類', 'tour.bellRung': '鐘が鳴ります。音が消えるまで耳を澄ませてください。',
    'tour.alt': '3Dのお寺の{place}', 'tour.footer': 'このツアーはWebGLなしで、キーボードやスクリーンリーダーでも使えます。写真は3Dのお寺の眺めです。',
  },
};

/** The tour's address in each language (also used by the 3D entry screen and the sitemap). */
export const TOUR_PATH: Record<Lang, string> = { en: '/tour/', 'zh-Hans': '/tour/zh-hans/', 'zh-Hant': '/tour/zh-hant/', ms: '/tour/ms/', ko: '/tour/ko/', ja: '/tour/ja/' };
