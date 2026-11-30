/* Road map and today's training (2026-12-01).
 *
 * The road is a path of training days. Each day practises the current station: one short-term goal of the child's
 * intervention plan (or of the ready plan for the account level), in goal order. A station gets its star at 80%.
 * - Learn day: new words for the station, games fitted to the goal; the number of games follows the child's age
 *   (birth date from the reports page): under 3 → 2 games, 3–4 → 3 games, 5+ → all.
 * - After every 4 learn days comes a review day: the two tests only (comprehension + naming) with all their words.
 * - Words missed in a review come back as the next day («نعيد») before any new words.
 * Cards per game always follow the account level (سهل 2, متوسط 4, متقدم 6): every game of a day uses the same
 * template through VocProgress.startPlan. Parents see the path and stars only (no goal text, no percentages).
 */
((root) => {
    'use strict';
    const $ = selector => document.querySelector(selector);
    const P = root.VocProgress, G = root.InterventionGoals, BANK = root.VOC_GAME_DATA;
    const SIZE = { easy: 2, moderate: 4, advanced: 6 };
    const LEVEL_TO_PLAN = { easy: 'P1', moderate: 'P2', advanced: 'P3' };
    const REVIEW_EVERY = 4;
    const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const ICON = {
        L1: svg('<path d="M7 10a5 5 0 0 1 10 0c0 3-3 3.5-3 6.5a2.5 2.5 0 0 1-5 0"/><path d="M10 10a2 2 0 0 1 4 0"/>'),
        L2: svg('<path d="M4 12c2.5-3 5-4 8-4s5.5 1 8 4c-2.5 3-5 4-8 4s-5.5-1-8-4Z"/><path d="M4 12h16"/>'),
        L3: svg('<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/><path d="M15 4h5v5M9 20H4v-5"/>'),
        L4: svg('<circle cx="8" cy="8" r="4"/><path d="M14 4h6v6h-6zM8 14l4 6H4z"/><path d="M15 15h5v5h-5z"/>'),
        L5: svg('<path d="M4 18l1.3-3.5A7.5 7.5 0 1 1 8.5 18z"/><path d="M9 11h6M9 14h4"/>'),
        review: svg('<path d="M9 4h6v3H9zM8 5H6v15h12V5h-2"/><path d="m9 13 2 2 4-4"/>'),
        repeat: svg('<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>'),
        star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill="#facc15" stroke="#d97706" stroke-width="1.2" stroke-linejoin="round"/></svg>',
        lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
        play: svg('<path d="M8 5.5v13l10.5-6.5z"/>'),
        check: svg('<path d="m5 12 4 4L19 6"/>')
    };
    const GAME = {
        where: ['وين؟', svg('<path d="M9 11V5a2 2 0 0 1 4 0v5m0 0V9a2 2 0 0 1 4 0v3a8 8 0 0 1-8 8h-.5a6 6 0 0 1-5-2.7L3 15a2 2 0 0 1 3.3-2.3L9 15"/>')],
        matching: ['المطابقة', svg('<path d="M9 3H4v6h1a3 3 0 1 1 0 6H4v6h6v-1a3 3 0 1 1 6 0v1h5v-6h-1a3 3 0 1 1 0-6h1V3h-6v1a3 3 0 1 1-6 0Z"/>')],
        memory: ['الذاكرة', svg('<rect x="3" y="6" width="13" height="15" rx="2"/><path d="M8 6V3h13v15h-5"/>')],
        test: ['اختبار الفهم', svg('<path d="M4 14v-3a8 8 0 0 1 16 0v3M4 12H3v7h4v-7zm16 0h1v7h-4v-7z"/>')],
        rapid: ['اختبار التسمية', svg('<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>')]
    };
    // Friendly titles parents see for each long-term goal (no goal wording, no percentages).
    const FRIENDLY = { L1: 'نفهم الكلمات', L2: 'نقول الكلمات', L3: 'نطابق ونجمع', L4: 'ألوان وأشكال وأماكن', L5: 'نطلب ونحكي', L6: 'كلماتنا كل يوم' };
    const COLORS = { L1: '#0ea5e9', L2: '#f97316', L3: '#22c55e', L4: '#a855f7', L5: '#ec4899', L6: '#14b8a6' };
    // Which words and games each short-term goal practises. 'chain' = the word sets in order (word-levels.js).
    const TRACK = {
        'S1.1': ['chain', ['where', 'matching', 'test']], 'S1.2': ['chain', ['where', 'matching', 'test']], 'S1.3': ['chain', ['where', 'matching', 'test']],
        'S1.4': [[2], ['where', 'test', 'matching']], 'S1.5': ['new', ['where', 'test', 'matching']],
        'S2.1': ['chain', ['where', 'memory', 'rapid']], 'S2.2': ['chain', ['where', 'memory', 'rapid']], 'S2.3': ['chain', ['where', 'memory', 'rapid']],
        'S2.4': ['chain', ['where', 'memory', 'rapid']], 'S2.5': [[2], ['where', 'memory', 'rapid']],
        'S3.1': ['chain', ['where', 'matching', 'memory']], 'S3.2': [[5, 15], ['where', 'matching', 'memory']], 'S3.3': [[6, 10, 15], ['where', 'matching', 'memory']],
        'S3.4': [[6, 22], ['where', 'matching', 'rapid']], 'S3.5': [[11, 24], ['where', 'test', 'rapid']],
        'S4.1': [[32], ['where', 'test', 'rapid']], 'S4.2': [[38], ['where', 'test', 'rapid']], 'S4.3': [[40], ['where', 'test', 'rapid']],
        'S4.4': [[14, 33], ['where', 'test', 'rapid']], 'S4.5': [[12], ['where', 'test', 'rapid']],
        'S5.1': [[5, 10], ['where', 'test', 'rapid']], 'S5.2': [['1_2', '1_9', '1_16', '1_18'], ['where', 'memory', 'rapid']], 'S5.3': ['chain', ['where', 'test', 'rapid']]
    };
    const normalize = text => String(text).normalize('NFKC').replace(/[ً-ٰٟـ\s]/g, '').replace(/[أإآ]/g, 'ا');
    const items = BANK.categories.flatMap(category => category.items), byKey = new Map(items.map(item => [item.key, item]));
    const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const today = () => new Date().toISOString().slice(0, 10);
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- Who is looking, which child, how old ----
    const entry = (() => { try { return JSON.parse(localStorage.getItem('speech-entry-v1')); } catch { return null; } })();
    const parent = entry?.mode === 'parent';
    const therapist = () => !parent && !!P.therapist?.();
    function birth() {
        let births = {}, map = {}; try { births = JSON.parse(localStorage.getItem('speech-child-birth-v1')) || {}; map = JSON.parse(localStorage.getItem('speech-sync-map-v1'))?.voc || {}; } catch {}
        const clinicId = parent ? entry.child?.id : map[P.active()?.id];
        return clinicId && births[clinicId] ? births[clinicId] : null;
    }
    function ageYears() { const b = birth(); if (!b) return null; const ms = Date.now() - Date.parse(b); return Number.isFinite(ms) && ms > 0 ? ms / (365.25 * 864e5) : null; }
    const gamesForAge = (games, age) => age == null || age >= 5 ? games : games.slice(0, age < 3 ? 2 : 3);

    // ---- Stations: the plan's goals (or the ready plan for the level), in goal order ----
    function goalValue(id, estimates, saved) {
        const goal = saved?.goals?.find(entry => entry.id === id), est = estimates[id];
        const manualAt = goal?.history?.length ? goal.history.at(-1).date : null;
        const manualFirst = goal?.rating != null && (!est?.last || (manualAt && manualAt >= est.last));
        const percent = manualFirst ? goal.rating : est?.percent ?? goal?.rating ?? null;
        const achieved = !!(goal?.achieved || est?.achieved) || (percent != null && percent >= G.ACHIEVED);
        return { percent, achieved };
    }
    function stations() {
        const saved = P.intervention(), level = P.level();
        let ids = (saved?.goals || []).map(goal => goal.id);
        if (!ids.some(id => TRACK[id])) ids = G.PLANS.find(plan => plan.id === LEVEL_TO_PLAN[level])?.goals || [];
        const order = G.GOALS.flatMap(goal => goal.short.map(item => item.id));
        let estimates = {}; try { estimates = G.estimate(P.active()) || {}; } catch {}
        return ids.filter(id => TRACK[id]).sort((a, b) => order.indexOf(a) - order.indexOf(b)).map(id => {
            const short = G.short(id); return { id, long: short.long.id, title: short.long.title, text: short.text, ...goalValue(id, estimates, saved) };
        });
    }
    const currentStation = list => list.find(station => !station.achieved) || list.at(-1) || null;

    // ---- Words for a learn day ----
    function distinct(list) {
        const names = new Set(), hashes = new Set();
        return list.filter(item => { const n = normalize(item.name); if (names.has(n) || (item.imageHash && hashes.has(item.imageHash))) return false; names.add(n); if (item.imageHash) hashes.add(item.imageHash); return true; });
    }
    function wordsFor(station, map, size) {
        const [source] = TRACK[station.id], plays = map.plays[station.id] || 0;
        if (source === 'chain' && root.VocWordLevels) {
            const levels = root.VocWordLevels.build(BANK, size).levels, open = levels.filter(level => !P.wordLevelCompleted?.(level));
            const list = open.length ? open : levels, at = plays % list.length, out = [];
            // Some sets are shorter than the level (the first sets hold 3 words): top up from the next sets.
            for (let i = 0; out.length < size && i < list.length; i++) for (const key of list[(at + i) % list.length].keys) if (out.length < size && !out.includes(key)) out.push(key);
            return out;
        }
        let pool;
        if (source === 'new') {
            const seen = new Set((P.active()?.sessions || []).flatMap(session => (session.records || []).map(record => parseInt(record.key, 10))));
            const fresh = BANK.categories.find(category => !seen.has(category.id) && category.items.length >= size) || BANK.categories[0];
            pool = fresh.items;
        } else if (typeof source[0] === 'string') pool = source.map(key => byKey.get(key)).filter(Boolean);
        else pool = BANK.categories.filter(category => source.includes(category.id)).flatMap(category => category.items);
        pool = distinct(pool); if (!pool.length) return [];
        const start = (plays * size) % pool.length, out = [];
        for (let i = 0; out.length < Math.min(size, pool.length); i++) out.push(pool[(start + i) % pool.length].key);
        return out;
    }

    // ---- The road: finished days plus the next one ----
    function load() {
        const map = P.roadmap(); map.plays ||= {}; map.list ||= [];
        // A started day is finished when its route ended (homeLesson has its plan id).
        const lesson = P.active()?.homeLesson, plan = P.active()?.plan;
        let changed = false;
        for (const day of map.list) {
            if (day.done || !day.planId) continue;
            if (lesson?.planId === day.planId) {
                day.done = lesson.date || new Date().toISOString(); changed = true;
                const wrong = new Set();
                for (const evidence of lesson.evidence || []) for (const record of evidence.records) if (!record.correct) wrong.add(record.key);
                day.wrong = [...wrong].filter(key => day.keys.includes(key));
                if (day.type !== 'review' && day.station) map.plays[day.station] = (map.plays[day.station] || 0) + 1;
            } else if (plan?.id !== day.planId) { delete day.planId; changed = true; }
        }
        if (changed) P.saveRoadmap(map);
        return map;
    }
    function nextDay(map, list) {
        const last = map.list.at(-1);
        if (last && !last.done) return last;
        const size = SIZE[P.level()] || 2, station = currentStation(list), age = ageYears();
        const n = map.list.filter(day => day.type !== 'review').length + 1;
        // Missed words from the last review come back first.
        if (last?.type === 'review' && last.wrong?.length) {
            const keys = [...last.wrong]; for (const key of last.keys) { if (keys.length >= size) break; if (!keys.includes(key)) keys.push(key); }
            return { type: 'repeat', n, station: station?.id || null, keys, games: gamesForAge(['where', 'matching', 'test', 'rapid'], age) };
        }
        const sinceReview = []; for (let i = map.list.length - 1; i >= 0 && map.list[i].type !== 'review'; i--) sinceReview.unshift(map.list[i]);
        if (sinceReview.filter(day => day.type === 'learn').length >= REVIEW_EVERY)
            return { type: 'review', n: null, station: station?.id || null, keys: [...new Set(sinceReview.flatMap(day => day.keys))], games: ['test', 'rapid'] };
        if (!station) return null;
        return { type: 'learn', n, station: station.id, keys: wordsFor(station, map, size), games: gamesForAge(TRACK[station.id][1], age) };
    }

    // ---- Drawing ----
    const stationOf = (list, id) => list.find(station => station.id === id);
    function dayTitle(day) { return day.type === 'review' ? 'مراجعة' : day.type === 'repeat' ? `اليوم ${day.n} · نعيد` : `اليوم ${day.n}`; }
    function dayIcon(day, list) { return day.type === 'review' ? ICON.review : day.type === 'repeat' ? ICON.repeat : ICON[stationOf(list, day.station)?.long] || ICON.L1; }
    function dayColor(day, list) { return day.type === 'review' ? '#eab308' : day.type === 'repeat' ? '#ef4444' : COLORS[stationOf(list, day.station)?.long] || '#0ea5e9'; }
    function stationName(station) { return therapist() ? station.text : FRIENDLY[station.long] || station.title; }

    function renderMap(map, list, next) {
        const host = $('#road-path'); host.replaceChildren();
        // Future days so the child sees where the road goes (types only, words decided on the day).
        const future = []; let learns = 0;
        for (let i = map.list.length - 1; i >= 0 && map.list[i].type !== 'review'; i--) if (map.list[i].type === 'learn' && map.list[i].done) learns++;
        let n = (next?.n || map.list.filter(day => day.type !== 'review').length + 1);
        if (next?.type === 'learn') learns++;
        for (let i = 0; i < 3; i++) {
            if (next?.type === 'review' && i === 0) { future.push({ type: 'learn', n: n, station: next.station, future: true }); learns = 1; n++; continue; }
            if (learns >= REVIEW_EVERY) { future.push({ type: 'review', station: next?.station, future: true }); learns = 0; }
            else { n++; future.push({ type: 'learn', n, station: next?.station, future: true }); learns++; }
        }
        const days = [...map.list.filter(day => day.done), ...(next ? [{ ...next, now: true }] : []), ...future];
        let lastStation = null;
        days.forEach((day, index) => {
            if (day.station && day.station !== lastStation && day.type === 'learn') {
                const station = stationOf(list, day.station);
                if (station) {
                    const sign = document.createElement('div'); sign.className = 'road-sign'; sign.style.setProperty('--c', COLORS[station.long]);
                    sign.innerHTML = `<span class="road-sign-icon">${ICON[station.long]}</span><span><strong>${escape(stationName(station))}</strong>${therapist() && station.percent != null ? `<small dir="ltr">${station.percent}%</small>` : ''}</span>${station.achieved ? `<i class="road-star">${ICON.star}</i>` : ''}`;
                    host.append(sign);
                }
                lastStation = day.station;
            }
            const node = document.createElement('button'); node.type = 'button';
            node.className = `road-day ${day.done ? 'done' : day.now ? 'now' : 'future'} side-${index % 2 ? 'b' : 'a'} type-${day.type}`;
            node.style.setProperty('--c', dayColor(day, list)); node.style.setProperty('--i', index);
            node.innerHTML = `<span class="road-dot">${day.future ? ICON.lock : dayIcon(day, list)}${day.done ? `<i class="road-check">${ICON.check}</i>` : ''}</span><span class="road-label">${escape(dayTitle(day))}${day.done ? `<small>${new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'short' }).format(new Date(day.done))}</small>` : day.now ? '<small>نحن هنا</small>' : ''}</span>`;
            node.setAttribute('aria-label', `${dayTitle(day)}${day.done ? '، تم' : day.now ? '، اليوم' : '، لاحقاً'}`);
            if (day.future) node.disabled = true;
            else node.onclick = () => day.now ? show('today') : openDone(day, list);
            host.append(node);
        });
        $('#road-empty').hidden = !!days.length;
        requestAnimationFrame(() => host.querySelector('.road-day.now')?.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }));
    }
    function cards(keys) {
        return keys.map(key => byKey.get(key)).filter(Boolean).map(item => `<figure class="road-card"><img src="${escape(item.image)}" alt="" loading="lazy"><figcaption>${escape(item.name)}</figcaption></figure>`).join('');
    }
    function gamesList(games) { return games.map(mode => `<li>${GAME[mode][1]}<span>${GAME[mode][0]}</span></li>`).join(''); }
    function openDone(day, list) {
        const sheet = $('#road-sheet');
        sheet.querySelector('.road-sheet-body').innerHTML = `<h2>${escape(dayTitle(day))}</h2><div class="road-cards">${cards(day.keys)}</div>
            ${day.wrong?.length ? `<p class="road-note">${day.type === 'review' ? 'هالكلمات رجعت على الطريق:' : 'احتجنا مساعدة بـ'} ${day.wrong.map(key => escape(byKey.get(key)?.name)).join('، ')}</p>` : '<p class="road-note good">كل الكلمات تمام</p>'}`;
        sheet.showModal();
    }
    function renderToday(map, list, next) {
        const host = $('#today-card'), age = ageYears(), size = SIZE[P.level()] || 2;
        if (!next || !next.keys?.length) { host.innerHTML = `<p class="today-empty">${therapist() ? 'اختر أهداف الخطة أو مستوى الطفل لتبدأ الطريق.' : 'المعالج يجهّز الطريق. ارجعوا قريباً.'}</p>`; return; }
        const station = stationOf(list, next.station), minutes = Math.max(4, next.games.length * (size + 1));
        const lead = next.type === 'review' ? 'يوم المراجعة: اختباران قصيران لكل كلمات الأيام الماضية.'
            : next.type === 'repeat' ? 'نعيد الكلمات اللي صعبت بالمراجعة.' : station ? stationName(station) : '';
        host.style.setProperty('--c', dayColor(next, list));
        host.innerHTML = `<div class="today-head"><span class="today-icon">${dayIcon(next, list)}</span><div><h2>${escape(dayTitle(next))}</h2><p>${escape(lead)}</p></div></div>
            <div class="road-cards">${cards(next.keys)}</div>
            <ol class="today-games">${gamesList(next.games)}</ol>
            <p class="today-meta"><span>${size} ${size === 2 ? 'بطاقتان' : 'بطاقات'} بكل لعبة</span><span>حوالي ${minutes} دقائق</span>${age != null ? `<span>العمر: ${Math.floor(age)} ${Math.floor(age) <= 2 ? 'سنة' : 'سنوات'}</span>` : therapist() ? '<span class="today-warn">أضف تاريخ الميلاد في صفحة التقارير</span>' : ''}</p>
            <button type="button" class="today-start" data-start>${ICON.play}${next.planId ? 'نكمل' : 'يلا نبدأ'}</button>`;
        host.querySelector('[data-start]').onclick = () => start(map, next);
        renderWeek();
    }
    // The last 7 days: a dot for every day with practice (therapist or parents).
    function renderWeek() {
        const host = $('#today-week'), sessions = P.active()?.sessions || [];
        const byDay = new Map(); for (const session of sessions) { const d = String(session.date || session.started || '').slice(0, 10); if (d) byDay.set(d, (byDay.get(d) || 0) + 1); }
        const names = new Intl.DateTimeFormat('ar', { weekday: 'short' });
        host.innerHTML = Array.from({ length: 7 }, (_, i) => { const date = new Date(Date.now() - (6 - i) * 864e5), d = date.toISOString().slice(0, 10), count = byDay.get(d) || 0;
            return `<li class="${count ? 'on' : ''}${d === today() ? ' is-today' : ''}"><span>${names.format(date)}</span><i>${count ? ICON.check : ''}</i></li>`; }).join('');
    }
    function start(map, next) {
        const plan = P.active()?.plan;
        if (next.planId && plan?.id === next.planId) { location.href = P.planURL(); return; }
        const made = P.startPlan(next.keys, next.games, P.level(), { only: next.type === 'review', back: 'roadmap.html#today' });
        if (!made) return;
        const day = { ...next, planId: made.id, started: new Date().toISOString() }; delete day.now;
        if (map.list.at(-1) && !map.list.at(-1).done) map.list[map.list.length - 1] = day; else map.list.push(day);
        P.saveRoadmap(map); location.href = P.planURL();
    }

    function show(view) {
        for (const button of document.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed', String(button.dataset.view === view));
        $('#view-map').hidden = view !== 'map'; $('#view-today').hidden = view !== 'today';
        document.body.dataset.view = view;
        if (location.hash !== (view === 'today' ? '#today' : '')) history.replaceState(null, '', view === 'today' ? '#today' : location.pathname);
    }
    function render() {
        if (!P.active()) { $('#today-card').innerHTML = '<p class="today-empty">اختر الطفل أولاً.</p>'; return; }
        const map = load(), list = stations(), next = nextDay(map, list);
        const child = P.active(); $('#road-child').textContent = child.name;
        const chip = root.SuiteAccounts?.avatarFor?.(child); if (chip) $('#road-avatar').replaceChildren(chip);
        renderMap(map, list, next); renderToday(map, list, next);
    }
    function init() {
        for (const button of document.querySelectorAll('[data-view]')) button.onclick = () => show(button.dataset.view);
        $('#road-sheet').addEventListener('click', event => { if (event.target.matches('#road-sheet, [data-close]')) $('#road-sheet').close(); });
        show(location.hash === '#today' ? 'today' : 'map'); render();
        root.addEventListener('hashchange', () => show(location.hash === '#today' ? 'today' : 'map'));
        root.addEventListener('voc-therapist-change', render);
    }
    root.VocRoadMap = { TRACK, stations, nextDay, wordsFor, gamesForAge };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(globalThis);
