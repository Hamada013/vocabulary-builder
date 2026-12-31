/* The lessons (2026-12-31): a map of lessons in place of the old goal road. Words, order and games: assets/lessons-data.js.
 *
 * A lesson is four days: meet, play, think, remember; after every six lessons one review day.
 * - The account level (سهل / متوسط / متقدم) picks the words and the games. Age only suggests a level, to the therapist.
 * - Parents open the next day and the finished ones; the therapist opens any lesson, and the child goes on from there.
 * - First answers are saved as sessions (source «lesson»): practice on days 1 to 3, a test on day 4 and on review days.
 *   Naming is scored only by the therapist (said or not said, on day 4). Parents see the path and the stars, never a percentage.
 * - Missed words come back in the rabbit's road and in the review until the child finds them.
 * Saved with the child in roadmap.lessons = { done: {pos: date}, score: {lesson: %}, miss: {key: times} }; every finished day is
 * also added to roadmap.list, so the clinic board and the parents' message read it as before. */
(root => {
  'use strict';
  const C = root.VOC_LESSONS, P = root.VocProgress, V = root.VocPrompts, $ = s => document.querySelector(s), main = $('#main');
  if (!main) return;
  const I = { back: '<path d="m9 5 7 7-7 7"/>', ear: '<path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z"/><path d="M16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', no: '<path d="m7 7 10 10M17 7 7 17"/>', next: '<path d="m15 5-7 7 7 7"/>', play: '<path fill="currentColor" d="M8 5.500v13l10.500-6.500z"/>', star: '<path fill="currentColor" d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>' };
  if (root.AppLang?.lang === 'en') [I.back, I.next] = [I.next, I.back]; // arrows follow the reading direction
  const svg = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
  const pic = p => p, snd = s => s, prompt = n => V.url ? V.url(n) : `sounds/prompts/${V.fileOf(n)}.m4a`, label = w => w.e || w.n /* the word as shown: English when the app is in English (lang-en.js); n stays its identity */, escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.floor(Math.random() * i--); [a[i], a[j]] = [a[j], a[i]]; } return a; }, img = (p, c = '') => `<img src="${pic(p)}" alt="" class="${c}" draggable="false">`;
  const entry = (() => { try { return JSON.parse(localStorage.getItem('speech-entry-v1')); } catch { return null; } })(), parent = entry?.mode === 'parent', therapist = () => !parent && !!P.therapist?.();
  const LEVEL = { easy: 1, moderate: 2, advanced: 3 }, NAME = ['easy', 'moderate', 'advanced'], LABEL = ['سهل', 'متوسط', 'متقدم'];

  // Words: every taught word, with its lesson and group; words used only inside games are added at the end.
  const W = {}, CLUSTER = { food: 'eat', fruit: 'eat', veg: 'eat', animals: 'live', insects: 'live', birds: 'live', home: 'house', kitchen: 'house', bath: 'house', toys: 'play', cars: 'play', music: 'play' };
  for (const l of [1, 2, 3]) C.levels[l].forEach((x, i) => x.w.forEach(w => { W[w.n] = Object.assign(w, { l, i, g: x.g, c: CLUSTER[x.g] || x.g || 'none' }); }));
  for (const [n, x] of Object.entries(C.X)) W[n] = { n, ...x, l: 0, i: -1, g: '', c: 'none' };
  const word = n => W[n.replace(/_/g, ' ').replace('*s', '')], drawn = a => a.filter(w => w && w.p), all = Object.values(W);

  // ---- sound: one voice at a time, on the shared player (iPhone unlocks it at the first touch); a new question or page stops it ----
  // root.LESSONS_FAST: the automatic test plays without waiting for sound.
  let turn = 0; const wait = ms => new Promise(r => setTimeout(r, root.LESSONS_FAST ? 0 : ms)), heard = {}; root.LESSONS_HEARD = heard;
  const one = src => root.LESSONS_FAST ? Promise.resolve() : V.word(src);
  const hush = () => { turn++; V.stop(); };
  async function play(...list) { const me = ++turn; V.stop(); for (const s of list) { if (me !== turn) return; if (typeof s === 'number') await wait(s); else if (s) await one(s); } }
  const name = w => { heard[w.n] = (heard[w.n] || 0) + 1; return w.s ? snd(w.s) : null; };
  let repeat = null, last = ''; $('#again').innerHTML = svg('ear'); $('#again').onclick = () => repeat && repeat();
  const any = list => { const rest = list.filter(n => n !== last); return prompt(last = rest[Math.floor(Math.random() * rest.length)] || list[0]); }, voiced = () => !!root.ChildVoice?.active?.();
  const praise = () => any(voiced() ? [...V.PRAISE, ...V.PRAISE_VOICED] : V.PRAISE), retry = () => any(voiced() ? V.RETRY_VOICED : V.RETRY);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });

  // ---- what is saved, and which day comes next ----
  const read = () => { const map = P.roadmap(); map.list ||= []; map.plays ||= {}; const s = map.lessons ||= {}; s.done ||= {}; s.score ||= {}; s.miss ||= {}; return map; };
  const ready = x => drawn(x.w).length >= 4, units = l => Math.ceil(C.levels[l].length / 6);
  function days(l) { const out = []; C.levels[l].forEach((x, i) => { if (ready(x)) for (let d = 1; d <= 4; d++) out.push(`${l}-${i}-${d}`); if (i % 6 === 5 || i === C.levels[l].length - 1) out.push(`${l}-r${Math.floor(i / 6)}`); }); return out; }
  // The day after the latest one: so when the therapist opens a later lesson, the child goes on from there.
  function nextOf(l, s = read().lessons) { const all = days(l), done = all.filter(p => s.done[p]).sort((a, b) => s.done[a] < s.done[b] ? -1 : 1), at = done.length ? all.indexOf(done.at(-1)) : -1; return all.slice(at + 1).find(p => !s.done[p]) || all.find(p => !s.done[p]) || done.find(p => p.includes('r')) || all[0]; }
  const link = pos => { const [l, i, d] = pos.split('-'); return `${l}/${i}/${d || 1}`; };
  const open = (l, i, d) => { if (!parent) return true; const s = read().lessons, pos = String(i)[0] === 'r' ? `${l}-${i}` : `${l}-${i}-${d}`; return !!s.done[pos] || nextOf(l, s) === pos; };
  function finish(ctx, l, i, d, rev) {
    const map = read(), s = map.lessons, pos = rev ? `${l}-${i}` : `${l}-${i}-${d}`, now = new Date().toISOString(), tested = ctx.log.filter(r => r.domain === 'receptive');
    s.done[pos] = now; if ((d === 4 || rev) && tested.length) { const pct = Math.round(tested.filter(r => r.correct).length / tested.length * 100); if (!rev) s.score[`${l}-${i}`] = Math.max(pct, s.score[`${l}-${i}`] || 0); }
    const wrong = [...new Set(ctx.log.filter(r => !r.correct).map(r => r.key))]; for (const k of new Set(ctx.log.map(r => r.key))) { if (wrong.includes(k)) s.miss[k] = (s.miss[k] || 0) + 1; else if (d === 4 || rev) delete s.miss[k]; }
    if (map.list.at(-1) && !map.list.at(-1).done) map.list.pop(); // a day of the old road that was never played
    map.list.push({ type: rev ? 'review' : 'learn', n: rev ? null : map.list.filter(day => day.type !== 'review').length + 1, keys: ctx.ws.map(w => w.k), games: ctx.log.some(r => r.domain === 'expressive') ? ['where', 'rapid'] : ['where'], done: now, wrong, lesson: pos, title: ctx.x.t }); P.saveRoadmap(map);
  }
  // Saved after every game, so a child who stops early keeps what was done.
  function save(ctx, l, d, rev, partial) {
    const test = d === 4 || rev; for (const domain of ['receptive', 'expressive']) { const list = ctx.log.filter(r => r.domain === domain); if (!list.length) continue; const level = domain === 'receptive' ? NAME[l - 1] : null;
      P.logSession({ id: `lesson-${ctx.started}-${domain}`, started: ctx.started, source: 'lesson', lesson: ctx.x.t, domain, difficulty: level, kind: test ? 'assessment' : 'practice', partial, records: list.map(r => ({ key: r.key, correct: Number(r.correct), total: 1 })) });
      if (test && !partial) P.record(domain, list.map(r => ({ key: r.key, correct: r.correct })), level); }
  }

  // ---- pages ----
  let token = 0, state = { level: LEVEL[P.level()] || 1, tab: 'map' };
  const page = (html, cls = '') => { token++; hush(); repeat = null; main.className = cls; main.innerHTML = html; main.onclick = null; $('#top').hidden = !cls; $('#road-top').hidden = !!cls; $('#again').hidden = cls !== 'play'; $('#steps').hidden = cls !== 'play'; scrollTo(0, 0); };
  const go = h => { location.hash = h; };
  // For the therapist only: the level that is usual for the child's age, when it is not the account's level.
  function ageHint() {
    if (!therapist()) return ''; let births = {}, map = {}; try { births = JSON.parse(localStorage.getItem('speech-child-birth-v1')) || {}; map = JSON.parse(localStorage.getItem('speech-sync-map-v1'))?.voc || {}; } catch { }
    const born = Date.parse(births[map[P.active()?.id]]), years = (Date.now() - born) / 31557600000; if (!(years > 0)) return ''; const usual = years < 3 ? 1 : years < 5 ? 2 : 3;
    return usual === LEVEL[P.level()] ? '' : `<p class="hint">العمر ${years < 2 ? 'أقل من سنتين' : `${Math.floor(years)} سنوات`}: المستوى المعتاد «${LABEL[usual - 1]}». يتغيّر من حسابات الأطفال إذا كان يناسب الطفل.</p>`;
  }
  function parentsCard() {
    const day = read().list.filter(d => d.done).at(-1); if (!day || String(day.done).slice(0, 10) !== new Date().toISOString().slice(0, 10)) return;
    const bank = new Map(root.VOC_GAME_DATA.categories.flatMap(c => c.items).map(i => [i.key, i.name])), title = k => label(all.find(w => w.k === k) || { n: bank.get(k) }), items = day.keys.map(key => ({ key, title: title(key) })).filter(i => i.title);
    const message = root.HomeIdeas.message({ name: P.active()?.name || '', goalId: null, items, missed: items.filter(i => day.wrong?.includes(i.key)).map(i => i.title), spoken: day.games?.includes('rapid'), turn: read().list.length });
    const card = document.createElement('details'); card.className = 'road-parents'; card.innerHTML = '<summary>رسالة الأهل لليوم</summary><textarea dir="rtl" rows="9" aria-label="رسالة الأهل، يمكنك تعديلها قبل الإرسال"></textarea><div><button type="button" data-share>مشاركة</button><button type="button" data-copy>نسخ</button></div>';
    const input = card.querySelector('textarea'), sent = () => root.SuiteChild?.sentHome?.('voc', P.active()?.id, input.value); input.value = message;
    card.querySelector('[data-share]').onclick = () => navigator.share ? navigator.share({ text: input.value }).then(sent).catch(() => { }) : sent() || root.open(`https://wa.me/?text=${encodeURIComponent(input.value)}`, '_blank', 'noopener');
    card.querySelector('[data-copy]').onclick = async e => { try { await navigator.clipboard.writeText(input.value); sent(); e.target.textContent = 'نُسخ'; } catch { } }; main.prepend(card);
  }
  function home() {
    const l = state.level, L = C.levels[l], s = read().lessons, next = nextOf(l, s); document.body.dataset.level = l;
    const stop = (x, i) => { const f = drawn(x.w)[0], here = next.startsWith(`${l}-${i}-`), some = [1, 2, 3, 4].filter(d => s.done[`${l}-${i}-${d}`]).length, shut = !ready(x) || (parent && !some && !here);
      return `<button class="stop${i % 6 ? '' : ' first'}${shut ? ' wait' : ''}${here ? ' here' : ''}" data-lesson="${i}"${shut && parent ? ' disabled' : ''}><i>${f ? img(f.p) : ''}</i>${s.score[`${l}-${i}`] >= 80 ? `<em class="got">${svg('star')}</em>` : ''}${x.t}<span class="dots" aria-label="${some} من 4 أيام">${[1, 2, 3, 4].map(d => `<b class="${s.done[`${l}-${i}-${d}`] ? 'on' : ''}"></b>`).join('')}</span></button>`; };
    const map = () => Array.from({ length: units(l) }, (_, u) => { const pos = `${l}-r${u}`, shut = !open(l, `r${u}`, 1); return `<section class="unit"><h2>المحطة ${u + 1}</h2><div class="road">${L.slice(u * 6, u * 6 + 6).map((x, k) => stop(x, u * 6 + k)).join('')}<button class="stop review${shut ? ' wait' : ''}${next === pos ? ' here' : ''}" data-review="${u}"${shut ? ' disabled' : ''}><i>${svg('star')}</i>مراجعة المحطة<span class="dots"><b class="${s.done[pos] ? 'on' : ''}"></b></span></button></div></section>`; }).join('');
    const box = () => `<div class="sets">${L.map((x, i) => ready(x) ? `<button class="set" data-free="${i}">${img(drawn(x.w)[0].p)}${x.t}</button>` : '').join('')}<a class="set" href="games.html">${img(C.X['بالون']?.p || L[0].w[0].p)}كل المجموعات</a></div>`;
    page(`${therapist() ? `<div class="tabs" role="group" aria-label="المستوى">${LABEL.map((t, k) => `<button data-lv="${k + 1}" aria-pressed="${k + 1 === l}">${t}</button>`).join('')}</div>${ageHint()}` : ''}
      <button class="btn full today" data-today>${svg('play')}<span class="sr">ابدأ تدريب اليوم</span></button><div class="tabs"><button data-tab="map" aria-pressed="${state.tab === 'map'}">خريطة الدروس</button><button data-tab="box" aria-pressed="${state.tab === 'box'}">الصندوق الحرّ</button></div>${state.tab === 'map' ? map() : box()}`);
    parentsCard(); if (state.tab === 'map' && !document.querySelector('.road-parents')) main.querySelector('.here')?.scrollIntoView({ block: 'center', behavior: 'instant' });
    main.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.lv) { state.level = +b.dataset.lv; home(); } else if (b.dataset.tab) { state.tab = b.dataset.tab; home(); } else if ('today' in b.dataset) go(link(nextOf(l))); else if (b.dataset.lesson) go(`${l}/${b.dataset.lesson}`); else if (b.dataset.review) go(`${l}/r${b.dataset.review}/1`); else if (b.dataset.free) go(`${l}/${b.dataset.free}/box`); };
  }
  const base = f => f.replace(/\d/, '');
  function plan(l, i, d) { const x = C.levels[l][i]; return [...(d === 2 || d === 3 ? ['warm'] : []), ...C.DAYS[l][d - 1], ...(d === 4 ? ['warm'] : [])].map(s => s === 'shadow' && (!x.g || drawn(x.w).filter(w => !w.scene).length < 3) ? 'gone' : s); }
  const strip = (ws, full) => `<div class="strip">${ws.map((w, k) => `<button class="word" data-w="${k}">${w.p ? img(w.p) : '<span class="none">الصورة قريباً</span>'}${label(w)}</button>`).join('')}</div>`, hearWord = (b, ws) => { const w = ws[b.dataset.w]; if (w?.s) play(snd(w.s)); };
  function lesson(l, i) {
    const x = C.levels[l][i], s = read().lessons, names = ['منتعرّف', 'منلعب', 'منفكّر', 'منتذكّر'];
    page(`<h1>${x.t}</h1>${strip(x.w)}<div class="days">${names.map((t, k) => { const pos = `${l}-${i}-${k + 1}`; return `<button class="day${s.done[pos] ? ' on' : ''}${nextOf(l, s) === pos ? ' here' : ''}" data-day="${k + 1}"${ready(x) && open(l, i, k + 1) ? '' : ' disabled'}><b>اليوم ${k + 1}: ${t}${s.done[pos] ? svg('ok') : ''}</b><span>${plan(l, i, k + 1).map(q => C.STATION[base(q)]).join('، ')}</span></button>`; }).join('')}</div>`, 'lesson');
    main.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.day) go(`${l}/${i}/${b.dataset.day}`); else if (b.dataset.w) hearWord(b, x.w); };
  }
  function freeBox(l, i) {
    const x = C.levels[l][i], ws = drawn(x.w), games = ['meet', 'find' + Math.min(ws.length, [2, 4, 6][l - 1]), 'gone', 'path'].concat(x.g ? ['odd'] : [], x.g && ws.filter(w => !w.scene).length > 2 ? ['shadow'] : []);
    page(`<h1>${x.t}</h1>${strip(ws)}<div class="row">${games.map(g => `<button class="btn full" data-g="${g}">${C.STATION[base(g)]}</button>`).join('')}</div>`, 'lesson');
    main.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.w) hearWord(b, ws); else if (b.dataset.g) run(l, i, 0, [b.dataset.g]); };
  }
  const REVIEW = { 1: ['path', 'find3', 'odd'], 2: ['path', 'find4', 'gone'], 3: ['path', 'find6', 'gone'] };
  async function run(l, i, d, stations) {
    const miss = read().lessons.miss, rev = String(i)[0] === 'r', u = +String(i).slice(1), unit = rev ? shuffle(drawn(C.levels[l].slice(u * 6, u * 6 + 6).flatMap(q => q.w))) : [];
    const x = rev ? { t: `مراجعة المحطة ${u + 1}`, g: '', w: unit.sort((a, b) => (miss[b.k] || 0) - (miss[a.k] || 0)).slice(0, 12) } : C.levels[l][i]; if (rev) stations = REVIEW[l];
    const ws = drawn(x.w); stations = stations || plan(l, i, d); page('', 'play'); const me = token, alive = () => me === token;
    $('#steps').innerHTML = stations.map(() => '<li></li>').join('');
    // A page that opens by itself has no touch yet, and the browser keeps it silent: one big ▶ first.
    if (!navigator.userActivation?.hasBeenActive && !root.LESSONS_FAST) { await new Promise(done => { main.innerHTML = `<button class="ic big" data-ok aria-label="ابدأ">${svg('play')}</button>`; main.onclick = e => { if (e.target.closest('.big')) { V.unlock(); setTimeout(done, 60); } }; }); if (!alive()) return; }
    // Words the child already met: the lower levels and the earlier lessons; the first lessons borrow from the ones after them.
    const known = drawn(all.filter(w => w.l && (w.l < l || (w.l === l && w.i < (rev ? u * 6 : i))))), wide = drawn(all.filter(w => w.l && w.l <= l && !x.w.includes(w)));
    const ctx = { l, i, d, rev, x, ws, alive, miss, known: known.length > 10 ? known : wide, wide, step: 0, log: [], started: new Date().toISOString(), bar: p => $('#steps').children[ctx.step]?.style.setProperty('--p', p), note: (domain, w, correct) => { if (w.k) ctx.log.push({ domain, key: w.k, correct }); } };
    for (const s of stations) { if (!alive()) return; const n = +s.replace(/\D/g, '') || 0; await GAME[base(s)](ctx, n); if (!alive()) return; ctx.bar(1); ctx.step++; if (d) save(ctx, l, d, rev, ctx.step < stations.length); await wait(350); }
    if (!alive()) return; if (d) finish(ctx, l, i, d, rev);
    const next = d ? nextOf(l) : null;
    page(`<div class="star">${svg('star')}</div><h1 class="name">برافو!</h1>${strip(ws)}<div class="row">${next && therapist() ? '<button class="btn full" data-n="next">اليوم التالي</button>' : ''}<button class="btn" data-n="map">${d ? 'الخريطة' : 'المجموعة'}</button></div>`, 'done');
    play(prompt('done-1'), 300, d ? prompt('bye') : null); main.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.w) hearWord(b, ws); else if (b.dataset.n === 'next') go(link(next)); else if (d) go(''); else freeBox(l, i); };
  }

  // ---- shared pieces of the games ----
  // A question is heard; its text shows only while it has no recording.
  const line = t => C.lines[t] || null, say = t => t && !line(t) ? `<p class="say">${t}</p>` : '', bye = 700, STAY = 500;
  // Shows choices; ends when the right one is tapped. First miss: gentle retry. Second miss: the right one glows.
  function choose(ctx, { html = '', opts, right, line: text, speak = [], end = [], cls = '', log = null }) {
    return new Promise(done => {
      if (!ctx.alive()) return;
      main.innerHTML = say(text) + html + `<div class="cards n${opts.length} ${cls}" style="--n:${opts.length}">${opts.map((o, k) => `<button class="card enter" style="--w:${k * 45}ms" data-k="${k}" aria-label="${o.label || label(o)}"${o === right ? ' data-ok' : ''}>${img(o.p)}</button>`).join('')}</div>`;
      const ask = () => play(line(text), ...speak.map(s => typeof s === 'function' ? s() : s)); repeat = ask; ask(); let miss = 0, over = false;
      main.onclick = async e => { const b = e.target.closest('.card[data-k]'); if (!b || over) return; const o = opts[b.dataset.k];
        if (o === right) { over = true; if (log) ctx.note('receptive', log, !miss); b.classList.remove('enter'); b.classList.add('ok'); b.insertAdjacentHTML('beforeend', `<span class="tick">${svg('ok')}</span>`); main.querySelectorAll('.card').forEach(c => c === b || c.classList.add('off')); await play(...(end.length ? end.map(s => typeof s === 'function' ? s() : s) : [right.s !== undefined && right.n ? name(right) : null]), miss ? null : Math.random() < .4 ? praise() : null); await wait(bye); done(!miss); }
        else { miss++; b.classList.remove('enter', 'shake'); void b.offsetWidth; b.classList.add('shake'); if (miss > 1) { b.classList.add('off'); main.querySelector('[data-ok]').classList.add('hint'); } play(retry(), 150, line(text), ...speak.map(s => typeof s === 'function' ? s() : s)); } };
    });
  }
  // Wrong choices: far from the word for the easy level, same family for the hard one.
  function others(ctx, w, n, taboo = []) {
    const no = new Set([w.n, ...taboo]), ok = o => !no.has(o.n) && !(w.p && o.p === w.p), out = [], add = list => { for (const o of shuffle(list)) if (out.length < n && ok(o)) { no.add(o.n); out.push(o); } };
    if (ctx.l === 1) { add(ctx.ws.filter(o => o !== w).slice(0, 1)); add(ctx.known.filter(o => o.c !== w.c)); } else add(ctx.ws); add(ctx.known); add(ctx.wide); return out;
  }
  const far = (ctx, w, n) => { const out = []; for (const o of shuffle(ctx.known.concat(ctx.wide))) if (out.length < n && o.c !== w.c && o.c !== 'none' && !out.includes(o) && o.n !== w.n) out.push(o); return out; };
  const pick = (list, n, first) => { const a = shuffle(list.filter(first)), b = shuffle(list.filter(q => !first(q))); return a.concat(b).slice(0, n); };
  const count = ctx => [3, 4, 5][ctx.l - 1], choices = ctx => [2, 4, 6][ctx.l - 1];
  const members = (g, l) => drawn(all.filter(w => w.g === g && w.l <= l));

  const GAME = {
    // Card by card, then all together. The child taps to hear the word again; the arrow goes on.
    async meet(ctx) {
      const total = ctx.ws.length + 1;
      for (const [k, w] of ctx.ws.entries()) await new Promise(done => { if (!ctx.alive()) return; ctx.bar(k / total);
        main.innerHTML = `<button class="hero enter" aria-label="${label(w)}">${img(w.p)}</button><p class="name">${label(w)}</p><button class="ic big" data-ok aria-label="التالي">${svg('next')}</button>`;
        const hear = () => play(name(w), 900, name(w), 900, name(w)); repeat = hear; hear(); main.onclick = e => { if (e.target.closest('.hero')) hear(); else if (e.target.closest('.big')) done(); }; });
      await new Promise(done => { if (!ctx.alive()) return; ctx.bar(ctx.ws.length / total); const left = new Set(ctx.ws.keys());
        main.innerHTML = `<div class="cards n${ctx.ws.length}" style="--n:${Math.min(4, ctx.ws.length)}">${ctx.ws.map((w, k) => `<button class="card enter" style="--w:${k * 45}ms" data-k="${k}" data-ok aria-label="${label(w)}">${img(w.p)}</button>`).join('')}</div>`; repeat = null;
        main.onclick = async e => { const b = e.target.closest('.card'); if (!b) return; const k = +b.dataset.k; b.removeAttribute('data-ok'); b.classList.add('ok'); left.delete(k); await play(name(ctx.ws[k])); if (!left.size && ctx.alive()) { left.add(-1); await wait(400); done(); } }; });
    },
    // A minute at the start of days 2 and 3, and at the end of day 4 (naming comes first there): every word again, said twice, no question.
    async warm(ctx) { for (const [k, w] of ctx.ws.entries()) await new Promise(done => { if (!ctx.alive()) return; ctx.bar(k / ctx.ws.length); let gone = false; const on = () => { if (!gone) { gone = true; done(); } };
      main.innerHTML = `<button class="hero enter" data-ok aria-label="${label(w)}">${img(w.p)}</button><p class="name">${label(w)}</p>`; repeat = null; main.onclick = e => { if (e.target.closest('.hero')) on(); }; play(name(w), 700, name(w)).then(() => wait(1100)).then(() => ctx.alive() && on()); }); },
    // «وين ...؟» Missed words come back once at the end.
    async find(ctx, n) { const queue = shuffle(ctx.ws).map(w => [w, 0]); let k = 0, total = queue.length;
      while (queue.length && ctx.alive()) { const [w, again] = queue.shift(); ctx.bar(k++ / (total + 1)); const clean = await choose(ctx, { opts: shuffle([w, ...others(ctx, w, Math.min(n, 8) - 1)]), right: w, log: again ? null : w, speak: [prompt('ask-where'), () => name(w)] }); if (!clean && !again) { queue.push([w, 1]); total++; } } },
    async odd(ctx) { for (let k = 0; k < count(ctx) && ctx.alive(); k++) { ctx.bar(k / count(ctx)); const w = ctx.ws[k % ctx.ws.length];
      if (ctx.l === 1) { const [o] = others(ctx, w, 1, ctx.ws.map(q => q.n)), same = [0, 1, 2].map(() => ({ ...w })); await choose(ctx, { opts: shuffle([o, ...same]), right: o, line: C.LINES.odd }); continue; }
      const g = ctx.x.g || shuffle(Object.keys(C.GROUP).filter(q => members(q, ctx.l).length > 3))[0], in3 = shuffle(members(g, ctx.l)).sort((a, b) => ctx.ws.includes(b) - ctx.ws.includes(a)).slice(k % 3, k % 3 + 3), [o] = far(ctx, in3[0], 1); await choose(ctx, { opts: shuffle([o, ...in3]), right: o, line: C.LINES.odd }); } },
    async not(ctx) { const gs = [ctx.x.g, ...shuffle(Object.keys(C.GROUP))].filter((g, k, a) => g && a.indexOf(g) === k && members(g, ctx.l).length > 4).slice(0, 3); let k = 0;
      for (const g of gs) { if (!ctx.alive()) return; ctx.bar(k++ / gs.length); const in5 = shuffle(members(g, ctx.l)).sort((a, b) => ctx.ws.includes(b) - ctx.ws.includes(a)).slice(0, 5), [o] = far(ctx, in5[0], 1); await choose(ctx, { opts: shuffle([o, ...in5]), right: o, line: C.GROUP[g][2] }); } },
    // Shadows hang on the clothes line (clothes) or stand in a row; each picture finds its own.
    async shadow(ctx) { const ws = ctx.ws.filter(w => !w.scene).slice(0, 6), order = shuffle(ws);
      main.innerHTML = say(C.LINES.shadow) + `<div class="rope${ctx.x.g === 'clothes' ? ' line' : ''}${ws.length === 4 ? ' four' : ''}">${shuffle(ws).map(w => `<button class="spot" data-w="${w.n}" aria-label="خيال">${img(w.p)}</button>`).join('')}</div><div class="hero mid"></div>`;
      for (const [k, w] of order.entries()) await new Promise(done => { if (!ctx.alive()) return; ctx.bar(k / order.length); const h = main.querySelector('.hero'); h.innerHTML = img(w.p, 'enter'); let miss = 0, over = false; const spots = [...main.querySelectorAll('.spot')], right = spots.find(s => s.dataset.w === w.n); spots.forEach(s => s.removeAttribute('data-ok')); right.dataset.ok = ''; repeat = () => play(k ? null : line(C.LINES.shadow), name(w)); repeat();
        main.onclick = async e => { const b = e.target.closest('.spot'); if (!b || over || b.classList.contains('ok')) return; if (b === right) { over = true; b.classList.add('ok'); b.classList.remove('hint'); await play(name(w)); await wait(350); done(); } else { miss++; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); if (miss > 1) right.classList.add('hint'); play(retry()); } }; }); },
    // The rabbit hops one stone for every word the child says.
    async path(ctx) { const old = shuffle(all.filter(w => w.p && w.l && w.l <= ctx.l && !ctx.ws.includes(w) && ctx.miss[w.k])), back = [...old, ...shuffle(ctx.known.filter(w => !ctx.ws.includes(w) && !old.includes(w)))].slice(0, ctx.rev ? 0 : ctx.l), judge = therapist() && (ctx.d === 4 || ctx.rev), ws = shuffle(ctx.ws.concat(back)).slice(0, 9);
      for (const [k, w] of ws.entries()) await new Promise(done => { if (!ctx.alive()) return; ctx.bar(k / ws.length); let over = false;
        main.innerHTML = (k ? '' : say(C.LINES.path)) + `<button class="hero enter"${judge ? '' : ' data-ok'} aria-label="${judge ? 'الصورة' : 'سماع الكلمة'}">${img(w.p)}</button>${judge ? `<div class="row"><button class="ic big yes" data-said="1" data-ok aria-label="قالها">${svg('ok')}</button><button class="ic big no" data-said="0" aria-label="ما قالها">${svg('no')}</button></div>` : ''}<div class="trail">${ws.map((_, j) => `<span class="${j <= k ? 'done' : ''}">${j === k ? img(C.rabbit, k ? 'hop' : '') : j === ws.length - 1 ? img(C.carrot) : ''}</span>`).join('')}</div>`;
        repeat = () => play(k ? null : line(C.LINES.path), prompt('ask-what')); repeat(); main.onclick = async e => { const said = e.target.closest('[data-said]'); if (over || !(judge ? said : e.target.closest('.hero'))) return; over = true; if (judge) ctx.note('expressive', w, said.dataset.said === '1'); await play(name(w)); await wait(500); done(); }; }); await play(praise()); },
    // Drag to its place, or tap the place.
    async sort(ctx) { const S = C.SORT[ctx.x.sort], per = [3, 4, 3][ctx.l - 1], items = shuffle(S.bins.flatMap(([, , l], b) => shuffle(l.split(' ')).sort((p, q) => ctx.ws.includes(word(q)) - ctx.ws.includes(word(p))).slice(0, per).map(n => ({ w: word(n), b, small: n.endsWith('*s') }))));
      main.innerHTML = say(S.q) + `<div class="spotlight"></div><div class="bins" style="--n:${S.bins.length}">${S.bins.map(([n, p], b) => `<button class="bin" data-b="${b}" aria-label="${n}">${img(p)}${n}<span class="in"></span></button>`).join('')}</div>`; const bins = [...main.querySelectorAll('.bin')], spot = main.querySelector('.spotlight');
      for (const [k, it] of items.entries()) await new Promise(done => { if (!ctx.alive()) return; ctx.bar(k / items.length); spot.innerHTML = `<div class="hold enter${it.small ? ' small' : ''}">${img(it.w.p)}</div>`; const h = spot.firstChild; let miss = 0, over = false, from = null; bins.forEach((b, j) => { b.classList.remove('hint'); b.toggleAttribute('data-ok', j === it.b); }); repeat = () => play(k ? null : line(S.q), name(it.w)); repeat();
        const put = async b => { if (over || !b) return; if (+b.dataset.b === it.b) { over = true; const a = h.getBoundingClientRect(), z = b.getBoundingClientRect(), now = new DOMMatrix(getComputedStyle(h).transform); h.classList.remove('enter', 'free'); h.classList.add('go'); h.style.transform = `translate(${now.e + z.x + z.width / 2 - a.x - a.width / 2}px,${now.f + z.y + z.height / 2 - a.y - a.height / 2}px) scale(.3)`; await wait(320); b.querySelector('.in').insertAdjacentHTML('beforeend', img(it.w.p, it.small ? 'small' : '')); spot.innerHTML = '<div class="hold"></div>'; await play(name(it.w), miss ? null : Math.random() < .3 ? praise() : null); await wait(150); done(); }
          else { miss++; home(); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); if (miss > 1) bins[it.b].classList.add('hint'); play(retry()); } };
        const home = () => { h.classList.remove('free'); h.classList.add('back'); h.style.transform = ''; }, at = e => bins.find(b => { const r = b.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
        h.onpointerdown = e => { if (over) return; from = [e.clientX, e.clientY]; h.setPointerCapture(e.pointerId); h.classList.remove('enter', 'back'); h.classList.add('free'); }; h.onpointermove = e => { if (!from) return; h.style.transform = `translate(${e.clientX - from[0]}px,${e.clientY - from[1]}px)`; const b = at(e); bins.forEach(q => q.classList.toggle('over', q === b)); };
        h.onpointerup = h.onpointercancel = e => { if (!from) return; const moved = Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 12, b = moved && at(e); from = null; bins.forEach(q => q.classList.remove('over')); if (b) put(b); else { home(); if (!moved) repeat(); } };
        main.onclick = e => { const b = e.target.closest('.bin'); if (b) put(b); }; }); },
    async goes(ctx) { const pool = C.GOES.slice(0, ctx.l).flat().map(([a, b]) => [word(a), word(b)]), qs = pick(pool, count(ctx), ([a, b]) => ctx.ws.includes(a) || ctx.ws.includes(b)); let k = 0;
      for (const [a, b] of qs) { if (!ctx.alive()) return; ctx.bar(k++ / qs.length); const mates = pool.filter(q => q.includes(a)).flat(), rest = shuffle(pool.flat().filter(o => !mates.includes(o) && o.c !== b.c && o.p !== b.p && (o.c === 'none' || o.c !== a.c))).filter((o, j, s) => s.indexOf(o) === j).slice(0, 2); await choose(ctx, { html: `<div class="hero mid">${img(a.p)}</div>`, opts: shuffle([b, ...rest]), right: b, line: C.LINES.goes, speak: [() => name(a)], end: [() => name(a), 250, () => name(b)] }); } },
    async need(ctx) { const pool = C.NEED.filter(q => q[0] === ctx.l), qs = pick(pool, ctx.l === 3 ? 3 : 2, q => ctx.ws.includes(word(q[3]))); let k = 0;
      for (const [, p, line, a] of qs) { if (!ctx.alive()) return; ctx.bar(k++ / qs.length); const w = word(a), rest = far(ctx, w, 12).filter(o => !pool.some(q => q[3] === o.n)).slice(0, ctx.l === 1 ? 1 : 2); await choose(ctx, { html: `<div class="hero mid">${img(p)}</div>`, opts: shuffle([w, ...rest]), right: w, line }); } },
    async ask(ctx) { const pool = [].concat(...[1, 2, 3].slice(0, ctx.l).map(l => C.ASK[l].map(q => [...q, l]))), qs = pick(pool.filter(q => q[2] === ctx.l || ctx.ws.includes(word(q[1]))), count(ctx), q => ctx.ws.includes(word(q[1]))); let k = 0;
      for (const [line, a] of qs) { if (!ctx.alive()) return; ctx.bar(k++ / qs.length); const w = word(a), mates = drawn(all.filter(o => o.l === w.l && o.i === w.i && o !== w)), n = [1, 3, 3][ctx.l - 1]; await choose(ctx, { opts: shuffle([w, ...(ctx.l === 3 ? shuffle(mates).slice(0, n) : far(ctx, w, n))]), right: w, line }); } },
    async cat(ctx) { const gs = [ctx.x.g, ...shuffle(Object.keys(C.GROUP))].filter((g, k, a) => g && a.indexOf(g) === k && g !== 'music' && members(g, ctx.l).length > 3).slice(0, 3); let k = 0;
      for (const g of gs) { if (!ctx.alive()) return; ctx.bar(k++ / gs.length); const three = shuffle(members(g, ctx.l)).sort((a, b) => ctx.ws.includes(b) - ctx.ws.includes(a)).slice(0, 3), card = q => ({ n: C.GROUP[q][0], p: C.GROUP[q][1], label: C.GROUP[q][0] }), cl = CLUSTER[g] || g, rest = []; for (const q of shuffle(Object.keys(C.GROUP))) { const c = CLUSTER[q] || q; if (rest.length < 3 && c !== cl && !rest.some(r => r[1] === c)) rest.push([q, c]); } const r = card(g);
        await choose(ctx, { html: `<div class="cards" style="--n:3;width:min(100%,460px)">${three.map(w => `<div class="card">${img(w.p)}</div>`).join('')}</div>`, opts: shuffle([r, ...rest.map(q => card(q[0]))]), right: r, line: C.LINES.cat }); } },
    // Look, the cards hide, one is gone.
    async gone(ctx) { const n = [3, 4, 5][ctx.l - 1], rounds = [3, 4, 4][ctx.l - 1]; for (let k = 0; k < rounds && ctx.alive(); k++) { ctx.bar(k / rounds); const w = ctx.ws[k % ctx.ws.length], set = shuffle([w, ...shuffle(ctx.ws.filter(o => o !== w)).slice(0, n - 1)]), row = hide => `<div class="cards n${set.length}" style="--n:${set.length}">${set.map(o => `<div class="card${hide && o === w ? ' off' : ''}">${hide && o === w ? '' : img(o.p)}</div>`).join('')}</div>`;
        main.onclick = null; main.innerHTML = row(false); repeat = null; for (const [j, o] of set.entries()) { if (!ctx.alive()) return; main.querySelectorAll('.card')[j].classList.add('hint'); await play(name(o)); main.querySelectorAll('.card')[j]?.classList.remove('hint'); } await wait(600); if (!ctx.alive()) return; main.querySelectorAll('.card').forEach(c => { c.innerHTML = ''; }); await wait(800);
        await choose(ctx, { html: row(true), opts: shuffle([w, ...others(ctx, w, 2, set.map(o => o.n))]), right: w, line: C.LINES.gone }); } },
    async spy(ctx) { ctx.room = shuffle(Object.values(C.rooms))[0]; const ws = shuffle(ctx.ws).slice(0, 6), wide = innerWidth > 640, cols = wide ? 5 : 3, rows = wide ? 3 : 4, all = shuffle([...ws, ...others(ctx, ws[0], cols * rows - ws.length, ctx.ws.map(o => o.n))]).slice(0, cols * rows);
      main.innerHTML = say(C.LINES.spy) + `<div class="scene" style="${ctx.room ? `background:center/cover url(${ctx.room});` : ''}--s:min(${wide ? 17 : 29}%,${wide ? 128 : 112}px)">${all.map((w, k) => `<button data-n="${w.n}" aria-label="صورة" style="height:auto;aspect-ratio:1;--x:${(k % cols + .5) * 100 / cols - (wide ? 7.5 : 13) + (Math.random() * 5 - 2.5)}%;--y:${Math.floor(k / cols) * 100 / rows + 1 + Math.random() * 3}%;--r:${Math.random() * 16 - 8}deg">${img(w.p)}</button>`).join('')}</div><div class="tray">${ws.map(() => '<i></i>').join('')}</div>`; const bs = [...main.querySelectorAll('.scene button')];
      for (const [k, w] of ws.entries()) await new Promise(done => { if (!ctx.alive()) return; ctx.bar(k / ws.length); const right = bs.find(b => b.dataset.n === w.n); bs.forEach(b => b.removeAttribute('data-ok')); right.dataset.ok = ''; let miss = 0, over = false; repeat = () => play(k ? null : line(C.LINES.spy), prompt('ask-where'), name(w)); repeat();
        main.onclick = async e => { const b = e.target.closest('.scene button'); if (!b || over) return; if (b === right) { over = true; b.classList.remove('hint'); b.classList.add('ok'); main.querySelectorAll('.tray i')[k].innerHTML = img(w.p); await play(name(w)); await wait(350); b.classList.remove('ok'); b.classList.add('done'); done(); } else { miss++; if (miss > 1) right.classList.add('hint'); play(retry(), 150, prompt('ask-where'), name(w)); } }; }); },
    async tell(ctx) { const ws = shuffle(ctx.ws).slice(0, 3), ask = ctx.x.g === 'animals' || ctx.x.g === 'insects' ? ['شو اسمه؟', 'وين بيعيش؟', 'كيف شكله؟'] : ['شو هاد؟', 'وين منشوفه؟', 'احكي جملة عنه!']; for (const [k, w] of ws.entries()) await new Promise(done => { if (!ctx.alive()) return; ctx.bar(k / ws.length);
      main.innerHTML = say(C.LINES.tell) + `<div class="hero enter">${img(w.p)}</div><div class="ask3">${ask.map(a => `<button>${a}</button>`).join('')}</div><button class="ic big" data-ok aria-label="التالي">${svg('next')}</button>`; repeat = () => play(line(C.LINES.tell)); repeat(); main.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.textContent) play(line(b.textContent)); if (b.classList.contains('big')) { play(name(w)).then(() => wait(300)).then(done); main.onclick = null; } else b.classList.add('on'); }; }); }
  };

  $('#back').innerHTML = svg('back');
  $('#back').onclick = () => { const p = location.hash.slice(1).split('/'); if (p[1]?.[0] !== 'r' && p.length > 2 && p[2] !== 'box') go(`${p[0]}/${p[1]}`); else if (main.className !== 'lesson' && p[2] === 'box') route(); else go(''); };
  function route() {
    if (!P.active()) { page('<p class="hint">اختر الطفل أولاً من الصفحة الرئيسية.</p>'); return; }
    if (location.hash === '#today') { history.replaceState(null, '', `#${link(nextOf(LEVEL[P.level()] || 1))}`); }
    const [l, i, d] = location.hash.slice(1).split('/'), rev = i?.[0] === 'r' && +i.slice(1) < units(l || 1); if (!C.levels[l] || (parent && +l !== LEVEL[P.level()]) || !(rev || C.levels[l][i])) return home();
    if (!therapist() && !parent && +l !== LEVEL[P.level()]) return home(); state.level = +l; document.body.dataset.level = l;
    if (rev) return open(+l, i, 1) ? run(+l, i, 1) : home(); if (d === 'box') return freeBox(+l, +i); if (['1', '2', '3', '4'].includes(d) && ready(C.levels[l][i]) && open(+l, +i, +d)) return run(+l, +i, +d); lesson(+l, +i);
  }
  const child = P.active(); if (child) { $('#road-child').textContent = child.name; const face = root.SuiteAccounts?.avatarFor?.(child); if (face) $('#road-avatar').replaceChildren(face); }
  try { root.PlanAuto?.run(); } catch (error) { console.error(error); } // achieved goals bring the next ones into the plan (assets/plan-auto.js)
  root.addEventListener('hashchange', route); root.addEventListener('voc-therapist-change', () => { if (!main.className) home(); }); route();
  root.VocLessons = { nextOf, days, read };
})(globalThis);
