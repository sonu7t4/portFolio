(function () {
    'use strict';

    const root = document.documentElement;
    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ── Toast ── */
    const toastEl = $('#toast');
    let toastTimer;
    function toast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
    }

    /* ── Theme toggle ── */
    const themeMeta = $('meta[name="theme-color"]');
    function applyTheme(theme) {
        root.setAttribute('data-theme', theme);
        if (themeMeta) themeMeta.setAttribute('content', theme === 'light' ? '#f6f7f5' : '#0a0a0a');
    }
    applyTheme(root.getAttribute('data-theme') || 'dark');

    $('#theme-toggle').addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        applyTheme(next);
        try { localStorage.setItem('theme', next); } catch (e) { /* ignore */ }
    });

    /* ── Mobile menu ── */
    const header = $('#header');
    const hamburger = $('#hamburger');
    const navMenu = $('#nav-menu');

    function setMenu(open) {
        hamburger.setAttribute('aria-expanded', String(open));
        hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        navMenu.classList.toggle('open', open);
        header.classList.toggle('menu-open', open);
    }
    hamburger.addEventListener('click', () => setMenu(!navMenu.classList.contains('open')));
    $$('.nav-link').forEach(l => l.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    document.addEventListener('click', e => {
        if (navMenu.classList.contains('open') && !header.contains(e.target)) setMenu(false);
    });

    /* ── Scroll: progress bar, header state, back-to-top ── */
    const progress = $('#scroll-progress');
    const backToTop = $('#back-to-top');
    let ticking = false;

    function onScroll() {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
        header.classList.toggle('scrolled', y > 40);
        backToTop.classList.toggle('visible', y > 600);
        ticking = false;
    }
    window.addEventListener('scroll', () => {
        if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
    }, { passive: true });
    onScroll();

    backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

    /* ── Scroll spy ── */
    const navLinks = $$('.nav-link');
    const spy = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const id = entry.target.id;
            navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === `#${id}`));
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(s => spy.observe(s));

    /* ── Reveal on scroll (with stagger between siblings) ── */
    const revealEls = $$('.reveal');
    const groups = new Map();
    revealEls.forEach(el => {
        const parent = el.parentElement;
        const i = groups.get(parent) || 0;
        el.style.setProperty('--d', `${Math.min(i, 5) * 0.08}s`);
        groups.set(parent, i + 1);
    });
    const revealer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                revealer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(el => revealer.observe(el));

    /* ── Typewriter ── */
    const tw = $('#typewriter');
    const roles = ['Full-Stack Developer', 'React Developer', 'UI Enthusiast', 'Problem Solver'];
    if (!reduceMotion && tw) {
        let r = 0, c = roles[0].length, deleting = true;
        const tick = () => {
            const word = roles[r];
            c += deleting ? -1 : 1;
            tw.textContent = word.slice(0, c);
            let delay = deleting ? 40 : 85;
            if (!deleting && c === word.length) { deleting = true; delay = 2200; }
            else if (deleting && c === 0) { deleting = false; r = (r + 1) % roles.length; delay = 350; }
            setTimeout(tick, delay);
        };
        setTimeout(tick, 2400);
    }

    /* ── Stat counters ── */
    // All three stats are computed from the page itself, so they never go stale:
    //  - Projects shipped  → number of project cards (skips any with .is-placeholder)
    //  - Technologies      → unique skills listed in the Skills section
    //  - Years of building → full years since data-since on #years-count (edit that date in index.html)
    const setTarget = (id, value) => { const el = $(id); if (el) el.dataset.target = value; };
    setTarget('#project-count', $$('.project:not(.is-placeholder)').length);
    setTarget('#tech-count', new Set($$('#skills .chips li').map(li => li.textContent.trim().toLowerCase())).size);
    const yearsEl = $('#years-count');
    if (yearsEl) {
        const since = new Date(yearsEl.dataset.since);
        if (!isNaN(since)) {
            const now = new Date();
            let years = now.getFullYear() - since.getFullYear();
            if (now < new Date(now.getFullYear(), since.getMonth(), since.getDate())) years--;
            years = Math.max(1, years);
            setTarget('#years-count', years);
            const label = yearsEl.closest('.stat').querySelector('.stat-label');
            if (label) label.textContent = years >= 2 ? 'Years of building' : 'Year of building';
        }
    }
    const counters = $$('.count');
    const countObs = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            const target = +el.dataset.target;
            countObs.unobserve(el);
            if (reduceMotion) { el.textContent = target; return; }
            const start = performance.now();
            const dur = 1200;
            const step = now => {
                const p = Math.min((now - start) / dur, 1);
                el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
                if (p < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        });
    }, { threshold: 0.6 });
    counters.forEach(el => countObs.observe(el));

    /* ── Skill card spotlight follows the cursor ── */
    $$('.skill-card').forEach(card => {
        card.addEventListener('pointermove', e => {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${e.clientX - r.left}px`);
            card.style.setProperty('--my', `${e.clientY - r.top}px`);
        });
    });

    /* ── Copy email ── */
    const copyBtn = $('#copy-email');
    if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
            const email = copyBtn.dataset.email;
            try {
                await navigator.clipboard.writeText(email);
                copyBtn.innerHTML = '<i class="fas fa-check"></i>';
                toast('Email copied to clipboard');
                setTimeout(() => { copyBtn.innerHTML = '<i class="far fa-copy"></i>'; }, 1800);
            } catch (e) {
                window.location.href = `mailto:${email}`;
            }
        });
    }

    /* ── Contact form → opens the visitor's email app, pre-filled ── */
    const form = $('#contact-form');
    const note = $('#form-note');
    if (form) {
        form.addEventListener('submit', e => {
            e.preventDefault();
            let valid = true;
            $$('input, textarea', form).forEach(field => {
                const ok = field.checkValidity() && field.value.trim() !== '';
                field.closest('.field').classList.toggle('invalid', !ok);
                if (!ok) valid = false;
            });
            if (!valid) {
                note.textContent = 'Please fill in every field with a valid email.';
                note.classList.add('error');
                return;
            }
            note.classList.remove('error');
            note.textContent = 'Opening your email app…';

            const name = $('#contact-name').value.trim();
            const email = $('#contact-email').value.trim();
            const message = $('#contact-message').value.trim();
            const subject = encodeURIComponent(`Portfolio enquiry from ${name}`);
            const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
            window.location.href = `mailto:sonu7t4@gmail.com?subject=${subject}&body=${body}`;
        });
        form.addEventListener('input', e => {
            const f = e.target.closest('.field');
            if (f) f.classList.remove('invalid');
        });
    }

    /* ── Footer year ── */
    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();
})();
