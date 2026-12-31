/* Goal bank for the therapist's intervention plan. Each long-term goal holds short-term goals the
 * therapist can select for the learner. Since 2026-12-21 every goal names one word group (animals, food,
 * verbs...) and the number of pictures, e.g. «من بين 4 صور من الحيوانات». Goals follow what كلمة practises and measures: picture
 * choice from 2/4/6 options (comprehension), naming with 6/4/2-second response times (expression),
 * matching, and the therapist-arranged workplace cards. 80% is the user's achievement criterion,
 * not a published norm. Sources are listed below and in docs/intervention-goals.md. */
((root) => {
    'use strict';
    // This app: name for the report, therapist-mode key (shared with progress.js), and its progress store.
    const APP = { id: 'voc', name: 'كلمة', therapistKey: 'vocabulary-builder-therapist', unlocksLevels: true, progress: () => withNewIds(root.VocProgress) };
    const SOURCES = {
        'asha-sld': {
            label: 'ASHA Practice Portal: Spoken Language Disorders',
            url: 'https://www.asha.org/practice-portal/clinical-topics/spoken-language-disorders/',
            note: 'Preschool targets include "Increasing the size of vocabulary", "a wider range of semantic relationships" and "the semantic depth or richness of familiar words"; carryover "beyond the treatment setting" with practice "in the home and in the community".'
        },
        'asha-lle': {
            label: 'ASHA Practice Portal: Late Language Emergence',
            url: 'https://www.asha.org/practice-portal/clinical-topics/late-language-emergence/',
            note: 'Treatment includes "providing spoken language models for the child" and focused stimulation; AAC "may in fact aid in the development of natural speech and language".'
        },
        'asha-aac': {
            label: 'ASHA Practice Portal: Augmentative and Alternative Communication',
            url: 'https://www.asha.org/practice-portal/professional-issues/augmentative-and-alternative-communication/',
            note: 'Personalize functional vocabulary, combining core words with meaningful fringe words, including verbs.'
        },
        'steele-mills-2011': {
            label: 'Steele, S. C., & Mills, M. T. (2011). Vocabulary intervention for school-age children with language impairment: A review of evidence and good practice. Child Language Teaching and Therapy, 27(3), 354–370.',
            url: 'https://doi.org/10.1177/0265659011412247',
            note: 'Children with language impairment "need many exposures", spaced "across several days"; they find verbs harder than nouns; teaching depth through categories, features, "examples and nonexamples"; "encouraging children to use vocabulary expressively".'
        },
        'ebbels-2012': {
            label: 'Ebbels, S. H., et al. (2012). Effectiveness of semantic therapy for word-finding difficulties in pupils with persistent language impairments: A randomized control trial. International Journal of Language & Communication Disorders, 47(1), 35–51.',
            url: 'https://doi.org/10.1111/j.1460-6984.2011.00073.x',
            note: 'Semantic therapy on category words (animals, food, clothes) improved word finding, maintained after 5 months (small sample, n = 15).'
        }
    };

    // ---- The goal bank (rebuilt 2026-12-21) ----
    // Every short-term goal names its words (one word group), what the child hears or sees, what he does, and the
    // number of pictures he chooses from, so a goal never means "any picture". area: where the clinic board files it.
    // Each short-term goal also says which words and games the road map uses (pool, games) and, for picture choice,
    // how many pictures (count: 2/4/6 = the account levels سهل/متوسط/متقدم).
    const PICK = ['where', 'matching', 'test'], SAY = ['where', 'memory', 'rapid'], MIX = ['where', 'test', 'rapid'];
    const range = (cat, from, to) => Array.from({ length: to - from + 1 }, (_, i) => `${cat}_${from + i}`);
    // Word groups. cats = whole كلمة categories, add = single words from other categories, drop = words left out
    // (group pictures such as «حيوانات أليفة», and look-alike pairs such as «طبيب / طبيبة» that would make a choice unclear).
    const GROUPS = [
        { id: 'food', title: 'الطعام والشراب', words: 'الطعام والشراب', cats: [5, 8] },
        { id: 'animals', title: 'حيوانات البيت والمزرعة', words: 'حيوانات البيت والمزرعة', cats: [15, 21], drop: ['15_9', '21_10', '21_16'] },
        { id: 'body', title: 'أجزاء الجسم', words: 'أجزاء الجسم', cats: [3] },
        { id: 'toys', title: 'الألعاب', words: 'الألعاب', cats: [10], add: ['26_8', '26_10'], drop: ['10_25'] },
        { id: 'family', title: 'العائلة', words: 'أفراد العائلة', add: ['9_3', '9_10', '9_8', '9_6', '9_11', '9_12'] },
        { id: 'fruitveg', title: 'الفواكه والخضار', words: 'الفواكه والخضار', cats: [6, 7] },
        { id: 'clothes', title: 'الملابس', words: 'الملابس', cats: [22] },
        { id: 'things', title: 'الأشياء الشائعة', words: 'الأشياء الشائعة', cats: [11] },
        { id: 'verbs', title: 'الأفعال', words: 'الأفعال', cats: [2] },
        { id: 'home', title: 'أثاث البيت وغرفه', words: 'أثاث البيت وغرفه', cats: [24], add: ['28_2', '28_3', '28_9', '28_12'] },
        { id: 'vehicles', title: 'وسائل النقل', words: 'وسائل النقل', cats: [23] },
        { id: 'wild', title: 'حيوانات الغابة والطيور', words: 'حيوانات الغابة والطيور', cats: [20, 16] },
        { id: 'sea', title: 'حيوانات البحر والحشرات', words: 'حيوانات البحر والحشرات', cats: [17, 18, 19] },
        { id: 'feelings', title: 'المشاعر', words: 'المشاعر', add: ['4_12', '4_22', '4_26', '4_34', '4_33', '4_3'] },
        { id: 'colors', title: 'الألوان', words: 'الألوان', cats: [32], drop: ['32_4'] },
        { id: 'shapes', title: 'الأشكال', words: 'الأشكال', cats: [38], drop: ['38_1'] },
        { id: 'numbers', title: 'الأرقام من 1 إلى 10', words: 'الأرقام من 1 إلى 10', add: range(40, 1, 10) },
        { id: 'places', title: 'أماكن المدينة', words: 'أماكن المدينة', cats: [31] },
        { id: 'school', title: 'المدرسة والموسيقى', words: 'أغراض المدرسة والموسيقى', cats: [34, 35], drop: ['34_8', '34_10', '34_12', '34_15', '34_16'] },
        { id: 'jobs', title: 'المهن', words: 'المهن', add: ['37_1', '37_3', '37_5', '37_7', '37_9', '37_12', '37_14', '37_17', '37_21', '37_23', '37_24', '37_26', '37_27', '37_32', '37_34'] }
    ];
    const pictures = n => n === 2 ? 'صورتين' : `${n} صور`;
    // The same six steps for every word group: understand from 2, 4, then 6 pictures; say the word after a model,
    // with the first sound as a cue, then alone (focused stimulation and a cueing hierarchy: ASHA, Steele & Mills 2011).
    const groupGoal = group => ({
        id: group.id, area: 'language', title: group.title, group: true,
        text: `يفهم الطفل كلمات ${group.words} ويقولها.`,
        sources: ['asha-sld', 'asha-lle', 'steele-mills-2011'],
        short: [
            ...[2, 4, 6].map(n => ({ id: `${group.id}.c${n}`, count: n, games: PICK,
                text: `يسمع الكلمة ويشير إلى صورتها من بين ${pictures(n)} من ${group.words}.`,
                where: `وين؟ · المطابقة · اختبار الفهم (${pictures(n)})` })),
            { id: `${group.id}.rep`, games: SAY, text: `يكرّر كلمات ${group.words} بعد سماعها.`, where: 'وين؟ · الذاكرة · صوت البطاقة' },
            { id: `${group.id}.cue`, games: SAY, text: `يسمّي صور ${group.words} حين يسمع أول صوت من الكلمة.`, where: 'اختبار التسمية · المعالج يقول أول صوت' },
            { id: `${group.id}.name`, games: SAY, text: `يسمّي صور ${group.words} وحده دون مساعدة.`, where: 'اختبار التسمية' }
        ].map(item => ({ ...item, pool: { cats: group.cats || [], add: group.add || [], drop: group.drop || [] } }))
    });
    const pool = (cats = [], add = []) => ({ cats, add, drop: [] });
    const GOALS = [
        ...GROUPS.map(groupGoal),
        {
            id: 'opposites', area: 'language', title: 'الصفات والمتضادات',
            text: 'يفهم الطفل الصفات وأضدادها ويقولها.',
            sources: ['asha-sld', 'steele-mills-2011'],
            short: [
                { id: 'opposites.c2', count: 2, games: PICK, pool: pool([14, 33]), text: 'يشير إلى الصفة التي يسمعها من صورتين متضادتين: «كبير / صغير».', where: 'وين؟ · اختبار الفهم (صورتان متضادتان)' },
                { id: 'opposites.name', games: MIX, pool: pool([14, 33]), text: 'يسمّي الصفة في الصورة: «ساخن»، «نظيف».', where: 'اختبار التسمية' },
                { id: 'opposites.say', games: MIX, pool: pool([14, 33]), text: 'يقول عكس الصفة التي يسمعها: «كبير» ← «صغير».', where: 'بطاقات مساحة العمل · يقدّرها المعالج' }
            ]
        },
        {
            id: 'position', area: 'language', title: 'كلمات المكان',
            text: 'يفهم الطفل كلمات المكان ويقولها.',
            sources: ['asha-sld'],
            short: [
                { id: 'position.c2a', count: 2, games: PICK, pool: pool([], ['1_15', '1_3', '1_10', '12_9', '12_10', '12_6']), text: 'يشير إلى «فوق» أو «تحت» أو «جوا» من بين صورتين.', where: 'وين؟ · اختبار الفهم (صورتان)' },
                { id: 'position.c2b', count: 2, games: PICK, pool: pool([], ['12_5', '12_1', '12_8', '12_2']), text: 'يشير إلى «قدام» أو «ورا» أو «جنب» أو «بين» من بين صورتين.', where: 'وين؟ · اختبار الفهم (صورتان)' },
                { id: 'position.name', games: MIX, pool: pool([12]), text: 'يقول مكان الشيء في الصورة: «فوق»، «تحت»، «جوا».', where: 'اختبار التسمية' }
            ]
        },
        {
            id: 'meaning', area: 'language', title: 'الفئات والمعنى',
            text: 'يجمع الطفل الكلمات في فئات ويشرح معناها.',
            sources: ['asha-sld', 'steele-mills-2011', 'ebbels-2012'],
            short: [
                { id: 'meaning.match', games: ['where', 'matching', 'memory'], pool: 'chain', text: 'يطابق الصورة مع مثيلتها من بين 4 صور.', where: 'المطابقة' },
                { id: 'meaning.sort', games: ['where', 'matching', 'memory'], pool: pool([5, 15]), text: 'يفرز صور فئتين، الطعام والحيوانات، كل صورة في فئتها.', where: 'بطاقات مساحة العمل · يقدّرها المعالج' },
                { id: 'meaning.odd', games: ['where', 'matching', 'memory'], pool: pool([6, 10, 15]), text: 'يجد الصورة التي ليست من الفئة من بين 4 صور.', where: 'بطاقات مساحة العمل · يقدّرها المعالج' },
                { id: 'meaning.label', games: MIX, pool: pool([6, 22]), text: 'يقول اسم الفئة حين يرى 3 صور منها: «فواكه»، «ملابس».', where: 'بطاقات مساحة العمل · يقدّرها المعالج' },
                { id: 'meaning.list', games: MIX, pool: pool([15, 21, 5]), text: 'يذكر 3 كلمات من فئة يسمعها: «قل 3 حيوانات».', where: 'بطاقات مساحة العمل · يقدّرها المعالج' },
                { id: 'meaning.use', games: MIX, pool: pool([11, 24]), text: 'يقول ماذا نفعل بالشيء: «المشط للشعر».', where: 'بطاقات مساحة العمل · يقدّرها المعالج' },
                { id: 'meaning.place', games: MIX, pool: pool([24]), text: 'يقول أين نجد الشيء: «السرير بغرفة النوم».', where: 'بطاقات مساحة العمل · يقدّرها المعالج' },
                { id: 'meaning.describe', games: MIX, pool: pool([11, 24]), text: 'يصف الصورة بشيئين: فئتها، واستعمالها أو مكانها.', where: 'بطاقات مساحة العمل · يقدّرها المعالج' }
            ]
        },
        {
            id: 'speed', area: 'language', title: 'سرعة إيجاد الكلمة',
            text: 'يجد الطفل الكلمة التي يعرفها ويقولها بسرعة.',
            sources: ['ebbels-2012', 'steele-mills-2011'],
            short: [
                { id: 'speed.6', games: SAY, pool: 'chain', text: 'يسمّي صور كلماته المتعلَّمة خلال 6 ثوانٍ.', where: 'البطاقات السريعة · مهلة 6 ثوانٍ (سهل)' },
                { id: 'speed.4', games: SAY, pool: 'chain', text: 'يسمّي صور كلماته المتعلَّمة خلال 4 ثوانٍ.', where: 'البطاقات السريعة · مهلة 4 ثوانٍ (متوسط)' },
                { id: 'speed.2', games: SAY, pool: 'chain', text: 'يسمّي صور كلماته المتعلَّمة خلال ثانيتين.', where: 'البطاقات السريعة · مهلة ثانيتين (متقدم)' }
            ]
        },
        {
            id: 'requests', area: 'pragmatics', title: 'التواصل اليومي',
            text: 'يستعمل الطفل الكلمات ليطلب ويحيّي ويجيب.',
            sources: ['asha-aac', 'asha-lle'],
            short: [
                { id: 'requests.point', games: MIX, pool: pool([5, 10]), text: 'يطلب الطعام أو اللعبة التي يريدها بالإشارة إلى صورتها.', where: 'مساحة العمل · يقدّرها المعالج' },
                { id: 'requests.word', games: MIX, pool: pool([5, 10]), text: 'يطلب الطعام أو اللعبة التي يريدها بكلمة.', where: 'مساحة العمل · يقدّرها المعالج' },
                { id: 'requests.want', games: SAY, pool: pool([], ['1_16', '1_17']), text: 'يقول «بدي» ثم اسم الشيء: «بدي كرة».', where: 'الكلمات الأساسية · يقدّرها المعالج' },
                { id: 'requests.help', games: SAY, pool: pool([], ['1_9', '1_18', '1_2']), text: 'يقول «ساعدني» و«خلصنا» و«استراحة» في وقتها.', where: 'الكلمات الأساسية · اختبار التسمية' },
                { id: 'requests.social', games: SAY, pool: pool([], ['1_8', '1_14']), text: 'يقول «مرحبا» عند اللقاء و«شكراً» حين يأخذ شيئاً.', where: 'الكلمات الأساسية · يقدّرها المعالج' },
                { id: 'requests.what', games: MIX, pool: 'chain', text: 'يجيب عن «شو هاد؟» باسم الشيء.', where: 'مساحة العمل · يقدّرها المعالج' }
            ]
        },
        {
            id: 'carryover', area: 'language', title: 'الاستعمال خارج الجلسة',
            text: 'يستعمل الطفل كلماته الجديدة خارج الجلسة ولا ينساها.',
            sources: ['asha-sld', 'steele-mills-2011', 'ebbels-2012'],
            short: [
                { id: 'carryover.real', text: 'يسمّي كلماته على أغراض حقيقية أو صور جديدة.', where: 'خارج التطبيق · يقدّرها المعالج' },
                { id: 'carryover.home', text: 'يقول كلماته الجديدة في البيت (حسب الأهل).', where: 'رسالة الأهل · يقدّرها المعالج' },
                { id: 'carryover.keep', games: MIX, pool: 'chain', text: 'يتذكّر كلماته بعد أسبوعين دون تدريب.', where: 'اختبار الفهم · اختبار التسمية' }
            ]
        }
    ];

    // Ready-made plans: one tap adds their short-term goals to the child's plan. Picture counts follow the level.
    const PLANS = [
        { id: 'P1', title: 'بداية', text: 'فهم الكلمات الأولى من صورتين وتكرارها', goals: ['food.c2', 'animals.c2', 'body.c2', 'toys.c2', 'food.rep', 'animals.rep', 'meaning.match', 'requests.point'] },
        { id: 'P2', title: 'متوسط', text: 'الفهم من 4 صور والتسمية بمساعدة', goals: ['fruitveg.c4', 'clothes.c4', 'things.c4', 'verbs.c4', 'colors.c4', 'food.cue', 'animals.cue', 'meaning.sort', 'opposites.c2', 'requests.word'] },
        { id: 'P3', title: 'متقدم', text: 'الفهم من 6 صور والتسمية وحده والفئات', goals: ['vehicles.c6', 'home.c6', 'wild.c6', 'food.name', 'animals.name', 'verbs.name', 'meaning.label', 'meaning.use', 'position.c2b', 'speed.4', 'carryover.home'] }
    ];
    const LEVELS = [20, 40, 60, 80];
    const ACHIEVED = 80;
    const byId = new Map(GOALS.flatMap(goal => goal.short.map(item => [item.id, { ...item, long: goal }])));
    // Goal ids before 2026-12-21: saved plans keep working (short() reads them, migrate() renames them).
    const LEGACY = {
        'S1.1': 'food.c2', 'S1.2': 'food.c4', 'S1.3': 'food.c6', 'S1.4': 'verbs.c2', 'S1.5': 'wild.c4',
        'S2.1': 'food.rep', 'S2.2': 'food.cue', 'S2.3': 'speed.6', 'S2.4': 'speed.4', 'S2.5': 'verbs.name',
        'S3.1': 'meaning.match', 'S3.2': 'meaning.sort', 'S3.3': 'meaning.odd', 'S3.4': 'meaning.label', 'S3.5': 'meaning.describe',
        'S4.1': 'colors.c2', 'S4.2': 'shapes.c2', 'S4.3': 'numbers.c2', 'S4.4': 'opposites.c2', 'S4.5': 'position.c2a',
        'S5.1': 'requests.point', 'S5.2': 'requests.help', 'S5.3': 'requests.what',
        'S6.1': 'carryover.real', 'S6.2': 'carryover.home', 'S6.3': 'carryover.keep'
    };
    const short = id => byId.get(id) || byId.get(LEGACY[id]) || null;
    /** Renames old goal ids in a saved plan's goals (keeps the first copy if two old goals became one). */
    function migrate(goals) {
        if (!Array.isArray(goals)) return { goals: [], changed: false };
        let changed = false; const seen = new Set(), out = [];
        for (const goal of goals) {
            const id = LEGACY[goal.id] || goal.id; if (id !== goal.id) changed = true;
            if (seen.has(id)) { changed = true; continue; }
            seen.add(id); out.push(id === goal.id ? goal : { ...goal, id });
        }
        return { goals: out, changed };
    }

    // ---- Estimates from the child's saved sessions ----
    // Which recorded answers count for each goal. A goal not listed here has no test in the app and is
    // rated by the therapist only. Each check receives one answer: { key, correct, total, firstTry },
    // its session { source, domain, kind, difficulty, size } and the answer's category.
    const catOf = key => parseInt(String(key), 10);
    const inPool = (p, key) => !!p && typeof p === 'object' && !p.drop.includes(key) && (p.add.includes(key) || p.cats.includes(catOf(key)));
    const LEVEL_OF = { 2: 'easy', 4: 'moderate', 6: 'advanced' };
    const tested = (domain, extra = () => true) => (answer, session) => session.domain === domain && session.kind === 'assessment' && answer.total > 0 && extra(answer, session);
    const MEASURES = {};
    for (const goal of GOALS) for (const item of goal.short) {
        if (item.count && goal.group) MEASURES[item.id] = tested('receptive', (a, s) => s.level === LEVEL_OF[item.count] && inPool(item.pool, a.key));
        else if (item.id.endsWith('.name')) MEASURES[item.id] = tested('expressive', a => inPool(item.pool, a.key));
    }
    Object.assign(MEASURES, {
        'opposites.c2': tested('receptive', a => inPool(byId.get('opposites.c2').pool, a.key)),
        'position.c2a': tested('receptive', a => inPool(byId.get('position.c2a').pool, a.key)),
        'position.c2b': tested('receptive', a => inPool(byId.get('position.c2b').pool, a.key)),
        'meaning.match': (a, s) => s.source === 'matching' && a.firstTry !== undefined,
        'speed.6': tested('expressive', (a, s) => s.level === 'easy'),
        'speed.4': tested('expressive', (a, s) => s.level === 'moderate'),
        'speed.2': tested('expressive', (a, s) => s.level === 'advanced'),
        'requests.help': tested('expressive', a => inPool(byId.get('requests.help').pool, a.key)),
        'carryover.keep': (a, s) => s.kind === 'assessment' && a.total > 0 && s.gapDays(a.key) >= 14
    });
    const DAY = 864e5;
    /** Estimates for every measured goal, from the child's sessions in date order.
     *  Each session moves the estimate halfway toward that session's score, so it builds up or falls
     *  back over time. A goal is achieved after 3 sessions in a row at 80% or more. */
    function estimate(child, lang = root.AppLang?.lang || 'ar') {
        const sessions = (child?.sessions || []).filter(session => !session.partial && (session.lang || 'ar') === lang && Array.isArray(session.records))
            .map(session => ({ ...session, time: Date.parse(session.date || session.started) || 0 })).sort((a, b) => a.time - b.time);
        const lastTested = new Map(), out = {};
        for (const session of sessions) {
            const keys = [...new Set(session.records.map(record => record.key))];
            // Workplace tests have no level saved; the number of cards on the board is the number of choices.
            const level = session.difficulty || (session.source === 'workplace' ? (keys.length <= 2 ? 'easy' : keys.length <= 4 ? 'moderate' : 'advanced') : null);
            const context = { ...session, level, gapDays: key => lastTested.has(key) ? (session.time - lastTested.get(key)) / DAY : -1 };
            for (const [id, counts] of Object.entries(MEASURES)) {
                let right = 0, total = 0;
                for (const answer of session.records) if (counts(answer, context)) { total++; right += id === 'meaning.match' ? answer.firstTry : answer.correct; }
                if (!total) continue;
                const score = Math.round(right / total * 100), goal = out[id] ||= { percent: null, sessions: 0, streak: 0, achieved: null, history: [] };
                goal.percent = goal.percent == null ? score : Math.round((goal.percent + score) / 2);
                goal.sessions++; goal.streak = score >= ACHIEVED ? goal.streak + 1 : 0;
                goal.last = new Date(session.time).toISOString();
                goal.history.push({ date: goal.last, score, percent: goal.percent });
                if (goal.streak >= 3 && !goal.achieved) goal.achieved = goal.last;
            }
            if (session.kind === 'assessment') for (const key of keys) lastTested.set(key, session.time);
        }
        return out;
    }
    const levelCount = level => ({ easy: 2, moderate: 4, advanced: 6 })[level] || null;
    /** Suggested next goals. After an achieved goal: the next goal of the same long-term goal that is not in the plan
     *  (picture-choice goals only at the account level's picture count). When a word group is finished, the next
     *  word group starts at the level's picture count. */
    function suggest(planIds, achievedIds, limit = 4, level) {
        try { level ||= APP.progress?.()?.level?.(); } catch { /* no store (tests, board) */ }
        const n = levelCount(level), inPlan = new Set(planIds.map(id => LEGACY[id] || id)), done = new Set(achievedIds.map(id => LEGACY[id] || id)), out = [];
        const fits = item => !item.count || !n || !GOALS.find(goal => goal.short.includes(item))?.group || item.count === n;
        let groupFinished = false;
        for (const goal of GOALS) {
            const items = goal.short.filter(fits);
            if (!goal.short.some(item => done.has(item.id))) continue;
            const next = items.find(item => !inPlan.has(item.id));
            if (next) out.push(next.id);
            else if (goal.group && items.every(item => done.has(item.id))) groupFinished = true;
        }
        if (groupFinished) {
            const fresh = GOALS.find(goal => goal.group && !goal.short.some(item => inPlan.has(item.id)));
            const first = fresh?.short.find(fits); if (first && !out.includes(first.id)) out.push(first.id);
        }
        return out.slice(0, limit);
    }
    // The shared plan window (intervention.js) reads the plan through APP.progress(): give it the new goal ids.
    function withNewIds(store) {
        if (!store || store.migratesGoals) return store;
        const read = store.intervention;
        store.intervention = (...args) => { const saved = read(...args); if (!saved?.goals) return saved; const moved = migrate(saved.goals); return moved.changed ? { ...saved, goals: moved.goals } : saved; };
        store.migratesGoals = true; return store;
    }
    const api = { APP, SOURCES, GOALS, GROUPS, PLANS, LEVELS, ACHIEVED, MEASURES, LEGACY, estimate, suggest, migrate, short };
    if (typeof module !== 'undefined') module.exports = api;
    root.InterventionGoals = api;
})(globalThis);
