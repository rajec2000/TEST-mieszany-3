(() => {
  document.body.classList.remove("ready");

  const params = new URLSearchParams(window.location.search);

  const profileKey = (params.get("profile") || "").trim();
  const attempt = (params.get("attempt") || "").trim();

  const profiles = window.redirectProfiles || {};
  const profile = profileKey ? profiles[profileKey] : null;

  const STORAGE_PREFIX = "redirect_attempt_";
  const TIMEOUT_ENTRY_PREFIX = "timeout_entry_";
  const ALLOWED_PARAMS = new Set(["profile", "attempt"]);

  const pageTitle = document.getElementById("pageTitle");
  const targetText = document.getElementById("targetText");
  const docName = document.getElementById("docName");
  const docSection = document.getElementById("docSection");
  const timerText = document.getElementById("timerText");
  const timerUnit = document.getElementById("timerUnit");
  const subtitleText = document.getElementById("subtitleText");
  const enterBtn = document.getElementById("enterBtn");
  const btnText = document.getElementById("btnText");
  const counterRing = document.getElementById("counterRing");
  const counterNote = document.getElementById("counterNote");
  const helperText = document.getElementById("helperText");
  const copyBtn = document.getElementById("copyBtn");

  const badge = document.getElementById("badge");
  const badgeDot = document.getElementById("badgeDot");

  let finished = false;
  let navigationLocked = false;
  let autoExpireTimer = null;
  let autoExpireInterval = null;
  let autoExpireLeft = 0;

  function getStorageKey(attemptValue) {
    return `${STORAGE_PREFIX}${attemptValue}`;
  }

  function getTimeoutEntryKey(profileValue, attemptValue, reasonValue) {
    return `${TIMEOUT_ENTRY_PREFIX}${profileValue || "none"}_${attemptValue || "none"}_${reasonValue || "none"}`;
  }

  function allowTimeoutView(reason) {
    try {
      sessionStorage.setItem(
        getTimeoutEntryKey(profileKey, attempt, reason),
        JSON.stringify({
          profile: profileKey,
          attempt,
          reason,
          createdAt: Date.now(),
          consumed: false
        })
      );
    } catch {}
  }

  function getBackUrl() {
    return (profile && profile.back) || "../../";
  }

  function hidePage() {
    document.body.classList.remove("ready");
  }

  function navigateReplace(url) {
    hidePage();

    try {
      window.location.replace(url);
    } catch {
      window.location.href = url;
    }
  }

  function readAttemptState(attemptValue) {
    if (!attemptValue) return null;

    try {
      const raw = sessionStorage.getItem(getStorageKey(attemptValue));
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function writeAttemptState(attemptValue, state) {
    if (!attemptValue) return;

    try {
      sessionStorage.setItem(getStorageKey(attemptValue), JSON.stringify(state));
    } catch {}
  }

  function buildTimeoutUrl(reason) {
    const url = new URL("../timeout/index.html", window.location.href);

    if (profileKey) url.searchParams.set("profile", profileKey);
    if (attempt) url.searchParams.set("attempt", attempt);
    if (reason) url.searchParams.set("reason", reason);

    const backUrl = getBackUrl();
    if (backUrl) url.searchParams.set("back", backUrl);

    return url.toString();
  }

  function stopAllTimers() {
    clearTimeout(autoExpireTimer);
    clearInterval(autoExpireInterval);
    autoExpireTimer = null;
    autoExpireInterval = null;
  }

  function notifyTestOpener(status, extra = {}) {
    try {
      if (!window.opener || window.opener.closed) return;
      window.opener.postMessage({
        source: "redirect-test",
        status,
        profile: profileKey,
        attempt,
        ...extra
      }, window.location.origin);
    } catch {}
  }

  function goTimeout(reason) {
    if (navigationLocked) return;
    navigationLocked = true;
    stopAllTimers();
    notifyTestOpener("redirect-timeout", { reason });
    allowTimeoutView(reason);
    navigateReplace(buildTimeoutUrl(reason));
  }

  function goPanel() {
    if (navigationLocked) return;
    navigationLocked = true;
    stopAllTimers();
    notifyTestOpener("redirect-panel");
    navigateReplace(getBackUrl());
  }

  function hasUnexpectedParams() {
    for (const key of params.keys()) {
      if (!ALLOWED_PARAMS.has(key)) return true;
    }
    return false;
  }

  function getNavigationType() {
    try {
      const navEntries = performance.getEntriesByType("navigation");
      if (navEntries && navEntries.length) {
        return navEntries[0].type || "";
      }

      if (performance.navigation) {
        if (performance.navigation.type === 1) return "reload";
        if (performance.navigation.type === 2) return "back_forward";
      }
    } catch {}

    return "";
  }

  function isReloadNavigation() {
    return getNavigationType() === "reload";
  }

  function isBackForwardNavigation() {
    return getNavigationType() === "back_forward";
  }

  if (!profileKey || !attempt || !profile || !profile.target) {
    goTimeout("invalid");
    return;
  }

  if (hasUnexpectedParams()) {
    goTimeout("invalid");
    return;
  }

  const state = readAttemptState(attempt);

  if (!state) {
    goTimeout("invalid");
    return;
  }

  if (state.profile !== profileKey || state.attempt !== attempt || state.source !== "panel") {
    goTimeout("invalid");
    return;
  }

  if (state.used) {
    goTimeout("used");
    return;
  }

  if (state.expired) {
    goTimeout("expired");
    return;
  }

  if (isReloadNavigation()) {
    goTimeout("reload");
    return;
  }

  if (isBackForwardNavigation()) {
    goPanel();
    return;
  }

  if (state.opened) {
    goPanel();
    return;
  }

  state.opened = true;
  state.openedAt = Date.now();
  writeAttemptState(attempt, state);

  const TARGET_URL = profile.target;
  const PAGE_TITLE = profile.title || "Przekierowanie";
  const DOC_NAME = profile.name || "Nieznany link";
  const DOC_SECTION = profile.section || "Brak dodatkowego opisu";

  const START_SECONDS = (() => {
    const v = parseInt(profile.timeout, 10);
    return Number.isFinite(v) && v > 0 ? v : 5;
  })();

  const AUTO_EXPIRE_SECONDS = (() => {
    const v = parseInt(profile.expire, 10);
    return Number.isFinite(v) && v > 0 ? v : 20;
  })();

  if (pageTitle) pageTitle.textContent = PAGE_TITLE;
  if (targetText) pageTitle && (targetText.textContent = TARGET_URL);
  if (docName) docName.textContent = DOC_NAME;
  if (docSection) docSection.textContent = DOC_SECTION;

  if (helperText) {
    helperText.textContent = "Za chwilę będzie można przejść dalej.";
  }

  if (counterNote) {
    counterNote.textContent = "Po zakończeniu odliczania przycisk zostanie odblokowany. Będzie można przejść dalej.";
  }

  try {
    history.replaceState({ redirectGuard: true }, "", window.location.href);
    history.pushState({ redirectTrap: true }, "", window.location.href);
  } catch {}

  window.addEventListener("pagehide", () => {
    hidePage();
  });

  window.addEventListener("beforeunload", () => {
    hidePage();
  });

  window.addEventListener("popstate", () => {
    goPanel();
  });

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      goPanel();
      return;
    }

    if (isReloadNavigation()) {
      goTimeout("reload");
      return;
    }

    if (isBackForwardNavigation()) {
      goPanel();
    }
  });

  document.addEventListener("selectstart", (e) => {
    e.preventDefault();
  }, true);

  document.addEventListener("copy", (e) => {
    e.preventDefault();
  }, true);

  document.addEventListener("cut", (e) => {
    e.preventDefault();
  }, true);

  document.addEventListener("contextmenu", (e) => {
    e.preventDefault();
  }, true);

  document.addEventListener("dragstart", (e) => {
    e.preventDefault();
  }, true);

  document.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();

    if ((e.ctrlKey || e.metaKey) && (key === "c" || key === "x" || key === "a" || key === "s" || key === "u" || key === "r")) {
      e.preventDefault();

      if (key === "r") {
        goTimeout("reload");
      }
    }

    if (e.key === "F5") {
      e.preventDefault();
      goTimeout("reload");
    }
  }, true);

  function bindPressing(el, releaseDelay = 70) {
    if (!el || el.__pressBound) return;
    el.__pressBound = true;

    const clear = () => {
      clearTimeout(el.__pressTimer);
      el.classList.remove("pressing");
    };

    el.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      clearTimeout(el.__pressTimer);
      el.classList.add("pressing");
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
    });

    el.addEventListener("pointerup", () => {
      clearTimeout(el.__pressTimer);
      el.__pressTimer = setTimeout(() => {
        el.classList.remove("pressing");
      }, releaseDelay);
    });

    el.addEventListener("pointercancel", clear);
    el.addEventListener("lostpointercapture", clear);
    el.addEventListener("pointerleave", clear, { passive: true });
    el.addEventListener("dragstart", clear, true);
  }

  bindPressing(copyBtn, 85);
  bindPressing(enterBtn, 45);

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}

    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "true");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.top = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      return true;
    } catch {}

    return false;
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();

      await copyText(TARGET_URL);

      copyBtn.classList.remove("show-toast");
      void copyBtn.offsetWidth;
      copyBtn.classList.add("show-toast");

      clearTimeout(copyBtn._toastTimer);
      copyBtn._toastTimer = setTimeout(() => {
        copyBtn.classList.remove("show-toast");
      }, 900);
    });
  }

  function secondsLabel(n) {
    if (n === 1) return "sekundę";
    if (n >= 2 && n <= 4) return "sekundy";
    return "sekund";
  }

  function markExpired() {
    const current = readAttemptState(attempt);
    if (!current) return;

    current.expired = true;
    current.expiredAt = Date.now();
    writeAttemptState(attempt, current);
  }

  function updateAutoExpireText(seconds) {
    if (!counterNote) return;
    counterNote.textContent = `Masz jeszcze ${seconds} s na przejście dalej.`;
  }

  function startAutoExpire() {
    stopAllTimers();

    autoExpireLeft = AUTO_EXPIRE_SECONDS;
    updateAutoExpireText(autoExpireLeft);

    autoExpireInterval = setInterval(() => {
      autoExpireLeft -= 1;

      if (autoExpireLeft <= 0) {
        stopAllTimers();
        markExpired();
        goTimeout("expired");
        return;
      }

      updateAutoExpireText(autoExpireLeft);
    }, 1000);

    autoExpireTimer = setTimeout(() => {
      markExpired();
      goTimeout("expired");
    }, AUTO_EXPIRE_SECONDS * 1000);
  }

  const duration = START_SECONDS * 1000;
  const startTime = performance.now();

  function animateTimer(now) {
    if (navigationLocked) return;

    const elapsed = Math.min(now - startTime, duration);
    const progress = elapsed / duration;
    const left = duration - elapsed;
    const sec = Math.max(0, Math.ceil(left / 1000));

    if (counterRing) {
      counterRing.style.setProperty("--p", progress.toFixed(4));
    }

    if (timerText) {
      timerText.textContent = progress < 1 ? `${sec}s` : "0s";
    }

    if (progress < 1) {
      if (btnText) btnText.textContent = `Poczekaj ${sec} ${secondsLabel(sec)}`;
      requestAnimationFrame(animateTimer);
      return;
    }

    finished = true;

    const current = readAttemptState(attempt);
    if (!current || current.profile !== profileKey || current.attempt !== attempt) {
      goTimeout("state");
      return;
    }

    if (current.used) {
      goTimeout("used");
      return;
    }

    if (current.expired) {
      goTimeout("expired");
      return;
    }

    current.unlocked = true;
    current.unlockedAt = Date.now();
    writeAttemptState(attempt, current);

    if (enterBtn) {
      enterBtn.classList.add("enabled");
      enterBtn.href = "javascript:void(0)";
      enterBtn.setAttribute("aria-disabled", "false");
    }

    if (btnText) btnText.textContent = "Przejdź dalej";
    if (timerText) timerText.textContent = "0s";
    if (timerUnit) timerUnit.textContent = "gotowe";
    if (subtitleText) subtitleText.textContent = "Odliczanie zakończone. Możesz przejść dalej.";
    if (helperText) helperText.textContent = "Możesz teraz przejść dalej.";

    startAutoExpire();
  }

  requestAnimationFrame(animateTimer);

  const clamp = (v, m) => (v > m ? m : (v < -m ? -m : v));

  let active = false;
  let currentX = 0;
  let currentY = 0;
  let targetX = 0;
  let targetY = 0;

  const scale = 1.15;
  const radius = 20;
  const padding = 2;
  const smooth = 0.18;

  if (badgeDot && badge) {
    badgeDot.addEventListener("mouseenter", () => {
      active = true;
    });

    badge.addEventListener("mouseleave", () => {
      active = false;
      targetX = 0;
      targetY = 0;
    });

    badge.addEventListener("mousemove", (e) => {
      if (!active) return;

      const rect = badge.getBoundingClientRect();
      const halfBadge = rect.width / 2;
      const halfDot = (badgeDot.offsetWidth * scale) / 2;
      const max = halfBadge - halfDot - padding;
      const mx = e.clientX - (rect.left + halfBadge);
      const my = e.clientY - (rect.top + halfBadge);

      let vx = currentX - mx;
      let vy = currentY - my;
      const dist = Math.hypot(vx, vy) || 0.001;

      if (dist > radius) {
        targetX = 0;
        targetY = 0;
        return;
      }

      vx /= dist;
      vy /= dist;

      const force = (1 - dist / radius) * max;
      targetX = clamp(vx * force, max);
      targetY = clamp(vy * force, max);
    });

    function animateBadge() {
      currentX += (targetX - currentX) * smooth;
      currentY += (targetY - currentY) * smooth;
      badgeDot.style.transform = `translate(calc(-50% + ${currentX}px), calc(-50% + ${currentY}px)) scale(${active ? scale : 1})`;
      requestAnimationFrame(animateBadge);
    }

    animateBadge();
  }

  if (enterBtn) {
    enterBtn.addEventListener("click", (e) => {
      e.preventDefault();

      if (!finished || navigationLocked || enterBtn.getAttribute("aria-disabled") === "true") {
        return;
      }

      const current = readAttemptState(attempt);

      if (!current || current.profile !== profileKey || current.attempt !== attempt) {
        goTimeout("state");
        return;
      }

      if (current.used) {
        goTimeout("used");
        return;
      }

      if (current.expired) {
        goTimeout("expired");
        return;
      }

      if (!current.unlocked) {
        goTimeout("state");
        return;
      }

      current.used = true;
      current.usedAt = Date.now();
      writeAttemptState(attempt, current);

      navigationLocked = true;
      stopAllTimers();
      notifyTestOpener("redirect-success", { target: TARGET_URL });
      navigateReplace(TARGET_URL);
    });
  }

  document.body.classList.add("ready");
})();