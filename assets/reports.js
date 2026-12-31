/* Concise, device-local activity reports; scored language work stays separate from games/practice. */
((root) => {
    'use strict';
    const periods = { all: 'منذ إنشاء الحساب', month: 'آخر 30 يوماً', quarter: 'آخر 3 أشهر', halfyear: 'آخر 6 أشهر', week: 'آخر 7 أيام', day: 'اليوم' };
    const dateText = date => new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const percent = value => value.total ? Math.round(value.correct / value.total * 100) : null;
    const chart = () => root.AcquisitionCharts || (typeof module !== 'undefined' ? require('./acquisition-charts.js') : null);
    const catalog = () => root.VOC_GAME_DATA?.categories || (typeof CATEGORIES !== 'undefined' ? CATEGORIES : []);
    function acquisition(children, sessionsStart, end, bank = catalog()) {
        const categories = new Map(bank.map(category => [Number(category.id), { key: String(category.id), id: Number(category.id), label: category.name,
            keys: new Set(category.items.map(item => item.key || `${category.id}_${item.id}`)), total: category.items.length * children.length, worked: new Set(), latest: new Map() }]));
        children.forEach((child, childIndex) => {
            const list = (child.sessions || []).filter(session => new Date(session.date) >= sessionsStart && new Date(session.date) <= end).sort((a,b) => new Date(a.date)-new Date(b.date));
            for (const session of list) {
                const scores = new Map();
                for (const record of session.records || []) {
                    const category = categories.get(Number(String(record.key).split('_')[0]));
                    if (!category?.keys.has(record.key)) continue;
                    category.worked.add(`${childIndex}:${record.key}`);
                    const domain = record.domain || session.domain;
                    if (session.partial || session.kind === 'practice' || !['receptive','expressive'].includes(domain) || !(record.total > 0)) continue;
                    const key = `${childIndex}:${record.key}:${domain}`;
                    if (!scores.has(key)) scores.set(key, { category, domain, correct: 0, total: 0 });
                    const value = scores.get(key), total = Number(record.total);
                    if (!Number.isFinite(total)) continue;
                    value.correct += Math.max(0, Math.min(total, Number(record.correct)||0)); value.total += total;
                }
                for (const [key,value] of scores) if (value.total) value.category.latest.set(key, value);
            }
        });
        return [...categories.values()].filter(category => category.worked.size).map(category => {
            const row = { key: category.key, id: category.id, label: category.label, total: category.total, worked: category.worked.size };
            for (const domain of ['receptive','expressive']) {
                const tested = [...category.latest.values()].filter(value => value.domain === domain);
                row[domain] = chart().rate(tested.filter(value => value.correct === value.total).length, category.total, tested.length);
            }
            return row;
        });
    }
    function summarize(children, period = 'all', now = new Date(), bank = catalog()) {
        const end = new Date(now), start = new Date(now);
        start.setHours(0, 0, 0, 0);
        if (period === 'week') start.setDate(start.getDate() - 6);
        if (period === 'month') start.setDate(start.getDate() - 29);
        if (period === 'quarter' || period === 'halfyear') {
            const day = start.getDate(); start.setDate(1); start.setMonth(start.getMonth() - (period === 'quarter' ? 3 : 6));
            const last = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate(); start.setDate(Math.min(day, last)); start.setDate(start.getDate() + 1);
        }
        if (period === 'all') start.setTime(0);
        const categories = new Map(), words = new Set(), activity = new Map();
        const domains = { receptive: { correct: 0, total: 0 }, expressive: { correct: 0, total: 0 } };
        const sessions = children.flatMap(child => child.sessions || []).filter(session => {
            const date = new Date(session.date); return date >= start && date <= end;
        });
        for (const session of sessions) {
            activity.set(session.source, (activity.get(session.source) || 0) + 1);
            for (const record of session.records || []) {
                if (!/^\d+_\d+$/.test(record.key)) continue;
                const id = Number(record.key.split('_')[0]); words.add(record.key);
                if (!categories.has(id)) categories.set(id, { id, words: new Set(), sessions: new Set(), receptive: { correct: 0, total: 0 }, expressive: { correct: 0, total: 0 }, practiced: 0 });
                const category = categories.get(id); category.words.add(record.key); category.sessions.add(session.id);
                if (session.kind === 'practice' || !session.domain) category.practiced++;
                if (session.kind !== 'practice' && !session.partial && domains[session.domain] && record.total > 0) {
                    const correct = Math.max(0, Math.min(record.total, Number(record.correct) || 0));
                    for (const target of [domains[session.domain], category[session.domain]]) { target.correct += correct; target.total += record.total; }
                }
            }
        }
        // 2026-12-01: day by day: which games, who ran them, comprehension and naming on that day.
        const dayMap = new Map();
        for (const session of sessions) {
            if (session.legacy) continue;
            const when = new Date(session.date), key = `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, '0')}-${String(when.getDate()).padStart(2, '0')}`;
            const day = dayMap.get(key) || { date: key, games: new Set(), by: new Set(), receptive: { correct: 0, total: 0 }, expressive: { correct: 0, total: 0 }, words: new Set() };
            day.games.add(session.source); if (session.by) day.by.add(session.by);
            for (const record of session.records || []) {
                day.words.add(record.key);
                if (session.kind !== 'practice' && !session.partial && day[session.domain] && record.total > 0) { day[session.domain].correct += Math.max(0, Math.min(record.total, Number(record.correct) || 0)); day[session.domain].total += record.total; }
            }
            dayMap.set(key, day);
        }
        const days = [...dayMap.values()].sort((a, b) => b.date.localeCompare(a.date)).map(day => ({ ...day, games: [...day.games], by: [...day.by], words: day.words.size }));
        return { days, title: children.length === 1 ? children[0].name : 'جميع الأطفال', period, periodLabel: periods[period], date: dateText(end), from: period === 'all' ? null : dateText(start),
            sessions: sessions.filter(session => !session.legacy).length, snapshots: sessions.filter(session => session.legacy).length,
            words: words.size, children: children.length, domains, activities: Object.fromEntries(activity),
            acquisition: acquisition(children, start, end, bank),
            categories: [...categories.values()].sort((a,b) => b.sessions.size - a.sessions.size || a.id - b.id).map(category => ({ ...category, words: category.words.size, sessions: category.sessions.size })) };
    }
    const api = { summarize, acquisition, percent, dateText, periods };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (!root.document) return;
    const P = root.VocProgress;
    const escape = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const label = { receptive: 'الفهم', expressive: 'التعبير' };
    const colors = chart().colors;
    let selectedChild = null, selectedPeriod = 'all', model = null, busy = false;
    let reportPage, reportDialog;
    const categoryName = id => (root.VOC_GAME_DATA?.categories || (typeof CATEGORIES !== 'undefined' ? CATEGORIES : [])).find(category => category.id === id)?.name || `فئة ${id}`;
    const value = score => percent(score) === null ? '—' : `${percent(score)}%`;
    const icon = (id, name, title, extra = '') => `<button type="button" class="voc-choice voc-icon" ${id} aria-label="${title}" title="${title}"><i class="fas fa-${name}" aria-hidden="true"></i>${extra}</button>`;
    function initReportPage() {
        reportPage = document.getElementById('activity-report');
        if (!reportPage) return;
        if (!P.active()) { reportPage.innerHTML = '<p class="report-empty">اختر الطفل لعرض تقريره.</p><a class="voc-choice" href="index.html">الرئيسية</a>'; return; }
        const query = new URLSearchParams(location.search); selectedChild = P.isAdmin() ? query.get('child') || null : P.active().id;
        selectedPeriod = Object.hasOwn(periods, query.get('period')) ? query.get('period') : 'all';
        mountReport(false);
        render();
    }
    function mountReport(popup) {
        reportPage.innerHTML = `<header class="voc-report-toolbar"><div class="voc-dialog-heading"><${popup ? 'h2' : 'h1'} id="report-title" tabindex="-1">ملخص التقدم</${popup ? 'h2' : 'h1'}><div class="voc-choices">${icon('id="report-download"', 'print', 'طباعة التقارير')}${popup ? icon('id="report-close"', 'times', 'إغلاق') : '<a class="voc-choice voc-icon" href="index.html" aria-label="الرئيسية" title="الرئيسية"><i class="fas fa-home" aria-hidden="true"></i></a>'}</div></div><nav class="voc-choices voc-report-periods" aria-label="فترة التقرير">${Object.entries({ day: 'اليوم', week: '٧ أيام', month: '٣٠ يوماً', quarter: '٣ أشهر', halfyear: '٦ أشهر', all: 'الكل' }).map(([period, text]) => `<button type="button" class="voc-choice voc-period" data-period="${period}" aria-label="${periods[period]}" title="${periods[period]}">${text}</button>`).join('')}</nav></header><div id="report-content" aria-live="polite"></div><p id="report-error" role="alert" hidden></p>`;
        reportPage.querySelector('#report-download').onclick = choosePrint;
        reportPage.querySelector('#report-close')?.addEventListener('click', () => reportDialog.close());
        reportPage.querySelectorAll('[data-period]').forEach(button => button.addEventListener('click', () => {
            selectedPeriod = button.dataset.period;
            if (!popup) {
                const url = new URL(location.href); url.searchParams.set('period', selectedPeriod); history.replaceState(null, '', url);
            }
            render();
        }));
    }
    function open(id = null) {
        if (!P.active()) return;
        selectedChild = P.isAdmin() ? id : P.active().id;
        if (!reportDialog) {
            reportDialog = document.createElement('dialog'); reportDialog.id = 'voc-activity-report';
            reportDialog.className = 'voc-dialog voc-report-dialog'; reportDialog.dir = 'rtl';
            reportDialog.setAttribute('aria-labelledby', 'report-title'); document.body.append(reportDialog);
            reportPage = reportDialog; mountReport(true);
            reportDialog.addEventListener('click', event => {
                if (event.target !== reportDialog) return;
                const box = reportDialog.getBoundingClientRect();
                if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) reportDialog.close();
            });
        }
        reportPage = reportDialog; render(); reportDialog.scrollTop = 0;
        if (!reportDialog.open) reportDialog.showModal();
        reportDialog.querySelector('#report-title').focus({ preventScroll: true });
    }
    // Comprehension and expression accuracy as horizontal bars (no ring charts).
    function skillBar(domain) {
        const score = model.domains[domain], pct = percent(score);
        return `<div class="report-skill-bar" role="img" aria-label="${label[domain]}: ${pct === null ? 'لم يُقيّم' : `${pct}%`}"><div class="report-skill-head"><b>${label[domain]}</b><strong dir="ltr" style="color:${colors[domain]}">${value(score)}</strong></div><span class="report-skill-track"><i style="width:${pct || 0}%;background:${colors[domain]}"></i></span><small>${score.total ? `<bdi dir="ltr">${score.correct} / ${score.total}</bdi> استجابة صحيحة` : 'لم يُقيّم'}</small></div>`;
    }
    function render() {
        if (!P.active() || !reportPage) return;
        model = summarize(P.reportChildren(selectedChild), selectedPeriod);
        const content = reportPage.querySelector('#report-content');
        content.innerHTML = `<div class="report-identity"><h3>${escape(model.title)}</h3><p>${model.periodLabel} · <bdi>${model.date}</bdi></p></div><div class="report-totals"><div><b>${model.sessions}</b><span>جلسات</span></div><div><b>${model.words}</b><span>بطاقات</span></div><div><b>${model.categories.length}</b><span>فئات</span></div></div><div class="report-skill-bars">${skillBar('receptive')}${skillBar('expressive')}</div><p class="voc-note report-key">الأرقام أعلاه دقة الاستجابات في الفترة المحددة. رسوم الاكتساب أدناه تقارن الكلمات المكتسبة بإجمالي كلمات كل فئة.</p><details class="acq-details" data-acquisition-details><summary>تفاصيل الاكتساب حسب الفئة (${model.acquisition.length})</summary><p class="acq-note">آخر اختبار مكتمل لكل كلمة ومهارة؛ تُكتسب الكلمة عند نجاح جميع محاولاتها. التدريب لا يُحتسب اكتساباً، وإعادة الاختبار قد ترفع النسبة أو تخفضها.</p>${chart().bar(model.acquisition, 'اكتساب الكلمات حسب الفئة', 'الفئات')}${chart().pies(model.acquisition)}</details>${model.snapshots ? '<p class="voc-note">البيانات السابقة ملخص لآخر النتائج المحفوظة؛ السجل المفصل يبدأ مع هذا التحديث.</p>' : ''}`;
        content.querySelector('.report-skill-bars')?.after(...extras());
        // The intervention plan's goals belong to the active child's report.
        if (root.InterventionPlan && (selectedChild == null || selectedChild === P.active().id)) content.append(root.InterventionPlan.reportSection());
        let apps = reportPage.querySelector('[data-report-apps]');
        if (!apps) { apps = document.createElement('nav'); apps.dataset.reportApps = ''; reportPage.querySelector('.voc-report-toolbar').append(apps); }
        const reportChildren = P.reportChildren(selectedChild);
        root.AppNavigation?.reportLinks(apps, reportChildren.length === 1 ? reportChildren[0] : null);
        reportPage.querySelector('#report-error').hidden = true;
        reportPage.querySelectorAll('[data-period]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.period === selectedPeriod)));
        if (reportPage !== reportDialog) document.title = `${model.title} - ملخص التقدم`;
    }
    // ---- 2026-12-01: goals achieved, a clear progress chart and the day-by-day log ----
    const GAME_NAMES = { lesson: 'الدروس', where: 'وين؟', matching: 'المطابقة', memory: 'الذاكرة', test: 'اختبار الفهم', rapid: 'اختبار التسمية', workplace: 'مساحة العمل' };
    const section = (title, html, cls) => { const box = document.createElement('section'); box.className = `report-extra ${cls}`; box.innerHTML = `<h3>${title}</h3>${html}`; return box; };
    function achievedGoals() {
        const G = root.InterventionGoals; if (!G || !P.active()) return [];
        let est = {}; try { est = G.estimate(P.active()) || {}; } catch {}
        const saved = P.intervention(), ids = new Set([...(saved?.goals || []).map(goal => goal.id), ...Object.keys(est)]), out = [];
        for (const id of ids) {
            const goal = saved?.goals?.find(entry => entry.id === id), short = G.short(id); if (!short) continue;
            const when = goal?.achieved || est[id]?.achieved || (goal?.rating >= G.ACHIEVED ? goal.history?.at(-1)?.date : null);
            if (when) out.push({ id, text: short.text, long: short.long.title, when });
        }
        return out.sort((a, b) => String(b.when).localeCompare(String(a.when)));
    }
    function lineChart(days) {
        const points = days.filter(day => day.receptive.total || day.expressive.total).slice(0, 14).reverse();
        if (points.length < 2) return '<p class="voc-note">يظهر الرسم بعد يومين من الاختبارات.</p>';
        const W = 320, H = 150, pad = 26, x = i => pad + i * (W - pad * 2) / (points.length - 1), y = v => H - 18 - v * (H - 36) / 100;
        const line = domain => { const pts = points.map((day, i) => [x(i), day[domain].total ? y(percent(day[domain])) : null]).filter(p => p[1] != null); if (!pts.length) return '';
            return `<path class="report-line" pathLength="1" d="${pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')}" stroke="${colors[domain]}"/>${pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.5" fill="#fff" stroke="${colors[domain]}" stroke-width="3"/>`).join('')}`; };
        const grid = [0, 50, 80, 100].map(v => `<line x1="${pad}" x2="${W - pad}" y1="${y(v)}" y2="${y(v)}" class="${v === 80 ? 'report-goal-line' : ''}"/><text x="${pad - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('');
        const labels = points.map((day, i) => i === 0 || i === points.length - 1 ? `<text x="${x(i)}" y="${H - 2}" text-anchor="middle">${day.date.slice(5).split('-').reverse().join('/')}</text>` : '').join('');
        return `<svg class="report-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="الفهم والتسمية يوماً بيوم">${grid}${labels}${line('receptive')}${line('expressive')}</svg>
            <p class="report-legend"><span style="--c:${colors.receptive}">الفهم</span><span style="--c:${colors.expressive}">التسمية</span><span class="report-legend-goal">خط الهدف 80%</span></p>`;
    }
    function extras() {
        const out = [], goals = achievedGoals(), days = model.days || [];
        if (goals.length) out.push(section(`الأهداف المتحققة <b>${goals.length}</b>`, `<ul class="report-achieved">${goals.map(goal => `<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg><span>${escape(goal.text)}<small>${escape(goal.long)} · <bdi>${dateText(goal.when)}</bdi></small></span></li>`).join('')}</ul>`, 'report-goals-done'));
        out.push(section('التقدم يوماً بيوم', lineChart(days), 'report-trend'));
        out.push(section('سجل الأيام', days.length ? `<ol class="report-days">${days.slice(0, 30).map(day => `<li><time><bdi>${day.date.split('-').reverse().join('/')}</bdi></time>
            <span class="report-day-games">${day.games.map(game => escape(GAME_NAMES[game] || game)).join(' · ')}</span>
            <span class="report-day-score">${day.receptive.total ? `<b style="color:${colors.receptive}">فهم ${percent(day.receptive)}%</b>` : ''}${day.expressive.total ? `<b style="color:${colors.expressive}">تسمية ${percent(day.expressive)}%</b>` : ''}<em>${day.words} بطاقة</em></span>
            ${day.by.length ? `<span class="report-day-by">${day.by.map(by => by === 'parents' ? 'الأهل' : 'المعالج').join(' + ')}</span>` : ''}</li>`).join('')}</ol>` : '<p class="voc-note">لا توجد أيام تدريب في هذه الفترة.</p>', 'report-daylog'));
        return out;
    }
    let pdfLibrary;
    function loadPDF() {
        return pdfLibrary ||= new Promise((resolve, reject) => {
            if (root.jspdf) { resolve(root.jspdf.jsPDF); return; }
            const script = document.createElement('script'); script.src = 'assets/vendor/jspdf.umd.min.js';
            script.onload = () => resolve(root.jspdf.jsPDF); script.onerror = () => { pdfLibrary = null; reject(new Error('PDF library unavailable')); }; document.head.append(script);
        });
    }
    async function pdfFor(report, parts = { summary: true, acquisition: true }) {
        const jsPDF = await loadPDF(); await document.fonts.load('700 32px Cairo'); await document.fonts.ready;
        const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
        doc.setProperties({ title: `VOC - ${report.title} - ${report.date}`, creator: 'كلمة', subject: report.periodLabel });
        const pages = [], width = 1240, height = 1754, margin = 80;
        let canvas, c, y; const EN = root.AppLang?.lang === 'en'; // English: the page is mirrored, the bar chart is not
        const text = (str, x, yy, size = 28, color = '#18394b', align = 'right', maxWidth) => {
            c.font = `700 ${size}px Cairo`; c.fillStyle = color; c.textAlign = align; c.direction = align === 'right' ? 'rtl' : 'ltr'; c.textBaseline = 'middle';
            str = EN ? root.AppLang.t(String(str)) : String(str);
            if (maxWidth) { while(c.measureText(str).width > maxWidth && str.length > 1) str = str.slice(0,-2) + '…'; }
            c.fillText(str, x, yy);
        };
        const box = (x, yy, w, h, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, yy, w, h, 20); c.fill(); };
        const newPage = () => {
            canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; c = canvas.getContext('2d'); if (EN) root.AppLang.mirror(c, width); c.fillStyle = '#fff'; c.fillRect(0,0,width,height); pages.push(canvas);
            box(margin, 60, width - margin*2, 195, '#f1f8fc');
            text('كلمة', width-margin-28, 110, 26, '#0284c7'); text(report.title, width-margin-28, 165, 36, '#18394b', 'right', width-margin*2-56);
            text(report.periodLabel, width-margin-28, 220, 23, '#587082'); text(report.date, margin+28, 110, 25, '#587082', 'left'); y = 295;
        };
        newPage();
        if (parts.summary) {
        const metrics = [[report.sessions,'جلسات'],[report.words,'بطاقات'],[report.categories.length,'فئات']];
        metrics.forEach(([number,name], index) => { const x = width-margin-340-index*370; box(x,y,340,130,'#f7fafc'); text(number,x+170,y+45,42,'#0284c7','center'); text(name,x+170,y+100,25,'#587082','center'); }); y += 185;
        // Comprehension and expression as horizontal bars.
        for (const [index, domain] of ['receptive','expressive'].entries()) {
            const score = report.domains[domain], pct = percent(score), yy = y + index * 120, track = width - margin*2 - 420, right = width - margin - 200;
            text(label[domain], width-margin, yy+28, EN ? 26 : 30, '#18394b');
            box(right-track, yy+12, track, 34, '#eaf0f4');
            if (pct) { const long = Math.max(34, track*pct/100); box(EN ? right-long : right-track, yy+12, long, 34, colors[domain]); }
            text(value(score), margin, yy+28, 34, colors[domain], 'left');
            text(score.total ? `${score.correct} / ${score.total} استجابة صحيحة` : 'لم يُقيّم', width-margin, yy+80, 22, '#587082');
        }
        y += 270;
        }
        if (parts.acquisition) {
        text('الرسوم: آخر اختبار مكتمل لكل كلمة ÷ إجمالي كلمات فئتها؛ التدريب لا يُحسب اكتساباً',width-margin,y,22,'#587082'); y += 55;
        for (let index=0; index<report.acquisition.length; index+=6) {
            if (y+500 > height-120) newPage();
            const drawAt = (ctx, top) => chart().drawBar(ctx,report.acquisition.slice(index,index+6),{x:margin,y:top,width:width-margin*2,height:470,title:'اكتساب الكلمات حسب الفئة',axis:'الفئات'});
            if (EN) { const flat = document.createElement('canvas'); flat.width = width; flat.height = 480; const ctx = flat.getContext('2d'); root.AppLang.mirror(ctx, width, false); drawAt(ctx, 0); c.drawImage(flat, 0, y, width, 480); } else drawAt(c, y); y+=510;
        }
        if (!report.acquisition.length) { text('لا توجد فئات تم العمل عليها في هذه الفترة',width-margin,y,26,'#587082');y+=65; }
        for (const category of report.acquisition) {
            if (y+200 > height-120) newPage();
            chart().drawCategoryBars(c,category,{x:margin,y,width:width-margin*2});y+=190;
        }
        }
        if(report.snapshots) { if(y>height-180)newPage(); text('البيانات السابقة: آخر النتائج المحفوظة فقط',width-margin,y+20,21,'#587082'); }
        pages.forEach((page,index) => {
            canvas = page; c = page.getContext('2d'); text(`${index+1} / ${pages.length}`,width/2,height-55,20,'#587082','center');
            if(index)doc.addPage(); doc.addImage(page.toDataURL('image/jpeg',.94),'JPEG',0,0,210,297);
        });
        return doc;
    }
    // The print button opens a small window: tick the reports you want; each downloads as its own PDF.
    const REPORT_PARTS = [
        { id: 'summary', label: 'ملخص التقدم', hint: 'الجلسات ودقة الفهم والتعبير', file: 'ملخص' },
        { id: 'acquisition', label: 'الاكتساب حسب الفئة', hint: 'رسوم الأعمدة لكل فئة', file: 'الاكتساب' },
        { id: 'goals', label: 'أهداف خطة التدخل', hint: 'قيد العمل · تحققت · مقترحة', file: 'الأهداف', available: () => !!root.InterventionPlan?.isActive() && !!P.intervention()?.goals?.length }
    ];
    let printDialog;
    function choosePrint() {
        if (busy || !P.active() || !model) return;
        if (!printDialog) {
            printDialog = document.createElement('dialog'); printDialog.className = 'voc-dialog voc-print-dialog'; printDialog.dir = 'rtl'; printDialog.setAttribute('aria-labelledby', 'voc-print-title');
            printDialog.innerHTML = `<h2 id="voc-print-title">طباعة التقارير</h2><p class="voc-print-help">اختر التقارير. كل تقرير يُنزَّل في ملف PDF منفصل.</p><div class="voc-print-list"></div><p class="voc-print-error" role="alert" hidden></p><footer class="suite-text-actions"><button type="button" data-print-go>تنزيل</button><button type="button" data-print-cancel>إلغاء</button></footer>`;
            document.body.append(printDialog);
            printDialog.querySelector('[data-print-cancel]').onclick = () => printDialog.close();
            printDialog.querySelector('[data-print-go]').onclick = () => void downloadChosen();
        }
        printDialog.querySelector('.voc-print-list').innerHTML = REPORT_PARTS.filter(part => !part.available || part.available()).map(part => `<button type="button" class="voc-print-option print-choice" data-choice="${part.id}" aria-pressed="true"><span class="print-tick" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.5 4.5L19 7"/></svg></span><span><b>${part.label}</b><small>${part.hint}</small></span></button>`).join('');
        printDialog.querySelector('.voc-print-error').hidden = true;
        const sync = () => { printDialog.querySelector('[data-print-go]').disabled = !printDialog.querySelector('.voc-print-list [aria-pressed=true]'); };
        printDialog.querySelectorAll('.voc-print-list [data-choice]').forEach(el => { el.onclick = () => { el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true')); sync(); }; }); sync();
        printDialog.showModal();
    }
    async function downloadChosen() {
        if (busy) return;
        const chosen = [...printDialog.querySelectorAll('.voc-print-list [aria-pressed=true]')].map(button => button.dataset.choice);
        busy = true; const go = printDialog.querySelector('[data-print-go]'); go.disabled = true; go.textContent = 'جاري التنزيل…';
        const report = model, name = report.title.replace(/[^\p{L}\p{N}_-]/gu, '_'), date = report.date.replaceAll('/', '-');
        try {
            for (const id of chosen) {
                const part = REPORT_PARTS.find(entry => entry.id === id);
                const doc = id === 'goals' ? await root.InterventionPlan.reportPdf() : await pdfFor(report, { summary: id === 'summary', acquisition: id === 'acquisition' });
                doc.save(root.AppLang?.lang === 'en' ? `Word-Builder-${part.id}-${name}-${date}.pdf` : `كلمة-${part.file}-${name}-${date}.pdf`);
                await new Promise(resolve => setTimeout(resolve, 900)); // Browsers allow several downloads when they are spaced.
            }
            printDialog.close();
        } catch { const error = printDialog.querySelector('.voc-print-error'); error.textContent = 'تعذّر إنشاء أحد التقارير. أعد المحاولة أو نزّل التطبيق للاستخدام دون إنترنت.'; error.hidden = false; }
        finally { busy = false; go.disabled = false; go.textContent = 'تنزيل'; }
    }

    root.VocReports = { ...api, pdfFor, current: () => model, open };
    window.addEventListener('storage', event => { if (event.key === 'vocabulary-builder-v1' && reportPage && (reportPage !== reportDialog || reportDialog.open)) render(); });
    window.addEventListener('voc-profile-beforechange', () => { reportDialog?.close(); model = null; });
    window.addEventListener('voc-profile-memorychange', () => { reportDialog?.close(); model = null; });
    document.addEventListener('DOMContentLoaded', initReportPage);
})(globalThis);
