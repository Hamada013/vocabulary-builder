/* The start screen: the app opens locked until it knows who is using it. Identical in every speech app; the script tag
 * names its app: <script defer src="assets/speech-entry.js" data-app="voc"></script> (after speech-sync.js).
 *
 * - Parents never type a name, a number or a password (2026-12-26). The therapist sends one private link («مشاركة مع
 *   الأهل» on the clinic board): it opens «لوحة طفلي» signed in, and every app opened from there is signed in too, because
 *   the apps share this site's storage. #k=<key> on an app's own address works the same way. The start screen only says
 *   to open the link, with a box to paste it.
 * - Locked for now: when the therapist switches the access off, or turns this app off for the child, the app shows
 *   «مقفل الآن» with a WhatsApp button. It opens again by itself once the therapist switches it on. The lock itself is
 *   in the database rules (assets/speech-sync.js asks at the start and follows the child's page); this file only shows it.
 * - The therapist: 013, as before (opens every account; remembered on this device for every app on the site).
 * - Each child's account is valid until a date the therapist chooses (3, 6, 9 or 12 months).
 * - «عيادتي» (the therapist's clinic app, 2026-12-21): the therapist picks a child there once; in therapist mode every
 *   app then opens on that child (shared storage on this site, or #hub=<name>&at=<time>&apps=<ids> on the app's address
 *   when the app runs on its own). The child must be turned on for the app; a later switch inside the app still works.
 * - A family's device (assets/suite-child.js): the start screen has no «المعالج» button, and the apps show nothing of
 *   the therapist.
 * - A specialist's device (2026-12-31): a colleague opens their own link on the specialists' portal (apps/pro/). The
 *   portal keeps { mode: 'specialist', specialist: { id, name, apps, agreed, paused, until… } } here; every app chosen for
 *   them then opens straight away, as the therapist sees it, on the child picked in the portal. Locked, ended, not agreed
 *   yet, or an app that was not chosen: a screen says so.
 * - A copy of the app on someone else's website does not open: it only shows a link to the real one (2027-01-02). Own
 *   addresses, this computer and the home network are fine. */
((root) => {
    'use strict';
    const host = root.location?.hostname || '';
    if (host.includes('.') && !/hamada013|ahmadghanem|^[\d.]+$|\.(local|localhost|lan|home|test)$/i.test(host)) {
        const shut = () => { root.document.body.innerHTML = '<main style="position:fixed;inset:0;z-index:2147483647;display:grid;place-content:center;justify-items:center;gap:16px;padding:24px;background:#fff;color:#1d3b2f;font:600 20px/1.7 system-ui;text-align:center"><p lang="ar" dir="rtl" style="margin:0">هذه نسخة غير مرخّصة</p><p lang="en" dir="ltr" style="margin:0">This is an unlicensed copy</p><a style="padding:14px 28px;border-radius:16px;background:#1f7a55;color:#fff;text-decoration:none" href="https://ahmadghanem-slp.pages.dev">Ahmad Ghanem</a></main>'; };
        if (root.document.body) shut(); root.document.addEventListener('DOMContentLoaded', () => { shut(); root.setTimeout(shut, 1500); });
        return;
    }
    const HOME = root.document?.currentScript?.dataset.app || '', ENTRY_KEY = 'speech-entry-v1', LINK_KEY = 'speech-entry-key-v1', CODE = '013';
    const WHATSAPP = 'https://wa.me/963988451245', PORTAL = 'https://hamada013.github.io/apps/pro/', KIDS_KEY = 'speech-pro-children-v1';
    // The key in a private link, or typed on its own: 12 letters and digits (no 0/O, 1/I/L).
    const keyIn = text => (/(?:^|[#&?]k=)([A-HJ-NP-Z2-9]{12})(?![A-Za-z0-9])/i.exec(String(text || '').trim()) || [])[1]?.toUpperCase() || '';
    const read = () => { try { return JSON.parse(localStorage.getItem(ENTRY_KEY)); } catch { return null; } };
    const write = value => { try { localStorage.setItem(ENTRY_KEY, JSON.stringify(value)); } catch {} };
    const digits = value => String(value || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g, '');
    const normalizeName = name => String(name || '').normalize('NFKC').replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
    // The last digit checks the other five (same rule as the reports page), so a mistyped number is caught at once.
    const checkDigit = five => String([...five].reduce((sum, digit, index) => sum + Number(digit) * (index % 2 ? 3 : 1), 0) * 7 % 10);
    const validCode = code => /^\d{6}$/.test(code) && checkDigit(code.slice(0, 5)) === code[5];
    const progress = () => root.InterventionGoals?.APP?.progress?.();

    const svg = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    const LOCK = svg('<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>');
    const CSS = `
.speech-entry{position:fixed;inset:0;width:auto;height:auto;max-width:none;max-height:none;margin:0;border:0;border-radius:0;box-shadow:none;transform:none;display:grid;place-items:center;padding:20px;overflow:auto;background:radial-gradient(ellipse at top right,#e0f2fe,transparent 55%),radial-gradient(ellipse at bottom left,#dcfce7,transparent 50%),#f8fafc;color:#18394b;font-family:inherit}
.speech-entry::backdrop{background:#f8fafc}
.speech-entry form{width:min(380px,100%);display:grid;gap:14px;text-align:center}
.speech-entry-logo{width:min(150px,22dvh);height:min(150px,22dvh);margin:0 auto;object-fit:contain}
.speech-entry h1{margin:4px 0 8px;font-size:26px;font-weight:800;line-height:1.4}
.speech-entry input{width:100%;box-sizing:border-box;min-height:56px;padding:10px 16px;border:2px solid #dbe7ee;border-radius:18px;background:#fff;color:inherit;font:inherit;font-size:19px;text-align:center}
.speech-entry input[data-link]{direction:ltr}.speech-entry input[data-link]:placeholder-shown{direction:rtl}
.speech-entry a[data-write]{display:grid;place-items:center;min-height:56px;border-radius:18px;background:#0284c7;color:#fff;font-size:19px;font-weight:800;text-decoration:none}
.speech-entry [data-again]{background:#fff;color:#18394b;border:2px solid #dbe7ee}.speech-entry [data-again]:disabled{opacity:.6}
.speech-entry [data-other]{min-height:44px;background:none;color:#587082;font-size:16px;text-decoration:underline;text-underline-offset:5px}
.speech-entry-shut{display:grid;place-items:center;width:84px;height:84px;margin:4px auto 0;border-radius:50%;background:#e0f2fe;color:#0369a1}.speech-entry-shut svg{width:40px;height:40px}
.speech-entry input:focus{outline:none;border-color:#0284c7;box-shadow:0 0 0 4px #0284c726}
.speech-entry button{min-height:56px;border:0;border-radius:18px;font:inherit;font-size:19px;font-weight:800;cursor:pointer}
.speech-entry [data-enter]{background:#0284c7;color:#fff}.speech-entry [data-enter]:disabled{opacity:.6}
.speech-entry [data-therapist]{display:flex;align-items:center;justify-content:center;gap:10px;background:#fff;color:#18394b;border:2px solid #dbe7ee}.speech-entry [data-therapist] svg{width:22px;height:22px}
.speech-entry [role=alert]{min-height:1.5em;margin:0;color:#b42318;font-weight:700}
.speech-entry small{color:#587082;line-height:1.6}
.speech-entry .speech-entry-hello{margin:-6px 0 4px;font-size:18px;line-height:1.7;color:#35566b}
.speech-entry [data-therapist]{min-height:48px;margin:6px auto 0;padding:0 20px;font-size:16px;border-radius:999px}
.speech-entry [data-therapist-box]{display:grid;gap:10px;padding:14px;border-radius:20px;background:#fff;border:2px dashed #cfe0ea}
.speech-entry [hidden]{display:none!important}
@media (prefers-reduced-motion:no-preference){.speech-entry form>*{animation:speech-entry-up .45s cubic-bezier(.2,.8,.3,1) both}.speech-entry form>:nth-child(2){animation-delay:.06s}.speech-entry form>:nth-child(3){animation-delay:.12s}.speech-entry form>:nth-child(4){animation-delay:.18s}.speech-entry form>:nth-child(5){animation-delay:.24s}.speech-entry form>:nth-child(n+6){animation-delay:.3s}.speech-entry-logo{animation:speech-entry-pop .6s cubic-bezier(.2,.9,.3,1.3) both!important}}
@keyframes speech-entry-up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes speech-entry-pop{from{opacity:0;transform:scale(.6) rotate(-6deg)}to{opacity:1;transform:none}}
.speech-entry :focus-visible{outline:3px solid #0284c780;outline-offset:2px}
/* 2026-12-01: children come only from the reports page (+): no add row in any app's accounts window. */
form:has(.account-add-row){display:none!important}
body.speech-parent dialog form:has(input[placeholder="اسم الطفل"]),body.speech-parent .suite-account-tools,body.speech-parent .speech-sync-section{display:none!important}`;
    function style() { if (document.getElementById('speech-entry-style')) return; const tag = document.createElement('style'); tag.id = 'speech-entry-style'; tag.textContent = CSS; document.head.append(tag); }
    const logo = () => document.querySelector('header img, .brand img, img[src*="logo"]')?.src || document.querySelector('link[rel="apple-touch-icon"], link[rel="icon"]')?.href || '';
    const title = () => String(document.title || '').split('·')[0].trim();

    // ---- The locked screen ----
    let screen;
    const asTherapist = () => { write({ mode: 'therapist' }); root.SuiteChild?.check(); unlock(); };
    // Parents never see a therapist button: not on a device they signed in on, and not inside their board.
    const familyDevice = () => { try { return !!root.SuiteChild?.family || root.top !== root || !!localStorage.getItem('speech-entry-link-v1'); } catch { return true; } };
    function frame(inside, titled) {
        style();
        // A modal window, so it sits above the app's own windows; Escape cannot close it.
        screen?.remove(); screen = document.createElement('dialog'); screen.className = 'speech-entry'; screen.dir = 'rtl'; screen.setAttribute('aria-labelledby', 'speech-entry-title');
        screen.addEventListener('cancel', event => event.preventDefault());
        const src = logo();
        screen.innerHTML = `<form novalidate>${src ? `<img class="speech-entry-logo" src="${src}" alt="">` : ''}<h1 id="speech-entry-title">${titled || title()}</h1>${inside}</form>`;
        document.body.append(screen); closeOthers(); screen.showModal(); return screen;
    }
    function lock(message = '') {
        frame(`<p class="speech-entry-hello">أهلاً وسهلاً! افتحوا الرابط الذي أرسله اختصاصي الكلام واللغة أحمد غانم، فيُفتح كل شيء وحده.</p>
            <button type="submit" data-enter hidden>إعادة المحاولة</button><a data-write href="${WHATSAPP}" target="_blank" rel="noopener">اطلبوا الرابط</a>
            <p role="alert">${message}</p>
            ${familyDevice() ? '' : `<button type="button" data-therapist aria-expanded="false">${LOCK}المعالج</button>
            <div data-therapist-box hidden><input data-key type="password" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="رمز المعالج" aria-label="رمز المعالج"></div>`}`);
        const form = screen.querySelector('form'), alert = screen.querySelector('[role=alert]'), enter = screen.querySelector('[data-enter]'), ask = screen.querySelector('[data-write]');
        // Nothing to type for the family (30/12/2026): the link signs in by itself. Without one, a button asks for it.
        const code = pending; pending = '';
        const therapistButton = screen.querySelector('[data-therapist]'), therapistBox = screen.querySelector('[data-therapist-box]'), key = screen.querySelector('[data-key]');
        if (therapistButton) therapistButton.onclick = () => { therapistBox.hidden = !therapistBox.hidden; therapistButton.setAttribute('aria-expanded', String(!therapistBox.hidden)); if (!therapistBox.hidden) key.focus(); };
        if (key) key.oninput = () => { if (digits(key.value) === CODE) asTherapist(); else if (digits(key.value).length >= 3) { alert.textContent = 'الرمز غير صحيح.'; key.value = ''; } };
        form.onsubmit = async event => {
            event.preventDefault(); alert.textContent = '';
            if (!code) return;
            enter.hidden = false; ask.hidden = true;
            if (!navigator.onLine) { alert.textContent = 'تحتاجون إلى الإنترنت لأول دخول.'; return; }
            enter.disabled = true; enter.textContent = 'جارٍ الدخول…';
            try { await signIn(code); }
            catch (error) { alert.textContent = /[؀-ۿ]/.test(error?.message || '') ? error.message : 'تعذّر الدخول. أعيدوا المحاولة.'; enter.disabled = false; enter.textContent = 'إعادة المحاولة'; ask.hidden = false; }
        };
        // The private link: this app's own address (#k=…), or the one the board on this device was opened with.
        if (code) form.requestSubmit();
    }
    let pending = '';
    const entryOf = child => ({ mode: 'parent', child: { id: child.id, name: child.name, code: child.code, apps: child.apps || [], locked: child.locked || [], paused: !!child.paused, until: child.until || null, gender: child.gender || '', birth: child.birth || '', group: child.group || '' } });
    async function signIn(code) {
        const child = await root.SpeechSync.joinChild(code);
        write(entryOf(child)); try { localStorage.setItem(LINK_KEY, code); } catch {}
        root.SuiteChild?.learn([child]); root.SuiteChild?.check();
        if (!shutReason(read().child)) try { sessionStorage.setItem(WELCOME_KEY, '1'); } catch {}
        open(true);
    }
    // «مقفل الآن»: nothing to type. It looks again by itself, and when the app comes back to the screen.
    // «أُغلق هذا الحساب»: deleted on the clinic board; nothing is asked again and nothing of the child is left here.
    const SHUT = {
        closed: ['أُغلق هذا الحساب', 'أغلق اختصاصي الكلام واللغة أحمد غانم هذا الحساب، وأُزيلت بياناته من هذا الجهاز. إن كان عندكم سؤال فراسلوه.'],
        proClosed: ['أُغلقت هذه البوابة', 'أغلق اختصاصي الكلام واللغة أحمد غانم هذه البوابة، وأُزيلت بياناتها من هذا الجهاز. إن كان عندكم سؤال فراسلوه.'],
        paused: ['مقفل الآن', 'أقفل اختصاصي الكلام واللغة أحمد غانم التطبيقات مؤقتاً. كل ما تدرّبتم عليه محفوظ، وستُفتح وحدها حين يعيد فتحها.'],
        app: ['هذا التطبيق مقفل الآن', 'سيفتحه اختصاصي الكلام واللغة أحمد غانم حين يحين وقته في خطة طفلكم. باقي تطبيقاتكم تعمل.'],
        ended: ['انتهت مدة الحساب', 'راسلوا اختصاصي الكلام واللغة أحمد غانم لتجديدها. كل ما تدرّبتم عليه محفوظ.'],
        proPaused: ['البوابة مقفلة الآن', 'أوقف اختصاصي الكلام واللغة أحمد غانم الدخول مؤقتاً. حالاتكم محفوظة.'],
        proEnded: ['انتهت مدة البوابة', 'راسلوا اختصاصي الكلام واللغة أحمد غانم لتجديدها. حالاتكم محفوظة.'],
        proGone: ['هذا الرابط لم يعد يعمل', 'اطلبوا رابطاً جديداً من اختصاصي الكلام واللغة أحمد غانم. حالاتكم محفوظة.'],
        proAsk: ['التطبيقات مقفلة', 'تُفتح بعد الموافقة على الرسالة في البوابة.'],
        proApp: ['هذا التطبيق مقفل الآن', 'يفتحه اختصاصي الكلام واللغة أحمد غانم من لوحته.'],
        proTest: ['هذا التقييم مقفل الآن', 'يفتحه اختصاصي الكلام واللغة أحمد غانم من لوحته.'],
        proPick: ['من سيتدرّب الآن؟', 'اختاروا الطفل في البوابة، ثم افتحوا التطبيق منها.']
    };
    // The articulation tests are assessments: they open by the owner's list of assessments, not by the list of apps.
    const TEST = /\/test\//.test(root.location?.pathname || '') ? { articulation: 'articulation-test', 'english-artic': 'english-articulation-test' }[HOME] || '' : '';
    const proReason = who => who.closed ? 'proClosed' : who.refused ? 'proGone' : who.paused ? 'proPaused' : expired(who) ? 'proEnded' : !who.agreed ? 'proAsk' : TEST ? (who.assess && (who.forms || []).includes(TEST) ? '' : 'proTest') : !(who.apps || []).includes(HOME) ? 'proApp' : '';
    const shutReason = child => child.closed ? 'closed' : child.paused || child.refused ? 'paused' : expired(child) ? 'ended' : !(child.apps || []).includes(HOME) ? 'app' : '';
    let looking = 0;
    function shut(reason) {
        if (screen?.dataset.shut === reason) return; const over = /closed$/i.test(reason);
        const [head, text] = SHUT[reason];
        frame(`<span class="speech-entry-shut" aria-hidden="true">${LOCK}</span><p class="speech-entry-hello">${text}</p>
            ${reason.startsWith('pro') && !over ? `<a data-write href="${PORTAL}">البوابة</a>` : `<a data-write href="${WHATSAPP}" target="_blank" rel="noopener">واتساب</a>`}<button type="button" data-again ${reason === 'proPick' || over ? 'hidden' : ''}>إعادة المحاولة</button><p role="status"></p>`, head);
        screen.dataset.shut = reason; document.querySelectorAll('audio,video').forEach(media => media.pause());
        const again = screen.querySelector('[data-again]'), say = screen.querySelector('[role=status]');
        again.onclick = async () => { again.disabled = true; say.textContent = ''; await root.SpeechSync?.run?.(true); if (again.isConnected) { again.disabled = false; say.textContent = navigator.onLine ? 'ما زال مقفلاً.' : 'لا يوجد اتصال بالإنترنت.'; } };
        clearInterval(looking); if (over || reason === 'proPick') return;
        // Every 20 seconds for two minutes, then every three minutes: a phone left on this screen costs the database almost nothing.
        let tries = 0, last = Date.now(); looking = setInterval(() => { if (!screen?.dataset.shut) { clearInterval(looking); return; } if (document.visibilityState !== 'visible') { tries = 0; last = 0; return; } if (navigator.onLine && Date.now() - last >= (tries < 6 ? 20000 : 180000) - 500) { tries++; last = Date.now(); root.SpeechSync?.run?.(true); } }, 20000);
    }
    // While locked, any other window the app opens (e.g. «حسابات الأطفال» on first start) is closed again.
    function closeOthers() { document.querySelectorAll('dialog[open]').forEach(other => { if (other !== screen) other.close(); }); }
    new MutationObserver(() => { if (screen?.isConnected) closeOthers(); }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] });
    function unlock() { screen?.close(); screen?.remove(); screen = null; if (['therapist', 'specialist'].includes(read()?.mode)) followHub(); }

    // ---- «عيادتي»: open the child the therapist chose there ----
    const HUB_KEY = 'speech-hub-child-v1';
    function hubChoice() {
        const own = new URLSearchParams(location.hash.slice(1));
        if (own.get('hub')) {
            const choice = { name: own.get('hub').slice(0, 60), at: Number(own.get('at')) || Date.now(), apps: own.has('apps') ? own.get('apps').split(',').filter(Boolean) : null };
            try { localStorage.setItem(HUB_KEY, JSON.stringify(choice)); } catch {}
            history.replaceState(null, '', location.pathname + location.search);
        }
        try { const choice = JSON.parse(localStorage.getItem(HUB_KEY)); return choice?.name ? choice : null; } catch { return null; }
    }
    function followHub() {
        const choice = hubChoice(), P = progress(), seen = 'speech-hub-seen-' + HOME;
        if (!choice || !P?.signIn) return;
        let last = null; try { last = localStorage.getItem(seen); } catch {}
        if (last === String(choice.at)) { sessionStorage.removeItem('speech-entry-reloaded'); return; }
        try { localStorage.setItem(seen, String(choice.at)); } catch {}
        if (choice.apps && !choice.apps.includes(HOME)) return;
        if (choice.id) root.SpeechSync?.expect?.(choice);
        if (normalizeName(P.active?.()?.name) === normalizeName(choice.name)) return;
        P.signIn(choice.name);
        // Reload once so every screen shows the child (same guard as the parents' sign-in).
        if (!sessionStorage.getItem('speech-entry-reloaded')) { sessionStorage.setItem('speech-entry-reloaded', '1'); location.reload(); }
    }

    const expired = child => !!child?.until && Date.parse(child.until) < Date.now();
    // The clinic's latest details for the parents' child (apps, locks, valid-until date), sent by assets/speech-sync.js.
    function refresh(children) {
        const entry = read(); if (entry?.mode !== 'parent' || entry.child.closed) return;
        const latest = children.find(child => child.id === entry.child.id); if (!latest) return;
        const before = shutReason(entry.child), next = entryOf(latest), now = shutReason(next.child); write(next);
        if (before && !now) location.reload(); else if (now && now !== screen?.dataset.shut) shut(now);
    }
    // The database refuses this device: the access is off, or the link was replaced. Kept, so it holds without internet too.
    function denied() {
        const entry = read();
        if (entry?.mode === 'specialist') { entry.specialist.refused = true; write(entry); shut('proGone'); return; }
        if (entry?.mode !== 'parent') return;
        if (!entry.child.refused) { entry.child.refused = true; write(entry); }
        shut(entry.child.paused || !expired(entry.child) ? 'paused' : 'ended');
    }
    // ---- A specialist's device ----
    const proKids = () => { try { return JSON.parse(localStorage.getItem(KIDS_KEY)) || []; } catch { return []; } };
    const isProKid = child => proKids().some(kid => normalizeName(kid.name) === normalizeName(child?.name));
    function openPro() {
        const reason = proReason(read().specialist); if (reason) { shut(reason); return; }
        unlock();
        // Children are added in the portal only, so an app never opens on anybody else's account.
        const P = progress(); if (P?.active && !isProKid(P.active())) shut('proPick');
    }
    /** The specialist's own document, sent by assets/speech-sync.js at the start and whenever the owner changes it. */
    function refreshPro(who) {
        const entry = read(); if (entry?.mode !== 'specialist' || entry.specialist.closed) return;
        const before = proReason(entry.specialist), next = { ...entry.specialist, refused: false, name: who.name, apps: who.apps || [], assess: !!who.assess, forms: who.forms || [], agreed: !!who.agreed, paused: !!who.paused, until: who.until || null }, now = proReason(next);
        write({ mode: 'specialist', specialist: next });
        if (before && !now) location.reload(); else if (now && now !== screen?.dataset.shut) shut(now);
    }
    // ---- Opening the parent's child ----
    // Opens (or adds) the child in this app, links it to the clinic child, then shows the app.
    function open(first) {
        const entry = read(), P = progress(); if (!entry?.child) return;
        document.body.classList.add('speech-parent');
        const reason = shutReason(entry.child); if (reason) { shut(reason); return; }
        root.SpeechSync?.expect(entry.child);
        const same = normalizeName(P?.active?.()?.name) === normalizeName(entry.child.name);
        if (!same && P?.signIn) {
            P.signIn(entry.child.name);
            // The apps redraw on load: reload once so every screen shows the child (guarded against loops).
            if (!sessionStorage.getItem('speech-entry-reloaded')) { sessionStorage.setItem('speech-entry-reloaded', '1'); location.reload(); return; }
        }
        sessionStorage.removeItem('speech-entry-reloaded');
        unlock(); if (first) root.SpeechSync?.run();
        if (sessionStorage.getItem(WELCOME_KEY)) { sessionStorage.removeItem(WELCOME_KEY); welcome(entry.child); }
    }
    // ---- The parents' welcome (2026-11-26): right after they sign in, a short animated card from the therapist ----
    const WELCOME_KEY = 'speech-entry-welcome';
    const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const WELCOME_CSS = `
.speech-welcome{width:min(400px,calc(100vw - 32px));padding:28px 24px 22px;border:0;border-radius:30px;background:#fff;color:#18394b;text-align:center;box-shadow:0 30px 80px #0f2a3a40;font:inherit;overflow:visible}
.speech-welcome::backdrop{background:#0f2a3a66}
.speech-welcome img{display:block;margin:0 auto;width:104px;height:104px;object-fit:contain}
.speech-welcome h2{margin:14px 0 6px;font-size:28px}.speech-welcome p{margin:4px 0;font-size:18px;line-height:1.7}
.speech-welcome .speech-welcome-who{font-weight:800;color:#0b6f80}
.speech-welcome .speech-welcome-until{margin-top:14px;font-size:15px;color:#587082}
.speech-welcome .speech-welcome-date{display:inline-block;margin-top:2px;padding:6px 14px;border-radius:12px;background:#eef6fb;font-weight:800;font-size:18px;direction:ltr;unicode-bidi:isolate}
.speech-welcome button{width:100%;min-height:56px;margin-top:18px;border:0;border-radius:18px;background:#0284c7;color:#fff;font:inherit;font-size:19px;font-weight:800;cursor:pointer}
.speech-welcome-dots{position:absolute;inset:0;pointer-events:none}.speech-welcome-dots i{position:absolute;left:50%;top:76px;width:10px;height:10px;border-radius:50%;opacity:0}
@media (prefers-reduced-motion:no-preference){
.speech-welcome[open]{animation:speech-welcome-in .5s cubic-bezier(.2,.9,.3,1.2) both}
.speech-welcome img{animation:speech-welcome-wave 1.4s .35s ease-in-out both}
.speech-welcome h2,.speech-welcome p,.speech-welcome button{animation:speech-welcome-up .45s ease-out both}
.speech-welcome h2{animation-delay:.25s}.speech-welcome p:nth-of-type(1){animation-delay:.35s}.speech-welcome p:nth-of-type(2){animation-delay:.45s}.speech-welcome p:nth-of-type(3){animation-delay:.55s}.speech-welcome p:nth-of-type(4){animation-delay:.6s}.speech-welcome button{animation-delay:.7s}
.speech-welcome-dots i{animation:speech-welcome-dot .9s .3s ease-out forwards}}
@keyframes speech-welcome-in{from{opacity:0;transform:translateY(24px) scale(.9)}to{opacity:1;transform:none}}
@keyframes speech-welcome-up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes speech-welcome-wave{0%,100%{transform:rotate(0)}20%{transform:rotate(-8deg) scale(1.06)}40%{transform:rotate(7deg) scale(1.06)}60%{transform:rotate(-5deg)}80%{transform:rotate(3deg)}}
@keyframes speech-welcome-dot{0%{opacity:1;transform:translate(-50%,-50%) scale(.4)}100%{opacity:0;transform:translate(calc(-50% + var(--x)),calc(-50% + var(--y))) scale(1)}}`;
    function welcome(child) {
        if (!document.getElementById('speech-welcome-style')) { const tag = document.createElement('style'); tag.id = 'speech-welcome-style'; tag.textContent = WELCOME_CSS; document.head.append(tag); }
        const box = document.createElement('dialog'); box.className = 'speech-welcome'; box.dir = 'rtl'; box.setAttribute('aria-labelledby', 'speech-welcome-title');
        const src = logo(), until = child.until ? new Intl.DateTimeFormat('en-GB').format(new Date(child.until)) : '';
        const colors = ['#0ea5e9', '#22c55e', '#38bdf8', '#f472b6', '#a78bfa', '#2dd4bf', '#fb7185', '#34d399'];
        const dots = colors.concat(colors).map((c, i) => { const a = i / 16 * Math.PI * 2, r = 110 + (i % 2) * 40; return `<i style="background:${c};--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r)}px"></i>`; }).join('');
        box.innerHTML = `<div class="speech-welcome-dots" aria-hidden="true">${dots}</div>${src ? `<img src="${src}" alt="">` : ''}<h2 id="speech-welcome-title">أهلاً وسهلاً!</h2>
            <p class="speech-welcome-who">أنا اختصاصي الكلام واللغة أحمد غانم.</p><p>سعيد جداً بالعمل مع <bdi>${escape(child.name)}</bdi>، وأتمنى لكم وقتاً ممتعاً ومفيداً.</p>
            ${until ? `<p class="speech-welcome-until">الحساب صالح حتى:</p><p><span class="speech-welcome-date">${until}</span></p>` : ''}<button type="button">لنبدأ</button>`;
        box.querySelector('button').onclick = () => { box.close(); box.remove(); };
        box.addEventListener('cancel', () => box.remove());
        document.body.append(box); box.showModal();
    }
    // The accounts window shows only the parent's child.
    const only = children => { const entry = read(); return entry?.mode === 'parent' ? children.filter(child => normalizeName(child.name) === normalizeName(entry.child.name)) : entry?.mode === 'specialist' ? children.filter(isProKid) : children; };
    function relock() { localStorage.removeItem(ENTRY_KEY); document.body.classList.remove('speech-parent'); location.reload(); }

    function init() {
        style();
        if (root.SuiteAccounts) root.SuiteAccounts.only = only;
        // #k=… on this app's own address: the parents' private link. The key leaves the address bar at once.
        const own = keyIn(location.hash); if (own) history.replaceState(null, '', location.pathname + location.search);
        const entry = read(); if (own && !['therapist', 'specialist'].includes(entry?.mode) && (entry?.mode !== 'parent' || localStorage.getItem(LINK_KEY) !== own)) { pending = own; lock(); return; }
        if (!entry) lock();
        else if (entry.mode === 'parent') open(false);
        else if (entry.mode === 'specialist') openPro();
        else if (entry.mode === 'therapist') followHub();
    }
    root.SpeechEntry = { lock, relock, read, refresh, refreshPro, denied, keyIn, validCode, checkDigit };
    if (typeof document === 'undefined') return;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(globalThis);
