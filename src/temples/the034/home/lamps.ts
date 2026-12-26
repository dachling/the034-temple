import type { WordTable } from '../../../app/home/words';

// Task 14 · Lamps Together. Each line: English, 简体, 繁體, Bahasa Melayu, 한국어, 日本語.
export const LAMP_WORDS: WordTable = {
  'lamps.light': ['Light a Lamp', '点一盏灯', '點一盞燈', 'Nyalakan Pelita', '등불 켜기', '灯をともす'],
  'lamps.view': ['View the Lamps', '看灯海', '看燈海', 'Lihat Pelita', '등불 보기', '灯を見る'],
  'lamps.sit': ['Sit Quietly', '静静坐一会儿', '靜靜坐一會兒', 'Duduk Diam', '고요히 앉기', '静かに座る'],
  'lamps.today': ['Today, {n} lamps have been lit.', '今天已点亮 {n} 盏灯。', '今天已點亮 {n} 盞燈。', 'Hari ini, {n} pelita telah dinyalakan.', '오늘 등불 {n}개가 켜졌습니다.', '今日、{n}の灯がともりました。'],
  'lamps.one': ['Today, 1 lamp has been lit.', '今天已点亮 1 盏灯。', '今天已點亮 1 盞燈。', 'Hari ini, 1 pelita telah dinyalakan.', '오늘 등불 1개가 켜졌습니다.', '今日、1つの灯がともりました。'],
  'lamps.zero': ['Today, 0 lamps have been lit. The first may be yours.', '今天点亮了 0 盏灯。第一盏可以由你来点。', '今天點亮了 0 盞燈。第一盞可以由你來點。', 'Hari ini, 0 pelita telah dinyalakan. Yang pertama boleh jadi milik anda.', '오늘 켜진 등불은 0개입니다. 첫 등불을 켜 보세요.', '今日ともった灯は0です。最初の一灯をともしてみませんか。'],
  'lamps.offline': ['Not connected to the temple, so today’s number cannot be shown.', '尚未连接寺院，无法显示今天的数目。', '尚未連接寺院，無法顯示今天的數目。', 'Tidak bersambung dengan kuil, jadi bilangan hari ini tidak dapat ditunjukkan.', '사찰에 연결되지 않아 오늘의 수를 보여 드릴 수 없습니다.', 'お寺に接続していないため、今日の数を表示できません。'],
  'lamps.about': ['Every lamp here was lit by a visitor today, in any room of the temple. The bank is empty again at midnight, Malaysia time.', '这里的每一盏灯，都是今天由寺中各个房间的访客点亮的。马来西亚时间午夜后重新开始。', '這裡的每一盞燈，都是今天由寺中各個房間的訪客點亮的。馬來西亞時間午夜後重新開始。', 'Setiap pelita di sini dinyalakan oleh pelawat hari ini, di mana-mana bilik kuil. Ia bermula semula pada tengah malam waktu Malaysia.', '이곳의 등불은 모두 오늘 사찰의 여러 방에서 방문객이 켠 것입니다. 말레이시아 시간 자정에 새로 시작합니다.', 'ここの灯はすべて、今日いずれかの部屋で参拝者がともしたものです。マレーシア時間の午前0時に新しく始まります。'],
  'lamps.capped': ['There is room here for {max}; the number above counts them all.', '灯架上可放 {max} 盏；上面的数目是全部的灯。', '燈架上可放 {max} 盞；上面的數目是全部的燈。', 'Di sini ada ruang untuk {max}; bilangan di atas mengira semuanya.', '이곳에는 {max}개까지 놓을 수 있으며, 위의 수는 전체 등불 수입니다.', 'ここに置けるのは{max}灯までです。上の数はすべての灯を数えています。'],
  'lamps.bar': ['Lamps lit today: {day} · this round {n} / {total}', '今日点灯：{day} · 本轮 {n} / {total}', '今日點燈：{day} · 本輪 {n} / {total}', 'Pelita hari ini: {day} · pusingan ini {n} / {total}', '오늘의 등불: {day} · 이번 차례 {n} / {total}', '今日の灯：{day} · 今回 {n} / {total}'],
  'lamps.unlit': ['An unlit lamp', '一盏未点的灯', '一盞未點的燈', 'Pelita yang belum dinyalakan', '아직 켜지 않은 등불', 'まだともっていない灯'],
  'lamps.unlitText': ['Would you like to light it for someone, or in silence?', '想为谁点亮它，还是静静地点？', '想為誰點亮它，還是靜靜地點？', 'Mahu menyalakannya untuk seseorang, atau dalam diam?', '누군가를 위해 켜시겠어요, 아니면 고요히 켜시겠어요?', 'どなたかのためにともしますか。それとも静かにともしますか。'],
  'lamps.dedicate': ['Choose a dedication', '选择回向', '選擇迴向', 'Pilih dedikasi', '회향 고르기', '回向を選ぶ'],
  'lamps.silent': ['Light it in silence', '静静点亮', '靜靜點亮', 'Nyalakan dalam diam', '고요히 켜기', '静かにともす'],
  'lamps.forWhom': ['This lamp is for…', '这盏灯献给……', '這盞燈獻給……', 'Pelita ini untuk…', '이 등불을 바칩니다…', 'この灯をささげる相手'],
  'lamps.private': ['Only you see this. It is not sent or kept.', '只有你看得到，不会发送，也不会保存。', '只有你看得到，不會傳送，也不會儲存。', 'Hanya anda melihatnya. Ia tidak dihantar atau disimpan.', '본인만 볼 수 있으며, 전송되거나 저장되지 않습니다.', 'あなただけに見えます。送信も保存もされません。'],
  'lamps.lightingFor': ['For {who}.', '献给：{who}。', '獻給：{who}。', 'Untuk {who}.', '{who}을(를) 위하여.', '{who}のために。'],
  'lamps.lightingSilent': ['In silence.', '静静地。', '靜靜地。', 'Dalam diam.', '고요히.', '静かに。'],
  'lamps.placed': ['Your lamp now stands with the others.', '你的灯已和大家的灯放在一起。', '你的燈已和大家的燈放在一起。', 'Pelita anda kini berada bersama yang lain.', '당신의 등불이 다른 등불과 함께 놓였습니다.', 'あなたの灯は、皆さんの灯とともにあります。'],
  'lamps.placedFor': ['Your lamp, for {who}, now stands with the others.', '你为“{who}”点的灯，已和大家的灯放在一起。', '你為「{who}」點的燈，已和大家的燈放在一起。', 'Pelita anda untuk {who} kini berada bersama yang lain.', '당신이 바친 등불({who})이 다른 등불과 함께 놓였습니다.', 'あなたの灯（{who}）は、皆さんの灯とともにあります。'],
};
