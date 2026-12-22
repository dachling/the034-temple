import type { Lang } from '../../engine/types';

/**
 * Festival days the temple keeps. Lunar dates follow the Chinese calendar (src/engine/lunar.ts);
 * Wesak follows Malaysia's public-holiday rule (see `rule: 'wesak'` in src/app/festivals.ts).
 *
 * lead  days before the day when decorations go up (the big festivals only)
 * days  days of celebration, practice and seal included (Chinese New Year: the first three)
 * after days after the celebration the decorations stay (New Year lanterns until the Lantern Festival)
 * decor which set of decorations (src/engine/festdecor.ts)
 * zone  where the festival practice is done
 */
export type DecorKind = 'newYear' | 'lanterns' | 'guanyin' | 'vesak' | 'river' | 'moon' | 'medicine' | 'amitabha' | 'laba';
export interface FestivalDef {
  id: string;
  rule: { m: number; d: number } | 'wesak';
  lead: number; days: number; after: number;
  decor: DecorKind; zone: string; icon: string;
  /** a big festival: greeted on arrival during the lead-up too */
  major?: boolean;
}

export const FESTIVALS: FestivalDef[] = [
  { id: 'newYear', rule: { m: 1, d: 1 }, lead: 3, days: 3, after: 11, decor: 'newYear', zone: 'bell', icon: '🧧', major: true },
  { id: 'lantern', rule: { m: 1, d: 15 }, lead: 0, days: 1, after: 0, decor: 'lanterns', zone: 'lanterns', icon: '🏮' },
  { id: 'guanyinBirth', rule: { m: 2, d: 19 }, lead: 0, days: 1, after: 0, decor: 'guanyin', zone: 'guanyin', icon: '🪷' },
  { id: 'vesak', rule: 'wesak', lead: 3, days: 1, after: 0, decor: 'vesak', zone: 'incense', icon: '🌼', major: true },
  { id: 'guanyinEnlight', rule: { m: 6, d: 19 }, lead: 0, days: 1, after: 0, decor: 'guanyin', zone: 'guanyin', icon: '🪷' },
  { id: 'ullambana', rule: { m: 7, d: 15 }, lead: 3, days: 1, after: 0, decor: 'river', zone: 'pond', icon: '🪔', major: true },
  { id: 'midAutumn', rule: { m: 8, d: 15 }, lead: 3, days: 1, after: 0, decor: 'moon', zone: 'tea', icon: '🥮', major: true },
  { id: 'guanyinRenounce', rule: { m: 9, d: 19 }, lead: 0, days: 1, after: 0, decor: 'guanyin', zone: 'guanyin', icon: '🪷' },
  { id: 'medicine', rule: { m: 9, d: 30 }, lead: 0, days: 1, after: 0, decor: 'medicine', zone: 'mahavira', icon: '💠' },
  { id: 'amitabha', rule: { m: 11, d: 17 }, lead: 0, days: 1, after: 0, decor: 'amitabha', zone: 'mahavira', icon: '🌕' },
  { id: 'laba', rule: { m: 12, d: 8 }, lead: 0, days: 1, after: 0, decor: 'laba', zone: 'incense', icon: '🥣' },
];

/** Where festival objects stand (world x, z). Kept clear of paths' centre lines and existing props. */
export const FEST_SPOTS = {
  /** Vesak: the basin with the infant Buddha, beside the incense burner */
  bathing: [-4.5, 23.6] as [number, number], bathingStand: [-4.5, 25.6] as [number, number],
  /** Laba: the porridge cauldron, on the other side of the burner */
  porridge: [4.5, 23.6] as [number, number], porridgeStand: [4.5, 25.6] as [number, number],
  /** Mid-Autumn: the mooncake table beside the tea pavilion */
  mooncakes: [-55.6, 14.2] as [number, number],
  /** Medicine Buddha: seven lamps before the altar of the Main Buddha Hall */
  lamps: [0, -37.15] as [number, number],
  /** Ullambana: the visitor kneels on the bank (the pond zone's standing spot) and sets the lantern on the water just in front */
  pondStand: [-52, 36] as [number, number], pondLaunch: [-53.3, 35.2] as [number, number],
};

type Dict = Record<string, string>;
const en: Dict = {
  'fest.title': 'Festivals', 'fest.open': 'Festivals',
  'fest.intro': 'The temple keeps the main Buddhist and Chinese festival days. On each day it is decorated and offers a practice you can join; a festival seal goes in your passport.',
  'fest.today': 'Today', 'fest.tomorrow': 'Tomorrow', 'fest.inDays': 'In {n} days', 'fest.dayN': 'Day {n} of {total}', 'fest.decorated': 'Decorations are up',
  'fest.join': 'Join the practice', 'fest.ics': 'Add to my calendar', 'fest.icsNote': 'The calendar file is made on your device; nothing is sent anywhere.',
  'fest.expected': 'expected date', 'fest.soon': '{icon} {name} is in {n} days. The temple is getting ready.', 'fest.soon1': '{icon} {name} is tomorrow. The temple is getting ready.',
  'fest.notToday': 'This practice is offered on the festival day itself.',
  'fest.seals': 'Festival seals', 'fest.sealsNote': 'Earned by joining a festival practice on its day. They are not counted in the total above, as they take a whole year to gather.',
  'fest.sources': 'Dates are in Malaysia time. Lunar dates are worked out on your device from a calendar table checked against the Hong Kong Observatory conversion tables. Wesak follows Malaysia\u2019s public holiday, which is gazetted each year under the Holidays Act 1951: the 15th day of the fourth lunar month, counting a leap month (this matches the gazetted dates for 2023\u20132027). Temples and countries can differ by a day.',
  'fest.lunar': 'Lunar month {m}, day {d}', 'fest.lunarLeap': 'Leap lunar month {m}, day {d}', 'fest.seal': '{name} seal',
  'fest.btn': 'Festival', 'fest.calendarName': 'Lingshan Temple Online',
  'fest.newYear.name': 'Chinese New Year', 'fest.newYear.desc': 'The first day of the lunar year. Families gather, homes and temples hang red lanterns and couplets, and many begin the year by visiting a temple, making offerings and wishing others well.',
  'fest.newYear.do': 'Ring the bell for the new year', 'fest.newYear.hint': 'Each strike welcomes the year and wishes peace to all.', 'fest.newYear.done': 'The new year has been rung in. May it be peaceful for you and everyone.', 'fest.newYear.greet': '🧧 Happy New Year from the temple. Red lanterns are lit at the gate; ring the bell to welcome the year.',
  'fest.lantern.name': 'Lantern Festival', 'fest.lantern.desc': 'The first full moon of the year closes the New Year season. Lanterns are lit and hung as a sign of light and hope; in Malaysia it is also known as Chap Goh Mei.',
  'fest.lantern.do': 'Light a lantern', 'fest.lantern.hint': 'Light it quietly with a wish for someone else.', 'fest.lantern.done': 'Your lantern is lit in the Lantern Garden.', 'fest.lantern.greet': '🏮 Lantern Festival tonight: the gardens glow with lanterns under the first full moon.',
  'fest.guanyinBirth.name': 'Guanyin\u2019s Birthday', 'fest.guanyinBirth.desc': 'One of three days each year when Chinese Buddhists honour Guanyin, the bodhisattva of compassion, with flowers, light and recitation of her name.',
  'fest.guanyinEnlight.name': 'Guanyin\u2019s Enlightenment Day', 'fest.guanyinEnlight.desc': 'The day remembered as Guanyin\u2019s awakening. Visitors offer flowers and light and reflect on compassion that listens to every voice.',
  'fest.guanyinRenounce.name': 'Guanyin\u2019s Renunciation Day', 'fest.guanyinRenounce.desc': 'The day remembered as Guanyin leaving worldly life to follow the path. It is kept with flowers, light and quiet recitation.',
  'fest.guanyin.do': 'Offer flowers and recite her name', 'fest.guanyin.hint': 'Namo Guanshiyin Pusa \u2014 recite slowly, with a calm heart.', 'fest.guanyin.done': 'Your flowers rest before Guanyin. May compassion grow in us all.', 'fest.guanyin.greet': '🪷 Today the temple honours Guanyin. White lotus lamps line the way to the Guanyin Hall.',
  'fest.vesak.name': 'Wesak Day', 'fest.vesak.desc': 'Wesak remembers the birth, awakening and passing of the Buddha. In Malaysia it is a public holiday; temples hold processions and the custom of bathing the infant Buddha, a reminder to cleanse our own minds.',
  'fest.vesak.do': 'Bathe the infant Buddha', 'fest.vesak.hint': 'Pour gently over the statue three times, wishing all beings well.', 'fest.vesak.done': 'You have bathed the infant Buddha. May our minds be as clear as the water.', 'fest.vesak.greet': '🌼 Happy Wesak! Lotus lanterns line the paths; bathe the infant Buddha in the Incense Courtyard.',
  'fest.ullambana.name': 'Ullambana', 'fest.ullambana.desc': 'Rooted in the story of Maudgalyayana, who sought to help his mother, Ullambana is a day of gratitude to parents and ancestors and of care for all beings. In Malaysia the seventh month is also known as the Hungry Ghost Festival.',
  'fest.ullambana.do': 'Float a lantern for your ancestors', 'fest.ullambana.hint': 'Remember those who came before you, with thanks.', 'fest.ullambana.done': 'Your lantern drifts out on the pond in remembrance.', 'fest.ullambana.greet': '🪔 Ullambana: lanterns drift on the Lotus Pond in remembrance of parents and ancestors.',
  'fest.midAutumn.name': 'Mid-Autumn Festival', 'fest.midAutumn.desc': 'The full moon of the eighth month, when families gather to share mooncakes and tea, carry lanterns and admire the moon together.',
  'fest.midAutumn.do': 'Tea under the full moon', 'fest.midAutumn.hint': 'Sip slowly and think of the people you love, near and far.', 'fest.midAutumn.done': 'A quiet cup under the moon. May everyone you love be well.', 'fest.midAutumn.greet': '🥮 Happy Mid-Autumn! Round lanterns light the way to the Tea Pavilion, where mooncakes are set out.',
  'fest.medicine.name': 'Medicine Buddha\u2019s Day', 'fest.medicine.desc': 'Chinese Mahayana temples honour the Medicine Buddha at the end of the ninth lunar month. Lamps are lit as a wish for the health and wellbeing of others.',
  'fest.medicine.do': 'Light the seven lamps', 'fest.medicine.hint': 'Light each lamp with a wish for someone\u2019s wellbeing.', 'fest.medicine.done': 'Seven lamps glow before the altar.', 'fest.medicine.greet': '💠 Today the temple honours the Medicine Buddha. Seven lamps wait in the Main Buddha Hall.',
  'fest.amitabha.name': 'Amitabha Buddha\u2019s Birthday', 'fest.amitabha.desc': 'Chinese Pure Land Buddhists honour Amitabha, the Buddha of Infinite Light, by reciting his name together.',
  'fest.amitabha.do': 'Recite Amitabha\u2019s name', 'fest.amitabha.hint': 'Namo Amituofo \u2014 one bead for each recitation.', 'fest.amitabha.done': 'Recitation complete. May the light of kindness reach everyone.', 'fest.amitabha.greet': '🌕 Today is Amitabha Buddha\u2019s birthday. Golden lamps lead to the Main Buddha Hall.',
  'fest.laba.name': 'Laba \u00b7 Bodhi Day', 'fest.laba.desc': 'The eighth day of the twelfth month remembers the Buddha\u2019s awakening. Temples cook Laba porridge of grains, beans and nuts and share it with everyone who comes.',
  'fest.laba.do': 'Offer a bowl of Laba porridge', 'fest.laba.hint': 'Offer it first, then share it, as temples do.', 'fest.laba.done': 'Your bowl of porridge is offered and shared.', 'fest.laba.greet': '🥣 Laba, Bodhi Day: a pot of porridge is steaming in the Incense Courtyard, to share with all.',
};

const zhHans: Dict = {
  'fest.title': '节日', 'fest.open': '节日',
  'fest.intro': '寺院在主要的佛教与传统节日都会庆祝。节日当天，寺中会布置装饰，并有一项可以参加的修持；完成后会在护照上盖一枚节日印章。',
  'fest.today': '今天', 'fest.tomorrow': '明天', 'fest.inDays': '{n} 天后', 'fest.dayN': '第 {n} 天（共 {total} 天）', 'fest.decorated': '已布置',
  'fest.join': '参加修持', 'fest.ics': '加入我的日历', 'fest.icsNote': '日历文件在你的设备上生成，不会发送到任何地方。',
  'fest.expected': '预计日期', 'fest.soon': '{icon} 还有 {n} 天就是{name}，寺院正在准备。', 'fest.soon1': '{icon} 明天就是{name}，寺院正在准备。',
  'fest.notToday': '这项修持只在节日当天开放。',
  'fest.seals': '节日印章', 'fest.sealsNote': '在节日当天参加修持即可获得。由于需要一整年才能集齐，不计入上面的总数。',
  'fest.sources': '日期以马来西亚时间为准。农历日期在你的设备上计算，所用历表已与香港天文台的公历农历对照表核对。卫塞节依照马来西亚每年依据《1951年假期法令》公布的公共假期：农历四月十五（闰月计入月数），与2023至2027年公布的日期一致。各寺院与国家可能相差一天。',
  'fest.lunar': '农历{mn}{dn}', 'fest.lunarLeap': '农历闰{mn}{dn}', 'fest.seal': '{name}印章',
  'fest.btn': '节日', 'fest.calendarName': '灵山寺网上寺院',
  'fest.newYear.name': '春节', 'fest.newYear.desc': '农历新年的第一天。家人团聚，家中与寺院挂起红灯笼和春联，许多人以到寺院礼佛、供养、互相祝福来开始新的一年。',
  'fest.newYear.do': '敲钟迎新年', 'fest.newYear.hint': '每一声钟响，迎接新年，祝愿众生平安。', 'fest.newYear.done': '新年钟声已响起，愿你与众人一年平安。', 'fest.newYear.greet': '🧧 寺院恭贺新年！山门已挂起红灯笼，请到钟楼敲钟迎新年。',
  'fest.lantern.name': '元宵节', 'fest.lantern.desc': '一年中第一个月圆之夜，为新春画上句点。人们点灯、挂灯，象征光明与希望；在马来西亚也称为“十五暝”（Chap Goh Mei）。',
  'fest.lantern.do': '点一盏灯', 'fest.lantern.hint': '静静点亮它，为他人许一个愿。', 'fest.lantern.done': '你的灯已在灯笼园点亮。', 'fest.lantern.greet': '🏮 今晚是元宵节：第一个满月下，园中灯火通明。',
  'fest.guanyinBirth.name': '观音菩萨圣诞', 'fest.guanyinBirth.desc': '华人佛教徒每年纪念观音菩萨的三个日子之一，以鲜花、灯光与称念圣号礼敬大慈大悲的菩萨。',
  'fest.guanyinEnlight.name': '观音菩萨成道日', 'fest.guanyinEnlight.desc': '纪念观音菩萨成道的日子。人们献花点灯，思惟那倾听一切声音的慈悲。',
  'fest.guanyinRenounce.name': '观音菩萨出家日', 'fest.guanyinRenounce.desc': '纪念观音菩萨舍离世俗、走上修行之路的日子，以鲜花、灯光与静静称念来度过。',
  'fest.guanyin.do': '献花并称念圣号', 'fest.guanyin.hint': '南无观世音菩萨——慢慢念，心平气和。', 'fest.guanyin.done': '你的鲜花已供在观音菩萨前，愿慈悲在我们心中增长。', 'fest.guanyin.greet': '🪷 今天寺院礼敬观音菩萨，白色莲花灯沿路通往观音殿。',
  'fest.vesak.name': '卫塞节（佛诞）', 'fest.vesak.desc': '卫塞节纪念佛陀的诞生、成道与涅槃。在马来西亚是公共假期；寺院举行花车游行和浴佛仪式，提醒我们洗净自己的心。',
  'fest.vesak.do': '浴佛', 'fest.vesak.hint': '轻轻向佛像浇水三次，祝愿一切众生安乐。', 'fest.vesak.done': '浴佛完成，愿我们的心如净水般清明。', 'fest.vesak.greet': '🌼 卫塞节快乐！莲花灯照亮道路，请到香炉庭院浴佛。',
  'fest.ullambana.name': '盂兰盆节', 'fest.ullambana.desc': '源于目犍连尊者救母的故事，盂兰盆节是感恩父母祖先、关怀一切众生的日子。在马来西亚，农历七月也称为中元节。',
  'fest.ullambana.do': '为祖先放一盏河灯', 'fest.ullambana.hint': '以感恩的心忆念先人。', 'fest.ullambana.done': '你的河灯缓缓漂向池心，寄托思念。', 'fest.ullambana.greet': '🪔 盂兰盆节：莲花池上漂着河灯，忆念父母与祖先。',
  'fest.midAutumn.name': '中秋节', 'fest.midAutumn.desc': '农历八月的满月之夜，家人团聚，分享月饼和茶，提着灯笼一起赏月。',
  'fest.midAutumn.do': '月下品茶', 'fest.midAutumn.hint': '慢慢品茶，想想远近你所爱的人。', 'fest.midAutumn.done': '月下一杯清茶，愿你所爱的人都安好。', 'fest.midAutumn.greet': '🥮 中秋快乐！圆灯笼照亮通往茶亭的路，那里摆好了月饼。',
  'fest.medicine.name': '药师佛圣诞', 'fest.medicine.desc': '汉传佛教寺院在农历九月底纪念药师佛，点灯祝愿他人健康安乐。',
  'fest.medicine.do': '点亮七盏灯', 'fest.medicine.hint': '每点一盏灯，为一个人祝愿安康。', 'fest.medicine.done': '七盏灯在佛前亮起。', 'fest.medicine.greet': '💠 今天寺院礼敬药师佛，七盏灯在大雄宝殿等你点亮。',
  'fest.amitabha.name': '阿弥陀佛圣诞', 'fest.amitabha.desc': '净土宗佛教徒在这一天礼敬无量光佛阿弥陀佛，大众一起称念佛号。',
  'fest.amitabha.do': '称念阿弥陀佛', 'fest.amitabha.hint': '南无阿弥陀佛——每念一声，拨一颗念珠。', 'fest.amitabha.done': '念佛圆满，愿慈光遍照一切。', 'fest.amitabha.greet': '🌕 今天是阿弥陀佛圣诞，金色灯盏引向大雄宝殿。',
  'fest.laba.name': '腊八节（佛成道日）', 'fest.laba.desc': '农历十二月初八纪念佛陀成道。寺院用五谷、豆类和果仁煮腊八粥，与来者分享。',
  'fest.laba.do': '供一碗腊八粥', 'fest.laba.hint': '先供养，再与大家分享，如寺院一样。', 'fest.laba.done': '你的腊八粥已供养并分享。', 'fest.laba.greet': '🥣 腊八节、佛成道日：香炉庭院里一锅腊八粥正冒着热气，与大家分享。',
};

const zhHant: Dict = {
  'fest.title': '節日', 'fest.open': '節日',
  'fest.intro': '寺院在主要的佛教與傳統節日都會慶祝。節日當天，寺中會佈置裝飾，並有一項可以參加的修持；完成後會在護照上蓋一枚節日印章。',
  'fest.today': '今天', 'fest.tomorrow': '明天', 'fest.inDays': '{n} 天後', 'fest.dayN': '第 {n} 天（共 {total} 天）', 'fest.decorated': '已佈置',
  'fest.join': '參加修持', 'fest.ics': '加入我的日曆', 'fest.icsNote': '日曆檔案在你的裝置上產生，不會傳送到任何地方。',
  'fest.expected': '預計日期', 'fest.soon': '{icon} 還有 {n} 天就是{name}，寺院正在準備。', 'fest.soon1': '{icon} 明天就是{name}，寺院正在準備。',
  'fest.notToday': '這項修持只在節日當天開放。',
  'fest.seals': '節日印章', 'fest.sealsNote': '在節日當天參加修持即可獲得。由於需要一整年才能集齊，不計入上面的總數。',
  'fest.sources': '日期以馬來西亞時間為準。農曆日期在你的裝置上計算，所用曆表已與香港天文台的公曆農曆對照表核對。衛塞節依照馬來西亞每年依據《1951年假期法令》公佈的公共假期：農曆四月十五（閏月計入月數），與2023至2027年公佈的日期一致。各寺院與國家可能相差一天。',
  'fest.lunar': '農曆{mn}{dn}', 'fest.lunarLeap': '農曆閏{mn}{dn}', 'fest.seal': '{name}印章',
  'fest.btn': '節日', 'fest.calendarName': '靈山寺網上寺院',
  'fest.newYear.name': '春節', 'fest.newYear.desc': '農曆新年的第一天。家人團聚，家中與寺院掛起紅燈籠和春聯，許多人以到寺院禮佛、供養、互相祝福來開始新的一年。',
  'fest.newYear.do': '敲鐘迎新年', 'fest.newYear.hint': '每一聲鐘響，迎接新年，祝願眾生平安。', 'fest.newYear.done': '新年鐘聲已響起，願你與眾人一年平安。', 'fest.newYear.greet': '🧧 寺院恭賀新年！山門已掛起紅燈籠，請到鐘樓敲鐘迎新年。',
  'fest.lantern.name': '元宵節', 'fest.lantern.desc': '一年中第一個月圓之夜，為新春畫上句點。人們點燈、掛燈，象徵光明與希望；在馬來西亞也稱為「十五暝」（Chap Goh Mei）。',
  'fest.lantern.do': '點一盞燈', 'fest.lantern.hint': '靜靜點亮它，為他人許一個願。', 'fest.lantern.done': '你的燈已在燈籠園點亮。', 'fest.lantern.greet': '🏮 今晚是元宵節：第一個滿月下，園中燈火通明。',
  'fest.guanyinBirth.name': '觀音菩薩聖誕', 'fest.guanyinBirth.desc': '華人佛教徒每年紀念觀音菩薩的三個日子之一，以鮮花、燈光與稱念聖號禮敬大慈大悲的菩薩。',
  'fest.guanyinEnlight.name': '觀音菩薩成道日', 'fest.guanyinEnlight.desc': '紀念觀音菩薩成道的日子。人們獻花點燈，思惟那傾聽一切聲音的慈悲。',
  'fest.guanyinRenounce.name': '觀音菩薩出家日', 'fest.guanyinRenounce.desc': '紀念觀音菩薩捨離世俗、走上修行之路的日子，以鮮花、燈光與靜靜稱念來度過。',
  'fest.guanyin.do': '獻花並稱念聖號', 'fest.guanyin.hint': '南無觀世音菩薩——慢慢念，心平氣和。', 'fest.guanyin.done': '你的鮮花已供在觀音菩薩前，願慈悲在我們心中增長。', 'fest.guanyin.greet': '🪷 今天寺院禮敬觀音菩薩，白色蓮花燈沿路通往觀音殿。',
  'fest.vesak.name': '衛塞節（佛誕）', 'fest.vesak.desc': '衛塞節紀念佛陀的誕生、成道與涅槃。在馬來西亞是公共假期；寺院舉行花車遊行和浴佛儀式，提醒我們洗淨自己的心。',
  'fest.vesak.do': '浴佛', 'fest.vesak.hint': '輕輕向佛像澆水三次，祝願一切眾生安樂。', 'fest.vesak.done': '浴佛完成，願我們的心如淨水般清明。', 'fest.vesak.greet': '🌼 衛塞節快樂！蓮花燈照亮道路，請到香爐庭院浴佛。',
  'fest.ullambana.name': '盂蘭盆節', 'fest.ullambana.desc': '源於目犍連尊者救母的故事，盂蘭盆節是感恩父母祖先、關懷一切眾生的日子。在馬來西亞，農曆七月也稱為中元節。',
  'fest.ullambana.do': '為祖先放一盞河燈', 'fest.ullambana.hint': '以感恩的心憶念先人。', 'fest.ullambana.done': '你的河燈緩緩漂向池心，寄託思念。', 'fest.ullambana.greet': '🪔 盂蘭盆節：蓮花池上漂著河燈，憶念父母與祖先。',
  'fest.midAutumn.name': '中秋節', 'fest.midAutumn.desc': '農曆八月的滿月之夜，家人團聚，分享月餅和茶，提著燈籠一起賞月。',
  'fest.midAutumn.do': '月下品茶', 'fest.midAutumn.hint': '慢慢品茶，想想遠近你所愛的人。', 'fest.midAutumn.done': '月下一杯清茶，願你所愛的人都安好。', 'fest.midAutumn.greet': '🥮 中秋快樂！圓燈籠照亮通往茶亭的路，那裡擺好了月餅。',
  'fest.medicine.name': '藥師佛聖誕', 'fest.medicine.desc': '漢傳佛教寺院在農曆九月底紀念藥師佛，點燈祝願他人健康安樂。',
  'fest.medicine.do': '點亮七盞燈', 'fest.medicine.hint': '每點一盞燈，為一個人祝願安康。', 'fest.medicine.done': '七盞燈在佛前亮起。', 'fest.medicine.greet': '💠 今天寺院禮敬藥師佛，七盞燈在大雄寶殿等你點亮。',
  'fest.amitabha.name': '阿彌陀佛聖誕', 'fest.amitabha.desc': '淨土宗佛教徒在這一天禮敬無量光佛阿彌陀佛，大眾一起稱念佛號。',
  'fest.amitabha.do': '稱念阿彌陀佛', 'fest.amitabha.hint': '南無阿彌陀佛——每念一聲，撥一顆念珠。', 'fest.amitabha.done': '念佛圓滿，願慈光遍照一切。', 'fest.amitabha.greet': '🌕 今天是阿彌陀佛聖誕，金色燈盞引向大雄寶殿。',
  'fest.laba.name': '臘八節（佛成道日）', 'fest.laba.desc': '農曆十二月初八紀念佛陀成道。寺院用五穀、豆類和果仁煮臘八粥，與來者分享。',
  'fest.laba.do': '供一碗臘八粥', 'fest.laba.hint': '先供養，再與大家分享，如寺院一樣。', 'fest.laba.done': '你的臘八粥已供養並分享。', 'fest.laba.greet': '🥣 臘八節、佛成道日：香爐庭院裡一鍋臘八粥正冒著熱氣，與大家分享。',
};

const ms: Dict = {
  'fest.title': 'Perayaan', 'fest.open': 'Perayaan',
  'fest.intro': 'Kuil ini meraikan hari-hari perayaan utama Buddha dan Cina. Pada setiap hari perayaan, kuil dihias dan ada amalan yang boleh anda sertai; satu cop perayaan dimasukkan ke dalam pasport anda.',
  'fest.today': 'Hari ini', 'fest.tomorrow': 'Esok', 'fest.inDays': 'Dalam {n} hari', 'fest.dayN': 'Hari {n} daripada {total}', 'fest.decorated': 'Hiasan sudah dipasang',
  'fest.join': 'Sertai amalan', 'fest.ics': 'Tambah ke kalendar saya', 'fest.icsNote': 'Fail kalendar dibuat pada peranti anda; tiada apa-apa dihantar ke mana-mana.',
  'fest.expected': 'tarikh jangkaan', 'fest.soon': '{icon} {name} dalam {n} hari lagi. Kuil sedang bersiap.', 'fest.soon1': '{icon} {name} esok. Kuil sedang bersiap.',
  'fest.notToday': 'Amalan ini ditawarkan pada hari perayaan itu sendiri.',
  'fest.seals': 'Cop perayaan', 'fest.sealsNote': 'Diperoleh dengan menyertai amalan perayaan pada harinya. Ia tidak dikira dalam jumlah di atas kerana mengambil masa setahun untuk dikumpul.',
  'fest.sources': 'Tarikh mengikut waktu Malaysia. Tarikh lunar dikira pada peranti anda daripada jadual kalendar yang disemak dengan jadual penukaran Balai Cerap Hong Kong. Hari Wesak mengikut cuti umum Malaysia yang diwartakan setiap tahun di bawah Akta Hari Kelepasan 1951: hari ke-15 bulan lunar keempat, termasuk bulan lompat (sepadan dengan tarikh yang diwartakan bagi 2023\u20132027). Kuil dan negara mungkin berbeza sehari.',
  'fest.lunar': 'Bulan lunar {m}, hari {d}', 'fest.lunarLeap': 'Bulan lunar lompat {m}, hari {d}', 'fest.seal': 'Cop {name}',
  'fest.btn': 'Perayaan', 'fest.calendarName': 'Kuil Lingshan Dalam Talian',
  'fest.newYear.name': 'Tahun Baru Cina', 'fest.newYear.desc': 'Hari pertama tahun lunar. Keluarga berkumpul, rumah dan kuil menggantung tanglung merah dan kuplet, dan ramai memulakan tahun dengan melawat kuil, membuat persembahan dan mendoakan kesejahteraan orang lain.',
  'fest.newYear.do': 'Bunyikan loceng tahun baru', 'fest.newYear.hint': 'Setiap pukulan menyambut tahun baru dan mendoakan kedamaian untuk semua.', 'fest.newYear.done': 'Tahun baru telah disambut dengan loceng. Semoga ia damai untuk anda dan semua.', 'fest.newYear.greet': '🧧 Selamat Tahun Baru daripada kuil. Tanglung merah menyala di gerbang; bunyikan loceng untuk menyambut tahun baru.',
  'fest.lantern.name': 'Chap Goh Mei (Pesta Tanglung)', 'fest.lantern.desc': 'Bulan purnama pertama tahun ini menutup musim Tahun Baru. Tanglung dinyalakan dan digantung sebagai tanda cahaya dan harapan.',
  'fest.lantern.do': 'Nyalakan tanglung', 'fest.lantern.hint': 'Nyalakan dengan tenang sambil mendoakan orang lain.', 'fest.lantern.done': 'Tanglung anda menyala di Taman Tanglung.', 'fest.lantern.greet': '🏮 Malam Chap Goh Mei: taman bercahaya dengan tanglung di bawah bulan purnama pertama.',
  'fest.guanyinBirth.name': 'Hari Lahir Guanyin', 'fest.guanyinBirth.desc': 'Salah satu daripada tiga hari setiap tahun apabila penganut Buddha Cina menghormati Guanyin, bodhisattva belas kasihan, dengan bunga, cahaya dan bacaan namanya.',
  'fest.guanyinEnlight.name': 'Hari Pencerahan Guanyin', 'fest.guanyinEnlight.desc': 'Hari yang diingati sebagai pencerahan Guanyin. Pengunjung mempersembahkan bunga dan cahaya serta merenung belas kasihan yang mendengar setiap suara.',
  'fest.guanyinRenounce.name': 'Hari Guanyin Meninggalkan Keduniaan', 'fest.guanyinRenounce.desc': 'Hari yang diingati sebagai Guanyin meninggalkan kehidupan duniawi untuk mengikuti jalan kerohanian. Ia diraikan dengan bunga, cahaya dan bacaan yang tenang.',
  'fest.guanyin.do': 'Persembahkan bunga dan baca namanya', 'fest.guanyin.hint': 'Namo Guanshiyin Pusa \u2014 baca perlahan dengan hati yang tenang.', 'fest.guanyin.done': 'Bunga anda diletakkan di hadapan Guanyin. Semoga belas kasihan tumbuh dalam diri kita semua.', 'fest.guanyin.greet': '🪷 Hari ini kuil menghormati Guanyin. Lampu teratai putih menghiasi jalan ke Dewan Guanyin.',
  'fest.vesak.name': 'Hari Wesak', 'fest.vesak.desc': 'Wesak memperingati kelahiran, pencerahan dan pemergian Buddha. Di Malaysia ia cuti umum; kuil mengadakan perarakan dan adat memandikan Buddha kecil, peringatan untuk membersihkan minda kita sendiri.',
  'fest.vesak.do': 'Mandikan Buddha kecil', 'fest.vesak.hint': 'Tuangkan air perlahan-lahan ke atas patung tiga kali sambil mendoakan kesejahteraan semua makhluk.', 'fest.vesak.done': 'Anda telah memandikan Buddha kecil. Semoga minda kita sejernih air.', 'fest.vesak.greet': '🌼 Selamat Hari Wesak! Tanglung teratai menghiasi laluan; mandikan Buddha kecil di Halaman Colok.',
  'fest.ullambana.name': 'Ullambana', 'fest.ullambana.desc': 'Berakar daripada kisah Maudgalyayana yang berusaha menolong ibunya, Ullambana ialah hari bersyukur kepada ibu bapa dan nenek moyang serta mengambil berat semua makhluk. Di Malaysia bulan ketujuh juga dikenali sebagai Pesta Hantu Lapar.',
  'fest.ullambana.do': 'Hanyutkan tanglung untuk nenek moyang', 'fest.ullambana.hint': 'Kenanglah mereka yang terdahulu dengan rasa syukur.', 'fest.ullambana.done': 'Tanglung anda hanyut di kolam sebagai kenangan.', 'fest.ullambana.greet': '🪔 Ullambana: tanglung hanyut di Kolam Teratai untuk mengenang ibu bapa dan nenek moyang.',
  'fest.midAutumn.name': 'Pesta Kuih Bulan', 'fest.midAutumn.desc': 'Bulan purnama bulan kelapan, apabila keluarga berkumpul berkongsi kuih bulan dan teh, membawa tanglung dan menikmati bulan bersama.',
  'fest.midAutumn.do': 'Teh di bawah bulan purnama', 'fest.midAutumn.hint': 'Hirup perlahan dan kenangkan orang yang anda sayangi, dekat dan jauh.', 'fest.midAutumn.done': 'Secawan teh yang tenang di bawah bulan. Semoga semua yang anda sayangi sejahtera.', 'fest.midAutumn.greet': '🥮 Selamat Pesta Kuih Bulan! Tanglung bulat menerangi jalan ke Pavilion Teh, tempat kuih bulan disediakan.',
  'fest.medicine.name': 'Hari Buddha Perubatan', 'fest.medicine.desc': 'Kuil Mahayana Cina menghormati Buddha Perubatan pada akhir bulan lunar kesembilan. Lampu dinyalakan sebagai doa untuk kesihatan dan kesejahteraan orang lain.',
  'fest.medicine.do': 'Nyalakan tujuh lampu', 'fest.medicine.hint': 'Nyalakan setiap lampu dengan doa untuk kesejahteraan seseorang.', 'fest.medicine.done': 'Tujuh lampu bercahaya di hadapan altar.', 'fest.medicine.greet': '💠 Hari ini kuil menghormati Buddha Perubatan. Tujuh lampu menanti di Dewan Utama Buddha.',
  'fest.amitabha.name': 'Hari Lahir Buddha Amitabha', 'fest.amitabha.desc': 'Penganut Buddha Tanah Suci Cina menghormati Amitabha, Buddha Cahaya Tanpa Batas, dengan membaca namanya bersama-sama.',
  'fest.amitabha.do': 'Baca nama Amitabha', 'fest.amitabha.hint': 'Namo Amituofo \u2014 satu manik bagi setiap bacaan.', 'fest.amitabha.done': 'Bacaan selesai. Semoga cahaya kebaikan sampai kepada semua.', 'fest.amitabha.greet': '🌕 Hari ini hari lahir Buddha Amitabha. Lampu keemasan menuju ke Dewan Utama Buddha.',
  'fest.laba.name': 'Laba \u00b7 Hari Bodhi', 'fest.laba.desc': 'Hari kelapan bulan kedua belas memperingati pencerahan Buddha. Kuil memasak bubur Laba daripada bijirin, kekacang dan kacang, lalu berkongsi dengan semua yang datang.',
  'fest.laba.do': 'Persembahkan semangkuk bubur Laba', 'fest.laba.hint': 'Persembahkan dahulu, kemudian kongsikan, seperti amalan kuil.', 'fest.laba.done': 'Bubur anda telah dipersembahkan dan dikongsi.', 'fest.laba.greet': '🥣 Laba, Hari Bodhi: seperiuk bubur berasap di Halaman Colok untuk dikongsi bersama.',
};

const ko: Dict = {
  'fest.title': '명절과 기념일', 'fest.open': '명절',
  'fest.intro': '절에서는 주요 불교 기념일과 전통 명절을 지냅니다. 그날이 되면 절이 장식되고 함께할 수 있는 수행이 열리며, 여권에 명절 도장이 찍힙니다.',
  'fest.today': '오늘', 'fest.tomorrow': '내일', 'fest.inDays': '{n}일 후', 'fest.dayN': '{total}일 중 {n}일째', 'fest.decorated': '장식이 걸렸습니다',
  'fest.join': '수행에 함께하기', 'fest.ics': '내 캘린더에 추가', 'fest.icsNote': '캘린더 파일은 기기에서 만들어지며 어디로도 전송되지 않습니다.',
  'fest.expected': '예상 날짜', 'fest.soon': '{icon} {name}까지 {n}일 남았습니다. 절이 준비하고 있습니다.', 'fest.soon1': '{icon} 내일은 {name}입니다. 절이 준비하고 있습니다.',
  'fest.notToday': '이 수행은 당일에만 열립니다.',
  'fest.seals': '명절 도장', 'fest.sealsNote': '당일 수행에 함께하면 받습니다. 모으는 데 일 년이 걸리므로 위의 합계에는 포함되지 않습니다.',
  'fest.sources': '날짜는 말레이시아 시간 기준입니다. 음력 날짜는 홍콩 천문대 양력·음력 대조표와 대조한 역표로 기기에서 계산합니다. 웨삭은 말레이시아가 1951년 휴일법에 따라 매년 고시하는 공휴일을 따릅니다: 윤달을 달 수에 넣어 음력 4월 15일 (2023~2027년 고시 날짜와 일치). 절과 나라에 따라 하루 차이가 날 수 있습니다.',
  'fest.lunar': '음력 {m}월 {d}일', 'fest.lunarLeap': '음력 윤{m}월 {d}일', 'fest.seal': '{name} 도장',
  'fest.btn': '명절', 'fest.calendarName': '영산사 온라인',
  'fest.newYear.name': '설날(춘절)', 'fest.newYear.desc': '음력 새해 첫날입니다. 가족이 모이고, 집과 절에는 붉은 등과 춘련이 걸리며, 많은 이들이 절을 찾아 공양하고 서로의 안녕을 빌며 한 해를 시작합니다.',
  'fest.newYear.do': '새해 종 치기', 'fest.newYear.hint': '종소리마다 새해를 맞으며 모두의 평안을 빕니다.', 'fest.newYear.done': '새해 종을 울렸습니다. 당신과 모두에게 평안한 한 해가 되기를.', 'fest.newYear.greet': '🧧 새해 복 많이 받으세요. 일주문에 붉은 등이 밝혀졌습니다. 종을 울려 새해를 맞아 보세요.',
  'fest.lantern.name': '정월 대보름(원소절)', 'fest.lantern.desc': '한 해의 첫 보름달로 새해 기간을 마무리합니다. 빛과 희망의 표시로 등을 밝혀 겁니다. 말레이시아에서는 짭고메이(Chap Goh Mei)라고도 합니다.',
  'fest.lantern.do': '등 밝히기', 'fest.lantern.hint': '다른 이를 위한 소원을 담아 조용히 밝히세요.', 'fest.lantern.done': '연등 정원에 당신의 등이 밝혀졌습니다.', 'fest.lantern.greet': '🏮 오늘 밤은 정월 대보름: 첫 보름달 아래 정원이 등불로 빛납니다.',
  'fest.guanyinBirth.name': '관음보살 탄신일', 'fest.guanyinBirth.desc': '중국 불교도들이 해마다 자비의 보살 관음을 기리는 세 날 가운데 하루로, 꽃과 등을 올리고 명호를 부릅니다.',
  'fest.guanyinEnlight.name': '관음보살 성도일', 'fest.guanyinEnlight.desc': '관음보살의 깨달음을 기리는 날입니다. 꽃과 등을 올리고 모든 목소리에 귀 기울이는 자비를 생각합니다.',
  'fest.guanyinRenounce.name': '관음보살 출가일', 'fest.guanyinRenounce.desc': '관음보살이 세속을 떠나 수행의 길에 오른 날로 기억됩니다. 꽃과 등, 조용한 염불로 지냅니다.',
  'fest.guanyin.do': '꽃 올리고 명호 부르기', 'fest.guanyin.hint': '나무관세음보살 \u2014 고요한 마음으로 천천히 부르세요.', 'fest.guanyin.done': '관음보살 앞에 꽃을 올렸습니다. 우리 모두에게 자비가 자라기를.', 'fest.guanyin.greet': '🪷 오늘 절에서는 관음보살을 기립니다. 하얀 연꽃 등이 관음전까지 길을 밝힙니다.',
  'fest.vesak.name': '웨삭(부처님 오신 날)', 'fest.vesak.desc': '웨삭은 부처님의 탄생, 깨달음, 열반을 기립니다. 말레이시아의 공휴일이며, 절에서는 행렬과 관불(아기 부처님 목욕) 의식을 하며 우리 마음을 씻을 것을 되새깁니다.',
  'fest.vesak.do': '아기 부처님 관불', 'fest.vesak.hint': '모든 존재의 안녕을 빌며 불상에 물을 세 번 부드럽게 부으세요.', 'fest.vesak.done': '관불을 마쳤습니다. 우리 마음이 물처럼 맑기를.', 'fest.vesak.greet': '🌼 웨삭을 축하합니다! 연꽃 등이 길을 밝힙니다. 향로 마당에서 아기 부처님을 씻겨 드리세요.',
  'fest.ullambana.name': '우란분절(백중)', 'fest.ullambana.desc': '어머니를 돕고자 한 목련존자의 이야기에서 비롯된 우란분절은 부모와 조상께 감사하고 모든 존재를 돌보는 날입니다. 말레이시아에서는 음력 7월을 배고픈 귀신의 달이라고도 합니다.',
  'fest.ullambana.do': '조상을 위해 등 띄우기', 'fest.ullambana.hint': '앞서 가신 분들을 감사한 마음으로 기억하세요.', 'fest.ullambana.done': '당신의 등이 추모의 마음을 담아 연못 위로 떠갑니다.', 'fest.ullambana.greet': '🪔 우란분절: 부모와 조상을 기리는 등이 연못 위를 떠다닙니다.',
  'fest.midAutumn.name': '추석(중추절)', 'fest.midAutumn.desc': '음력 8월 보름, 가족이 모여 월병과 차를 나누고 등을 들고 함께 달을 바라봅니다.',
  'fest.midAutumn.do': '보름달 아래 차 한 잔', 'fest.midAutumn.hint': '천천히 마시며 가까이, 멀리 있는 사랑하는 이들을 떠올리세요.', 'fest.midAutumn.done': '달빛 아래 고요한 차 한 잔. 사랑하는 모든 이가 평안하기를.', 'fest.midAutumn.greet': '🥮 즐거운 추석 되세요! 둥근 등이 찻집 정자로 가는 길을 밝히고, 월병이 차려져 있습니다.',
  'fest.medicine.name': '약사여래 성탄일', 'fest.medicine.desc': '중국 대승 불교 사찰에서는 음력 9월 말에 약사여래를 기리며, 다른 이의 건강과 안녕을 빌어 등을 밝힙니다.',
  'fest.medicine.do': '일곱 등 밝히기', 'fest.medicine.hint': '등 하나마다 누군가의 안녕을 빌며 밝히세요.', 'fest.medicine.done': '일곱 등이 불단 앞에서 빛납니다.', 'fest.medicine.greet': '💠 오늘 절에서는 약사여래를 기립니다. 대웅전에서 일곱 등이 기다립니다.',
  'fest.amitabha.name': '아미타불 성탄일', 'fest.amitabha.desc': '중국 정토 불교도들은 무량광불 아미타불의 명호를 함께 부르며 이날을 기립니다.',
  'fest.amitabha.do': '아미타불 명호 부르기', 'fest.amitabha.hint': '나무아미타불 \u2014 한 번 부를 때마다 염주 한 알.', 'fest.amitabha.done': '염불을 마쳤습니다. 자비의 빛이 모두에게 닿기를.', 'fest.amitabha.greet': '🌕 오늘은 아미타불 성탄일입니다. 금빛 등이 대웅전으로 이어집니다.',
  'fest.laba.name': '납팔절(성도재일)', 'fest.laba.desc': '음력 12월 8일은 부처님의 깨달음을 기리는 날입니다. 절에서는 곡식과 콩, 견과로 납팔죽을 쑤어 찾아오는 모든 이와 나눕니다.',
  'fest.laba.do': '납팔죽 한 그릇 올리기', 'fest.laba.hint': '절에서 하듯 먼저 올리고 나누세요.', 'fest.laba.done': '당신의 죽 한 그릇이 올려지고 나누어졌습니다.', 'fest.laba.greet': '🥣 납팔절, 성도재일: 향로 마당에서 모두와 나눌 죽이 김을 내고 있습니다.',
};

const ja: Dict = {
  'fest.title': '年中行事', 'fest.open': '行事',
  'fest.intro': 'この寺では仏教と中華圏の主な行事の日を祝います。当日は境内が飾られ、参加できるお勤めがあり、パスポートに行事の御朱印が押されます。',
  'fest.today': '今日', 'fest.tomorrow': '明日', 'fest.inDays': '{n}日後', 'fest.dayN': '{total}日間のうち{n}日目', 'fest.decorated': '飾り付け中',
  'fest.join': 'お勤めに参加', 'fest.ics': 'カレンダーに追加', 'fest.icsNote': 'カレンダーのファイルはお使いの端末で作成され、どこにも送信されません。',
  'fest.expected': '予定日', 'fest.soon': '{icon} {name}まであと{n}日。寺では準備を進めています。', 'fest.soon1': '{icon} 明日は{name}です。寺では準備を進めています。',
  'fest.notToday': 'このお勤めは当日のみ行えます。',
  'fest.seals': '行事の御朱印', 'fest.sealsNote': '当日にお勤めに参加するといただけます。集めるのに一年かかるため、上の合計には数えません。',
  'fest.sources': '日付はマレーシア時間です。旧暦の日付は、香港天文台の新暦・旧暦対照表と照合した暦表をもとに端末で計算しています。ウェーサーカ祭はマレーシアが1951年祝日法に基づき毎年告示する祝日に従います：閏月も数えて旧暦4月15日（2023〜2027年の告示日と一致）。寺や国によって一日ずれることがあります。',
  'fest.lunar': '旧暦{m}月{d}日', 'fest.lunarLeap': '旧暦閏{m}月{d}日', 'fest.seal': '{name}の御朱印',
  'fest.btn': '行事', 'fest.calendarName': '霊山寺オンライン',
  'fest.newYear.name': '春節（旧正月）', 'fest.newYear.desc': '旧暦の元日です。家族が集まり、家や寺には赤い提灯と対聯が掛けられ、多くの人が寺に参ってお供えをし、互いの幸せを願って一年を始めます。',
  'fest.newYear.do': '新年の鐘をつく', 'fest.newYear.hint': '一打ごとに新年を迎え、皆の平安を願います。', 'fest.newYear.done': '新年の鐘をつきました。あなたと皆にとって穏やかな一年となりますように。', 'fest.newYear.greet': '🧧 新年おめでとうございます。山門に赤い提灯が灯りました。鐘をついて新年を迎えましょう。',
  'fest.lantern.name': '元宵節', 'fest.lantern.desc': '一年で最初の満月の夜で、正月の締めくくりです。光と希望のしるしとして灯籠を灯して掛けます。マレーシアではチャップゴーメイとも呼ばれます。',
  'fest.lantern.do': '灯籠を灯す', 'fest.lantern.hint': '誰かのための願いを込めて、静かに灯しましょう。', 'fest.lantern.done': 'あなたの灯籠が灯籠の庭に灯りました。', 'fest.lantern.greet': '🏮 今夜は元宵節：最初の満月の下、庭が灯籠で輝いています。',
  'fest.guanyinBirth.name': '観音菩薩の聖誕', 'fest.guanyinBirth.desc': '中華圏の仏教徒が毎年、慈悲の菩薩・観音を花と灯明とお名前を唱えることで敬う三つの日のひとつです。',
  'fest.guanyinEnlight.name': '観音菩薩の成道日', 'fest.guanyinEnlight.desc': '観音菩薩の悟りを記念する日です。花と灯明を供え、すべての声に耳を傾ける慈悲に思いを寄せます。',
  'fest.guanyinRenounce.name': '観音菩薩の出家日', 'fest.guanyinRenounce.desc': '観音菩薩が世俗を離れて修行の道に入った日とされます。花と灯明、静かな唱名で過ごします。',
  'fest.guanyin.do': '花を供えてお名前を唱える', 'fest.guanyin.hint': '南無観世音菩薩 \u2014 穏やかな心でゆっくり唱えましょう。', 'fest.guanyin.done': '観音さまの前に花を供えました。私たちの中に慈悲が育ちますように。', 'fest.guanyin.greet': '🪷 今日は観音菩薩をお祀りする日です。白い蓮の灯りが観音堂まで続いています。',
  'fest.vesak.name': 'ウェーサーカ祭（仏誕）', 'fest.vesak.desc': 'ウェーサーカ祭はお釈迦さまの誕生・成道・入滅を記念します。マレーシアでは祝日で、寺では行列や灌仏（誕生仏に甘茶や水を注ぐ）が行われ、自らの心を清めることを思い起こします。',
  'fest.vesak.do': '誕生仏に灌仏する', 'fest.vesak.hint': 'すべての命の幸せを願い、仏像に三度そっと水を注ぎましょう。', 'fest.vesak.done': '灌仏を終えました。私たちの心が水のように澄みますように。', 'fest.vesak.greet': '🌼 ウェーサーカ祭おめでとうございます！蓮の灯籠が道を彩っています。香炉の庭で灌仏をどうぞ。',
  'fest.ullambana.name': '盂蘭盆会', 'fest.ullambana.desc': '母を救おうとした目連尊者の物語に由来し、父母や先祖に感謝し、すべての命を思いやる日です。マレーシアでは旧暦七月を「ハングリー・ゴースト・フェスティバル」とも呼びます。',
  'fest.ullambana.do': '先祖のために灯籠を流す', 'fest.ullambana.hint': '先に逝った人々を感謝とともに偲びましょう。', 'fest.ullambana.done': 'あなたの灯籠が偲ぶ心を乗せて池に漂っていきます。', 'fest.ullambana.greet': '🪔 盂蘭盆会：父母と先祖を偲ぶ灯籠が蓮池に浮かんでいます。',
  'fest.midAutumn.name': '中秋節（十五夜）', 'fest.midAutumn.desc': '旧暦八月の満月の夜、家族が集まって月餅とお茶を分け合い、灯籠を手に一緒に月を眺めます。',
  'fest.midAutumn.do': '満月の下でお茶を', 'fest.midAutumn.hint': 'ゆっくり味わい、近くや遠くの大切な人を思いましょう。', 'fest.midAutumn.done': '月の下の静かな一杯。大切な人がみな健やかでありますように。', 'fest.midAutumn.greet': '🥮 中秋節おめでとうございます！丸い灯籠が茶亭への道を照らし、月餅が用意されています。',
  'fest.medicine.name': '薬師如来の聖誕', 'fest.medicine.desc': '中華圏の大乗寺院では旧暦九月の末に薬師如来を敬い、人々の健康と安寧を願って灯明を灯します。',
  'fest.medicine.do': '七つの灯明を灯す', 'fest.medicine.hint': '一つ灯すごとに、誰かの健やかさを願いましょう。', 'fest.medicine.done': '七つの灯明が仏前に灯りました。', 'fest.medicine.greet': '💠 今日は薬師如来をお祀りする日です。大雄宝殿で七つの灯明が待っています。',
  'fest.amitabha.name': '阿弥陀如来の聖誕', 'fest.amitabha.desc': '中華圏の浄土教徒は、無量光仏・阿弥陀如来のお名前を皆で唱えてこの日を敬います。',
  'fest.amitabha.do': '阿弥陀仏のお名前を唱える', 'fest.amitabha.hint': '南無阿弥陀仏 \u2014 一声ごとに数珠を一つ。', 'fest.amitabha.done': 'お念仏を終えました。慈しみの光が皆に届きますように。', 'fest.amitabha.greet': '🌕 今日は阿弥陀如来の聖誕です。金色の灯りが大雄宝殿へ続いています。',
  'fest.laba.name': '臘八（成道会）', 'fest.laba.desc': '旧暦十二月八日はお釈迦さまの悟りを記念する日です。寺では穀物や豆、木の実で臘八粥を炊き、訪れる人皆と分かち合います。',
  'fest.laba.do': '臘八粥をお供えする', 'fest.laba.hint': '寺のならいどおり、まずお供えしてから分かち合いましょう。', 'fest.laba.done': 'あなたのお粥がお供えされ、分かち合われました。', 'fest.laba.greet': '🥣 臘八・成道会：香炉の庭で皆と分かち合うお粥が湯気を立てています。',
};

export const FEST_DICTS: Partial<Record<Lang, Dict>> = { en, 'zh-Hans': zhHans, 'zh-Hant': zhHant, ms, ko, ja };

/** Chinese month and day names for the lunar date line (正月, 初一 ...). */
export const ZH_MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
export const ZH_MONTHS_HANT = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '臘月'];
export function zhDay(d: number) {
  const n = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  if (d <= 10) return '初' + n[d];
  if (d < 20) return '十' + n[d - 10];
  if (d === 20) return '二十';
  if (d < 30) return '廿' + n[d - 20];
  return '三十';
}
