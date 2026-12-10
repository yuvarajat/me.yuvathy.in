/* ==========================================================================
   me.yuvathy.in — Interactive Motion Graphics & FX Engine
   ========================================================================== */

(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Retry once if an image experiences a transient connection reset
  document.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      if (img.dataset.retried) return;
      img.dataset.retried = "1";
      const base = img.getAttribute("src");
      if (base) img.src = `${base}${base.includes("?") ? "&" : "?"}retry=1`;
    });
  });

  // --------------------------------------------------------------------------
  // 1. PRELOADER CURTAIN
  // --------------------------------------------------------------------------
  const preloader = document.getElementById("preloader");
  const preloaderProgress = document.getElementById("preloaderProgress");
  let preloaderClosed = false;

  function closePreloader() {
    if (preloaderClosed || !preloader) return;
    preloaderClosed = true;
    if (preloaderProgress) preloaderProgress.style.width = "100%";
    setTimeout(() => {
      preloader.classList.add("is-done");
      runHeroEntrance();
    }, 260);
  }

  if (preloaderProgress) {
    requestAnimationFrame(() => {
      preloaderProgress.style.width = "72%";
    });
  }

  window.addEventListener("load", () => {
    setTimeout(closePreloader, 350);
  });
  // Safety guarantee so preloader never hangs
  setTimeout(closePreloader, 1600);

  // --------------------------------------------------------------------------
  // 2. THEME SWITCHER (Midnight <-> Daydream)
  // --------------------------------------------------------------------------
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  const savedTheme = localStorage.getItem("yuvathy_theme");

  function applyTheme(theme) {
    htmlEl.setAttribute("data-theme", theme);
    if (themeIcon) themeIcon.textContent = theme === "daydream" ? "🌙" : "☀️";
    localStorage.setItem("yuvathy_theme", theme);
  }

  if (savedTheme === "daydream" || savedTheme === "midnight") {
    applyTheme(savedTheme);
  }

  themeToggle?.addEventListener("click", (e) => {
    const next = htmlEl.getAttribute("data-theme") === "daydream" ? "midnight" : "daydream";
    applyTheme(next);
    spawnConfettiBurst(e.clientX, e.clientY, 18);
    playChime(next === "daydream" ? 660 : 523.25);
  });

  // --------------------------------------------------------------------------
  // 3. OPTIONAL WEB AUDIO CUTE FX
  // --------------------------------------------------------------------------
  let soundEnabled = false;
  let audioCtx = null;
  const soundToggle = document.getElementById("soundToggle");
  const soundIcon = document.getElementById("soundIcon");

  soundToggle?.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    if (soundIcon) soundIcon.textContent = soundEnabled ? "🔊" : "🔇";
    if (soundEnabled) {
      playChime(587.33);
      setTimeout(() => playChime(880), 90);
    }
  });

  function playChime(freq = 659.25) {
    if (!soundEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, audioCtx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.23);
    } catch {
      // Ignore audio blocks
    }
  }

  // --------------------------------------------------------------------------
  // 4. AMBIENT SPARKLE CANVAS & CONFETTI BURST PHYSICS
  // --------------------------------------------------------------------------
  const canvas = document.getElementById("fxCanvas");
  const ctx = canvas?.getContext("2d");
  let width = 0;
  let height = 0;
  let pointerX = window.innerWidth / 2;
  let pointerY = window.innerHeight / 2;

  const palette = ["#FF7EB3", "#FFD166", "#B5A7FF", "#6CE5E8", "#FFFFFF"];
  const ambientStars = [];
  const confettiParticles = [];

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initAmbientStars() {
    ambientStars.length = 0;
    const count = width < 720 ? 20 : 38;
    for (let i = 0; i < count; i++) {
      ambientStars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.2 + 0.8,
        vy: -(Math.random() * 0.28 + 0.08),
        vx: (Math.random() - 0.5) * 0.16,
        alpha: Math.random() * 0.5 + 0.2,
        color: palette[i % palette.length],
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function spawnConfettiBurst(originX, originY, count = 28) {
    if (prefersReducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = Math.random() * 6.5 + 2.5;
      confettiParticles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.4,
        size: Math.random() * 5.5 + 3,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 1,
        decay: Math.random() * 0.018 + 0.014,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.22,
        shape: i % 3 === 0 ? "star" : "pill",
      });
    }
  }

  function drawStar(c, x, y, r, rot) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      c.lineTo(Math.cos(angle) * r * 1.4, Math.sin(angle) * r * 1.4);
      c.lineTo(Math.cos(angle + Math.PI / 4) * r * 0.5, Math.sin(angle + Math.PI / 4) * r * 0.5);
    }
    c.closePath();
    c.fill();
    c.restore();
  }

  function animateCanvas() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    const pxOffset = (pointerX / Math.max(width, 1) - 0.5) * 14;
    const pyOffset = (pointerY / Math.max(height, 1) - 0.5) * 14;

    for (const s of ambientStars) {
      s.y += s.vy;
      s.x += s.vx;
      s.phase += 0.025;
      if (s.y < -10) s.y = height + 10;
      if (s.x < -10) s.x = width + 10;
      if (s.x > width + 10) s.x = -10;

      ctx.globalAlpha = s.alpha * (0.65 + 0.35 * Math.sin(s.phase));
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x + pxOffset * 0.3, s.y + pyOffset * 0.3, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16; // gentle gravity
      p.vx *= 0.985;
      p.rot += p.vRot;
      p.life -= p.decay;

      if (p.life <= 0) {
        confettiParticles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.color;
      if (p.shape === "star") {
        drawStar(ctx, p.x, p.y, p.size, p.rot);
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        ctx.restore();
      }
    }

    ctx.globalAlpha = 1;
    if (!prefersReducedMotion) requestAnimationFrame(animateCanvas);
  }

  if (canvas && ctx) {
    resizeCanvas();
    initAmbientStars();
    window.addEventListener("resize", () => {
      resizeCanvas();
      initAmbientStars();
    });
    if (!prefersReducedMotion) requestAnimationFrame(animateCanvas);
  }

  // --------------------------------------------------------------------------
  // 5. HERO "SAYING HI" WAVING-HAND MOTION GRAPHICS & WAVE COUNTER
  // --------------------------------------------------------------------------
  const wavePoses = document.querySelectorAll(".wave-pose");
  const wavePortraitCard = document.getElementById("wavePortraitCard");
  const hiPopLayer = document.getElementById("hiPopLayer");
  const hiSubLabel = document.getElementById("hiSubLabel");
  const bubbleText = document.getElementById("bubbleText");
  const waveBackBtn = document.getElementById("waveBackBtn");
  const bigCheerBtn = document.getElementById("bigCheerBtn");
  const heroWaveCount = document.getElementById("heroWaveCount");
  const totalWavesDisplay = document.getElementById("totalWavesDisplay");

  let activePose = 0;
  let waveIntervalMs = 460;
  let waveLoopTimer = null;

  function setWavePose(idx) {
    if (wavePoses.length === 0) return;
    activePose = idx % wavePoses.length;
    wavePoses.forEach((img, i) => img.classList.toggle("is-active", i === activePose));
  }

  function runWaveLoop() {
    if (prefersReducedMotion || wavePoses.length < 2) return;
    setWavePose(activePose === 0 ? 1 : 0);
    waveLoopTimer = setTimeout(runWaveLoop, waveIntervalMs);
  }

  if (!prefersReducedMotion && wavePoses.length >= 2) {
    Promise.all(
      Array.from(wavePoses).map((img) =>
        typeof img.decode === "function" ? img.decode().catch(() => {}) : Promise.resolve()
      )
    ).then(() => {
      waveLoopTimer = setTimeout(runWaveLoop, waveIntervalMs);
    });
  }

  const speechMessages = [
    "Hiii! Welcome 👋✨",
    "Tap to say Hi back! 🎀",
    "Wheat noodles next? 🍜",
    "Named for yuvathy.in 🚀",
    "Send a big Hi-5! 🙌",
  ];
  let bubbleIdx = 0;

  setInterval(() => {
    if (!bubbleText || prefersReducedMotion) return;
    bubbleIdx = (bubbleIdx + 1) % speechMessages.length;
    bubbleText.textContent = speechMessages[bubbleIdx];
  }, 3400);

  let waveCount = parseInt(localStorage.getItem("yuvathy_wave_count") || "128", 10);
  function syncWaveCounts() {
    if (heroWaveCount) heroWaveCount.textContent = waveCount;
    if (totalWavesDisplay) totalWavesDisplay.textContent = waveCount;
  }
  syncWaveCounts();

  function spawnHiPopBadges() {
    if (!hiPopLayer || prefersReducedMotion) return;
    const items = ["Hiii! 👋", "✨", "💖", "Hi-5! 🙌", "🌸"];
    items.forEach((txt, idx) => {
      const span = document.createElement("span");
      span.className = "hi-pop-emoji";
      span.textContent = txt;
      span.style.left = `${22 + idx * 14 + (Math.random() * 8 - 4)}%`;
      span.style.bottom = `${24 + Math.random() * 26}%`;
      span.style.animationDelay = `${idx * 65}ms`;
      hiPopLayer.appendChild(span);
      setTimeout(() => span.remove(), 1300);
    });
  }

  function triggerHappyWave(originEl, event) {
    waveCount += 1;
    localStorage.setItem("yuvathy_wave_count", String(waveCount));
    syncWaveCounts();

    waveIntervalMs = 200;
    clearTimeout(waveLoopTimer);
    runWaveLoop();

    wavePortraitCard?.classList.remove("is-excited");
    void wavePortraitCard?.offsetWidth;
    wavePortraitCard?.classList.add("is-excited");
    if (bubbleText) bubbleText.textContent = "Yayy! Hiii back!! 🎉👋";
    if (hiSubLabel) hiSubLabel.textContent = "So happy you waved!";
    spawnHiPopBadges();

    setTimeout(() => {
      waveIntervalMs = 460;
      wavePortraitCard?.classList.remove("is-excited");
      if (hiSubLabel) hiSubLabel.textContent = "Tap to wave back";
    }, 1450);

    let cx = window.innerWidth / 2;
    let cy = window.innerHeight / 2;
    if (event && typeof event.clientX === "number" && event.clientX > 0) {
      cx = event.clientX;
      cy = event.clientY;
    } else if (originEl) {
      const rect = originEl.getBoundingClientRect();
      cx = rect.left + rect.width / 2;
      cy = rect.top + rect.height / 2;
    }
    spawnConfettiBurst(cx, cy, 34);
    playChime(783.99);
    setTimeout(() => playChime(987.77), 85);
  }

  waveBackBtn?.addEventListener("click", (e) => triggerHappyWave(waveBackBtn, e));
  bigCheerBtn?.addEventListener("click", (e) => triggerHappyWave(bigCheerBtn, e));
  wavePortraitCard?.addEventListener("click", (e) => triggerHappyWave(wavePortraitCard, e));
  wavePortraitCard?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerHappyWave(wavePortraitCard, null);
    }
  });

  // --------------------------------------------------------------------------
  // 6. CUSTOM CURSOR, MAGNETIC BUTTONS & 3D TILT STAGE
  // --------------------------------------------------------------------------
  const cursor = document.getElementById("customCursor");
  const cursorLabel = document.getElementById("cursorLabel");
  let cursorX = -100;
  let cursorY = -100;
  const isTouchDevice = window.matchMedia("(hover: none), (pointer: coarse)").matches;

  if (!isTouchDevice && cursor) {
    window.addEventListener("mousemove", (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      cursor.classList.add("is-visible");
    });

    const loopCursor = () => {
      cursorX += (pointerX - cursorX) * 0.22;
      cursorY += (pointerY - cursorY) * 0.22;
      cursor.style.transform = `translate3d(${cursorX - 12}px, ${cursorY - 12}px, 0)`;
      requestAnimationFrame(loopCursor);
    };
    requestAnimationFrame(loopCursor);

    document.querySelectorAll("[data-cursor]").forEach((el) => {
      el.addEventListener("mouseenter", () => {
        const label = el.getAttribute("data-cursor");
        if (label && cursorLabel) {
          cursorLabel.textContent = label;
          cursor.classList.add("has-label");
        }
      });
      el.addEventListener("mouseleave", () => {
        cursor.classList.remove("has-label");
      });
    });

    // Magnetic button pull
    document.querySelectorAll(".magnetic").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const rect = el.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      });
      el.addEventListener("mouseleave", () => {
        el.style.transform = "";
      });
    });

    // 3D Tilt on Bento & Mini Cards
    document.querySelectorAll(".tilt-card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -9;
        const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 9;
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });

    // Parallax stickers inside Hero Stage
    const heroStage = document.getElementById("heroStage");
    const stickers = document.querySelectorAll(".sticker-float[data-parallax]");
    heroStage?.addEventListener("mousemove", (e) => {
      const rect = heroStage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      if (wavePortraitCard) {
        wavePortraitCard.style.transform = `perspective(1000px) rotateY(${nx * 10}deg) rotateX(${ny * -10}deg)`;
      }
      stickers.forEach((st) => {
        const depth = parseFloat(st.getAttribute("data-parallax") || "15");
        st.style.marginLeft = `${nx * depth}px`;
        st.style.marginTop = `${ny * depth}px`;
      });
    });
    heroStage?.addEventListener("mouseleave", () => {
      if (wavePortraitCard) wavePortraitCard.style.transform = "";
      stickers.forEach((st) => {
        st.style.marginLeft = "";
        st.style.marginTop = "";
      });
    });
  }

  // --------------------------------------------------------------------------
  // 7. FOODIE SERIES FILTER PILLS
  // --------------------------------------------------------------------------
  const filterPills = document.querySelectorAll(".filter-pill");
  const foodCards = document.querySelectorAll(".food-card");

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      filterPills.forEach((p) => p.classList.remove("is-active"));
      pill.classList.add("is-active");
      const filter = pill.getAttribute("data-filter");

      foodCards.forEach((card) => {
        const cat = card.getAttribute("data-category");
        const show = filter === "all" || cat === filter;
        card.classList.toggle("is-hidden", !show);
      });
      playChime(659.25);
    });
  });

  // --------------------------------------------------------------------------
  // 8. YOUTUBE SHORTS LIGHTBOX MODAL
  // --------------------------------------------------------------------------
  const videoModal = document.getElementById("videoModal");
  const modalIframe = document.getElementById("modalIframe");
  const modalTitle = document.getElementById("modalTitle");
  const modalYoutubeLink = document.getElementById("modalYoutubeLink");
  const modalClose = document.getElementById("modalClose");
  const modalBackdrop = document.getElementById("modalBackdrop");

  function openShortModal(videoId, title) {
    if (!videoModal || !modalIframe) return;
    if (modalTitle) modalTitle.textContent = title || "Yuvathy Short";
    if (modalYoutubeLink) {
      modalYoutubeLink.href = `https://www.youtube.com/shorts/${videoId}`;
    }
    modalIframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
    videoModal.hidden = false;
    document.body.style.overflow = "hidden";
    playChime(740);
  }

  function closeShortModal() {
    if (!videoModal || !modalIframe) return;
    videoModal.hidden = true;
    modalIframe.src = "";
    document.body.style.overflow = "";
  }

  document.querySelectorAll(".play-short-trigger").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.getAttribute("data-video-id");
      const title = el.getAttribute("data-title");
      if (id) openShortModal(id, title);
    });
  });

  modalClose?.addEventListener("click", closeShortModal);
  modalBackdrop?.addEventListener("click", closeShortModal);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && videoModal && !videoModal.hidden) closeShortModal();
  });

  // --------------------------------------------------------------------------
  // 9. GSAP CHOREOGRAPHY & NUMBER COUNTERS
  // --------------------------------------------------------------------------
  function animateCounters() {
    document.querySelectorAll(".counter").forEach((el) => {
      const target = parseInt(el.getAttribute("data-target") || "0", 10);
      const suffix = el.getAttribute("data-suffix") || "";
      const obj = { val: 0 };
      if (window.gsap) {
        window.gsap.to(obj, {
          val: target,
          duration: 1.5,
          ease: "power2.out",
          onUpdate: () => {
            el.textContent = `${Math.round(obj.val)}${suffix}`;
          },
        });
      } else {
        el.textContent = `${target}${suffix}`;
      }
    });
  }

  let heroEntered = false;
  function runHeroEntrance() {
    if (heroEntered) return;
    heroEntered = true;
    animateCounters();

    if (prefersReducedMotion || !window.gsap) return;
    const g = window.gsap;
    g.fromTo(
      ".reveal-hero",
      { y: 28, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.85, stagger: 0.1, ease: "power3.out", clearProps: "transform" }
    );
  }

  if (window.gsap && window.ScrollTrigger && !prefersReducedMotion) {
    window.gsap.registerPlugin(window.ScrollTrigger);

    window.gsap.fromTo(
      ".bento-card",
      { y: 36, opacity: 0, scale: 0.96 },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.7,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: { trigger: ".bento-grid", start: "top 84%", once: true },
      }
    );

    window.gsap.fromTo(
      ".food-card",
      { y: 30, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.65,
        stagger: 0.07,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: { trigger: ".foodie-rail", start: "top 85%", once: true },
      }
    );

    window.gsap.fromTo(
      "#timelineFill",
      { scaleX: 0 },
      {
        scaleX: 1,
        duration: 1.1,
        ease: "power2.out",
        scrollTrigger: { trigger: ".timeline-wrap", start: "top 80%", once: true },
      }
    );

    window.gsap.fromTo(
      ".milestone-step",
      { y: 26, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.65,
        stagger: 0.12,
        ease: "back.out(1.4)",
        clearProps: "transform",
        scrollTrigger: { trigger: ".timeline-wrap", start: "top 82%", once: true },
      }
    );

    window.gsap.fromTo(
      ".tech-spotlight",
      { y: 36, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.85,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: { trigger: ".tech-spotlight", start: "top 85%", once: true },
      }
    );
  }
})();
