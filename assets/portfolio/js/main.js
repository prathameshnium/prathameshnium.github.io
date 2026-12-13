// Shared site chrome + behavior for all pages.
// The header and footer are injected from the templates below so they only
// have to be maintained in one place. Pages provide empty placeholders:
//   <header id="site-header" class="..."></header>
//   <footer id="site-footer" class="..."></footer>
(function () {
    'use strict';

    // Captured now: document.currentScript is null once we're inside a callback.
    const thisScript = document.currentScript;

    // Pages live either at the site root (index.html, 404.html) or in /pages/.
    const PORTFOLIO_BASE = 'https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/';
    const P = PORTFOLIO_BASE + 'pages/';       // prefix for Academic Portfolio subpages
    const R = PORTFOLIO_BASE;                  // prefix for Academic Portfolio root files
    const H = '';                              // home-page section anchors stay on root

    const dropdownLink = 'nav-dropdown-link';
    const profileLink = 'flex items-center p-2 text-sm text-light-slate hover:bg-slate/20 hover:text-accent-orange rounded-md';

    const headerHTML = `
        <a href="#main-content" class="skip-link">Skip to content</a>
        <div class="container mx-auto px-6 py-4 flex justify-between items-center gap-3">
            <a href="index.html" class="site-brand font-bold text-white font-serif whitespace-nowrap">Prathamesh Deshmukh</a>
            <nav class="hidden md:flex items-center header-nav" aria-label="Main navigation">
                <a href="index.html" class="nav-link whitespace-nowrap">Home</a>
                <a href="${P}research.html" class="nav-link whitespace-nowrap">Research</a>
                <div id="projects-container" class="relative nav-dropdown">
                    <button id="projects-button" type="button" class="nav-link nav-dropdown-btn flex items-center whitespace-nowrap" aria-haspopup="true" aria-expanded="false" aria-controls="projects-menu">
                        Projects <i class="fas fa-chevron-down text-xs ml-2" aria-hidden="true"></i>
                    </button>
                    <div id="projects-menu" class="hidden dropdown-menu nav-dropdown-menu border border-gray-700 rounded-md shadow-lg py-2 w-64 z-50">
                        <div class="nav-dropdown-label">Hardware &amp; Lab</div>
                        <a href="${P}hardware-development.html" class="${dropdownLink}">Hardware &amp; Instrumentation</a>
                        <a href="${P}Sudip_Mukherjee_Materials_Physics_Lab.html" class="${dropdownLink}">Materials Physics Lab</a>
                        <div class="nav-dropdown-divider" role="separator"></div>
                        <div class="nav-dropdown-label">Software &amp; Code</div>
                        <a href="projects.html" class="${dropdownLink}">Interactive Projects</a>
                        <a href="${P}computational-works.html" class="${dropdownLink}">Computational Works</a>
                        <a href="${P}project-pica.html" class="${dropdownLink}">Project PICA</a>
                        <a href="${P}Project_Kusanagi-AI.html" class="${dropdownLink}">Kusanagi-AI</a>
                        <a href="${P}Project_TupperTransformer.html" class="${dropdownLink}">TupperTransformer</a>
                    </div>
                </div>
                <a href="${P}cv.html" class="nav-link whitespace-nowrap">CV</a>
                <div id="more-container" class="relative nav-dropdown">
                    <button id="more-button" type="button" class="nav-link nav-dropdown-btn flex items-center whitespace-nowrap" aria-haspopup="true" aria-expanded="false" aria-controls="more-menu">
                        More <i class="fas fa-chevron-down text-xs ml-2" aria-hidden="true"></i>
                    </button>
                    <div id="more-menu" class="hidden dropdown-menu nav-dropdown-menu nav-dropdown-menu--right border border-gray-700 rounded-md shadow-lg py-2 w-56 z-50">
                        <div class="nav-dropdown-label">Explore</div>
                        <a href="${P}presentations.html" class="${dropdownLink}">Presentations</a>
                        <a href="${H}#about" class="${dropdownLink}">Biography</a>
                        <a href="${H}#skills" class="${dropdownLink}">Skills Overview</a>
                        <a href="${P}blog.html" class="${dropdownLink}">Blog</a>
                        <a href="${P}gallery.html" class="${dropdownLink}">Gallery</a>
                        <a href="${P}resources.html" class="${dropdownLink}">Resources</a>
                        <div class="nav-dropdown-divider" role="separator"></div>
                        <div class="nav-dropdown-label">Connect</div>
                        <a href="${H}#contact" class="${dropdownLink}"><i class="fas fa-envelope w-6 mr-2 text-accent-orange" aria-hidden="true"></i>Email / Contact</a>
                        <a href="https://scholar.google.com/citations?user=DJgzI30AAAAJ&hl=en&oi=ao" target="_blank" rel="noopener noreferrer" class="${dropdownLink}"><i class="fas fa-graduation-cap w-6 mr-2 text-accent-orange" aria-hidden="true"></i>Google Scholar</a>
                        <a href="https://github.com/prathameshnium" target="_blank" rel="noopener noreferrer" class="${dropdownLink}"><i class="fab fa-github w-6 mr-2 text-accent-orange" aria-hidden="true"></i>GitHub</a>
                        <a href="https://www.linkedin.com/in/prathamesh-k-deshmukh" target="_blank" rel="noopener noreferrer" class="${dropdownLink}"><i class="fab fa-linkedin w-6 mr-2 text-accent-orange" aria-hidden="true"></i>LinkedIn</a>
                        <a href="https://x.com/prathameshnium" target="_blank" rel="noopener noreferrer" class="${dropdownLink}"><i class="fab fa-x-twitter w-6 mr-2 text-accent-orange" aria-hidden="true"></i>X (Twitter)</a>
                    </div>
                </div>
                <!-- AI / LLM / Agent Context Copy Button (copies llms.txt plain-text Markdown summary) -->
                <button type="button" class="llm-copy-btn" data-copy-llm data-llm-source="${R}llms.txt" aria-label="Copy profile info as llms.txt for AI assistants, LLMs, and agents" title="Copy plain-text profile info (llms.txt) to paste into AI assistants, LLMs, or agents">
                    <i class="fas fa-copy" aria-hidden="true"></i>
                    <span class="llm-copy-label-full">Copy Info for AI</span>
                    <span class="llm-copy-label-short">llms.txt</span>
                </button>
                <form action="${P}search.html" method="GET" class="relative group">
                    <input type="search" name="q" placeholder="Search..." aria-label="Search site" class="header-search-input bg-card-bg border border-gray-700 rounded-lg py-1 px-3 text-sm text-light-slate focus:outline-none focus:border-accent-orange transition-all duration-300">
                    <button type="submit" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate group-focus-within:text-accent-orange transition-colors" aria-label="Submit search">
                        <i class="fas fa-search" aria-hidden="true"></i>
                    </button>
                </form>
            </nav>
            <div class="flex items-center gap-3 md:hidden">
                <!-- AI / LLM / Agent Context Copy Button (copies llms.txt) -->
                <button type="button" class="llm-copy-btn llm-copy-btn--compact" data-copy-llm data-llm-source="${R}llms.txt" aria-label="Copy profile info as llms.txt for AI assistants, LLMs, and agents" title="Copy plain-text profile info (llms.txt) to paste into AI assistants, LLMs, or agents">
                    <i class="fas fa-copy" aria-hidden="true"></i>
                    <span>llms.txt</span>
                </button>
                <button id="mobile-menu-button" type="button" class="text-white text-2xl" aria-label="Open menu" aria-controls="mobile-menu" aria-expanded="false">
                    <i class="fas fa-bars" aria-hidden="true"></i>
                </button>
            </div>
        </div>
        <div id="mobile-menu" class="hidden md:hidden px-6 pb-4">
            <div class="my-2">
                <a href="index.html" class="block w-full text-left py-2 px-4 rounded-lg bg-accent-orange/10 border border-accent-orange text-accent-orange font-semibold">Home</a>
            </div>
            <div class="my-2">
                <a href="${P}research.html" class="block w-full text-left py-2 px-4 rounded-lg bg-accent-orange/10 border border-accent-orange text-accent-orange font-semibold">Research &amp; Publications</a>
            </div>
            <div class="my-2">
                <a href="${P}cv.html" class="block w-full text-left py-2 px-4 rounded-lg bg-accent-orange/10 border border-accent-orange text-accent-orange font-semibold">CV / R&eacute;sum&eacute;</a>
            </div>
            <div class="my-2">
                <button type="button" class="mobile-accordion-button w-full text-left py-2 px-4 rounded-lg bg-accent-orange/10 border border-accent-orange text-accent-orange font-semibold flex justify-between items-center" aria-haspopup="true" aria-expanded="false" aria-controls="mobile-projects-menu">
                    <span>Projects &amp; Lab</span>
                    <i class="fas fa-chevron-down text-xs" aria-hidden="true"></i>
                </button>
                <div id="mobile-projects-menu" class="hidden pl-4 mt-2">
                    <a href="${P}hardware-development.html" class="block py-2 nav-link">Hardware &amp; Instrumentation</a>
                    <a href="${P}Sudip_Mukherjee_Materials_Physics_Lab.html" class="block py-2 nav-link">Materials Physics Lab</a>
                    <a href="projects.html" class="block py-2 nav-link">Interactive Projects</a>
                    <a href="${P}computational-works.html" class="block py-2 nav-link">Computational Works</a>
                    <a href="${P}project-pica.html" class="block py-2 nav-link">Project PICA</a>
                    <a href="${P}Project_Kusanagi-AI.html" class="block py-2 nav-link">Kusanagi-AI</a>
                    <a href="${P}Project_TupperTransformer.html" class="block py-2 nav-link">TupperTransformer</a>
                </div>
            </div>
            <div class="my-2">
                <button type="button" class="mobile-accordion-button w-full text-left py-2 px-4 rounded-lg bg-accent-orange/10 border border-accent-orange text-accent-orange font-semibold flex justify-between items-center" aria-haspopup="true" aria-expanded="false" aria-controls="mobile-more-menu">
                    <span>More &amp; Connect</span>
                    <i class="fas fa-chevron-down text-xs" aria-hidden="true"></i>
                </button>
                <div id="mobile-more-menu" class="hidden pl-4 mt-2">
                    <a href="${P}presentations.html" class="block py-2 nav-link">Presentations</a>
                    <a href="${H}#skills" class="block py-2 nav-link">Skills Overview</a>
                    <a href="${P}blog.html" class="block py-2 nav-link">Blog</a>
                    <a href="${P}gallery.html" class="block py-2 nav-link">Gallery</a>
                    <a href="${P}resources.html" class="block py-2 nav-link">Resources</a>
                    <a href="${H}#contact" class="block py-2 nav-link">Email / Contact</a>
                    <a href="https://scholar.google.com/citations?user=DJgzI30AAAAJ&hl=en&oi=ao" target="_blank" rel="noopener noreferrer" class="block py-2 nav-link">Google Scholar</a>
                    <a href="https://github.com/prathameshnium" target="_blank" rel="noopener noreferrer" class="block py-2 nav-link">GitHub</a>
                    <a href="https://www.linkedin.com/in/prathamesh-k-deshmukh" target="_blank" rel="noopener noreferrer" class="block py-2 nav-link">LinkedIn</a>
                    <a href="https://x.com/prathameshnium" target="_blank" rel="noopener noreferrer" class="block py-2 nav-link">X (Twitter)</a>
                </div>
            </div>
            <a href="${P}search.html" class="block py-2 nav-link"><i class="fas fa-search mr-2" aria-hidden="true"></i>Search</a>
        </div>`;

    const footerHTML = `
        <div class="container mx-auto px-6 text-center text-slate">
            <div class="flex justify-center items-center flex-wrap gap-6 mb-6">
                <a href="${H}#contact" class="social-icon text-2xl" aria-label="Email"><i class="fas fa-envelope" aria-hidden="true"></i></a>
                <a href="https://scholar.google.com/citations?user=DJgzI30AAAAJ&hl=en&oi=ao" target="_blank" rel="noopener noreferrer" class="social-icon text-2xl" aria-label="Google Scholar"><i class="fas fa-graduation-cap" aria-hidden="true"></i></a>
                <a href="https://www.linkedin.com/in/prathamesh-k-deshmukh" target="_blank" rel="noopener noreferrer" class="social-icon text-2xl" aria-label="LinkedIn"><i class="fab fa-linkedin" aria-hidden="true"></i></a>
                <a href="https://github.com/prathameshnium" target="_blank" rel="noopener noreferrer" class="social-icon text-2xl" aria-label="GitHub"><i class="fab fa-github" aria-hidden="true"></i></a>
                <a href="https://x.com/prathameshnium" target="_blank" rel="noopener noreferrer" class="social-icon text-2xl" aria-label="X (formerly Twitter)"><i class="fab fa-x-twitter" aria-hidden="true"></i></a>
                <a href="https://bsky.app/profile/prathameshnium.bsky.social" target="_blank" rel="noopener noreferrer" class="social-icon text-2xl" aria-label="BlueSky"><i class="fab fa-bluesky" aria-hidden="true"></i></a>
                <a href="https://fediscience.org/@prathamesh" target="_blank" rel="noopener noreferrer" class="social-icon text-2xl" aria-label="Mastodon"><i class="fab fa-mastodon" aria-hidden="true"></i></a>
                <div class="relative" id="footer-more-links-container">
                    <button id="footer-more-links-button" type="button" class="social-icon text-2xl" aria-label="More social and academic links" aria-haspopup="true" aria-expanded="false" aria-controls="footer-more-links-menu">
                        <i class="fas fa-ellipsis-h" aria-hidden="true"></i>
                    </button>
                    <div id="footer-more-links-menu" class="absolute hidden dropdown-menu border border-gray-700 rounded-md shadow-lg p-2 w-max bottom-full mb-2 left-1/2 -translate-x-1/2 z-50">
                        <a href="https://www.researchgate.net/profile/Prathamesh-Deshmukh-6" target="_blank" rel="noopener noreferrer" class="${profileLink}"><i class="fab fa-researchgate w-6 mr-2" aria-hidden="true"></i> ResearchGate</a>
                        <a href="https://gitlab.com/prathameshnium" target="_blank" rel="noopener noreferrer" class="${profileLink}"><i class="fab fa-gitlab w-6 mr-2" aria-hidden="true"></i> GitLab</a>
                        <a href="https://orcid.org/0009-0008-3278-0837" target="_blank" rel="noopener noreferrer" class="${profileLink}"><i class="fab fa-orcid w-6 mr-2" aria-hidden="true"></i> ORCID</a>
                        <a href="https://www.scopus.com/authid/detail.uri?authorId=59544780300" target="_blank" rel="noopener noreferrer" class="${profileLink}"><i class="fas fa-file-alt w-6 mr-2" aria-hidden="true"></i> Scopus</a>
                        <a href="https://openalex.org/authors/A5107399061" target="_blank" rel="noopener noreferrer" class="${profileLink}"><i class="fas fa-database w-6 mr-2" aria-hidden="true"></i> OpenAlex</a>
                        <a href="https://www.semanticscholar.org/author/2320058321" target="_blank" rel="noopener noreferrer" class="${profileLink}"><i class="fas fa-book-open w-6 mr-2" aria-hidden="true"></i> Semantic Scholar</a>
                        <a href="https://csr.academia.edu/PrathameshDeshmukh" target="_blank" rel="noopener noreferrer" class="${profileLink}"><i class="fas fa-book-open w-6 mr-2" aria-hidden="true"></i> Academia</a>
                        <a href="https://www.webofscience.com/wos/author/record/OFN-9289-2025" target="_blank" rel="noopener noreferrer" class="${profileLink}"><i class="fas fa-flask w-6 mr-2" aria-hidden="true"></i> Web of Science</a>
                        <a href="https://sciprofiles.com/profile/prathamesh-Deshmukh" target="_blank" rel="noopener noreferrer" class="${profileLink}"><i class="fas fa-atom w-6 mr-2" aria-hidden="true"></i> SciProfiles</a>
                    </div>
                </div>
            </div>
            <div class="mb-6 flex justify-center items-center flex-wrap gap-4 text-sm">
                <a href="${P}sitemap.html" class="hover:text-accent-orange transition-colors">Sitemap &amp; Link Directory</a>
                <span aria-hidden="true" class="text-slate">&middot;</span>
                <span class="text-slate">For AI / LLMs / Agents:</span>
                <a href="${R}llms.txt" target="_blank" rel="noopener noreferrer" class="hover:text-accent-orange transition-colors" title="Concise plain-text profile for AI assistants and agents">llms.txt</a>
                <span aria-hidden="true" class="text-slate">&middot;</span>
                <a href="${R}llms-full.txt" target="_blank" rel="noopener noreferrer" class="hover:text-accent-orange transition-colors" title="Full publication abstracts and citations for AI assistants and agents">llms-full.txt</a>
            </div>
            <p><a href="https://github.com/prathameshnium/Prathamesh_Deshmukh_Academic_Portfolio/blob/main/LICENSE" target="_blank" rel="noopener noreferrer" class="hover:text-accent-orange transition-colors">&copy; 2026 Prathamesh Keshao Deshmukh. All Rights Reserved.</a></p>
        </div>`;

    // Shared clipboard writer with non-HTTPS fallback
    function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text);
        }
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
        return Promise.resolve();
    }

    // Top-bar Copy llms.txt button (cached after first fetch)
    let llmTextPromise = null;
    function getLlmText() {
        if (!llmTextPromise) {
            llmTextPromise = fetch(`${R}llms.txt`)
                .then(res => {
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    return res.text();
                })
                .catch(err => {
                    llmTextPromise = null;
                    throw err;
                });
        }
        return llmTextPromise;
    }

    function setupLlmCopyButtons() {
        document.querySelectorAll('[data-copy-llm]').forEach(button => {
            const originalHtml = button.innerHTML;
            const originalLabel = button.getAttribute('aria-label') || 'Copy llms.txt';
            let resetTimer;

            button.addEventListener('click', () => {
                clearTimeout(resetTimer);
                getLlmText()
                    .then(text => copyText(text))
                    .then(() => {
                        button.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i><span>Copied!</span>';
                        button.classList.add('copied');
                        button.setAttribute('aria-label', 'llms.txt copied to clipboard');
                        resetTimer = setTimeout(() => {
                            button.innerHTML = originalHtml;
                            button.classList.remove('copied');
                            button.setAttribute('aria-label', originalLabel);
                        }, 2000);
                    })
                    .catch(() => {
                        // Graceful fallback (e.g., local file:// CORS block): open llms.txt directly.
                        window.open(`${R}llms.txt`, '_blank', 'noopener,noreferrer');
                    });
            });
        });
    }

    // Fallback images without inline onerror handlers (CSP-friendly):
    // <img src="..." data-fallback-src="...">
    function setupImageFallbacks() {
        document.querySelectorAll('img[data-fallback-src]').forEach(img => {
            const useFallback = () => {
                const fallback = img.dataset.fallbackSrc;
                img.removeAttribute('data-fallback-src');
                if (fallback) img.src = fallback;
            };
            if (img.complete && img.naturalWidth === 0) {
                useFallback();
            } else {
                img.addEventListener('error', useFallback, { once: true });
            }
        });
    }

    // Mutually exclusive dropdown manager (hover + click + Escape) so two menus
    // can never stay open and overlap at the same time.
    const registeredDropdowns = [];
    function closeAllDropdowns(exceptMenu) {
        registeredDropdowns.forEach(entry => {
            if (entry.menu !== exceptMenu) {
                entry.closeImmediate();
            }
        });
    }

    function setupDropdown(containerId, buttonId, menuId) {
        const container = document.getElementById(containerId);
        const button = document.getElementById(buttonId);
        const menu = document.getElementById(menuId);
        if (!container || !button || !menu) {
            return;
        }

        let menuTimeout;

        const closeImmediate = () => {
            clearTimeout(menuTimeout);
            menu.classList.add('hidden');
            button.setAttribute('aria-expanded', 'false');
        };

        const showMenu = () => {
            clearTimeout(menuTimeout);
            closeAllDropdowns(menu);
            menu.classList.remove('hidden');
            button.setAttribute('aria-expanded', 'true');
        };

        const hideMenu = (immediate = false) => {
            if (immediate) {
                closeImmediate();
            } else {
                clearTimeout(menuTimeout);
                menuTimeout = setTimeout(closeImmediate, 150);
            }
        };

        registeredDropdowns.push({ menu, closeImmediate });

        container.addEventListener('mouseenter', showMenu);
        container.addEventListener('mouseleave', () => hideMenu());

        button.addEventListener('click', (event) => {
            event.stopPropagation();
            if (menu.classList.contains('hidden')) {
                showMenu();
            } else {
                hideMenu(true);
            }
        });

        document.addEventListener('click', (event) => {
            if (!container.contains(event.target)) {
                hideMenu(true);
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !menu.classList.contains('hidden')) {
                hideMenu(true);
                button.focus();
            }
        });
    }

    // Hamburger toggle for the mobile menu
    function setupMobileMenu() {
        const button = document.getElementById('mobile-menu-button');
        const menu = document.getElementById('mobile-menu');
        if (!button || !menu) return;

        button.addEventListener('click', () => {
            const isHidden = menu.classList.toggle('hidden');
            button.setAttribute('aria-expanded', String(!isHidden));
            const icon = button.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-bars', isHidden);
                icon.classList.toggle('fa-xmark', !isHidden);
            }
        });
    }

    // Mark the current page in the navigation for accessibility
    function markActiveNav() {
        const currentPath = window.location.pathname.replace(/\/$/, '/index.html');
        document.querySelectorAll('header nav a[href]').forEach(link => {
            const href = link.getAttribute('href');
            if (!href || href.startsWith('#') || href.startsWith('http') || href.includes('#')) return;
            try {
                const resolved = new URL(href, window.location.href).pathname;
                if (resolved === currentPath) {
                    link.setAttribute('aria-current', 'page');
                    link.classList.add('active');
                    const parentDropdown = link.closest('.nav-dropdown');
                    if (parentDropdown) {
                        const trigger = parentDropdown.querySelector('.nav-dropdown-btn');
                        if (trigger) trigger.classList.add('active');
                    }
                }
            } catch (_) { /* ignore */ }
        });
    }

    // Scroll effects: header elevation + active section link on home page.
    // Section offsets are cached and updated on resize to avoid layout thrashing on scroll.
    function setupScrollEffects() {
        const pageHeader = document.querySelector('header');
        const sections = Array.from(document.querySelectorAll('main section[id]'));
        const navLinks = Array.from(document.querySelectorAll('header nav a[href^="#"], header nav a[href*="index.html#"]'));
        const highlightNav = sections.length > 0 && navLinks.length > 0;
        if (!pageHeader && !highlightNav) return;

        let sectionOffsets = [];
        const measure = () => {
            if (!highlightNav) return;
            sectionOffsets = sections.map(section => ({
                id: section.getAttribute('id'),
                top: section.offsetTop - 80
            }));
        };

        const update = () => {
            const y = window.scrollY;
            if (pageHeader) {
                pageHeader.classList.toggle('scrolled', y > 50);
            }
            if (!highlightNav) return;

            let current = '';
            for (let i = 0; i < sectionOffsets.length; i++) {
                if (y >= sectionOffsets[i].top) {
                    current = sectionOffsets[i].id;
                }
            }

            navLinks.forEach(link => {
                link.classList.toggle('active', Boolean(current) && link.getAttribute('href').endsWith('#' + current));
            });
        };

        let ticking = false;
        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(() => {
                update();
                ticking = false;
            });
        }, { passive: true });

        window.addEventListener('resize', () => {
            measure();
            update();
        }, { passive: true });

        measure();
        update();
    }

    // Add a copy-to-clipboard button to every code block
    function setupCopyButtons() {
        document.querySelectorAll('pre').forEach(block => {
            const wrapper = document.createElement('div');
            wrapper.className = 'relative group';

            const copyButton = document.createElement('button');
            copyButton.type = 'button';
            copyButton.className = 'copy-button';
            copyButton.innerHTML = '<i class="fas fa-copy mr-2" aria-hidden="true"></i> Copy';
            copyButton.setAttribute('aria-label', 'Copy code to clipboard');

            block.parentNode.insertBefore(wrapper, block);
            wrapper.appendChild(block);
            wrapper.appendChild(copyButton);

            copyButton.addEventListener('click', () => {
                const code = block.querySelector('code')?.innerText || block.innerText;
                copyText(code).then(() => {
                    copyButton.innerHTML = '<i class="fas fa-check mr-2" aria-hidden="true"></i> Copied!';
                    copyButton.classList.add('copied');

                    setTimeout(() => {
                        copyButton.innerHTML = '<i class="fas fa-copy mr-2" aria-hidden="true"></i> Copy';
                        copyButton.classList.remove('copied');
                    }, 2000);
                });
            });
        });
    }

    // Copy a ready-made citation ([data-citation]) or a DOI link ([data-copy-doi])

    // Click-to-copy email without static mailto: links
    function setupEmailCopyButtons() {
        document.querySelectorAll('[data-copy-email]').forEach(button => {
            const labelEl = button.querySelector('[data-email-label]');
            const originalText = labelEl ? labelEl.textContent : button.textContent;
            let timer;
            button.addEventListener('click', () => {
                clearTimeout(timer);
                const addr = 'prathameshnium' + '@' + 'duck' + '.' + 'com';
                copyText(addr).then(() => {
                    if (labelEl) {
                        labelEl.textContent = 'Email copied!';
                    }
                    button.classList.add('text-accent-orange');
                    timer = setTimeout(() => {
                        if (labelEl) {
                            labelEl.textContent = originalText;
                        }
                        button.classList.remove('text-accent-orange');
                    }, 2000);
                });
            });
        });
    }

    function setupCitationButtons() {
        document.querySelectorAll('[data-citation], [data-copy-doi]').forEach(button => {
            const isDoi = button.hasAttribute('data-copy-doi');
            const originalHtml = button.innerHTML;
            const originalLabel = button.getAttribute('aria-label') || (isDoi ? 'Copy DOI' : 'Copy citation');
            button.addEventListener('click', () => {
                const text = isDoi ? button.dataset.copyDoi : button.dataset.citation;
                copyText(text).then(() => {
                    button.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i>';
                    button.classList.add('copied');
                    button.setAttribute('aria-label', isDoi ? 'DOI copied' : 'Citation copied');
                    setTimeout(() => {
                        button.innerHTML = originalHtml;
                        button.classList.remove('copied');
                        button.setAttribute('aria-label', originalLabel);
                    }, 2000);
                });
            });
        });
    }

    // Fallback loader only if a page did not directly include interactive.css / interactive.js
    function ensureInteractive() {
        if (!thisScript || !thisScript.src) return;
        const hasScript = Boolean(document.querySelector('script[src*="interactive.js"]'));
        const hasCss = Boolean(document.querySelector('link[href*="interactive.css"]'));
        if (hasScript && hasCss) return;

        const jsBase = thisScript.src.replace(/[^/]*$/, '');
        const loadScript = () => {
            if (hasScript) return;
            const script = document.createElement('script');
            script.src = jsBase + 'interactive.js';
            document.body.appendChild(script);
        };
        if (!hasCss) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = jsBase + '../interactive.css';
            link.addEventListener('load', loadScript);
            link.addEventListener('error', loadScript);
            document.head.appendChild(link);
        } else {
            loadScript();
        }
    }

    function init() {
        // Hide any legacy preloader if present
        const preloader = document.getElementById('preloader');
        if (preloader) preloader.style.display = 'none';

        // Inject the shared header and footer
        const header = document.getElementById('site-header');
        if (header) {
            header.innerHTML = headerHTML;
        }
        const footer = document.getElementById('site-footer');
        if (footer) {
            footer.innerHTML = footerHTML;
        }

        // Mobile accordions (event delegation so injected buttons work too)
        document.body.addEventListener('click', (event) => {
            const button = event.target.closest('.mobile-accordion-button');
            if (!button) return;

            const menu = document.getElementById(button.getAttribute('aria-controls'));
            if (!menu) return;

            const isHidden = menu.classList.toggle('hidden');
            button.setAttribute('aria-expanded', String(!isHidden));
            const icon = button.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-chevron-down');
                icon.classList.toggle('fa-chevron-up');
            }
        });

        ['projects', 'more'].forEach(k =>
            setupDropdown(`${k}-container`, `${k}-button`, `${k}-menu`));
        setupDropdown('more-links-container', 'more-links-button', 'more-links-menu');
        setupDropdown('footer-more-links-container', 'footer-more-links-button', 'footer-more-links-menu');
        setupMobileMenu();
        // Press '/' anywhere (outside inputs) to focus the search box.
        document.addEventListener('keydown', (event) => {
            if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
            const tag = (document.activeElement?.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) return;
            const searchField = document.getElementById('search-input') || document.querySelector('header .header-search-input');
            if (searchField && searchField.offsetParent !== null) {
                event.preventDefault();
                searchField.focus();
            }
        });
        markActiveNav();
        setupLlmCopyButtons();
        setupCopyButtons();
        setupCitationButtons();
        setupEmailCopyButtons();
        setupImageFallbacks();
        setupScrollEffects();
        ensureInteractive();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
