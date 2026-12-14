(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function readPreference(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function savePreference(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // The controls still work for this visit if storage is blocked.
    }
  }

  // Theme and optional sound effects
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");

  function applyTheme(theme) {
    const daydream = theme === "daydream";
    htmlEl.dataset.theme = theme;
    themeToggle.setAttribute("aria-pressed", String(daydream));
    themeIcon.textContent = daydream ? "🌙" : "☀️";
  }

  applyTheme(readPreference("yuvathy_theme") === "daydream" ? "daydream" : "midnight");
  themeToggle.addEventListener("click", (event) => {
    const next = htmlEl.dataset.theme === "daydream" ? "midnight" : "daydream";
    applyTheme(next);
    savePreference("yuvathy_theme", next);
    celebrateAt(themeToggle, event, 18);
    playChime(next === "daydream" ? 660 : 523.25);
  });

  let soundEnabled = false;
  let audioCtx = null;
  const soundToggle = document.getElementById("soundToggle");
  const soundIcon = document.getElementById("soundIcon");

  soundToggle?.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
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

  // The confetti canvas only draws while a burst is active.
  const canvas = document.getElementById("fxCanvas");
  const ctx = canvas.getContext("2d");
  const palette = ["#FF7EB3", "#FFD166", "#B5A7FF", "#6CE5E8", "#FFFFFF"];
  const confettiParticles = [];
  let confettiFrame = 0;
  let previousFrameTime = 0;

  function resizeCanvas() {
    canvas.hidden = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function stopConfetti() {
    cancelAnimationFrame(confettiFrame);
    confettiFrame = 0;
    previousFrameTime = 0;
    confettiParticles.length = 0;
    canvas.hidden = true;
    canvas.width = canvas.height = 0;
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && confettiFrame) stopConfetti();
  });
  window.addEventListener("resize", () => {
    if (confettiFrame) resizeCanvas();
  });

  function spawnConfettiBurst(originX, originY, count = 28) {
    if (!ctx || reducedMotion.matches || document.hidden) return;
    if (!confettiFrame) resizeCanvas();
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
    if (!confettiFrame) confettiFrame = requestAnimationFrame(animateConfetti);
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

  function celebrateAt(button, event, count) {
    if (reducedMotion.matches) return;
    if (event.detail > 0) {
      spawnConfettiBurst(event.clientX, event.clientY, count);
      return;
    }
    const rect = button.getBoundingClientRect();
    spawnConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, count);
  }

  function animateConfetti(time) {
    const frameStep = previousFrameTime ? Math.min((time - previousFrameTime) / 16.67, 3) : 1;
    previousFrameTime = time;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.x += p.vx * frameStep;
      p.y += p.vy * frameStep;
      p.vy += 0.16 * frameStep;
      p.vx *= 0.985 ** frameStep;
      p.rot += p.vRot * frameStep;
      p.life -= p.decay * frameStep;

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
    if (confettiParticles.length) {
      confettiFrame = requestAnimationFrame(animateConfetti);
    } else {
      stopConfetti();
    }
  }

  // Oil portrait and wave reactions
  const heroStage = document.getElementById("heroStage");
  const portrait = document.getElementById("wavePortraitCard");
  const poseTemplate = document.getElementById("wavePoseTemplate");
  const hiPopLayer = document.getElementById("hiPopLayer");
  const hiSubLabel = document.getElementById("hiSubLabel");
  const bubbleText = document.getElementById("bubbleText");
  const waveCounts = [document.getElementById("heroWaveCount"), document.getElementById("totalWavesDisplay")];
  const welcomeMessage = bubbleText.textContent;
  const wavePrompt = hiSubLabel.textContent;
  let poseRequested = false;
  let reactionTimer;
  const storedCount = Number.parseInt(readPreference("yuvathy_wave_count"), 10);
  let waveCount = Number.isSafeInteger(storedCount) && storedCount >= 0 ? storedCount : 128;

  async function loadAlternatePose() {
    if (poseRequested || reducedMotion.matches) return;
    poseRequested = true;
    const firstPose = poseTemplate.previousElementSibling;
    const secondPose = poseTemplate.content.firstElementChild.cloneNode(true);
    poseTemplate.after(secondPose);
    try {
      await Promise.all([firstPose.decode(), secondPose.decode()]);
      portrait.classList.add("has-wave-poses");
    } catch {
      secondPose.remove();
    }
  }

  function updateWaveCounts() {
    waveCounts.forEach((label) => {
      label.textContent = waveCount;
    });
  }
  updateWaveCounts();

  function triggerHappyWave(event) {
    waveCount += 1;
    savePreference("yuvathy_wave_count", String(waveCount));
    updateWaveCounts();

    bubbleText.textContent = "Yayy! Hiii back!! 🎉👋";
    hiSubLabel.textContent = "So happy you waved!";
    if (!reducedMotion.matches && heroStage.classList.contains("is-in-view")) {
      portrait.classList.add("is-excited");
      if (!hiPopLayer.hasChildNodes()) {
        ["Hiii! 👋", "✨", "💖", "Hi-5! 🙌", "🌸"].forEach((text, index) => {
          const badge = document.createElement("span");
          badge.className = "hi-pop-emoji";
          badge.textContent = text;
          badge.style.left = `${22 + index * 14}%`;
          badge.style.bottom = `${24 + Math.random() * 26}%`;
          badge.style.animationDelay = `${index * 65}ms`;
          hiPopLayer.append(badge);
        });
      }
    }

    clearTimeout(reactionTimer);
    reactionTimer = setTimeout(() => {
      portrait.classList.remove("is-excited");
      hiPopLayer.replaceChildren();
      bubbleText.textContent = welcomeMessage;
      hiSubLabel.textContent = wavePrompt;
    }, 1450);

    celebrateAt(event.currentTarget, event, 34);
    if (soundEnabled) {
      playChime(783.99);
      setTimeout(() => playChime(987.77), 85);
    }
  }

  ["portraitWaveBtn", "waveBackBtn", "bigCheerBtn"].forEach((id) => {
    document.getElementById(id).addEventListener("click", triggerHappyWave);
  });

  // Pause recurring motion away from the viewport. Section entrances only run once.
  const motionRegions = document.querySelectorAll(".hero, .hero-stage, .marquee-band");
  const revealRegions = document.querySelectorAll(".bento-grid, .foodie-rail, .timeline-wrap, .tech-spotlight");
  if ("IntersectionObserver" in window) {
    const motionObserver = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        target.classList.toggle("is-in-view", isIntersecting);
        if (target === heroStage && isIntersecting) loadAlternatePose();
      });
    });
    motionRegions.forEach((region) => motionObserver.observe(region));

    if (!reducedMotion.matches) {
      const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
          if (!isIntersecting) return;
          target.classList.add("is-revealed");
          revealObserver.unobserve(target);
        });
      }, { threshold: 0.1 });
      revealRegions.forEach((region) => revealObserver.observe(region));
    }
  } else {
    motionRegions.forEach((region) => region.classList.add("is-in-view"));
    loadAlternatePose();
  }

  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches && confettiFrame) stopConfetti();
    if (heroStage.classList.contains("is-in-view")) loadAlternatePose();
  });

  // Food series filters
  const filterPills = document.querySelectorAll(".filter-pill");
  const foodCards = document.querySelectorAll(".food-card");

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      filterPills.forEach((option) => {
        const selected = option === pill;
        option.classList.toggle("is-active", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      const filter = pill.getAttribute("data-filter");

      foodCards.forEach((card) => {
        const cat = card.getAttribute("data-category");
        const show = filter === "all" || cat === filter;
        card.classList.toggle("is-hidden", !show);
      });
      playChime(659.25);
    });
  });

  // YouTube only loads when a short is opened.
  const videoModal = document.getElementById("videoModal");
  const modalIframe = document.getElementById("modalIframe");
  const modalTitle = document.getElementById("modalTitle");
  const modalYoutubeLink = document.getElementById("modalYoutubeLink");
  const modalClose = document.getElementById("modalClose");

  document.querySelectorAll(".play-short-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const { videoId, title } = trigger.dataset;
      modalTitle.textContent = title;
      modalYoutubeLink.href = `https://www.youtube.com/shorts/${videoId}`;
      modalIframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
      videoModal.showModal();
      playChime(740);
    });
    if (trigger.matches('[role="button"]')) {
      trigger.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        if (!event.repeat) trigger.click();
      });
    }
  });

  modalClose.addEventListener("click", () => videoModal.close());
  videoModal.addEventListener("click", (event) => {
    if (event.target === videoModal) videoModal.close();
  });
  videoModal.addEventListener("close", () => {
    if (!videoModal.open) modalIframe.removeAttribute("src");
  });
})();
