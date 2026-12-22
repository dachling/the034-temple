// MP-06: private / family / quiet rooms, and mute / block for visitors.
// Mute and block live only on this device: nothing is sent to the server, so nobody
// (not even the server) knows who muted or blocked whom.
import * as THREE from 'three';
import type { Lang } from '../engine/types';
import type { PeerState, RoomHere } from '../engine/net';
import { blocked } from './community';

const MUTE_KEY = 't034.muted';

/** A private room's id is its invite code: 12 base64url characters made by the server. */
export const ROOM_CODE_RE = /^[A-Za-z0-9_-]{12}$/;

/** The room asked for by an invite link: a private code, or a public room number. */
export function inviteFromUrl(search: string): string | undefined {
  const r = new URLSearchParams(search).get('room') ?? '';
  if (ROOM_CODE_RE.test(r)) return r;
  return r.replace(/\D/g, '').slice(0, 3) || undefined;
}

/** The key a visitor is muted or blocked by: their public pseudonym (shared with their board offerings), else their name. */
export const peerKey = (s: PeerState) => s.au || 'peer:' + s.name;
/** Blocked by pseudonym, or by name (blocks made before pseudonyms existed). */
export const isBlocked = (s: PeerState, list = blocked()) => (!!s.au && list.includes(s.au)) || list.includes('peer:' + s.name);

export function muted(): string[] { try { return JSON.parse(localStorage.getItem(MUTE_KEY) ?? '[]'); } catch { return []; } }
export const isMuted = (s: PeerState, list = muted()) => list.includes(peerKey(s)) || list.includes('peer:' + s.name);
export function toggleMute(s: PeerState) {
  const k = peerKey(s); const l = muted();
  const next = isMuted(s, l) ? l.filter((x) => x !== k && x !== 'peer:' + s.name) : [...l, k].slice(-500);
  try { localStorage.setItem(MUTE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  return !isMuted(s, l);
}

export const isPrivate = (h: RoomHere | null | undefined) => !!h && h.kind !== 'public';

/** Show an avatar faintly (quiet rooms). Its materials are cloned once, so shared materials stay solid for others. */
export function setFaint(root: THREE.Object3D, on: boolean) {
  if (!!root.userData.faint === on) return;
  root.userData.faint = on;
  const fade = (m: THREE.Material) => { const c = m.clone(); c.transparent = true; c.opacity = m.opacity * 0.3; c.depthWrite = false; return c; };
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (on && !mesh.userData.solid) {
      mesh.userData.solid = mesh.material;
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(fade) : fade(mesh.material);
    } else if (!on && mesh.userData.solid) {
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m.dispose());
      mesh.material = mesh.userData.solid; delete mesh.userData.solid;
    }
  });
}

const en = {
  'rooms.private': 'Private rooms',
  'rooms.privateNote': 'Make an unlisted room for family or friends. Only people with its link can come in (up to {cap}).',
  'rooms.make.family': '👪 Family room', 'rooms.make.private': '🔒 Private room', 'rooms.make.quiet': '🤫 Quiet room',
  'rooms.quietNote': 'A quiet room mutes other visitors’ greetings and sounds and shows them faintly, for meditation.',
  'rooms.kind.family': 'Family room', 'rooms.kind.private': 'Private room', 'rooms.kind.quiet': 'Quiet room',
  'rooms.made': 'Your {kind} is ready',
  'rooms.madeNote': 'Share this link only with the people you want here. The room is not listed anywhere and closes a day after everyone leaves.',
  'rooms.code': 'Room code', 'rooms.copy': 'Copy link', 'rooms.leave': 'Back to the public rooms',
  'rooms.invalid': 'That room link is not valid or has expired, so you are in a public room.',
  'rooms.full': 'That room is full.',
  'rooms.rate': 'You have made several rooms just now. Please wait a little.',
  'rooms.quietOn': 'Quiet room: other visitors are shown faintly; their greetings and sounds are muted.',
  'mod.mute': 'Mute', 'mod.unmute': 'Unmute',
  'mod.mutedPeer': 'Muted on this device: you will not see or hear this visitor’s greetings.',
  'mod.blockedPeer': 'Blocked on this device: this visitor, their greetings and their offerings are hidden.',
  'mod.peerNote': 'Mute and block stay on this device. Nobody is told.',
};
type Dict = typeof en;
const zhHans: Dict = {
  'rooms.private': '私人房间',
  'rooms.privateNote': '为家人或朋友开一个不公开的房间，只有持链接的人才能进入（最多 {cap} 人）。',
  'rooms.make.family': '👪 家庭房间', 'rooms.make.private': '🔒 私人房间', 'rooms.make.quiet': '🤫 静修房间',
  'rooms.quietNote': '静修房间会静音其他访客的问候与声响，并让他们淡淡显示，便于打坐。',
  'rooms.kind.family': '家庭房间', 'rooms.kind.private': '私人房间', 'rooms.kind.quiet': '静修房间',
  'rooms.made': '你的{kind}已准备好',
  'rooms.madeNote': '请只把链接分享给你想邀请的人。此房间不会公开列出，所有人离开一天后自动关闭。',
  'rooms.code': '房间代码', 'rooms.copy': '复制链接', 'rooms.leave': '回到公共房间',
  'rooms.invalid': '这个房间链接无效或已过期，你已进入公共房间。',
  'rooms.full': '该房间已满。',
  'rooms.rate': '你刚刚已开了好几个房间，请稍候再试。',
  'rooms.quietOn': '静修房间：其他访客淡淡显示，他们的问候与声响已静音。',
  'mod.mute': '静音', 'mod.unmute': '取消静音',
  'mod.mutedPeer': '已在本设备静音：你不会再看到或听到此访客的问候。',
  'mod.blockedPeer': '已在本设备屏蔽：此访客、其问候与供奉都将隐藏。',
  'mod.peerNote': '静音与屏蔽只保存在本设备，不会通知任何人。',
};
const zhHant: Dict = {
  'rooms.private': '私人房間',
  'rooms.privateNote': '為家人或朋友開一個不公開的房間，只有持連結的人才能進入（最多 {cap} 人）。',
  'rooms.make.family': '👪 家庭房間', 'rooms.make.private': '🔒 私人房間', 'rooms.make.quiet': '🤫 靜修房間',
  'rooms.quietNote': '靜修房間會靜音其他訪客的問候與聲響，並讓他們淡淡顯示，便於打坐。',
  'rooms.kind.family': '家庭房間', 'rooms.kind.private': '私人房間', 'rooms.kind.quiet': '靜修房間',
  'rooms.made': '你的{kind}已準備好',
  'rooms.madeNote': '請只把連結分享給你想邀請的人。此房間不會公開列出，所有人離開一天後自動關閉。',
  'rooms.code': '房間代碼', 'rooms.copy': '複製連結', 'rooms.leave': '回到公共房間',
  'rooms.invalid': '這個房間連結無效或已過期，你已進入公共房間。',
  'rooms.full': '該房間已滿。',
  'rooms.rate': '你剛剛已開了好幾個房間，請稍候再試。',
  'rooms.quietOn': '靜修房間：其他訪客淡淡顯示，他們的問候與聲響已靜音。',
  'mod.mute': '靜音', 'mod.unmute': '取消靜音',
  'mod.mutedPeer': '已在本裝置靜音：你不會再看到或聽到此訪客的問候。',
  'mod.blockedPeer': '已在本裝置封鎖：此訪客、其問候與供奉都將隱藏。',
  'mod.peerNote': '靜音與封鎖只保存在本裝置，不會通知任何人。',
};
const ms: Dict = {
  'rooms.private': 'Bilik peribadi',
  'rooms.privateNote': 'Buka bilik tidak tersenarai untuk keluarga atau rakan. Hanya mereka yang ada pautannya boleh masuk (sehingga {cap} orang).',
  'rooms.make.family': '👪 Bilik keluarga', 'rooms.make.private': '🔒 Bilik peribadi', 'rooms.make.quiet': '🤫 Bilik senyap',
  'rooms.quietNote': 'Bilik senyap meredamkan ucapan dan bunyi pengunjung lain serta memaparkan mereka secara samar, untuk bermeditasi.',
  'rooms.kind.family': 'Bilik keluarga', 'rooms.kind.private': 'Bilik peribadi', 'rooms.kind.quiet': 'Bilik senyap',
  'rooms.made': '{kind} anda sudah sedia',
  'rooms.madeNote': 'Kongsi pautan ini hanya dengan orang yang anda mahu jemput. Bilik ini tidak disenaraikan dan ditutup sehari selepas semua orang keluar.',
  'rooms.code': 'Kod bilik', 'rooms.copy': 'Salin pautan', 'rooms.leave': 'Kembali ke bilik awam',
  'rooms.invalid': 'Pautan bilik itu tidak sah atau sudah tamat, jadi anda berada di bilik awam.',
  'rooms.full': 'Bilik itu sudah penuh.',
  'rooms.rate': 'Anda baru sahaja membuka beberapa bilik. Sila tunggu sebentar.',
  'rooms.quietOn': 'Bilik senyap: pengunjung lain dipaparkan secara samar; ucapan dan bunyi mereka diredamkan.',
  'mod.mute': 'Senyapkan', 'mod.unmute': 'Nyahsenyap',
  'mod.mutedPeer': 'Disenyapkan pada peranti ini: anda tidak akan melihat atau mendengar ucapan pengunjung ini.',
  'mod.blockedPeer': 'Disekat pada peranti ini: pengunjung ini, ucapan dan persembahannya disembunyikan.',
  'mod.peerNote': 'Senyap dan sekat hanya disimpan pada peranti ini. Tiada sesiapa diberitahu.',
};
const ko: Dict = {
  'rooms.private': '비공개 방',
  'rooms.privateNote': '가족이나 친구를 위한 비공개 방을 만들어요. 링크가 있는 사람만 들어올 수 있어요 (최대 {cap}명).',
  'rooms.make.family': '👪 가족 방', 'rooms.make.private': '🔒 비공개 방', 'rooms.make.quiet': '🤫 고요한 방',
  'rooms.quietNote': '고요한 방에서는 다른 방문객의 인사와 소리가 꺼지고 흐릿하게 보여, 명상에 집중할 수 있어요.',
  'rooms.kind.family': '가족 방', 'rooms.kind.private': '비공개 방', 'rooms.kind.quiet': '고요한 방',
  'rooms.made': '{kind}이 준비되었어요',
  'rooms.madeNote': '초대하고 싶은 사람에게만 이 링크를 보내세요. 방은 어디에도 공개되지 않으며 모두 떠난 뒤 하루가 지나면 닫혀요.',
  'rooms.code': '방 코드', 'rooms.copy': '링크 복사', 'rooms.leave': '공개 방으로 돌아가기',
  'rooms.invalid': '방 링크가 올바르지 않거나 만료되어 공개 방으로 들어왔어요.',
  'rooms.full': '방이 가득 찼어요.',
  'rooms.rate': '방금 여러 개의 방을 만들었어요. 잠시 후 다시 시도해 주세요.',
  'rooms.quietOn': '고요한 방: 다른 방문객은 흐릿하게 보이고 인사와 소리는 꺼져 있어요.',
  'mod.mute': '음소거', 'mod.unmute': '음소거 해제',
  'mod.mutedPeer': '이 기기에서 음소거됨: 이 방문객의 인사가 보이거나 들리지 않아요.',
  'mod.blockedPeer': '이 기기에서 차단됨: 이 방문객과 인사, 공양이 숨겨져요.',
  'mod.peerNote': '음소거와 차단은 이 기기에만 저장되며 누구에게도 알리지 않아요.',
};
const ja: Dict = {
  'rooms.private': 'プライベートルーム',
  'rooms.privateNote': '家族や友だちのための非公開ルームを作れます。リンクを知っている人だけが入れます（最大 {cap} 人）。',
  'rooms.make.family': '👪 家族ルーム', 'rooms.make.private': '🔒 プライベートルーム', 'rooms.make.quiet': '🤫 静かなルーム',
  'rooms.quietNote': '静かなルームでは、ほかの参拝者のあいさつや音を消し、姿を淡く表示します。瞑想に向いています。',
  'rooms.kind.family': '家族ルーム', 'rooms.kind.private': 'プライベートルーム', 'rooms.kind.quiet': '静かなルーム',
  'rooms.made': '{kind}の準備ができました',
  'rooms.madeNote': '招きたい人にだけこのリンクを送ってください。ルームはどこにも表示されず、全員が退出してから一日で閉じます。',
  'rooms.code': 'ルームコード', 'rooms.copy': 'リンクをコピー', 'rooms.leave': '公開ルームに戻る',
  'rooms.invalid': 'ルームのリンクが無効か期限切れのため、公開ルームに入りました。',
  'rooms.full': 'そのルームは満員です。',
  'rooms.rate': '短い間にいくつもルームを作りました。少し待ってからお試しください。',
  'rooms.quietOn': '静かなルーム：ほかの参拝者は淡く表示され、あいさつや音は消えています。',
  'mod.mute': 'ミュート', 'mod.unmute': 'ミュート解除',
  'mod.mutedPeer': 'この端末でミュートしました：この参拝者のあいさつは表示も再生もされません。',
  'mod.blockedPeer': 'この端末でブロックしました：この参拝者とそのあいさつ、お供えは表示されません。',
  'mod.peerNote': 'ミュートとブロックはこの端末にだけ保存され、誰にも通知されません。',
};

export const ROOMS_DICTS: Record<Lang, Record<string, string>> = { en, 'zh-Hans': zhHans, 'zh-Hant': zhHant, ms, ko, ja };
