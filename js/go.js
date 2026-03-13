(() => {
  document.body.classList.remove("ready");

  const params = new URLSearchParams(window.location.search);
  const key = (params.get("key") || "").trim();
  const ticket = (params.get("ticket") || "").trim();

  const profiles = window.goProfiles || {};
  const profile = key ? profiles[key] : null;

  const goTitle = document.getElementById("goTitle");
  const goText = document.getElementById("goText");
  const goTarget = document.getElementById("goTarget");
  const goNowBtn = document.getElementById("goNowBtn");
  const goBackBtn = document.getElementById("goBackBtn");

  const GO_STORAGE_PREFIX = "go_ticket_";
  const REDIRECT_STORAGE_PREFIX = "redirect_attempt_";
  const ALLOWED_PARAMS = new Set(["key", "ticket"]);

  let navigationLocked = false;

  function getBackUrl() {
    return (profile && profile.back) || "../../";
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

  function getGoStorageKey(ticketValue) {
    return `${GO_STORAGE_PREFIX}${ticketValue}`;
  }

  function getRedirectStorageKey(attemptValue) {
    return `${REDIRECT_STORAGE_PREFIX}${attemptValue}`;
  }

  function readGoTicketState(ticketValue) {
    if (!ticketValue) return null;

    try {
      const raw = sessionStorage.getItem(getGoStorageKey(ticketValue));
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function writeGoTicketState(ticketValue, state) {
    if (!ticketValue) return;

    try {
      sessionStorage.setItem(getGoStorageKey(ticketValue), JSON.stringify(state));
    } catch {}
  }

  function writeRedirectAttempt(attemptValue, state) {
    if (!attemptValue) return;

    try {
      sessionStorage.setItem(getRedirectStorageKey(attemptValue), JSON.stringify(state));
    } catch {}
  }

  function generateAttempt() {
    try {
      if (window.crypto && crypto.randomUUID) {
        return `att_${crypto.randomUUID().replace(/-/g, "")}`;
      }
    } catch {}

    const randomPart =
      Math.random().toString(36).slice(2) +
      Math.random().toString(36).slice(2);

    return `att_${Date.now().toString(36)}_${randomPart.slice(0, 18)}`;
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

  function hasUnexpectedParams() {
    for (const paramKey of params.keys()) {
      if (!ALLOWED_PARAMS.has(paramKey)) return true;
    }
    return false;
  }

  function markGoTicketUsed() {
    const state = readGoTicketState(ticket);
    if (!state) return;

    state.used = true;
    state.usedAt = Date.now();
    writeGoTicketState(ticket, state);
  }

  function showReady() {
    document.body.classList.add("ready");
  }

  function showError(title, text, backUrl) {
    if (goTitle) goTitle.textContent = title;
    if (goText) goText.textContent = text;
    if (goTarget) goTarget.style.display = "none";

    if (goNowBtn) {
      goNowBtn.style.display = "none";
    }

    if (goBackBtn) {
      goBackBtn.textContent = "Powróć do panelu";
      goBackBtn.href = backUrl;
      goBackBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        replaceTo(backUrl);
      });
    }

    showReady();
  }

  function isSameOriginTarget(target) {
    try {
      const resolved = new URL(target, window.location.href);
      return resolved.origin === window.location.origin;
    } catch {
      return false;
    }
  }

  async function checkTargetExists(target) {
    try {
      const resolved = new URL(target, window.location.href).toString();
      const response = await fetch(resolved, {
        method: "HEAD",
        cache: "no-store"
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  if (!profile || !key || !ticket || hasUnexpectedParams()) {
    replaceTo(getBackUrl());
    return;
  }

  if (isReloadNavigation() || isBackForwardNavigation()) {
    replaceTo(getBackUrl());
    return;
  }

  const ticketState = readGoTicketState(ticket);

  if (!ticketState) {
    replaceTo(getBackUrl());
    return;
  }

  if (ticketState.key !== key || ticketState.ticket !== ticket) {
    replaceTo(getBackUrl());
    return;
  }

  if (ticketState.used || ticketState.opened) {
    replaceTo(getBackUrl());
    return;
  }

  ticketState.opened = true;
  ticketState.openedAt = Date.now();
  writeGoTicketState(ticket, ticketState);

  try {
    history.replaceState({ goGuard: true }, "", window.location.href);
    history.pushState({ goTrap: true }, "", window.location.href);
  } catch {}

  window.addEventListener("pagehide", hidePage);
  window.addEventListener("beforeunload", hidePage);

  window.addEventListener("popstate", () => {
    replaceTo(getBackUrl());
  });

  window.addEventListener("pageshow", (e) => {
    if (e.persisted || isReloadNavigation() || isBackForwardNavigation()) {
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
    const pressed = e.key.toLowerCase();

    if ((e.ctrlKey || e.metaKey) && (pressed === "c" || pressed === "x" || pressed === "a" || pressed === "s" || pressed === "u" || pressed === "r")) {
      e.preventDefault();

      if (pressed === "r") {
        replaceTo(getBackUrl());
      }

      return;
    }

    if (e.key === "F5") {
      e.preventDefault();
      replaceTo(getBackUrl());
    }
  }, true);

  async function run() {
    const fallbackBack = getBackUrl();
    const type = String(profile.type || "direct").trim();

    if (goTarget) {
      goTarget.textContent = profile.name || key;
    }

    if (type === "redirect") {
      const redirectProfile = (profile.profile || "").trim();

      if (!redirectProfile) {
        showError(
          "Nie można otworzyć tej strony",
          "Ta pozycja nie została poprawnie skonfigurowana.",
          fallbackBack
        );
        return;
      }

      const attempt = generateAttempt();
      const payload = {
        profile: redirectProfile,
        attempt,
        issuedAt: Date.now(),
        createdAt: Date.now(),
        unlocked: false,
        unlockedAt: null,
        used: false,
        usedAt: null,
        expired: false,
        expiredAt: null,
        opened: false,
        openedAt: null,
        source: "go",
        goKey: key,
        goTicket: ticket
      };

      writeRedirectAttempt(attempt, payload);
      markGoTicketUsed();

      const redirectUrl = new URL("../redirect/index.html", window.location.href);
      redirectUrl.searchParams.set("profile", redirectProfile);
      redirectUrl.searchParams.set("attempt", attempt);

      replaceTo(redirectUrl.toString());
      return;
    }

    const target = String(profile.target || "").trim();

    if (!target) {
      showError(
        "Nie można otworzyć tej strony",
        "Ta pozycja nie została poprawnie skonfigurowana.",
        fallbackBack
      );
      return;
    }

    if (window.location.protocol !== "file:" && isSameOriginTarget(target)) {
      const exists = await checkTargetExists(target);
      if (!exists) {
        showError(
          "Nie można otworzyć tej strony",
          "Strona mogła zostać przeniesiona lub jest chwilowo niedostępna.",
          fallbackBack
        );
        return;
      }
    }

    markGoTicketUsed();
    replaceTo(target);
  }

  run();
})();
