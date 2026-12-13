// Google Analytics (GA4) bootstrap, kept in an external file for strict CSP.
// Deferred until after page load / browser idle so ~100 KB of third-party JS
// never competes with First Paint or LCP.
(function () {
    'use strict';

    const GA_ID = 'G-C4JV6510PN';
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;

    let loaded = false;
    function loadGtag() {
        if (loaded) return;
        loaded = true;
        gtag('js', new Date());
        gtag('config', GA_ID, { anonymize_ip: true });

        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
        document.head.appendChild(script);
    }

    function schedule() {
        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(loadGtag, { timeout: 2500 });
        } else {
            window.setTimeout(loadGtag, 1200);
        }
    }

    if (document.readyState === 'complete') {
        schedule();
    } else {
        window.addEventListener('load', schedule, { once: true });
    }
})();
