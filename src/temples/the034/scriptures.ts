import type { ScriptureDef } from '../../engine/types';

// Provenance policy (see ASSET_LICENCES.md):
// - Classical Chinese / Pali source texts below are centuries old and in the public domain.
// - English and Malay renderings were written for this project (original work) and must be
//   reviewed by a qualified Buddhist teacher/translator before public launch.
// - Korean and Japanese readers are shown the classical Chinese text, which is what is
//   traditionally recited in Korea and Japan, plus a short localised introduction.

const HEART_HANT = `般若波羅蜜多心經
唐三藏法師玄奘譯

觀自在菩薩，行深般若波羅蜜多時，照見五蘊皆空，度一切苦厄。
舍利子，色不異空，空不異色，色即是空，空即是色，受想行識，亦復如是。
舍利子，是諸法空相，不生不滅，不垢不淨，不增不減。
是故空中無色，無受想行識，無眼耳鼻舌身意，無色聲香味觸法，無眼界，乃至無意識界，
無無明，亦無無明盡，乃至無老死，亦無老死盡。無苦集滅道，無智亦無得。
以無所得故，菩提薩埵，依般若波羅蜜多故，心無罣礙，無罣礙故，無有恐怖，遠離顛倒夢想，究竟涅槃。
三世諸佛，依般若波羅蜜多故，得阿耨多羅三藐三菩提。
故知般若波羅蜜多，是大神咒，是大明咒，是無上咒，是無等等咒，能除一切苦，真實不虛。
故說般若波羅蜜多咒，即說咒曰：
揭諦揭諦，波羅揭諦，波羅僧揭諦，菩提薩婆訶。`;

const HEART_HANS = `般若波罗蜜多心经
唐三藏法师玄奘译

观自在菩萨，行深般若波罗蜜多时，照见五蕴皆空，度一切苦厄。
舍利子，色不异空，空不异色，色即是空，空即是色，受想行识，亦复如是。
舍利子，是诸法空相，不生不灭，不垢不净，不增不减。
是故空中无色，无受想行识，无眼耳鼻舌身意，无色声香味触法，无眼界，乃至无意识界，
无无明，亦无无明尽，乃至无老死，亦无老死尽。无苦集灭道，无智亦无得。
以无所得故，菩提萨埵，依般若波罗蜜多故，心无挂碍，无挂碍故，无有恐怖，远离颠倒梦想，究竟涅槃。
三世诸佛，依般若波罗蜜多故，得阿耨多罗三藐三菩提。
故知般若波罗蜜多，是大神咒，是大明咒，是无上咒，是无等等咒，能除一切苦，真实不虚。
故说般若波罗蜜多咒，即说咒曰：
揭谛揭谛，波罗揭谛，波罗僧揭谛，菩提萨婆诃。`;

const HEART_EN = `The Heart of the Perfection of Wisdom
(Rendered from the Chinese of Xuanzang, 7th century)

When Avalokiteśvara Bodhisattva was practising the deep perfection of wisdom, he clearly saw that the five aggregates are all empty, and passed beyond all suffering and distress.

Śāriputra, form is not other than emptiness; emptiness is not other than form. Form is emptiness; emptiness is form. Feeling, perception, mental formations and consciousness are also like this.

Śāriputra, all phenomena are marked by emptiness: they neither arise nor cease, are neither defiled nor pure, neither increase nor decrease.

Therefore, in emptiness there is no form, no feeling, perception, formations or consciousness; no eye, ear, nose, tongue, body or mind; no sight, sound, smell, taste, touch or object of mind; no realm of the eye, up to no realm of mind-consciousness; no ignorance and no ending of ignorance, up to no old age and death and no ending of old age and death; no suffering, cause, cessation or path; no wisdom and no attainment.

Because there is nothing to attain, the bodhisattva relies on the perfection of wisdom, and the mind has no obstruction. Without obstruction there is no fear. Far from confused and inverted dreams, one reaches complete nirvana.

All Buddhas of the past, present and future rely on the perfection of wisdom and attain supreme, perfect awakening.

Therefore know that the perfection of wisdom is the great spiritual mantra, the great bright mantra, the unsurpassed mantra, the unequalled mantra. It removes all suffering; it is true and not false. So the mantra of the perfection of wisdom is spoken:

Gate gate pāragate pārasaṃgate bodhi svāhā.`;

const HEART_MS = `Inti Kesempurnaan Kebijaksanaan
(Terjemahan daripada teks Cina Xuanzang, abad ke-7)

Ketika Bodhisattva Avalokiteśvara mengamalkan kesempurnaan kebijaksanaan yang mendalam, baginda melihat dengan jelas bahawa kelima-lima agregat adalah kosong, lalu mengatasi segala penderitaan dan kesusahan.

Śāriputra, rupa tidak berbeza daripada kekosongan; kekosongan tidak berbeza daripada rupa. Rupa ialah kekosongan; kekosongan ialah rupa. Perasaan, persepsi, bentukan mental dan kesedaran juga sedemikian.

Śāriputra, semua fenomena bersifat kosong: tidak timbul dan tidak lenyap, tidak kotor dan tidak suci, tidak bertambah dan tidak berkurang.

Oleh itu, dalam kekosongan tiada rupa, tiada perasaan, persepsi, bentukan atau kesedaran; tiada mata, telinga, hidung, lidah, tubuh atau minda; tiada penglihatan, bunyi, bau, rasa, sentuhan atau objek minda; tiada kejahilan dan tiada berakhirnya kejahilan, hingga tiada usia tua dan kematian serta tiada berakhirnya usia tua dan kematian; tiada penderitaan, punca, pemberhentian atau jalan; tiada kebijaksanaan dan tiada pencapaian.

Kerana tiada apa-apa untuk dicapai, bodhisattva bergantung pada kesempurnaan kebijaksanaan, dan minda tidak terhalang. Tanpa halangan, tiada ketakutan. Jauh daripada mimpi yang keliru dan terbalik, seseorang mencapai nirvana yang sempurna.

Semua Buddha masa lalu, kini dan akan datang bergantung pada kesempurnaan kebijaksanaan dan mencapai pencerahan yang tertinggi dan sempurna.

Maka ketahuilah bahawa kesempurnaan kebijaksanaan ialah mantera rohani yang agung, mantera cahaya yang agung, mantera yang tiada tandingan. Ia menghapuskan segala penderitaan; ia benar dan tidak palsu. Maka mantera kesempurnaan kebijaksanaan diucapkan:

Gate gate pāragate pārasaṃgate bodhi svāhā.`;

export const SCRIPTURES: ScriptureDef[] = [
  {
    id: 'heart',
    title: { en: 'Heart Sutra', 'zh-Hans': '般若波罗蜜多心经', 'zh-Hant': '般若波羅蜜多心經', ms: 'Sutra Hati', ko: '반야심경', ja: '般若心経' },
    source: 'Taishō Tripiṭaka T0251, Chinese translation by Xuanzang (649 CE). Public domain. English and Malay renderings: original to this project, pending expert review.',
    licence: 'Source text: public domain. Renderings: © the034 project, CC BY 4.0.',
    text: {
      en: HEART_EN, ms: HEART_MS, 'zh-Hans': HEART_HANS, 'zh-Hant': HEART_HANT,
      ko: '한국 사찰에서 전통적으로 독송하는 한문 원문입니다.\n\n' + HEART_HANT,
      ja: '日本の寺院でも読誦される漢文の原文です。\n\n' + HEART_HANT,
    },
  },
  {
    id: 'refuge',
    title: { en: 'The Three Refuges', 'zh-Hans': '三皈依', 'zh-Hant': '三皈依', ms: 'Tiga Perlindungan', ko: '삼귀의', ja: '三帰依' },
    source: 'Pali liturgy (Tisaraṇa), public domain; Chinese verse from the Avataṃsaka Sūtra, Pure Conduct chapter (public domain).',
    licence: 'Public domain source texts; renderings © the034 project, CC BY 4.0.',
    text: {
      en: 'Buddhaṃ saraṇaṃ gacchāmi\nDhammaṃ saraṇaṃ gacchāmi\nSaṅghaṃ saraṇaṃ gacchāmi\n\nI go for refuge to the Buddha.\nI go for refuge to the Dharma.\nI go for refuge to the Sangha.\n\n(Traditionally recited three times.)',
      ms: 'Buddhaṃ saraṇaṃ gacchāmi\nDhammaṃ saraṇaṃ gacchāmi\nSaṅghaṃ saraṇaṃ gacchāmi\n\nAku berlindung kepada Buddha.\nAku berlindung kepada Dharma.\nAku berlindung kepada Sangha.\n\n(Lazimnya diucapkan tiga kali.)',
      'zh-Hant': '自皈依佛，當願眾生，體解大道，發無上心。\n自皈依法，當願眾生，深入經藏，智慧如海。\n自皈依僧，當願眾生，統理大眾，一切無礙。',
      'zh-Hans': '自皈依佛，当愿众生，体解大道，发无上心。\n自皈依法，当愿众生，深入经藏，智慧如海。\n自皈依僧，当愿众生，统理大众，一切无碍。',
      ko: 'Buddhaṃ saraṇaṃ gacchāmi\nDhammaṃ saraṇaṃ gacchāmi\nSaṅghaṃ saraṇaṃ gacchāmi\n\n부처님께 귀의합니다.\n가르침에 귀의합니다.\n승가에 귀의합니다.',
      ja: 'Buddhaṃ saraṇaṃ gacchāmi\nDhammaṃ saraṇaṃ gacchāmi\nSaṅghaṃ saraṇaṃ gacchāmi\n\n仏に帰依いたします。\n法に帰依いたします。\n僧に帰依いたします。',
    },
  },
  {
    id: 'metta',
    title: { en: 'Loving-Kindness Aspiration', 'zh-Hans': '慈心祝愿', 'zh-Hant': '慈心祝願', ms: 'Doa Kasih Sayang', ko: '자비의 발원', ja: '慈しみの祈り' },
    source: 'A short aspiration in the spirit of the Karaṇīya Mettā Sutta (Sutta Nipāta 1.8). Wording original to this project.',
    licence: '© the034 project, CC BY 4.0.',
    text: {
      en: 'May I be well, happy and peaceful.\nMay my family and friends be well, happy and peaceful.\nMay those I find difficult be well, happy and peaceful.\nMay all beings, near and far, seen and unseen, be well, happy and peaceful.\nMay all beings be free from suffering.',
      ms: 'Semoga aku sihat, bahagia dan tenteram.\nSemoga keluarga dan sahabatku sihat, bahagia dan tenteram.\nSemoga mereka yang sukar bagiku juga sihat, bahagia dan tenteram.\nSemoga semua makhluk, dekat dan jauh, yang kelihatan dan tidak kelihatan, sihat, bahagia dan tenteram.\nSemoga semua makhluk bebas daripada penderitaan.',
      'zh-Hans': '愿我平安、快乐、安详。\n愿我的家人与朋友平安、快乐、安详。\n愿与我有隔阂的人也平安、快乐、安详。\n愿一切众生，无论远近，无论可见与不可见，都平安、快乐、安详。\n愿一切众生远离痛苦。',
      'zh-Hant': '願我平安、快樂、安詳。\n願我的家人與朋友平安、快樂、安詳。\n願與我有隔閡的人也平安、快樂、安詳。\n願一切眾生，無論遠近，無論可見與不可見，都平安、快樂、安詳。\n願一切眾生遠離痛苦。',
      ko: '내가 평안하고 행복하고 고요하기를.\n나의 가족과 벗들이 평안하고 행복하고 고요하기를.\n나와 어려운 관계인 이들도 평안하고 행복하고 고요하기를.\n가깝거나 멀거나, 보이거나 보이지 않는 모든 존재가 평안하고 행복하고 고요하기를.\n모든 존재가 괴로움에서 벗어나기를.',
      ja: 'わたしが健やかで、幸せで、安らかでありますように。\nわたしの家族や友人が健やかで、幸せで、安らかでありますように。\nわたしが苦手と感じる人も健やかで、幸せで、安らかでありますように。\n近くにいる者も遠くにいる者も、見える者も見えない者も、すべての生きとし生けるものが健やかで、幸せで、安らかでありますように。\nすべての生きとし生けるものが苦しみから離れますように。',
    },
  },
  {
    id: 'dedication',
    title: { en: 'Verse of Dedication', 'zh-Hans': '回向偈', 'zh-Hant': '迴向偈', ms: 'Bait Dedikasi', ko: '회향게', ja: '回向文' },
    source: 'Traditional Chinese dedication verse recited at the close of services (public domain). English and Malay renderings original to this project.',
    licence: 'Public domain source; renderings © the034 project, CC BY 4.0.',
    text: {
      'zh-Hant': '願以此功德，莊嚴佛淨土，\n上報四重恩，下濟三途苦，\n若有見聞者，悉發菩提心，\n盡此一報身，同生極樂國。',
      'zh-Hans': '愿以此功德，庄严佛净土，\n上报四重恩，下济三途苦，\n若有见闻者，悉发菩提心，\n尽此一报身，同生极乐国。',
      en: 'May the merit of this practice adorn the Buddha’s pure land,\nrepay the four kindnesses above, and relieve suffering below.\nMay all who see or hear of it awaken the mind of bodhi,\nand together, at the end of this life, be born in the Land of Bliss.',
      ms: 'Semoga kebajikan amalan ini menghiasi tanah suci Buddha,\nmembalas empat budi di atas, dan meringankan penderitaan di bawah.\nSemoga semua yang melihat atau mendengarnya membangkitkan minda bodhi,\ndan bersama-sama, di akhir hayat ini, lahir di Tanah Kebahagiaan.',
      ko: '한국 사찰에서도 독송하는 한문 원문입니다.\n\n願以此功德，莊嚴佛淨土，\n上報四重恩，下濟三途苦，\n若有見聞者，悉發菩提心，\n盡此一報身，同生極樂國。',
      ja: '漢文の原文です。\n\n願以此功德，莊嚴佛淨土，\n上報四重恩，下濟三途苦，\n若有見聞者，悉發菩提心，\n盡此一報身，同生極樂國。',
    },
  },
];
