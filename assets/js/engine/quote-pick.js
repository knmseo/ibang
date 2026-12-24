/* 인용 고르기 (Hans 12-23): 사이트가 대화 속 한 줄을 그대로 보여 줄 때, 후보 중에서 고르는 작은 점수 모델.
   - 모델(quote-model.js)은 사람과 Claude가 판정한 순간 3,146개 + 큰 모델 점수로 배움. '말이 되는가'는 잘 맞히고(AUC 약 0.95), '웃긴가'는 약함(약 0.75).
   - 그래서: 규칙으로 먼저 거르고(한글 2글자 이상 · 성적 · 자해 · 혐오 표현 빼기), 말이 안 되는 줄을 빼고,
     남은 것 중 가중치(자주 쓴 말일수록 큼) × (0.5 + 0.5 × 웃김)이 가장 큰 줄을 고름. 웃김 점수는 순서를 살짝 바꾸는 정도.
   - 모델은 거친 말 · 성적인 말에 웃김 점수를 높게 주는 버릇이 있음(12-23 확인) → 그런 줄은 빼고, 욕이 든 줄은 절반으로.
   - 기기 안에서만. 모델 파일에는 읽을 수 있는 낱말이 없음.
   QuotePick.score(text, names) → {funny, sense} (0–1)
   QuotePick.pick(cands, {text, weight, names}) → 고른 후보(없으면 null) */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const MODEL = node ? require('./quote-model.js') : root.MomentModel;
  if (!MODEL) { root.QuotePick = null; return; }
  const W = {};
  for (const k of ['funny', 'sense']) {
    const s = typeof atob === 'function' ? atob(MODEL[k].w) : Buffer.from(MODEL[k].w, 'base64').toString('latin1'), a = new Int8Array(s.length);
    for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    W[k] = a;
  }
  const MASK = (1 << MODEL.bits) - 1;
  const hash = (s, h = 0x811c9dc5) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
  const QSEED = hash('q');
  /* 글자 조각(1–4글자) → 칸 번호별 값. 학습 때와 같은 방식 */
  function bag(text) {
    const tf = new Map();
    for (const word of text.split(/\s+/)) {
      if (!word) continue;
      const a = [' ', ...word, ' '];
      for (let n = 1; n <= 4; n++) for (let i = 0; i + n <= a.length; i++) { if (n === 1 && a[i] === ' ') continue; const g = a.slice(i, i + n).join(''); tf.set(g, (tf.get(g) || 0) + 1); }
    }
    const v = new Map();
    for (const [g, n] of tf) { const b = hash(g, QSEED) & MASK; v.set(b, (v.get(b) || 0) + 1 + Math.log(n)); }
    let norm = 0; for (const x of v.values()) norm += x * x; norm = Math.sqrt(norm) || 1;
    for (const [b, x] of v) v.set(b, x / norm);
    return v;
  }
  const sig = z => 1 / (1 + Math.exp(-z));
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  /* 학습 때처럼 링크 · 메일 · 번호 · 이름을 가림 */
  function clean(t, names) {
    t = String(t || '').replace(/https?:\/\/\S+/g, '[링크]').replace(/[\w.+-]+@[\w-]+\.\w+/g, '[메일]').replace(/\d[\d\- ]{6,}\d/g, '[번호]').replace(/@\S+/g, '@○○');
    const ns = (names || []).map(n => String(n).replace(/\s*[(\[].*$/, '').trim()).filter(n => n.length >= 2);
    if (ns.length) t = t.replace(new RegExp(ns.sort((a, b) => b.length - a.length).map(esc).join('|'), 'gu'), '○○');
    return Array.from(t.replace(/(○○){2,}/g, '○○')).slice(0, 90).join('');
  }
  function score(text, names) {
    const f = bag(clean(text, names)), r = {};
    for (const k of ['funny', 'sense']) { let z = 0; for (const [b, x] of f) z += W[k][b] * x; r[k] = sig(z * MODEL[k].s + MODEL[k].b); }
    return r;
  }
  const BLOCK = /섹스|섹시|야동|자위|보지|자지|꼴려|자살|죽고\s?싶|뒤지고\s?싶|자해|손목|장애|애자|느금|니\s?애미|애미|애비|한남|김치녀|틀딱|급식충|게이|레즈|흑형/u;
  const SWEAR = /씨발|시발|ㅅㅂ|병신|ㅂㅅ|좆|ㅈ같|개새|새끼|ㅅㄲ|미친년|미친놈|련\b/u;
  /* 일본어 줄 (Hans 12-24): 모델은 한국어로만 배워서 점수가 의미 없음 → 모델을 건너뛰고 규칙만(막는 말 · 길이 · 자주 쓴 정도) */
  const BLOCK_JA = /セックス|エロ|ちんこ|ちんぽ|まんこ|おっぱい|オナ|死にたい|しにたい|自殺|リスカ|殺す|ころす|ガイジ|障害者|ホモ|レズ|チョン|ゴキブリ/u;
  const SWEAR_JA = /クソ|くそ|死ね|しね|ゴミ|カス|ブス|バカ|ばか|アホ|あほ/u;
  const isJa = t => (t.match(/[\u3041-\u3096\u30a1-\u30fa]/gu) || []).length >= 2 && (t.match(/[가-힣]/gu) || []).length < 2;
  const fine = t => { t = String(t || ''); if (isJa(t)) { const n = Array.from(t).length; return n >= 3 && n <= 60 && !BLOCK_JA.test(t) && !BLOCK.test(t); } return (t.match(/[가-힣]/gu) || []).length >= 2 && !BLOCK.test(t); };
  const scoreOf = (t, names) => isJa(String(t || '')) ? { funny: .5, sense: 1 } : score(t, names);
  const swore = t => SWEAR.test(t) || SWEAR_JA.test(t);
  function pick(cands, { text = c => c, weight = () => 1, names = [] } = {}) {
    if (!cands || !cands.length) return null;
    const s = cands.filter(c => fine(text(c))).map(c => ({ c, r: scoreOf(text(c), names), w: weight(c) * (swore(text(c)) ? .5 : 1) }));
    if (!s.length) return null;
    const ok = s.filter(x => x.r.sense >= .5), pool = ok.length ? ok : s;
    const v = x => x.w * (.5 + .5 * x.r.funny);
    pool.sort((a, b) => v(b) - v(a));
    return pool[0].c;
  }
  const api = { score, pick, fine, v: MODEL.v };
  if (node) module.exports = api; else root.QuotePick = api;
})(typeof self !== 'undefined' ? self : globalThis);
