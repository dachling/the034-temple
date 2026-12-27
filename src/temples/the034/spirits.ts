import * as THREE from 'three';
import type { Look } from '../../engine/child';
import type { Companions } from '../../engine/companions';
import { COATS } from '../../engine/companions';
import type { Fauna, FaunaSpecies } from '../../engine/fauna';
import type { Flutter } from '../../engine/butterflies';
import type { PondKoi } from '../../engine/lotuspond';
import type { Lang } from '../../engine/types';
import type { PetDef, Pets } from '../../engine/pets';
import type { SkyBeastId, SkyBeasts } from '../../engine/skybeasts';
import type { Soul, Spot } from '../../engine/spirits';

// Which little human each animal of 灵山寺 becomes (owner, 2026-12-26), and what it says to a visitor who comes near.

const hex = (n: number) => new THREE.Color(n), mix = (a: number, b: number, k: number) => hex(a).lerp(hex(b), k).getHex();
type Form = { look: Look; size: number; tint: number };

const WILD: Record<FaunaSpecies, (tint: number) => Form> = {
  sparrow: () => ({ size: 0.52, tint: 0xffd9a0, look: { hair: 0x7a5232, robe: 0xc99a68, trim: 0x6a4630, style: 'knot', wings: 'bird', wing: 0xb98858, wingTip: 0x5c3c28, tail: 'bird', tailTip: 0x5c3c28 } }),
  dove: () => ({ size: 0.56, tint: 0xe6ecff, look: { hair: 0xb9c0cc, robe: 0xf4f5fa, trim: 0x8f9cc0, style: 'bob', wings: 'bird', wing: 0xffffff, wingTip: 0xaab4cc, tail: 'bird', tailTip: 0xc6cede } }),
  swallow: () => ({ size: 0.95, tint: 0x9fc4ff, look: { hair: 0x232a44, robe: 0x2f3f74, trim: 0xd8603a, style: 'tails', wings: 'bird', wing: 0x33406c, wingTip: 0x1c2340, tail: 'bird', tailTip: 0x1c2340 } }),
  egret: () => ({ size: 0.9, tint: 0xf4fbff, look: { hair: 0xf2f2ee, robe: 0xfbfaf4, trim: 0x8fb6ae, style: 'long', wings: 'bird', wing: 0xffffff, wingTip: 0xe2e8ea, crest: 0xffffff } }),
  koi: (c) => ({ size: 0.72, tint: mix(c, 0xffe0c0, 0.35), look: { hair: mix(c, 0x3a1a14, c > 0xf8f000 ? 0.75 : 0.45), robe: c > 0xfff000 ? 0xfff6ee : c, trim: c > 0xfff000 ? 0xe8542a : 0xfff2e4, style: 'buns', tail: 'fish', tailTip: c > 0xfff000 ? 0xf28a5a : 0xfff0e0, lotus: true } }),
  butterfly: (c) => ({ size: 0.46, tint: c, look: { hair: 0x5a3a34, robe: mix(c, 0xffffff, 0.35), trim: mix(c, 0x9a4a5a, 0.45), style: 'buns', wings: 'butterfly', wing: c, wingTip: mix(c, 0x3a1c2a, 0.7) } }),
  dragonfly: (c) => ({ size: 0.44, tint: c === 0xffffff ? 0x8fd4ff : 0xffa88a, look: { hair: 0x24465e, robe: c === 0xffffff ? 0x4aa6d8 : 0xe0705a, trim: 0xe6f4f8, style: 'knot', wings: 'dragonfly', wing: 0xe8f8ff, wingTip: 0x7ab8d8 } }),
  squirrel: () => ({ size: 0.62, tint: 0xffb98a, look: { hair: 0xa4522a, robe: 0xd98a4a, trim: 0x6a8a4a, style: 'bob', ears: 'round', tail: 'bushy', tailTip: 0xe0a06a } }),
  tortoise: () => ({ size: 0.72, tint: 0xb8e6a0, look: { hair: 0x4a5a34, robe: 0x8aa860, trim: 0x5a4a2c, style: 'knot', shell: 0x5a6e3a } }),
  deer: () => ({ size: 1.02, tint: 0xffdca8, look: { hair: 0x9a5c30, robe: 0xd49a62, trim: 0xfaf0dc, style: 'long', ears: 'deer', horns: 'antlers', tail: 'puff', tailTip: 0xfffaf0 } }),
};
const PAIR: Record<string, Form> = {
  peafowl: { size: 1.05, tint: 0x8fe8d0, look: { hair: 0x173a66, robe: 0x1f6fb0, trim: 0x2f9a6a, style: 'long', tail: 'peacock', crest: 0x2f9ac0 } },
  elephant: { size: 1.12, tint: 0xdfe6ff, look: { hair: 0x9aa0b0, robe: 0xb8bfd0, trim: 0xc8403a, style: 'knot', ears: 'elephant', earIn: 0xf0c0c0, tail: 'cat', tailTip: 0x6a7080 } },
  deer: WILD.deer(0),
  mouse: { size: 0.55, tint: 0xffe2ea, look: { hair: 0xb8a89c, robe: 0xe8c8c0, trim: 0xb0607a, style: 'buns', ears: 'round', tail: 'cat', tailTip: 0xe8a8a8 } },
  rabbit: { size: 0.7, tint: 0xfff0f6, look: { hair: 0xf6f0ea, robe: 0xffdfe6, trim: 0xe0809a, eye: 0xa03a4a, style: 'tails', ears: 'rabbit', tail: 'puff', tailTip: 0xffffff } },
  crane: { size: 1.05, tint: 0xe8f6ff, look: { hair: 0x22222a, robe: 0xfcfcfa, trim: 0xc8302c, style: 'long', wings: 'bird', wing: 0xffffff, wingTip: 0x1c1c22, crest: 0xd8302c } },
  duck: { size: 0.7, tint: 0xffe0a0, look: { hair: 0x1f6a4a, robe: 0xe8a04a, trim: 0x7a3a6a, style: 'bob', wings: 'bird', wing: 0xe07a3a, wingTip: 0x2a5a9a, tail: 'bird', tailTip: 0xf4e6d0, lotus: true } },
  fox: { size: 0.95, tint: 0xd8e6ff, look: { hair: 0xf6f2ee, robe: 0xfdfaf6, trim: 0xc83a3a, eye: 0x9a5a1c, style: 'long', ears: 'fox', tail: 'bushy', tailTip: 0xe86a4a } },
  redPanda: { size: 0.82, tint: 0xffb48a, look: { hair: 0xb8522a, robe: 0xc8643a, trim: 0x3a2018, style: 'bob', ears: 'round', earIn: 0xfff2e0, tail: 'ring', tailTip: 0xf0c898 } },
};
const SKY: Record<SkyBeastId, Form> = {
  phoenix: { size: 6.4, tint: 0xffb45a, look: { hair: 0xb8281e, robe: 0xe8502e, trim: 0xf4c24a, style: 'long', wings: 'bird', wing: 0xf0702e, wingTip: 0xf4c24a, tail: 'phoenix', tailTip: 0xf4b03a, crest: 0xf4c24a } },
  garuda: { size: 7, tint: 0xffdf7a, look: { hair: 0xc8861e, robe: 0xf0b63a, trim: 0xc83a2a, style: 'knot', wings: 'bird', wing: 0xf6c84a, wingTip: 0xb8641e, tail: 'bird', tailTip: 0xb8641e, crest: 0xc83a2a } },
  qilin: { size: 6, tint: 0xffc080, look: { hair: 0xe0702a, robe: 0x2f9a86, trim: 0xf2c04a, style: 'tails', ears: 'deer', horns: 'qilin', tail: 'dragon', tailTip: 0xf08a3a } },
  pixiu: { size: 6, tint: 0xb8f6cc, look: { hair: 0x2f7a5a, robe: 0x5abf92, trim: 0xf4d06a, style: 'bob', ears: 'round', horns: 'dragon', wings: 'bird', wing: 0xbff0d0, wingTip: 0x3a9a70, tail: 'bushy', tailTip: 0xf4d06a } },
  cranes: { ...PAIR.crane, size: 4.6 },
};
const RIDE: Record<string, (a: number, b: number) => Form> = {
  deer: () => WILD.deer(0), crane: () => PAIR.crane,
  tiger: (a, b) => ({ size: 0.98, tint: 0xffcf90, look: { hair: a, robe: a, trim: 0xfff4e0, stripes: b, style: 'bob', ears: 'round', tail: 'cat', tailTip: b } }),
  dragon: (a, b) => ({ size: 1, tint: 0x9fe8f4, look: { hair: mix(a, 0x0a2030, 0.45), robe: a, trim: b, style: 'long', horns: 'dragon', tail: 'dragon', tailTip: b } }),
  phoenix: (a, b) => ({ size: 0.98, tint: mix(a, 0xffffff, 0.4), look: { ...SKY.phoenix.look, hair: mix(b, 0x1a0a0a, 0.3), robe: a, wing: mix(a, 0xffffff, 0.15), tailTip: b } }),
  qilin: (a, b) => ({ size: 0.98, tint: 0xa8f0dc, look: { ...SKY.qilin.look, robe: a, hair: b } }),
  horse: (a, b) => ({ size: 1.04, tint: mix(a, 0xffffff, 0.45), look: { hair: b, robe: a, trim: 0xd8a83a, style: 'knot', ears: 'horse', tail: 'horse', tailTip: b } }),
  ox: (a, b) => ({ size: 1.04, tint: 0xffe0b0, look: { hair: b, robe: a, trim: 0xf0e2c0, style: 'bob', ears: 'deer', horns: 'ox', tail: 'cat', tailTip: b } }),
  tortoise: (a, b) => ({ size: 0.92, tint: 0xa8f0c0, look: { hair: a, robe: mix(b, 0xffffff, 0.2), trim: 0xe0c46a, style: 'knot', shell: a } }),
};
/** a cat or puppy keeps its own coat: fur for hair, collar for the belt and hems */
const petForm = (d: Pick<PetDef, 'kind' | 'fur' | 'mark' | 'light' | 'collar' | 'iris' | 'ears' | 'tail' | 'size'>): Form => d.kind === 'rabbit' ? { ...PAIR.rabbit, look: { ...PAIR.rabbit.look, trim: d.collar } } : ({ size: 0.8 * Math.max(0.9, d.size ?? 1), tint: mix(d.collar, 0xfff0d0, 0.55),
  look: { hair: d.fur, robe: d.light && d.fur < 0x555555 ? mix(d.fur, 0x8a90b0, 0.35) : mix(d.fur, 0xffffff, 0.3), trim: d.collar, eye: d.iris, style: d.kind === 'cat' && d.tail === 'long' && d.mark ? 'tails' : 'bob', ears: d.ears === 'floppy' ? 'dog' : 'cat', tail: d.kind === 'cat' ? 'cat' : 'dog', tailTip: d.mark ?? d.light ?? d.fur } });
const DRAGON: Form = { size: 7, tint: 0xbfe2ff, look: { hair: 0x9fc8f4, robe: 0xf4f8ff, trim: 0x6ab0e8, eye: 0x3a86c8, style: 'long', horns: 'dragon', tail: 'dragon', tailTip: 0x8fd0ff } };

export interface SpiritHosts {
  fauna?: Fauna; pets: Pets; pals: Companions; sky: SkyBeasts; scene: THREE.Object3D;
  guests: { def: { id: string; sky?: number }; av: { root: THREE.Object3D; isFar: boolean; built: boolean; mount?: { g: THREE.Object3D }; ride?: { kind: string; tint: [number, number] } } }[];
  /** the many butterflies of the Field of Merit (engine/butterflies.ts) */
  swarm?: Record<string, (...a: any[]) => unknown>;
  /** the koi of the Lotus Pond (engine/lotuspond.ts) */
  pond?: Record<string, (...a: any[]) => unknown>;
  on: { guests: () => boolean; sky: () => boolean };
}
const seen = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const E = new THREE.Euler(0, 0, 0, 'YXZ'), yawOf = (q: THREE.Quaternion) => E.setFromQuaternion(q, 'YXZ').y;
const from = (o: THREE.Object3D, s: Spot, up = 0) => { o.getWorldPosition(s.p); s.p.y += up; s.yaw = yawOf(o.getWorldQuaternion(s.q)); };

/** every living animal of the temple, asked afresh now and then */
export function spiritSouls(h: SpiritHosts): (() => Soul[])[] {
  const once = (f: () => Soul[]) => { let r: Soul[] | null = null; return () => (r ??= f()); };
  const wild = once(() => (h.fauna?.animals ?? []).map((a, i): Soul => {
    const f = WILD[a.sp](a.tint?.getHex() ?? 0xffffff), air = a.sp === 'swallow', hover = a.sp === 'butterfly' || a.sp === 'dragonfly';
    return { id: `${a.sp}${i}`, ...f, range: air ? 46 : hover || f.size < 0.6 ? 17 : 27, mode: air ? 'fly' : hover ? 'hover' : a.sp === 'koi' ? 'float' : 'walk', colour: a.tint, shape: () => h.fauna!.meshes[a.k].geometry, hide: (on) => { a.away = on; },
      read: (s) => { if (!a.live) return false; s.p.copy(a.at); s.q.copy(a.rot); s.yaw = yawOf(s.q); s.scale = a.scale; return true; } };
  }));
  const pets = once(() => h.pets.list.map((p): Soul => ({ id: 'pet-' + p.def.id, ...petForm(p.def), range: 26, mode: 'walk', body: () => p.rig.root, read: (s) => { if (p.lod === 'hidden') return false; s.p.copy(p.pos); s.yaw = p.yaw; return true; } })));
  const pals = () => h.pals.each().map((p): Soul => ({ id: `pal-${p.owner}-${p.cid}`, ...petForm({ ...COATS[p.cid] }), range: 20, mode: 'walk', body: () => p.root, read: (s) => { if (!seen(p.root) || !p.root.parent) return false; s.p.copy(p.root.position); s.yaw = p.root.rotation.y; return true; } }));
  const sky = once(() => h.sky.list.map((n, i): Soul => ({ id: `sky-${n.id}${i}`, ...SKY[n.id], range: 150, mode: 'fly', body: () => n.root, hide: n.id === 'phoenix' ? (on) => { h.sky.tail.visible = !on; } : undefined, read: (s) => { if (!h.on.sky()) return false; from(n.root, s, -2); return true; } })));
  const story = once(() => { const out: Soul[] = [];
    h.scene.traverse((g) => { const two = g.userData.pair as THREE.Object3D[] | undefined, f = PAIR[g.userData.animal as string]; if (two && f) two.forEach((o, i) => out.push({ id: `${g.userData.animal}-${Math.round(g.position.x)}-${i}`, ...f, size: f.size * (i ? 0.92 : 1), range: 27, mode: f.look.lotus ? 'float' : 'walk', body: () => o, read: (s) => { if (!seen(o)) return false; from(o, s); return true; } })); });
    const d = h.scene.getObjectByName('dragon'), head = d?.userData.head as THREE.Object3D | undefined; if (d && head) out.push({ id: 'dragon', ...DRAGON, range: 95, mode: 'fly', body: () => d, read: (s) => { if (!seen(d)) return false; from(head, s, -2); return true; } });
    return out; });
  const rides = () => h.guests.filter((g) => g.av.built && g.av.mount && g.av.ride).map((g): Soul => ({ id: 'ride-' + g.def.id, ...RIDE[g.av.ride!.kind](...g.av.ride!.tint), range: 24, mode: 'beside', air: !!g.def.sky, body: () => g.av.mount!.g, read: (s) => { if (!h.on.guests() || g.av.isFar || !seen(g.av.root)) return false; from(g.av.root, s); return true; } }));
  const swarm = once(() => { const B = h.swarm; if (!B) return []; const o = B.origin() as THREE.Vector3;
    return (B.list() as Flutter[]).map((f): Soul => ({ id: `meadow${f.id}`, ...WILD.butterfly(f.colour.getHex()), range: 15, mode: 'hover', colour: f.colour, shape: () => B.geometry() as THREE.BufferGeometry, hide: (on) => { f.away = on; }, read: (s) => { s.p.copy(f.at).add(o); s.q.copy(f.rot); s.yaw = yawOf(s.q); s.scale = f.scale; return true; } })); });
  const pond = once(() => { const B = h.pond; if (!B?.koi) return []; const o = B.origin() as THREE.Vector3;
    return (B.koi() as PondKoi[]).map((f): Soul => ({ id: `pondkoi${f.id}`, ...WILD.koi(f.colour.getHex()), range: 22, mode: 'float', colour: f.colour, shape: () => B.koiShape() as THREE.BufferGeometry, hide: (on) => { f.away = on; }, read: (s) => { s.p.copy(f.at).add(o); s.q.copy(f.rot); s.yaw = f.yaw; s.scale = f.scale; return true; } })); });
  return [wild, pets, pals, sky, story, rides, swarm, pond];
}

const W = (en: string, zhs: string, zht: string, ms: string, ko: string, ja: string): Record<Lang, string> => ({ en, 'zh-Hans': zhs, 'zh-Hant': zht, ms, ko, ja });
/** what a little human says; plain kind words, no quotations */
const WORDS = [
  W('Hello! I was the little animal beside you.', '你好！我就是你身边的小动物呀。', '你好！我就是你身邊的小動物呀。', 'Helo! Sayalah haiwan kecil di sisi anda tadi.', '안녕! 아까 네 곁에 있던 작은 동물이 나야.', 'こんにちは！さっきそばにいた動物だよ。'),
  W('Thank you for walking gently near us.', '谢谢你轻轻地走过我们身边。', '謝謝你輕輕地走過我們身邊。', 'Terima kasih kerana berjalan perlahan dekat kami.', '우리 곁을 살며시 걸어 줘서 고마워.', 'そっと歩いてくれて、ありがとう。'),
  W('Every creature wants to be safe and happy, just like you.', '每个生命都想平安快乐，和你一样。', '每個生命都想平安快樂，和你一樣。', 'Setiap makhluk mahu selamat dan gembira, sama seperti anda.', '모든 생명은 너처럼 편안하고 행복하고 싶어 해.', 'どの命も、あなたと同じように安らかに楽しく生きたいんだよ。'),
  W('Shall we take one slow breath together?', '我们一起慢慢呼吸一次，好吗？', '我們一起慢慢呼吸一次，好嗎？', 'Mari kita tarik satu nafas perlahan bersama-sama?', '우리 함께 천천히 숨 한 번 쉬어 볼까?', 'いっしょに、ゆっくり一回、息をしようか。'),
  W('I like it here. The bell sounds like rain on leaves.', '我喜欢这里，钟声像雨落在叶子上。', '我喜歡這裡，鐘聲像雨落在葉子上。', 'Saya suka di sini. Bunyi loceng seperti hujan di atas daun.', '난 여기가 좋아. 종소리가 잎에 떨어지는 빗소리 같아.', 'ここが好き。鐘の音は葉っぱに落ちる雨みたい。'),
  W('Soon I will be an animal again. Be kind to me then, too!', '我很快会变回小动物，到时也请对我好哦！', '我很快會變回小動物，到時也請對我好哦！', 'Sebentar lagi saya jadi haiwan semula. Berbuat baiklah kepada saya juga!', '곧 다시 동물로 돌아가. 그때도 다정하게 대해 줘!', 'もうすぐ動物に戻るよ。そのときも、やさしくしてね！'),
  W('You look kind. May your day be light.', '你看起来很善良，愿你今天轻松自在。', '你看起來很善良，願你今天輕鬆自在。', 'Anda kelihatan baik hati. Semoga hari anda ringan.', '너는 다정해 보여. 오늘 하루가 가볍기를.', 'やさしそうな人だね。今日が軽やかな日でありますように。'),
  W('We look different, but we share the same garden.', '我们样子不同，却住在同一座花园里。', '我們樣子不同，卻住在同一座花園裡。', 'Rupa kita berbeza, tetapi kita berkongsi taman yang sama.', '모습은 달라도 우리는 같은 정원에 살아.', '姿はちがっても、同じ庭で生きているんだね。'),
];
export const spiritWords = (n: number, lang: Lang) => WORDS[n % WORDS.length][lang];
export const SPIRIT_UI = {
  set: W('Animals sometimes become little humans', '动物会不时化身小人儿', '動物會不時化身小人兒', 'Haiwan sekali-sekala menjelma manusia kecil', '동물이 가끔 꼬마 사람으로 변신', '動物がときどき小さな人に変身'),
  call: W('Call the animal spirits', '召唤动物精灵', '召喚動物精靈', 'Panggil roh haiwan', '동물 정령 부르기', '動物の精を呼ぶ'),
  come: W('The animals near you are turning into spirits of light…', '你身边的动物正化作光之精灵……', '你身邊的動物正化作光之精靈……', 'Haiwan berdekatan anda sedang bertukar menjadi roh cahaya…', '가까운 동물들이 빛의 정령으로 변하고 있어요…', '近くの動物たちが光の精に変わっていきます……'),
  none: W('No animals are near. Try the pond, the gardens or the courtyard.', '附近没有动物，去池塘、花园或庭院看看吧。', '附近沒有動物，去池塘、花園或庭院看看吧。', 'Tiada haiwan berdekatan. Cuba kolam, taman atau halaman.', '가까이에 동물이 없어요. 연못이나 정원, 마당으로 가 보세요.', '近くに動物がいません。池や庭、中庭へ行ってみてください。'),
};
