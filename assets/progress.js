/* Device-local child profiles, independent skill evidence, and a resumable game plan. */
((root) => {
    'use strict';
    const STORAGE = 'vocabulary-builder-v1';
    const THERAPIST = 'vocabulary-builder-therapist';
    // Route order: «وين؟» first, then matching and memory, then the comprehension and naming tests.
    // Rounds saved for retired games (balloons, reveal) are skipped by currentRound().
    const modes = ['where', 'matching', 'memory', 'test', 'rapid'];
    // Each child has a level, set on the account: سهل / متوسط / متقدم.
    const LEVEL_NAMES = { easy: 'سهل', moderate: 'متوسط', advanced: 'متقدم' };
    const difficulties = ['easy', 'moderate', 'advanced'];
    // Listening difficulty is the actual choice count; naming uses the response timer.
    function assessmentDifficulty(domain, settings, poolSize) {
        const index = domain === 'receptive'
            ? (poolSize >= settings.level ? [2, 4, 6].indexOf(settings.level) : -1)
            : domain === 'expressive' ? [6, 4, 2].indexOf(settings.duration) : -1;
        return difficulties[index] || null;
    }
    // The app's language (lang.js). English keeps its own evidence beside the Arabic one: word and level ids start with «en:», sessions
    // carry lang, and the plan and the road are saved in child.en. Records without a language are Arabic.
    const EN = root.AppLang?.lang === 'en', own = id => EN ? `en:${id}` : id, langOf = entry => entry?.lang || 'ar', LANG = EN ? 'en' : 'ar';
    function create(storage, onError = () => {}) {
        const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const read = () => {
            try { const saved = JSON.parse(storage.getItem(STORAGE)); if (saved?.schema === 1 && Array.isArray(saved.children)) return saved; } catch {}
            return null;
        };
        let data = read() || { schema: 1, active: null, children: [] };
        let baseline = clone(data);
        let resetEpochs = { ...data.accountResets };
        let storageOK = true;
        const persist = (activate = false) => {
            let localActive = data.active;
            const merged = read() || { schema: 1, active: null, children: [] };
            if (merged.deletedChildren?.[localActive]) localActive = null;
            if ((merged.accountResets?.[localActive] || null) !== (resetEpochs[localActive] || null)) return false;
            // SENB owns child.senb. Never replace it with a stale VOC tab's copy.
            for (const child of data.children) {
                if((merged.accountResets?.[child.id]||null)!==(resetEpochs[child.id]||null))continue;
                if (merged.deletedChildren?.[child.id]) continue;
                const before = baseline.children.find(saved => saved.id === child.id);
                let saved = merged.children.find(entry => entry.id === child.id);
                if (!saved) { merged.children.push(clone(child)); continue; }
                for (const field of ['name', 'level', 'role', 'created', 'apps', 'words', 'workspace', 'plan', 'sessions', 'homeLesson', 'wordLevels', 'intervention', 'roadmap', 'en']) {
                    if (same(child[field], before?.[field])) continue;
                    if (field === 'apps') { saved.apps = { ...saved.apps, ...Object.fromEntries(Object.entries(child.apps || {}).filter(([, value]) => value === true)) }; }
                    else if (field === 'words') {
                        saved.words ||= {};
                        for (const [key, word] of Object.entries(child.words || {})) {
                            saved.words[key] ||= {};
                            for (const [domain, result] of Object.entries(word)) if (!same(result, before?.words?.[key]?.[domain])) {
                                // Separate tabs may earn different levels of the same skill.
                                const levels = { ...saved.words[key][domain]?.levels, ...result.levels };
                                saved.words[key][domain] = { ...clone(result), levels, passed: difficulties.every(level => levels[level] === true) };
                            }
                        }
                    } else if (field === 'wordLevels') {
                        saved.wordLevels ||= {};
                        for (const [id, level] of Object.entries(child.wordLevels || {})) if (!same(level, before?.wordLevels?.[id])) saved.wordLevels[id] = clone(level);
                    } else if (field === 'sessions') {
                        const sessions = new Map((saved.sessions || []).map(session => [session.id, session]));
                        for (const session of child.sessions || []) {
                            const prior = sessions.get(session.id);
                            if (!prior || prior.partial && (!session.partial || session.records.length > prior.records.length)) sessions.set(session.id, clone(session));
                        }
                        saved.sessions = [...sessions.values()];
                    } else if (field === 'en') {
                        saved.en ||= {};
                        for (const [part, value] of Object.entries(child.en || {})) if (!same(value, before?.en?.[part])) saved.en[part] = clone(value);
                    } else saved[field] = clone(child[field]);
                }
            }
            // Only an explicit sign-in changes the shared active child.
            if (activate || !merged.active) merged.active = localActive;
            try {
                storage.setItem(STORAGE, JSON.stringify(merged)); storageOK = true;
                data = { ...merged, active: localActive }; baseline = clone(data); return true;
            } catch { storageOK = false; onError(); return false; }
        };
        // Preserve old word summaries without inventing a historical session log.
        for (const child of data.children) {
            child.words ||= {};
            child.role = 'child';
            if (!Array.isArray(child.sessions)) {
                child.sessions = [];
                for (const [key, word] of Object.entries(child.words)) for (const domain of ['receptive', 'expressive']) {
                    const result = word[domain];
                    if (result?.date && result.total > 0) child.sessions.push({ id: `legacy-${key}-${domain}`, date: result.date, source: 'saved', domain, kind: 'snapshot', legacy: true,
                        records: [{ key, correct: result.correct, total: result.total }] });
                }
            }
            child.created ||= child.sessions.map(session => session.date).filter(Boolean).sort()[0] || null;
        }
        const active = () => data.children.find(child => child.id === data.active) || null;
        // The Hamada/admin owner account was retired on 2026-11-19 (accounts.js hides old records): nobody is admin.
        const isAdmin = () => false;
        // Therapist mode (password-protected, this tab only) opens every level without changing the child's records.
        const therapist = () => { try { return root.localStorage?.getItem(THERAPIST) === 'on' || root.sessionStorage?.getItem(THERAPIST) === 'on'; } catch { return false; } };
        const key = item => typeof item === 'string' ? item : `${item.catId}_${item.id}`;
        const mastered = (item, domain) => {
            const word = !isAdmin() && active()?.words[own(key(item))];
            const passed = skill => difficulties.every(level => word?.[skill]?.levels?.[level] === true);
            return domain ? ['receptive', 'expressive'].includes(domain) && passed(domain) : passed('receptive') && passed('expressive');
        };
        const inLibrary = (item, domain = null, learningDomain = null) => domain
            ? mastered(item, domain) : !mastered(item, learningDomain);
        const sameKeys = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');
        const wordLevelCompleted = level => {
            const saved = active()?.wordLevels?.[own(level?.id)];
            return !isAdmin() && saved?.completed === true && sameKeys(saved.keys, level?.keys);
        };
        const wordLevelUnlocked = level => {
            if (!level || !active()) return false;
            if (isAdmin() || therapist() || !level.previousId) return true;
            const previous = active().wordLevels?.[own(level.previousId)];
            return previous?.completed === true && sameKeys(previous.keys, level.previousKeys);
        };
        function completeWordLevel(level, records, completed = false) {
            if (!completed || !active() || isAdmin() || !level || typeof level.id !== 'string' || !Array.isArray(level.keys) || level.keys.length < 2 || !wordLevelUnlocked(level)) return false;
            const workspace = active().workspace;
            if (workspace?.wordLevel?.id !== level.id || !sameKeys(workspace.slots?.filter(Boolean), level.keys)) return false;
            if (!Array.isArray(records) || !records.length || records.some(record => !level.keys.includes(record.key) || record.correct !== true)
                || !level.keys.every(key => records.some(record => record.key === key))) return false;
            active().wordLevels ||= {};
            active().wordLevels[own(level.id)] = { completed: true, keys: [...level.keys], categoryId: level.categoryId, date: new Date().toISOString() };
            return persist();
        }
        // The child's level picks the number of pictures (2 / 4 / 6) and the naming time (6 / 4 / 2 s).
        const level = () => LEVEL_NAMES[active()?.level] ? active().level : 'easy';
        function setLevel(childId, value) {
            const child = data.children.find(entry => entry.id === childId);
            if (!child || !LEVEL_NAMES[value]) return false;
            child.level = value; return persist();
        }
        // Rename keeps everything else; a name already used by another child is refused.
        function rename(childId, name) {
            name = String(name || '').normalize('NFKC').trim().replace(/\s+/g, ' ').slice(0, 60);
            const child = data.children.find(entry => entry.id === childId);
            if (!child || !name || data.children.some(entry => entry.id !== childId && entry.name.toLocaleLowerCase() === name.toLocaleLowerCase())) return false;
            child.name = name; return persist();
        }
        function signIn(name, newLevel = 'easy') {
            const resetData=read();
            if(JSON.stringify(resetData?.accountResets||{})!==JSON.stringify(resetEpochs)){data=resetData||data;baseline=clone(data);resetEpochs={...data.accountResets};}

            data.children = data.children.filter(child => !read()?.deletedChildren?.[child.id]);
            name = String(name || '').normalize('NFKC').trim().replace(/\s+/g, ' ').slice(0, 60);
            if (!name) return null;
            // Reuse identities created in an already-open SENB tab.
            for (const child of read()?.children || []) if (!data.children.some(saved => saved.id === child.id)) data.children.push(clone(child));
            let child = data.children.find(c => c.name.toLocaleLowerCase() === name.toLocaleLowerCase());
            if (!child) { child = { id: root.crypto?.randomUUID?.() || `child-${Date.now()}-${Math.random().toString(36).slice(2)}`, name, level: LEVEL_NAMES[newLevel] ? newLevel : 'easy', role: 'child', apps: { voc: true }, created: new Date().toISOString(), words: {}, workspace: null, plan: null, sessions: [] }; data.children.push(child); }
            child.apps = { ...child.apps, voc: true, senb: true, taffaha: true };
            data.active = child.id; persist(true); return active();
        }
        function record(domain, records, difficulty = null) {
            if (!['receptive', 'expressive'].includes(domain) || !active() || isAdmin()) return;
            const groups = new Map();
            for (const entry of records) { const k = key(entry.key); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(entry.correct === true); }
            for (const [k, results] of groups) {
                const word = active().words[own(k)] ||= {};
                const correct = results.filter(Boolean).length;
                const levels = { ...word[domain]?.levels };
                if (difficulties.includes(difficulty) && correct === results.length) levels[difficulty] = true;
                word[domain] = { levels, passed: difficulties.every(level => levels[level] === true),
                    percentage: Math.round(correct / results.length * 100), correct, total: results.length, date: new Date().toISOString() };
            }
            persist();
        }
        function logSession(session) {
            const child = active();
            if (!child || !session.id) return;
            const index = child.sessions.findIndex(saved => saved.id === session.id);
            const entry = { ...session, date: session.date || new Date().toISOString(), records: (session.records || []).map(record => ({ ...record })), ...(EN ? { lang: 'en' } : {}) };
            // 2026-12-01: who ran it, for the day-by-day report (parents signed in with name + number, else the therapist).
            if (!entry.by) { let mode = null; try { mode = JSON.parse(root.localStorage?.getItem('speech-entry-v1'))?.mode; } catch {} entry.by = mode === 'parent' ? 'parents' : 'therapist'; }
            if (index < 0) child.sessions.push(entry);
            else if (child.sessions[index].partial && (!entry.partial || entry.records.length > child.sessions[index].records.length)) child.sessions[index] = entry;
            else return;
            persist();
        }
        // options.only: play exactly these games (the road map's review day is the two tests only);
        // options.back: where the route ends (the road map comes back to itself).
        function startPlan(keys, games, difficulty = level(), options = {}) {
            if (!active()) return null;
            keys = [...new Set(keys)];
            games = modes.filter(mode => (mode === 'where' && !options.only) || games.includes(mode));
            if (!keys.length || !games.length) return null;
            const rank = ['easy', 'moderate', 'advanced'].indexOf(difficulty);
            const level = [2, 4, 6][Math.max(0, rank)];
            const rounds = [];
            for (const mode of games) {
                // A small memory board can span several rounds without dropping any workplace cards.
                const batches = mode === 'memory' ? Array.from({ length: Math.ceil(keys.length / level) }, (_, i) => keys.slice(i * level, (i + 1) * level)) : [keys];
                for (const pool of batches) rounds.push({ mode, keys: pool, settings: { level, length: keys.length, duration: [6, 4, 2][Math.max(0, rank)], labels: false, sound: mode !== 'rapid', fixedPool: true } });
            }
            active().plan = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, difficulty, keys, rounds, position: 0, ...(EN ? { lang: 'en' } : {}), ...(options.back ? { back: options.back } : {}) }; persist(); return active().plan;
        }
        const currentRound = () => {
            const plan = active()?.plan;
            if (plan && langOf(plan) !== LANG) { active().plan = null; persist(); return null; } // a route started in the other language
            // A round for a game that no longer exists (e.g. اكشف الصورة) is skipped.
            if (plan?.rounds) { const from = plan.position; while (plan.rounds[plan.position] && !modes.includes(plan.rounds[plan.position].mode)) plan.position++; if (plan.position !== from) persist(); }
            return plan?.rounds?.[plan.position] || null;
        };
        function advancePlan(planId, position, evidence = null) {
            const plan = active()?.plan;
            if (!plan || plan.id !== planId || plan.position !== position) return null;
            plan.evidence ||= [];
            if (evidence && ['receptive', 'expressive'].includes(evidence.domain)) plan.evidence.push({ domain: evidence.domain, records: evidence.records.filter(record => plan.keys.includes(record.key)).map(record => ({ key: record.key, correct: record.correct === true })) });
            plan.position++;
            if (plan.position >= plan.rounds.length) {
                active().homeLesson = { planId: plan.id, date: new Date().toISOString(), keys: [...plan.keys], evidence: plan.evidence, ...(plan.back ? { back: plan.back } : {}) };
                active().plan = null;
            }
            persist(); return currentRound();
        }
        return { key, active, isAdmin, therapist, mastered,
            intervention: () => clone((EN ? active()?.en?.intervention : active()?.intervention) || null),
            saveIntervention: plan => { if (!active()) return false; if (EN) active().en = { ...active().en, intervention: clone(plan) }; else active().intervention = clone(plan); return persist(); },
            // 2026-12-01: the road map's own small record (times each station was played, and the day-by-day log).
            roadmap: () => clone((EN ? active()?.en?.roadmap : active()?.roadmap) || { plays: {}, days: {} }),
            saveRoadmap: map => { if (!active()) return false; if (EN) active().en = { ...active().en, roadmap: clone(map) }; else active().roadmap = clone(map); return persist(); }, inLibrary, assessmentDifficulty, wordLevelCompleted, wordLevelUnlocked, completeWordLevel, signIn, record, logSession, startPlan, currentRound, advancePlan, storageOK: () => storageOK,
            children: () => data.children.map(({ id, name, role, level }) => ({ id, name, role, level: LEVEL_NAMES[level] ? level : 'easy' })),
            level, setLevel, rename, LEVEL_NAMES,
            reportChildren: id => {
                if (!active()) return [];
                if (!isAdmin()) id = active().id;
                let children = data.children;
                try { const latest = JSON.parse(storage.getItem(STORAGE)); if (Array.isArray(latest?.children)) children = latest.children; } catch {}
                return children.filter(child => child.role !== 'admin' && child.name?.toLocaleLowerCase() !== 'hamada' && (!id || child.id === id)).map(child => JSON.parse(JSON.stringify({ ...child, sessions: Array.isArray(child.sessions) ? child.sessions : data.children.find(saved => saved.id === child.id)?.sessions || [] }))).map(child => ({ ...child, sessions: child.sessions.filter(session => langOf(session) === LANG) }));
            },
            scope: name => active() ? `${name}-child-${active().id}${data.accountResets?.[active().id]?`-reset-${data.accountResets[active().id]}`:''}${EN?'-en':''}` : name,
            saveWorkspace: workspace => { if (active()) { active().workspace = workspace; persist(); } },
            cancelPlan: () => { if (active()) { active().plan = null; persist(); } },
            planURL: () => currentRound() ? `${currentRound().mode}.html?plan=1` : (active()?.homeLesson?.back && !active()?.plan ? active().homeLesson.back : 'index.html?workplace=1') };
    }
    const api = { create, STORAGE };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root.document) {
        let storage; try { storage = root.localStorage; } catch { storage = { getItem() {}, setItem() { throw new Error('unavailable'); } }; }
        root.VocProgress = create(storage, () => root.dispatchEvent(new Event('voc-storage-error')));
        root.addEventListener('storage', event => {
            if (event.key !== STORAGE || !event.newValue) return;
            let latest; try { latest = JSON.parse(event.newValue); } catch { return; }
            if (latest?.active && latest.active !== root.VocProgress.active()?.id) {
                root.dispatchEvent(new Event('voc-profile-beforechange'));
                root.location.reload();
            }
        });
    }
})(globalThis);
