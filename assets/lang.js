/* The app's language: Arabic, or English (2026-12-31). First script of every page.
 * Arabic: only offers the switch. English: loads lang-en-data.js (written by previews/kalima-lessons/install-en.cjs), home-ideas-en.js
 * and lang-en.js before anything else on the page, and turns the page left to right.
 * The choice is kept on this device; ?lang=en or ?lang=ar in a link sets it too. Progress is kept apart per language (progress.js). */
(root => {
    'use strict';
    const KEY = 'voc-lang-v1', doc = root.document;
    let lang = 'ar';
    try {
        const asked = new URLSearchParams(root.location.search).get('lang');
        if (asked === 'ar' || asked === 'en') root.localStorage.setItem(KEY, asked);
        if (root.localStorage.getItem(KEY) === 'en') lang = 'en';
    } catch { }
    function set(next) { try { root.localStorage.setItem(KEY, next); } catch { return; } root.location.replace(root.location.pathname); }
    root.AppLang = { lang, set, t: s => s, mirror() { } };
    if (lang === 'en') {
        doc.documentElement.lang = 'en'; doc.documentElement.dir = 'ltr';
        doc.write('<script src="assets/lang-en-data.js"><\/script><script src="assets/lang-en.js"><\/script><script defer src="assets/home-ideas-en.js"><\/script>');
    }
    const style = doc.createElement('style');
    style.textContent = '.lang-switch{min-height:48px;padding:0 18px;border:1.5px solid #cfe3ef;border-radius:999px;background:#fff;color:#075985;font:700 1rem/1 Cairo,system-ui,sans-serif;cursor:pointer;white-space:nowrap;touch-action:manipulation}.lang-switch:active{background:#e6f4fb}.app-home-screen .lang-switch{margin:10px 0 12px}.speech-entry .lang-switch{position:absolute;inset-block-start:calc(14px + env(safe-area-inset-top));inset-inline-end:14px;z-index:3}'
        + (lang === 'en' ? '.app-home-shell .app-home-bar,.suite-account-list[role=list],.suite-account-browser,dialog.suite-account-dialog,.voc-plan-report{direction:ltr!important}.app-home-shell .app-home-tools.suite-toolbar{margin:0 0 0 auto!important;justify-content:flex-end!important}.game-header,.game-brand{direction:ltr!important}.text-right{text-align:left!important}.game-header.suite-toolbar .game-brand{order:-1!important;margin:0 auto 0 0!important}.game-page .check-label input[type=checkbox],#automation-dialog .route-switch{transform:scaleX(-1)}#nav-arrow-left i,#nav-arrow-right i,.game-back .fa-arrow-right{transform:scaleX(-1)}' : '');
    doc.head.append(style);
    function button() {
        const b = doc.createElement('button'), to = lang === 'en' ? 'ar' : 'en';
        b.type = 'button'; b.className = 'lang-switch'; b.lang = to; b.dir = to === 'en' ? 'ltr' : 'rtl'; b.dataset.noT = '';
        b.textContent = to === 'en' ? 'English' : 'العربية'; b.onclick = () => set(to); return b;
    }
    function place() {
        const line = doc.querySelector('.app-home-description'), entry = doc.querySelector('dialog.speech-entry');
        if (line && !doc.querySelector('.app-home-screen .lang-switch')) line.after(button());
        if (entry && !entry.querySelector('.lang-switch')) entry.append(button());
    }
    // The first screen is built later and rebuilt after a wrong number.
    doc.addEventListener('DOMContentLoaded', () => { if (!doc.querySelector('.app-home-description')) return; place(); new MutationObserver(place).observe(doc.body, { childList: true, subtree: true }); });
})(globalThis);
