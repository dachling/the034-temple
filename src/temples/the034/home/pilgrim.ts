import type { WordTable } from '../../../app/home/words';

// The pilgrimage of Sudhana. The 53 chapters themselves are in content/pilgrim.
// Each line: English, 简体, 繁體, Bahasa Melayu, 한국어, 日本語.
export const PILGRIM_WORDS: WordTable = {
  'pil.title': ["Sudhana's Fifty-three Visits", '善财童子五十三参', '善財童子五十三參', 'Lima Puluh Tiga Kunjungan Sudhana', '선재동자의 쉰세 번의 만남', '善財童子 五十三の訪問'],
  'pil.intro': ['A boy walks from teacher to teacher, asking how to live with wisdom and kindness. Every chapter is open: read them in any order.', '一个孩子走访一位又一位老师，请教怎样活得有智慧、有慈悲。每一章都已开放，可以随意选读。', '一個孩子走訪一位又一位老師，請教怎樣活得有智慧、有慈悲。每一章都已開放，可以隨意選讀。', 'Seorang budak lelaki berjalan dari seorang guru ke seorang guru, bertanya cara hidup dengan bijaksana dan baik hati. Semua bab terbuka: bacalah mengikut susunan yang anda suka.', '한 아이가 스승을 차례로 찾아다니며 지혜롭고 자비롭게 사는 길을 묻습니다. 모든 장이 열려 있으니 원하는 순서로 읽으세요.', '一人の少年が師から師へと歩き、智慧と慈しみをもって生きる道をたずねます。どの章も開いています。お好きな順にお読みください。'],
  'pil.honest': ['These retellings are our own. They follow the 80-fascicle Chinese translation of the sutra (T279) and count the visits as the monk Weibai did (T1891). They have not yet been reviewed by a scholar.', '这些故事由本寺重述，依据八十卷《华严经》（T279），次第依惟白禅师《文殊指南图赞》（T1891）。内容尚未经学者审阅。', '這些故事由本寺重述，依據八十卷《華嚴經》（T279），次第依惟白禪師《文殊指南圖讚》（T1891）。內容尚未經學者審閱。', 'Penceritaan semula ini karya kami sendiri. Ia mengikut terjemahan Cina 80 fasikel (T279), dengan kiraan kunjungan menurut sami Weibai (T1891). Ia belum disemak oleh sarjana.', '이 이야기는 저희가 다시 쓴 것입니다. 80권본 《화엄경》(T279)을 따르고, 차례는 유백 선사의 책(T1891)을 따랐습니다. 아직 학자의 검토를 받지 않았습니다.', 'この物語は私たちが語り直したものです。八十巻本『華厳経』（T279）に基づき、訪問の数え方は惟白禅師の書（T1891）に従っています。まだ学者の確認は受けていません。'],
  'pil.chapter': ['Chapter {n}', '第 {n} 参', '第 {n} 參', 'Bab {n}', '제{n}장', '第{n}章'],
  'pil.continue': ['Continue', '继续', '繼續', 'Sambung', '이어 읽기', '続きを読む'],
  'pil.begin': ['Begin with Chapter 1', '从第一参开始', '從第一參開始', 'Mula dengan Bab 1', '제1장부터 읽기', '第1章から読む'],
  'pil.read': ['Read', '已读', '已讀', 'Sudah dibaca', '읽음', '読了'],
  'pil.count': ['{n} of {total} chapters read', '已读 {n} / {total} 参', '已讀 {n} / {total} 參', '{n} daripada {total} bab dibaca', '{total}장 중 {n}장 읽음', '{total}章中{n}章読了'],
  'pil.gate': ['What this teacher shared', '这位老师的法门', '這位老師的法門', 'Ajaran yang dikongsi guru ini', '이 스승이 나눈 가르침', 'この師が伝えたこと'],
  'pil.explain': ['In simple words', '简单地说', '簡單地說', 'Secara mudah', '쉽게 말하면', 'やさしく言うと'],
  'pil.question': ['A question to carry with you', '带着这个问题走', '帶著這個問題走', 'Satu soalan untuk dibawa bersama', '마음에 품고 갈 질문', '心にたずさえる問い'],
  'pil.reflect': ['Write in my journal', '写进我的日记', '寫進我的日記', 'Tulis dalam jurnal saya', '내 일기에 쓰기', '日記に書く'],
  'pil.sources': ['Sources', '出处', '出處', 'Sumber', '출처', '出典'],
  'pil.sourceNote': ['Retold in simple words from the Avatamsaka (Flower Garland) Sutra. The picture is an original drawing, not a historical likeness.', '依《大方广佛华严经·入法界品》以浅白文字重述。图画为原创，并非历史写真。', '依《大方廣佛華嚴經·入法界品》以淺白文字重述。圖畫為原創，並非歷史寫真。', 'Diceritakan semula dengan bahasa mudah daripada Sutra Avatamsaka. Gambar ini lukisan asli, bukan rupa sebenar dari sejarah.', '《대방광불화엄경》 「입법계품」을 쉬운 말로 다시 썼습니다. 그림은 새로 그린 것이며 역사 속 실제 모습이 아닙니다.', '『大方広仏華厳経』入法界品をやさしい言葉で語り直したものです。絵は描き下ろしで、歴史上の姿を写したものではありません。'],
  'pil.next': ['Next chapter', '下一参', '下一參', 'Bab seterusnya', '다음 장', '次の章'],
  'pil.prev': ['Previous chapter', '上一参', '上一參', 'Bab sebelumnya', '이전 장', '前の章'],
  'pil.list': ['All chapters', '全部章节', '全部章節', 'Semua bab', '모든 장', 'すべての章'],
  'pil.finish': ['Finish the journey', '圆满这段旅程', '圓滿這段旅程', 'Tamatkan perjalanan', '여정 마치기', '旅を結ぶ'],
  'pil.finished': ['You have read the last chapter. The road stays open whenever you want to walk it again.', '你已读到最后一参。想再走一遍时，这条路一直都在。', '你已讀到最後一參。想再走一遍時，這條路一直都在。', 'Anda telah membaca bab terakhir. Jalan ini sentiasa terbuka jika anda mahu melaluinya lagi.', '마지막 장까지 읽으셨어요. 다시 걷고 싶을 때 이 길은 언제나 열려 있습니다.', '最後の章まで読み終えました。また歩きたくなったら、この道はいつでも開いています。'],
};
