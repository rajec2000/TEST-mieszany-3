(() => {
  const runTestsBtn = document.getElementById("runTestsBtn");
  const resultsList = document.getElementById("resultsList");
  const resultsNote = document.getElementById("resultsNote");
  const statusTitle = document.getElementById("statusTitle");
  const statusText = document.getElementById("statusText");

  const summaryAll = document.getElementById("summaryAll");
  const summaryOk = document.getElementById("summaryOk");
  const summaryWarn = document.getElementById("summaryWarn");
  const summaryErr = document.getElementById("summaryErr");

  const redirectTestInput = document.getElementById("redirectTestInput");
  const runRedirectTestBtn = document.getElementById("runRedirectTestBtn");
  const redirectTestStatus = document.getElementById("redirectTestStatus");

  const goProfiles = window.goProfiles || {};
  const redirectProfiles = window.redirectProfiles || {};

  let activeManualTest = null;

  function setStatus(title, text) {
    if (statusTitle) statusTitle.textContent = title;
    if (statusText) statusText.textContent = text;
  }

  function updateSummary(items) {
    const all = items.length;
    const ok = items.filter((item) => item.level === "ok").length;
    const warn = items.filter((item) => item.level === "warn").length;
    const err = items.filter((item) => item.level === "err").length;

    if (summaryAll) summaryAll.textContent = String(all);
    if (summaryOk) summaryOk.textContent = String(ok);
    if (summaryWarn) summaryWarn.textContent = String(warn);
    if (summaryErr) summaryErr.textContent = String(err);
  }

  function setManualStatus(kind, text) {
    if (!redirectTestStatus) return;
    redirectTestStatus.className = `redirect-test-status ${kind || ""}`.trim();
    redirectTestStatus.textContent = text;
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function renderResults(items) {
    resultsList.innerHTML = "";

    if (!items.length) {
      resultsList.innerHTML = '<div class="result-card"><div class="result-title">Brak wyników</div></div>';
      if (resultsNote) resultsNote.textContent = "Brak danych";
      updateSummary([]);
      return;
    }

    const html = items.map((item) => {
      const rows = [
        ["Typ", item.typeLabel],
        ["Tekst", item.text],
        ["Href", `<code>${escapeHtml(item.href)}</code>`],
        ["Szczegóły", escapeHtml(item.details)]
      ];

      if (item.modeLabel) rows.push(["Tryb", escapeHtml(item.modeLabel)]);
      if (item.key) rows.push(["Key", `<code>${escapeHtml(item.key)}</code>`]);
      if (item.profile) rows.push(["Profil", `<code>${escapeHtml(item.profile)}</code>`]);
      if (item.target) rows.push(["Target", `<code>${escapeHtml(item.target)}</code>`]);
      if (item.check) rows.push(["Wynik testu", escapeHtml(item.check)]);

      return `
        <article class="result-card ${item.level}">
          <div class="result-top">
            <h3 class="result-title">${escapeHtml(item.title)}</h3>
            <span class="badge ${item.level}">${escapeHtml(item.badge)}</span>
          </div>
          <div class="result-grid">
            ${rows.map(([label, value]) => `
              <div class="result-label">${escapeHtml(label)}</div>
              <div class="result-value">${value}</div>
            `).join("")}
          </div>
        </article>
      `;
    }).join("");

    resultsList.innerHTML = html;
    if (resultsNote) resultsNote.textContent = `Sprawdzono ${items.length} pozycji`;
    updateSummary(items);
  }

  function normalizeUrl(url) {
    return new URL(url, window.location.href).toString();
  }

  function getNavigationType(href, classes) {
    const url = new URL(href, window.location.href);

    if (classes.includes("redirect-link")) {
      return "redirect";
    }

    if (url.pathname.includes("/pages/go/index.html")) {
      return "go";
    }

    return "direct";
  }

  async function fetchHtmlDocument(url) {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Nie udało się pobrać pliku: ${response.status}`);
    }

    const text = await response.text();
    const parser = new DOMParser();
    return parser.parseFromString(text, "text/html");
  }

  async function checkSameOriginTarget(target) {
    try {
      const resolved = new URL(target, window.location.href).toString();
      const response = await fetch(resolved, {
        method: "HEAD",
        cache: "no-store"
      });

      if (response.ok) {
        return { ok: true, text: `OK (${response.status})` };
      }

      return { ok: false, text: `Błąd HTTP ${response.status}` };
    } catch {
      return { ok: false, text: "Nie udało się sprawdzić strony" };
    }
  }

  function createBaseResult(anchor) {
    const href = anchor.getAttribute("href") || "";
    const text = (anchor.querySelector(".link-text")?.textContent || anchor.textContent || "").trim();
    const classes = [...anchor.classList];
    const navType = getNavigationType(href, classes);

    return {
      title: text || "Bez nazwy",
      text: text || "—",
      href,
      level: "ok",
      badge: "OK",
      details: "Link wygląda poprawnie.",
      typeLabel:
        navType === "redirect" ? "Redirect" :
        navType === "go" ? "Szybkie przekierowanie" :
        "Bezpośredni link",
      modeLabel: "",
      navigationType: navType,
      classes,
      key: "",
      profile: "",
      target: "",
      check: ""
    };
  }

  async function testDirectLink(anchor) {
    const result = createBaseResult(anchor);
    const href = anchor.getAttribute("href") || "";
    result.target = href;
    result.modeLabel = "Wewnętrzna";

    const resolved = normalizeUrl(href);
    const check = await checkSameOriginTarget(resolved);
    result.check = check.text;

    if (!check.ok) {
      result.level = "err";
      result.badge = "Błąd";
      result.details = "Nie udało się otworzyć bezpośredniej strony.";
    }

    return result;
  }

  async function testGoLink(anchor) {
    const result = createBaseResult(anchor);
    const href = anchor.getAttribute("href") || "";
    const url = new URL(href, window.location.href);
    const key = (url.searchParams.get("key") || anchor.getAttribute("data-key") || "").trim();

    result.key = key;

    if (!key) {
      result.level = "err";
      result.badge = "Błąd";
      result.details = "Brak parametru key w linku.";
      result.check = "Nie znaleziono key";
      return result;
    }

    const profile = goProfiles[key];

    if (!profile) {
      result.level = "err";
      result.badge = "Błąd";
      result.details = "Brak wpisu key w go-profiles.js.";
      result.check = "Nie znaleziono profilu go";
      return result;
    }

    if (profile.type === "direct") {
      result.modeLabel = "Wewnętrzna";

      if (!profile.target) {
        result.level = "err";
        result.badge = "Błąd";
        result.details = "Profil go typu direct nie ma targetu.";
        result.check = "Brak targetu";
        return result;
      }

      result.target = profile.target;

      const resolvedTarget = normalizeUrl(profile.target);
      const check = await checkSameOriginTarget(resolvedTarget);
      result.check = check.text;

      if (!check.ok) {
        result.level = "err";
        result.badge = "Błąd";
        result.details = "Profil go istnieje, ale docelowa strona nie odpowiada.";
        return result;
      }

      result.details = "Profil go direct istnieje i docelowa strona odpowiada.";
      return result;
    }

    if (profile.type === "redirect") {
      result.modeLabel = "Zewnętrzna przez redirect";
      result.profile = String(profile.profile || "").trim();

      if (!result.profile) {
        result.level = "err";
        result.badge = "Błąd";
        result.details = "Profil go typu redirect nie ma pola profile.";
        result.check = "Brak profilu redirect";
        return result;
      }

      const redirectProfile = redirectProfiles[result.profile];
      if (!redirectProfile || !redirectProfile.target) {
        result.level = "err";
        result.badge = "Błąd";
        result.details = "Profil go wskazuje redirect, ale nie znaleziono poprawnego profilu w redirect-profiles.js.";
        result.check = "Brak profilu redirect";
        return result;
      }

      result.target = redirectProfile.target;

      try {
        const resolved = new URL(redirectProfile.target, window.location.href);
        if (resolved.origin !== window.location.origin) {
          result.level = "warn";
          result.badge = "Ostrzeżenie";
          result.details = "Profil go redirect istnieje. Link zewnętrzny nie został sprawdzony automatycznie przez ograniczenia przeglądarki.";
          result.check = "Pominięto test zewnętrzny";
          return result;
        }
      } catch {}

      const check = await checkSameOriginTarget(normalizeUrl(redirectProfile.target));
      result.check = check.text;

      if (!check.ok) {
        result.level = "warn";
        result.badge = "Ostrzeżenie";
        result.details = "Profil go redirect istnieje, ale nie udało się potwierdzić strony docelowej.";
        return result;
      }

      result.details = "Profil go redirect istnieje i strona docelowa odpowiada.";
      return result;
    }

    result.level = "warn";
    result.badge = "Ostrzeżenie";
    result.details = `Nieznany typ profilu go: ${profile.type}`;
    result.check = "Nieznany typ";
    return result;
  }

  async function testRedirectLink(anchor) {
    const result = createBaseResult(anchor);
    const href = anchor.getAttribute("href") || "";
    const dataProfile = (anchor.getAttribute("data-profile") || "").trim();
    const url = new URL(href, window.location.href);
    const profileKey = (url.searchParams.get("profile") || dataProfile || "").trim();

    result.profile = profileKey;
    result.modeLabel = "Zewnętrzna przez redirect";

    if (!profileKey) {
      result.level = "err";
      result.badge = "Błąd";
      result.details = "Brak profilu redirectu w href albo data-profile.";
      result.check = "Nie znaleziono profilu";
      return result;
    }

    const profile = redirectProfiles[profileKey];

    if (!profile || !profile.target) {
      result.level = "err";
      result.badge = "Błąd";
      result.details = "Brak wpisu profilu w redirect-profiles.js albo brak targetu.";
      result.check = "Nie znaleziono profilu redirect";
      return result;
    }

    result.target = profile.target;

    try {
      const resolved = new URL(profile.target, window.location.href);
      if (resolved.origin !== window.location.origin) {
        result.level = "warn";
        result.badge = "Ostrzeżenie";
        result.details = "Profil redirectu istnieje. Link zewnętrzny nie został sprawdzony przez ograniczenia przeglądarki.";
        result.check = "Pominięto test zewnętrzny";
        return result;
      }
    } catch {}

    const check = await checkSameOriginTarget(normalizeUrl(profile.target));
    result.check = check.text;

    if (!check.ok) {
      result.level = "warn";
      result.badge = "Ostrzeżenie";
      result.details = "Profil redirectu istnieje, ale nie udało się potwierdzić strony docelowej.";
      return result;
    }

    result.details = "Profil redirectu istnieje i strona docelowa odpowiada.";
    return result;
  }

  async function collectLinksFromPanel() {
    const panelDoc = await fetchHtmlDocument(normalizeUrl("../../index.html"));
    return [...panelDoc.querySelectorAll(".links a.link-card")];
  }

  async function runTests() {
    setStatus("Trwa sprawdzanie", "Panel testowy analizuje linki z głównej strony i sprawdza ich działanie.");
    resultsList.innerHTML = "";
    if (resultsNote) resultsNote.textContent = "Trwa ładowanie...";
    updateSummary([]);

    try {
      const links = await collectLinksFromPanel();
      const results = [];

      for (const anchor of links) {
        const navType = getNavigationType(anchor.getAttribute("href") || "", [...anchor.classList]);

        if (navType === "go") {
          results.push(await testGoLink(anchor));
        } else if (navType === "redirect") {
          results.push(await testRedirectLink(anchor));
        } else {
          results.push(await testDirectLink(anchor));
        }
      }

      renderResults(results);

      const errCount = results.filter((item) => item.level === "err").length;
      const warnCount = results.filter((item) => item.level === "warn").length;

      if (errCount > 0) {
        setStatus("Wykryto błędy", `Znaleziono ${errCount} błędów i ${warnCount} ostrzeżeń. Sprawdź szczegóły poniżej.`);
      } else if (warnCount > 0) {
        setStatus("Wykryto ostrzeżenia", `Nie znaleziono błędów krytycznych, ale pojawiło się ${warnCount} ostrzeżeń.`);
      } else {
        setStatus("Wszystko wygląda poprawnie", "Wszystkie sprawdzone pozycje odpowiedziały poprawnie.");
      }
    } catch (error) {
      setStatus("Nie udało się uruchomić testów", "Panel testowy nie mógł pobrać danych. Spróbuj ponownie za chwilę.");
      renderResults([{
        title: "Błąd uruchomienia",
        text: "Nie udało się pobrać panelu głównego.",
        href: "../../index.html",
        level: "err",
        badge: "Błąd",
        details: error instanceof Error ? error.message : "Nieznany błąd",
        typeLabel: "System",
        modeLabel: "—",
        navigationType: "system",
        classes: [],
        key: "",
        profile: "",
        target: "",
        check: "Nie udało się uruchomić testów"
      }]);
    }
  }

  function randomId(prefix = "test") {
    try {
      const arr = new Uint32Array(2);
      crypto.getRandomValues(arr);
      return `${prefix}_${Date.now().toString(36)}_${arr[0].toString(36)}${arr[1].toString(36)}`;
    } catch {
      return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }
  }

  function getRedirectAttemptKey(attempt) {
    return `redirect_attempt_${attempt}`;
  }

  function createRedirectAttempt(profileKey) {
    const attempt = randomId("attempt");
    const state = {
      attempt,
      profile: profileKey,
      source: "panel",
      createdAt: Date.now(),
      used: false,
      expired: false,
      opened: false,
      unlocked: false
    };

    sessionStorage.setItem(getRedirectAttemptKey(attempt), JSON.stringify(state));
    return attempt;
  }

  function resolveManualInput(rawValue) {
    const value = String(rawValue || "").trim();
    if (!value) {
      throw new Error("Podaj link albo key do testu.");
    }

    if (goProfiles[value]) {
      const goProfile = goProfiles[value];
      if (goProfile.type === "direct") {
        return {
          label: `GO direct: ${value}`,
          expectedType: "direct",
          expectedTarget: normalizeUrl(goProfile.target)
        };
      }

      if (goProfile.type === "redirect") {
        const profileKey = String(goProfile.profile || "").trim();
        if (!profileKey || !redirectProfiles[profileKey]) {
          throw new Error("Profil GO redirect nie ma poprawnego profilu redirect.");
        }

        const attempt = createRedirectAttempt(profileKey);
        return {
          label: `GO redirect: ${value}`,
          expectedType: "redirect",
          expectedProfile: profileKey,
          expectedTarget: redirectProfiles[profileKey].target,
          launchUrl: normalizeUrl(`../redirect/index.html?profile=${encodeURIComponent(profileKey)}&attempt=${encodeURIComponent(attempt)}`)
        };
      }
    }

    if (redirectProfiles[value]) {
      const attempt = createRedirectAttempt(value);
      return {
        label: `Redirect profile: ${value}`,
        expectedType: "redirect",
        expectedProfile: value,
        expectedTarget: redirectProfiles[value].target,
        launchUrl: normalizeUrl(`../redirect/index.html?profile=${encodeURIComponent(value)}&attempt=${encodeURIComponent(attempt)}`)
      };
    }

    const url = new URL(value, window.location.href);
    const href = url.toString();

    if (url.pathname.includes("/pages/go/index.html")) {
      const key = (url.searchParams.get("key") || "").trim();
      if (!key) {
        throw new Error("Link GO nie zawiera parametru key.");
      }

      return resolveManualInput(key);
    }

    if (url.pathname.includes("/pages/redirect/index.html")) {
      const profileKey = (url.searchParams.get("profile") || "").trim();
      if (!profileKey || !redirectProfiles[profileKey]) {
        throw new Error("Link redirect nie zawiera poprawnego profilu.");
      }

      const attempt = createRedirectAttempt(profileKey);
      return {
        label: `Redirect link: ${profileKey}`,
        expectedType: "redirect",
        expectedProfile: profileKey,
        expectedTarget: redirectProfiles[profileKey].target,
        launchUrl: normalizeUrl(`../redirect/index.html?profile=${encodeURIComponent(profileKey)}&attempt=${encodeURIComponent(attempt)}`)
      };
    }

    return {
      label: "Bezpośredni link",
      expectedType: "direct",
      expectedTarget: href,
      launchUrl: href
    };
  }

  function finishManualTest(kind, text) {
    if (!activeManualTest) {
      setManualStatus(kind, text);
      return;
    }

    clearTimeout(activeManualTest.timeoutId);
    clearInterval(activeManualTest.pollId);
    activeManualTest = null;
    setManualStatus(kind, text);
  }

  function startManualTest() {
    try {
      if (activeManualTest) {
        finishManualTest("warn", "Poprzedni test został przerwany i zastąpiony nowym.");
      }

      const plan = resolveManualInput(redirectTestInput?.value);
      const launchUrl = plan.launchUrl || plan.expectedTarget;
      const opened = window.open(launchUrl, "_blank", "noopener=no,noreferrer=no");

      if (!opened) {
        setManualStatus("err", "Przeglądarka zablokowała otwarcie nowej karty.");
        return;
      }

      activeManualTest = {
        startedAt: Date.now(),
        windowRef: opened,
        expectedType: plan.expectedType,
        expectedProfile: plan.expectedProfile || "",
        expectedTarget: plan.expectedTarget || "",
        label: plan.label,
        timeoutId: 0,
        pollId: 0
      };

      setManualStatus("running", `Uruchomiono test: ${plan.label}. Oczekiwanie na wynik...`);

      activeManualTest.timeoutId = window.setTimeout(() => {
        finishManualTest("warn", `Nie udało się potwierdzić wyniku testu: ${plan.label}.`);
      }, 15000);

      activeManualTest.pollId = window.setInterval(() => {
        if (!activeManualTest) return;

        const child = activeManualTest.windowRef;
        if (!child || child.closed) {
          finishManualTest("warn", `Okno testowe zostało zamknięte przed potwierdzeniem wyniku: ${plan.label}.`);
          return;
        }

        try {
          const childHref = child.location.href;
          if (activeManualTest.expectedType === "direct") {
            const expected = normalizeUrl(activeManualTest.expectedTarget);
            const current = normalizeUrl(childHref);
            if (current === expected || current.startsWith(`${expected}#`) || current.startsWith(`${expected}?`)) {
              finishManualTest("ok", `Test zakończony sukcesem: otwarto ${current}.`);
            }
          }
        } catch {
          // Strona mogła już przejść na obcy origin. W takim wypadku czekamy na postMessage z redirect.js.
        }
      }, 250);
    } catch (error) {
      setManualStatus("err", error instanceof Error ? error.message : "Nie udało się przygotować testu.");
    }
  }

  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    const data = event.data;
    if (!data || data.source !== "redirect-test") return;
    if (!activeManualTest) return;

    if (data.status === "redirect-success") {
      const expectedProfile = activeManualTest.expectedProfile;
      const expectedTarget = String(activeManualTest.expectedTarget || "");
      const actualProfile = String(data.profile || "");
      const actualTarget = String(data.target || "");

      if (expectedProfile && actualProfile && expectedProfile !== actualProfile) {
        finishManualTest("err", `Test zakończony błędem: uruchomiono profil ${actualProfile}, oczekiwano ${expectedProfile}.`);
        return;
      }

      if (expectedTarget && actualTarget && expectedTarget !== actualTarget) {
        finishManualTest("err", `Test zakończony błędem: uruchomiono ${actualTarget}, oczekiwano ${expectedTarget}.`);
        return;
      }

      finishManualTest("ok", `Test zakończony sukcesem: redirect uruchomił ${actualTarget || actualProfile || "docelową stronę"}.`);
      return;
    }

    if (data.status === "redirect-timeout") {
      finishManualTest("warn", "Test przerwany: flow redirect zakończył się timeoutem.");
      return;
    }

    if (data.status === "redirect-panel") {
      finishManualTest("warn", "Test został cofnięty do panelu przed zakończeniem redirectu.");
    }
  });

  if (runTestsBtn) {
    runTestsBtn.addEventListener("click", () => {
      runTests();
    });
  }

  if (runRedirectTestBtn) {
    runRedirectTestBtn.addEventListener("click", startManualTest);
  }

  if (redirectTestInput) {
    redirectTestInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        startManualTest();
      }
    });
  }
})();
