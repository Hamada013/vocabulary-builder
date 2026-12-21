/* «أهداف اليوم» (2026-12-21): for the therapist only, after a child account opens (and once a day per child).
 * The app picks today's goals from the child's plan (the first unachieved road-map stations), shows each goal's
 * pictures and games for the account level, lets the therapist turn a goal off or pick another goal of the plan,
 * and «ابدأ اليوم» builds the road day from the chosen goals and opens its first game. Parents never see it.
 * Needs assets/road-map.js (VocRoadMap) on the page. */
((root) => {
    'use strict';
    const P = root.VocProgress, G = root.InterventionGoals;
    const SHOWN = 'voc-today-goals-v1', SWITCHED = 'voc-today-goals-switched';
    const LEVEL_NAME = { easy: 'سهل', moderate: 'متوسط', advanced: 'متقدم' };
    const PICTURES = n => n === 2 ? 'صورتان' : `${n} صور`;
    const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const day = () => new Date().toISOString().slice(0, 10);
    const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const ICON = { close: svg('<path d="m6 6 12 12M18 6 6 18"/>'), tick: svg('<path d="m5 12 4.5 4.5L19 7"/>'), chevron: svg('<path d="m6 9 6 6 6-6"/>') };

    const parent = () => { try { return JSON.parse(localStorage.getItem('speech-entry-v1'))?.mode === 'parent'; } catch { return false; } };
    const therapist = () => !parent() && !!P?.therapist?.();
    function shownToday(id) { try { return JSON.parse(localStorage.getItem(SHOWN))?.[id] === day(); } catch { return false; } }
    function markShown(id) { try { const all = JSON.parse(localStorage.getItem(SHOWN)) || {}; all[id] = day(); localStorage.setItem(SHOWN, JSON.stringify(all)); } catch { /* private mode */ } }

    let dialog, state;
    function build() {
        dialog = document.createElement('dialog'); dialog.className = 'today-goals'; dialog.setAttribute('aria-labelledby', 'today-goals-title');
        dialog.innerHTML = `<div class="tg-body"><header><img src="images/logo.webp" alt=""><div><h2 id="today-goals-title"></h2><small data-tg-sub></small></div>
            <button type="button" class="tg-icon" data-tg-close aria-label="إغلاق">${ICON.close}</button></header>
            <div data-tg-goals></div>
            <button type="button" class="tg-more" data-tg-more aria-expanded="false"></button><div class="tg-more-list" data-tg-list hidden></div>
            <p class="tg-note" data-tg-note role="status"></p>
            <div class="tg-actions"><button type="button" class="tg-start" data-tg-start>ابدأ اليوم</button><button type="button" class="tg-later" data-tg-close>لاحقاً</button></div></div>`;
        document.body.append(dialog);
        dialog.addEventListener('click', event => {
            if (event.target === dialog || event.target.closest('[data-tg-close]')) { dialog.close(); return; }
            const toggle = event.target.closest('[data-tg-toggle]'); if (toggle) { flip(toggle.dataset.tgToggle); return; }
            const pick = event.target.closest('[data-tg-pick]'); if (pick) { state.chosen.push(pick.dataset.tgPick); state.shown.push(pick.dataset.tgPick); render(); return; }
            if (event.target.closest('[data-tg-more]')) { state.more = !state.more; render(); return; }
            if (event.target.closest('[data-tg-start]')) begin();
        });
    }
    function flip(id) {
        state.chosen = state.chosen.includes(id) ? state.chosen.filter(other => other !== id) : [...state.chosen, id];
        render();
    }
    // Words and games of one goal for today, at the goal's picture count or the account level.
    function plan(id) {
        const R = root.VocRoadMap, station = state.stations.find(s => s.id === id), size = R.TRACK[id]?.[2] || R.SIZE[P.level()] || 2;
        return { size, keys: R.wordsFor(station, state.map, size), games: R.TRACK[id]?.[1] || [] };
    }
    function goalCard(station) {
        const on = state.chosen.includes(station.id), today = on ? plan(station.id) : null, color = root.VocRoadMap.COLORS[station.long] || '#0ea5e9';
        const pictures = today ? today.keys.map(key => root.VOC_GAME_DATA.categories.flatMap(c => c.items).find(item => item.key === key)).filter(Boolean) : [];
        return `<article class="tg-goal${on ? ' on' : ''}" style="--c:${color}">
            <button type="button" class="tg-tick" data-tg-toggle="${station.id}" aria-pressed="${on}" aria-label="${on ? 'إيقاف' : 'اختيار'} الهدف: ${escape(station.text)}">${on ? ICON.tick : ''}</button>
            <div><small>${escape(station.title)}</small><b>${escape(station.text)}</b></div>
            <span class="tg-pct" dir="ltr">${station.percent == null ? '—' : `${station.percent}%`}</span>
            <span class="tg-meter" aria-hidden="true"><i style="width:${station.percent || 0}%"></i></span>
            ${today ? `<div class="tg-today">${pictures.map(item => `<img src="${escape(item.image)}" alt="${escape(item.name)}">`).join('')}<span>${today.games.map(mode => root.VocRoadMap.GAME[mode]?.[0]).filter(Boolean).join(' · ')}</span></div>` : ''}
        </article>`;
    }
    function render() {
        const child = P.active(), level = P.level();
        dialog.querySelector('#today-goals-title').textContent = `أهداف اليوم · ${child.name}`;
        dialog.querySelector('[data-tg-sub]').textContent = `من خطة ${child.name} · المستوى ${LEVEL_NAME[level] || 'سهل'}: ${PICTURES(root.VocRoadMap.SIZE[level] || 2)} في كل لعبة`;
        dialog.querySelector('[data-tg-goals]').innerHTML = state.shown.map(id => state.stations.find(s => s.id === id)).filter(Boolean).map(goalCard).join('');
        const others = state.stations.filter(s => !state.shown.includes(s.id));
        const more = dialog.querySelector('[data-tg-more]'), list = dialog.querySelector('[data-tg-list]');
        more.hidden = !others.length; more.innerHTML = `<span>أهداف أخرى في الخطة (${others.length})</span>${ICON.chevron}`; more.setAttribute('aria-expanded', String(state.more));
        list.hidden = !state.more || !others.length;
        list.innerHTML = others.map(s => `<button type="button" data-tg-pick="${s.id}"><span>${escape(s.text)} <small>· ${escape(s.title)}</small></span><span dir="ltr">${s.percent == null ? '—' : `${s.percent}%`}</span></button>`).join('');
        dialog.querySelector('[data-tg-start]').disabled = !state.chosen.length;
        dialog.querySelector('[data-tg-note]').textContent = state.chosen.length ? '' : 'اختر هدفاً واحداً على الأقل.';
    }
    function begin() {
        const R = root.VocRoadMap, map = state.map, parts = state.chosen.map(id => ({ id, ...plan(id) }));
        const keys = [...new Set(parts.flatMap(part => part.keys))], games = [...new Set(parts.flatMap(part => part.games))];
        if (!keys.length) return;
        const size = Math.max(...parts.map(part => part.size));
        const n = map.list.filter(d => d.type !== 'review').length + 1;
        const next = { type: 'learn', n, station: parts[0].id, stations: parts.map(part => part.id), size, keys, games };
        if (map.list.at(-1) && !map.list.at(-1).done) map.list.pop(); // today's choice replaces a day not started yet
        dialog.close(); R.start(map, next);
    }
    function show(force = false) {
        if (!P?.active() || !therapist() || !root.VocRoadMap) return;
        const child = P.active();
        if (!force && shownToday(child.id)) return;
        if (document.querySelector('dialog[open]')) { setTimeout(() => show(force), 1500); return; } // after the welcome or sign-in windows
        const R = root.VocRoadMap, map = R.load(), stations = R.stations();
        const last = map.list.at(-1);
        if (last?.done && String(last.done).slice(0, 10) === day()) { markShown(child.id); return; } // today's training is done
        const open = stations.filter(s => !s.achieved);
        if (!open.length) return;
        const started = last && !last.done && last.planId ? (last.stations || [last.station]).filter(id => open.some(s => s.id === id)) : [];
        const chosen = started.length ? started : open.slice(0, 2).map(s => s.id);
        state = { map, stations: open, chosen, shown: [...chosen], more: false };
        if (!dialog) build();
        render(); markShown(child.id); dialog.showModal(); dialog.querySelector('[data-tg-start]').focus();
    }
    root.addEventListener('voc-profile-beforechange', () => { try { sessionStorage.setItem(SWITCHED, '1'); } catch {} });
    function init() {
        let switched = false; try { switched = sessionStorage.getItem(SWITCHED) === '1'; sessionStorage.removeItem(SWITCHED); } catch {}
        setTimeout(() => show(switched), 900);
        root.addEventListener('voc-therapist-change', () => { if (therapist()) show(); });
    }
    root.VocTodayGoals = { show: () => show(true) };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(globalThis);
