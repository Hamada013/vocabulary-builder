/* Shared bottom footer bar + therapist info card (2026-11-29). Identical copy in every app; each app sets its tabs.
 *
 * <script defer src="assets/suite-footer.js" data-tabs='[TAB, …]' data-therapist="SEL" data-tools="SEL, SEL"
 *         data-hide="SEL, SEL" data-card="SEL"></script>
 * TAB = {"label":"الألعاب","icon":"games","go":"SEL" | "href":"games.html" | "items":["SEL", …],"parent":true}
 *   go: clicks that existing button (the app keeps its own behaviour); href: opens a page; items: a small sheet of buttons.
 *   parent:false hides the tab in parent mode; therapist:false hides it outside parent mode; keep:true leaves the original button visible (e.g. a big home card). Home (first) and المعالج (last) are always added.
 * A selector may end in @text to pick the button whose label or aria-label contains that text.
 * Parent mode (parents signed in with name + number, assets/speech-entry.js) shows a reduced footer: no therapist sheet,
 * no accounts, no parent:false tabs. Header buttons the footer took over are hidden (data-suite-moved) but still work. */
(function (root) {
    'use strict';
    const cfg = root.document?.currentScript?.dataset || {};
    const WHATSAPP = '963988451245', SITE = 'https://ahmadghanem-slp.pages.dev';
    const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const ICON = {
        home: svg('<path d="M3 11 12 4l9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>'),
        grid: svg('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'),
        play: svg('<circle cx="12" cy="12" r="8.5"/><path d="M10 8.5v7l5.5-3.5z"/>'),
        games: svg('<path d="M7 8h10a4 4 0 0 1 4 4v1.5a3.5 3.5 0 0 1-6.2 2.2L14 15h-4l-.8.7A3.5 3.5 0 0 1 3 13.5V12a4 4 0 0 1 4-4z"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="16" cy="11.5" r=".8" fill="currentColor"/><circle cx="17.5" cy="13.5" r=".8" fill="currentColor"/>'),
        map: svg('<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>'),
        child: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="10.5" r=".8" fill="currentColor"/><circle cx="15" cy="10.5" r=".8" fill="currentColor"/><path d="M8.8 14.5c1.8 1.8 4.6 1.8 6.4 0"/>'),
        sound: svg('<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/>'),
        house: svg('<path d="M4 11 12 5l8 6v8.5H4z"/><path d="M9.5 19.5V15a2.5 2.5 0 0 1 5 0v4.5"/>'),
        star: svg('<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z"/>'),
        report: svg('<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/><path d="M9.5 18v-3M12.5 18v-6M15.5 18v-4"/>'),
        wind: svg('<path d="M3 9h11a3 3 0 1 0-3-3"/><path d="M3 15h15a3 3 0 1 1-3 3"/><path d="M3 12h7"/>'),
        book: svg('<path d="M4 5.5A2 2 0 0 1 6 4h13v14H6a2 2 0 0 0-2 2z"/><path d="M4 20V5.5M8 8h7"/>'),
        lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
        open: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>'),
        chat: svg('<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9.2 9.3c.3 2 1.6 3.4 3.6 4.1l1.1-1.1 1.8.8-.4 1.6c-3.4.2-6.6-3-6.4-6.4l1.6-.4.8 1.8z"/>'),
        globe: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 2.5 14.5 0 17M12 3.5c-2.5 2.5-2.5 14.5 0 17"/>')
    };
    const ours = el => !!el.closest('.suite-footer,.suite-sheet,.suite-card');
    const label = el => `${el.getAttribute('aria-label') || ''} ${el.title || ''} ${el.textContent || ''}`;
    // Selector, optionally ending in @text (match by visible label or aria-label).
    function all(spec) {
        const out = [];
        for (const part of String(spec || '').split(/,(?![^\[]*\])/).map(s => s.trim()).filter(Boolean)) {
            const at = part.lastIndexOf('@'), sel = at > 0 ? part.slice(0, at) : part, text = at > 0 ? part.slice(at + 1) : '';
            let found = []; try { found = [...document.querySelectorAll(sel)]; } catch {}
            out.push(...found.filter(el => !ours(el) && (!text || label(el).includes(text))));
        }
        return out;
    }
    const one = spec => all(spec)[0] || null;
    const press = el => { if (!el) return false; el.click(); return true; };

    let tabs = []; try { tabs = JSON.parse(cfg.tabs || '[]'); } catch { console.warn('suite-footer: data-tabs is not valid JSON'); }
    if (!cfg.tabs) tabs = [
        { label: 'الأنشطة', icon: 'grid', go: '[data-suite-control="activities"]' },
        { label: 'الطفل', icon: 'child', go: '[data-suite-control="profile"]', parent: false }
    ];
    const THERAPIST = cfg.therapist || '[data-therapist]';
    const TOOLS = cfg.tools || '[data-open-plan],[data-speech-sync],[data-suite-control="report"],[data-suite-control="end"]';
    const parentMode = () => { if (document.body?.classList.contains('speech-parent')) return true; try { return JSON.parse(localStorage.getItem('speech-entry-v1'))?.mode === 'parent'; } catch { return false; } };
    const isOpen = () => !!one(THERAPIST)?.matches('[aria-pressed="true"]') || document.documentElement.classList.contains('suite-therapist-on');

    let bar = null, sheet = null;
    function mark() {
        const parent = parentMode();
        document.documentElement.classList.toggle('suite-parent', parent);
        const move = el => { if (!el.hasAttribute('data-suite-moved')) el.setAttribute('data-suite-moved', ''); };
        for (const tab of tabs) { if (tab.go && !tab.keep) all(tab.go).forEach(move); if (tab.items && tab.hideItems !== false) tab.items.forEach(sel => all(sel).forEach(move)); }
        // The 013 lock stays in the header (2026-11-30); the footer tab is a second way to it.
        [...all(TOOLS), ...all(cfg.hide)].forEach(move);
        if (bar) {
            bar.querySelectorAll('[data-tab]').forEach(button => {
                const tab = tabs[button.dataset.tab];
                const hide = !!((parent && tab.parent === false) || (!parent && tab.therapist === false) || (tab.go && !one(tab.go)) || (tab.items && !tab.items.some(one)));
                if (button.hidden !== hide) button.hidden = hide;
            });
            const t = bar.querySelector('[data-tab-therapist]'), on = isOpen();
            const hideT = parent && cfg.parentLock === undefined; if (t.hidden !== hideT) t.hidden = hideT;
            // Only touch the DOM when something changed, so the observer below does not loop.
            if (t.classList.contains('on') !== on || !t.dataset.state) {
                t.dataset.state = on ? 'open' : 'locked'; t.querySelector('i').innerHTML = on ? ICON.open : ICON.lock; t.classList.toggle('on', on);
                t.setAttribute('aria-label', on ? 'المعالج: مفتوح' : 'المعالج: مقفل');
            }
        }
        card(); streak();
    }
    // 2026-12-01: a gentle streak on the home screen — consecutive days (ending today or yesterday) with 2+ minutes of
    // practice in this app, from the usage that assets/speech-sync.js counts. Shown from 2 days; nothing is ever taken away.
    function streak() {
        if (!bar) return;
        const app = document.querySelector('script[src*="speech-sync"][data-app]')?.dataset.app, kid = root.InterventionGoals?.APP?.progress?.()?.active?.();
        let days = 0;
        try {
            const mine = JSON.parse(localStorage.getItem('speech-usage-v1'))?.[app]?.[kid?.id] || {}, key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            const d = new Date(); if (!((mine[key(d)] || 0) >= 120)) d.setDate(d.getDate() - 1);
            while ((mine[key(d)] || 0) >= 120) { days++; d.setDate(d.getDate() - 1); }
        } catch {}
        let pill = document.querySelector('.suite-streak');
        const home = bar.querySelector('button'), badge = home?.querySelector('.suite-streak');
        if (days < 2) { badge?.remove(); home?.removeAttribute('data-streak'); return; }
        if (badge?.dataset.days === String(days)) return;
        const b = badge || Object.assign(document.createElement('b'), { className: 'suite-streak' }); b.dataset.days = days; b.textContent = days.toLocaleString('ar-EG');
        home.querySelector('i').append(b); home.dataset.streak = days;
        home.setAttribute('aria-label', `الرئيسية · ${days.toLocaleString('ar-EG')} أيام متتالية`); home.title = home.getAttribute('aria-label');
    }

    function openSheet(title, buttons) {
        sheet?.remove();
        sheet = document.createElement('dialog'); sheet.className = 'suite-sheet'; sheet.dir = 'rtl'; sheet.setAttribute('aria-label', title);
        const list = document.createElement('div'); list.className = 'suite-sheet-list';
        for (const [name, icon, fn, cls] of buttons) {
            const b = document.createElement('button'); b.type = 'button'; if (cls) b.className = cls;
            if (icon) b.append(typeof icon === 'string' ? Object.assign(document.createElement('span'), { innerHTML: icon }).firstChild : icon);
            b.append(name); b.onclick = () => { sheet.close(); fn(); setTimeout(mark, 60); }; list.append(b);
        }
        sheet.innerHTML = `<h2>${title}</h2>`; sheet.append(list);
        sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
        sheet.addEventListener('close', () => sheet?.remove());
        document.body.append(sheet); sheet.showModal();
    }
    const asButton = el => [(el.getAttribute('aria-label') || el.title || el.textContent || '').replace(/\s+/g, ' ').trim().split(' · ')[0], el.querySelector('svg')?.cloneNode(true), () => press(el)];

    function goHome() {
        document.querySelectorAll('dialog[open]').forEach(d => { if (!ours(d)) d.close(); });
        if (cfg.homeGo && press(one(cfg.homeGo))) return;
        const home = cfg.home || 'index.html', here = location.pathname.split('/').pop() || 'index.html';
        if (here === home.split('/').pop()) root.scrollTo({ top: 0, behavior: 'smooth' }); else location.href = home;
    }
    function therapist() {
        if (!isOpen()) { press(one(THERAPIST)); return; }
        const tools = all(TOOLS).filter(el => !el.hidden).map(asButton).filter(t => t[0]);
        openSheet('أدوات المعالج', [...tools, ['قفل وضع المعالج', ICON.lock, () => press(one(THERAPIST)), 'suite-sheet-lock']]);
    }
    function run(tab) {
        if (tab.href) { location.href = tab.href; return; }
        if (tab.go) { press(one(tab.go)); return; }
        if (tab.items) openSheet(tab.label, tab.items.map(one).filter(Boolean).map(asButton));
    }

    // The therapist card on the home screen: placed above the app's contact (email) line, or where data-card says.
    function card() {
        if (document.querySelector('.suite-card')) return;
        const anchor = cfg.card ? one(cfg.card) : document.querySelector('a[href^="mailto:slp.ahmadghanem"]')?.closest('footer,p,div,section');
        if (!anchor) return;
        const box = document.createElement('section'); box.className = 'suite-card'; box.dir = 'rtl'; box.setAttribute('aria-label', 'المعالج');
        box.innerHTML = `<p class="suite-card-name" dir="rtl">اختصاصي الكلام واللغة<br>أحمد غانم</p>
            <a href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener" aria-label="واتساب +963 988 451 245" title="واتساب">${ICON.chat}</a>
            <a href="${SITE}" target="_blank" rel="noopener" aria-label="الموقع ahmadghanem-slp.pages.dev" title="الموقع">${ICON.globe}</a>`;
        if (cfg.cardInside !== undefined) anchor.append(box); else anchor.before(box);
        // Only this card on the home screen: hide the old contact line with the email (just the link if it shares a block with the card).
        document.querySelectorAll('a[href^="mailto:slp.ahmadghanem"]').forEach(a => {
            if (a.closest('.suite-card')) return;
            // 2026-11-30: also the name/«Latakia» lines around it, so only the card is left.
            const wrap = a.closest('footer') || a.closest('p');
            if (!wrap) { a.style.display = 'none'; return; }
            if (!wrap.contains(box)) { wrap.style.display = 'none'; return; }
            [...wrap.children].forEach(el => { if (!el.contains(box) && !box.contains(el)) el.style.display = 'none'; });
            [...wrap.childNodes].forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) n.textContent = ''; });
        });
    }

    function init() {
        bar = document.createElement('nav'); bar.className = 'suite-footer'; bar.dir = 'rtl'; bar.setAttribute('aria-label', 'التنقل');
        const tab = (icon, text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<i>${ICON[icon] || ICON.grid}</i><span>${text}</span>`; b.onclick = () => { fn(); setTimeout(mark, 60); }; return b; };
        bar.append(tab('home', 'الرئيسية', goHome));
        tabs.forEach((t, i) => { const b = tab(t.icon, t.label, () => run(t)); b.dataset.tab = i; bar.append(b); });
        const th = tab('lock', 'المعالج', therapist); th.dataset.tabTherapist = ''; bar.append(th);
        document.body.append(bar); document.documentElement.classList.add('suite-footer-on');
        mark();
        new MutationObserver(() => { clearTimeout(init.t); init.t = setTimeout(mark, 80); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden', 'class'] });
        root.addEventListener('voc-therapist-change', () => setTimeout(mark, 30));
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(globalThis);
