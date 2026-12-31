/* Whose device this is, and who the child is (2026-12-26). Identical copy in every app; loaded first in the <head> of
 * every page, before anything is drawn: <script src="assets/suite-child.js"></script>
 *
 * The family's device: once the parents opened their child («لوحة طفلي», or an app's start screen with the name and the
 * number), nothing of the therapist is ever shown in any app: no lock, no code box, no accounts list or switching, no
 * plan, report or clinic buttons. Therapist marks left on the device count as closed, and a window that asks for the
 * code or lists accounts is closed at once. The therapist can still open such a device: 013 in the number box of the
 * start screen (after signing the child out on the board).
 *
 * A specialist's device (2026-12-31, the specialists' portal hamada013.github.io/apps/pro/): the opposite. The therapist
 * mode counts as open in every app, so there is no lock and no code to show; the clinic's cloud button is hidden too.
 *
 * The child: boy or girl and date of birth are chosen once, on the clinic board (the child's account card), and reach
 * every app with the sync (assets/speech-sync.js), so each app can speak to a boy or a girl and open the right version.
 *   SuiteChild.family        true on a family's device
 *   SuiteChild.pro           true on a specialist's device; SuiteChild.clinician(name) is the name to write on a report:
 *                            the specialist's there, the given one (the app's own) everywhere else
 *   SuiteChild.of(name)      { gender: 'male' | 'female' | '', birth: 'YYYY-MM-DD' | '', age: years | null,
 *                              group: 'child' (0–12) | 'teen' (13–17) | 'adult' (18+) | '' }, the case history's groups
 *   SuiteChild.active()      the same for the parents' child; in therapist mode for the open account
 *   SuiteChild.sentHome(app, childId, text)   the message the therapist sent home; the sync takes it to the parents' board
 *   SuiteChild.learn(list)   called by the sync with the clinic's children; «suite-child» fires when something changed */
((root) => {
    'use strict';
    if (root.SuiteChild) return;
    const PROFILE = 'speech-child-profile-v1', ENTRY = 'speech-entry-v1', VIEW = 'suite-family-view', NOTES = 'speech-home-note-v1', doc = root.document, page = doc?.documentElement;
    // «معاينة» on the clinic board: in that tab only, the therapist sees the apps exactly as this child's family does.
    // The tab keeps the child in sessionStorage; the therapist's own sign-in on this device is not touched.
    let looked = ''; try { looked = root.sessionStorage.getItem(VIEW) || ''; } catch {}
    const read = key => { try { return JSON.parse(root.localStorage.getItem(key)); } catch { return null; } };
    const plain = name => String(name || '').normalize('NFKC').replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
    const kind = value => /^(f|girl|أنث|انث|بنت)/i.test(value || '') ? 'female' : /^(m|boy|ذكر|صبي|ولد)/i.test(value || '') ? 'male' : '';

    // ---- The child ----
    function age(birth, now = new Date()) {
        const b = /^\d{4}-\d{2}-\d{2}/.test(birth || '') ? new Date(birth.slice(0, 10) + 'T12:00') : null; if (!b || Number.isNaN(b.getTime()) || b > now) return null;
        return now.getFullYear() - b.getFullYear() - (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate()) ? 1 : 0);
    }
    // The group chosen by hand on the clinic board comes first (a boy of 11 may use the older version); else the age.
    const group = (child, years = age(child?.birth)) => ['child', 'teen', 'adult'].includes(child?.group) ? child.group : years == null ? '' : years < 13 ? 'child' : years < 18 ? 'teen' : 'adult';
    const view = child => ({ gender: kind(child?.gender), birth: child?.birth || '', age: age(child?.birth), group: group(child) });
    function of(name) {
        const wanted = plain(name), same = Object.values(read(PROFILE) || {}).filter(child => plain(child.name) === wanted);
        return view(wanted && same.length === 1 ? same[0] : null); // two children with one name: nothing is guessed
    }
    function active() {
        const entry = read(ENTRY);
        if (entry?.mode === 'parent' && entry.child) { const saved = looked ? null : (read(PROFILE) || {})[entry.child.id]; return view({ ...entry.child, ...(saved || {}) }); }
        return of(root.InterventionGoals?.APP?.progress?.()?.active?.()?.name);
    }
    function learn(list) {
        const now = {}; for (const child of list || []) if (child?.id && (child.gender || child.birth || child.group)) now[child.id] = { name: child.name, gender: kind(child.gender), birth: child.birth || '', group: child.group || '' };
        const text = JSON.stringify(now); try { if (root.localStorage.getItem(PROFILE) === text) return false; root.localStorage.setItem(PROFILE, text); } catch { return false; }
        root.dispatchEvent?.(new Event('suite-child')); return true;
    }

    // The last message sent home from each app; assets/speech-sync.js sends it with the child, never from a family's device.
    function sentHome(app, childId, text) {
        if (api.family || !app || !childId || !String(text || '').trim()) return;
        const all = read(NOTES) || {}; (all[app] ||= {})[childId] = { at: new Date().toISOString(), text: String(text).trim().slice(0, 2500) };
        try { root.localStorage.setItem(NOTES, JSON.stringify(all)); } catch {}
    }

    // ---- The family's device ----
    const api = root.SuiteChild = { family: false, pro: false, clinician: name => (api.pro && read(ENTRY)?.specialist?.name) || name, of, active, learn, age, group, sentHome, check };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (!page) return;
    const mark = key => /-therapist(-v\d+)?$/.test(key) && key !== 'speech-dashboard-therapist';
    let guarded = false;
    function guard() {
        const S = root.Storage?.prototype; if (guarded || !S) return; guarded = true;
        const get = S.getItem, set = S.setItem;
        S.getItem = function (key) { return api.family && mark(key) ? null : api.pro && mark(key) ? 'on' : looked && key === ENTRY ? looked : get.call(this, key); };
        S.setItem = function (key, value) { if (!((api.family || api.pro) && mark(key)) && !(looked && key === ENTRY)) set.call(this, key, value); };
    }
    const HIDDEN = ['[data-therapist]', '.voc-therapist-switch', '.lock-switch', '#therapist-lock', '[data-suite-control="therapist"]', '[data-tab-therapist]', '.suite-sheet-lock',
        '[data-open-plan]', '[data-suite-control="plan"]', '[data-speech-sync]', '.speech-sync-section', '[data-suite-control="report"]', '[data-suite-control="end"]', '.reports-link', '#ff-report', '#bw-report', '#open-report',
        '[data-suite-control="profile"]', '[data-suite-control="accounts"]', '#ff-accounts', '#bw-accounts', '#account', '#accountsButton', '[data-family-hide]'];
    // With the test tile gone, the last tile of a two-column home takes the whole row; one icon left stays beside the name.
    const STYLE = HIDDEN.map(sel => `html.suite-family ${sel}`).join(',') + '{display:none!important}'
        + 'html.suite-family .app-home-actions:has(>[data-family-hide])>:last-child,html.suite-family #start-practice{grid-column:1/-1}'
        + 'html.suite-family .app-home-bar>.app-home-tools{flex:0 1 auto;width:auto;margin-inline-start:auto;justify-content:flex-end}';
    const PRIVATE = 'input[type="password"],.suite-account-browser';
    // A specialist's device: no lock (it is always open), no cloud. The footer's tools button shows a wrench, not a lock.
    const TOOL = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M14.5 6.500a4 4 0 0 1 5-2.300L17 6.700l.6 2 2 .6 2.300-2.300a4.500 4.500 0 0 1-6 5.300L8.500 19.700a2 2 0 0 1-3-3L13 9.500a4.500 4.500 0 0 1 1.500-3z'/%3E%3C/svg%3E\") center/contain no-repeat";
    const PRO = ['[data-therapist]', '.voc-therapist-switch', '.lock-switch', '#therapist-lock', '[data-suite-control="therapist"]', '.suite-sheet-lock', '[data-speech-sync]', '[data-lock]', '.suite-delete', '[data-pro-hide]'];
    const PRO_STYLE = PRO.map(sel => `html.suite-pro ${sel}`).join(',') + '{display:none!important}'
        // The articulation test inside the articulation apps is an assessment: only when the owner opened it.
        + 'html.suite-pro-notest .test-card{display:none!important}'
        + '.suite-pro-portal{display:grid;place-items:center;min-height:50px;margin:0 0 12px;border-radius:15px;background:#e2eef3;color:#1f5f6e;font:inherit;font-weight:800;text-decoration:none}'
        + `html.suite-pro [data-tab-therapist] i svg{display:none}html.suite-pro [data-tab-therapist] i::before{content:"";display:block;width:26px;height:26px;background:currentColor;-webkit-mask:${TOOL};mask:${TOOL}}html.suite-pro .foot [data-tools] svg,html.suite-pro nav [data-tools] svg{display:none}html.suite-pro nav [data-tools]::before{content:"";display:block;width:26px;height:26px;margin-inline:auto;background:currentColor;-webkit-mask:${TOOL};mask:${TOOL}}`;
    // A window of the therapist's never stays open here, whatever opened it.
    const shut = () => { if (api.family) for (const box of doc.querySelectorAll('dialog[open]')) if (box.matches('.voc-therapist,.voc-plan,.speech-sync') || box.querySelector(PRIVATE)) box.close(); };
    // The children's window: a way back to the portal, where children are chosen and added.
    const PORTAL = 'https://hamada013.github.io/apps/pro/';
    function wayBack() {
        if (!api.pro) return;
        for (const list of doc.querySelectorAll('.suite-account-browser')) if (!list.querySelector('.suite-pro-portal')) {
            const a = doc.createElement('a'); a.className = 'suite-pro-portal'; a.href = PORTAL; a.textContent = page.lang === 'en' ? 'The portal' : 'البوابة'; list.prepend(a);
        }
    }
    let linking = false;
    let watching = false;
    /** Reads the device's state again (after the start screen opened or closed an account). */
    function check() {
        if (looked) guard();
        const entry = read(ENTRY), theirs = entry?.mode === 'parent';
        api.pro = entry?.mode === 'specialist'; page.classList.toggle('suite-pro', api.pro);
        if (api.pro) {
            const test = /English-speech-artic/.test(root.location?.pathname || '') ? 'english-articulation-test' : 'articulation-test', who = entry.specialist || {};
            page.classList.toggle('suite-pro-notest', !(who.assess && (who.forms || []).includes(test)));
            if (!linking) { linking = true; new MutationObserver(wayBack).observe(page, { subtree: true, childList: true }); }
        }
        if (api.pro) { guard(); if (!doc.getElementById('suite-pro-style')) { const tag = doc.createElement('style'); tag.id = 'suite-pro-style'; tag.textContent = PRO_STYLE; (doc.head || page).append(tag); } }
        api.family = theirs || (!entry && read('speech-sync-state-v1')?.role === 'parents');
        page.classList.toggle('suite-family', api.family); if (!theirs) doc.body?.classList.remove('speech-parent');
        if (!api.family) return false;
        guard();
        if (!doc.getElementById('suite-family-style')) { const tag = doc.createElement('style'); tag.id = 'suite-family-style'; tag.textContent = STYLE; (doc.head || page).append(tag); }
        if (theirs) { const body = () => doc.body?.classList.add('speech-parent'); if (doc.body) body(); else doc.addEventListener('DOMContentLoaded', body, { once: true }); }
        if (!watching) { watching = true; new MutationObserver(shut).observe(page, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] }); }
        shut(); return true;
    }
    check();
})(globalThis);
