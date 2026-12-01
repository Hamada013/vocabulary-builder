/* Adds profile persistence and the optional game flow to the existing workplace. */
document.addEventListener('DOMContentLoaded', () => {
    'use strict';
    const P = window.VocProgress;
    const find = key => CATEGORIES.flatMap(category => category.items).find(item => P.key(item) === key);
    let changingProfile = false;
    let restoring = true;
    let practiced = P.active()?.workspace?.practiced || null;
    let worked = P.active()?.workspace?.worked || [];
    let lastResult = P.active()?.workspace?.lastResult || null;
    let wordLevel = P.active()?.workspace?.wordLevel || null;
    let learnedDomain = null;
    let records = [];
    let hadMistake = false;
    let promptQueue = [];
    let run = null;
    // تدريب runs the whole chain: practice → repeat missed cards → test → repeat failed cards → games box.
    let chain = false;
    let repeatToken = 0;
    let startToken = 0;
    const keys = () => [...new Set(app.state.slotsData.filter(slot => slot.item).map(slot => P.key(slot.item)))];
    const signature = () => [...keys()].sort().join('|');
    const save = () => {
        if (restoring || changingProfile) return;
        if (practiced !== signature()) practiced = null;
        if (wordLevel && [...wordLevel.keys].sort().join('|') !== signature()) wordLevel = null;
        P.saveWorkspace({ slotsCount: app.state.slotsCount, slots: app.state.slotsData.map(slot => slot.item ? P.key(slot.item) : null), practiced, lastResult, worked, wordLevel });
    };
    const render = app.renderSlotsContent;
    app.renderSlotsContent = function() {
        render.call(this);save();
        if(this.state.view==='workplace')for(const slot of this.state.slotsData)if(slot.item)window.SessionHomework?.record({activity:'تدريب الكلمات',key:P.key(slot.item),label:slot.item.name});
    };
    const saved = P.active()?.workspace;
    if (saved && Number.isInteger(saved.slotsCount) && saved.slotsCount >= 1 && saved.slotsCount <= 9) {
        app.state.slotsCount = saved.slotsCount;
        app.state.slotsData = Array.from({ length: saved.slotsCount }, (_, id) => ({ id, item: find(saved.slots[id]) || null }));
        app.renderSlotsLayout();
    }
    app.state.stars = 0; app.renderStars(); restoring = false;
    window.addEventListener('voc-profile-beforechange', () => { chain=false;repeatToken++;document.body.classList.remove('voc-automatic-workplace');if(app.state.deleteMode)app.setDeleteMode(false);save(); app.exitTestMode(false); changingProfile = true; });
    window.addEventListener('pagehide', () => { save(); logRun(true); });
    window.addEventListener('voc-profile-memorychange', () => { app.state.deleteMode=false;app.syncDeleteMode();changingProfile = false; practiced = null; lastResult = null; worked = []; wordLevel = null; app.resetSlots(); app.renderSlotsContent(); });
    window.addEventListener('voc-workplace-level-load', event => { practiced = null; lastResult = null; worked = []; wordLevel = event.detail || null; save(); });
    if (new URLSearchParams(location.search).has('workplace')) app.switchView('workplace');

    const title = document.querySelector('#category-modal h2');
    const titleGroup = document.createElement('div'); titleGroup.style.cssText = 'display:flex;align-items:center;gap:8px;flex:1;min-width:0';
    title.before(titleGroup); titleGroup.append(title); title.style.cssText = 'flex:1;min-width:0';
    const libraries = [];
    for (const [domain, label] of [['receptive', 'الكلمات المتقنة في الفهم'], ['expressive', 'الكلمات المتقنة في التعبير']]) {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'voc-choice voc-icon voc-book';
        button.id = `learned-library-${domain}`; button.dataset.learnedDomain = domain;
        button.setAttribute('aria-label', label); button.title = label; button.setAttribute('aria-pressed', 'false');
        button.innerHTML = domain === 'expressive'
            ? '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12c3-1 5-5 7-3l2 1 2-1c2-2 4 2 7 3-3 6-15 6-18 0Z"/><path d="M3 12c6 2 12 2 18 0"/></svg>'
            : '<i class="fas fa-ear-listen" aria-hidden="true"></i>';
        titleGroup.append(button); libraries.push(button); button.hidden = P.isAdmin();
        button.addEventListener('click', () => {
            learnedDomain = learnedDomain === domain ? null : domain;
            libraries.forEach(control => control.setAttribute('aria-pressed', String(control.dataset.learnedDomain === learnedDomain)));
            title.textContent = learnedDomain === 'receptive' ? 'كلمات الفهم' : learnedDomain === 'expressive' ? 'كلمات التعبير' : 'اختر صورة للبطاقة';
            app.handleSearch(document.querySelector('#search-input').value);
        });
    }
    const renderItems = app.renderItemsGrid;
    app.renderItemsGrid = function(items) { renderItems.call(this, items.filter(item => P.inLibrary(item, learnedDomain))); };
    const open = app.modals.open;
    app.modals.open = function(id) { if (id === 'category-modal') app.handleSearch(document.querySelector('#search-input').value); open.call(this, id); };
    // Single-card browsing obeys the same learned-library filter as the picker.
    app.navigateTemplateOne = function(direction) {
        if (this.state.slotsCount !== 1 || this.state.testState.active || this.state.deleteMode) return;
        const slot = this.state.slotsData[0];
        const pool = CATEGORIES.find(c => c.id === (slot.item?.catId || this.state.activeCategory))?.items.filter(item => P.inLibrary(item, learnedDomain)) || [];
        if (!pool.length) return;
        const at = pool.findIndex(item => P.key(item) === P.key(slot.item || ''));
        slot.item = pool[(at + direction + pool.length) % pool.length];
        this.renderSlotsContent(); this.playAudioAndAnimate(slot, document.querySelector('#slot-0'));
    };

    // Games box after the test. «وين؟» always opens the route; the therapist picks the rest.
    // The level comes from the child's account (P.level()).
    const modal = document.createElement('dialog'); modal.id = 'automation-dialog'; modal.className = 'voc-dialog'; modal.setAttribute('aria-labelledby', 'automation-title');
    const iconButton = (attributes, icon, label) => `<button type="button" class="voc-choice voc-icon" ${attributes} aria-label="${label}" title="${label}"><i class="fas fa-${icon}" aria-hidden="true"></i><span class="voc-icon-label" aria-hidden="true">${label}</span></button>`;
    // 2026-12-01: the route as an ordered list: number, drawn icon, name, and a switch (وين؟ always plays first).
    const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const ROUTE = [
        ['where', 'وين؟', 'نلاقي الصورة بالمشهد', '#0284c7', svg('<path d="M9 11V5a2 2 0 0 1 4 0v5m0 0V9a2 2 0 0 1 4 0v3a8 8 0 0 1-8 8h-.5a6 6 0 0 1-5-2.7L3 15a2 2 0 0 1 3.3-2.3L9 15"/>')],
        ['matching', 'المطابقة', 'صورة مع مثيلتها', '#0d9488', svg('<path d="M9 3H4v6h1a3 3 0 1 1 0 6H4v6h6v-1a3 3 0 1 1 6 0v1h5v-6h-1a3 3 0 1 1 0-6h1V3h-6v1a3 3 0 1 1-6 0Z"/>')],
        ['memory', 'الذاكرة', 'نتذكّر مكان الصور', '#7c3aed', svg('<rect x="3" y="6" width="13" height="15" rx="2"/><path d="M8 6V3h13v15h-5"/>')],
        ['test', 'اختبار الفهم', 'نسمع الكلمة ونختار', '#ea580c', svg('<path d="M4 14v-3a8 8 0 0 1 16 0v3M4 12H3v7h4v-7zm16 0h1v7h-4v-7z"/>')],
        ['rapid', 'اختبار التسمية', 'نشوف الصورة ونسمّيها', '#db2777', svg('<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>')]
    ];
    modal.innerHTML = `<header class="route-head"><h2 id="automation-title">نكمل بالألعاب؟</h2><span class="route-level" data-plan-level></span></header>
        <ol class="route-list" id="plan-games" aria-label="الألعاب بالترتيب">${ROUTE.map(([mode, name, hint, color, icon], index) => `<li style="--c:${color}"><span class="route-num" aria-hidden="true">${index + 1}</span><span class="route-icon">${icon}</span><span class="route-name"><b>${name}</b><small>${hint}</small></span>${mode === 'where'
            ? '<span class="route-always" data-fixed="where">دائماً</span>'
            : `<button type="button" class="route-switch" role="switch" data-mode="${mode}" aria-pressed="true" aria-checked="true" aria-label="${name}"><i></i></button>`}</li>`).join('')}</ol>
        <footer class="route-actions"><button type="button" id="start-plan">${svg('<path d="M8 5.5v13l10.5-6.5z"/>')}يلا نلعب</button><button type="button" id="dismiss-plan">عودة للتدريب</button></footer>`;
    document.body.append(modal);
    modal.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => { const on = button.getAttribute('aria-pressed') !== 'true'; button.setAttribute('aria-pressed', String(on)); button.setAttribute('aria-checked', String(on)); button.closest('li').classList.toggle('off', !on); }));
    modal.querySelector('#dismiss-plan').onclick = () => { modal.close(); app.switchView('workplace'); save(); };
    modal.addEventListener('cancel', () => { app.switchView('workplace'); save(); });
    modal.querySelector('#start-plan').onclick = () => {
        const modes = ['where', ...[...modal.querySelectorAll('[data-mode][aria-pressed=true]')].map(button => button.dataset.mode)];
        if (P.startPlan([...new Set([...worked, ...keys()])], modes) && P.storageOK()) { worked = []; save(); location.href = P.planURL(); }
    };
    function showGamesBox() {
        modal.querySelector('[data-plan-level]').textContent = `المستوى: ${P.LEVEL_NAMES[P.level()]}`;
        modal.querySelectorAll('[data-mode]').forEach(button => { button.setAttribute('aria-pressed', 'true'); button.setAttribute('aria-checked', 'true'); button.closest('li').classList.remove('off'); });
        modal.showModal();
    }

    // Repetition: each missed card once, big, with its word, then 1 second. It runs by itself;
    // Escape stops it. Uses the workplace audio element, which the تدريب/اختبار tap unlocked.
    const repeat = document.createElement('dialog'); repeat.id = 'repeat-cards'; repeat.className = 'voc-repeat'; repeat.setAttribute('aria-label', 'إعادة البطاقات');
    repeat.innerHTML = '<figure><img alt=""><figcaption></figcaption></figure>';
    repeat.addEventListener('cancel', () => { repeatToken++; app.stopCardPlayback(); });
    document.body.append(repeat);
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    // Resolves when the word has finished (or failed, or 8 s passed, or the repetition was stopped).
    function hear(item, token) {
        return new Promise(resolve => {
            const audio = app.getCardAudio(); app.stopCardPlayback();
            const watch = setInterval(() => { if (token !== repeatToken) { audio.pause(); done(); } }, 100);
            const timer = setTimeout(() => { audio.pause(); done(); }, 8000);
            function done() { clearTimeout(timer); clearInterval(watch); audio.onended = audio.onerror = null; resolve(); }
            audio.onended = done; audio.onerror = done; audio.src = item.audio;
            audio.play().catch(done);
        });
    }
    async function repeatCards(list) {
        const items = [...new Set(list)].map(find).filter(Boolean), token = ++repeatToken;
        if (!items.length) return true;
        const figure = repeat.querySelector('figure');
        repeat.showModal();
        for (const item of items) {
            if (token !== repeatToken) break;
            repeat.querySelector('img').src = item.image; repeat.querySelector('figcaption').textContent = item.name;
            figure.classList.remove('voc-repeat-in'); void figure.offsetWidth; figure.classList.add('voc-repeat-in');
            await hear(item, token); if (token !== repeatToken) break;
            await pause(1000);
        }
        if (repeat.open) repeat.close();
        return token === repeatToken;
    }
    // A card counts as missed when the child chose another picture before finding it.
    const missedKeys = () => [...new Set(records.filter(record => !record.correct).map(record => record.key))];

    function logRun(partial) {
        if (!run || run.logged || !records.length) return;
        run.logged = !partial;
        P.logSession({ id: run.id, started: run.started, source: 'workplace', domain: 'receptive', kind: run.mode === 'practice' ? 'practice' : 'assessment', partial,
            records: records.map(record => ({ key: record.key, correct: record.correct ? 1 : 0, total: 1 })) });
    }
    const exit = app.exitTestMode;
    app.exitTestMode = function(showMessage = true) { if(showMessage){chain=false;repeatToken++;document.body.classList.remove('voc-automatic-workplace');}startToken++; this.stopCardPlayback(); window.VocCountdown.cancel(); if (this.state.testState.active) logRun(true); exit.call(this, showMessage); };
    const start = app.handleModeButtonClick;
    app.handleModeButtonClick = async function(type) {
        if(this.state.deleteMode)this.setDeleteMode(false);
        if (this.state.testState.active && this.state.mode === type) { start.call(this, type); return; }
        if (!keys().length) { this.showToast('أضف بطاقة للبدء', 'warning'); return; }
        this.exitTestMode(false);
        if (type === 'test' && practiced === signature()) {
            const filled = this.state.slotsData.filter(slot => slot.item);
            if (filled.length > 1) {
                const items = filled.map(slot => slot.item), shift = 1 + Math.floor(Math.random() * (filled.length - 1));
                filled.forEach((slot, index) => { slot.item = items[(index + shift) % items.length]; });
                this.renderSlotsContent();
            }
        }
        this.primeCardAudio();
        const token = ++startToken;
        if (!await window.VocCountdown.start() || token !== startToken) return;
        run = { id: `workplace-${Date.now()}-${Math.random().toString(36).slice(2)}`, started: new Date().toISOString(), mode: type, logged: false };
        records = []; hadMistake = false;
        const pool = this.state.slotsData.filter(slot => slot.item);
        promptQueue = [];
        while (promptQueue.length < 10) {
            const shuffled = [...pool].sort(() => Math.random() - .5);
            promptQueue.push(...shuffled.map(slot => P.key(slot.item)));
        }
        promptQueue.length = 10;
        this.state.stars = 0; this.renderStars(); start.call(this, type);
    };
    const next = app.nextTrial;
    app.nextTrial = function() {
        if (this.state.testState.active && this.state.testState.trialsLeft <= 0) {
            const mode = this.state.mode;
            const correct = records.filter(record => record.correct).length;
            const percentage = Math.round(correct / Math.max(1, records.length) * 100);
            if (mode === 'practice') practiced = signature();
            else { P.record('receptive', records); P.completeWordLevel(wordLevel, records, true); lastResult = { percentage, correct, total: records.length, date: new Date().toISOString() }; }
            logRun(false);
            this.exitTestMode(false); this.state.stars = 0; this.renderStars(); save();
            worked=[...new Set([...worked,...keys()])];save();
            const missed = missedKeys();
            if (mode === 'practice') {
                // Practice → missed cards → test, all without a button.
                chain = true;
                void repeatCards(missed).then(finished => { if (finished && chain) void this.handleModeButtonClick('test'); });
            } else {
                chain = false;
                void repeatCards(missed).then(finished => { if (finished) showGamesBox(); });
            }
            return;
        }
        next.call(this);
        if (this.state.testState.active) {
            this.state.testState.targetItem = find(promptQueue[this.state.testState.completedTrials]) || this.state.testState.targetItem;
            document.querySelectorAll('.slot').forEach(el => el.classList.remove('animate-pulse-hint'));
            if (this.state.mode === 'practice') {
                const index = this.state.slotsData.findIndex(slot => slot.item && P.key(slot.item) === P.key(this.state.testState.targetItem));
                document.getElementById(`slot-${index}`)?.classList.add('animate-pulse-hint');
            }
        }
    };
    const answer = app.evaluateTestAnswer;
    app.evaluateTestAnswer = function(index) {
        const trial = this.state.testState, item = this.state.slotsData[index]?.item;
        if (!trial.active || trial.answering || !item || !trial.targetItem) return;
        const correct = P.key(item) === P.key(trial.targetItem);
        window.SessionHomework?.record({activity:this.state.mode==='practice'?'تدريب فهم الكلمات':'اختبار فهم الكلمات',key:P.key(trial.targetItem),label:trial.targetItem.name,
            kind:correct&&this.state.mode!=='practice'?'assessment':'practice',domain:'receptive',correct:Number(!hadMistake),total:correct?1:0,needsHelp:!correct||hadMistake});
        if (correct) { records.push({ key: P.key(trial.targetItem), correct: !hadMistake }); hadMistake = false; }
        else hadMistake = true;
        answer.call(this, index);
    };
    const setStars = app.setStars;
    app.setStars = function(count) {
        if (this.state.testState.active) { this.state.stars = Math.max(0, Math.min(10, count)); this.renderStars(); }
        else setStars.call(this, count);
    };
});
