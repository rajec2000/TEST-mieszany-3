(() => {
  document.body.classList.remove("ready");

  const params = new URLSearchParams(window.location.search);

  const profileKey = (params.get("profile") || "").trim();
  const attempt = (params.get("attempt") || "").trim();
  const reason = (params.get("reason") || "").trim();
  const backParam = (params.get("back") || "").trim();

  const profiles = window.redirectProfiles || {};
  const profile = profileKey ? profiles[profileKey] : null;

  const STORAGE_PREFIX = "redirect_attempt_";
  const TIMEOUT_VIEW_PREFIX = "timeout_view_";
  const TIMEOUT_ENTRY_PREFIX = "timeout_entry_";
  const ALLOWED_PARAMS = new Set(["profile", "attempt", "reason", "back"]);

  const titleEl = document.getElementById("timeoutTitle");
  const subtitleEl = document.getElementById("timeoutSubtitle");
  const messageEl = document.getElementById("timeoutMessage");
  const retryBtn = document.getElementById("retryBtn");
  const backBtn = document.getElementById("backBtn");

  let navigationLocked = false;

  function getStorageKey(attemptValue) {
    return `${STORAGE_PREFIX}${attemptValue}`;
  }

  function getTimeoutViewKey(profileValue, attemptValue, reasonValue) {
    return `${TIMEOUT_VIEW_PREFIX}${profileValue || "none"}_${attemptValue || "none"}_${reasonValue || "none"}`;
  }

  function getTimeoutEntryKey(profileValue, attemptValue, reasonValue) {
    return `${TIMEOUT_ENTRY_PREFIX}${profileValue || "none"}_${attemptValue || "none"}_${reasonValue || "none"}`;
  }

  function getBackUrl() {
    if (profile && profile.back) return profile.back;
    if (backParam) return backParam;
    return "../../";
  }

  function hidePage() {
    document.body.classList.remove("ready");
  }

  function replaceTo(url) {
    if (navigationLocked) return;
    navigationLocked = true;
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

  function markTimeoutShown() {
    try {
      sessionStorage.setItem(getTimeoutViewKey(profileKey, attempt, reason), String(Date.now()));
    } catch {}
  }

  function wasTimeoutShown() {
    try {
      return !!sessionStorage.getItem(getTimeoutViewKey(profileKey, attempt, reason));
    } catch {
      return false;
    }
  }

  function readTimeoutEntry() {
    try {
      const raw = sessionStorage.getItem(getTimeoutEntryKey(profileKey, attempt, reason));
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function consumeTimeoutEntry() {
    const entry = readTimeoutEntry();
    if (!entry) return false;
    if (entry.consumed) return false;

    entry.consumed = true;
    entry.consumedAt = Date.now();

    try {
      sessionStorage.setItem(getTimeoutEntryKey(profileKey, attempt, reason), JSON.stringify(entry));
      return true;
    } catch {
      return false;
    }
  }

  function generateAttemptToken() {
    try {
      if (window.crypto && crypto.randomUUID) {
        return `att_${crypto.randomUUID().replace(/-/g, "")}`;
      }
    } catch {}

    return `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
  }

  function createRetryAttempt() {
    if (!profileKey || !profile || !profile.target) {
      replaceTo(getBackUrl());
      return;
    }

    const nextAttempt = generateAttemptToken();
    const now = Date.now();

    const nextState = {
      profile: profileKey,
      attempt: nextAttempt,
      source: "timeout",
      issuedAt: now,
      createdAt: now,
      opened: false,
      openedAt: null,
      unlocked: false,
      unlockedAt: null,
      used: false,
      usedAt: null,
      expired: false,
      expiredAt: null
    };

    writeAttemptState(nextAttempt, nextState);

    const url = new URL("../redirect/index.html", window.location.href);
    url.searchParams.set("profile", profileKey);
    url.searchParams.set("attempt", nextAttempt);

    replaceTo(url.toString());
  }

  if (hasUnexpectedParams()) {
    replaceTo(getBackUrl());
    return;
  }

  if (isReloadNavigation()) {
    replaceTo(getBackUrl());
    return;
  }

  if (!consumeTimeoutEntry()) {
    replaceTo(getBackUrl());
    return;
  }

  if (isBackForwardNavigation() && wasTimeoutShown()) {
    replaceTo(getBackUrl());
    return;
  }

  if (wasTimeoutShown()) {
    replaceTo(getBackUrl());
    return;
  }

  markTimeoutShown();

  try {
    history.replaceState({ timeoutGuard: true }, "", window.location.href);
    history.pushState({ timeoutTrap: true }, "", window.location.href);
  } catch {}

  window.addEventListener("pagehide", hidePage);
  window.addEventListener("beforeunload", hidePage);

  window.addEventListener("popstate", () => {
    replaceTo(getBackUrl());
  });

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      replaceTo(getBackUrl());
      return;
    }

    if (isReloadNavigation()) {
      replaceTo(getBackUrl());
      return;
    }

    if (isBackForwardNavigation()) {
      replaceTo(getBackUrl());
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
        replaceTo(getBackUrl());
      }

      return;
    }

    if (e.key === "F5") {
      e.preventDefault();
      replaceTo(getBackUrl());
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

  bindPressing(retryBtn, 45);
  bindPressing(backBtn, 45);

  const reasonMap = {
    invalid: {
      subtitle: "Nieprawidłowe wejście",
      title: "Nie udało się rozpocząć przekierowania",
      message: "Ten link jest nieprawidłowy albo nie zawiera kompletnych danych. Rozpocznij nową próbę z poziomu panelu."
    },
    state: {
      subtitle: "Błąd stanu",
      title: "Nie udało się potwierdzić tej próby",
      message: "Stan tej próby nie zgadza się z oczekiwanym przebiegiem. Rozpocznij nowe przekierowanie z panelu."
    },
    used: {
      subtitle: "Próba została wykorzystana",
      title: "Ta próba przekierowania jest już zużyta",
      message: "To jednorazowe wejście zostało już wykorzystane. Aby przejść dalej, rozpocznij nową próbę."
    },
    expired: {
      subtitle: "Przekroczono czas",
      title: "Czas tej próby przekierowania minął",
      message: "Ta próba wygasła przed ukończeniem. Możesz utworzyć nową próbę i spróbować ponownie."
    },
    reload: {
      subtitle: "Odświeżenie przerwało próbę",
      title: "Odświeżenie unieważniło przekierowanie",
      message: "Ta strona pośrednia nie obsługuje odświeżania. Rozpocznij nową próbę, aby przejść dalej."
    },
    back: {
      subtitle: "Powrót nie jest już dostępny",
      title: "Nie można wrócić do tej próby",
      message: "Ta strona pośrednia była już wcześniej otwarta. Wróć do panelu i rozpocznij nowe wejście."
    }
  };

  const content = reasonMap[reason] || {
    subtitle: "Przerwane przekierowanie",
    title: "Nie udało się ukończyć przekierowania",
    message: "Ta próba przekierowania nie została ukończona. Możesz spróbować ponownie albo wrócić do panelu."
  };

  if (subtitleEl) subtitleEl.textContent = content.subtitle;
  if (titleEl) titleEl.textContent = content.title;
  if (messageEl) messageEl.textContent = content.message;

  const backUrl = getBackUrl();

  if (backBtn) {
    backBtn.setAttribute("href", backUrl);
    backBtn.addEventListener("click", (e) => {
      e.preventDefault();
      replaceTo(backUrl);
    });
  }

  if (retryBtn) {
    retryBtn.addEventListener("click", (e) => {
      e.preventDefault();

      const state = readAttemptState(attempt);
      if (state && attempt) {
        state.expired = true;
        state.expiredAt = state.expiredAt || Date.now();
        writeAttemptState(attempt, state);
      }

      createRetryAttempt();
    });
  }

  document.body.classList.add("ready");
})();
