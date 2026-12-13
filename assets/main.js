(function () {
    'use strict';

    var $ = function (s, el) { return (el || document).querySelector(s); };
    var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
    var motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
    var reduceMotion = motionQuery.matches;
    var GH_USER = 'prathameshnium';
    var CACHE_TTL_MS = 15 * 60 * 1000;

    /* ---------- toast + clipboard ---------- */
    var toastEl = $('#toast');
    var toastTimer;
    function toast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
    }

    function copyTextAsync(text) {
        function fallback() {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            var ok = false;
            try { ok = document.execCommand('copy'); } catch (e) {}
            document.body.removeChild(ta);
            return ok;
        }
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(); });
        }
        return Promise.resolve(fallback());
    }

    function copyText(text, okMsg) {
        copyTextAsync(text).then(function (ok) {
            toast(ok ? okMsg : 'Copy failed');
        });
    }

    /* ---------- theme ---------- */
    var root = document.documentElement;
    var themeMeta = $('meta[name="theme-color"]');
    function applyTheme(t, save) {
        root.dataset.theme = t;
        if (themeMeta) themeMeta.content = t === 'light' ? '#f8fafc' : '#0f172a';
        if (save) { try { localStorage.setItem('theme', t); } catch (e) {} }
        document.dispatchEvent(new CustomEvent('themechange'));
    }
    applyTheme(root.dataset.theme || 'dark', false);
    $('#theme-toggle').addEventListener('click', function () {
        applyTheme(root.dataset.theme === 'light' ? 'dark' : 'light', true);
    });

    /* ---------- copy for AI (llms.txt) ---------- */
    (function () {
        var btn = $('#copy-ai');
        if (!btn) return;
        var llmsUrl = btn.dataset.llmsUrl || 'https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/llms.txt';
        var cacheKey = 'llms-txt-cache';
        var memoryCache = null;

        function getLlmsText() {
            if (memoryCache) return Promise.resolve(memoryCache);
            try {
                var hit = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
                if (hit && Date.now() - hit.at < CACHE_TTL_MS && typeof hit.data === 'string') {
                    memoryCache = hit.data;
                    return Promise.resolve(memoryCache);
                }
            } catch (e) {}
            return fetch(llmsUrl).then(function (r) {
                if (!r.ok) throw new Error(r.status);
                return r.text();
            }).then(function (text) {
                memoryCache = text;
                try { sessionStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), data: text })); } catch (e) {}
                return text;
            });
        }

        function openFallback() {
            window.open(llmsUrl, '_blank', 'noopener,noreferrer');
            toast('Opened llms.txt');
        }

        var resetTimer;
        var origHtml = btn.innerHTML;
        btn.addEventListener('click', function () {
            clearTimeout(resetTimer);
            getLlmsText().then(function (text) {
                return copyTextAsync(text).then(function (ok) {
                    if (ok) {
                        btn.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i><span>Copied!</span>';
                        btn.classList.add('copied');
                        toast('Copied llms.txt for AI');
                        resetTimer = setTimeout(function () {
                            btn.innerHTML = origHtml;
                            btn.classList.remove('copied');
                        }, 2000);
                    } else {
                        openFallback();
                    }
                });
            }).catch(openFallback);
        });
    })();

    /* ---------- nav: dropdowns, mobile menu, zero-reflow scroll progress, active link ---------- */
    var nav = $('#nav');
    var menuBtn = $('#menu-btn');
    var mobileMenu = $('#mobile-menu');
    function setMenu(open) {
        nav.classList.toggle('open', open);
        if (mobileMenu) mobileMenu.hidden = !open;
        menuBtn.setAttribute('aria-expanded', String(open));
        var icon = $('i', menuBtn);
        if (icon) {
            icon.classList.toggle('fa-bars', !open);
            icon.classList.toggle('fa-xmark', open);
        }
    }
    menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    $$('#mobile-menu a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

    var dropdowns = [];
    function closeDropdowns(except) {
        dropdowns.forEach(function (d) { if (d !== except) d.close(); });
    }
    $$('[data-dropdown]').forEach(function (wrap) {
        var btn = $('button[aria-controls]', wrap);
        var menu = btn && document.getElementById(btn.getAttribute('aria-controls'));
        if (!btn || !menu) return;
        var hideTimer;
        var api = {
            open: function () {
                clearTimeout(hideTimer);
                closeDropdowns(api);
                menu.hidden = false;
                btn.setAttribute('aria-expanded', 'true');
            },
            close: function () {
                clearTimeout(hideTimer);
                menu.hidden = true;
                btn.setAttribute('aria-expanded', 'false');
            }
        };
        dropdowns.push(api);
        wrap.addEventListener('mouseenter', function () { api.open(); });
        wrap.addEventListener('mouseleave', function () {
            clearTimeout(hideTimer);
            hideTimer = setTimeout(api.close, 150);
        });
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            if (menu.hidden) api.open(); else api.close();
        });
        $$('a', menu).forEach(function (a) { a.addEventListener('click', api.close); });
        document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) api.close(); });
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            setMenu(false);
            closeDropdowns(null);
        }
    });

    var progress = $('#progress');
    var toTop = $('#to-top');
    var maxScroll = 0;
    var ticking = false;

    function updateMaxScroll() {
        maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    }

    function onScroll() {
        var y = window.scrollY;
        nav.classList.toggle('scrolled', y > 50);
        progress.style.transform = 'scaleX(' + (maxScroll > 0 ? Math.min(y / maxScroll, 1) : 0) + ')';
        toTop.classList.toggle('show', y > 600);
        ticking = false;
    }

    function scheduleScroll() {
        if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }

    updateMaxScroll();
    onScroll();
    addEventListener('scroll', scheduleScroll, { passive: true });
    addEventListener('resize', function () { updateMaxScroll(); scheduleScroll(); }, { passive: true });
    addEventListener('load', function () { updateMaxScroll(); scheduleScroll(); });
    if ('ResizeObserver' in window) {
        new ResizeObserver(function () { updateMaxScroll(); scheduleScroll(); }).observe(document.documentElement);
    }
    toTop.addEventListener('click', function () { scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); });

    if ('IntersectionObserver' in window) {
        var links = {};
        $$('#nav-links a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (!en.isIntersecting) return;
                Object.keys(links).forEach(function (id) { links[id].classList.toggle('active', id === en.target.id); });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });

        var reveal = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) { en.target.classList.add('in'); reveal.unobserve(en.target); }
            });
        }, { threshold: 0.08 });
        var vh = window.innerHeight || document.documentElement.clientHeight;
        $$('.reveal').forEach(function (el) {
            var rect = el.getBoundingClientRect();
            if (rect.top < vh && rect.bottom > 0) {
                el.classList.add('in');
            } else {
                reveal.observe(el);
            }
        });
    } else {
        $$('.reveal').forEach(function (el) { el.classList.add('in'); });
    }

    /* ---------- email (assembled here so it is not sitting in the HTML) ---------- */
    $('#copy-mail').addEventListener('click', function () {
        copyText('prathameshnium' + '@' + 'duck' + '.' + 'com', 'Email copied');
    });

    /* ---------- rotating tagline (pauses when hero is off-screen or tab is hidden) ---------- */
    var rotCtrl = (function () {
        var el = $('#rot');
        if (!el || reduceMotion) return { pause: function () {}, resume: function () {} };
        var words = ['lab automation', 'instrument control', 'cryogenic transport measurements', 'data analysis', 'local AI tools'];
        var w = 0, i = words[0].length, deleting = true, timer = 0, active = true;
        function schedule(ms) {
            clearTimeout(timer);
            if (active && !reduceMotion && !document.hidden) timer = setTimeout(tick, ms);
        }
        function tick() {
            if (!active || reduceMotion || document.hidden) return;
            if (deleting) {
                i--;
                if (i <= 0) { deleting = false; w = (w + 1) % words.length; i = 0; }
            } else {
                i++;
                if (i >= words[w].length) { deleting = true; el.textContent = words[w]; return schedule(2200); }
            }
            el.textContent = words[w].slice(0, i) || '\u00a0';
            schedule(deleting ? 35 : 70);
        }
        schedule(2200);
        return {
            pause: function () { active = false; clearTimeout(timer); },
            resume: function () { if (!active) { active = true; schedule(400); } }
        };
    })();

    /* ---------- spin field (batched 30fps hero canvas with cached rect + visibility pause) ---------- */
    var field = (function () {
        var canvas = $('#field');
        var hero = $('#about');
        var ctx = canvas.getContext('2d');
        var GAP = 42, HALF = 5.5, FRAME_MS = 33;
        var ALPHAS = [0.12, 0.25, 0.4, 0.56];
        var W = 0, H = 0, heroRect = null, cells = [], pulses = [];
        var mouse = null, T = 0.25, t = 0, last = 0, lastDraw = 0;
        var color = '#f59e0b', running = false, visible = true, rafId = 0, resizeTimer = 0;

        function readColor() { color = getComputedStyle(root).getPropertyValue('--accent').trim() || color; }
        readColor();
        document.addEventListener('themechange', function () { readColor(); if (!running) draw(); });

        function syncRect() { heroRect = hero.getBoundingClientRect(); }

        function build() {
            syncRect();
            var dpr = Math.min(devicePixelRatio || 1, 1.5);
            W = heroRect.width; H = heroRect.height;
            canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            // Keep spins faint wherever text sits, so the copy stays readable.
            var boxes = $$('.avatar-flip, h1, .role, .lede, .hero-actions, .contact, .chip', hero).map(function (el) {
                var b = el.getBoundingClientRect();
                return { l: b.left - heroRect.left, r: b.right - heroRect.left, t: b.top - heroRect.top, b: b.bottom - heroRect.top };
            });
            var FADE = 68;
            cells = [];
            for (var y = GAP / 2; y < H; y += GAP) {
                for (var x = GAP / 2; x < W; x += GAP) {
                    var d = Infinity;
                    for (var i = 0; i < boxes.length; i++) {
                        var bx = boxes[i];
                        var dx = Math.max(bx.l - x, 0, x - bx.r), dy = Math.max(bx.t - y, 0, y - bx.b);
                        var dist = Math.hypot(dx, dy);
                        if (dist < d) d = dist;
                    }
                    var m = Math.min(d / FADE, 1);
                    cells.push({ x: x, y: y, a: Math.random() * 6.283, ph: Math.random() * 6.283, m: 0.06 + 0.94 * m * m });
                }
            }
        }

        function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

        function draw() {
            ctx.clearRect(0, 0, W, H);
            ctx.strokeStyle = color;
            var order = Math.max(0, 1 - T / 0.5);
            var wobble = T * T * 2.4 + T * 0.4;
            var idle = t * 0.25 - 1.5708;
            var speed = 1 + T * 2.5;
            var disorder = Math.max(0, T - 0.5) * 6.283;
            var step = 0.06 + 0.14 * order;
            var alignScale = 0.35 + 0.65 * order;
            var baseAlpha = 0.14 + 0.08 * (1 - order);
            var tickStep = Math.floor(t * 1.5);

            for (var i = 0; i < pulses.length; i++) pulses[i].r = (t - pulses[i].t0) * 520;
            if (pulses.length) {
                var maxR = Math.max(W, H) * 1.2;
                pulses = pulses.filter(function (p) { return p.r < maxR; });
            }

            // Batch segments into 4 alpha buckets (4 stroke calls total instead of 1,000+).
            var buckets = [[], [], [], []];
            for (var k = 0; k < cells.length; k++) {
                var c = cells[k];
                var base = mouse ? Math.atan2(mouse.y - c.y, mouse.x - c.x) : idle + c.x * 0.004;
                var target = base + Math.sin(t * speed + c.ph * 5) * 3.1416 * wobble;
                if (disorder > 0) target += Math.sin(c.ph * 97 + tickStep) * disorder;
                for (var p = 0; p < pulses.length; p++) {
                    var d = Math.hypot(c.x - pulses[p].x, c.y - pulses[p].y) - pulses[p].r;
                    if (Math.abs(d) < 60) target += Math.cos(d * 0.02618) * 2.827;
                }
                c.a += wrap(target - c.a) * step;
                var align = Math.cos(wrap(c.a - base)) * 0.5 + 0.5;
                var alpha = (baseAlpha + 0.46 * align * alignScale) * c.m;
                var bi = alpha < 0.18 ? 0 : alpha < 0.32 ? 1 : alpha < 0.48 ? 2 : 3;
                var dx = Math.cos(c.a) * HALF, dy = Math.sin(c.a) * HALF;
                buckets[bi].push(c.x - dx, c.y - dy, c.x + dx, c.y + dy);
            }

            for (var b = 0; b < 4; b++) {
                var segs = buckets[b];
                if (!segs.length) continue;
                ctx.globalAlpha = ALPHAS[b];
                ctx.beginPath();
                for (var j = 0; j < segs.length; j += 4) {
                    ctx.moveTo(segs[j], segs[j + 1]);
                    ctx.lineTo(segs[j + 2], segs[j + 3]);
                }
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
        }

        function frame(now) {
            if (!running) return;
            rafId = requestAnimationFrame(frame);
            if (now - lastDraw < FRAME_MS) return;
            t += Math.min((now - last) / 1000, 0.08);
            last = now;
            lastDraw = now;
            draw();
        }
        function start() {
            if (running || reduceMotion || !visible || document.hidden) return;
            running = true;
            last = performance.now();
            lastDraw = 0;
            rafId = requestAnimationFrame(frame);
        }
        function stop() {
            running = false;
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
            }
        }

        function setT(v) { T = Math.max(0, Math.min(1, v)); if (!running) draw(); }
        function local(e) {
            if (!heroRect) syncRect();
            return { x: e.clientX - heroRect.left, y: e.clientY - heroRect.top };
        }
        hero.addEventListener('pointerenter', syncRect, { passive: true });
        hero.addEventListener('pointermove', function (e) { mouse = local(e); if (!running) draw(); }, { passive: true });
        hero.addEventListener('pointerleave', function () { mouse = null; });
        hero.addEventListener('pointerdown', function (e) {
            if (e.target.closest('a, button, input, label')) return;
            syncRect();
            kick(local(e));
        });
        function kick(pt) { pulses.push({ x: pt.x, y: pt.y, t0: t, r: 0 }); if (!running) { t += 0.4; draw(); } }

        addEventListener('scroll', function () { heroRect = null; }, { passive: true });
        addEventListener('resize', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () { build(); if (!running) draw(); }, 150);
        }, { passive: true });
        addEventListener('load', function () { build(); if (!running) draw(); });
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) { stop(); rotCtrl.pause(); } else if (visible) { start(); rotCtrl.resume(); }
        });
        if (motionQuery.addEventListener) {
            motionQuery.addEventListener('change', function (e) {
                reduceMotion = e.matches;
                if (reduceMotion) { stop(); rotCtrl.pause(); draw(); } else { start(); rotCtrl.resume(); }
            });
        }
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (es) {
                visible = es[es.length - 1].isIntersecting;
                if (visible) { start(); rotCtrl.resume(); } else { stop(); rotCtrl.pause(); }
            }, { threshold: 0 }).observe(hero);
        }

        build(); draw(); start();

        return {
            setT: setT,
            getT: function () { return T; },
            kickAt: function (x, y) { kick({ x: x, y: y }); },
            size: function () { return { w: W, h: H }; }
        };
    })();

    var avatarEl = $('#avatar');
    if (avatarEl) {
        avatarEl.addEventListener('click', function () {
            this.classList.toggle('is-flipped');
            var a = this.getBoundingClientRect(), h = $('#about').getBoundingClientRect();
            field.kickAt(a.left - h.left + a.width / 2, a.top - h.top + a.height / 2);
        });
    }

    /* ---------- konami: heat the lattice, then let it cool ---------- */
    (function () {
        var seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
        var pos = 0, cooling = 0;
        document.addEventListener('keydown', function (e) {
            var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
            pos = key === seq[pos] ? pos + 1 : (key === seq[0] ? 1 : 0);
            if (pos < seq.length) return;
            pos = 0;
            scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
            var start = field.getT();
            field.setT(1);
            toast('Quench! Cooling back down…');
            clearInterval(cooling);
            setTimeout(function () {
                cooling = setInterval(function () {
                    var next = field.getT() - 0.02;
                    if (next <= start) { field.setT(start); clearInterval(cooling); } else { field.setT(next); }
                }, 50);
            }, 1500);
        });
    })();

    /* ---------- project filters ---------- */
    (function () {
        var buttons = $$('.filter');
        var cards = $$('.card[data-tags]');
        var count = $('#count');
        var moreHead = $('.sub-head');
        var moreCards = $$('.grid.more .card');
        function apply(tag) {
            var shown = 0;
            cards.forEach(function (c) {
                var ok = tag === 'all' || c.dataset.tags.split(' ').indexOf(tag) !== -1;
                c.hidden = !ok;
                if (ok) { shown++; c.classList.add('in'); }
            });
            buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === tag)); });
            moreHead.hidden = !moreCards.some(function (c) { return !c.hidden; });
            count.textContent = tag === 'all' ? '' : 'Showing ' + shown + ' of ' + cards.length + ' projects';
        }
        buttons.forEach(function (b) { b.addEventListener('click', function () { apply(b.dataset.filter); }); });
    })();

    /* ---------- citations: version tabs + copy ---------- */
    $$('.cite').forEach(function (box) {
        var tabs = $$('.cite-tabs button', box);
        var panes = $$('.cite-box', box);
        tabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t === tab)); });
                panes.forEach(function (p) { p.hidden = p.dataset.citeBox !== tab.dataset.cite; });
            });
        });
        $$('[data-copy]', box).forEach(function (btn) {
            btn.addEventListener('click', function () {
                copyText($('pre', btn.parentNode).textContent, 'Citation copied');
            });
        });
    });

    /* ---------- Tupper's formula mini demo ---------- */
    (function () {
        var canvas = $('#tupper'), input = $('#tupper-in'), kOut = $('#tupper-k');
        if (!canvas || typeof BigInt === 'undefined') return;
        var ctx = canvas.getContext('2d');
        var W = 106, H = 17, N = 0n, shown = W, raf = 0;
        var scratch = document.createElement('canvas');
        scratch.width = W; scratch.height = H;
        var sctx = scratch.getContext('2d', { willReadFrequently: true });

        // Bitmap -> N. Tupper's k is 17 * N; pixel (x, j) is bit 17x + j of N.
        function encode(text) {
            sctx.clearRect(0, 0, W, H);
            sctx.font = 'bold 14px ui-sans-serif, Arial, sans-serif';
            sctx.textAlign = 'center';
            sctx.textBaseline = 'middle';
            sctx.fillStyle = '#000';
            sctx.fillText(text, W / 2, H / 2 + 1, W - 2);
            var px = sctx.getImageData(0, 0, W, H).data, n = 0n;
            for (var x = 0; x < W; x++) {
                for (var row = 0; row < H; row++) {
                    if (px[(row * W + x) * 4 + 3] > 110) n |= 1n << BigInt(17 * x + (H - 1 - row));
                }
            }
            return n;
        }

        // N -> pixels, using exactly the formula: 1/2 < floor(mod(floor(y/17) * 2^(-17x - mod(y,17)), 2)).
        function draw() {
            var accent = getComputedStyle(root).getPropertyValue('--accent').trim() || '#f59e0b';
            ctx.clearRect(0, 0, W, H);
            ctx.fillStyle = accent;
            for (var x = 0; x < shown; x++) {
                for (var j = 0; j < H; j++) {
                    if ((N >> BigInt(17 * x + j)) & 1n) ctx.fillRect(x, H - 1 - j, 1, 1);
                }
            }
        }

        function update() {
            N = encode(input.value || ' ');
            var k = (N * 17n).toString();
            kOut.textContent = k === '0' ? '0' : k.slice(0, 18) + '… (' + k.length + ' digits)';
            cancelAnimationFrame(raf);
            if (reduceMotion) { shown = W; draw(); return; }
            shown = 0;
            (function sweep() { shown = Math.min(W, shown + 4); draw(); if (shown < W) raf = requestAnimationFrame(sweep); })();
        }
        var initialized = false;
        function initTupper() {
            if (initialized) return;
            initialized = true;
            input.addEventListener('input', update);
            document.addEventListener('themechange', draw);
            update();
        }
        if ('IntersectionObserver' in window) {
            var tupperObs = new IntersectionObserver(function (entries) {
                if (entries.some(function (en) { return en.isIntersecting; })) {
                    tupperObs.disconnect();
                    initTupper();
                }
            }, { rootMargin: '200px' });
            tupperObs.observe(canvas);
        } else {
            initTupper();
        }
    })();

    /* ---------- live GitHub activity (lazy-loaded + 15-minute sessionStorage cache) ---------- */
    (function () {
        var section = $('#activity');
        var body = $('#activity-body');
        var status = $('#activity-status');
        var loaded = false;
        var colors = {
            Python: '#3572A5', JavaScript: '#f1e05a', HTML: '#e34c26', CSS: '#7b5ea7', TeX: '#3D6117',
            'Jupyter Notebook': '#DA5B0B', MATLAB: '#e16737', Shell: '#89e051', TypeScript: '#3178c6',
            C: '#8b949e', 'C++': '#f34b7d', Batchfile: '#C1F12E', PowerShell: '#5391FE', Lean: '#6366f1'
        };
        var fallback = ['#f6ad55', '#63b3ed', '#68d391', '#f687b3', '#b794f4', '#fc8181'];

        function getJSON(url, key) {
            try {
                var hit = JSON.parse(sessionStorage.getItem(key) || 'null');
                if (hit && Date.now() - hit.at < CACHE_TTL_MS) return Promise.resolve(hit.data);
            } catch (e) {}
            return fetch(url, { headers: { Accept: 'application/vnd.github+json' } }).then(function (r) {
                if (!r.ok) throw new Error(r.status);
                return r.json();
            }).then(function (data) {
                try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data: data })); } catch (e) {}
                return data;
            });
        }

        function countUp(el, to) {
            if (reduceMotion || to === 0) { el.textContent = to; return; }
            var t0 = performance.now();
            (function step(now) {
                var p = Math.min((now - t0) / 900, 1);
                el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
                if (p < 1) requestAnimationFrame(step);
            })(t0);
        }

        function ago(iso) {
            var d = Math.floor((Date.now() - new Date(iso)) / 864e5);
            if (d < 1) return 'today';
            if (d < 31) return d + (d === 1 ? ' day ago' : ' days ago');
            var m = Math.floor(d / 30);
            return m < 12 ? m + (m === 1 ? ' month ago' : ' months ago') : Math.floor(m / 12) + ' yr ago';
        }

        function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

        function loadActivity() {
            if (loaded) return;
            loaded = true;
            Promise.all([
                getJSON('https://api.github.com/users/' + GH_USER, 'gh-user'),
                getJSON('https://api.github.com/users/' + GH_USER + '/repos?per_page=100&sort=pushed', 'gh-repos')
            ]).then(function (res) {
                var user = res[0];
                // Skip forks and the profile-README repo, which is not a project.
                var repos = res[1].filter(function (r) { return !r.fork && r.name !== GH_USER; });

                var stars = repos.reduce(function (n, r) { return n + r.stargazers_count; }, 0);
                body.hidden = false;
                status.hidden = true;
                countUp($('[data-stat="repos"]'), user.public_repos);
                countUp($('[data-stat="stars"]'), stars);
                countUp($('[data-stat="followers"]'), user.followers);

                var langs = {};
                repos.forEach(function (r) { if (r.language) langs[r.language] = (langs[r.language] || 0) + 1; });
                var names = Object.keys(langs).sort(function (a, b) { return langs[b] - langs[a]; });
                var bar = $('#langbar'), legend = $('#legend');
                names.forEach(function (n, i) {
                    var c = colors[n] || fallback[i % fallback.length];
                    bar.insertAdjacentHTML('beforeend', '<i style="flex-grow:' + langs[n] + ';background:' + c + '" title="' + esc(n) + '"></i>');
                    legend.insertAdjacentHTML('beforeend', '<span style="--c:' + c + '">' + esc(n) + ' (' + langs[n] + ')</span>');
                });

                var recent = $('#recent');
                repos.slice(0, 5).forEach(function (r) {
                    recent.insertAdjacentHTML('beforeend',
                        '<li><a href="' + esc(r.html_url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.name) +
                        '</a><time datetime="' + esc(r.pushed_at) + '">' + ago(r.pushed_at) + '</time></li>');
                });

                // Star counts on the project cards.
                var byName = {};
                repos.forEach(function (r) { byName[r.name] = r; });
                $$('.card[data-repo]').forEach(function (card) {
                    var r = byName[card.dataset.repo];
                    if (r && r.stargazers_count > 0 && !$('.stars', card)) {
                        $('.tags', card).insertAdjacentHTML('beforeend',
                            '<span class="stars" title="GitHub stars">\u2605 ' + r.stargazers_count + '</span>');
                    }
                });
            }).catch(function () {
                status.innerHTML = 'Could not load live stats right now (GitHub API rate limit or offline). ' +
                    '<a href="https://github.com/' + GH_USER + '" target="_blank" rel="noopener noreferrer">See my GitHub profile</a>.';
            });
        }

        if (section && 'IntersectionObserver' in window) {
            var activityObserver = new IntersectionObserver(function (entries) {
                if (entries.some(function (en) { return en.isIntersecting; })) {
                    activityObserver.disconnect();
                    loadActivity();
                }
            }, { rootMargin: '250px' });
            activityObserver.observe(section);
        } else {
            loadActivity();
        }
    })();
})();
