/* Boy or girl (2026-12-25): the app says «شاطر» to a boy and «شاطرة» to a girl. Identical copies in every app.
 *   ChildVoice.of(name)            'male', 'female' or '' (not chosen: only phrases that fit both are played)
 *   ChildVoice.active()            the same for the child whose account is open
 *   ChildVoice.toggle(child)       the two small faces beside the level in «حسابات الأطفال»
 * The choice is made once on the clinic board (the child's account card) and reaches every app with the sync
 * (assets/suite-child.js). A choice made here counts on this device until the board's answer changes. */
((root) => {
    'use strict';
    const KEY = 'speech-child-voice-v1';
    const clean = name => String(name || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
    const kind = value => /^(f|girl|أنث|انث|بنت)/i.test(value || '') ? 'female' : /^(m|boy|ذكر|صبي|ولد)/i.test(value || '') ? 'male' : '';
    let memory = { chosen: {}, clinic: {} };
    function read() { try { const saved = JSON.parse(root.localStorage.getItem(KEY)); if (saved) memory = { chosen: saved.chosen || {}, clinic: saved.clinic || {} }; } catch {} return memory; }
    function write(data) { memory = data; try { root.localStorage.setItem(KEY, JSON.stringify(data)); } catch {} }
    // The board's answer, kept by assets/suite-child.js. A new answer there replaces a choice made here before it.
    function learn() {
        const data = read(); let changed = false, board = {};
        try { board = JSON.parse(root.localStorage.getItem('speech-child-profile-v1')) || {}; } catch {}
        for (const child of Object.values(board)) { const value = kind(child.gender), name = clean(child.name); if (value && data.clinic[name] !== value) { data.clinic[name] = value; delete data.chosen[name]; changed = true; } }
        if (changed) write(data);
        return changed;
    }
    const of = name => { learn(); const data = read(), key = clean(name); return kind(data.chosen[key] || data.clinic[key]); };
    const set = (name, value) => { const data = read(); data.chosen[clean(name)] = kind(value); write(data); };
    const rename = (from, to) => { const data = read(); for (const part of [data.chosen, data.clinic]) if (part[clean(from)] && clean(from) !== clean(to)) { part[clean(to)] = part[clean(from)]; delete part[clean(from)]; } write(data); };
    const active = () => of((root.VocProgress || root.SenbProgress || root.TaffahaProgress || root.InterventionGoals?.APP?.progress?.())?.active?.()?.name);
    // The same faces as the reports page.
    const face = girl => `<svg viewBox="0 0 64 64" aria-hidden="true">${girl ? '<path d="M11 34c0-18 9-26 21-26s21 8 21 26v20H11z" fill="#7a4f35" stroke="#22445a" stroke-width="2.6" stroke-linejoin="round"/>' : ''}<circle cx="32" cy="36" r="18" fill="#f6d1b4" stroke="#22445a" stroke-width="2.6"/><path d="${girl ? 'M14 34c2-14 10-17 18-17s16 3 18 17c-8-2-13-5-18-10-5 5-10 8-18 10z' : 'M14 33c0-14 8-19 18-19s18 5 18 19c-5-1-7-4-8-8-6 3-14 3-20 0-1 4-3 7-8 8z'}" fill="#7a4f35" stroke="#22445a" stroke-width="2.6" stroke-linejoin="round"/><circle cx="25" cy="38" r="2.6" fill="#22445a"/><circle cx="39" cy="38" r="2.6" fill="#22445a"/><path d="M26 45q6 5 12 0" fill="none" stroke="#22445a" stroke-width="2.4" stroke-linecap="round"/></svg>`;
    function toggle(child) {
        const group = document.createElement('div'); group.className = 'child-voice'; group.setAttribute('role', 'group'); group.setAttribute('aria-label', `صبي أو بنت: ${child.name}`);
        const buttons = [['male', 'صبي'], ['female', 'بنت']].map(([id, label]) => {
            const button = document.createElement('button'); button.type = 'button'; button.dataset.voice = id; button.title = label; button.setAttribute('aria-label', label); button.innerHTML = face(id === 'female');
            button.onclick = () => { set(child.name, id); show(); root.VocPrompts?.say?.('praise-2', id); };
            group.append(button); return button;
        });
        function show() { const value = of(child.name); buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.voice === value))); }
        root.addEventListener?.('child-voice-learned', show); show();
        return group;
    }
    root.ChildVoice = { of, set, rename, active, toggle };
    if (typeof module !== 'undefined' && module.exports) module.exports = root.ChildVoice;
    if (!root.document) return;
    const style = document.createElement('style');
    style.textContent = `.child-voice{display:inline-flex;flex:none;align-self:center;gap:2px;padding:2px;border-radius:999px;background:#eef4f7}
.child-voice button{display:grid;place-items:center;width:36px;height:36px;padding:0;border:2px solid transparent;border-radius:50%;background:transparent;cursor:pointer}
.child-voice svg{display:block;width:26px;height:26px;opacity:.45;filter:grayscale(1)}
.child-voice button[aria-pressed=true]{background:#fff;border-color:#0284c7}.child-voice button[aria-pressed=true] svg{opacity:1;filter:none}
.child-voice button:focus-visible{outline:3px solid #0284c7;outline-offset:1px}`;
    document.head.append(style);
    root.addEventListener('suite-child', () => { if (learn()) root.dispatchEvent(new Event('child-voice-learned')); });
})(globalThis);
