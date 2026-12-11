// Where to improve: turns the answer counts into a list of weak topics.
import { statsOf } from '../lib/progress.js'
import { TABLES } from '../data/facts.js'

export const GEN_NAMES = {
  pct: ['Percentage', 'சதவீதம்'], pchg: ['Percentage change', 'சதவீத மாற்றம்'], profit: ['Profit and loss', 'இலாப நட்டம்'],
  si: ['Simple interest', 'தனிவட்டி'], avg: ['Averages', 'சராசரி'], ratio: ['Ratio', 'விகிதம்'], work: ['Time and work', 'காலமும் வேலையும்'],
  speed: ['Speed and distance', 'வேகமும் தூரமும்'], lcm: ['LCM', 'மீ.சி.ம'], ages: ['Ages', 'வயதுக் கணக்குகள்'],
  series: ['Number series', 'எண் தொடர்கள்'], code: ['Coding', 'குறியீடு'], dir: ['Directions', 'திசைகள்'], di: ['Data interpretation', 'தரவு விளக்கம்'],
}

// key is a table id, or "csat:<type>", or "pyq"
export function topicName(key) {
  if (key === 'pyq') return ['Previous year paper', 'முந்தைய ஆண்டு வினாத்தாள்']
  if (key.startsWith('csat:')) { const g = GEN_NAMES[key.slice(5)]; return g ? ['CSAT: ' + g[0], 'CSAT: ' + g[1]] : ['CSAT', 'CSAT'] }
  const t = TABLES.find((x) => x.id === key)
  return t ? t.name : [key, key]
}

// every topic with at least `min` answers, weakest first
export function topicScores(s, min = 4) {
  const st = statsOf(s)
  return Object.keys(st)
    .filter((k) => k.startsWith('#') && st[k].a >= min)
    .map((k) => ({ key: k.slice(1), name: topicName(k.slice(1)), a: st[k].a, c: st[k].c, pct: Math.round((100 * st[k].c) / st[k].a) }))
    .sort((x, y) => x.pct - y.pct || y.a - x.a)
}

// topics below 80%
export const weakTopics = (s) => topicScores(s).filter((x) => x.pct < 80)
