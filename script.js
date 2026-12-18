(function () {
    const STUDIO_PHONE = '919309801216';
    const root = document.documentElement;

    const btnDay = document.getElementById('btn-day');
    const btnNight = document.getElementById('btn-night');

    function applyTheme(theme) {
        root.setAttribute('data-theme', theme);
        btnDay.classList.toggle('active', theme === 'light');
        btnNight.classList.toggle('active', theme === 'dark');
        try { localStorage.setItem('gp-theme', theme); } catch (e) { }
    }

    const savedTheme = (() => {
        try { return localStorage.getItem('gp-theme'); } catch (e) { return null; }
    })();
    if (savedTheme === 'light' || savedTheme === 'dark') {
        applyTheme(savedTheme);
    }

    btnDay.addEventListener('click', () => applyTheme('light'));
    btnNight.addEventListener('click', () => applyTheme('dark'));

    document.querySelectorAll('.glass-interactive').forEach((el) => {
        el.addEventListener('click', function (e) {
            const rect = this.getBoundingClientRect();
            const ripple = document.createElement('span');
            const size = Math.max(rect.width, rect.height) * 0.65;
            ripple.className = 'glass-ripple';
            ripple.style.width = ripple.style.height = `${size}px`;
            ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
            ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
            this.appendChild(ripple);
            setTimeout(() => ripple.remove(), 650);
        });
    });

    const bgCanvas = document.getElementById('bg-canvas');
    const bgCtx = bgCanvas.getContext('2d');
    let particles = [];

    function resizeBg() {
        bgCanvas.width = window.innerWidth;
        bgCanvas.height = window.innerHeight;
    }

    function initParticles() {
        const count = Math.min(64, Math.floor((window.innerWidth * window.innerHeight) / 30000));
        particles = Array.from({ length: count }, () => ({
            x: Math.random() * bgCanvas.width,
            y: Math.random() * bgCanvas.height,
            r: Math.random() * 2.2 + 0.8,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35
        }));
    }

    function renderBg() {
        const isDark = root.getAttribute('data-theme') === 'dark';
        bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);

        const grad = bgCtx.createRadialGradient(
            bgCanvas.width * 0.78,
            bgCanvas.height * 0.25,
            40,
            bgCanvas.width * 0.5,
            bgCanvas.height * 0.5,
            Math.max(bgCanvas.width, bgCanvas.height) * 0.85
        );
        if (isDark) {
            grad.addColorStop(0, 'rgba(212, 175, 55, 0.12)');
            grad.addColorStop(0.55, 'rgba(18, 20, 28, 0.26)');
            grad.addColorStop(1, 'rgba(11, 12, 15, 0.96)');
        } else {
            grad.addColorStop(0, 'rgba(166, 121, 18, 0.12)');
            grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.55)');
            grad.addColorStop(1, 'rgba(245, 244, 240, 0.96)');
        }
        bgCtx.fillStyle = grad;
        bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);

        bgCtx.fillStyle = isDark ? 'rgba(212, 175, 55, 0.28)' : 'rgba(166, 121, 18, 0.22)';
        for (const p of particles) {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < 0) p.x = bgCanvas.width;
            if (p.x > bgCanvas.width) p.x = 0;
            if (p.y < 0) p.y = bgCanvas.height;
            if (p.y > bgCanvas.height) p.y = 0;

            bgCtx.beginPath();
            bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            bgCtx.fill();
        }

        requestAnimationFrame(renderBg);
    }

    resizeBg();
    initParticles();
    renderBg();
    window.addEventListener('resize', () => {
        resizeBg();
        initParticles();
    });

    const modal = document.getElementById('lightbox-modal');
    const modalImg = document.getElementById('modal-img');
    const modalTitle = document.getElementById('modal-title');
    const modalDesc = document.getElementById('modal-desc');
    const closeModal = document.getElementById('close-modal');
    let modalOpenState = false;

    function openLightbox(title, desc, imgSrc) {
        modalTitle.textContent = title;
        modalDesc.textContent = desc;
        modalImg.src = imgSrc;
        modalImg.alt = title;
        modal.classList.add('open');
        document.body.classList.add('modal-open');
        modalOpenState = true;
    }

    function hideModal() {
        modal.classList.remove('open');
        document.body.classList.remove('modal-open');
        modalOpenState = false;
    }

    closeModal.addEventListener('click', hideModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) hideModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideModal(); });

    const trailStage = document.getElementById('hero-trail-stage');
    const centerLogo = document.getElementById('hero-center-logo');
    const trailCards = Array.from(document.querySelectorAll('.trail-card'));
    const cardTilts = [-8, 3, -5, 6, -3, 7];

    let trailProgress = 0;
    let hoveredTrailCard = null;
    let lastTime = performance.now();
    const introStartTime = performance.now();

    /*
     * 0.00s - 0.85s : Logo appears; images start very small (0.12) near center
     * 0.85s - 1.55s : Images grow to 50% (0.50) and expand into orbit ring
     * 1.55s - 2.95s : Images orbit around the logo at 50% scale
     * 2.95s - 3.55s : Logo goes into black hole
     * 3.55s - 4.35s : Images grow to 100% (1.0) and arrange into carousel sequence
     */
    const TINY_END = 0.85;
    const GROW_50_END = 1.55;
    const ORBIT_END = 2.95;
    const BLACKHOLE_END = 3.55;
    const FULL_100_END = 4.35;

    function easeOutCubic(x) {
        return 1 - Math.pow(1 - x, 3);
    }

    function easeInOutCubic(x) {
        return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    }

    function clamp01(v) {
        return Math.max(0, Math.min(1, v));
    }

    trailCards.forEach((card) => {
        card.addEventListener('mouseenter', () => {
            hoveredTrailCard = card;
        });
        card.addEventListener('mouseleave', () => {
            if (hoveredTrailCard === card) hoveredTrailCard = null;
        });
        card.addEventListener('click', () => {
            openLightbox(card.dataset.title, card.dataset.desc, card.dataset.img);
        });
    });

    function updateTrail(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        const elapsed = (now - introStartTime) / 1000;
        const stageW = trailStage.clientWidth;
        const stageH = trailStage.clientHeight;
        const cardW = trailCards[0] ? trailCards[0].offsetWidth : 210;
        const cardH = trailCards[0] ? trailCards[0].offsetHeight : 200;

        if (centerLogo) {
            if (elapsed < ORBIT_END) {
                centerLogo.classList.add('visible');
                centerLogo.classList.remove('blackhole');
            } else {
                centerLogo.classList.remove('visible');
                centerLogo.classList.add('blackhole');
            }
        }

        const startX = -cardW * 0.12;
        const startY = stageH - cardH * 0.72;
        const endX = stageW - cardW * 0.58;
        const endY = -cardH * 0.12;

        const cx = stageW * 0.5 - cardW * 0.5;
        const cy = stageH * 0.5 - cardH * 0.5;
        const orbitRadiusX = Math.min(stageW * 0.32, 205);
        const orbitRadiusY = Math.min(stageH * 0.30, 175);

        if (elapsed >= FULL_100_END && !hoveredTrailCard && !modalOpenState) {
            trailProgress = (trailProgress + dt * 0.055) % 1;
        }

        const total = trailCards.length;

        trailCards.forEach((card, idx) => {
            const t = (trailProgress + idx / total) % 1;
            const curveX = Math.sin(t * Math.PI) * (stageW * 0.045);
            const curveY = -Math.sin(t * Math.PI * 1.1) * (stageH * 0.06);
            const carouselX = startX + (endX - startX) * t + curveX;
            const carouselY = startY + (endY - startY) * t + curveY;
            const carouselFade = Math.min(1, t / 0.1, (1 - t) / 0.1);
            const baseTilt = cardTilts[idx % cardTilts.length];
            const finalScale = 0.92 + Math.sin(t * Math.PI) * 0.08;

            const angle = (idx / total) * Math.PI * 2 - Math.PI / 2;
            const ringX = cx + Math.cos(angle) * orbitRadiusX;
            const ringY = cy + Math.sin(angle) * orbitRadiusY;

            let x = carouselX;
            let y = carouselY;
            let scale = finalScale;
            let opacity = carouselFade;
            let tilt = baseTilt;
            let zIndex = String(Math.round(6 + t * 18));

            if (elapsed < TINY_END) {
                const p = easeOutCubic(clamp01(elapsed / TINY_END));
                x = cx + Math.cos(angle) * (orbitRadiusX * 0.25 * p);
                y = cy + Math.sin(angle) * (orbitRadiusY * 0.25 * p);
                scale = 0.12;
                opacity = clamp01(p * 1.2);
                tilt = 0;
                zIndex = '8';
            } else if (elapsed < GROW_50_END) {
                const p = easeOutCubic(clamp01((elapsed - TINY_END) / (GROW_50_END - TINY_END)));
                const startTinyX = cx + Math.cos(angle) * (orbitRadiusX * 0.25);
                const startTinyY = cy + Math.sin(angle) * (orbitRadiusY * 0.25);
                x = startTinyX + (ringX - startTinyX) * p;
                y = startTinyY + (ringY - startTinyY) * p;
                scale = 0.12 + p * 0.38;
                opacity = 1;
                tilt = (idx % 2 === 0 ? -1 : 1) * (6 * (1 - p));
                zIndex = '10';
            } else if (elapsed < ORBIT_END) {
                const orbitT = easeInOutCubic(clamp01((elapsed - GROW_50_END) / (ORBIT_END - GROW_50_END)));
                const orbitAngle = angle + orbitT * Math.PI * 2;
                x = cx + Math.cos(orbitAngle) * orbitRadiusX;
                y = cy + Math.sin(orbitAngle) * orbitRadiusY;
                scale = 0.5;
                opacity = 1;
                tilt = Math.sin(orbitAngle) * 6;
                zIndex = '10';
            } else if (elapsed < BLACKHOLE_END) {
                const p = easeInOutCubic(clamp01((elapsed - ORBIT_END) / (BLACKHOLE_END - ORBIT_END)));
                const orbitAngle = angle + Math.PI * 2;
                const lastRingX = cx + Math.cos(orbitAngle) * orbitRadiusX;
                const lastRingY = cy + Math.sin(orbitAngle) * orbitRadiusY;
                x = lastRingX + (carouselX - lastRingX) * (p * 0.35);
                y = lastRingY + (carouselY - lastRingY) * (p * 0.35);
                scale = 0.5 + p * 0.15;
                opacity = 1;
                tilt = baseTilt * (p * 0.4);
                zIndex = String(12 + idx);
            } else if (elapsed < FULL_100_END) {
                const p = easeInOutCubic(clamp01((elapsed - BLACKHOLE_END) / (FULL_100_END - BLACKHOLE_END)));
                const orbitAngle = angle + Math.PI * 2;
                const midX = cx + Math.cos(orbitAngle) * orbitRadiusX;
                const midY = cy + Math.sin(orbitAngle) * orbitRadiusY;
                const bhStartX = midX + (carouselX - midX) * 0.35;
                const bhStartY = midY + (carouselY - midY) * 0.35;

                x = bhStartX + (carouselX - bhStartX) * p;
                y = bhStartY + (carouselY - bhStartY) * p;
                scale = 0.65 + (finalScale - 0.65) * p;
                opacity = 1 - (1 - carouselFade) * p;
                tilt = baseTilt * (0.4 + 0.6 * p);
                zIndex = String(Math.round(8 + t * 18));
            }

            const isHovered = hoveredTrailCard === card;
            if (isHovered && elapsed >= FULL_100_END) {
                scale = 1.14;
                tilt = 0;
                y -= 14;
                zIndex = '40';
            }

            card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
            card.style.opacity = clamp01(opacity).toFixed(3);
            card.style.zIndex = zIndex;
        });

        requestAnimationFrame(updateTrail);
    }

    requestAnimationFrame(updateTrail);

    const carousel = document.getElementById('shoot-carousel');
    const wrapper = document.getElementById('carousel-wrapper');
    const slides = Array.from(carousel.querySelectorAll('.shoot-card'));
    const filterBtns = document.querySelectorAll('.filter-btn');
    const dotsContainer = document.getElementById('carousel-dots');
    const prevBtn = document.getElementById('prev-slide');
    const nextBtn = document.getElementById('next-slide');
    const toggleAutoBtn = document.getElementById('toggle-autoplay');

    let dots = [];
    let currentIndex = 0;
    let autoEnabled = true;
    let isHovered = false;

    function visibleSlides() {
        return slides.filter((s) => s.style.display !== 'none');
    }

    function getMaxSlideIndex() {
        const list = visibleSlides();
        if (!list.length) return 0;
        const maxScroll = Math.max(0, carousel.scrollWidth - carousel.clientWidth);
        const uniqueOffsets = [];
        list.forEach((slide) => {
            const left = Math.min(maxScroll, Math.max(0, slide.offsetLeft - carousel.offsetLeft));
            if (!uniqueOffsets.some((prev) => Math.abs(prev - left) < 4)) {
                uniqueOffsets.push(left);
            }
        });
        return Math.max(0, uniqueOffsets.length - 1);
    }

    function rebuildDots() {
        const stepCount = getMaxSlideIndex() + 1;
        if (currentIndex >= stepCount) currentIndex = 0;
        dotsContainer.innerHTML = '';
        dots = Array.from({ length: stepCount }, (_, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `dot${i === currentIndex ? ' active' : ''}`;
            btn.dataset.index = String(i);
            btn.setAttribute('aria-label', `Slide ${i + 1}`);
            btn.addEventListener('click', () => goToSlide(i));
            dotsContainer.appendChild(btn);
            return btn;
        });
    }

    function goToSlide(index) {
        const list = visibleSlides();
        if (!list.length) return;
        const maxIdx = getMaxSlideIndex();
        const count = maxIdx + 1;
        currentIndex = ((index % count) + count) % count;

        const maxScroll = Math.max(0, carousel.scrollWidth - carousel.clientWidth);
        const targetSlide = list[Math.min(currentIndex, list.length - 1)];
        const targetLeft = Math.min(maxScroll, Math.max(0, targetSlide.offsetLeft - carousel.offsetLeft));
        carousel.scrollTo({ left: targetLeft, behavior: 'smooth' });
        dots.forEach((d, i) => d.classList.toggle('active', i === currentIndex));
    }

    function advanceSlide() {
        if (!autoEnabled || isHovered) return;
        goToSlide(currentIndex + 1);
    }

    setInterval(advanceSlide, 2000);

    toggleAutoBtn.addEventListener('click', () => {
        autoEnabled = !autoEnabled;
        toggleAutoBtn.textContent = autoEnabled ? 'Auto: ON' : 'Auto: PAUSED';
        toggleAutoBtn.setAttribute('aria-pressed', String(autoEnabled));
    });

    wrapper.addEventListener('mouseenter', () => { isHovered = true; });
    wrapper.addEventListener('mouseleave', () => { isHovered = false; });

    filterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            filterBtns.forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            const filter = btn.dataset.filter;
            slides.forEach((slide) => {
                const show = filter === 'all' || slide.dataset.category === filter;
                slide.style.display = show ? 'flex' : 'none';
            });
            currentIndex = 0;
            rebuildDots();
            goToSlide(0);
        });
    });

    prevBtn.addEventListener('click', () => goToSlide(currentIndex - 1));
    nextBtn.addEventListener('click', () => goToSlide(currentIndex + 1));

    rebuildDots();
    window.addEventListener('resize', () => {
        rebuildDots();
        goToSlide(currentIndex);
    });

    slides.forEach((card) => {
        card.addEventListener('click', () => {
            openLightbox(card.dataset.title, card.dataset.desc, card.dataset.img);
        });
    });

    const serviceSelect = document.getElementById('service-select');
    document.querySelectorAll('.service-link').forEach((link) => {
        link.addEventListener('click', () => {
            if (link.dataset.service) serviceSelect.value = link.dataset.service;
        });
    });

    document.getElementById('enquiry-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('client-name').value.trim();
        const phone = document.getElementById('client-phone').value.trim();
        const service = serviceSelect.value;
        const notes = document.getElementById('project-notes').value.trim();

        const text = [
            'Hello Ganesh Pixelora,',
            `Name: ${name}`,
            phone ? `Phone: ${phone}` : null,
            `Service: ${service}`,
            `Email: ganeshpixelora@gmail.com`,
            notes ? `Details: ${notes}` : null
        ].filter(Boolean).join('\n');

        window.open(`https://wa.me/${STUDIO_PHONE}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    });
})();