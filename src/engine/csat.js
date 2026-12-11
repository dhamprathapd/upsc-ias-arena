// CSAT question generators. Each call with a seeded rng returns one fresh question
// with a step-by-step explanation in English and Tamil.
import { ri, pick, shuffle } from './rng.js'

function numOptions(r, ans, deltas) {
  const set = new Set([ans])
  for (const d of shuffle(r, deltas)) {
    if (set.size >= 4) break
    if (ans + d > 0) set.add(ans + d)
  }
  let k = 1
  while (set.size < 4) set.add(ans + 3 * k++ + 1)
  const arr = shuffle(r, [...set])
  return { options: arr.map((x) => ({ en: String(x), ta: String(x) })), answer: arr.indexOf(ans) }
}

export const GENS = {
  pct: (r) => {
    const p = pick(r, [5, 10, 15, 20, 25, 30, 40, 50, 60, 75]), n = 20 * ri(r, 2, 40), a = (p * n) / 100
    return { q: [`What is ${p}% of ${n}?`, `${n}-இன் ${p}% எவ்வளவு?`], ans: a, d: [5, -5, 10, -10, 2, 20],
      ex: [`${p}% means ${p} out of every 100.\n${n} × ${p} ÷ 100 = ${a}.`, `${p}% என்றால் ஒவ்வொரு 100-க்கும் ${p}.\n${n} × ${p} ÷ 100 = ${a}.`] }
  },
  pchg: (r) => {
    const b = 20 * ri(r, 2, 30), p = pick(r, [5, 10, 15, 20, 25, 30, 40, 50]), n = b + (b * p) / 100
    return { q: [`The price of an item rises from ₹${b} to ₹${n}. What is the percentage increase?`, `ஒரு பொருளின் விலை ₹${b}-லிருந்து ₹${n} ஆக உயர்கிறது. உயர்வு சதவீதம் எவ்வளவு?`], ans: p, d: [5, -5, 10, -10, 15, 2],
      ex: [`Increase = ${n} − ${b} = ${n - b}.\nPercentage = ${n - b} ÷ ${b} × 100 = ${p}%.`, `உயர்வு = ${n} − ${b} = ${n - b}.\nசதவீதம் = ${n - b} ÷ ${b} × 100 = ${p}%.`] }
  },
  profit: (r) => {
    const cp = 50 * ri(r, 2, 40), p = pick(r, [10, 20, 30, 40, 50]), sp = cp + (cp * p) / 100
    return { q: [`A trader buys an article for ₹${cp} and sells it for ₹${sp}. What is the profit percentage?`, `ஒரு வணிகர் ஒரு பொருளை ₹${cp}-க்கு வாங்கி ₹${sp}-க்கு விற்கிறார். இலாப சதவீதம் எவ்வளவு?`], ans: p, d: [5, -5, 10, -10, 15, 25],
      ex: [`Profit = ${sp} − ${cp} = ${sp - cp}.\nProfit % = ${sp - cp} ÷ ${cp} (cost price) × 100 = ${p}%.`, `இலாபம் = ${sp} − ${cp} = ${sp - cp}.\nஇலாப % = ${sp - cp} ÷ ${cp} (அடக்க விலை) × 100 = ${p}%.`] }
  },
  si: (r) => {
    const P = 1000 * ri(r, 1, 20), R = ri(r, 4, 12), T = ri(r, 2, 5), a = (P * R * T) / 100
    return { q: [`Find the simple interest on ₹${P} at ${R}% per year for ${T} years.`, `₹${P}-க்கு ஆண்டுக்கு ${R}% வீதம் ${T} ஆண்டுகளுக்கான தனிவட்டியைக் காண்க.`], ans: a, d: [100, -100, 200, -200, 500, 50],
      ex: [`Simple interest = P × R × T ÷ 100.\n= ${P} × ${R} × ${T} ÷ 100 = ₹${a}.`, `தனிவட்டி = அசல் × வீதம் × காலம் ÷ 100.\n= ${P} × ${R} × ${T} ÷ 100 = ₹${a}.`] }
  },
  avg: (r) => {
    const m = ri(r, 20, 80), o = [ri(r, -4, 4), ri(r, -4, 4), ri(r, -4, 4), ri(r, -4, 4)]
    o.push(-o.reduce((x, y) => x + y, 0))
    const v = o.map((x) => m + x), s = m * 5
    return { q: [`What is the average of ${v.join(', ')}?`, `${v.join(', ')} ஆகியவற்றின் சராசரி எவ்வளவு?`], ans: m, d: [1, -1, 2, -2, 5, -5],
      ex: [`Add all the numbers: ${v.join(' + ')} = ${s}.\nDivide by how many there are: ${s} ÷ 5 = ${m}.`, `எல்லா எண்களையும் கூட்டவும்: ${v.join(' + ')} = ${s}.\nஎண்களின் எண்ணிக்கையால் வகுக்கவும்: ${s} ÷ 5 = ${m}.`] }
  },
  ratio: (r) => {
    const [a, b] = pick(r, [[2, 3], [3, 5], [1, 4], [3, 4], [2, 5], [5, 7]]), u = 100 * ri(r, 1, 20), t = (a + b) * u, ans = b * u
    return { q: [`₹${t} is divided between A and B in the ratio ${a}:${b}. How much does B get?`, `₹${t}, A மற்றும் B இடையே ${a}:${b} என்ற விகிதத்தில் பிரிக்கப்படுகிறது. B-க்குக் கிடைப்பது எவ்வளவு?`], ans, d: [u, -u, 2 * u, a * u - ans, 50, -50].filter((x) => x !== 0),
      ex: [`Total parts = ${a} + ${b} = ${a + b}.\nOne part = ${t} ÷ ${a + b} = ${u}.\nB gets ${b} parts = ${b} × ${u} = ₹${ans}.`, `மொத்தப் பங்குகள் = ${a} + ${b} = ${a + b}.\nஒரு பங்கு = ${t} ÷ ${a + b} = ${u}.\nB-க்கு ${b} பங்குகள் = ${b} × ${u} = ₹${ans}.`] }
  },
  work: (r) => {
    const [a, b, c] = pick(r, [[10, 15, 6], [12, 24, 8], [20, 30, 12], [6, 12, 4], [15, 30, 10], [12, 36, 9], [10, 40, 8], [30, 60, 20]])
    return { q: [`A can finish a job in ${a} days and B in ${b} days. Working together, in how many days will they finish it?`, `A ஒரு வேலையை ${a} நாட்களிலும், B ${b} நாட்களிலும் முடிப்பர். இருவரும் சேர்ந்து எத்தனை நாட்களில் முடிப்பர்?`], ans: c, d: [1, -1, 2, -2, 3, 5],
      ex: [`In one day A does 1/${a} of the job and B does 1/${b}.\nTogether in one day: 1/${a} + 1/${b} = 1/${c}.\nSo the whole job takes ${c} days.`, `ஒரு நாளில் A வேலையின் 1/${a} பங்கும், B 1/${b} பங்கும் செய்வர்.\nஇருவரும் சேர்ந்து ஒரு நாளில்: 1/${a} + 1/${b} = 1/${c}.\nஎனவே முழு வேலைக்கு ${c} நாட்கள்.`] }
  },
  speed: (r) => {
    const s = 5 * ri(r, 6, 18), t = ri(r, 2, 6), d = s * t
    return { q: [`A train covers ${d} km in ${t} hours. What is its speed in km/h?`, `ஒரு ரயில் ${d} கி.மீ தூரத்தை ${t} மணி நேரத்தில் கடக்கிறது. அதன் வேகம் (கி.மீ/மணி) எவ்வளவு?`], ans: s, d: [5, -5, 10, -10, 15, 20],
      ex: [`Speed = distance ÷ time.\n= ${d} ÷ ${t} = ${s} km/h.`, `வேகம் = தூரம் ÷ நேரம்.\n= ${d} ÷ ${t} = ${s} கி.மீ/மணி.`] }
  },
  lcm: (r) => {
    const g = pick(r, [2, 3, 4, 5, 6]), [m, n] = pick(r, [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [2, 7], [3, 7]]), a = g * m, b = g * n, l = g * m * n
    return { q: [`What is the LCM of ${a} and ${b}?`, `${a} மற்றும் ${b}-இன் மீ.சி.ம (LCM) எவ்வளவு?`], ans: l, d: [g, -g, a, b, a * b - l, 2 * g].filter((x) => x !== 0),
      ex: [`${a} = ${g} × ${m} and ${b} = ${g} × ${n}.\nTake the common part once and the rest: ${g} × ${m} × ${n} = ${l}.`, `${a} = ${g} × ${m}, ${b} = ${g} × ${n}.\nபொதுவான பகுதியை ஒருமுறையும் மற்றவற்றையும் பெருக்கவும்: ${g} × ${m} × ${n} = ${l}.`] }
  },
  ages: (r) => {
    const k = pick(r, [3, 4, 5]), s = ri(r, 6, 12), f = k * s, sum = f + s
    return { q: [`A father is ${k} times as old as his son. The sum of their ages is ${sum} years. How old is the son?`, `ஒரு தந்தையின் வயது மகனின் வயதைப் போல ${k} மடங்கு. இருவரின் வயதுகளின் கூடுதல் ${sum}. மகனின் வயது என்ன?`], ans: s, d: [1, -1, 2, -2, 3, 4],
      ex: [`Let the son's age be 1 part. Then the father is ${k} parts.\nTotal = ${k + 1} parts = ${sum}.\nOne part = ${sum} ÷ ${k + 1} = ${s} years.`, `மகனின் வயதை 1 பங்கு என்க. தந்தையின் வயது ${k} பங்குகள்.\nமொத்தம் = ${k + 1} பங்குகள் = ${sum}.\nஒரு பங்கு = ${sum} ÷ ${k + 1} = ${s} வயது.`] }
  },
  series: (r) => {
    const kind = ri(r, 0, 2)
    if (kind === 0) {
      const a = ri(r, 2, 20), d = ri(r, 3, 12), t = [0, 1, 2, 3, 4].map((i) => a + i * d), n = a + 5 * d
      return { q: [`Find the next number: ${t.join(', ')}, ?`, `அடுத்த எண்ணைக் காண்க: ${t.join(', ')}, ?`], ans: n, d: [1, -1, d, -d, 2, 3],
        ex: [`Each number is ${d} more than the one before.\n${t[4]} + ${d} = ${n}.`, `ஒவ்வொரு எண்ணும் முந்தைய எண்ணை விட ${d} அதிகம்.\n${t[4]} + ${d} = ${n}.`] }
    }
    if (kind === 1) {
      const s = ri(r, 2, 9), t = [0, 1, 2, 3, 4].map((i) => (s + i) ** 2), n = (s + 5) ** 2
      return { q: [`Find the next number: ${t.join(', ')}, ?`, `அடுத்த எண்ணைக் காண்க: ${t.join(', ')}, ?`], ans: n, d: [1, -1, 2, -4, 5, 10],
        ex: [`These are squares: ${s}², ${s + 1}², ${s + 2}², ${s + 3}², ${s + 4}².\nNext is ${s + 5}² = ${n}.`, `இவை வர்க்க எண்கள்: ${s}², ${s + 1}², ${s + 2}², ${s + 3}², ${s + 4}².\nஅடுத்தது ${s + 5}² = ${n}.`] }
    }
    const a = ri(r, 1, 5), m = pick(r, [2, 3]), t = [0, 1, 2, 3].map((i) => a * m ** i), n = a * m ** 4
    return { q: [`Find the next number: ${t.join(', ')}, ?`, `அடுத்த எண்ணைக் காண்க: ${t.join(', ')}, ?`], ans: n, d: [a, -a, t[3], m, 2 * a, 6],
      ex: [`Each number is ${m} times the one before.\n${t[3]} × ${m} = ${n}.`, `ஒவ்வொரு எண்ணும் முந்தைய எண்ணின் ${m} மடங்கு.\n${t[3]} × ${m} = ${n}.`] }
  },
  code: (r) => {
    const w = pick(r, ['DELHI', 'INDIA', 'RIVER', 'TIGER', 'LOTUS', 'CHOLA', 'VOTER']), n = ri(r, 1, 3)
    const sh = (k) => [...w].map((c) => String.fromCharCode(((c.charCodeAt(0) - 65 + k + 26) % 26) + 65)).join('')
    const right = sh(n), arr = shuffle(r, [right, sh(n + 1), sh(n + 2), sh(-1)])
    return { q: [`In a code, each letter is replaced by the letter ${n} place(s) after it in the alphabet. How is ${w} written?`, `ஒரு குறியீட்டில் ஒவ்வொரு எழுத்தும் ஆங்கில அகரவரிசையில் அதற்கு ${n} இடம் பின்னுள்ள எழுத்தால் மாற்றப்படுகிறது. ${w} எவ்வாறு எழுதப்படும்?`],
      options: arr.map((x) => ({ en: x, ta: x })), answer: arr.indexOf(right),
      ex: [`Move every letter ${n} step(s) forward: ${[...w].map((c, i) => `${c}→${right[i]}`).join(', ')}.\nAnswer: ${right}.`, `ஒவ்வொரு எழுத்தையும் ${n} படி முன்னே நகர்த்தவும்: ${[...w].map((c, i) => `${c}→${right[i]}`).join(', ')}.\nவிடை: ${right}.`] }
  },
  dir: (r) => {
    const [a, b, c] = pick(r, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]])
    return { q: [`A person walks ${a} km north and then ${b} km east. How far is the person from the starting point (shortest distance, in km)?`, `ஒருவர் வடக்கே ${a} கி.மீ நடந்து, பின் கிழக்கே ${b} கி.மீ நடக்கிறார். தொடக்கப் புள்ளியிலிருந்து அவர் எவ்வளவு தூரத்தில் (நேர்க்கோட்டுத் தூரம், கி.மீ) உள்ளார்?`], ans: c, d: [1, -1, 2, a + b - c, -2, 3],
      ex: [`North and east make a right angle, so use the Pythagoras rule.\nDistance² = ${a}² + ${b}² = ${a * a + b * b}.\nDistance = ${c} km.`, `வடக்கும் கிழக்கும் செங்கோணம் அமைக்கும்; எனவே பிதாகரஸ் விதியைப் பயன்படுத்தவும்.\nதூரம்² = ${a}² + ${b}² = ${a * a + b * b}.\nதூரம் = ${c} கி.மீ.`] }
  },
  di: (r) => {
    let v
    do { v = [0, 1, 2, 3].map(() => 10 * ri(r, 5, 30)) } while (new Set(v).size < 4)
    const hi = Math.max(...v), lo = Math.min(...v), y = [2021, 2022, 2023, 2024], list = y.map((yy, i) => `${yy}: ${v[i]}`).join(', ')
    return { q: [`Sales of a company (in ₹ lakh) – ${list}. What is the difference between the highest and the lowest yearly sales?`, `ஒரு நிறுவனத்தின் விற்பனை (₹ இலட்சத்தில்) – ${list}. அதிகபட்ச மற்றும் குறைந்தபட்ச ஆண்டு விற்பனைக்கு இடையிலான வேறுபாடு எவ்வளவு?`], ans: hi - lo, d: [10, -10, 20, -20, 30, 40],
      ex: [`Highest = ${hi}, lowest = ${lo}.\nDifference = ${hi} − ${lo} = ${hi - lo}.`, `அதிகபட்சம் = ${hi}, குறைந்தபட்சம் = ${lo}.\nவேறுபாடு = ${hi} − ${lo} = ${hi - lo}.`] }
  },
}

export const GEN_NAMES = Object.keys(GENS)

export function buildCsat(gen, r, id) {
  const g = GENS[gen](r)
  const o = g.options ? { options: g.options, answer: g.answer } : numOptions(r, g.ans, g.d)
  return { id, subject: 'csat', topic: gen, q: { en: g.q[0], ta: g.q[1] }, ...o, explain: { en: g.ex[0], ta: g.ex[1] } }
}
