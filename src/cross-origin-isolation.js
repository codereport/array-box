// Static hosts such as GitHub Pages cannot set COOP/COEP. Install a worker
// before the editor starts, then reload once with the headers it supplies.
// Hosts that already send isolation headers need no worker or reload.
window.arrayBoxIsolation = (async () => {
    const mark = 'arrayBoxIsolationReload';
    if (history.state?.[mark]) {
        const state = { ...history.state };
        delete state[mark];
        history.replaceState(state, '');
        if (!crossOriginIsolated) return 'proceed';
    }
    if (crossOriginIsolated || !isSecureContext || !navigator.serviceWorker || !WebAssembly.Suspending) return 'proceed';
    try {
        const registration = await navigator.serviceWorker.register(new URL('../coi-serviceworker.js', document.currentScript.src));
        await new Promise((resolve, reject) => {
            if (navigator.serviceWorker.controller) return resolve();
            const timer = setTimeout(() => reject(new Error('Isolation worker activation timed out')), 10_000);
            navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(timer); resolve(); }, { once: true });
            // Registration may finish after the worker has claimed this page.
            if (navigator.serviceWorker.controller || registration.active?.state === 'activated') { clearTimeout(timer); resolve(); }
        });
        history.replaceState({ ...history.state, [mark]: true }, '');
        location.reload();
        return 'reloading';
    } catch (error) {
        console.warn('Browser APL isolation could not be enabled:', error);
        return 'proceed';
    }
})();
