import { t } from '../../engine/i18n';
import { L } from '../../engine/i18n';
import type { ZoneDef } from '../../engine/types';
import { THE034 } from '../../temples/the034/config';
import { CARE, FEEL, GUIDE_WORDS, HOW_RULES, NEXT, PLACE_ALIASES, TEACHING, TOPICS, TOPIC_INFO, TOPIC_RULES, type Topic } from '../../temples/the034/home/guide';
import { register } from './words';

// Task 6: the virtual guest master's answers. Pure rules over prepared words, shared by the 3D temple and the 2D tour.

register(GUIDE_WORDS);

export type GuideDo = 'go' | 'meditate' | 'scripture' | 'topic' | 'topics' | 'around';
export interface GuideAnswer { kind: string; text: string; source?: string; buttons: { do: GuideDo; arg?: string; label: string }[] }

const DONT_LIST = new Set(['greet', 'passport', 'legend', 'more', 'palms']);
export function placeText(z: ZoneDef) {
  const key = 'gd.p.' + z.id, line = t(key);
  if (line !== key) return line;
  const acts = z.actions.filter((a) => !DONT_LIST.has(a)).slice(0, 3).map((a) => t('action.' + a));
  return acts.length ? t('gd.canDo', { zone: L(z.name), list: acts.join(' · ') }) : L(z.name);
}
export function findPlace(q: string): ZoneDef | null {
  const s = q.toLowerCase();
  // the longest full name that appears wins, so "Medicine Buddha Hall" is not taken for another hall
  const named = THE034.zones.flatMap((z) => Object.values(z.name).filter((n): n is string => typeof n === 'string' && n.length > 1 && s.includes(n.toLowerCase().replace(/^the /, ''))).map((n) => ({ z, n: n.length }))).sort((a, b) => b.n - a.n)[0];
  if (named) return named.z;
  const id = Object.keys(PLACE_ALIASES).find((k) => PLACE_ALIASES[k].test(q));
  return THE034.zones.find((z) => z.id === id) ?? null;
}
const go = (id: string, label = t('gd.go')) => ({ do: 'go' as const, arg: id, label });
export function topicAnswer(k: Topic): GuideAnswer {
  const i = TOPIC_INFO[k];
  return { kind: 'topic:' + k, text: t('gd.x.' + k), source: i.source, buttons: i.scripture ? [{ do: 'scripture', arg: i.scripture, label: t('gd.read') }] : [] };
}
const place = (z: ZoneDef): GuideAnswer => ({ kind: 'place:' + z.id, text: placeText(z), buttons: [go(z.id)] });
const WHERE = /where|find|take me|go to|哪里|哪裡|哪儿|哪兒|怎么去|怎麼去|带我去|帶我去|di ?mana|bawa saya|어디|데려|どこ|連れて/i;

export function answer(question: string): GuideAnswer {
  const q = question.normalize('NFKC').replace(/[’‘]/g, "'").trim().slice(0, 300);
  const care = CARE.find(([, r]) => r.test(q))?.[0];
  if (care) return { kind: care, text: t('gd.a.' + care), buttons: care === 'predict' ? [{ do: 'meditate', arg: '3', label: t('gd.med3') }] : [] };
  const z = findPlace(q);
  if (z && WHERE.test(q)) return place(z);
  const feel = FEEL.find(([, r]) => r.test(q))?.[0];
  if (feel) return { kind: 'feel:' + feel, text: t('gd.a.' + feel), buttons: feel === 'miss' ? [go('memorial')] : feel === 'happy' ? [go('lanterns')] : [{ do: 'meditate', arg: '3', label: t('gd.med3') }, feel === 'sad' ? go('reflection') : go('bamboo', t('gd.bamboo'))] };
  const topic = TOPIC_RULES.find(([, r]) => r.test(q))?.[0];
  if (topic) return topicAnswer(topic);
  const how = HOW_RULES.find(([, r]) => r.test(q))?.[0];
  if (how) return { kind: 'how:' + how, text: t('ask.a' + how), buttons: how === 4 ? [{ do: 'meditate', arg: '3', label: t('gd.med3') }] : how === 5 ? [go('mainHall')] : [] };
  if (z) return place(z);
  if (NEXT.test(q)) return { kind: 'around', text: t('gd.welcome'), buttons: [{ do: 'around', label: t('gd.show') }] };
  if (TEACHING.test(q)) return { kind: 'topics', text: t('gd.topics'), buttons: TOPICS.map((k) => ({ do: 'topic' as const, arg: k, label: t('gd.t.' + k) })) };
  return { kind: 'none', text: t('gd.a.none'), buttons: [{ do: 'topics', label: t('gd.culture') }, { do: 'around', label: t('gd.show') }] };
}
