/* The plan keeps itself going (2026-12-21). Shared, identical copy in كلمة and جملة; load it after
 * assets/intervention-goals.js. The road map calls PlanAuto.run() before it builds its stations.
 * (تدريب النطق needs none: its test plan already holds every level of each sound and moves on by itself.)
 * - No plan yet: the ready plan of the account level becomes the child's plan (سهل → بداية, متوسط → متوسط,
 *   متقدم → متقدم). An app whose APP.autoPlan is false never starts a plan by itself.
 * - A goal the app measured as achieved (its own rule, e.g. 3 sessions in a row at 80%) is marked achieved.
 * - Each achieved goal brings in the next goal of the same long-term goal (InterventionGoals.suggest).
 * - When every goal is achieved and nothing follows, the next ready plan's goals come in.
 * Added goals carry auto: true, so the therapist can see what the app added. The therapist can still remove any goal. */
(root => {
    'use strict';
    const today = () => new Date().toISOString().slice(0, 10);
    const LEVEL_PLAN = { easy: 0, moderate: 1, advanced: 2 };
    function run() {
        const G = root.InterventionGoals, P = G?.APP?.progress?.(), child = P?.active?.();
        if (!G || !P || !child) return { added: [] };
        const saved = P.intervention() || {}, moved = G.migrate ? G.migrate(saved.goals) : { goals: saved.goals || [], changed: false }; // old goal ids → new ones
        const goals = Array.isArray(moved.goals) ? moved.goals.filter(goal => G.short(goal.id)) : [];
        const level = P.level?.() || child.level || 'easy', plans = G.PLANS || [], added = [];
        const add = id => { if (G.short(id) && !goals.some(goal => goal.id === id)) { goals.push({ id, rating: null, history: [], added: today(), auto: true }); added.push(id); } };
        let changed = moved.changed;
        if (!goals.length) {
            if (G.APP.autoPlan === false) return { added };
            (plans[LEVEL_PLAN[level] ?? 0]?.goals || []).forEach(add);
            if (!goals.length) return { added };
        }
        let est = {}; try { est = G.estimate?.(child) || {}; } catch { /* old data */ }
        for (const goal of goals) if (!goal.achieved && est[goal.id]?.achieved) { goal.achieved = est[goal.id].achieved; changed = true; }
        const done = goal => !!goal.achieved || (goal.rating != null && goal.rating >= (G.ACHIEVED || 80));
        const ids = () => goals.map(goal => goal.id), achieved = () => goals.filter(done).map(goal => goal.id);
        try { (G.suggest?.(ids(), achieved(), 12, level) || []).forEach(add); } catch { /* no suggestions */ }
        if (goals.every(done)) {
            const from = Math.max(LEVEL_PLAN[level] ?? 0, ...plans.map((plan, i) => plan.goals.some(id => ids().includes(id)) ? i : -1));
            for (const plan of plans.slice(from + 1)) { const before = added.length; plan.goals.forEach(add); if (added.length > before) break; }
        }
        if (added.length || changed) P.saveIntervention({ childName: saved.childName || child.name || '', therapist: saved.therapist || '', start: saved.start || today(), ...saved, goals, updated: new Date().toISOString() });
        return { added };
    }
    root.PlanAuto = { run };
})(globalThis);
