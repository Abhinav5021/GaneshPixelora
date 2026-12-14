(function () {
  const STUDIO_PHONE = '919309801216';
  const root = document.documentElement;

  /* ========================================================================
     1. DAY / NIGHT SWITCHER
     ======================================================================== */
  const btnDay = document.getElementById('btn-day');
  const btnNight = document.getElementById('btn-night');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    btnDay.classList.toggle('active', theme === 'light');
    btnNight.classList.toggle('active', theme === 'dark');
    try { localStorage.setItem('gp-theme', theme); } catch (e) {}
  }

  const savedTheme = (() => {
    try { return localStorage.getItem('gp-theme'); } catch (e) { return null; }
  })();
  if (savedTheme === 'light' || savedTheme === 'dark') {
    applyTheme(savedTheme);
  }

  btnDay.addEventListener('click', () => applyTheme('light'));
  btnNight.addEventListener('click', () => applyTheme('dark'));

  /* ========================================================================
     2. GLASS CLICK RIPPLE EFFECT
     ======================================================================== */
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

  /* ========================================================================
     3. DYNAMIC AMBIENT BACKGROUND CANVAS
     ======================================================================== */
  const bgCanvas = document.getElementById('bg-canvas');
  const bgCtx = bgCanvas.getContext('2d');
  let particles = [];

  function resizeBg() {
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
  }

  function initParticles() {
    const count = Math.min(48, Math.floor((window.innerWidth * window.innerHeight) / 32000));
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
      grad.addColorStop(0, 'rgba(212, 175, 55, 0.11)');
      grad.addColorStop(0.55, 'rgba(18, 20, 26, 0.25)');
      grad.addColorStop(1, 'rgba(11, 12, 15, 0.95)');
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

  /* ========================================================================
     4. REALISTIC 3D CINEMA CAMERA:
        - Loads first & moves across screen
        - Opens display showing site & smoothly expands full-screen
        - Flies into the right-hand dock card
        - Follows scroll down across sections
     ======================================================================== */
  const introStage = document.getElementById('camera-intro-stage');
  const intro3DCanvas = document.getElementById('intro-3d-canvas');
  const monitorFrame = document.getElementById('camera-monitor-frame');
  const phaseLabel = document.getElementById('intro-phase-label');
  const skipIntroBtn = document.getElementById('skip-intro');
  const replayIntroBtn = document.getElementById('replay-intro');
  const dockSlot = document.getElementById('camera-dock-slot');
  const sectionIndicator = document.getElementById('scroll-section-indicator');

  let introTimers = [];
  let introCompleted = false;
  let rigGroup = null;
  let lcdHingeGroup = null;
  let scrollProgress = 0;
  let activeSectionIndex = 0;

  function clearIntroTimers() {
    introTimers.forEach((id) => clearTimeout(id));
    introTimers = [];
  }

  function dockCameraToCard() {
    introCompleted = true;
    clearIntroTimers();
    document.body.classList.remove('intro-active');
    monitorFrame.classList.remove('open', 'fullscreen-expand');
    introStage.classList.add('finished');

    // Place the 3D canvas cleanly inside the right-hand dock slot
    if (intro3DCanvas.parentElement !== dockSlot) {
      dockSlot.appendChild(intro3DCanvas);
    }
    intro3DCanvas.style.position = 'relative';
    intro3DCanvas.style.inset = 'auto';
    intro3DCanvas.style.width = '100%';
    intro3DCanvas.style.height = '100%';
    intro3DCanvas.style.opacity = '1';
    intro3DCanvas.style.pointerEvents = 'none';
    intro3DCanvas.style.transform = 'none';

    if (window.updateCameraViewport) window.updateCameraViewport();
  }

  function startCameraSequence() {
    clearIntroTimers();
    introCompleted = false;
    document.body.classList.add('intro-active');
    introStage.classList.remove('finished');

    // Bring 3D canvas to full screen for intro sweep
    if (intro3DCanvas.parentElement !== introStage) {
      introStage.insertBefore(intro3DCanvas, monitorFrame);
    }
    intro3DCanvas.style.position = 'fixed';
    intro3DCanvas.style.inset = '0';
    intro3DCanvas.style.width = '100%';
    intro3DCanvas.style.height = '100%';
    intro3DCanvas.style.opacity = '1';
    intro3DCanvas.style.transform = 'none';

    monitorFrame.classList.remove('open', 'fullscreen-expand');
    phaseLabel.textContent = 'CAMERA ENGAGED...';
    if (window.updateCameraViewport) window.updateCameraViewport();

    // Step 1: Open camera display with website preview
    introTimers.push(setTimeout(() => {
      phaseLabel.textContent = 'DISPLAY OPEN • LOADING SITE';
      monitorFrame.classList.add('open');
      if (lcdHingeGroup) lcdHingeGroup.rotation.y = 0.75;
    }, 950));

    // Step 2: Smoothly expand display full-screen
    introTimers.push(setTimeout(() => {
      phaseLabel.textContent = 'EXPANDING VIEWPORT';
      monitorFrame.classList.add('fullscreen-expand');
      intro3DCanvas.style.opacity = '0.2';
    }, 2150));

    // Step 3: Fly camera back into the hero right-hand dock card
    introTimers.push(setTimeout(() => {
      monitorFrame.classList.remove('fullscreen-expand');
      monitorFrame.classList.remove('open');
      intro3DCanvas.style.opacity = '1';
      dockCameraToCard();
    }, 3150));
  }

  skipIntroBtn.addEventListener('click', dockCameraToCard);
  replayIntroBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    startCameraSequence();
  });

  if (window.THREE) {
    const THREE = window.THREE;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0.4, 0.75, 5.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    intro3DCanvas.appendChild(renderer.domElement);

    function resizeCameraRenderer() {
      const parent = intro3DCanvas.parentElement || introStage;
      const w = parent.clientWidth || window.innerWidth;
      const h = parent.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.updateCameraViewport = resizeCameraRenderer;
    resizeCameraRenderer();
    window.addEventListener('resize', resizeCameraRenderer);

    // Studio Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    const keyLight = new THREE.DirectionalLight(0xf6d365, 2.0);
    keyLight.position.set(4, 6, 5);
    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.85);
    fillLight.position.set(-5, 2, 3);
    scene.add(ambient, keyLight, fillLight);

    // Materials for a more realistic cinema camera rig
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, metalness: 0.65, roughness: 0.32 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x2c303a, metalness: 0.75, roughness: 0.25 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.88, roughness: 0.2 });
    const rodMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.15 });
    const lensGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.1,
      roughness: 0.05,
      clearcoat: 1.0
    });
    const tallyMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.8
    });

    rigGroup = new THREE.Group();

    // Sculpted Cinema Body + V-Mount Battery Plate at Rear
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.06, 1.24), bodyMat);
    rigGroup.add(mainBody);

    const vMount = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.88, 0.22), trimMat);
    vMount.position.set(0, 0.02, -0.72);
    rigGroup.add(vMount);

    // Top Cheese Plate, Handle & Tally Light
    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.1, 0.95), trimMat);
    topPlate.position.set(0, 0.58, -0.05);
    rigGroup.add(topPlate);

    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.95, 16), bodyMat);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 0.86, -0.05);
    const riserL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.12), trimMat);
    riserL.position.set(-0.42, 0.73, -0.05);
    const riserR = riserL.clone();
    riserR.position.x = 0.42;

    const tally = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.06), tallyMat);
    tally.position.set(0.45, 0.64, 0.42);
    rigGroup.add(handleBar, riserL, riserR, tally);

    // Dual 15mm Support Rods + Baseplate
    const baseplate = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.16, 1.45), trimMat);
    baseplate.position.set(0, -0.61, 0.1);
    const rodL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.2, 16), rodMat);
    rodL.rotation.x = Math.PI / 2;
    rodL.position.set(-0.42, -0.64, 0.35);
    const rodR = rodL.clone();
    rodR.position.x = 0.42;
    rigGroup.add(baseplate, rodL, rodR);

    // Multi-Ring Cinema Prime Lens + Front Glass
    const lensMount = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.16, 32), goldMat);
    lensMount.rotation.x = Math.PI / 2;
    lensMount.position.set(0, -0.02, 0.68);

    const lensBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.95, 32), bodyMat);
    lensBarrel.rotation.x = Math.PI / 2;
    lensBarrel.position.set(0, -0.02, 1.18);

    const focusGear = new THREE.Mesh(new THREE.TorusGeometry(0.465, 0.028, 12, 36), goldMat);
    focusGear.position.set(0, -0.02, 1.32);

    const irisGear = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.022, 12, 36), trimMat);
    irisGear.position.set(0, -0.02, 1.02);

    const frontGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.04, 32), lensGlassMat);
    frontGlass.rotation.x = Math.PI / 2;
    frontGlass.position.set(0, -0.02, 1.66);
    rigGroup.add(lensMount, lensBarrel, focusGear, irisGear, frontGlass);

    // Matte Box with Top & Side Flags
    const matteFrame = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.84, 0.34), bodyMat);
    matteFrame.position.set(0, -0.02, 1.84);
    const topFlag = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.03, 0.42), trimMat);
    topFlag.position.set(0, 0.45, 1.98);
    topFlag.rotation.x = -0.22;
    const sideFlagL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.78, 0.38), trimMat);
    sideFlagL.position.set(-0.6, -0.02, 1.96);
    sideFlagL.rotation.y = -0.15;
    const sideFlagR = sideFlagL.clone();
    sideFlagR.position.x = 0.6;
    sideFlagR.rotation.y = 0.15;
    rigGroup.add(matteFrame, topFlag, sideFlagL, sideFlagR);

    // Hinged Flip-Out LCD Monitor on Left Side
    lcdHingeGroup = new THREE.Group();
    lcdHingeGroup.position.set(-0.74, 0.06, -0.15);
    const lcdBody = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.66, 1.02), trimMat);
    lcdBody.position.set(-0.05, 0, 0);
    const lcdScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.56), goldMat);
    lcdScreen.rotation.y = -Math.PI / 2;
    lcdScreen.position.set(-0.088, 0, 0);
    lcdHingeGroup.add(lcdBody, lcdScreen);
    rigGroup.add(lcdHingeGroup);

    scene.add(rigGroup);

    const startTime = performance.now();

    function animateCamera(now) {
      requestAnimationFrame(animateCamera);
      const t = (now - startTime) * 0.001;

      if (!introCompleted) {
        // Sweep across the screen during initial load
        rigGroup.position.x = Math.sin(Math.min(t * 1.4, Math.PI)) * 1.15 - 0.35;
        rigGroup.position.y = Math.cos(t * 1.6) * 0.18;
        rigGroup.rotation.y = -0.55 + Math.sin(t * 1.2) * 0.45;
        rigGroup.rotation.x = 0.12 + Math.sin(t * 1.5) * 0.08;
      } else {
        // Scroll-driven motion across sections + subtle idle breathing
        const sectionAngle = activeSectionIndex * 0.28;
        rigGroup.position.x = Math.sin(scrollProgress * Math.PI * 2) * 0.22;
        rigGroup.position.y = Math.sin(t * 1.2) * 0.06 - scrollProgress * 0.15;
        rigGroup.rotation.y = -0.35 + sectionAngle + Math.sin(t * 0.85) * 0.14;
        rigGroup.rotation.x = 0.12 + (scrollProgress - 0.5) * 0.22 + Math.cos(t * 0.7) * 0.05;
      }

      renderer.render(scene, camera);
    }

    requestAnimationFrame(animateCamera);
    startCameraSequence();
  }

  /* ========================================================================
     5. SCROLL TRACKER ACROSS SECTIONS
     ======================================================================== */
  const trackedSections = Array.from(document.querySelectorAll('[data-section-label]'));

  function handleScrollSections() {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    scrollProgress = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;

    const midY = window.scrollY + window.innerHeight * 0.42;
    trackedSections.forEach((sec, idx) => {
      const top = sec.offsetTop;
      const bottom = top + sec.offsetHeight;
      if (midY >= top && midY < bottom) {
        activeSectionIndex = idx;
        const label = sec.getAttribute('data-section-label');
        if (sectionIndicator) {
          sectionIndicator.textContent = `SCANNING • ${label}`;
        }
      }
    });
  }

  window.addEventListener('scroll', handleScrollSections, { passive: true });
  handleScrollSections();

  /* ========================================================================
     6. ALWAYS-ON AUTO SHOOT CAROUSEL + FILTERS + LIGHTBOX
     ======================================================================== */
  const carousel = document.getElementById('shoot-carousel');
  const wrapper = document.getElementById('carousel-wrapper');
  const slides = Array.from(carousel.querySelectorAll('.shoot-card'));
  const filterBtns = document.querySelectorAll('.filter-btn');
  const dots = Array.from(document.querySelectorAll('.dot'));
  const prevBtn = document.getElementById('prev-slide');
  const nextBtn = document.getElementById('next-slide');
  const toggleAutoBtn = document.getElementById('toggle-autoplay');

  let currentIndex = 0;
  let autoEnabled = true;
  let isHovered = false;

  function visibleSlides() {
    return slides.filter((s) => s.style.display !== 'none');
  }

  function goToSlide(index) {
    const list = visibleSlides();
    if (!list.length) return;
    currentIndex = ((index % list.length) + list.length) % list.length;
    const target = list[currentIndex];
    carousel.scrollTo({ left: target.offsetLeft - carousel.offsetLeft, behavior: 'smooth' });
    dots.forEach((d, i) => d.classList.toggle('active', i === currentIndex));
  }

  function advanceSlide() {
    if (!autoEnabled || isHovered) return;
    goToSlide(currentIndex + 1);
  }

  setInterval(advanceSlide, 3600);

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
      goToSlide(0);
    });
  });

  prevBtn.addEventListener('click', () => goToSlide(currentIndex - 1));
  nextBtn.addEventListener('click', () => goToSlide(currentIndex + 1));

  dots.forEach((dot) => {
    dot.addEventListener('click', () => goToSlide(Number(dot.dataset.index)));
  });

  // Lightbox modal
  const modal = document.getElementById('lightbox-modal');
  const modalImg = document.getElementById('modal-img');
  const modalTitle = document.getElementById('modal-title');
  const modalDesc = document.getElementById('modal-desc');
  const closeModal = document.getElementById('close-modal');

  slides.forEach((card) => {
    card.addEventListener('click', () => {
      modalTitle.textContent = card.dataset.title;
      modalDesc.textContent = card.dataset.desc;
      modalImg.src = card.dataset.img;
      modalImg.alt = card.dataset.title;
      modal.classList.add('open');
      isHovered = true;
    });
  });

  function hideModal() {
    modal.classList.remove('open');
    isHovered = false;
  }

  closeModal.addEventListener('click', hideModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) hideModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideModal(); });

  /* ========================================================================
     7. WHATSAPP ENQUIRY (+91 93098 01216)
     ======================================================================== */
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