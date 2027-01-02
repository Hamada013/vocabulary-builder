/* Clinic sync: connects this app to the clinic's online database (Firebase project speech-clinic) so children
 * made on the reports page appear here and their progress goes back by itself. Identical in every speech app; the
 * script tag names its app: <script defer src="assets/speech-sync.js" data-app="voc"></script>.
 *
 * - The therapist's devices: one Google sign-in with the clinic account (the cloud button, therapist switch open), once
 *   per device and for every app on the site; a device already signed in (e.g. on the reports page) connects by itself.
 *   No codes and no files (decided 2026-11-26).
 * - Parents' devices: the private link the therapist sent (assets/speech-entry.js); no name, number or password. When the
 *   therapist switches the access off, the database refuses this device and the app says that it is locked for now.
 * - «حسابات الأطفال»: the clinic's children for this app that are not on this device yet show as ordinary rows; a tap
 *   opens (and adds) the child through the app's own sign-in, linked to the clinic child.
 * - Progress: each linked child's saved record is sent when a practice ends: a quiet minute after the last change, at the
 *   latest five minutes after the first one, and when the app is hidden. It only reads the app's saved data.
 * - Few requests (2027-01-02, so that the clinic stays inside the free database): the children are read once when the app
 *   opens, not every minute. A family's device follows its own child's page and a specialist's device its own card, so a
 *   lock, a message or a new app still shows at once; only what changed is read. See fetchChildren() and beat().
 * - Usage time: minutes in use per day for each child (speech-usage-v1), sent with the progress as _usage.
 * - Who did each session: _by marks sessions done with the therapist mode open as the therapist's (see markSessions).
 * - A specialist's device (2026-12-31, the portal apps/pro/): it sees only the children that specialist added, sends their
 *   progress under the specialist's name, and shows no cloud button. A child opened on a second device starts from the
 *   newest saved progress.
 * - A child deleted on the clinic board: this device stops sending their progress, and once the database itself says
 *   «closed» (a marker without a name) the child leaves this device too: closed() and hamada013.github.io/apps/assets/forget.js.
 * - The cloud button sits next to «خطة التدخل» and shows only while the therapist switch is open. */
((root) => {
    'use strict';
    const VERSION = '13.4.0', BASE = `https://www.gstatic.com/firebasejs/${VERSION}/`;
    const CONFIG = { apiKey: 'AIzaSyCkKI0KqGy6EeJRkRsR2T71VvT5waraDeY', authDomain: 'speech-clinic.firebaseapp.com', projectId: 'speech-clinic',
        storageBucket: 'speech-clinic.firebasestorage.app', messagingSenderId: '81493283329', appId: '1:81493283329:web:eaefcee2183ca173342600' };
    const APPS = { voc: 'vocabulary-builder-v1', senb: 'sentences-builder-v1', taffaha: 'syllables-builder-v1', follow: 'follow-direction-children-v1', arabicsounds: 'arabicsounds-children-v1', 'auditory-rehabilitation': 'auditory-rehabilitation-children-v1', aural: 'aural-rehabilitation-children-v1', articulation: 'articulation-children-v1', 'english-artic': 'english-artic-children-v1', bw: 'before-word-children-v1', fluency: 'fluency-children-v1', songs: 'songs-children-v1', naming: 'naming-children-v1' };
    const HOME = root.document?.currentScript?.dataset.app || '', KEY = APPS[HOME];
    const STATE_KEY = 'speech-sync-state-v1', MAP_KEY = 'speech-sync-map-v1', SENT_KEY = 'speech-sync-sent-v1', PENDING_KEY = 'speech-sync-pending-v1';
    const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
    const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
    const normalizeName = name => String(name || '').normalize('NFKC').replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
    const formatCode = code => String(code || '').replace(/^(\d{3})(\d{3})$/, '$1-$2');
    const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // state: { mode: 'owner' | 'device', label?, role? } — set by the reports page (owner) or by joining (device).
    const state = () => read(STATE_KEY, null);

    let loading = null;
    function load() {
        return loading ||= (async () => {
            const [app, auth, store] = await Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(file => import(BASE + file)));
            const firebase = app.getApps().length ? app.getApp() : app.initializeApp(CONFIG);
            const a = auth.getAuth(firebase); await a.authStateReady();
            return { auth, store, a, db: store.getFirestore(firebase) };
        })().catch(error => { loading = null; throw error; });
    }

    // ---- The clinic's children for this app ----
    const sync = { children: [], user: null, device: null, error: '', last: null, busy: false };
    // What is being followed on this page: stop() ends it. checked: when the database last answered for it.
    const MINUTE = 60000, follow = { stop: null, checked: 0 };
    const fresh = snap => !snap.metadata?.fromCache; // without internet the database kit answers from an empty memory: that is not an answer
    const offline = () => Object.assign(Error('offline'), { code: 'unavailable' });
    function unfollow() { follow.stop?.(); follow.stop = null; }
    /** Follows one document: the first answer comes back, later ones go to changed(snap), a refusal to lost(error). */
    function watch(store, ref, changed, lost) {
        return new Promise((ok, no) => {
            let first = true, stop = () => {}; const late = setTimeout(() => { if (first) { first = false; stop(); no(offline()); } }, 12000);
            stop = store.onSnapshot(ref, { includeMetadataChanges: true }, snap => { if (!fresh(snap)) return; clearTimeout(late); follow.checked = Date.now(); if (first) { first = false; ok(snap); } else changed(snap); },
                error => { clearTimeout(late); if (first) { first = false; no(error); } else lost(error); });
            const before = follow.stop; follow.stop = () => { before?.(); stop(); };
        });
    }
    /** force: ask again now (a locked screen, «مزامنة الآن», the accounts window). Otherwise one look lasts while the app is open. */
    async function fetchChildren(force) {
        const { store, a, db } = await load(), user = a.currentUser; if (!user) throw Object.assign(Error('not signed in'), { code: 'signed-out' });
        sync.user = user;
        if (!user.isAnonymous) {
            if (!force && follow.checked && Date.now() - follow.checked < 30 * MINUTE) return;
            const snap = await store.getDocs(store.collection(db, 'children')); if (!fresh(snap)) throw offline();
            const before = Object.entries(read('speech-child-profile-v1', {})).map(([id, kid]) => ({ id, name: kid?.name }));
            follow.checked = Date.now(); learn(snap.docs.map(entry => ({ id: entry.id, ...entry.data() }))); await closedHere(store, db, before.filter(kid => !sync.known.has(kid.id))); return;
        }
        if (!force && follow.stop) return;
        unfollow();
        const device = await store.getDoc(store.doc(db, 'devices', user.uid)); if (!device.exists()) throw Object.assign(Error('not joined'), { code: 'not-joined' });
        sync.device = device.data();
        const lost = error => { unfollow(); refused(error); };
        if (sync.device.role === 'specialist') {
            const card = snap => { if (!snap.exists()) throw Object.assign(Error('not joined'), { code: 'not-joined' }); const who = snap.data(); sync.who = who; root.SpeechEntry?.refreshPro?.(who); sync.closed = !!who.paused || !who.agreed || Date.parse(who.until) < Date.now(); };
            card(await watch(store, store.doc(db, 'specialists', sync.device.specialist), snap => { const was = sync.closed; try { card(snap); } catch (error) { return lost(error); } if (was && !sync.closed) run(true); else { proList(); paint(); } }, lost));
            return fetchPro(store, db);
        }
        const ids = sync.device.children || [], seen = new Map(), now = () => learn([...seen.values()]);
        for (const id of ids) {
            const take = snap => { if (!snap.exists()) throw Object.assign(Error('not joined'), { code: 'not-joined' }); seen.set(id, { id, ...snap.data() }); };
            take(await watch(store, store.doc(db, 'children', id), snap => { try { take(snap); } catch (error) { return lost(error); } now(); paint(); }, lost));
        }
        now();
    }
    function learn(list) {
        // The owner's devices never list the children of the specialists: those stay on the clinic board.
        const all = list.filter(child => !child.specialist);
        sync.known = new Set(all.map(child => child.id));
        root.SuiteChild?.learn(all); // boy or girl and the date of birth, chosen on the clinic board, for every app on this device
        root.SpeechEntry?.refresh?.(all);
        // 2026-12-01: keep each clinic child's birth date on this device (the road map's daily training uses the age).
        try { const births = {}; for (const child of all) if (child.birth) births[child.id] = child.birth; localStorage.setItem('speech-child-birth-v1', JSON.stringify(births)); } catch {}
        sync.children = all.filter(child => !child.removed && [...(child.apps || []), ...(child.locked || [])].includes(HOME)); // locked: only the parents are locked out
        return sync.children;
    }
    const PRO_KIDS = 'speech-pro-children-v1', isPro = () => state()?.role === 'specialist';
    const proList = () => { sync.children = !sync.closed && (sync.who?.apps || []).includes(HOME) ? sync.proKids || [] : []; };
    async function fetchPro(store, db) {
        // Locked, ended or not agreed yet: nothing is read and nothing is sent.
        if (sync.closed) return sync.children = [];
        const snap = await store.getDocs(store.query(store.collection(db, 'children'), store.where('specialist', '==', sync.device.specialist))); if (!fresh(snap)) throw offline();
        const all = snap.docs.map(entry => ({ id: entry.id, ...entry.data() })), before = read(PRO_KIDS, []);
        sync.known = new Set(all.map(child => child.id)); sync.proKids = all;
        root.SuiteChild?.learn(all); write(PRO_KIDS, all.map(({ id, name }) => ({ id, name })));
        await closedHere(store, db, before.filter(kid => !sync.known.has(kid.id))); proList();
        return sync.children;
    }

    // ---- Closed on the clinic board (2027-01-02) ----
    // Deleting a case or a specialist leaves joinCodes/gone-<id>: no name, nobody can list it, it ends after a year. Only when
    // the database shows it is anything removed here; a refusal alone (locked, ended, a new link) never removes anything.
    const closed = async (store, db, id) => { if (!id) return false; try { const snap = await store.getDoc(store.doc(db, 'joinCodes', `gone-${id}`)); return snap.exists() && snap.data().role === 'gone'; } catch { return false; } };
    const forget = async () => { if (!root.SpeechForget) await import(new URL('/apps/assets/forget.js', root.location.href).href); return root.SpeechForget; };
    /** The owner's devices and a specialist's: single children that were deleted. */
    async function closedHere(store, db, more = []) {
        if (!sync.known || !root.location) return;
        const mine = read(MAP_KEY, {})[HOME] || {}, missing = new Map([...Object.values(mine).filter(id => !sync.known.has(id)).map(id => [id, { id }]), ...more.map(kid => [kid.id, kid])]), gone = [];
        for (const kid of missing.values()) if (await closed(store, db, kid.id)) gone.push(kid);
        if (!gone.length) return;
        const active = localChildren().find(child => child.id === read(KEY, null)?.active), open = active && gone.some(kid => kid.id === mine[active.id]);
        try { await (await forget()).kids(gone, { names: isPro() }); } catch { return; }
        if (open) location.reload();
    }
    /** A family's or a specialist's device that is refused: closed for good, or only locked? true when it was closed. */
    async function closedDevice() {
        const entry = read('speech-entry-v1', null), pro = entry?.mode === 'specialist', id = pro ? entry.specialist?.id : entry?.mode === 'parent' ? entry.child?.id : ''; if (!id) return false;
        const { auth, store, a, db } = await load(); if (!a.currentUser?.isAnonymous || !await closed(store, db, id)) return false;
        unfollow(); await (await forget()).device(entry.mode, pro ? read(PRO_KIDS, []) : [entry.child]);
        try { await auth.deleteUser(a.currentUser); } catch { await auth.signOut(a).catch(() => {}); }
        location.reload(); return true;
    }
    async function refused(error) {
        const code = String(error?.code || ''); if (!sync.user?.isAnonymous || !(code.includes('permission') || code === 'not-joined')) return;
        if (!await closedDevice().catch(() => false)) root.SpeechEntry?.denied?.();
    }
    // The child's newest saved progress from the therapist's other device, when this device has no account for the child yet. Two
    // devices of one Google account share one record (2027-01-02): an empty new account would be written over it.
    async function restore(child) {
        if (localChildren().some(entry => normalizeName(entry.name) === normalizeName(child.name))) return false;
        const { store, db } = await load(), saved = (await store.getDocs(store.collection(db, 'children', child.id, 'records'))).docs.map(entry => entry.data()).filter(entry => entry.app === HOME && entry.role !== 'parents').sort((a, b) => String(b.updated).localeCompare(String(a.updated)))[0];
        if (!saved) return false;
        const { _usage, _by, homeNote: note, ...kid } = JSON.parse(saved.data), data = read(KEY, null) || { schema: 1, revision: 0, active: null, children: [], deletedChildren: {} };
        data.children = [...(data.children || []).filter(entry => entry.id !== kid.id), kid]; if (data.deletedChildren) delete data.deletedChildren[kid.id]; data.active = kid.id; write(KEY, data); return true;
    }
    const localChildren = () => { const data = read(KEY, null); return (data?.children || []).filter(child => child?.id && child.role !== 'admin' && !data.deletedChildren?.[child.id]); };
    // Links local accounts to clinic children: added from «أطفال من العيادة», or the only one with the same name.
    function link() {
        const map = read(MAP_KEY, {}), mine = map[HOME] ||= {}, pending = read(PENDING_KEY, {}), local = localChildren();
        // Deleted on the board: the account here is no longer linked (the board had an answer, and the child is not in it).
        if (sync.known?.size) for (const [localId, childId] of Object.entries(mine)) if (!sync.known.has(childId)) delete mine[localId]; // closedHere() looked at them first
        for (const child of local) {
            if (mine[child.id]) continue;
            const wanted = pending[HOME]?.[normalizeName(child.name)];
            const same = sync.children.filter(entry => normalizeName(entry.name) === normalizeName(child.name));
            const target = wanted && sync.children.find(entry => entry.id === wanted) || (same.length === 1 ? same[0] : null);
            if (target && !Object.values(mine).includes(target.id)) { mine[child.id] = target.id; if (pending[HOME]) delete pending[HOME][normalizeName(child.name)]; }
        }
        write(MAP_KEY, map); write(PENDING_KEY, pending);
        return mine;
    }
    const waiting = () => { const mine = read(MAP_KEY, {})[HOME] || {}, linked = new Set(Object.values(mine)); return sync.children.filter(child => !linked.has(child.id)); };

    // ---- Usage time (2026-11-26): minutes a child's account is open and in use, per day, sent with the progress ----
    // Counted every 15 s while the app is on screen, a child is open, and someone touched it in the last 2 minutes.
    const USAGE_KEY = 'speech-usage-v1', IDLE = 120000;
    let lastInput = Date.now();
    const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    function tick() {
        if (typeof document === 'undefined' || document.visibilityState !== 'visible' || Date.now() - lastInput > IDLE || !KEY) return;
        const kid = root.InterventionGoals?.APP?.progress?.()?.active?.(); if (!kid?.id) return;
        const all = read(USAGE_KEY, {}), mine = ((all[HOME] ||= {})[kid.id] ||= {}), today = dayKey();
        mine[today] = (mine[today] || 0) + 15;
        // Keep a year and a little: the clinic board shows the progress over 3, 6, 9 and 12 months.
        const oldest = dayKey(new Date(Date.now() - 380 * 864e5)); for (const day of Object.keys(mine)) if (day < oldest) delete mine[day];
        write(USAGE_KEY, all);
    }
    const usageOf = localId => read(USAGE_KEY, {})[HOME]?.[localId] || null;

    // ---- Sending progress ----
    const hash = text => { let h = 5381; for (let i = 0; i < text.length; i++) h = (h * 33 ^ text.charCodeAt(i)) >>> 0; return h.toString(36) + ':' + text.length; };
    // ---- Who did each session (2026-11-30) ----
    // A session first seen while the therapist mode is open on this device (the 013 switch in any app, or the
    // therapist bar of the start screen) is the therapist's; otherwise it is the parents'. Sessions already there
    // when a child is first seen stay unmarked (the report falls back to the device's role). Sent as _by: { key: role }.
    const BY_KEY = 'speech-sync-by-v1';
    const sessionKey = item => item && typeof item === 'object' ? String(item.id ?? item.started ?? item.startedAt ?? item.date ?? item.at ?? '') : '';
    function sessionsIn(value, depth = 0, out = []) {
        if (!value || typeof value !== 'object' || depth > 3) return out;
        for (const [key, inner] of Object.entries(value)) {
            if (key === 'sessions' && Array.isArray(inner)) inner.forEach(item => { const k = sessionKey(item); if (k) out.push(k); });
            else if (inner && typeof inner === 'object' && !Array.isArray(inner)) sessionsIn(inner, depth + 1, out);
        }
        return out;
    }
    function therapistOpen() {
        if (['therapist', 'specialist'].includes(read('speech-entry-v1', null)?.mode)) return true;
        try { for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (/-therapist(-v\d+)?$/.test(key) && key !== 'speech-dashboard-therapist' && !/^(0|false|null|off|)$/.test(localStorage.getItem(key) || '')) return true; } } catch {}
        return false;
    }
    function markSessions(tag, child) {
        const all = read(BY_KEY, {}), seen = all[tag], keys = sessionsIn(child);
        if (!seen) { all[tag] = { known: keys, by: {} }; write(BY_KEY, all); return {}; }
        const known = new Set(seen.known), role = therapistOpen() || !sync.user?.isAnonymous ? 'therapist' : 'parents';
        let changed = false; for (const k of keys) if (!known.has(k)) { known.add(k); seen.by[k] = role; changed = true; }
        if (changed) { seen.known = [...known].slice(-3000); write(BY_KEY, all); }
        return seen.by;
    }
    // The last message the therapist sent home from this app (SuiteChild.sentHome); the parents' board shows it.
    const homeNote = localId => !root.SuiteChild?.family && read('speech-home-note-v1', {})[HOME]?.[localId] || null;
    async function send() {
        if (isPro() && sync.closed || !sync.known) return;
        const { store, db } = await load(), mine = link(), sent = read(SENT_KEY, {}), local = localChildren(), s = state() || {};
        for (const [localId, childId] of Object.entries(mine)) {
            const child = local.find(entry => entry.id === localId); if (!child || !sync.known?.has(childId)) continue; // not on the board any more: nothing is sent
            const by = markSessions(`${HOME}:${localId}`, child), extra = { ...(usageOf(localId) ? { _usage: usageOf(localId) } : {}), ...(Object.keys(by).length ? { _by: by } : {}), ...(homeNote(localId) ? { homeNote: homeNote(localId) } : {}) };
            const data = JSON.stringify(Object.keys(extra).length ? { ...child, ...extra } : child), tag = `${HOME}:${localId}`, h = hash(data);
            if (sent[tag] === h) continue;
            if (data.length > 900000) { sync.error = `سجل ${child.name} كبير جداً للإرسال.`; continue; }
            // The list was read when the app opened: a case deleted since then gets nothing.
            if (!sync.user.isAnonymous) { const there = await store.getDoc(store.doc(db, 'children', childId)); if (!there.exists()) { sync.known.delete(childId); await closedHere(store, db); continue; } }
            await store.setDoc(store.doc(db, 'children', childId, 'records', `${HOME}_${sync.user.uid}`),
                { app: HOME, device: sync.user.uid, label: s.label || '', role: sync.user.isAnonymous ? (sync.device?.role || 'parents') : 'therapist', updated: new Date().toISOString(), data });
            sent[tag] = h; write(SENT_KEY, sent);
        }
    }
    let running = null, failed = 0, next = 0;
    /** Connects when needed and sends what is new. run(true): the database is asked again about the children and the access. */
    function run(force = false) {
        if (!state() || !KEY) return Promise.resolve();
        if (running) return force === true ? running.then(() => run(true)) : running;
        return running = once(force === true).finally(() => { running = null; });
    }
    async function once(force) {
        sync.busy = true; sync.error = '';
        try { await fetchChildren(force); const raw = content(); await send(); sync.last = new Date(); since = raw === content() ? 0 : Date.now(); used = Date.now(); failed = 0; next = 0; }
        catch (error) {
            const code = String(error?.code || '');
            if (code.includes('permission') && sync.user && !sync.user.isAnonymous) { await signOutOwner(); sync.error = 'هذا الحساب ليس حساب العيادة. سجّل الدخول بحساب العيادة.'; sync.busy = false; paint(); return; }
            // A parents' device the database refuses: the access was switched off, or the link was replaced, or the case was closed.
            // A specialist may have lost one child only: the list is read again first.
            if (isPro() && code.includes('permission') && !force && follow.stop) { sync.busy = false; return once(true); }
            if (sync.user?.isAnonymous) unfollow(); // the next try starts from the beginning
            await refused(error);
            sync.error = code === 'not-joined' || code === 'signed-out' ? 'هذا الجهاز غير متصل بالعيادة. سجّل الدخول بحساب العيادة.'
                : code.includes('permission') ? 'لا يُسمح لهذا الجهاز بهذه البيانات.'
                : !navigator.onLine || code.includes('unavailable') ? 'لا يوجد اتصال بالإنترنت؛ سيُرسل التقدم لاحقاً.' : 'تعذّرت المزامنة الآن؛ سيُعاد المحاولة.';
            next = Date.now() + [1, 2, 5, 10][Math.min(failed++, 3)] * MINUTE;
        }
        sync.busy = false; paint();
    }
    // ---- When to send: looks only at this device's own storage, so it costs the database nothing ----
    let raw = null, notes = '', since = 0, changed = 0, used = Date.now();
    const content = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
    const said = () => JSON.stringify(read('speech-home-note-v1', {})[HOME] || ''); // the messages sent home from this app
    function beat() {
        if (!state() || !KEY) return;
        try { const local = localChildren(); for (const localId of Object.keys(link())) { const child = local.find(entry => entry.id === localId); if (child) markSessions(`${HOME}:${localId}`, child); } } catch {}
        const now = Date.now(), text = content(), note = said(), told = note !== notes; notes = note;
        if (raw !== null && text !== raw) { since ||= now; changed = now; } raw = text;
        if (document.visibilityState !== 'visible' || now < next) return;
        const active = now - lastInput < 10 * MINUTE;
        if (told || !sync.last || since && (now - changed >= MINUTE || now - since >= 5 * MINUTE)) run();
        else if (active && lastInput > used && now - used >= 5 * MINUTE) run(); // only the minutes of use changed
        else if (active && sync.user?.isAnonymous && now - follow.checked > 10 * MINUTE) run(true); // a link replaced by a new one
    }

    // ---- Joining with a code from the reports page ----
    async function join(code, label) {
        code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (code.length < 8) throw Error('الرمز غير مكتمل.');
        const { auth, store, a, db } = await load();
        if (a.currentUser && !a.currentUser.isAnonymous) { write(STATE_KEY, { mode: 'owner' }); return 'owner'; }
        const user = a.currentUser || (await auth.signInAnonymously(a)).user;
        const ticket = await store.getDoc(store.doc(db, 'joinCodes', code)).catch(() => null);
        if (!ticket?.exists()) throw Error('الرمز غير صحيح أو انتهت صلاحيته.');
        const t = ticket.data();
        await store.setDoc(store.doc(db, 'devices', user.uid), { code, all: t.all, children: t.children, role: t.role, label: String(label || '').trim().slice(0, 40), joined: new Date().toISOString() });
        write(STATE_KEY, { mode: 'device', label: String(label || '').trim().slice(0, 40), role: t.role });
        return 'device';
    }
    // The therapist's devices: Google sign-in with the clinic account. A popup first; where popups are blocked, a redirect.
    async function signInOwner() {
        const { auth, a } = await load(), provider = new auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        try { await auth.signInWithPopup(a, provider); }
        catch (error) {
            const code = String(error?.code || '');
            if (code.includes('popup-blocked') || code.includes('operation-not-supported')) { sessionStorage.setItem('speech-sync-redirect', '1'); await auth.signInWithRedirect(a, provider); return false; }
            throw error;
        }
        write(STATE_KEY, { mode: 'owner' }); return true;
    }
    async function signOutOwner() { try { const { auth, a } = await load(); await auth.signOut(a); } catch {} localStorage.removeItem(STATE_KEY); sync.children = []; unfollow(); follow.checked = 0; }
    // A device already signed in with the clinic account (on the reports page or in another app) connects by itself.
    async function detect() {
        if (state() || !navigator.onLine || !KEY) return;
        try {
            const { auth, a } = await load();
            if (sessionStorage.getItem('speech-sync-redirect')) { sessionStorage.removeItem('speech-sync-redirect'); await auth.getRedirectResult(a).catch(() => null); }
            if (a.currentUser && !a.currentUser.isAnonymous) { write(STATE_KEY, { mode: 'owner' }); await run(); }
        } catch {}
    }
    function disconnect() { localStorage.removeItem(STATE_KEY); sync.children = []; unfollow(); follow.checked = 0; paint(); }
    // Parents sign in with the key inside their private link (assets/speech-entry.js): the id of a ticket only the
    // therapist can make. A key that is wrong, replaced, ended or switched off is refused by the database.
    async function joinChild(key) {
        const { auth, store, a, db } = await load(), refused = () => Object.assign(Error('هذا الرابط لا يفتح الآن. ربما أُقفل أو تغيّر. راسلوا المعالج.'), { code: 'refused' });
        // The therapist's own computer (signed in on the clinic board): find the child directly.
        if (a.currentUser && !a.currentUser.isAnonymous) {
            const ticket = await store.getDoc(store.doc(db, 'joinCodes', key)), id = ticket.exists() && ticket.data().children?.[0], entry = id && await store.getDoc(store.doc(db, 'children', id)), child = entry && entry.exists() ? { id, ...entry.data() } : null;
            if (!child) throw refused();
            write(STATE_KEY, { mode: 'owner' }); return child;
        }
        let user = a.currentUser || (await auth.signInAnonymously(a)).user;
        const ticket = await store.getDoc(store.doc(db, 'joinCodes', key)).catch(error => { if (String(error?.code || '').includes('permission')) return null; throw error; });
        if (!ticket?.exists()) throw refused();
        const t = ticket.data(), at = () => store.doc(db, 'children', t.children[0]), look = () => store.getDoc(at()).catch(() => null);
        const join = () => store.setDoc(store.doc(db, 'devices', user.uid), { code: key, all: t.all, children: t.children, role: t.role, label: 'جهاز الأهل', joined: new Date().toISOString() });
        const mine = await store.getDoc(store.doc(db, 'devices', user.uid)).catch(() => null);
        if (!mine?.exists()) await join();
        // The device joined before with a link that was replaced, or for another child: it starts again as a new device.
        else if (!(mine.data().children || []).includes(t.children[0]) || !(await look())?.exists()) { await auth.signOut(a); user = (await auth.signInAnonymously(a)).user; await join(); }
        const child = await store.getDoc(at());
        if (!child.exists()) throw refused();
        write(STATE_KEY, { mode: 'device', label: 'جهاز الأهل', role: 'parents' });
        return { id: child.id, ...child.data() };
    }
    // The start screen tells sync which clinic child the account it opens belongs to.
    function expect(child) { const pending = read(PENDING_KEY, {}); (pending[HOME] ||= {})[normalizeName(child.name)] = child.id; write(PENDING_KEY, pending); }

    // ---- Look: the same in every app ----
    const svg = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    const ICONS = { cloud: svg('<path d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.2 11 3.5 3.5 0 0 0 7 18Z"/>'), on: svg('<path d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.2 11 3.5 3.5 0 0 0 7 18Z"/><path d="m9.5 13.5 2 2 3.5-3.5"/>'),
        plus: svg('<path d="M12 5v14M5 12h14"/>'), close: svg('<path d="m6 6 12 12M18 6 6 18"/>'), refresh: svg('<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5M20 20v-4h-4"/>') };
    const CSS = `

.speech-sync-face{display:grid;place-items:center;color:#2f7a52}.speech-sync-face svg{width:26px;height:26px}
.speech-sync-section{margin-top:14px;padding:12px;border:1.5px dashed #9fd3b4;border-radius:18px;background:#f4fbf7}
.speech-sync-section h3{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:15px;color:#1f6b45}.speech-sync-section h3 svg{width:20px;height:20px}
.speech-sync-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;background:#fff;margin-top:6px}
.speech-sync-row span{flex:1;display:grid}.speech-sync-row b{font-size:16px}.speech-sync-row small{color:#587082}
.speech-sync-add{display:inline-grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:#2f7a52;color:#fff;cursor:pointer}.speech-sync-add svg{width:22px;height:22px}
.speech-sync{width:min(420px,calc(100vw - 24px));padding:0;border:0;border-radius:24px;background:#fff;color:#18394b;box-shadow:0 24px 70px #0f2a3a40;font:inherit}
.speech-sync::backdrop{background:#0f2a3a59}
.speech-sync header{display:flex;align-items:center;gap:10px;padding:16px 18px 8px}.speech-sync header>svg{width:26px;height:26px;color:#2f7a52}.speech-sync h2{flex:1;margin:0;font-size:20px}
.speech-sync-icon{display:inline-grid;place-items:center;width:40px;height:40px;padding:0;border:1px solid #dbe7ee;border-radius:50%;background:#fff;color:#18394b;cursor:pointer}.speech-sync-icon svg{width:20px;height:20px}
.speech-sync-body{display:grid;gap:12px;padding:4px 18px 18px}
.speech-sync-body p{margin:0;line-height:1.6}.speech-sync-state{padding:10px 12px;border-radius:14px;background:#f1f5f9;font-weight:700}.speech-sync-state[data-on]{background:#eaf7ef;color:#1f6b45}.speech-sync-state[data-error]{background:#fee2e2;color:#b42318}
.speech-sync input{min-height:46px;padding:8px 12px;border:1.5px solid #dbe7ee;border-radius:14px;font:inherit;color:inherit;background:#fff}
.speech-sync input[data-code]{direction:ltr;text-align:center;letter-spacing:.18em;font-weight:800;text-transform:uppercase}
.speech-sync-actions{display:flex;gap:10px;flex-wrap:wrap}.speech-sync-actions button{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 14px;border:1.5px solid #dbe7ee;border-radius:16px;background:#fff;color:#18394b;font:inherit;font-weight:800;cursor:pointer}
.speech-sync-actions button.primary{border-color:#2f7a52;background:#2f7a52;color:#fff}.speech-sync-actions button[data-armed]{border-color:#b42318;color:#b42318;background:#fee2e2}.speech-sync-actions svg{width:20px;height:20px}
.speech-sync :focus-visible,.speech-sync-section :focus-visible{outline:3px solid #2f7a5280;outline-offset:2px}`;
    function style() { if (document.getElementById('speech-sync-style')) return; const tag = document.createElement('style'); tag.id = 'speech-sync-style'; tag.textContent = CSS; document.head.append(tag); }

    // ---- The clinic's children inside «حسابات الأطفال» ----
    // A clinic child that is not on this device yet is an ordinary row: a tap adds it through the app's own sign-in
    // (InterventionGoals.APP.progress().signIn), links it to the clinic child, and reopens the app on it.
    function openClinic(child, host) {
        const P = root.InterventionGoals?.APP?.progress?.();
        expect(child);
        if (P?.signIn) {
            restore(child).then(done => { if (!done) P.signIn(child.name); link(); setTimeout(() => location.reload(), 50); })
                .catch(() => { const meta = host.querySelector(`[data-clinic-child="${child.id}"] .suite-account-meta`); if (meta) meta.textContent = 'تحقق من الإنترنت وأعد المحاولة'; }); // not opened empty: the saved work must come first
            return;
        }
        add(child, host);
    }
    // Fallback for an app without signIn: its own add row.
    function add(child, host) {
        const input = host.closest('dialog')?.querySelector('input[placeholder="اسم الطفل"]'), form = input?.form;
        if (!form || !input) return;
        input.value = child.name; input.dispatchEvent(new Event('input', { bubbles: true })); form.requestSubmit();
        setTimeout(() => { link(); run(); }, 600);
    }
    function extend(host) {
        host.querySelectorAll('[data-clinic-child]').forEach(row => row.remove());
        // 2026-11-30: with the therapist switch open, every clinic child for this app shows here by itself. A device
        // not signed in yet gets one row to sign in with the clinic account; after that the list fills itself.
        if (!state() && therapistOpen() && read('speech-entry-v1', null)?.mode !== 'parent') { signInRow(host); return; }
        // Opening the window asks for children added since the app opened: once a minute at most, and only when it is on the screen.
        if (state() && therapistOpen() && host.getClientRects().length && Date.now() - lastInput < 15000 && Date.now() - Math.max(sync.tried || 0, follow.checked) > MINUTE) { sync.tried = Date.now(); setTimeout(() => run(true), 0); }
        const list = state() ? waiting() : []; if (!list.length) return;
        style();
        const grid = host.querySelector('.suite-account-grid'); if (!grid) return;
        for (const child of list) {
            const item = document.createElement('div'); item.className = 'suite-account-row'; item.setAttribute('role', 'listitem'); item.dataset.clinicChild = child.id;
            const face = document.createElement('span'); face.className = 'suite-account-avatar-button speech-sync-face';
            face.innerHTML = ICONS.on; face.setAttribute('aria-hidden', 'true');
            const select = document.createElement('button'); select.type = 'button'; select.className = 'suite-account-select'; select.setAttribute('aria-label', child.name);
            select.innerHTML = `<span class="suite-account-text"><span class="suite-account-name">${escape(child.name)}</span><span class="suite-account-meta">${isPro() ? 'من البوابة' : 'من العيادة'}</span></span>`;
            select.onclick = () => openClinic(child, host);
            item.append(face, select); grid.append(item);
        }
        grid.hidden = false;
        const empty = host.querySelector('.suite-account-empty'); if (empty) empty.hidden = true;
    }

    function signInRow(host) {
        style();
        const grid = host.querySelector('.suite-account-grid'); if (!grid) return;
        const item = document.createElement('div'); item.className = 'suite-account-row'; item.setAttribute('role', 'listitem'); item.dataset.clinicChild = 'sign-in';
        const face = document.createElement('span'); face.className = 'suite-account-avatar-button speech-sync-face'; face.innerHTML = ICONS.cloud; face.setAttribute('aria-hidden', 'true');
        const go = document.createElement('button'); go.type = 'button'; go.className = 'suite-account-select';
        go.innerHTML = `<span class="suite-account-text"><span class="suite-account-name">إظهار أطفال العيادة</span><span class="suite-account-meta">${escape(sync.error || 'سجّل الدخول بحساب العيادة مرة واحدة على هذا الجهاز')}</span></span>`;
        go.onclick = async () => {
            go.disabled = true; go.querySelector('.suite-account-meta').textContent = 'جارٍ تسجيل الدخول…'; sync.error = '';
            try { if (await signInOwner()) await run(); }
            catch (error) { sync.error = String(error?.code || '').includes('closed-by-user') ? '' : 'تعذّر تسجيل الدخول. تحقق من الاتصال وأعد المحاولة.'; }
            go.disabled = false; paint();
        };
        item.append(face, go); grid.prepend(item); grid.hidden = false;
        const empty = host.querySelector('.suite-account-empty'); if (empty) empty.hidden = true;
    }

    // ---- The cloud button and its window ----
    let dialog;
    function paint() {
        const on = !!state() && !sync.error;
        document.querySelectorAll('[data-speech-sync]').forEach(button => {
            button.innerHTML = on ? ICONS.on : ICONS.cloud; button.style.color = on ? '#2f7a52' : sync.error && state() ? '#b42318' : '';
            const label = !state() ? 'تسجيل الدخول بحساب العيادة' : sync.error ? 'مزامنة العيادة: ' + sync.error : 'متصل بالعيادة'; button.setAttribute('aria-label', label); button.title = label;
        });
        document.querySelectorAll('.suite-account-browser').forEach(extend);
        if (dialog?.open) fill();
    }
    function fill() {
        const s = state(), head = `<header>${ICONS.on}<h2 id="speech-sync-title">العيادة</h2><button type="button" class="speech-sync-icon" data-close aria-label="إغلاق" title="إغلاق">${ICONS.close}</button></header>`;
        if (s) {
            const where = s.mode === 'owner' ? 'جهاز المعالج (حساب العيادة)' : escape(s.label || 'جهاز مرتبط');
            dialog.innerHTML = head + `<div class="speech-sync-body"><p class="speech-sync-state" ${sync.error ? 'data-error' : 'data-on'}>${sync.error ? escape(sync.error) : `متصل · ${where}`}</p>
                <p>${sync.children.length} طفل من العيادة لهذا التطبيق.${sync.last ? ` آخر مزامنة ${sync.last.toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })}.` : ''} يُرسل التقدم وحده بعد كل تدريب.</p>
                <div class="speech-sync-actions"><button type="button" class="primary" data-now>${ICONS.refresh}مزامنة الآن</button><button type="button" data-off>فصل هذا الجهاز</button></div>${relockButton()}</div>`;
            dialog.querySelector('[data-now]').onclick = () => run(true);
            const off = dialog.querySelector('[data-off]');
            off.onclick = () => { if (!off.dataset.armed) { off.dataset.armed = '1'; off.textContent = 'اضغط مرة أخرى للفصل'; setTimeout(() => { if (off.isConnected) { delete off.dataset.armed; off.textContent = 'فصل هذا الجهاز'; } }, 3000); return; } disconnect(); };
        } else {
            dialog.innerHTML = head + `<div class="speech-sync-body"><p>سجّل الدخول بحساب العيادة مرة واحدة على هذا الجهاز: يظهر الأطفال المسموح لهم في هذا التطبيق، ويصل تقدمهم إلى صفحة التقارير وحده.</p>
                ${sync.error ? `<p class="speech-sync-state" data-error>${escape(sync.error)}</p>` : ''}<p role="status" aria-live="polite"></p>
                <div class="speech-sync-actions"><button type="button" class="primary" data-google>${ICONS.on}تسجيل الدخول بحساب Google</button></div>${relockButton()}</div>`;
            const status = dialog.querySelector('[role=status]'), go = dialog.querySelector('[data-google]');
            go.onclick = async () => {
                go.disabled = true; status.textContent = 'جارٍ تسجيل الدخول…'; sync.error = '';
                try { if (await signInOwner()) { status.textContent = ''; await run(); } }
                catch (error) { status.textContent = String(error?.code || '').includes('closed-by-user') ? '' : 'تعذّر تسجيل الدخول. تحقق من الاتصال وأعد المحاولة.'; }
                go.disabled = false;
            };
        }
        dialog.querySelector('[data-relock]')?.addEventListener('click', () => root.SpeechEntry?.relock());
        dialog.querySelector('[data-close]').onclick = () => dialog.close();
    }
    // Hands the device back to parents: the app opens on the start screen again (name + number, or 013).
    const relockButton = () => root.SpeechEntry ? `<div class="speech-sync-actions"><button type="button" data-relock>قفل التطبيق (شاشة الدخول)</button></div>` : '';
    function open() {
        style();
        if (!dialog) { dialog = document.createElement('dialog'); dialog.className = 'speech-sync'; dialog.dir = 'rtl'; dialog.setAttribute('aria-labelledby', 'speech-sync-title'); document.body.append(dialog); dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); }); }
        fill(); dialog.showModal();
    }
    // Next to «خطة التدخل» ([data-open-plan]), shown and hidden with it (the therapist switch).
    const made = new WeakMap();
    function attach() {
        if (!isPro()) for (const plan of document.querySelectorAll('[data-open-plan]')) {
            // Made once per plan button and kept beside it when an app re-sorts its header.
            const mine = made.get(plan); if (mine) { if (plan.nextElementSibling !== mine) plan.after(mine); continue; }
            const b = document.createElement('button'); made.set(plan, b); b.type = 'button'; b.className = plan.className; b.dataset.speechSync = ''; b.setAttribute('aria-haspopup', 'dialog');
            b.hidden = plan.hidden; b.onclick = open;
            new MutationObserver(() => { b.hidden = plan.hidden; }).observe(plan, { attributes: true, attributeFilter: ['hidden'] });
            plan.after(b); paint();
        }
        document.querySelectorAll('.suite-account-browser').forEach(host => { if (!host.querySelector('[data-clinic-child]') && (state() ? waiting().length : therapistOpen())) extend(host); });
    }
    function init() {
        if (root.SuiteAccounts) root.SuiteAccounts.extend = extend;
        attach(); new MutationObserver(attach).observe(document.body, { childList: true, subtree: true });
        raw = content(); notes = said(); detect(); run(); setInterval(beat, 20000);
        for (const type of ['pointerdown', 'keydown', 'touchstart']) document.addEventListener(type, () => { lastInput = Date.now(); }, { passive: true, capture: true });
        setInterval(tick, 15000);
        // Hidden: what was just practised goes now. Back after a while, or the internet is back: ask again.
        let left = 0; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { left = Date.now(); run(); } else if (sync.user && Date.now() - left > (sync.user.isAnonymous ? 5 : 30) * MINUTE) run(true); });
        addEventListener('online', () => { next = 0; failed = 0; run(); });
    }
    root.SpeechSync = { run, join, joinChild, signInOwner, signOutOwner, detect, expect, disconnect, state, link, waiting, sync, load };
    if (typeof document === 'undefined') return;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(globalThis);
