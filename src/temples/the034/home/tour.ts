import type { WordTable } from '../../../app/home/words';

// Words for the moving practices in the 2D tour (/tour/). scripts/build-tour.mjs adds them to its dictionaries;
// the 3D temple does not load them.
// Each line: English, 简体, 繁體, Bahasa Melayu, 한국어, 日本語.

export const TOUR_WORDS: WordTable = {
  // ---- koi
  't2.koi.how': ['Press the button, or tap the water where you want the food to fall.', '按下按钮，或点一下水面，决定鱼食落在哪里。', '按下按鈕，或點一下水面，決定魚食落在哪裡。', 'Tekan butang, atau ketik air di tempat anda mahu makanan jatuh.', '버튼을 누르거나, 먹이를 떨어뜨릴 물 위를 눌러 보세요.', 'ボタンを押すか、えさを落としたい水面をタップしてください。'],
  't2.koi.alt': ['Koi swimming among lotus leaves, seen from above', '从上方看，锦鲤在荷叶间游动', '從上方看，錦鯉在荷葉間游動', 'Ikan koi berenang di celah daun teratai, dilihat dari atas', '연잎 사이를 헤엄치는 잉어를 위에서 본 모습', '蓮の葉の間を泳ぐ鯉を上から見たところ'],
  't2.koi.ate': ['The koi ate all {n} pieces and are drifting back among the leaves.', '锦鲤吃完了全部 {n} 粒鱼食，慢慢游回荷叶间。', '錦鯉吃完了全部 {n} 粒魚食，慢慢游回荷葉間。', 'Ikan koi sudah memakan kesemua {n} butir makanan dan berenang kembali ke celah daun.', '잉어들이 먹이 {n}알을 모두 먹고 연잎 사이로 돌아갑니다.', '鯉たちは{n}粒のえさをすべて食べ、葉の間へ戻っていきます。'],
  't2.koi.enough': ['There is plenty on the water. Let the koi eat first.', '水面上的鱼食已经够了，先让锦鲤吃吧。', '水面上的魚食已經夠了，先讓錦鯉吃吧。', 'Makanan di atas air sudah cukup. Biar ikan koi makan dahulu.', '물 위에 먹이가 충분해요. 먼저 잉어들이 먹게 해 주세요.', '水面のえさはもう十分です。まず鯉に食べさせてあげましょう。'],

  // ---- tea
  't2.tea.how': ['Make the tea yourself, one step at a time.', '一步一步，亲手泡一壶茶。', '一步一步，親手泡一壺茶。', 'Sediakan teh sendiri, satu langkah demi satu langkah.', '한 단계씩 직접 차를 우려 보세요.', 'ひとつずつ、自分の手でお茶をいれましょう。'],
  't2.tea.alt': ['A tea table with a kettle, a teapot and a cup', '茶桌上有水壶、茶壶和茶杯', '茶桌上有水壺、茶壺和茶杯', 'Meja teh dengan cerek, teko dan cawan', '주전자와 찻주전자, 찻잔이 놓인 찻상', 'やかん、急須、湯のみが置かれた茶卓'],
  't2.tea.s1': ['Warm the pot', '温壶', '溫壺', 'Panaskan teko', '찻주전자 데우기', '急須を温める'],
  't2.tea.s2': ['Add the leaves', '投茶', '投茶', 'Masukkan daun teh', '찻잎 넣기', '茶葉を入れる'],
  't2.tea.s3': ['Pour the water', '注水', '注水', 'Tuang air', '물 붓기', '湯を注ぐ'],
  't2.tea.s4': ['Wait while it steeps', '静候出汤', '靜候出湯', 'Tunggu teh sebati', '우러나기를 기다리기', '蒸らして待つ'],
  't2.tea.s5': ['Serve the tea', '奉茶', '奉茶', 'Hidangkan teh', '차 따르기', 'お茶をつぐ'],
  't2.tea.d1': ['The pot is warm.', '茶壶已经温好了。', '茶壺已經溫好了。', 'Teko sudah panas.', '찻주전자가 따뜻해졌어요.', '急須が温まりました。'],
  't2.tea.d2': ['The leaves are in the pot.', '茶叶已放入壶中。', '茶葉已放入壺中。', 'Daun teh sudah berada di dalam teko.', '찻잎을 넣었어요.', '茶葉が入りました。'],
  't2.tea.d3': ['The pot is full and the leaves are opening.', '壶已注满，茶叶正在舒展。', '壺已注滿，茶葉正在舒展。', 'Teko sudah penuh dan daun teh sedang mengembang.', '물이 가득 차고 찻잎이 펴지고 있어요.', '急須が満ち、茶葉が開いてきました。'],
  't2.tea.d4': ['The tea is ready. There was nothing to do but wait.', '茶泡好了。刚才除了等待，什么也不必做。', '茶泡好了。剛才除了等待，什麼也不必做。', 'Teh sudah siap. Tadi tiada apa yang perlu dibuat selain menunggu.', '차가 다 우러났어요. 기다리는 것 말고는 할 일이 없었지요.', 'お茶が入りました。待つほかに、することはありませんでした。'],
  't2.tea.d5': ['Your tea is served. Sip slowly.', '茶已奉上，请慢慢品尝。', '茶已奉上，請慢慢品嚐。', 'Teh anda sudah dihidangkan. Hirup perlahan-lahan.', '차가 준비되었어요. 천천히 드세요.', 'お茶をどうぞ。ゆっくり味わってください。'],
  't2.tea.again': ['Make another pot', '再泡一壶', '再泡一壺', 'Buat satu teko lagi', '한 번 더 우리기', 'もう一度いれる'],

  // ---- pagoda
  't2.walk.how': ['Hold the button to walk, or press it once for each few steps. Three laps, clockwise.', '按住按钮行走，或每按一次走几步。顺时针绕三圈。', '按住按鈕行走，或每按一次走幾步。順時針繞三圈。', 'Tahan butang untuk berjalan, atau tekan sekali untuk beberapa langkah. Tiga pusingan, mengikut arah jam.', '버튼을 누르고 있으면 계속 걷고, 한 번 누르면 몇 걸음 걷습니다. 시계 방향으로 세 바퀴입니다.', 'ボタンを押し続けると歩き続け、一度押すと数歩進みます。時計回りに三周します。'],
  't2.walk.alt': ['The pagoda and its stone path, seen from above', '从上方看佛塔与环绕的石径', '從上方看佛塔與環繞的石徑', 'Pagoda dan laluan batunya, dilihat dari atas', '위에서 본 탑과 돌길', '上から見た塔と石の道'],
  't2.walk.go': ['Walk', '行走', '行走', 'Berjalan', '걷기', '歩く'],
  't2.walk.auto': ['Keep walking for me', '自动行走', '自動行走', 'Teruskan berjalan untuk saya', '계속 걷게 하기', '自動で歩く'],
  't2.walk.lap': ['Lap {n} of {total}', '第 {n} 圈，共 {total} 圈', '第 {n} 圈，共 {total} 圈', 'Pusingan {n} daripada {total}', '{total}바퀴 중 {n}바퀴', '{total}周のうち{n}周'],

  // ---- arhats
  't2.arhat.how': ['An old custom: start from any arhat and count to your age, then greet the one you reach. Or simply choose one.', '民间旧俗：从任意一尊罗汉数起，数到自己的岁数，向数到的那一尊行礼。也可以直接选一尊。', '民間舊俗：從任意一尊羅漢數起，數到自己的歲數，向數到的那一尊行禮。也可以直接選一尊。', 'Satu adat lama: mulakan daripada mana-mana arhat dan kira hingga umur anda, kemudian beri hormat kepada arhat yang anda temui. Atau pilih sahaja satu.', '오래된 풍습입니다. 아무 나한에서나 시작해 자기 나이만큼 센 뒤, 도착한 나한께 인사합니다. 그냥 한 분을 골라도 됩니다.', '古くからの習わしです。好きな羅漢から自分の年の数だけ数え、行き着いた羅漢にあいさつします。一体を選ぶだけでもかまいません。'],
  't2.arhat.note': ['This is a custom for reflection. It does not tell your fortune, and your age is not saved or sent anywhere.', '这只是供人省思的习俗，并非算命；你的岁数不会被保存，也不会被发送。', '這只是供人省思的習俗，並非算命；你的歲數不會被儲存，也不會被傳送。', 'Ini adat untuk renungan. Ia bukan tilikan nasib, dan umur anda tidak disimpan atau dihantar ke mana-mana.', '자신을 돌아보기 위한 풍습이며 점이 아닙니다. 나이는 저장되거나 전송되지 않습니다.', '自分を見つめるための習わしで、占いではありません。年齢は保存も送信もされません。'],
  't2.arhat.alt': ['Eighteen seated arhats in three rows', '十八尊罗汉分三排端坐', '十八尊羅漢分三排端坐', 'Lapan belas arhat duduk dalam tiga baris', '세 줄로 앉은 열여덟 나한', '三列に座る十八体の羅漢'],
  't2.arhat.age': ['Your age', '你的岁数', '你的歲數', 'Umur anda', '나이', '年齢'],
  't2.arhat.count': ['Count to my age', '数到我的岁数', '數到我的歲數', 'Kira hingga umur saya', '내 나이만큼 세기', '年の数だけ数える'],
  't2.arhat.bad': ['Please enter an age from 1 to 120.', '请输入 1 到 120 之间的岁数。', '請輸入 1 到 120 之間的歲數。', 'Sila masukkan umur antara 1 hingga 120.', '1부터 120 사이의 나이를 입력해 주세요.', '1から120までの年齢を入力してください。'],
  't2.arhat.from': ['Start from, or choose', '从这一尊数起，或直接选', '從這一尊數起，或直接選', 'Mula daripada, atau pilih', '시작할 나한 또는 고를 나한', '数え始める、または選ぶ羅漢'],
  't2.arhat.n': ['Arhat {n}', '第 {n} 尊罗汉', '第 {n} 尊羅漢', 'Arhat {n}', '{n}번째 나한', '{n}体目の羅漢'],
  't2.arhat.meet': ['Greet this one', '向这一尊行礼', '向這一尊行禮', 'Beri hormat kepada yang ini', '이 나한께 인사하기', 'この羅漢にあいさつする'],
  't2.arhat.reached': ['Count {age}: you reach arhat {n}, who bows to you.', '数到 {age}，来到第 {n} 尊罗汉，罗汉向你欠身回礼。', '數到 {age}，來到第 {n} 尊羅漢，羅漢向你欠身回禮。', 'Kiraan {age}: anda sampai kepada arhat {n}, yang tunduk hormat kepada anda.', '{age}까지 세어 {n}번째 나한께 왔습니다. 나한이 고개 숙여 인사합니다.', '{age}まで数えて{n}体目の羅漢に着きました。羅漢も頭を下げてくれます。'],
  't2.arhat.met': ['You greet arhat {n}, who bows in return.', '你向第 {n} 尊罗汉行礼，罗汉欠身回礼。', '你向第 {n} 尊羅漢行禮，羅漢欠身回禮。', 'Anda memberi hormat kepada arhat {n}, yang tunduk hormat kembali.', '{n}번째 나한께 인사하자 나한도 고개를 숙입니다.', '{n}体目の羅漢にあいさつすると、羅漢も頭を下げてくれます。'],
  't2.arhat.think': ['Something to reflect on today, one of the six perfections: {v}.', '今天可以想一想六度之一：{v}。', '今天可以想一想六度之一：{v}。', 'Sesuatu untuk direnungkan hari ini, salah satu daripada enam kesempurnaan: {v}.', '오늘 생각해 볼 육바라밀 가운데 하나: {v}.', '今日考えてみたい六波羅蜜のひとつ：{v}。'],
  't2.arhat.v0': ['generosity', '布施', '布施', 'kemurahan hati', '보시(나눔)', '布施（分かち合うこと）'],
  't2.arhat.v1': ['good conduct', '持戒', '持戒', 'tingkah laku yang baik', '지계(바른 행동)', '持戒（正しい行い）'],
  't2.arhat.v2': ['patience', '忍辱', '忍辱', 'kesabaran', '인욕(참을성)', '忍辱（耐え忍ぶこと）'],
  't2.arhat.v3': ['steady effort', '精进', '精進', 'usaha yang berterusan', '정진(꾸준한 노력)', '精進（たゆまぬ努力）'],
  't2.arhat.v4': ['meditation', '禅定', '禪定', 'meditasi', '선정(고요한 마음)', '禅定（静かな心）'],
  't2.arhat.v5': ['wisdom', '般若（智慧）', '般若（智慧）', 'kebijaksanaan', '지혜', '智慧'],

  // ---- drum
  't2.drum.alt': ['The great drum on its stand, with two mallets', '鼓架上的大法鼓与两支鼓槌', '鼓架上的大法鼓與兩支鼓槌', 'Gendang besar di atas penyangganya dengan dua pemukul', '받침대 위의 큰 법고와 북채 두 개', '台に据えた大太鼓と二本のばち'],
  't2.drum.beat': ['Beat {n} of {total}', '第 {n} 声，共 {total} 声', '第 {n} 聲，共 {total} 聲', 'Paluan {n} daripada {total}', '{total}번 중 {n}번째', '{total}打のうち{n}打目'],

  // ---- the virtual guide
  't2.ask.title': ['Ask the virtual guide', '请教虚拟向导', '請教虛擬嚮導', 'Tanya pemandu maya', '가상 안내자에게 묻기', 'バーチャル案内役に尋ねる'],
  't2.ask.label': ['Automated guide with prepared answers. Not a real monk or teacher, and not a live person.', '自动向导，答案均为预先准备。并非真正的法师或老师，也不是真人在线。', '自動嚮導，答案均為預先準備。並非真正的法師或老師，也不是真人在線。', 'Pemandu automatik dengan jawapan yang disediakan. Bukan sami atau guru sebenar, dan bukan orang yang sedang berada dalam talian.', '미리 준비된 답을 드리는 자동 안내입니다. 실제 스님이나 스승이 아니며, 사람이 응답하는 것도 아닙니다.', '用意された答えを返す自動案内です。本物の僧侶や師ではなく、人が応対しているのでもありません。'],
  't2.ask.choose': ['Choose a question', '请选择一个问题', '請選擇一個問題', 'Pilih satu soalan', '질문을 골라 주세요', '質問を選んでください'],
  't2.ask.see': ['See this place:', '前往看看：', '前往看看：', 'Lihat tempat ini:', '이곳 보기:', 'この場所を見る：'],

  // ---- journal
  't2.jr.saved': ['Saved on this device.', '已保存在此设备上。', '已儲存在此裝置上。', 'Disimpan pada peranti ini.', '이 기기에 저장했어요.', 'この端末に保存しました。'],
  't2.jr.changed': ['Your change is saved.', '修改已保存。', '修改已儲存。', 'Perubahan anda disimpan.', '수정한 내용을 저장했어요.', '変更を保存しました。'],
  't2.jr.gone': ['The entry is deleted.', '这篇日记已删除。', '這篇日記已刪除。', 'Entri itu telah dipadamkan.', '기록을 삭제했어요.', '記録を削除しました。'],
  't2.jr.empty': ['Write a few words first.', '请先写几句话。', '請先寫幾句話。', 'Tulis beberapa patah kata dahulu.', '먼저 몇 마디 적어 주세요.', 'まず少し書いてください。'],
  't2.jr.none': ['No entries yet.', '还没有日记。', '還沒有日記。', 'Belum ada entri.', '아직 기록이 없어요.', 'まだ記録はありません。'],
  't2.jr.list': ['Your entries', '你的日记', '你的日記', 'Entri anda', '나의 기록', 'あなたの記録'],

  // ---- lamps
  't2.lamp.alt': ['Oil lamps on a tiered stand in the evening', '夜色中层层灯架上的油灯', '夜色中層層燈架上的油燈', 'Pelita minyak di atas rak bertingkat pada waktu malam', '저녁 무렵 층층이 놓인 등잔', '夕暮れの段に並ぶ灯明'],
  't2.lamp.ded': ['Light it for', '为谁点灯', '為誰點燈', 'Nyalakan untuk', '누구를 위해 밝힐까요', '誰のためにともしますか'],
  't2.lamp.light': ['Light a lamp', '点一盏灯', '點一盞燈', 'Nyalakan pelita', '등 밝히기', '灯明をともす'],
  't2.lamp.mine': ['Your lamp is lit, for {who}.', '你的灯已点亮，为{who}。', '你的燈已點亮，為{who}。', 'Pelita anda sudah menyala, untuk {who}.', '당신의 등이 켜졌습니다. 마음을 전하는 대상: {who}.', 'あなたの灯明がともりました。捧げる相手：{who}。'],
  't2.lamp.count': ['Lamps lit by visitors today: {n}', '今天访客点亮的灯：{n} 盏', '今天訪客點亮的燈：{n} 盞', 'Pelita yang dinyalakan pelawat hari ini: {n}', '오늘 방문자들이 밝힌 등: {n}개', '今日、参拝者がともした灯明：{n}'],
  't2.lamp.off': ['The shared count is not available right now. A lamp you light still shines here on your screen, but it is not added to a shared total.', '目前无法取得共同的灯数。你点的灯仍会在你的屏幕上亮起，但不会计入共同总数。', '目前無法取得共同的燈數。你點的燈仍會在你的螢幕上亮起，但不會計入共同總數。', 'Kiraan bersama tidak tersedia buat masa ini. Pelita yang anda nyalakan tetap bersinar pada skrin anda, tetapi tidak ditambah kepada jumlah bersama.', '지금은 함께 밝힌 등의 수를 불러올 수 없어요. 당신이 밝힌 등은 이 화면에서 빛나지만 전체 수에는 더해지지 않습니다.', '現在、みんなの灯明の数を取得できません。あなたの灯明はこの画面でともりますが、全体の数には加わりません。'],
  't2.lamp.slow': ['Your lamp shines here, but it was not counted: please light lamps unhurriedly and try again in a little while.', '你的灯在这里亮着，但没有计入总数：请慢慢点灯，稍后再试。', '你的燈在這裡亮著，但沒有計入總數：請慢慢點燈，稍後再試。', 'Pelita anda bersinar di sini, tetapi tidak dikira: sila nyalakan pelita tanpa tergesa-gesa dan cuba lagi sebentar lagi.', '당신의 등은 여기서 빛나지만 전체 수에는 더해지지 않았어요. 천천히 밝혀 주시고 잠시 후 다시 해 보세요.', 'あなたの灯明はここでともっていますが、数には加わりませんでした。ゆっくりと、少し時間をおいてお試しください。'],
};
