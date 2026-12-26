import type { WordTable } from '../../../app/home/words';

// Words and rules of the virtual guest master (虚拟知客师父, Task 6). It is an automated guide with prepared answers:
// no AI service is called, nothing typed is stored or sent. The rules are plain data so the 3D temple and the 2D tour
// can share them. Each line: English, 简体, 繁體, Bahasa Melayu, 한국어, 日本語.

export const GUIDE_WORDS: WordTable = {
  'gd.name': ['Virtual Guest Master', '虚拟知客师父', '虛擬知客師父', 'Penyambut Tetamu Maya', '가상 지객 스님', 'バーチャル知客'],
  'gd.welcome': ['Welcome. How may I assist you?', '欢迎。有什么可以帮您？', '歡迎。有什麼可以幫您？', 'Selamat datang. Apa yang boleh saya bantu?', '어서 오세요. 무엇을 도와드릴까요?', 'ようこそ。何かお手伝いしましょうか。'],
  'gd.show': ['Show Me Around', '带我参观', '帶我參觀', 'Tunjukkan Saya Sekitar', '둘러보기 안내', '境内を案内して'],
  'gd.culture': ['Explain Buddhist Culture', '介绍佛教文化', '介紹佛教文化', 'Terangkan Budaya Buddha', '불교 문화 알아보기', '仏教文化を知りたい'],
  'gd.meditate': ['Guide My Meditation', '引导我静坐', '引導我靜坐', 'Pandu Meditasi Saya', '명상 안내', '瞑想を案内して'],
  'gd.quiet': ['I Need a Quiet Moment', '我想静一静', '我想靜一靜', 'Saya Perlu Masa Tenang', '조용한 시간이 필요해요', '静かな時間がほしい'],
  'gd.ask': ['Ask a Question', '我想提问', '我想提問', 'Tanya Soalan', '질문하기', '質問する'],
  'gd.note': ['An automated virtual guide with prepared answers. Not a real monk, and not a live AI chat. What you type is not saved or sent.', '这是自动虚拟向导，使用预先写好的答案；不是真正的法师，也不是即时 AI 对话。你输入的文字不会保存或发送。', '這是自動虛擬嚮導，使用預先寫好的答案；不是真正的法師，也不是即時 AI 對話。你輸入的文字不會保存或傳送。', 'Pemandu maya automatik dengan jawapan yang disediakan. Bukan sami sebenar dan bukan sembang AI langsung. Apa yang anda taip tidak disimpan atau dihantar.', '미리 준비한 답을 보여 주는 자동 가상 안내입니다. 실제 스님도, 실시간 AI 대화도 아닙니다. 입력한 글은 저장되거나 전송되지 않습니다.', '用意された答えを返す自動の案内役です。本物の僧侶でも、AIとの対話でもありません。入力した文字は保存も送信もされません。'],
  'gd.type': ['Type a question', '输入你的问题', '輸入你的問題', 'Taip soalan anda', '질문을 입력하세요', '質問を入力'],
  'gd.example': ['For example: Where is the Lotus Pond?', '例如：莲花池在哪里？', '例如：蓮花池在哪裡？', 'Contohnya: Di manakah Kolam Teratai?', '예: 연못은 어디에 있나요?', '例：蓮池はどこですか？'],
  'gd.send': ['Ask', '提问', '提問', 'Tanya', '질문', '聞く'],
  'gd.go': ['Take Me There', '带我去', '帶我去', 'Bawa Saya ke Sana', '그곳으로 데려다주세요', '連れて行って'],
  'gd.med3': ['Meditate', '静坐', '靜坐', 'Bermeditasi', '명상하기', '瞑想する'],
  'gd.bamboo': ['Visit Bamboo Forest', '去竹林走走', '去竹林走走', 'Lawat Hutan Buluh', '대나무 숲으로', '竹林へ行く'],
  'gd.read': ['Read Related Scripture', '阅读相关经文', '閱讀相關經文', 'Baca Kitab Berkaitan', '관련 경전 읽기', '関連する経典を読む'],
  'gd.legend': ['Read the whole story', '阅读完整故事', '閱讀完整故事', 'Baca kisah penuh', '이야기 전체 읽기', '物語をすべて読む'],
  'gd.more': ['Another question', '再问一个问题', '再問一個問題', 'Soalan lain', '다른 질문', '別の質問'],
  'gd.topics': ['Which would you like to know about?', '你想了解哪一个？', '你想了解哪一個？', 'Yang mana ingin anda ketahui?', '무엇을 알고 싶으세요?', 'どれについて知りたいですか？'],
  'gd.canDo': ['{zone}. Here you can: {list}.', '{zone}。在这里你可以：{list}。', '{zone}。在這裡你可以：{list}。', '{zone}. Di sini anda boleh: {list}.', '{zone}. 이곳에서 할 수 있는 일: {list}.', '{zone}。ここでできること：{list}。'],
  'gd.next': ['Next place', '下一处', '下一處', 'Tempat seterusnya', '다음 장소', '次の場所へ'],
  'gd.stop': ['I will stay here', '我想留在这里', '我想留在這裡', 'Saya mahu tinggal di sini', '여기 머물게요', 'ここにいます'],
  'gd.stopN': ['Stop {n} of {total}', '第 {n} 站，共 {total} 站', '第 {n} 站，共 {total} 站', 'Hentian {n} daripada {total}', '{total}곳 중 {n}번째', '{total}か所中{n}か所目'],
  'gd.source': ['Source: {s}', '出处：{s}', '出處：{s}', 'Sumber: {s}', '출처: {s}', '出典：{s}'],

  // ---- answers with care
  'gd.a.stress': ['Would you prefer a three-minute meditation or a quiet walk through the Bamboo Forest?', '你想静坐三分钟，还是到竹林里安静地走一走？', '你想靜坐三分鐘，還是到竹林裡安靜地走一走？', 'Anda mahu meditasi tiga minit atau berjalan perlahan di Hutan Buluh?', '3분 명상을 할까요, 아니면 대나무 숲을 조용히 걸어 볼까요?', '3分間の瞑想と、竹林の静かな散歩、どちらがよいですか？'],
  'gd.a.sad': ['I am sorry it feels heavy. You could write it down privately in the Reflection Courtyard, or sit quietly for three minutes.', '听起来心里很沉。你可以在静思庭私下写一写，或静静地坐三分钟。', '聽起來心裡很沉。你可以在靜思庭私下寫一寫，或靜靜地坐三分鐘。', 'Saya faham ia terasa berat. Anda boleh menulisnya secara peribadi di Halaman Renungan, atau duduk tenang selama tiga minit.', '마음이 무거우시군요. 성찰의 뜰에서 혼자만의 글을 쓰거나 3분 동안 조용히 앉아 보세요.', '心が重いのですね。内省の庭でそっと書きとめるか、3分間静かに座ってみませんか。'],
  'gd.a.miss': ['Missing someone is a way of loving them. In the Memorial Hall you can light a candle for them.', '思念，也是爱的一种方式。你可以到纪念堂为他们点一支蜡烛。', '思念，也是愛的一種方式。你可以到紀念堂為他們點一支蠟燭。', 'Merindui seseorang ialah satu cara menyayangi mereka. Di Dewan Peringatan, anda boleh menyalakan lilin untuk mereka.', '그리움도 사랑의 한 모습입니다. 추모당에서 그분을 위해 촛불을 켤 수 있어요.', '恋しく思うのも愛のかたちです。追悼堂でその人のために灯をともせます。'],
  'gd.a.happy': ['How lovely. The Lantern Garden is a good place to share your good wish.', '真好。灯笼园很适合把你的祝愿分享出去。', '真好。燈籠園很適合把你的祝願分享出去。', 'Bagusnya. Taman Tanglung sesuai untuk berkongsi harapan baik anda.', '참 좋네요. 등불 정원에서 좋은 바람을 나눠 보세요.', 'すてきですね。灯籠の庭で、よい願いを分かち合ってみてください。'],
  'gd.a.crisis': ['Thank you for telling me. I am only an automated guide, and you deserve a real person right now. If you may be in danger, please call your local emergency number. In Malaysia, Befrienders KL listens 24 hours a day on 03-7627 2929. In other countries, findahelpline.com lists people who can help. If you can, tell someone near you how you feel.', '谢谢你告诉我。我只是自动向导，而你现在值得有一位真正的人陪伴。如果你可能有危险，请立即拨打当地的紧急电话。在马来西亚，吉隆坡 Befrienders 24 小时聆听：03-7627 2929。在其他国家，可在 findahelpline.com 找到能帮助你的人。如果可以，请告诉身边的人你的感受。', '謝謝你告訴我。我只是自動嚮導，而你現在值得有一位真正的人陪伴。如果你可能有危險，請立即撥打當地的緊急電話。在馬來西亞，吉隆坡 Befrienders 24 小時聆聽：03-7627 2929。在其他國家，可在 findahelpline.com 找到能幫助你的人。如果可以，請告訴身邊的人你的感受。', 'Terima kasih kerana memberitahu saya. Saya hanya pemandu automatik, dan anda layak ditemani manusia sebenar sekarang. Jika anda mungkin dalam bahaya, sila hubungi nombor kecemasan tempatan. Di Malaysia, Befrienders KL sedia mendengar 24 jam di 03-7627 2929. Di negara lain, lihat findahelpline.com. Jika boleh, beritahu seseorang berhampiran tentang perasaan anda.', '말해 주셔서 고맙습니다. 저는 자동 안내일 뿐이고, 지금 당신에게는 진짜 사람이 필요합니다. 위험할 수 있다면 바로 지역 긴급 전화로 연락해 주세요. 말레이시아에서는 Befrienders KL이 24시간 듣고 있습니다: 03-7627 2929. 다른 나라에서는 findahelpline.com에서 도와줄 사람을 찾을 수 있습니다. 가능하면 가까운 사람에게 지금 마음을 이야기해 주세요.', '話してくれてありがとうございます。私は自動の案内役にすぎません。今のあなたには、本当の人の支えが必要です。危険があるときは、すぐに地域の緊急番号へ電話してください。マレーシアでは Befrienders KL が24時間話を聞いてくれます：03-7627 2929。ほかの国では findahelpline.com で相談先を探せます。できれば、近くの人に今の気持ちを伝えてください。'],
  'gd.a.predict': ['I cannot see the future or promise blessings, and neither can the fortune sticks here. What I can do is offer a quiet place to think about your next good step.', '我不能预知未来，也不能许诺福报；这里的签文同样不能。我能做的，是给你一处安静的地方，想想下一步该怎么走。', '我不能預知未來，也不能許諾福報；這裡的籤文同樣不能。我能做的，是給你一處安靜的地方，想想下一步該怎麼走。', 'Saya tidak dapat melihat masa depan atau menjanjikan berkat, begitu juga batang ramalan di sini. Saya boleh menawarkan tempat tenang untuk memikirkan langkah baik anda yang seterusnya.', '저는 미래를 볼 수도, 복을 약속할 수도 없습니다. 이곳의 점괘도 마찬가지예요. 다만 다음 한 걸음을 생각할 조용한 자리를 안내할 수 있습니다.', '私は未来を見ることも、ご利益を約束することもできません。ここのおみくじも同じです。次のよい一歩を考える、静かな場所ならご案内できます。'],
  'gd.a.medical': ['I cannot judge or treat an illness. Please ask a doctor or pharmacist. If it is urgent, call your local emergency number.', '我不能诊断或治疗疾病，请咨询医生或药剂师。如情况紧急，请拨打当地急救电话。', '我不能診斷或治療疾病，請諮詢醫生或藥劑師。如情況緊急，請撥打當地急救電話。', 'Saya tidak boleh menentukan atau merawat penyakit. Sila tanya doktor atau ahli farmasi. Jika kecemasan, hubungi nombor kecemasan tempatan.', '저는 병을 진단하거나 치료할 수 없습니다. 의사나 약사에게 물어보세요. 급하면 지역 응급 번호로 전화하세요.', '私は病気の診断や治療はできません。医師や薬剤師にご相談ください。急ぐときは地域の救急番号へ電話してください。'],
  'gd.a.who': ['I am an automated virtual guide. I choose from answers that people prepared, so I am not a monk and I do not think as a person does. For personal guidance, please speak with a teacher you trust.', '我是自动虚拟向导，只会从预先准备的答案中挑选；我不是法师，也不像人那样思考。若需个人指导，请向你信任的老师请教。', '我是自動虛擬嚮導，只會從預先準備的答案中挑選；我不是法師，也不像人那樣思考。若需個人指導，請向你信任的老師請教。', 'Saya pemandu maya automatik. Saya memilih daripada jawapan yang telah disediakan, jadi saya bukan sami dan tidak berfikir seperti manusia. Untuk bimbingan peribadi, berbincanglah dengan guru yang anda percayai.', '저는 자동 가상 안내입니다. 준비된 답 가운데서 고를 뿐, 스님도 아니고 사람처럼 생각하지도 않습니다. 개인적인 가르침은 믿을 수 있는 스승께 여쭤보세요.', '私は自動の案内役です。用意された答えから選んでいるだけで、僧侶ではなく、人のように考えてもいません。個人的な導きは、信頼できる先生にご相談ください。'],
  'gd.a.none': ['I do not have a prepared answer for that, and I would rather say so than guess. You could ask about a place, a teaching such as karma or compassion, or how to do something here.', '这个问题我没有准备好的答案；与其乱猜，不如如实告诉你。你可以问某个地方、某个教义（例如因果或慈悲），或在这里怎样做某件事。', '這個問題我沒有準備好的答案；與其亂猜，不如如實告訴你。你可以問某個地方、某個教義（例如因果或慈悲），或在這裡怎樣做某件事。', 'Saya tiada jawapan yang disediakan untuk itu, dan lebih baik saya berterus terang daripada meneka. Anda boleh bertanya tentang sesuatu tempat, ajaran seperti karma atau belas kasihan, atau cara melakukan sesuatu di sini.', '그 질문에는 준비된 답이 없어요. 짐작하기보다 솔직히 말씀드립니다. 장소, 인과나 자비 같은 가르침, 또는 이곳에서 무언가를 하는 방법을 물어보세요.', 'その質問には用意した答えがありません。当て推量より、正直にお伝えします。場所のこと、因果や慈悲などの教え、ここでの作法について聞いてみてください。'],

  // ---- teachings: name, then a short explanation
  'gd.t.buddha': ['The Buddha', '佛陀', '佛陀', 'Buddha', '부처님', 'ブッダ'],
  'gd.x.buddha': ['“Buddha” means “one who is awake”. Siddhartha Gautama lived in northern India about 2,500 years ago. He left a comfortable home to understand suffering, and spent the rest of his life teaching what he found. Buddhists honour him as a teacher, not as a creator god.', '“佛陀”的意思是“觉悟的人”。悉达多·乔达摩约两千五百年前生活在印度北部，他离开舒适的家去了解苦，此后一生教导他所领悟的道理。佛教徒尊他为导师，而不是创造世界的神。', '「佛陀」的意思是「覺悟的人」。悉達多·喬達摩約兩千五百年前生活在印度北部，他離開舒適的家去了解苦，此後一生教導他所領悟的道理。佛教徒尊他為導師，而不是創造世界的神。', '“Buddha” bermaksud “orang yang sedar”. Siddhartha Gautama hidup di utara India kira-kira 2,500 tahun dahulu. Baginda meninggalkan rumah yang selesa untuk memahami penderitaan, lalu mengajar sepanjang hayatnya. Penganut Buddha menghormatinya sebagai guru, bukan tuhan pencipta.', '‘붓다’는 ‘깨어난 사람’이라는 뜻입니다. 고타마 싯다르타는 약 2,500년 전 인도 북부에 살았습니다. 괴로움을 이해하려고 편안한 집을 떠났고, 깨달은 것을 평생 가르쳤습니다. 불자들은 그분을 창조주가 아니라 스승으로 모십니다.', '「ブッダ」は「目覚めた人」という意味です。ゴータマ・シッダールタは約2500年前の北インドに生きた人で、苦しみを理解するために恵まれた家を離れ、悟ったことを生涯教え続けました。仏教徒は創造神ではなく、師として敬います。'],
  'gd.t.truths': ['The Four Noble Truths', '四圣谛', '四聖諦', 'Empat Kebenaran Mulia', '사성제', '四諦'],
  'gd.x.truths': ['The Buddha’s first teaching has four parts. Life includes suffering. Suffering has a cause: craving and clinging. It can end. And there is a path that leads to its end. It works like a doctor’s visit: the problem, the cause, the good news and the treatment.', '佛陀最初的教导分四部分：人生有苦；苦有原因，就是贪求和执着；苦可以止息；有一条通往止息的道路。它就像看医生：病症、病因、好消息和疗法。', '佛陀最初的教導分四部分：人生有苦；苦有原因，就是貪求和執著；苦可以止息；有一條通往止息的道路。它就像看醫生：病症、病因、好消息和療法。', 'Ajaran pertama Buddha ada empat bahagian. Hidup ada penderitaan. Penderitaan ada puncanya: keinginan dan keterikatan. Ia boleh berakhir. Dan ada jalan menuju pengakhirannya. Ia seperti berjumpa doktor: masalah, punca, berita baik dan rawatan.', '부처님의 첫 가르침은 네 부분입니다. 삶에는 괴로움이 있습니다. 괴로움에는 갈망과 집착이라는 원인이 있습니다. 괴로움은 끝날 수 있습니다. 그리고 그 끝으로 가는 길이 있습니다. 병원 진료처럼 증상, 원인, 희망, 치료의 순서입니다.', 'ブッダの最初の教えは四つです。人生には苦しみがある。苦しみには渇望と執着という原因がある。苦しみは終わらせることができる。そして、そこへ至る道がある。診察にたとえると、症状、原因、よい知らせ、治療です。'],
  'gd.t.path': ['The Eightfold Path', '八正道', '八正道', 'Jalan Lapan Lapis', '팔정도', '八正道'],
  'gd.x.path': ['The path has eight parts that support each other: right view, intention, speech, action, livelihood, effort, mindfulness and concentration. In short: understand clearly, live kindly and train the mind.', '这条道路有八个互相支持的部分：正见、正思惟、正语、正业、正命、正精进、正念、正定。简单地说：看清楚，善良地生活，训练自己的心。', '這條道路有八個互相支持的部分：正見、正思惟、正語、正業、正命、正精進、正念、正定。簡單地說：看清楚，善良地生活，訓練自己的心。', 'Jalan ini ada lapan bahagian yang saling menyokong: pandangan, niat, pertuturan, perbuatan, mata pencarian, usaha, kesedaran dan tumpuan yang betul. Ringkasnya: fahami dengan jelas, hidup dengan baik hati dan latih minda.', '이 길은 서로 돕는 여덟 부분입니다. 바른 견해, 생각, 말, 행동, 생계, 노력, 알아차림, 집중입니다. 짧게 말하면 분명히 이해하고, 친절하게 살고, 마음을 닦는 것입니다.', 'この道は支え合う八つから成ります。正しい見方、考え、言葉、行い、暮らし、努力、気づき、集中です。短く言えば、はっきり理解し、やさしく生き、心を育てることです。'],
  'gd.t.karma': ['Karma', '业与因果', '業與因果', 'Karma', '업과 인과', '業（カルマ）'],
  'gd.x.karma': ['Karma means action done on purpose. What we choose to think, say and do shapes us and affects others, as seeds grow into plants of their own kind. It is not fate, and it is never a reason to blame someone who suffers. The next choice is always open.', '“业”指有意的行为。我们选择怎样想、怎样说、怎样做，会塑造自己，也影响别人，就像种子长成同类的植物。它不是宿命，更不能用来责怪受苦的人。下一个选择，始终在我们手中。', '「業」指有意的行為。我們選擇怎樣想、怎樣說、怎樣做，會塑造自己，也影響別人，就像種子長成同類的植物。它不是宿命，更不能用來責怪受苦的人。下一個選擇，始終在我們手中。', 'Karma bermaksud perbuatan yang disengajakan. Apa yang kita pilih untuk fikir, kata dan buat membentuk diri kita dan memberi kesan kepada orang lain, seperti benih yang tumbuh menurut jenisnya. Ia bukan takdir, dan bukan alasan untuk menyalahkan orang yang menderita. Pilihan seterusnya sentiasa terbuka.', '업은 의도를 가지고 한 행동을 뜻합니다. 우리가 고른 생각, 말, 행동은 씨앗이 제 종류대로 자라듯 우리를 만들고 다른 이에게도 닿습니다. 업은 운명이 아니며, 괴로운 사람을 탓하는 이유도 될 수 없습니다. 다음 선택은 늘 열려 있습니다.', '業とは、意図をもった行いのことです。選んで考え、話し、行うことは、種がその種類の草木に育つように、自分を形づくり、人にも及びます。運命ではなく、苦しむ人を責める理由にもなりません。次の選択はいつも開かれています。'],
  'gd.t.impermanence': ['Impermanence', '无常', '無常', 'Ketidakkekalan', '무상', '無常'],
  'gd.x.impermanence': ['Everything that comes together also changes. This is not only sad news: because things change, hard days pass, and people can learn and grow. Seeing it clearly helps us hold on less tightly and care for what is here now.', '一切因缘和合的事物都会变化。这不只是令人伤感的事：正因为会变，难熬的日子会过去，人也能学习和成长。看清这一点，我们就能少一些执着，多一些珍惜当下。', '一切因緣和合的事物都會變化。這不只是令人傷感的事：正因為會變，難熬的日子會過去，人也能學習和成長。看清這一點，我們就能少一些執著，多一些珍惜當下。', 'Segala yang terbentuk juga akan berubah. Ini bukan berita sedih semata-mata: kerana ada perubahan, hari sukar berlalu dan manusia dapat belajar serta berkembang. Memahaminya membantu kita kurang bergantung dan lebih menghargai apa yang ada sekarang.', '모여서 이루어진 것은 모두 변합니다. 슬픈 이야기만은 아닙니다. 변하기 때문에 힘든 날도 지나가고 사람은 배우고 자랄 수 있습니다. 이를 잘 보면 덜 움켜쥐고 지금 곁에 있는 것을 더 아끼게 됩니다.', '集まってできたものは、みな変わっていきます。悲しいだけの話ではありません。変わるからこそ、つらい日は過ぎ、人は学び育つことができます。それがよく見えると、強くしがみつかず、今あるものを大切にできます。'],
  'gd.t.compassion': ['Compassion and loving-kindness', '慈悲', '慈悲', 'Belas kasihan dan kasih sayang', '자비', '慈悲'],
  'gd.x.compassion': ['慈 is the wish that others be happy. 悲 is the wish that they be free from suffering. An early teaching compares it to the way a mother protects her only child, and asks us to widen that care until it leaves nobody out, ourselves included.', '“慈”是愿众生快乐，“悲”是愿众生离苦。早期经典以母亲保护独生子来比喻，教我们把这份关怀不断扩大，直到不遗漏任何人，也包括自己。', '「慈」是願眾生快樂，「悲」是願眾生離苦。早期經典以母親保護獨生子來比喻，教我們把這份關懷不斷擴大，直到不遺漏任何人，也包括自己。', '慈 ialah harapan agar orang lain bahagia. 悲 ialah harapan agar mereka bebas daripada penderitaan. Ajaran awal membandingkannya dengan ibu yang melindungi anak tunggalnya, dan mengajak kita meluaskannya sehingga tiada sesiapa tertinggal, termasuk diri sendiri.', '자(慈)는 다른 이가 행복하기를, 비(悲)는 괴로움에서 벗어나기를 바라는 마음입니다. 초기 경전은 외아들을 지키는 어머니에 비유하며, 그 마음을 아무도 빠지지 않을 때까지 넓히라고 합니다. 자기 자신도 포함해서요.', '「慈」は人の幸せを願う心、「悲」は苦しみから離れてほしいと願う心です。初期の経典は、ひとり子を守る母にたとえ、その思いを誰ももれなくなるまで、自分も含めて広げるよう説きます。'],
  'gd.t.bodhisattva': ['Bodhisattva', '菩萨', '菩薩', 'Bodhisattva', '보살', '菩薩'],
  'gd.x.bodhisattva': ['A bodhisattva works for awakening for the good of everyone, not only for themselves. Guanyin stands for compassion, Manjushri for wisdom, Samantabhadra for good action, and Ksitigarbha for a promise to those who suffer most.', '菩萨为了利益一切众生而求觉悟，不只为自己。观音代表慈悲，文殊代表智慧，普贤代表善行，地藏代表对最苦众生的誓愿。', '菩薩為了利益一切眾生而求覺悟，不只為自己。觀音代表慈悲，文殊代表智慧，普賢代表善行，地藏代表對最苦眾生的誓願。', 'Bodhisattva berusaha mencapai kesedaran demi kebaikan semua, bukan dirinya sahaja. Guanyin melambangkan belas kasihan, Manjushri kebijaksanaan, Samantabhadra perbuatan baik, dan Ksitigarbha janji kepada mereka yang paling menderita.', '보살은 자신만이 아니라 모든 이를 위해 깨달음을 구합니다. 관음은 자비, 문수는 지혜, 보현은 선한 실천, 지장은 가장 괴로운 이들을 향한 서원을 나타냅니다.', '菩薩は、自分だけでなくすべての人のために悟りを求めます。観音は慈悲、文殊は智慧、普賢は善い行い、地蔵は最も苦しむ人への誓いを表します。'],
  'gd.t.emptiness': ['Emptiness', '空', '空', 'Kekosongan', '공', '空'],
  'gd.x.emptiness': ['Emptiness does not mean that nothing exists. It means nothing exists all by itself. A cup of tea needs leaves, water, sun, rain and the person who poured it. Because things depend on each other, they can change, and we are more connected than we think.', '“空”不是说什么都不存在，而是说没有任何事物能单独存在。一杯茶需要茶叶、水、阳光、雨露和倒茶的人。正因为万物互相依存，它们才会变化，而我们之间的联系也比想象中更深。', '「空」不是說什麼都不存在，而是說沒有任何事物能單獨存在。一杯茶需要茶葉、水、陽光、雨露和倒茶的人。正因為萬物互相依存，它們才會變化，而我們之間的聯繫也比想像中更深。', 'Kekosongan tidak bermaksud tiada apa-apa wujud. Maksudnya, tiada sesuatu yang wujud dengan sendirinya. Secawan teh memerlukan daun, air, matahari, hujan dan orang yang menuangnya. Kerana semuanya saling bergantung, ia boleh berubah, dan kita lebih terhubung daripada yang disangka.', '공은 아무것도 없다는 뜻이 아니라, 홀로 존재하는 것은 없다는 뜻입니다. 차 한 잔에는 찻잎, 물, 햇빛, 비, 그리고 따라 준 사람이 필요합니다. 서로 기대어 있기에 변할 수 있고, 우리는 생각보다 깊이 이어져 있습니다.', '空とは、何もないという意味ではなく、それだけで独立して在るものはないという意味です。一杯のお茶には、茶葉、水、日の光、雨、そして注いだ人が要ります。支え合っているからこそ変わることができ、私たちは思うより深くつながっています。'],
  'gd.t.nirvana': ['Nirvana', '涅槃', '涅槃', 'Nirvana', '열반', '涅槃'],
  'gd.x.nirvana': ['Nirvana is not a place in the sky. An early text describes it as the ending of greed, hatred and confusion, like a fire that goes out when no more fuel is added.', '涅槃不是天上的某个地方。早期经典说，它是贪、嗔、痴的止息，就像不再添柴，火便熄灭。', '涅槃不是天上的某個地方。早期經典說，它是貪、瞋、癡的止息，就像不再添柴，火便熄滅。', 'Nirvana bukan tempat di langit. Teks awal menerangkannya sebagai berakhirnya ketamakan, kebencian dan kekeliruan, seperti api yang padam apabila bahan bakarnya tidak ditambah.', '열반은 하늘 어딘가의 장소가 아닙니다. 초기 경전은 탐욕과 성냄과 어리석음이 그친 것이라고 설명합니다. 더는 땔감을 넣지 않아 불이 꺼지는 것과 같습니다.', '涅槃は空の上の場所ではありません。初期の経典は、貪り、怒り、愚かさが消えることだと説きます。薪を足さなければ火が静まるのと同じです。'],
  'gd.t.refuge': ['Taking refuge', '皈依三宝', '皈依三寶', 'Berlindung', '삼귀의', '三帰依'],
  'gd.x.refuge': ['Taking refuge means choosing what to lean on: the Buddha as teacher, the Dharma as the teaching, and the Sangha as the community that practises. It is a personal choice, and nobody needs to make it to visit this temple.', '皈依，就是选择依靠什么：以佛为师，以法为教导，以僧为共同修行的团体。这是个人的选择，参访本寺无需皈依。', '皈依，就是選擇依靠什麼：以佛為師，以法為教導，以僧為共同修行的團體。這是個人的選擇，參訪本寺無需皈依。', 'Berlindung bermaksud memilih tempat bersandar: Buddha sebagai guru, Dharma sebagai ajaran, dan Sangha sebagai komuniti yang mengamalkannya. Ia pilihan peribadi, dan tidak diperlukan untuk melawat kuil ini.', '귀의란 무엇에 기댈지 고르는 일입니다. 부처님을 스승으로, 법을 가르침으로, 승가를 함께 닦는 공동체로 삼습니다. 개인의 선택이며, 이 절을 찾는 데 필요한 조건은 아닙니다.', '帰依とは、何をよりどころにするかを選ぶことです。仏を師とし、法を教えとし、僧伽をともに学ぶ仲間とします。個人の選択であり、このお寺を訪れるのに必要なものではありません。'],
  'gd.t.merit': ['Merit and dedication', '功德与回向', '功德與迴向', 'Pahala dan pendedikasian', '공덕과 회향', '功徳と回向'],
  'gd.x.merit': ['Merit is the good that grows from giving, living honestly and training the mind. To dedicate merit is to wish that this good may help others too. It is not a payment, and it buys nothing. It is a way of making the heart bigger.', '功德是从布施、诚实生活和修心中生长出来的善。回向，就是愿这份善也能帮助别人。它不是付款，也买不到什么，而是让心更宽广的方法。', '功德是從布施、誠實生活和修心中生長出來的善。迴向，就是願這份善也能幫助別人。它不是付款，也買不到什麼，而是讓心更寬廣的方法。', 'Pahala ialah kebaikan yang tumbuh daripada memberi, hidup jujur dan melatih minda. Mendedikasikannya bermaksud berharap kebaikan itu turut membantu orang lain. Ia bukan bayaran dan tidak membeli apa-apa. Ia cara meluaskan hati.', '공덕은 베풀고, 정직하게 살고, 마음을 닦는 데서 자라는 선함입니다. 회향은 그 선함이 다른 이에게도 도움이 되기를 바라는 것입니다. 값을 치르는 일도, 무엇을 사는 일도 아닙니다. 마음을 넓히는 방법입니다.', '功徳とは、分かち合い、誠実に生き、心を育てることから生まれる善いものです。回向とは、それが人の助けにもなるよう願うことです。支払いではなく、何かを買うものでもありません。心を広げる方法です。'],
  'gd.t.mindfulness': ['Mindfulness and meditation', '正念与禅修', '正念與禪修', 'Kesedaran dan meditasi', '알아차림과 명상', '気づきと瞑想'],
  'gd.x.mindfulness': ['Mindfulness is knowing what is happening while it is happening: the breath, the body, a feeling, a thought. You do not have to empty the mind. You notice that it wandered, and you come back. Coming back is the practice.', '正念就是清楚知道当下正在发生什么：呼吸、身体、感受、念头。你不必清空头脑，只需发现它走远了，然后回来。回来，就是修习。', '正念就是清楚知道當下正在發生什麼：呼吸、身體、感受、念頭。你不必清空頭腦，只需發現它走遠了，然後回來。回來，就是修習。', 'Kesedaran ialah mengetahui apa yang berlaku ketika ia berlaku: nafas, tubuh, perasaan, fikiran. Anda tidak perlu mengosongkan minda. Anda sedar ia merayau, lalu kembali. Kembali itulah latihannya.', '알아차림은 지금 일어나는 일을 일어나는 동안 아는 것입니다. 숨, 몸, 느낌, 생각을 압니다. 마음을 비울 필요는 없습니다. 딴 데로 갔음을 알고 돌아옵니다. 돌아오는 것이 수행입니다.', '気づきとは、今起きていることを、起きているときに知ることです。呼吸、体、感情、考え。心を空っぽにする必要はありません。それたと気づき、戻ってくる。戻ることが修行です。'],
  'gd.t.lotus': ['The lotus', '莲花', '蓮花', 'Teratai', '연꽃', '蓮の花'],
  'gd.x.lotus': ['The lotus grows from mud, yet its flower opens clean above the water. In an early text the Buddha uses it as an image for himself: born in the world, grown up in the world, but not stained by it. It reminds us that difficulty can be the ground something good grows from.', '莲花从淤泥中生长，花朵却洁净地开在水面上。早期经典中，佛陀以莲花自喻：生于世间，长于世间，而不为世间所染。它提醒我们，困难也可以是善长出来的土壤。', '蓮花從淤泥中生長，花朵卻潔淨地開在水面上。早期經典中，佛陀以蓮花自喻：生於世間，長於世間，而不為世間所染。它提醒我們，困難也可以是善長出來的土壤。', 'Teratai tumbuh daripada lumpur, namun bunganya mekar bersih di atas air. Dalam teks awal, Buddha menggunakannya sebagai gambaran diri: lahir dan membesar di dunia, tetapi tidak dicemari olehnya. Ia mengingatkan bahawa kesukaran boleh menjadi tanah untuk kebaikan.', '연꽃은 진흙에서 자라지만 꽃은 물 위에서 깨끗하게 핍니다. 초기 경전에서 부처님은 자신을 연꽃에 비유합니다. 세상에 태어나 세상에서 자랐으나 세상에 물들지 않았다고요. 어려움도 좋은 것이 자라는 땅이 될 수 있음을 일깨웁니다.', '蓮は泥の中から育ち、花は水の上に清らかに開きます。初期の経典で、ブッダは自らを蓮にたとえました。世に生まれ、世に育ち、しかも世に染まらない、と。困難も、善いものが育つ土になりうると教えてくれます。'],
  'gd.t.precepts': ['The five precepts', '五戒', '五戒', 'Lima sila', '오계', '五戒'],
  'gd.x.precepts': ['Five promises many Buddhists choose to keep: not to kill, not to steal, not to harm through sexual conduct, not to lie, and not to cloud the mind with drink or drugs. An early text calls them gifts, because they let other people feel safe around you.', '许多佛教徒自愿遵守的五项承诺：不杀生、不偷盗、不邪淫、不妄语、不饮酒及使用迷乱心智之物。早期经典称它们为“施”，因为它们让别人在你身边感到安全。', '許多佛教徒自願遵守的五項承諾：不殺生、不偷盜、不邪淫、不妄語、不飲酒及使用迷亂心智之物。早期經典稱它們為「施」，因為它們讓別人在你身邊感到安全。', 'Lima janji yang dipilih oleh ramai penganut Buddha: tidak membunuh, tidak mencuri, tidak menyakiti melalui perbuatan seksual, tidak berbohong, dan tidak mengaburkan minda dengan arak atau dadah. Teks awal memanggilnya pemberian, kerana orang lain berasa selamat di sisi anda.', '많은 불자가 스스로 지키는 다섯 가지 약속입니다. 죽이지 않고, 훔치지 않고, 성으로 남을 해치지 않고, 거짓말하지 않고, 술이나 약물로 마음을 흐리지 않는 것입니다. 초기 경전은 이를 선물이라 부릅니다. 곁에 있는 사람이 안심할 수 있기 때문입니다.', '多くの仏教徒が自ら選んで守る五つの約束です。殺さない、盗まない、性の行いで人を傷つけない、うそをつかない、酒や薬で心を曇らせない。初期の経典はこれを「贈り物」と呼びます。まわりの人が安心できるからです。'],

  // ---- the principal places, in one line each
  'gd.p.entrance': ['The Mountain Gate marks the step from a busy day into a quiet one.', '山门是从忙碌走入清静的第一步。', '山門是從忙碌走入清靜的第一步。', 'Gerbang Gunung menandakan langkah dari hari yang sibuk ke suasana tenang.', '산문은 바쁜 하루에서 고요함으로 들어서는 첫걸음입니다.', '山門は、忙しさから静けさへ入る最初の一歩です。'],
  'gd.p.mainHall': ['The main hall is the heart of the temple. Stand, bow or simply look for as long as you like.', '大殿是寺院的中心。站着、礼拜或只是看看，想待多久都可以。', '大殿是寺院的中心。站著、禮拜或只是看看，想待多久都可以。', 'Dewan utama ialah jantung kuil. Berdiri, tunduk hormat atau sekadar memandang selama yang anda suka.', '대웅전은 절의 중심입니다. 서 있어도, 절해도, 그저 바라보아도 좋습니다.', '本堂はお寺の中心です。立っていても、礼拝しても、ただ眺めていてもかまいません。'],
  'gd.p.pond': ['The Lotus Pond is a peaceful place to observe the koi and float lotus lamps.', '莲花池很宁静，可以观赏锦鲤，也可以放莲花灯。', '蓮花池很寧靜，可以觀賞錦鯉，也可以放蓮花燈。', 'Kolam Teratai ialah tempat damai untuk melihat ikan koi dan mengapungkan lampu teratai.', '연못은 비단잉어를 바라보고 연등을 띄우는 평화로운 곳입니다.', '蓮池は、錦鯉を眺め、蓮の灯を浮かべる静かな場所です。'],
  'gd.p.pagoda': ['Visitors walk around the pagoda clockwise, one slow step at a time.', '访客顺时针绕塔而行，一步一步，慢慢地走。', '訪客順時針繞塔而行，一步一步，慢慢地走。', 'Pelawat berjalan mengelilingi pagoda ikut arah jam, selangkah demi selangkah.', '방문객은 탑을 시계 방향으로 천천히 한 걸음씩 돕니다.', '参拝者は塔のまわりを時計回りに、一歩ずつゆっくり歩きます。'],
  'gd.p.library': ['The Scripture Library keeps short texts you can read at your own pace.', '藏经阁收有短篇经文，可以按自己的速度慢慢读。', '藏經閣收有短篇經文，可以按自己的速度慢慢讀。', 'Perpustakaan Kitab menyimpan teks pendek yang boleh dibaca mengikut rentak anda.', '장경각에는 자기 속도로 읽을 수 있는 짧은 경전이 있습니다.', '経蔵には、自分のペースで読める短い経典があります。'],
  'gd.p.garden': ['The Field of Merit is where visitors plant something and care for it, a little each day.', '福田是访客亲手种植、每天照料一点点的地方。', '福田是訪客親手種植、每天照料一點點的地方。', 'Ladang Pahala ialah tempat pelawat menanam sesuatu dan menjaganya sedikit setiap hari.', '복밭은 방문객이 무언가를 심고 날마다 조금씩 돌보는 곳입니다.', '福田は、参拝者が何かを植え、毎日少しずつ世話をする場所です。'],
};

export const TOPICS = ['buddha', 'truths', 'path', 'karma', 'impermanence', 'compassion', 'bodhisattva', 'emptiness', 'nirvana', 'refuge', 'merit', 'mindfulness', 'lotus', 'precepts'] as const;
export type Topic = (typeof TOPICS)[number];
/** where each explanation comes from, and a text in our own library to read next (when there is one that fits) */
export const TOPIC_INFO: Record<Topic, { source: string; scripture?: string }> = {
  buddha: { source: 'Majjhima Nikāya 26 (Ariyapariyesanā Sutta) · 中部 26《圣求经》' },
  truths: { source: 'Saṃyutta Nikāya 56.11 (Dhammacakkappavattana Sutta) · 相应部 56.11《转法轮经》' },
  path: { source: 'Saṃyutta Nikāya 45.8 (Vibhaṅga Sutta) · 相应部 45.8' },
  karma: { source: 'Aṅguttara Nikāya 6.63 (Nibbedhika Sutta) · 增支部 6.63' },
  impermanence: { source: 'Dhammapada 277 · 《法句经》第 277 偈' },
  compassion: { source: 'Sutta Nipāta 1.8 (Karaṇīya Mettā Sutta) · 《慈经》', scripture: 'metta' },
  bodhisattva: { source: 'Avataṃsaka Sūtra, Vows of Samantabhadra · 《华严经·普贤行愿品》', scripture: 'dedication' },
  emptiness: { source: 'Heart Sūtra · 《般若波罗蜜多心经》', scripture: 'heart' },
  nirvana: { source: 'Saṃyutta Nikāya 38.1 (Nibbānapañhā Sutta) · 相应部 38.1' },
  refuge: { source: 'Dhammapada 188–192 · 《法句经》第 188–192 偈', scripture: 'refuge' },
  merit: { source: 'Aṅguttara Nikāya 8.36 (Puññakiriyavatthu Sutta) · 增支部 8.36', scripture: 'dedication' },
  mindfulness: { source: 'Majjhima Nikāya 10 (Satipaṭṭhāna Sutta) · 中部 10《念处经》' },
  lotus: { source: 'Aṅguttara Nikāya 4.36 (Doṇa Sutta) · 增支部 4.36' },
  precepts: { source: 'Aṅguttara Nikāya 8.39 (Abhisanda Sutta) · 增支部 8.39' },
};

const R = (s: string) => new RegExp(s, 'iu');
/** First match wins, and care comes first: danger, then what the guide must never pretend to do, then help. */
export const CARE: [key: 'crisis' | 'predict' | 'medical' | 'who', RegExp][] = [
  ['crisis', R(`\\b(suicid\\w*|kill (myself|me)|end (my life|it all)|want to die|(don.?t|do not) want to (live|be alive)|(hurt|harm)(ing)? myself|self.?harm|better off dead)\\b|自杀|自殺|不想活|想死|活不下去|结束生命|結束生命|轻生|輕生|伤害自己|傷害自己|自残|自殘|bunuh diri|(mahu|nak|ingin) mati|cederakan diri|자살|죽고 ?싶|살고 ?싶지|자해|死にたい|自殺|消えたい|生きていたくない|自傷`)],
  ['predict', R(`\\b(predict|my (future|fortune|destiny|luck)|lottery|4d|toto number|lucky numbers?|will i (win|be|get|find|pass|marry)|bless me|promise)\\b|预测|預測|算命|运势|運勢|未来会|未來會|彩票|中奖|中獎|万字|萬字|什么时候发财|什麼時候發財|保佑我|ramal|nasib saya|masa depan saya|nombor ekor|loteri|점쳐|운세|미래를|복권|占って|運勢|未来を|宝くじ`)],
  ['medical', R(`\\b(diagnos\\w*|my (illness|disease|cancer|medicine|medication|symptoms?)|(am|i.m) i? ?(sick|ill)|cure|treatment|depression|chest pain)\\b|诊断|診斷|治病|治好|癌|吃药|吃藥|症状|症狀|抑郁症|憂鬱症|sakit apa|penyakit|ubat|diagnosis|진단|암에|치료|우울증|약을|診断|病気|治療|うつ病|薬を`)],
  ['who', R(`\\b(are you (a |an )?(real|human|person|monk|ai|robot|bot|chatgpt|alive)|who are you|what are you)\\b|你是(真|人|谁|誰|ai|机器|機器|法师|法師|和尚)|您是(谁|誰|真)|siapa (kamu|anda|awak)|(kamu|anda|awak) (sami|manusia|robot|ai)|누구(세요|예요|입니까)|진짜 스님|사람(이에요|인가요|입니까)|あなたは(誰|だれ|人|本物|ai|ロボット)`)],
];
export const FEEL: [key: 'miss' | 'sad' | 'stress' | 'happy', RegExp][] = [
  ['miss', R(`\\b(miss (him|her|them|my|someone|mum|mom|dad)|passed away|(grief|grieving|mourning)|died|lost my)\\b|想念|思念|去世|过世|過世|离世|離世|rindu|meninggal|berkabung|그리워|그립|돌아가셨|恋しい|亡くな`)],
  ['sad', R(`\\b(sad|unhappy|lonely|heartbroken|crying|cry|down today|hopeless)\\b|难过|難過|伤心|傷心|悲伤|悲傷|孤单|孤單|寂寞|sedih|sunyi|kesepian|슬프|슬퍼|외로|悲しい|寂しい|さみしい|つらい`)],
  ['stress', R(`\\b(stress\\w*|anxious|anxiety|worried|worry|tired|exhausted|overwhelm\\w*|nervous|angry|burn.?out|can.?t sleep|quiet moment|calm (me )?down)\\b|压力|壓力|焦虑|焦慮|担心|擔心|好累|疲惫|疲憊|紧张|緊張|生气|生氣|失眠|静一静|靜一靜|tertekan|tekanan|risau|bimbang|penat|letih|marah|스트레스|불안|걱정|피곤|지쳤|화가|ストレス|不安|心配|疲れ|緊張|怒り|眠れ`)],
  ['happy', R(`\\b(i.?m happy|i am happy|feel(ing)? (happy|great|good|grateful)|good news)\\b|好开心|很开心|很開心|高兴|高興|gembira|bahagia hari|기뻐|행복해|うれしい|嬉しい|幸せです`)],
];
export const TOPIC_RULES: [Topic, RegExp][] = [
  ['truths', R('four noble|noble truths?|四圣谛|四聖諦|empat kebenaran|사성제|四諦|suffering|苦谛|苦諦')],
  ['path', R('eight.?fold|noble path|八正道|lapan lapis|팔정도')],
  ['karma', R('\\bkarma\\b|\\bkamma\\b|因果|业力|業力|业报|業報|인과|업보|カルマ|業とは')],
  ['impermanence', R('imperman|everything changes|无常|無常|ketidakkekalan|무상')],
  ['emptiness', R('emptiness|sunyata|heart sutra|心经|心經|空性|空是什么|空是什麼|色即是空|kekosongan|sutra hati|공이|반야심경|空とは|般若心経')],
  ['bodhisattva', R('bodhisattvas?|菩萨|菩薩|보살')],
  ['nirvana', R('nirvana|nibbana|enlighten|涅槃|开悟|開悟|觉悟|覺悟|열반|깨달음|悟り')],
  ['refuge', R('refuge|become (a )?buddhist|three jewels|皈依|三宝|三寶|归依|歸依|berlindung|귀의|帰依')],
  ['merit', R('\\bmerits?\\b|dedicat|功德|回向|迴向|pahala|공덕|회향|功徳')],
  ['precepts', R('precepts?|five rules|五戒|戒律|lima sila|오계|계율')],
  ['compassion', R('compassion|loving.?kindness|\\bmetta\\b|慈悲|慈心|belas kasihan|kasih sayang|자비')],
  ['mindfulness', R('mindful|what is meditation|why meditate|正念|禅修|禪修|什么是禅|什麼是禪|kesedaran|apa itu meditasi|알아차림|명상이란|気づきとは|瞑想とは')],
  ['lotus', R('(why|what|meaning).*lotus|lotus (mean|symbol)|莲花.*(意|代表|象征)|蓮花.*(意|代表|象徵)|(maksud|kenapa|mengapa).*teratai|연꽃.*(뜻|의미|왜)|蓮.*(意味|なぜ)')],
  ['buddha', R('(who|what).*\\bbuddha\\b|siddhartha|gautama|shakyamuni|佛陀|释迦|釋迦|佛是谁|佛是誰|siapa(kah)? buddha|부처님은|석가|ブッダ|お釈迦|釈迦')],
];
/** the eight prepared "how do I…" answers that Ask a Monk already had: ask.q1 … ask.q8 */
export const HOW_RULES: [number, RegExp][] = [
  [1, R('incense|joss|上香|烧香|燒香|colok|setanggi|dupa|향을|분향|お香|線香')],
  [3, R('108|beads|念珠|佛珠|tasbih|manik|염주|数珠')],
  [2, R('why.*bell|bell.*(why|ring)|为什么.*钟|為什麼.*鐘|钟声|鐘聲|kenapa.*loceng|mengapa.*loceng|종은 왜|왜 종|なぜ.*鐘|鐘はなぜ')],
  [6, R('fortune|sticks?\\b|求签|求籤|签文|籤文|batang ramalan|점괘|おみくじ')],
  [7, R('why.*(koi|fish)|为什么.*(鱼|锦鲤)|為什麼.*(魚|錦鯉)|(kenapa|mengapa).*(koi|ikan)|왜.*잉어|なぜ.*鯉')],
  [8, R('behave|manners|rules|etiquette|wear|礼仪|禮儀|规矩|規矩|adab|tatacara|예절|作法|マナー')],
  [5, R('guan ?yin|kuan ?yin|avalokite|观音|觀音|관음|観音')],
  [4, R('how.*meditat|meditat|怎么.*(静坐|打坐|禅修)|怎麼.*(靜坐|打坐|禪修)|打坐|静坐|靜坐|meditasi|명상|座禅|瞑想')],
];
export const TEACHING = R('teaching|sutra|scripture|dharma|buddhis[mt]|教义|教義|佛法|佛教|经文|經文|ajaran|kitab|가르침|불교|경전|教え|仏教|経典');
export const NEXT = R('where (should|can|do) i go|what (should|can) i do|next place|show me around|我该去哪|我該去哪|去哪里好|去哪裡好|带我参观|帶我參觀|ke mana|patut saya|어디로 갈|둘러|どこへ行けば|案内して');
/** other names people use for a place */
export const PLACE_ALIASES: Record<string, RegExp> = {
  pond: R('lotus pond|koi|\\bpond\\b|莲花池|蓮花池|莲池|蓮池|锦鲤|錦鯉|kolam|연못|잉어|鯉|池は'),
  bamboo: R('bamboo|竹林|buluh|대나무|竹'),
  mainHall: R('main hall|great (buddha|hero) hall|大殿|大雄宝殿|大雄寶殿|dewan utama|대웅전|本堂'),
  bell: R('\\bbell\\b|钟楼|鐘樓|loceng|종루|종각|鐘'),
  drum: R('\\bdrum\\b|鼓楼|鼓樓|gendang|북|법고|太鼓|鼓'),
  pagoda: R('pagoda|stupa|佛塔|宝塔|寶塔|탑|塔'),
  library: R('library|藏经|藏經|perpustakaan|장경|図書|経蔵'),
  memorial: R('memorial|纪念堂|紀念堂|peringatan|추모|追悼'),
  tea: R('\\btea\\b|茶|\\bteh\\b|차 ?마|찻집|다실'),
  garden: R('my garden|field of merit|plant|福田|花园|花園|种花|種花|taman saya|tanam|정원|복밭|庭'),
  summit: R('mountain|lookout|summit|view|山顶|山頂|观景|觀景|puncak|산 정상|전망|山頂|展望'),
  dining: R('eat|food|dining|vegetarian|斋|齋|吃饭|吃飯|makan|식당|공양|食堂|食事'),
  lanterns: R('lantern|灯笼|燈籠|tanglung|등불|灯籠'),
  lamps: R('\\blamps?\\b|点灯|點燈|pelita|등을|灯明'),
  sudhana: R('sudhana|pilgrim|善财|善財|선재'),
};
