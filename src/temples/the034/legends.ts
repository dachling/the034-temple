import type { Localised } from '../../engine/types';

// Stories of Guanyin told at the legend corners and in the Great Compassion Hall.
// Each story says where it comes from: a sutra, or a folk legend that grew up around Guanyin.
// Bodies are in English and Chinese; other languages fall back to English (see KNOWN_ISSUES KI-15).

export interface Legend { title: Localised; body: Localised; source: Localised }

export const LEGENDS: Record<string, Legend> = {
  mahavira: {
    title: { en: 'The three Buddhas of the Main Hall', 'zh-Hans': '大雄宝殿三尊佛', 'zh-Hant': '大雄寶殿三尊佛', ms: 'Tiga Buddha di Dewan Utama', ko: '대웅전의 세 부처님', ja: '大雄宝殿の三尊仏' },
    body: {
      en: 'In the centre sits Shakyamuni, the Buddha of our world. On the night of his awakening under the Bodhi tree, Mara challenged his right to sit there. Shakyamuni said nothing. He simply touched the earth with his right hand, and the earth itself bore witness to his countless lives of kindness. Mara\u2019s army melted away, and at dawn he awoke. Here his right hand is raised in blessing, telling every visitor: do not be afraid.\n\nTo the west (your left) sits Amitabha, the Buddha of Infinite Light, holding a lotus. Long ago, as the monk Dharmakara, he vowed to make a Pure Land where anyone who calls his name with faith may be reborn.\n\nTo the east (your right) sits the Medicine Buddha, Bhaisajyaguru, with his lidded bowl of lapis-blue medicine. He made twelve great vows to heal the sick in body and mind.\n\nTogether they stand for the Buddhas of the east, this world and the west: wherever you are, light, healing and awakening are near.',
      'zh-Hans': '中间端坐的是释迦牟尼佛，娑婆世界的本师。他在菩提树下成道之夜，魔王波旬质问他凭什么坐在那里。释迦牟尼佛一言不发，只以右手轻触大地，大地便为他无数世的善行作证。魔军顿时退散，黎明时分，他觉悟成佛。殿中佛像右手上扬，结施无畏印，告诉每位来者：莫要害怕。\n\n西边（您的左手边）是手持莲花的阿弥陀佛，无量光佛。他久远以前作法藏比丘时发下大愿：建立一方净土，凡至心称念他名号的众生，都能往生。\n\n东边（您的右手边）是药师琉璃光如来，手托琉璃药钵。他发十二大愿，医治众生身心的病苦。\n\n三尊佛合称“横三世佛”，代表东方、此土与西方：无论身在何处，光明、疗愈与觉悟都近在眼前。',
      'zh-Hant': '中間端坐的是釋迦牟尼佛，娑婆世界的本師。他在菩提樹下成道之夜，魔王波旬質問他憑什麼坐在那裡。釋迦牟尼佛一言不發，只以右手輕觸大地，大地便為他無數世的善行作證。魔軍頓時退散，黎明時分，他覺悟成佛。殿中佛像右手上揚，結施無畏印，告訴每位來者：莫要害怕。\n\n西邊（您的左手邊）是手持蓮花的阿彌陀佛，無量光佛。他久遠以前作法藏比丘時發下大願：建立一方淨土，凡至心稱念他名號的眾生，都能往生。\n\n東邊（您的右手邊）是藥師琉璃光如來，手托琉璃藥缽。他發十二大願，醫治眾生身心的病苦。\n\n三尊佛合稱「橫三世佛」，代表東方、此土與西方：無論身在何處，光明、療癒與覺悟都近在眼前。',
      ms: 'Di tengah duduk Buddha Shakyamuni, Buddha dunia kita. Pada malam beliau mencapai pencerahan di bawah pokok Bodhi, Mara mencabar haknya untuk duduk di situ. Shakyamuni tidak berkata apa-apa. Beliau hanya menyentuh bumi dengan tangan kanannya, dan bumi sendiri menjadi saksi kepada kebaikannya dalam kehidupan yang tidak terkira. Tentera Mara lenyap, dan pada waktu subuh beliau tercerahkan. Di sini tangan kanannya diangkat memberi restu, seolah-olah berkata kepada setiap pengunjung: jangan takut.\n\nDi sebelah barat (kiri anda) duduk Amitabha, Buddha Cahaya Tanpa Batas, memegang bunga teratai. Dahulu, sebagai sami Dharmakara, beliau berikrar membina Tanah Suci bagi sesiapa yang menyeru namanya dengan yakin.\n\nDi sebelah timur (kanan anda) duduk Buddha Perubatan, Bhaisajyaguru, dengan mangkuk ubat berwarna lazuardi yang bertudung. Beliau membuat dua belas ikrar besar untuk menyembuhkan penyakit tubuh dan minda.\n\nBersama-sama mereka melambangkan Buddha di timur, dunia ini dan barat: di mana pun anda berada, cahaya, penyembuhan dan pencerahan sentiasa dekat.',
      ko: '가운데에는 우리 세계의 부처님이신 석가모니불이 앉아 계십니다. 보리수 아래에서 깨달음을 얻던 밤, 마왕 마라가 그 자리에 앉을 자격을 따졌습니다. 석가모니불은 아무 말 없이 오른손으로 땅을 짚었고, 대지가 그분이 셀 수 없는 생 동안 쌓은 선행을 증명했습니다. 마라의 군대는 물러갔고, 새벽에 그분은 깨달음을 이루셨습니다. 이곳의 불상은 오른손을 들어 시무외인을 짓고, 찾아오는 모든 이에게 두려워하지 말라고 말씀하십니다.\n\n서쪽(왼쪽)에는 연꽃을 든 아미타불, 무량광불이 계십니다. 아득한 옛날 법장 비구였을 때, 믿음으로 그 이름을 부르는 이는 누구나 태어날 수 있는 정토를 세우겠다고 서원하셨습니다.\n\n동쪽(오른쪽)에는 유리색 약그릇을 든 약사여래가 계십니다. 몸과 마음의 병을 고치겠다는 열두 가지 큰 서원을 세우셨습니다.\n\n세 분은 동방, 이 세계, 서방의 부처님을 나타냅니다. 어디에 있든 빛과 치유와 깨달음은 가까이 있습니다.',
      ja: '中央に坐すのは、私たちの世界の仏、釈迦牟尼仏です。菩提樹の下で悟りを開いた夜、魔王マーラがそこに坐る資格を問いただしました。釈迦は何も言わず、右手でそっと大地に触れました。すると大地そのものが、数えきれない生で積んだ善行の証人となりました。魔の軍勢は消え去り、夜明けに釈迦は悟りを開きました。この殿の仏像は右手を上げて施無畏印を結び、訪れる人に「恐れることはない」と語りかけています。\n\n西（向かって左）には、蓮華を持つ阿弥陀仏、無量光仏が坐しています。はるか昔、法蔵菩薩であったとき、信心をもってその名を称える者は誰でも生まれることのできる浄土を建てると誓いました。\n\n東（向かって右）には、瑠璃色の薬壺を持つ薬師如来が坐しています。身と心の病を癒す十二の大願を立てました。\n\n三尊は東方・この世界・西方の仏を表します。どこにいても、光と癒やしと目覚めはすぐそばにあります。',
    },
    source: {
      en: 'Sources: the earth-touching story is told in the early lives of the Buddha (for example the Lalitavistara); Amitabha\u2019s vows in the Larger Sukhavativyuha Sutra; the Medicine Buddha\u2019s twelve vows in the Bhaisajyaguru Sutra.',
      'zh-Hans': '出处：触地降魔见于早期佛传（如《方广大庄严经》）；阿弥陀佛大愿见于《无量寿经》；药师佛十二大愿见于《药师琉璃光如来本愿功德经》。',
      'zh-Hant': '出處：觸地降魔見於早期佛傳（如《方廣大莊嚴經》）；阿彌陀佛大願見於《無量壽經》；藥師佛十二大願見於《藥師琉璃光如來本願功德經》。',
      ms: 'Sumber: kisah menyentuh bumi diceritakan dalam riwayat awal Buddha (contohnya Lalitavistara); ikrar Amitabha dalam Sutra Sukhavativyuha Besar; dua belas ikrar Buddha Perubatan dalam Sutra Bhaisajyaguru.',
      ko: '출처: 땅을 짚어 마라를 항복시킨 이야기는 초기 불전(예: 『방광대장엄경』)에, 아미타불의 서원은 『무량수경』에, 약사여래의 열두 서원은 『약사유리광여래본원공덕경』에 전합니다.',
      ja: '出典：触地降魔の話は初期の仏伝（『方広大荘厳経』など）、阿弥陀仏の誓願は『無量寿経』、薬師如来の十二大願は『薬師瑠璃光如来本願功徳経』に説かれています。',
    },
  },
  mainHall: {
    title: { en: 'Thousand arms, thousand eyes', 'zh-Hans': '千手千眼观音', 'zh-Hant': '千手千眼觀音', ms: 'Seribu lengan, seribu mata', ko: '천수천안관음', ja: '千手千眼観音' },
    body: {
      en: 'Guanyin vowed to free every being from suffering. One story tells that when she looked out and saw how many still suffered, her head split into pieces and her arms shattered from grief. Amitabha Buddha made her whole again, now with eleven faces to see in every direction and a thousand arms, each hand with an eye, to see every cry and reach out to help.\n\nAt her side stand the Golden Boy (Sudhana) and the Jade Girl (the Dragon Girl), her two young attendants, often called 金童玉女. Their own stories are told in the legend corners. Look up, too: the white dragon circling the temple is the Dragon Girl.',
      'zh-Hans': '观音菩萨发愿救度一切众生。相传她看见受苦的众生仍然无量无边，悲痛之下头裂成数块，手臂也碎了。阿弥陀佛把她重新复原，给她十一面，好看遍十方；又给她千手，每只手掌中有一只眼，看见每一声呼救，伸手相助。\n\n她两旁侍立着善财童子与龙女，合称“金童玉女”。他们各自的故事在寺中的传说角落里。也请抬头看看：绕寺飞翔的白龙，就是龙女。',
      'zh-Hant': '觀音菩薩發願救度一切眾生。相傳她看見受苦的眾生仍然無量無邊，悲痛之下頭裂成數塊，手臂也碎了。阿彌陀佛把她重新復原，給她十一面，好看遍十方；又給她千手，每隻手掌中有一隻眼，看見每一聲呼救，伸手相助。\n\n她兩旁侍立著善財童子與龍女，合稱「金童玉女」。他們各自的故事在寺中的傳說角落裡。也請抬頭看看：繞寺飛翔的白龍，就是龍女。',
    },
    source: { en: 'Source: a traditional legend of the eleven-faced, thousand-armed form (told especially in Tibetan and Chinese tradition).', 'zh-Hans': '出处：关于十一面千手观音的传统传说（流传于藏传及汉传佛教）。', 'zh-Hant': '出處：關於十一面千手觀音的傳統傳說（流傳於藏傳及漢傳佛教）。' },
  },
  miaoshan: {
    title: { en: 'Princess Miaoshan', 'zh-Hans': '妙善公主', 'zh-Hant': '妙善公主', ms: 'Puteri Miaoshan', ko: '묘선 공주', ja: '妙善公主' },
    body: {
      en: 'Miaoshan was the youngest daughter of King Miaozhuang. She refused the marriage her father arranged, because she wished to live a life of practice. The king was furious and tried every way to stop her.\n\nYears later the king fell gravely ill. A monk said only one medicine could save him: the arm and eye of someone who had never felt anger. Miaoshan gave her arms and her eyes gladly. The king recovered. When he came to thank the giver, he found his own daughter, and his heart changed.\n\nAt that moment Miaoshan appeared as Guanyin with a thousand arms and a thousand eyes. This is the Chinese story of how the thousand-armed form began.',
      'zh-Hans': '妙善是妙庄王最小的女儿。父王为她安排婚事，她却一心修行，坚决不肯。国王大怒，想尽办法阻止她。\n\n多年后，国王身患重病。一位僧人说，只有一味药能救他：一个从未生过嗔心的人的手与眼。妙善欣然献出自己的双手和双眼，国王因此痊愈。他前去答谢，才发现献药的正是自己的女儿，心中顿时悔悟。\n\n这时妙善现出千手千眼观音的身相。这就是中国流传的千手观音由来的故事。',
      'zh-Hant': '妙善是妙莊王最小的女兒。父王為她安排婚事，她卻一心修行，堅決不肯。國王大怒，想盡辦法阻止她。\n\n多年後，國王身患重病。一位僧人說，只有一味藥能救他：一個從未生過瞋心的人的手與眼。妙善欣然獻出自己的雙手和雙眼，國王因此痊癒。他前去答謝，才發現獻藥的正是自己的女兒，心中頓時悔悟。\n\n這時妙善現出千手千眼觀音的身相。這就是中國流傳的千手觀音由來的故事。',
    },
    source: { en: 'Source: Chinese folk legend, recorded on a stele at Xiangshan Temple, Henan, around 1100 CE.', 'zh-Hans': '出处：中国民间传说，约公元1100年刻于河南香山寺碑。', 'zh-Hant': '出處：中國民間傳說，約公元1100年刻於河南香山寺碑。' },
  },
  longnu: {
    title: { en: 'The Dragon Girl\u2019s pearl', 'zh-Hans': '龙女献珠', 'zh-Hant': '龍女獻珠', ms: 'Mutiara Puteri Naga', ko: '용녀의 구슬', ja: '龍女献珠' },
    body: {
      en: 'In the Lotus Sutra, the eight-year-old daughter of the dragon king Sagara offers the Buddha a precious pearl, worth as much as the whole world. He accepts it at once, and in that same instant she awakens. The story teaches that awakening is open to everyone: young or old, human or dragon.\n\nChinese tradition adds a gentler tale. The Dragon King\u2019s son swam out as a little fish and was caught and taken to market. Guanyin set him free. To give thanks, the Dragon Girl brought Guanyin a luminous pearl, and she chose to stay as her disciple.\n\nShe still flies around this temple as a white dragon, carrying her pearl.',
      'zh-Hans': '《法华经》中，娑竭罗龙王八岁的女儿把一颗价值三千大千世界的宝珠献给佛陀。佛陀即刻接受，龙女当下成佛。这个故事说明：觉悟向所有众生敞开，无论老少，无论人或是龙。\n\n中国民间还有一个温柔的故事：龙王的儿子化作小鱼出游，被渔人捕去市场售卖。观音菩萨救他回海。龙女为了报恩，把一颗夜明珠献给观音，并发愿留在她身边修行。\n\n直到今天，她仍化作白龙，捧着宝珠绕寺飞翔。',
      'zh-Hant': '《法華經》中，娑竭羅龍王八歲的女兒把一顆價值三千大千世界的寶珠獻給佛陀。佛陀即刻接受，龍女當下成佛。這個故事說明：覺悟向所有眾生敞開，無論老少，無論人或是龍。\n\n中國民間還有一個溫柔的故事：龍王的兒子化作小魚出遊，被漁人捕去市場售賣。觀音菩薩救他回海。龍女為了報恩，把一顆夜明珠獻給觀音，並發願留在她身邊修行。\n\n直到今天，她仍化作白龍，捧著寶珠繞寺飛翔。',
    },
    source: { en: 'Source: Lotus Sutra, chapter 12 (Devadatta); the fish story is a Chinese folk legend.', 'zh-Hans': '出处：《妙法莲华经·提婆达多品》第十二；小鱼报恩的故事为中国民间传说。', 'zh-Hant': '出處：《妙法蓮華經·提婆達多品》第十二；小魚報恩的故事為中國民間傳說。' },
  },
  sudhana: {
    title: { en: 'Sudhana\u2019s pilgrimage', 'zh-Hans': '善财五十三参', 'zh-Hant': '善財五十三參', ms: 'Ziarah Sudhana', ko: '선재동자의 구도', ja: '善財童子の旅' },
    body: {
      en: 'Sudhana was a boy born into a wealthy family, yet all he wanted was to understand the way of awakening. The bodhisattva Manjushri sent him on a long journey to meet many teachers. Tradition counts fifty-three visits.\n\nHis teachers were not only monks and sages. They included a king, a sailor, a perfume seller, a young girl and a boatman. Each one taught him something true. On Mount Potalaka he met Guanyin, who taught him the gate of great compassion.\n\nFollow the fifty-three stepping stones in this corner to the lotus at their centre. Every person we meet can be a teacher.',
      'zh-Hans': '善财童子出生于富贵人家，却一心想明白觉悟之道。文殊菩萨指引他踏上漫长的参学之旅，去拜访许多善知识，传统上称为“五十三参”。\n\n他的老师不只是僧人与圣者，还有国王、航海者、卖香的商人、小女孩和船夫，每一位都教了他真实的道理。在普陀洛迦山，他遇见观音菩萨，学到了大悲法门。\n\n请沿着这个角落里五十三块踏脚石，走到中央的莲花。我们遇见的每一个人，都可以是老师。',
      'zh-Hant': '善財童子出生於富貴人家，卻一心想明白覺悟之道。文殊菩薩指引他踏上漫長的參學之旅，去拜訪許多善知識，傳統上稱為「五十三參」。\n\n他的老師不只是僧人與聖者，還有國王、航海者、賣香的商人、小女孩和船夫，每一位都教了他真實的道理。在普陀洛迦山，他遇見觀音菩薩，學到了大悲法門。\n\n請沿著這個角落裡五十三塊踏腳石，走到中央的蓮花。我們遇見的每一個人，都可以是老師。',
    },
    source: { en: 'Source: Avatamsaka (Flower Garland) Sutra, Gandavyuha chapter (入法界品).', 'zh-Hans': '出处：《大方广佛华严经·入法界品》。', 'zh-Hant': '出處：《大方廣佛華嚴經·入法界品》。' },
  },
  fishbasket: {
    title: { en: 'Guanyin with the fish basket', 'zh-Hans': '鱼篮观音', 'zh-Hant': '魚籃觀音', ms: 'Guanyin Bakul Ikan', ko: '어람관음', ja: '魚籃観音' },
    body: {
      en: 'Long ago, in a town where people cared little for kindness, a beautiful young woman came to sell fish from a basket. Many men wanted to marry her. She said she would marry whoever could learn the Universal Gate chapter by heart in one night.\n\nBy morning twenty men could recite it. So she asked for the Diamond Sutra in three days, and ten could. Then she asked for the whole Lotus Sutra in seven days, and only a young man named Ma succeeded.\n\nOn the wedding day she fell ill and passed away. Later a monk opened her grave and found only golden bones. She had been Guanyin all along. She came to lead a whole town to the teachings, one sutra at a time.',
      'zh-Hans': '很久以前，在一个人心不太向善的地方，来了一位提着鱼篮卖鱼的美丽女子。许多男子都想娶她。她说：谁能一夜背出《普门品》，就嫁给谁。\n\n第二天，有二十人背出来了。她又说三天背《金刚经》，还有十人做到。最后要七天背诵整部《法华经》，只有一位姓马的青年做到。\n\n成亲那天，女子却病逝了。后来一位僧人开棺，只见一副黄金锁子骨——原来她就是观音菩萨。她是为了引导一方百姓亲近佛法，一部经一部经地，把他们带上善路。',
      'zh-Hant': '很久以前，在一個人心不太向善的地方，來了一位提著魚籃賣魚的美麗女子。許多男子都想娶她。她說：誰能一夜背出《普門品》，就嫁給誰。\n\n第二天，有二十人背出來了。她又說三天背《金剛經》，還有十人做到。最後要七天背誦整部《法華經》，只有一位姓馬的青年做到。\n\n成親那天，女子卻病逝了。後來一位僧人開棺，只見一副黃金鎖子骨——原來她就是觀音菩薩。她是為了引導一方百姓親近佛法，一部經一部經地，把他們帶上善路。',
    },
    source: { en: 'Source: Chinese folk legend of \u201cMa Lang\u2019s wife\u201d (马郎妇), told since the Tang and Song dynasties.', 'zh-Hans': '出处：“马郎妇”观音的中国民间传说，唐宋以来流传。', 'zh-Hant': '出處：「馬郎婦」觀音的中國民間傳說，唐宋以來流傳。' },
  },
  putuo: {
    title: { en: 'The Guanyin who would not leave', 'zh-Hans': '不肯去观音', 'zh-Hant': '不肯去觀音', ms: 'Guanyin yang enggan pergi', ko: '불긍거관음', ja: '不肯去観音' },
    body: {
      en: 'More than a thousand years ago, a Japanese monk named Egaku visited Mount Wutai in China. There he was given a beautiful image of Guanyin, and he set sail to carry it home to Japan.\n\nNear a small island off the coast, his ship would not move. Waves rose up, and some say iron lotus flowers bloomed across the sea to block the way. Each time he tried to sail on, the boat was turned back.\n\nAt last Egaku understood. Guanyin wished to stay. He left the image on the island, and a shrine was built for \u201cthe Guanyin who would not leave\u201d. The island became Mount Putuo, Guanyin\u2019s great sanctuary in the eastern sea, and pilgrims have travelled there ever since.',
      'zh-Hans': '一千多年前，日本僧人慧锷来到中国五台山，请得一尊庄严的观音像，打算渡海带回日本。\n\n船行到海上一座小岛附近，却再也开不动了。海浪翻涌，传说还有铁莲花开满海面，挡住去路。每次想再起航，船都被推了回来。\n\n慧锷终于明白：观音菩萨愿意留在这里。他把圣像留在岛上，岛民建起“不肯去观音院”。这座小岛就是后来的普陀山——观音菩萨在东海的道场，千百年来朝圣者络绎不绝。',
      'zh-Hant': '一千多年前，日本僧人慧鍔來到中國五台山，請得一尊莊嚴的觀音像，打算渡海帶回日本。\n\n船行到海上一座小島附近，卻再也開不動了。海浪翻湧，傳說還有鐵蓮花開滿海面，擋住去路。每次想再起航，船都被推了回來。\n\n慧鍔終於明白：觀音菩薩願意留在這裡。他把聖像留在島上，島民建起「不肯去觀音院」。這座小島就是後來的普陀山——觀音菩薩在東海的道場，千百年來朝聖者絡繹不絕。',
    },
    source: { en: 'Source: the founding legend of Mount Putuo, Zhejiang (late Tang to Five Dynasties period).', 'zh-Hans': '出处：浙江普陀山开山传说（晚唐至五代时期）。', 'zh-Hant': '出處：浙江普陀山開山傳說（晚唐至五代時期）。' },
  },
  willow: {
    title: { en: 'Willow branch and sweet dew', 'zh-Hans': '杨枝甘露', 'zh-Hant': '楊枝甘露', ms: 'Ranting willow dan embun manis', ko: '버들가지와 감로', ja: '楊枝と甘露' },
    body: {
      en: 'Guanyin is often shown holding a slender vase of pure water and a willow branch. With the branch she sprinkles \u201csweet dew\u201d (ganlu), the cool water of compassion that soothes pain and puts out the fires of anger.\n\nThe willow is a good teacher too. It bends in the storm but does not break. In the novel Journey to the West, Guanyin even brings a great fruit tree back to life with a few drops of dew from her vase.\n\nWatch the drops fall into the basin here. A little kindness, offered at the right moment, can revive what seemed lost.',
      'zh-Hans': '观音菩萨常常一手持净瓶，一手拈杨柳枝。她用柳枝洒下“甘露”——清凉的慈悲之水，能抚平痛苦，熄灭嗔恨之火。\n\n杨柳也是一位好老师：风雨来时它弯下身，却不会折断。在小说《西游记》里，观音菩萨甚至用净瓶中的几滴甘露，让枯死的人参果树重新复活。\n\n看看这里水滴落入石盆。在合适的时刻献上一点点善意，就能让看似失去的东西重新焕发生机。',
      'zh-Hant': '觀音菩薩常常一手持淨瓶，一手拈楊柳枝。她用柳枝灑下「甘露」——清涼的慈悲之水，能撫平痛苦，熄滅瞋恨之火。\n\n楊柳也是一位好老師：風雨來時它彎下身，卻不會折斷。在小說《西遊記》裡，觀音菩薩甚至用淨瓶中的幾滴甘露，讓枯死的人參果樹重新復活。\n\n看看這裡水滴落入石盆。在合適的時刻獻上一點點善意，就能讓看似失去的東西重新煥發生機。',
    },
    source: { en: 'Source: traditional iconography of Guanyin; the fruit-tree story is from Journey to the West (chapter 26).', 'zh-Hans': '出处：观音菩萨的传统造像；人参果树的故事出自《西游记》第二十六回。', 'zh-Hant': '出處：觀音菩薩的傳統造像；人參果樹的故事出自《西遊記》第二十六回。' },
  },
};

/** UI strings for the legend corners. */
export const LEGEND_DICTS: Record<string, Record<string, string>> = {
  en: { 'action.legend': 'Hear the legend', 'legend.share': 'Keepsake card', 'legend.close': 'Thank you', 'legend.dragon': 'Look up! The white dragon is flying overhead.' },
  'zh-Hans': { 'action.legend': '听传说', 'legend.share': '纪念卡', 'legend.close': '感恩', 'legend.dragon': '抬头看！白龙正从头顶飞过。' },
  'zh-Hant': { 'action.legend': '聽傳說', 'legend.share': '紀念卡', 'legend.close': '感恩', 'legend.dragon': '抬頭看！白龍正從頭頂飛過。' },
  ms: { 'action.legend': 'Dengar legenda', 'legend.share': 'Kad kenangan', 'legend.close': 'Terima kasih', 'legend.dragon': 'Lihat ke atas! Naga putih sedang terbang.' },
  ko: { 'action.legend': '전설 듣기', 'legend.share': '기념 카드', 'legend.close': '감사합니다', 'legend.dragon': '위를 보세요! 흰 용이 날아가고 있어요.' },
  ja: { 'action.legend': '伝説を聞く', 'legend.share': '記念カード', 'legend.close': 'ありがとう', 'legend.dragon': '見上げてください！白い龍が飛んでいます。' },
};
