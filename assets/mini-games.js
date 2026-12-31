/* «وين؟»: a simple drawn scene (room, garden, bedroom) with the cards placed on, under, above,
 * in front of and behind its objects. The app says «وين» + the word and the child taps that card.
 * Every game opens with an automatic demonstration (a hand shows the right card), then 1-2-3.
 * Each word is asked once; the number of cards comes from the child's level (2 / 3 / 4).
 * Every delayed step belongs to a ticket; stopping or leaving cancels it. */
((root) => {
    'use strict';
    const MINI_MODES = {
        where: { title: 'وين؟', description: 'اسمع الكلمة ولاقي صورتها بالمكان', icon: 'hand-pointer', domain: 'receptive' }
    };
    const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const normalize = word => String(word).normalize('NFKC').replace(/[ً-ٰٟـ\s]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي');
    /** Each word once, in a random order. */
    const buildTrials = keys => shuffle([...new Set(keys)]);
    /** Cards in the scene for a level: plan levels 2/4/6 or the account levels. */
    function cardCount(level) {
        return { 2: 2, 4: 3, 6: 4, easy: 2, moderate: 3, advanced: 4 }[level] || 2;
    }
    /** Distinct distractors: the session's own words first, then the same category, never a picture or word equal to the target's. */
    function distractors(target, count, pool, bank) {
        const used = new Set([normalize(target.name)]), pictures = new Set([target.imageHash]), out = [];
        const take = list => { for (const item of shuffle(list)) { if (out.length >= count) return; if (used.has(normalize(item.name)) || pictures.has(item.imageHash)) continue; used.add(normalize(item.name)); pictures.add(item.imageHash); out.push(item); } };
        take(pool.filter(item => item.key !== target.key));
        take(bank.filter(item => item.catId === target.catId));
        take(bank);
        return out;
    }

    // ---------- Scenes ----------
    // Stage is 5:3. Objects and card spots are in % of the stage; z orders cards in front of or behind objects.
    // Card spots name the place word so the scene always has a real «on / under / above / in front / behind».
    const ink = 'stroke="#3b2f2a" stroke-width="4" stroke-linejoin="round"';
    // Scene drawings (redrawn 2026-12-01: depth, panels, patterns; same sizes so the card spots still fit).
    // ---- Bedroom ----
    const B_BG = `<rect width="1000" height="600" fill="#efe7fb"/>
    <g fill="#e4d8f6">${Array.from({ length: 10 }, (_, i) => Array.from({ length: 5 }, (_, j) => `<circle cx="${50 + i * 100 + (j % 2) * 50}" cy="${40 + j * 85}" r="5"/>`).join('')).join('')}</g>
    <rect x="380" y="40" width="240" height="190" rx="18" fill="#2c3e7a" ${ink}/>
    <g fill="#ffe082">${[[420, 80], [470, 150], [560, 90], [590, 170], [440, 200]].map(([x, y]) => `<path d="M${x} ${y - 10}l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z"/>`).join('')}</g>
    <path d="M535 170a38 38 0 1 0 30-68 30 30 0 1 1-30 68z" fill="#fff59d"/>
    <path d="M500 40v190M380 135h240" stroke="#3b2f2a" stroke-width="6"/>
    <path d="M366 30h268" stroke="#8a5c38" stroke-width="10" stroke-linecap="round"/>
    <path d="M372 36q-10 110 26 210h-34q-20-100-14-210z" fill="#b39ddb" ${ink}/><path d="M628 36q10 110-26 210h34q20-100 14-210z" fill="#b39ddb" ${ink}/>
    <rect y="430" width="1000" height="170" fill="#d7b58f"/>
    ${Array.from({ length: 4 }, (_, i) => `<path d="M0 ${470 + i * 40}h1000" stroke="#c49b70" stroke-width="3"/>`).join('')}
    ${Array.from({ length: 12 }, (_, i) => `<path d="M${(i * 97 + (i % 2) * 40) % 1000} ${430 + (i % 4) * 40}v40" stroke="#c49b70" stroke-width="3"/>`).join('')}
    <rect y="420" width="1000" height="16" fill="#fff" stroke="#c9b6e8" stroke-width="3"/>
    <ellipse cx="640" cy="555" rx="300" ry="34" fill="#9fa8da" ${ink}/><ellipse cx="640" cy="555" rx="240" ry="22" fill="none" stroke="#e8eaf6" stroke-width="6" stroke-dasharray="18 12"/>`;
    const CUPBOARD = `<svg viewBox="0 0 240 760"><rect x="18" y="716" width="34" height="40" rx="6" fill="#4f7fa3" ${ink}/><rect x="188" y="716" width="34" height="40" rx="6" fill="#4f7fa3" ${ink}/>
    <rect x="4" y="30" width="232" height="694" rx="14" fill="#8ec5e8" ${ink}/><rect x="180" y="34" width="52" height="686" rx="10" fill="#79b3db"/>
    <rect x="0" y="4" width="240" height="40" rx="10" fill="#6fa8d6" ${ink}/>
    <path d="M120 44v560" ${ink}/>
    <rect x="22" y="64" width="84" height="230" rx="10" fill="#a9d4f0" ${ink}/><rect x="134" y="64" width="84" height="230" rx="10" fill="#a9d4f0" ${ink}/>
    <rect x="22" y="318" width="84" height="266" rx="10" fill="#a9d4f0" ${ink}/><rect x="134" y="318" width="84" height="266" rx="10" fill="#a9d4f0" ${ink}/>
    <circle cx="104" cy="306" r="11" fill="#ffca28" ${ink}/><circle cx="136" cy="306" r="11" fill="#ffca28" ${ink}/>
    <rect x="18" y="606" width="204" height="100" rx="10" fill="#79b3db" ${ink}/><rect x="96" y="646" width="48" height="16" rx="8" fill="#ffca28" ${ink}/>
    <path d="M34 80v80" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".7"/></svg>`;
    const LAMP = `<svg viewBox="0 0 110 340"><ellipse cx="55" cy="60" rx="54" ry="50" fill="#fff59d" opacity=".55"/>
    <rect x="49" y="84" width="12" height="110" rx="5" fill="#8a5c38" ${ink}/><ellipse cx="55" cy="196" rx="26" ry="8" fill="#8a5c38" ${ink}/>
    <path d="M26 6h58l20 80H6z" fill="#ffcc80" ${ink}/><path d="M33 6l-10 80M55 6v80M77 6l10 80" stroke="#ffb74d" stroke-width="7"/><path d="M26 6h58l20 80H6z" fill="none" ${ink}/>
    <rect x="4" y="204" width="102" height="118" rx="10" fill="#c28e5e" ${ink}/><rect x="0" y="198" width="110" height="18" rx="6" fill="#a8744a" ${ink}/>
    <rect x="16" y="234" width="78" height="34" rx="6" fill="#d9a774" ${ink}/><rect x="16" y="278" width="78" height="34" rx="6" fill="#d9a774" ${ink}/>
    <circle cx="55" cy="251" r="5" fill="#3b2f2a"/><circle cx="55" cy="295" r="5" fill="#3b2f2a"/>
    <rect x="10" y="322" width="14" height="16" rx="3" fill="#8a5c38"/><rect x="86" y="322" width="14" height="16" rx="3" fill="#8a5c38"/></svg>`;
    const BED = `<svg viewBox="0 0 460 400"><rect x="40" y="226" width="26" height="170" rx="6" fill="#8a5c38" ${ink}/><rect x="420" y="226" width="26" height="170" rx="6" fill="#8a5c38" ${ink}/>
    <path d="M4 304V40q0-36 36-36h0q20 0 20 30v270z" fill="#b5835a" ${ink}/><path d="M18 60v200" stroke="#d6a77a" stroke-width="8" stroke-linecap="round"/>
    <rect x="30" y="140" width="426" height="86" rx="18" fill="#fafafa" ${ink}/>
    <path d="M60 118q0-26 40-26h20q34 0 34 26v8q0 18-34 18h-20q-40 0-40-18z" fill="#fff" ${ink}/><path d="M80 112q30-10 60 0" fill="none" stroke="#d1d5db" stroke-width="4" stroke-linecap="round"/>
    <path d="M170 112h270q16 0 16 16v84q0 20-20 20H190q-20 0-20-20z" fill="#f48fb1" ${ink}/>
        <g fill="#fce4ec">${[[220, 150], [290, 140], [360, 156], [420, 140], [250, 196], [330, 200], [400, 196]].map(([x, y]) => `<path d="M${x} ${y + 8}l-12-12a7 7 0 0 1 12-8 7 7 0 0 1 12 8z"/>`).join('')}</g>
    <path d="M172 132h282" stroke="#fff" stroke-width="6" stroke-dasharray="10 10" opacity=".8"/>
    <rect x="436" y="150" width="20" height="130" rx="8" fill="#b5835a" ${ink}/></svg>`;
    // ---- Living room ----
    const R_BG = `<rect width="1000" height="600" fill="#fdf3e3"/>
    ${Array.from({ length: 20 }, (_, i) => `<rect x="${i * 50}" y="0" width="25" height="420" fill="#f9e8cf"/>`).join('')}
    <rect x="410" y="40" width="180" height="130" rx="12" fill="#bfe3f7" ${ink}/><circle cx="560" cy="75" r="16" fill="#ffd54f"/><path d="M430 150q30-30 60 0t60 0 40-10v20H430z" fill="#9ad574"/>
    <path d="M500 40v130M410 105h180" ${ink}/>
    <path d="M392 30h216" stroke="#8a5c38" stroke-width="10" stroke-linecap="round"/>
    <path d="M398 36q-10 80 22 150h-34q-16-80-10-150z" fill="#f48fb1" ${ink}/><path d="M602 36q10 80-22 150h34q16-80 10-150z" fill="#f48fb1" ${ink}/>
    <rect x="236" y="90" width="120" height="90" rx="8" fill="#fff8e1" stroke="#c8874b" stroke-width="10"/><path d="M250 165l34-40 26 26 16-16 18 30z" fill="#9ad574"/><circle cx="328" cy="116" r="11" fill="#ffd54f"/>
    <rect y="420" width="1000" height="180" fill="#e6c9a0"/>${Array.from({ length: 4 }, (_, i) => `<path d="M0 ${462 + i * 40}h1000" stroke="#d4b285" stroke-width="3"/>`).join('')}
    ${Array.from({ length: 12 }, (_, i) => `<path d="M${(i * 89 + (i % 2) * 44) % 1000} ${420 + (i % 4) * 42}v42" stroke="#d4b285" stroke-width="3"/>`).join('')}
    <rect y="410" width="1000" height="14" fill="#fff" stroke="#e2c69d" stroke-width="3"/>
    <ellipse cx="510" cy="560" rx="300" ry="34" fill="#f6b26b" ${ink}/><ellipse cx="510" cy="560" rx="230" ry="22" fill="none" stroke="#fde3c2" stroke-width="6" stroke-dasharray="16 12"/>`;
    const TABLE = `<svg viewBox="0 0 300 400"><path d="M30 40l-8 356h28l14-356zM270 40l8 356h-28l-14-356z" fill="#a86a35" ${ink}/>
    <rect x="40" y="130" width="220" height="18" rx="6" fill="#a86a35" ${ink}/>
    <rect x="4" y="18" width="292" height="30" rx="10" fill="#b8773e" ${ink}/><rect x="4" y="4" width="292" height="24" rx="10" fill="#d4995c" ${ink}/>
    <path d="M24 14h120" stroke="#f0c18c" stroke-width="5" stroke-linecap="round"/></svg>`;
    const BOX = `<svg viewBox="0 0 200 280"><rect x="4" y="40" width="192" height="236" rx="8" fill="#d9a066" ${ink}/><rect x="140" y="44" width="52" height="228" rx="6" fill="#c98f55"/>
    <path d="M4 40 34 6h132l30 34" fill="#e8b57c" ${ink}/><path d="M4 40l-2 0 30-34" fill="none"/>
    <rect x="84" y="40" width="32" height="236" fill="#c49a64" opacity=".8"/><path d="M84 40v236M116 40v236" stroke="#b07a42" stroke-width="3"/>
        <rect x="4" y="40" width="192" height="236" rx="8" fill="none" ${ink}/></svg>`;
    const CHAIR = `<svg viewBox="0 0 260 460"><rect x="26" y="276" width="30" height="180" rx="8" fill="#3f7fb5" ${ink}/><rect x="204" y="276" width="30" height="180" rx="8" fill="#3f7fb5" ${ink}/>
    <rect x="34" y="4" width="192" height="230" rx="40" fill="#7cb9e8" ${ink}/><rect x="56" y="26" width="148" height="186" rx="28" fill="#9ccbf0"/>
    <g fill="#5a9bd0">${[[96, 80], [164, 80], [130, 120], [96, 160], [164, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8"/>`).join('')}</g>
    <rect x="6" y="222" width="248" height="62" rx="24" fill="#5a9bd0" ${ink}/><path d="M30 238h200" stroke="#9ccbf0" stroke-width="8" stroke-linecap="round"/></svg>`;
    const PLANT = `<svg viewBox="0 0 60 200"><g transform="translate(5 12) scale(.84)"><path d="M30 112C2 92 0 50 14 24c10 30 16 56 16 88zM30 112c26-22 30-62 20-92-10 26-18 58-20 92zM30 112c-6-40-2-78 4-108 6 34 4 70-4 108z" fill="#66bb6a" ${ink}/>
    <path d="M30 112c-2-30 0-60 4-90" stroke="#2e7d32" stroke-width="3" fill="none"/></g>
    <path d="M10 120h40l-6 76H16z" fill="#e57373" ${ink}/><rect x="4" y="108" width="52" height="18" rx="5" fill="#ef9a9a" ${ink}/></svg>`;
    // ---- Garden ----
    const G_BG = `<rect width="1000" height="600" fill="#cdeefc"/>
    <g stroke="#ffca28" stroke-width="8" stroke-linecap="round">${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path d="M${(890 + Math.cos(a) * 60).toFixed(0)} ${(110 + Math.sin(a) * 60).toFixed(0)}L${(890 + Math.cos(a) * 80).toFixed(0)} ${(110 + Math.sin(a) * 80).toFixed(0)}"/>`; }).join('')}</g>
    <circle cx="890" cy="110" r="46" fill="#ffd54f" stroke="#f9a825" stroke-width="5"/><path d="M874 118q16 14 32 0" stroke="#e08b00" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="874" cy="102" r="4" fill="#e08b00"/><circle cx="906" cy="102" r="4" fill="#e08b00"/>
    <g fill="#fff" stroke="#d6eaf5" stroke-width="3"><path d="M360 96q-10-40 40-40 20-30 60-6 40-6 40 30 30 4 20 30H380q-26 0-20-14z"/><path d="M600 136q-6-30 30-30 16-22 44-4 30 0 30 24 20 4 14 22H616q-20 0-16-12z"/></g>
    <path d="M0 430q250-90 520-20t480-30v220H0z" fill="#aee08a"/>
    <path d="M0 380h1000" stroke="#c9a06d" stroke-width="8"/><path d="M0 410h1000" stroke="#c9a06d" stroke-width="8"/>
    <g fill="#f6e3c3" stroke="#c9a06d" stroke-width="3">${Array.from({ length: 21 }, (_, i) => `<path d="M${i * 50 + 8} 440v-88l17-20 17 20v88z"/>`).join('')}</g>
    <rect y="436" width="1000" height="164" fill="#9ad574"/><path d="M0 436q250-30 500 0t500 0v14H0z" fill="#86c95f"/>
    <g stroke="#6fb04a" stroke-width="4" stroke-linecap="round">${Array.from({ length: 14 }, (_, i) => { const x = 30 + i * 72, y = 500 + (i % 3) * 30; return `<path d="M${x} ${y}l-6-14M${x} ${y}v-16M${x} ${y}l6-14"/>`; }).join('')}</g>
    <g>${[[120, 565, '#f48fb1'], [330, 580, '#ffd54f'], [560, 590, '#ce93d8'], [940, 565, '#f48fb1'], [460, 560, '#ff8a65']].map(([x, y, c]) => `<path d="M${x} ${y}v-28" stroke="#4caf50" stroke-width="5"/><path d="M${x} ${y - 12}q12-10 16 2" fill="#66bb6a"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${x}" cy="${y - 44}" rx="6" ry="9" fill="${c}" transform="rotate(${a} ${x} ${y - 34})"/>`).join('')}<circle cx="${x}" cy="${y - 34}" r="5" fill="#fff59d"/>`).join('')}</g>
    <path d="M420 600q40-60 120-110" stroke="#e9d8b4" stroke-width="54" fill="none" stroke-linecap="round" opacity=".9"/>${[[440, 580], [470, 548], [505, 520], [535, 498]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="18" ry="9" fill="#d7c29a"/>`).join('')}
    <g transform="translate(330 250)"><path d="M0 0q-26-26-30 2 4 18 30-2zM0 0q26-26 30 2-4 18-30-2z" fill="#f48fb1" stroke="#3b2f2a" stroke-width="3"/><path d="M0 0q-18 18-20 4M0 0q18 18 20 4" fill="#ce93d8" stroke="#3b2f2a" stroke-width="3"/><path d="M0-8v18M0-8q-4-10-10-12M0-8q4-10 10-12" stroke="#3b2f2a" stroke-width="3" fill="none" stroke-linecap="round"/></g>
    <g transform="translate(633 326)"><ellipse cx="0" cy="0" rx="18" ry="14" fill="#64b5f6" stroke="#3b2f2a" stroke-width="3"/><circle cx="-14" cy="-10" r="10" fill="#64b5f6" stroke="#3b2f2a" stroke-width="3"/><circle cx="-17" cy="-12" r="2.5" fill="#3b2f2a"/><path d="M-24-10l-8 3 8 2z" fill="#ffb300"/><path d="M4-4q10 2 14 10" stroke="#1e88e5" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M14 2l12-6" stroke="#3b2f2a" stroke-width="3" stroke-linecap="round"/></g>`;
    const TREE = `<svg viewBox="0 0 280 840"><path d="M114 350h52l8 390q10 52 50 90H56q40-38 50-90z" fill="#9a6437" ${ink}/>
    <path d="M134 440q8 70 0 140M152 610q-8 70 4 150M100 800q20-20 30-60M180 800q-20-20-30-60" stroke="#7a4b26" stroke-width="6" fill="none" stroke-linecap="round"/>
    <ellipse cx="140" cy="520" rx="12" ry="18" fill="#5d3a1c" ${ink}/>
    <g fill="#4fae4f" ${ink}>${[[140, 112, 96], [78, 214, 70], [202, 214, 70], [140, 286, 92], [92, 300, 62], [188, 300, 62]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
    <g fill="#5cb85c">${[[140, 112, 94], [78, 214, 68], [202, 214, 68], [140, 286, 90], [92, 300, 60], [188, 300, 60], [140, 210, 92]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
    <g fill="#7fd07f"><circle cx="108" cy="86" r="30"/><circle cx="62" cy="196" r="18"/><circle cx="198" cy="186" r="20"/><circle cx="150" cy="250" r="14"/></g>
    <g>${[[96, 250], [196, 150], [170, 320], [110, 160], [226, 262], [70, 320]].map(([x, y]) => `<path d="M${x} ${y - 16}q4-12 14-10" stroke="#6d4c2b" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${x + 4} ${y - 18}q12-8 18 2-10 6-18-2z" fill="#66bb6a"/><circle cx="${x}" cy="${y}" r="17" fill="#e53935" stroke="#3b2f2a" stroke-width="3"/><circle cx="${x - 6}" cy="${y - 6}" r="5" fill="#ffb3a7"/>`).join('')}</g></svg>`;
    const BUSH = `<svg viewBox="0 0 240 280"><ellipse cx="120" cy="272" rx="110" ry="8" fill="#3b2f2a" opacity=".12"/><g transform="translate(14 22) scale(.88)"><path d="M10 276c-12-60 10-110 50-118-6-60 54-96 96-62 44-22 88 24 70 74 30 24 18 84 4 106z" fill="#43a047" ${ink}/>
    <path d="M40 250c-6-40 14-70 40-74-2-40 40-64 70-40 30-12 56 18 44 50 20 16 12 50 4 64z" fill="#66bb6a"/>
    <g fill="#81c784"><circle cx="90" cy="150" r="20"/><circle cx="160" cy="120" r="16"/><circle cx="200" cy="190" r="12"/></g>
    <g>${[[80, 196, '#f48fb1'], [150, 150, '#ffd54f'], [186, 220, '#f48fb1'], [120, 236, '#fff'], [60, 240, '#ffd54f'], [118, 180, '#ce93d8']].map(([x, y, c]) => `${[0, 72, 144, 216, 288].map(a => `<circle cx="${(x + Math.cos(a * Math.PI / 180) * 7).toFixed(1)}" cy="${(y + Math.sin(a * Math.PI / 180) * 7).toFixed(1)}" r="6" fill="${c}"/>`).join('')}<circle cx="${x}" cy="${y}" r="4" fill="#ff8f00"/>`).join('')}</g></g></svg>`;
    const BENCH = `<svg viewBox="0 0 300 340"><rect x="36" y="128" width="24" height="208" rx="6" fill="#5d4037" ${ink}/><rect x="240" y="128" width="24" height="208" rx="6" fill="#5d4037" ${ink}/>
    <rect x="38" y="20" width="18" height="96" fill="#8d6e63" ${ink}/><rect x="244" y="20" width="18" height="96" fill="#8d6e63" ${ink}/>
    <rect x="10" y="4" width="280" height="28" rx="10" fill="#e08b3c" ${ink}/><rect x="10" y="42" width="280" height="28" rx="10" fill="#ec9d50" ${ink}/>
    <rect x="4" y="98" width="292" height="22" rx="8" fill="#e08b3c" ${ink}/><rect x="4" y="122" width="292" height="22" rx="8" fill="#c97a2e" ${ink}/>
    <path d="M24 12h100M24 50h100M20 106h120" stroke="#f9c48a" stroke-width="5" stroke-linecap="round"/></svg>`;

    // Each object owns its spots, in its own column, so cards never stack on each other; a card «behind»
    // something always peeks out (top and side) so at least about half of its picture shows.
    const SCENES = [
        { id: 'room', name: 'الغرفة',
            background: R_BG,
            objects: [
                { id: 'table', x: 3, y: 50, w: 30, h: 40, z: 4, svg: TABLE },
                { id: 'box', x: 40, y: 62, w: 20, h: 28, z: 4, svg: BOX },
                { id: 'chair', x: 68, y: 44, w: 26, h: 46, z: 4, svg: CHAIR },
                { id: 'plant', x: 34, y: 70, w: 6, h: 20, z: 3, svg: PLANT }
            ],
            spots: [
                { place: 'on', x: 18, y: 36, z: 6 }, { place: 'under', x: 18, y: 77, z: 5 },
                { place: 'behind', x: 53, y: 55, z: 2 },
                { place: 'above', x: 81, y: 20, z: 6 }, { place: 'front', x: 81, y: 81, z: 6 }
            ] },
        { id: 'garden', name: 'الحديقة',
            background: G_BG,
            objects: [
                { id: 'tree', x: 2, y: 4, w: 28, h: 84, z: 4, svg: TREE },
                { id: 'bush', x: 38, y: 62, w: 24, h: 28, z: 4, svg: BUSH },
                { id: 'bench', x: 66, y: 56, w: 30, h: 34, z: 4, svg: BENCH }
            ],
            spots: [
                { place: 'under', x: 16, y: 78, z: 6 },
                { place: 'behind', x: 53, y: 55, z: 2 },
                { place: 'above', x: 81, y: 20, z: 6 }, { place: 'on', x: 81, y: 52, z: 6 }, { place: 'under', x: 81, y: 82, z: 5 }
            ] },
        { id: 'bedroom', name: 'غرفة النوم',
            background: B_BG,
            objects: [
                { id: 'cupboard', x: 4, y: 14, w: 24, h: 76, z: 4, svg: CUPBOARD },
                { id: 'lamp', x: 36, y: 56, w: 11, h: 34, z: 3, svg: LAMP },
                { id: 'bed', x: 50, y: 50, w: 46, h: 40, z: 4, svg: BED }
            ],
            spots: [
                { place: 'front', x: 16, y: 80, z: 6 }, { place: 'behind', x: 32, y: 30, z: 2 },
                { place: 'above', x: 76, y: 18, z: 6 }, { place: 'on', x: 76, y: 50, z: 6 }, { place: 'under', x: 76, y: 82, z: 5 }
            ] }
    ];
    /** Places for n cards that never overlap: w and h are one card's width and height in % of the stage. */
    function placeCards(scene, n, w = 16, h = 16 * 5 / 3) {
        for (let attempt = 0; attempt < 30; attempt++) {
            const chosen = [];
            for (const spot of shuffle(scene.spots)) {
                if (chosen.length >= n) break;
                if (chosen.every(other => Math.abs(other.x - spot.x) >= w + 1 || Math.abs(other.y - spot.y) >= h + 2)) chosen.push(spot);
            }
            if (chosen.length >= Math.min(n, scene.spots.length)) return chosen;
        }
        return shuffle(scene.spots).slice(0, Math.min(n, scene.spots.length));
    }

    const api = { MINI_MODES, SCENES, buildTrials, cardCount, distractors, placeCards, normalize };
    root.VocMiniGames = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (!root.document) return;

    document.addEventListener('DOMContentLoaded', () => {
        const mode = document.body.dataset.mini, meta = MINI_MODES[mode];
        const P = root.VocProgress, V = root.VocPrompts, data = root.VOC_GAME_DATA;
        if (!meta || !P || !V || !data) return;
        const $ = selector => document.querySelector(selector);
        const items = data.categories.flatMap(category => category.items);
        const byKey = new Map(items.map(item => [item.key, item]));
        const params = new URLSearchParams(location.search);
        let plan = null, words = [], trials = [], index = 0, records = [], ticket = 0, sessionId = null, started = null, repeating = false, thenGo = null;
        let count = 2, mistakes = 0, finished = false, lastWords = [], sceneTurn = Math.floor(Math.random() * SCENES.length);
        let blip = null;

        const show = view => { for (const id of ['choose', 'play', 'done']) $(`#mini-${id}`).hidden = id !== view; document.body.classList.toggle('mini-playing', view === 'play'); };
        const alive = t => t === ticket && !finished;
        const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
        function pop() {
            try {
                blip ||= new (root.AudioContext || root.webkitAudioContext)();
                const now = blip.currentTime, tone = blip.createOscillator(), gain = blip.createGain();
                tone.frequency.setValueAtTime(520, now); tone.frequency.exponentialRampToValueAtTime(980, now + .09);
                gain.gain.setValueAtTime(.15, now); gain.gain.exponentialRampToValueAtTime(.001, now + .14);
                tone.connect(gain); gain.connect(blip.destination); tone.start(now); tone.stop(now + .15);
            } catch {}
        }
        function image(item) {
            const img = document.createElement('img'); img.src = item.image; img.alt = ''; img.decoding = 'async'; img.draggable = false;
            img.onerror = () => { img.onerror = null; img.src = 'images/placeholder.svg'; };
            return img;
        }
        function renderStars() {
            const host = $('#mini-stars');
            host.replaceChildren(...trials.map((_, i) => { const s = document.createElement('span'); s.textContent = '★'; s.className = i < index ? 'earned' : i === index ? 'current' : ''; return s; }));
            host.setAttribute('aria-valuemin', '0'); host.setAttribute('aria-valuemax', String(trials.length)); host.setAttribute('aria-valuenow', String(index));
        }
        // Instruction then the word itself: «وين … تفاحة».
        async function ask(item, t) {
            $('#mini-replay').disabled = true;
            await V.say('ask-where'); if (!alive(t)) return false;
            const heard = await V.word(item.audio);
            if (alive(t)) $('#mini-replay').disabled = false;
            return heard;
        }

        // ---------- Scene drawing ----------
        function drawScene(target, onPick) {
            const scene = SCENES[sceneTurn++ % SCENES.length];
            const cards = shuffle([target, ...distractors(target, count - 1, words, items)]);
            const stage = $('#mini-stage'); stage.className = 'mini-stage mini-scene-stage';
            // Wide screens get a 5:3 scene; tall phones a square one with bigger cards, so pictures stay easy to tap.
            const box = stage.getBoundingClientRect(), tall = box.width < box.height, ratio = tall ? 1 : 5 / 3, cardWidth = tall ? 24 : 16;
            const spots = placeCards(scene, cards.length, cardWidth, cardWidth * ratio);
            const world = document.createElement('div'); world.className = 'where-scene'; world.dataset.scene = scene.id;
            world.style.aspectRatio = tall ? '1 / 1' : '5 / 3'; world.style.width = `${Math.floor(Math.min(box.width, box.height * ratio))}px`;
            world.style.setProperty('--card', `${cardWidth}%`);
            // Tall screens (2026-12-01): the background keeps its true shape and is trimmed at the sides instead of
            // being stretched; objects already have their true shape there, so the card spots do not move.
            world.insertAdjacentHTML('beforeend', `<svg class="where-background" viewBox="0 0 1000 600" preserveAspectRatio="${tall ? 'xMidYMid slice' : 'none'}" aria-hidden="true">${scene.background}</svg>`);
            for (const object of scene.objects) {
                const holder = document.createElement('div'); holder.className = 'where-object'; holder.setAttribute('aria-hidden', 'true');
                Object.assign(holder.style, { left: object.x + '%', top: object.y + '%', width: object.w + '%', height: object.h + '%', zIndex: object.z });
                // Objects fill their box, so on/under/behind spots stay aligned when the scene changes shape.
                holder.innerHTML = object.svg.replace('<svg ', '<svg preserveAspectRatio="none" '); world.append(holder);
            }
            const buttons = cards.map((card, i) => {
                const spot = spots[i], button = document.createElement('button');
                button.type = 'button'; button.className = 'where-card'; button.dataset.key = card.key; button.dataset.place = spot.place;
                button.setAttribute('aria-label', card.name); button.disabled = true;
                Object.assign(button.style, { left: spot.x + '%', top: spot.y + '%', zIndex: spot.z });
                button.append(image(card));
                button.addEventListener('click', () => onPick(button, card));
                world.append(button); return button;
            });
            stage.replaceChildren(world);
            return buttons;
        }

        // ---------- Word sources (no settings screen) ----------
        function sourceTile(label, pictures, onPick) {
            const button = document.createElement('button'); button.type = 'button'; button.className = 'mini-source';
            const strip = document.createElement('span'); strip.className = 'mini-source-pictures';
            strip.append(image(pictures[0]));
            const name = document.createElement('strong'); name.textContent = label;
            button.append(strip, name); button.addEventListener('click', () => { V.unlock(); onPick(); });
            return button;
        }
        function renderChoose() {
            const host = $('#mini-sources'); host.replaceChildren();
            // Workplace cards reach this game through the automatic route; here the child just picks a category.
            for (const category of data.categories) {
                const shown = category.items.filter(item => !item.hidden); if (!shown.length) continue;
                host.append(sourceTile(category.name, shown, () => start(shuffle(shown).slice(0, 4))));
            }
            show('choose');
        }

        // ---------- Session ----------
        async function start(list, level = P.level(), only = null) {
            words = [...new Map(list.map(item => [item.key, item])).values()];
            if (!only) { lastWords = words; repeating = false; thenGo = null; }
            trials = buildTrials(only || words.map(item => item.key));
            index = 0; records = []; finished = false; mistakes = 0; count = cardCount(level);
            sessionId = `${mode}-${Date.now()}-${Math.random().toString(36).slice(2)}`; started = new Date().toISOString();
            show('play'); renderStars(); $('#mini-stage').replaceChildren();
            const t = ++ticket;
            if (!only) { await demo(byKey.get(trials[0]), t); if (!alive(t)) return; }
            // The 1-2-3 countdown follows the demonstration.
            if (!only && root.VocCountdown && !await root.VocCountdown.start()) { if (alive(t)) needTap(next); return; }
            if (alive(t)) next();
        }
        // Demonstration: the scene appears, «وين …» plays, and a hand moves to the right card and taps it.
        async function demo(item, t) {
            const buttons = drawScene(item, () => {});
            const banner = document.createElement('p'); banner.className = 'where-demo-banner'; banner.textContent = 'شوف كيف نلعب';
            const hand = document.createElement('span'); hand.className = 'where-hand'; hand.innerHTML = '<i class="fas fa-hand-pointer" aria-hidden="true"></i>';
            const world = $('.where-scene'); world.append(banner, hand); world.classList.add('is-demo');
            await ask(item, t); if (!alive(t)) return;
            const target = buttons.find(button => button.dataset.key === item.key);
            hand.style.left = target.style.left; hand.style.top = target.style.top; hand.classList.add('moving');
            await wait(1100); if (!alive(t)) return;
            hand.classList.add('tap'); target.classList.add('where-right'); pop();
            await V.praise(); if (!alive(t)) return;
            await wait(400);
        }
        function next() {
            const t = ++ticket; mistakes = 0;
            if (finished) return;
            if (index >= trials.length) { void finish(false); return; }
            renderStars();
            void trial(byKey.get(trials[index]), t);
        }
        async function trial(item, t) {
            const buttons = drawScene(item, async (button, card) => {
                if (!alive(t) || button.disabled) return;
                if (card.key === item.key) {
                    buttons.forEach(b => { b.disabled = true; }); button.classList.add('where-right'); pop();
                    records.push({ key: item.key, correct: mistakes === 0 });
                    root.SessionHomework?.record({ activity: meta.title, key: item.key, label: item.name, needsHelp: mistakes > 0 });
                    index++; renderStars();
                    await V.praise(); if (alive(t)) next();
                } else {
                    mistakes++; button.disabled = true; button.classList.add('where-wrong');
                    await V.retry(); if (!alive(t)) return;
                    // After a second mistake the right card glows, so every turn ends in success.
                    if (mistakes >= 2) buttons.find(b => b.dataset.key === item.key)?.classList.add('where-hint');
                    await ask(item, t);
                }
            });
            await ask(item, t);
            if (alive(t)) buttons.forEach(b => { if (!b.classList.contains('where-wrong')) b.disabled = false; });
        }

        async function finish(partial) {
            if (finished) return; finished = true; ++ticket; V.stop();
            if (records.length) P.logSession({ id: sessionId, started, source: mode, domain: meta.domain, kind: 'practice', partial, ...(repeating ? { review: true } : {}),
                records: records.map(record => ({ key: record.key, correct: Number(record.correct), total: 1 })) });
            // 2026-12-01: words that needed help come back at once in a short repeat round (practice only).
            const missedKeys = [...new Set(records.filter(record => !record.correct).map(record => record.key))];
            if (!partial && repeating && thenGo) { location.replace(thenGo); return; }
            if (!partial && !repeating && missedKeys.length) {
                let next = null;
                if (plan) { P.advancePlan(plan.id, plan.position, null); next = P.planURL(); plan = null; }
                await repeatNote(); repeating = true; thenGo = next;
                void start(words, count === 2 ? 'easy' : count === 3 ? 'moderate' : 'advanced', missedKeys); return;
            }
            if (plan && !partial) {
                P.advancePlan(plan.id, plan.position, null);
                await V.say('done-1');
                location.replace(P.planURL()); return;
            }
            if (plan && partial) { P.cancelPlan(); plan = null; }
            const firstTry = records.filter(record => record.correct).length;
            $('#mini-done-title').textContent = partial ? 'وقفنا هون' : 'برافو! خلصنا';
            $('#mini-done-text').textContent = records.length ? `${firstTry} من ${records.length} من أول مرة` : '';
            show('done'); $('#mini-done-title').focus({ preventScroll: true });
            if (!partial) void V.say('done-1');
        }

        function repeatNote() {
            const note = document.createElement('div'); note.className = 'repeat-note'; note.setAttribute('role', 'status');
            note.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/></svg><strong>نعيد الصور مرة كمان</strong><span>بس الصور اللي صعبت علينا</span>';
            document.body.append(note);
            return new Promise(resolve => setTimeout(() => { note.remove(); resolve(); }, 1800));
        }
        // ---------- Controls ----------
        $('#mini-replay').addEventListener('click', () => { const item = byKey.get(trials[index]); if (item) void ask(item, ticket); });
        const pauseDialog = $('#mini-pause');
        $('#mini-stop').addEventListener('click', () => { ++ticket; V.stop(); root.VocCountdown?.cancel(); pauseDialog.showModal(); });
        pauseDialog.addEventListener('cancel', event => { event.preventDefault(); pauseDialog.close(); next(); });
        pauseDialog.querySelector('[data-pause=continue]').addEventListener('click', () => { pauseDialog.close(); next(); });
        pauseDialog.querySelector('[data-pause=stop]').addEventListener('click', () => { pauseDialog.close(); void finish(true); });
        $('#mini-again').addEventListener('click', () => { V.unlock(); void start(lastWords); });
        $('#mini-other').addEventListener('click', () => { if (P.currentRound()) location.href = 'games.html'; else renderChoose(); });
        // Leaving the app stops the sound; coming back replays the current picture after one tap.
        const tap = $('#mini-tap');
        function needTap(then) { tap.hidden = false; tap.querySelector('button').onclick = () => { tap.hidden = true; V.unlock(); then(); }; }
        document.addEventListener('visibilitychange', () => { if (document.hidden && !$('#mini-play').hidden && !finished) { ++ticket; V.stop(); root.VocCountdown?.cancel(); needTap(next); } });
        for (const event of ['voc-profile-open', 'suite-navigation-open']) root.addEventListener(event, () => { if (!$('#mini-play').hidden && !finished) { ++ticket; V.stop(); root.VocCountdown?.cancel(); needTap(next); } });

        // ---------- Entry ----------
        const round = P.currentRound();
        if (params.has('plan') && round) {
            if (round.mode !== mode) { location.replace(P.planURL()); return; }
            const pool = round.keys.map(key => byKey.get(key));
            if (pool.some(item => !item)) { P.cancelPlan(); renderChoose(); return; }
            plan = { id: P.active().plan.id, position: P.active().plan.position };
            document.body.classList.add('automatic-plan');
            // Browsers only allow sound after a touch on this page; one big button, then play.
            // 2026-12-24: the day's words are met first, card by card, then together; then the session starts by itself.
            const go = async () => {
                if (plan.position === 0 && root.VocWordIntro && !await root.VocWordIntro.show(pool)) { P.cancelPlan(); location.replace(P.active()?.roadmap ? 'roadmap.html' : 'index.html'); return; }
                void start(pool, round.settings?.level);
            };
            // Between two route games the child gets a short play break; its circle is also the tap sound needs.
            if (root.VocInterlude && (plan.position > 0 || !navigator.userActivation?.hasBeenActive)) root.VocInterlude.show(() => { V.unlock(); go(); });
            else if (navigator.userActivation?.hasBeenActive) go(); else needTap(go);
        } else renderChoose();
    });
})(globalThis);
