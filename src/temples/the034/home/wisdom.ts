import type { WordTable } from '../../../app/home/words';

// The daily wisdom screen (一日一禅) and today's kindness. The 365 entries themselves are in content/wisdom.
// Each line: English, 简体, 繁體, Bahasa Melayu, 한국어, 日本語.
export const WISDOM_WORDS: WordTable = {
  'wis.title': ["Today's Wisdom", '今日一禅', '今日一禪', 'Hikmah Hari Ini', '오늘의 지혜', '今日の一禅'],
  'wis.day': ['Day {n}', '第 {n} 天', '第 {n} 天', 'Hari ke-{n}', '{n}일째', '{n}日目'],
  'wis.question': ["Today's question", '今日一问', '今日一問', 'Soalan hari ini', '오늘의 질문', '今日の問い'],
  'wis.save': ['Save', '收藏', '收藏', 'Simpan', '간직하기', '保存する'],
  'wis.saved': ['Saved', '已收藏', '已收藏', 'Disimpan', '간직했어요', '保存済み'],
  'wis.reflect': ['Reflect', '写感想', '寫感想', 'Renungkan', '생각 적기', '振り返る'],
  'wis.meditate': ['Meditate · {n} min', '静坐 · {n} 分钟', '靜坐 · {n} 分鐘', 'Meditasi · {n} minit', '명상 · {n}분', '瞑想 · {n}分'],
  'wis.past': ['Past Wisdom', '往日禅语', '往日禪語', 'Hikmah Lalu', '지난 지혜', 'これまでの一禅'],
  'wis.today': ["Back to today", '回到今天', '回到今天', 'Kembali ke hari ini', '오늘로 돌아가기', '今日に戻る'],
  'wis.kindness': ["Today's kindness", '今日一善', '今日一善', 'Kebaikan hari ini', '오늘의 친절', '今日のやさしさ'],
  'wis.kindReflect': ['Reflect on My Experience', '写下我的体会', '寫下我的體會', 'Renungkan Pengalaman Saya', '내 경험 돌아보기', '体験を振り返る'],
  'wis.kindNote': ['Only if you wish. No photo or proof is needed.', '随喜而行，不需要照片或证明。', '隨喜而行，不需要照片或證明。', 'Jika anda sudi sahaja. Tiada gambar atau bukti diperlukan.', '하고 싶을 때만 하세요. 사진이나 증거는 필요 없어요.', 'したいときだけで大丈夫です。写真や証明はいりません。'],
  'wis.calendar': ['Calendar', '日历', '日曆', 'Kalendar', '달력', 'カレンダー'],
  'wis.favourites': ['Favourites ({n})', '收藏（{n}）', '收藏（{n}）', 'Kegemaran ({n})', '간직한 글 ({n})', 'お気に入り（{n}）'],
  'wis.search': ['Search past wisdom', '搜索往日禅语', '搜尋往日禪語', 'Cari hikmah lalu', '지난 지혜 찾기', 'これまでの一禅を探す'],
  'wis.none': ['Nothing found. Try another word.', '没有找到，换个词试试。', '沒有找到，換個詞試試。', 'Tiada hasil. Cuba perkataan lain.', '찾지 못했어요. 다른 낱말로 찾아보세요.', '見つかりませんでした。別の言葉でお試しください。'],
  'wis.noFav': ['When a line speaks to you, press Save and it will wait here.', '遇到喜欢的话，按“收藏”，它就会留在这里。', '遇到喜歡的話，按「收藏」，它就會留在這裡。', 'Apabila satu baris menyentuh hati anda, tekan Simpan dan ia akan menunggu di sini.', '마음에 닿는 글이 있으면 ‘간직하기’를 눌러 주세요. 여기에 모아 둘게요.', '心に残る言葉があれば「保存する」を押してください。ここに残ります。'],
  'wis.first': ['Your calendar begins today with Day 1. A new page opens each day.', '你的日历从今天的第 1 天开始，每天翻开新的一页。', '你的日曆從今天的第 1 天開始，每天翻開新的一頁。', 'Kalendar anda bermula hari ini dengan Hari ke-1. Satu halaman baharu dibuka setiap hari.', '오늘 1일째부터 시작해요. 날마다 새로운 글이 열려요.', '今日が1日目です。毎日、新しいページが開きます。'],
  'wis.prev': ['Previous month', '上个月', '上個月', 'Bulan sebelumnya', '지난달', '前の月'],
  'wis.next': ['Next month', '下个月', '下個月', 'Bulan seterusnya', '다음 달', '次の月'],
  'content.loading': ['Opening the page…', '正在翻开书页……', '正在翻開書頁……', 'Membuka halaman…', '페이지를 여는 중이에요…', 'ページを開いています…'],
  'content.offline': ['This page could not be reached just now. The temple is still here; please try again when you are connected.', '现在暂时打不开这一页。寺院一直都在，联网后再试一次就好。', '現在暫時打不開這一頁。寺院一直都在，連上網路後再試一次就好。', 'Halaman ini belum dapat dibuka sekarang. Kuil ini masih di sini; cuba lagi apabila anda mempunyai sambungan.', '지금은 이 페이지를 열 수 없어요. 사찰은 늘 여기 있으니, 인터넷에 연결된 뒤 다시 시도해 주세요.', '今はこのページを開けません。お寺はいつもここにあります。接続できたらもう一度お試しください。'],
  'content.retry': ['Try again', '再试一次', '再試一次', 'Cuba lagi', '다시 시도', 'もう一度'],
  'content.review': ['Original words written for this temple.', '本寺原创文字。', '本寺原創文字。', 'Kata-kata asli yang ditulis untuk kuil ini.', '이 사찰을 위해 새로 쓴 글입니다.', 'このお寺のために書き下ろした言葉です。'],
};
