/* Inner pages (games, report): the start screen lives on index.html (assets/speech-entry.js). A device that has not
 * signed in, or a parent whose child's account ended or is not on this app, goes back to it; parents get the reduced
 * footer (body.speech-parent). */
(() => {
    let entry = null; try { entry = JSON.parse(localStorage.getItem('speech-entry-v1')); } catch {}
    const app = document.currentScript?.dataset.app || '';
    const child = entry?.child;
    const ended = entry?.mode === 'parent' && (!child || (child.until && Date.parse(child.until) < Date.now()) || !(child.apps || []).includes(app));
    if (!entry || ended) { location.replace('index.html'); return; }
    if (entry.mode === 'parent' && /report\.html$/.test(location.pathname)) { location.replace('index.html'); return; }
    if (entry.mode === 'parent') {
        const mark = () => document.body.classList.add('speech-parent');
        if (document.body) mark(); else document.addEventListener('DOMContentLoaded', mark);
    }
})();
