import type { Lang } from '../../engine/types';

// "Support the website": the owner's payment page and the thank-you scenes. Everything in the temple stays free; a contribution pays for the
// website and is never described as merit, a blessing or protection.
/** Nothing is shown to visitors until the owner has opened an account and one of these is filled in. `link`: an https payment page run by the
 *  payment company. `qr`: a picture served by this site, such as '/support-qr.png'. No card or bank details ever pass through the temple. */
export const SUPPORT: { link: string; qr: string } = { link: '', qr: '' };
export const supportReady = () => /^https:\/\//.test(SUPPORT.link) || /^\/[\w./-]+$/.test(SUPPORT.qr);
/** on the owner's own computer it can be looked at before that, with ?support=preview */
export const supportPreview = () => !supportReady() && ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('support') === 'preview';

const W = (en: string, zhs: string, zht: string, ms: string, ko: string, ja: string): Record<Lang, string> => ({ en, 'zh-Hans': zhs, 'zh-Hant': zht, ms, ko, ja });
export type ThanksId = 'dome' | 'monk' | 'chefs' | 'duel' | 'koi' | 'sprites';
/** zone: where the scene is seen and its stand waits; secs: how long it plays */
export const THANKS: { id: ThanksId; icon: string; zone: string; secs: number; name: Record<Lang, string>; note: Record<Lang, string> }[] = [
  { id: 'dome', icon: '🌅', zone: 'incense', secs: 37, name: W('Cleanse the temple, strengthen the dome', '净化全寺，加固金罩', '淨化全寺，加固金罩', 'Bersihkan kuil, kukuhkan kubah', '사찰 정화와 황금 돔 강화', '寺を清め、金の結界を強く'), note: W('Golden light sweeps through the whole temple, and the dome glows brighter for the rest of your visit.', '金光扫过全寺，在你这次参访期间，金罩会更加明亮。', '金光掃過全寺，在你這次參訪期間，金罩會更加明亮。', 'Cahaya emas menyapu seluruh kuil, dan kubah bersinar lebih terang sepanjang lawatan anda.', '황금빛이 온 사찰을 쓸고 지나가고, 이번 방문 동안 돔이 더 밝게 빛나요.', '金の光が寺じゅうを巡り、今回の参拝のあいだ結界がいっそう輝きます。') },
  { id: 'monk', icon: '🧹', zone: 'library', secs: 32, name: W('The sweeping monk’s kung fu', '扫地僧的功夫', '掃地僧的功夫', 'Kung fu sami penyapu', '비질하는 스님의 쿵후', '掃き掃除の老僧のカンフー'), note: W('He puts his sweeping aside and shows his finest forms.', '他停下扫地，亮出拿手的招式。', '他停下掃地，亮出拿手的招式。', 'Beliau berhenti menyapu dan menunjukkan jurus terbaiknya.', '비질을 멈추고 가장 멋진 동작을 보여 줘요.', '掃除の手を止め、とっておきの型を見せてくれます。') },
  { id: 'chefs', icon: '🍜', zone: 'dining', secs: 30, name: W('The chefs’ grand bout', '两位大厨的对决', '兩位大廚的對決', 'Perlawanan besar dua tukang masak', '두 요리사의 대결', '二人の料理人の大勝負'), note: W('The two chefs leave their stoves and meet in the middle.', '两位大厨离开炉灶，在台中央过招。', '兩位大廚離開爐灶，在台中央過招。', 'Dua tukang masak meninggalkan dapur dan bertemu di tengah pentas.', '두 요리사가 화덕을 떠나 무대 한가운데서 만나요.', '二人がかまどを離れ、舞台の中央で手合わせします。') },
  { id: 'duel', icon: '🎋', zone: 'bamboo', secs: 40, name: W('Swords on the bamboo', '竹林剑舞', '竹林劍舞', 'Tarian pedang di hutan buluh', '대숲의 검무', '竹林の剣舞'), note: W('The bamboo forest story begins again, just for you.', '竹林里的故事，为你从头演起。', '竹林裡的故事，為你從頭演起。', 'Kisah hutan buluh bermula semula, khas untuk anda.', '대숲 이야기가 당신을 위해 처음부터 다시 시작돼요.', '竹林の物語が、あなたのためにはじめから始まります。') },
  { id: 'koi', icon: '🐟', zone: 'pond', secs: 26, name: W('The great koi swirl', '群鲤回旋', '群鯉迴旋', 'Pusaran besar koi', '비단잉어의 큰 소용돌이', '錦鯉の大きな渦'), note: W('Koi from all over the pond gather and circle in front of you.', '全池的锦鲤游来，在你面前盘旋。', '全池的錦鯉游來，在你面前盤旋。', 'Koi dari seluruh kolam berkumpul dan berpusar di hadapan anda.', '연못의 비단잉어들이 모여 눈앞에서 빙글빙글 돌아요.', '池じゅうの錦鯉が集まり、目の前で輪を描きます。') },
  { id: 'sprites', icon: '🌱', zone: 'lanterns', secs: 30, name: W('The little sprites’ dance', '小精灵的圆舞', '小精靈的圓舞', 'Tarian pari-pari kecil', '작은 정령들의 춤', '小さな精霊の輪舞'), note: W('All ten groups come and dance in rings around you.', '十群小精灵都来围着你，一圈圈地跳舞。', '十群小精靈都來圍著你，一圈圈地跳舞。', 'Kesemua sepuluh kumpulan datang menari dalam bulatan di sekeliling anda.', '열 무리가 모두 와서 당신을 둘러싸고 춤춰요.', '十組すべてが集まり、あなたを囲んで踊ります。') },
];
export const SUPPORT_UI = {
  button: W('Support the website', '支持网站', '支持網站', 'Sokong laman ini', '웹사이트 후원', 'サイトを支援'),
  intro: W('This temple is free and always will be. If you would like to help, a contribution pays for the server and for new things to see.', '本寺免费开放，永远如此。如果你愿意帮忙，你的支持会用于服务器和新场景的制作。', '本寺免費開放，永遠如此。如果你願意幫忙，你的支持會用於伺服器和新場景的製作。', 'Kuil ini percuma dan akan sentiasa percuma. Jika anda ingin membantu, sumbangan anda membiayai pelayan dan kandungan baharu.', '이 사찰은 언제나 무료예요. 돕고 싶으시다면, 후원금은 서버와 새로운 볼거리를 만드는 데 쓰여요.', 'この寺は無料で、これからもずっと無料です。ご支援は、サーバーと新しい見どころづくりに使われます。'),
  honest: W('It supports a website. It does not buy merit, blessings or protection, and nobody is treated differently for giving or not giving.', '这是对网站的支持，不是购买功德、祝福或保佑。给或不给，待遇都一样。', '這是對網站的支持，不是購買功德、祝福或保佑。給或不給，待遇都一樣。', 'Ia menyokong sebuah laman web, bukan membeli pahala, restu atau perlindungan. Semua orang dilayan sama, menyumbang atau tidak.', '웹사이트를 돕는 것이며, 공덕이나 축복, 가호를 사는 것이 아니에요. 후원하지 않아도 똑같이 환영받아요.', 'これはサイトへの支援で、功徳や祝福、ご加護を買うものではありません。ご支援の有無で扱いが変わることもありません。'),
  pay: W('Contribute', '前往支持', '前往支持', 'Sumbang', '후원하기', '支援する'),
  payNote: W('This opens the payment company’s own page. The temple never sees your card or bank details.', '会打开支付公司自己的页面。本寺看不到你的银行卡或账户资料。', '會打開支付公司自己的頁面。本寺看不到你的銀行卡或帳戶資料。', 'Ini membuka halaman syarikat pembayaran. Kuil tidak melihat butiran kad atau bank anda.', '결제 회사의 페이지가 열려요. 사찰은 카드나 계좌 정보를 볼 수 없어요.', '決済会社のページが開きます。寺がカードや口座の情報を見ることはありません。'),
  scan: W('Or scan with your payment app', '或用支付应用扫码', '或用支付應用掃碼', 'Atau imbas dengan aplikasi pembayaran anda', '또는 결제 앱으로 스캔하세요', 'または決済アプリで読み取ってください'),
  thanks: W('Your thank-you scene', '为你准备的答谢演出', '為你準備的答謝演出', 'Persembahan terima kasih untuk anda', '감사의 공연', 'お礼の演出'),
  trust: W('After contributing, choose one below. We cannot see who has paid, so this works on trust.', '支持之后，请在下面选一场。我们看不到谁付了款，全凭信任。', '支持之後，請在下面選一場。我們看不到誰付了款，全憑信任。', 'Selepas menyumbang, pilih satu di bawah. Kami tidak dapat melihat siapa yang membayar, jadi ini berdasarkan kepercayaan.', '후원하신 뒤 아래에서 하나를 골라 주세요. 누가 결제했는지 볼 수 없어서, 믿음으로 운영해요.', 'ご支援のあと、下から一つお選びください。どなたが支払われたかは見えないため、信頼で成り立っています。'),
  started: W('Thank you for supporting the website.', '感谢你支持本网站。', '感謝你支持本網站。', 'Terima kasih kerana menyokong laman ini.', '웹사이트를 후원해 주셔서 감사해요.', 'サイトへのご支援、ありがとうございます。'),
  strong: W('The dome now glows brighter for the rest of your visit.', '在你这次参访期间，金罩会更加明亮。', '在你這次參訪期間，金罩會更加明亮。', 'Kubah kini bersinar lebih terang sepanjang lawatan anda.', '이번 방문 동안 돔이 더 밝게 빛나요.', '今回の参拝のあいだ、結界がいっそう輝きます。'),
  preview: W('Preview only: no payment account is connected, so no money can be paid.', '仅供预览：尚未连接收款账户，无法付款。', '僅供預覽：尚未連接收款帳戶，無法付款。', 'Pratonton sahaja: tiada akaun pembayaran disambungkan, jadi tiada wang boleh dibayar.', '미리보기: 결제 계정이 연결되지 않아 결제할 수 없어요.', 'プレビュー：決済口座が未接続のため、支払いはできません。'),
};
