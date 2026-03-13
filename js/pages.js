(() => {
  const AUTHOR_NAME = "rajec2000";
  const appUrl = "discord://-/users/269894902978969602";
  const openAuthor = document.getElementById("openAuthor");
  const modal = document.getElementById("modal");
  const closeModal = document.getElementById("closeModal");
  const discordBtn = document.getElementById("discordBtn");
  const modalBox = document.querySelector(".modal");
  const checks = [...document.querySelectorAll(".profile-check")];
  const eventsList = document.getElementById("eventsList");
  const eventsViewport = document.getElementById("eventsViewport");
  const eventsShell = document.querySelector(".events-shell");
  const customScrollbar = document.getElementById("customScrollbar");
  const customScrollbarThumb = document.getElementById("customScrollbarThumb");
  const selectAllTick = document.getElementById("selectAllTick");
  const selectAllText = document.getElementById("selectAllText");
  const selectAllCount = document.getElementById("selectAllCount");
  const copySelected = document.getElementById("copySelected");
  const authorNick = document.getElementById("authorNick");
  const page = document.getElementById("page");
  const pageEndSpace = document.getElementById("page-end-space");
  const clamp = (v, m) => (v > m ? m : (v < -m ? -m : v));
  const smoothstep = (t) => t * t * (3 - 2 * t);

  function syncPageMetrics(){
    if (!page || !pageEndSpace) return;

    const scaleY = getElementScaleY(page);
    const extra = scaleY > 1.001
      ? Math.ceil(page.offsetHeight * (scaleY - 1))
      : 0;

    pageEndSpace.style.height = `${extra}px`;
  }

  function getElementScaleY(el){
    if (!el) return 1;
    const rect = el.getBoundingClientRect();
    const raw = el.offsetHeight || 1;
    const scale = rect.height / raw;
    return scale > 0 ? scale : 1;
  }

  if (openAuthor) openAuthor.textContent = AUTHOR_NAME;
  if (authorNick) authorNick.textContent = AUTHOR_NAME;

  document.addEventListener("selectstart", (e) => { e.preventDefault(); }, true);

  async function writeClipboard(text){
    try{
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    }catch{}
    try{
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly","true");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.top = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      return true;
    }catch{}
    return false;
  }

  const tip = document.createElement("div");
  tip.className = "oai-tip";
  tip.innerHTML = '<div class="oai-tip-box"></div><div class="oai-tip-arrow"></div>';
  const tipBox = tip.querySelector(".oai-tip-box");
  const tipArrow = tip.querySelector(".oai-tip-arrow");
  document.body.appendChild(tip);

  const hoverShadow = document.createElement("div");
  hoverShadow.className = "hover-shadow-overlay";
  eventsShell.appendChild(hoverShadow);

  let hoverShadowTarget = null;
  let hoverShadowRAF = 0;

function getLocalBoxInShell(el, shell, scrollViewport){
  let left = 0;
  let top = 0;
  let node = el;

  while (node && node !== shell) {
    left += node.offsetLeft || 0;
    top += node.offsetTop || 0;

    if (node === scrollViewport) break;
    node = node.offsetParent;
  }

  top -= scrollViewport.scrollTop;
  left -= scrollViewport.scrollLeft || 0;

  return {
    left,
    top,
    right: left + el.offsetWidth,
    bottom: top + el.offsetHeight,
    width: el.offsetWidth,
    height: el.offsetHeight
  };
}

function placeHoverShadow(el){
  if (!el || !eventsViewport || !eventsShell) return;

  const box = getLocalBoxInShell(el, eventsShell, eventsViewport);

  const viewportLeft = eventsViewport.offsetLeft;
  const viewportTop = eventsViewport.offsetTop;
  const viewportRight = viewportLeft + eventsViewport.clientWidth;
  const viewportBottom = viewportTop + eventsViewport.clientHeight;

  const left = Math.max(box.left, viewportLeft);
  const top = Math.max(box.top, viewportTop);
  const right = Math.min(box.right, viewportRight);
  const bottom = Math.min(box.bottom, viewportBottom);

  const width = right - left;
  const height = bottom - top;

  if (width <= 0 || height <= 0) {
    hoverShadow.style.width = "0px";
    hoverShadow.style.height = "0px";
    hoverShadow.classList.remove("show");
    return;
  }

  const clippedTop = box.top < viewportTop;
  const clippedBottom = box.bottom > viewportBottom;
  const clippedLeft = box.left < viewportLeft;
  const clippedRight = box.right > viewportRight;

  const tl = (!clippedTop && !clippedLeft) ? 14 : 0;
  const tr = (!clippedTop && !clippedRight) ? 14 : 0;
  const br = (!clippedBottom && !clippedRight) ? 14 : 0;
  const bl = (!clippedBottom && !clippedLeft) ? 14 : 0;

  hoverShadow.style.left = left + "px";
  hoverShadow.style.top = top + "px";
  hoverShadow.style.width = width + "px";
  hoverShadow.style.height = height + "px";
  hoverShadow.style.borderRadius = `${tl}px ${tr}px ${br}px ${bl}px`;

  if (el.classList.contains("cat-row")) {
    hoverShadow.style.boxShadow = "0 0 10px rgba(255,122,0,.22), 0 0 22px rgba(255,122,0,.10)";
  } else {
    hoverShadow.style.boxShadow = "0 0 10px rgba(255,122,0,.26), 0 0 22px rgba(255,122,0,.10)";
  }
}

  function showHoverShadow(el){
    hoverShadowTarget = el;
    placeHoverShadow(el);
    if (hoverShadow.style.width !== "0px" && hoverShadow.style.height !== "0px") {
      hoverShadow.classList.add("show");
    }
  }

  function hideHoverShadow(){
    hoverShadowTarget = null;
    hoverShadow.classList.remove("show");
  }

  function refreshHoverShadow(){
    if (!hoverShadowTarget) return;
    if (hoverShadowRAF) cancelAnimationFrame(hoverShadowRAF);
    hoverShadowRAF = requestAnimationFrame(() => {
      if (!hoverShadowTarget) return;
      placeHoverShadow(hoverShadowTarget);
      if (hoverShadow.style.width !== "0px" && hoverShadow.style.height !== "0px") {
        hoverShadow.classList.add("show");
      }
    });
  }

  function bindHoverShadow(root){
    (root || document).querySelectorAll(".item,.cat-row").forEach((el) => {
      if (el.__hoverShadowBound) return;
      el.__hoverShadowBound = true;

      el.addEventListener("pointerenter", () => {
        showHoverShadow(el);
      }, { passive:true });

      el.addEventListener("pointerleave", () => {
        hideHoverShadow();
      }, { passive:true });
    });
  }

  function syncClippedCorners(){
    if (!eventsViewport) return;

    const vr = eventsViewport.getBoundingClientRect();
    const rows = eventsViewport.querySelectorAll(".item, .cat-row");

    rows.forEach((el) => {
      const r = el.getBoundingClientRect();

      const clipTop = r.top < vr.top && r.bottom > vr.top;
      const clipBottom = r.bottom > vr.bottom && r.top < vr.bottom;

      el.classList.toggle("clip-top", clipTop);
      el.classList.toggle("clip-bottom", clipBottom);
    });
  }

  let tipTarget = null;
  let tipRAF = 0;
  let followRAF = 0;
  let blockTipUntil = 0;

  const clamp01 = (v, a, b) => (v < a ? a : (v > b ? b : v));
  function armBlock(ms){ blockTipUntil = performance.now() + ms; }
  function clearBlock(){ blockTipUntil = 0; }
  function isVisibleEl(el){
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (!isFinite(r.left)) return false;
    if (r.width <= 0 || r.height <= 0) return false;
    if (getComputedStyle(el).visibility === "hidden") return false;
    return true;
  }
  function hideTip(){
    tipTarget = null;
    tip.classList.remove("show");
    if (tipRAF) cancelAnimationFrame(tipRAF);
    if (followRAF) cancelAnimationFrame(followRAF);
    tipRAF = 0;
    followRAF = 0;
  }
  function placeTip(){
    if (!tipTarget) return;
    if (!isVisibleEl(tipTarget)) { hideTip(); return; }
    const r = tipTarget.getBoundingClientRect();
    const pad = 10;
    let gap = 5;
    if (tipTarget && tipTarget.id === "copySelected") gap = 3;
    if (tipTarget && tipTarget.id === "authorNick") gap = 1;
    tip.style.left = "0px";
    tip.style.top = "0px";
    const tw = tip.offsetWidth || 1;
    const th = tip.offsetHeight || 1;
    let x = r.left + r.width / 2 - tw / 2;
    x = clamp01(x, pad, window.innerWidth - tw - pad);
    let y = r.top - th - gap;
    let below = false;
    if (y < pad) { below = true; y = r.bottom + gap; }
    tip.style.left = Math.round(x) + "px";
    tip.style.top = Math.round(y) + "px";
    if (below){
      tipArrow.style.borderTopColor = "transparent";
      tipArrow.style.borderBottom = "7px solid rgba(255,122,0,.55)";
      tipArrow.style.borderTop = "0";
      tipArrow.style.marginTop = "-6px";
      tipArrow.style.transform = "translateY(-2px)";
      tip.style.transformOrigin = "50% 0%";
    } else {
      tipArrow.style.borderBottom = "0";
      tipArrow.style.borderTop = "7px solid rgba(255,122,0,.55)";
      tipArrow.style.marginTop = "0";
      tipArrow.style.transform = "translateY(0)";
      tip.style.transformOrigin = "50% 100%";
    }
  }
  function followTip(frames){
    if (!tipTarget) return;
    placeTip();
    if (frames > 0) followRAF = requestAnimationFrame(() => followTip(frames - 1));
  }

  function showTip(el, reason){
    if (el && el.__noTipUntil && performance.now() < el.__noTipUntil) return;
    const now = performance.now();
    if (reason !== "focus" && now < blockTipUntil) return;
    const txt = el.getAttribute("data-tip");
    if (!txt) return;
    if (!isVisibleEl(el)) return;
    tipTarget = el;
    tipBox.textContent = txt;
    tip.classList.remove("show");
    if (tipRAF) cancelAnimationFrame(tipRAF);
    if (followRAF) cancelAnimationFrame(followRAF);
    tipRAF = requestAnimationFrame(() => {
      placeTip();
      tip.classList.add("show");
      if (modal && modal.classList.contains("open") && modal.contains(el)) followTip(14);
      else followTip(2);
    });
  }

  function bindTips(root){
    (root || document).querySelectorAll("[data-tip]").forEach((el) => {
      if (el.hasAttribute("title")) el.removeAttribute("title");
      if (el.__tipBound) return;
      el.__tipBound = true;
      el.addEventListener("pointerenter", () => { clearBlock(); showTip(el,"hover"); }, { passive:true });
      el.addEventListener("pointerleave", () => { hideTip(); }, { passive:true });
      el.addEventListener("focus", () => {
        try{
          if (el.matches && el.matches(":focus-visible")) { clearBlock(); showTip(el,"focus"); }
        }catch{}
      }, true);
      el.addEventListener("blur", () => { hideTip(); }, true);
      el.addEventListener("pointerdown", () => { armBlock(140); hideTip(); }, { passive:true });
      el.addEventListener("click", () => { armBlock(160); hideTip(); }, { passive:true });
      el.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { armBlock(120); hideTip(); }
        if (e.key === "Enter" || e.key === " ") { armBlock(160); hideTip(); }
      }, true);
    });
  }
  bindTips();
  bindHoverShadow();

  document.addEventListener("pointerdown", () => { armBlock(140); hideTip(); }, { passive:true, capture:true });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Tab") { clearBlock(); hideTip(); }
    if (e.key === "Enter" || e.key === " " || e.key === "Escape") { armBlock(160); hideTip(); }
  }, true);

  window.addEventListener("scroll", () => {
    if (tipTarget) followTip(2);
    refreshHoverShadow();
  }, { passive:true });

  window.addEventListener("resize", () => {
    if (tipTarget) followTip(2);
    refreshHoverShadow();
    updateCustomScrollbar();
    syncClippedCorners();
    syncPageMetrics();
  }, { passive:true });

  window.addEventListener("blur", () => { armBlock(700); hideTip(); }, true);
  window.addEventListener("focus", () => { armBlock(700); hideTip(); }, true);
  document.addEventListener("visibilitychange", () => { armBlock(800); hideTip(); }, true);

  document.addEventListener("dragstart",(e)=>{
    const t=e.target;
    if(t&&t.closest&&(t.closest("a,.clickable,.tick,.profile-icon,.credit-pill,.pill,.modal-close,#copySelected,#authorNick"))) e.preventDefault();
  },true);

  function bindFlashCleanup(el){
    if(!el||el.__flashClean) return;
    el.__flashClean=true;
    const clear=()=>{ el.classList.remove("pressing"); };
    el.addEventListener("pointercancel", clear);
    el.addEventListener("lostpointercapture", clear);
    el.addEventListener("pointerleave", clear, { passive:true });
    el.addEventListener("dragstart", clear, true);
  }
  document.querySelectorAll(".tick,.profile-icon,.credit-pill,.pill,.modal-close,#openAuthor,#copySelected,#authorNick").forEach(bindFlashCleanup);

  function bindPressingClickable(el){
    if (!el || el.__pressClickBound) return;
    el.__pressClickBound = true;

    const clear = () => {
      clearTimeout(el.__pressT);
      el.classList.remove("pressing");
    };

    el.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      clearTimeout(el.__pressT);
      el.classList.add("pressing");
      try{ el.setPointerCapture(e.pointerId); }catch{}
    });

    el.addEventListener("pointerup", () => {
      clearTimeout(el.__pressT);
      el.__pressT = setTimeout(() => el.classList.remove("pressing"), 90);
    });

    el.addEventListener("pointercancel", clear);
    el.addEventListener("lostpointercapture", clear);
    el.addEventListener("pointerleave", clear, { passive:true });
  }

  function pulseCopy(btn, ok){
    if (!btn) return;
    btn.dataset.toast = ok ? "Skopiowano" : "Błąd";
    btn.classList.remove("copied");
    clearTimeout(btn.__copiedT);
    btn.__copiedT = setTimeout(() => btn.classList.add("copied"), 0);
    clearTimeout(btn.__copiedT2);
    btn.__copiedT2 = setTimeout(() => {
      btn.classList.remove("copied");
      try{
        const stillHover = btn.matches && btn.matches(":hover");
        const stillFocus = btn.matches && btn.matches(":focus-visible");
        if (stillHover || stillFocus){
          btn.__noTipUntil = 0;
          clearBlock();
          showTip(btn, stillFocus ? "focus" : "hover");
        }
      }catch{}
    }, 820);
  }

  function pulseNick(el, ok){
    if (!el) return;
    el.dataset.toast = ok ? "Skopiowano" : "Błąd";
    el.classList.remove("copied");
    clearTimeout(el.__copiedT);
    el.__copiedT = setTimeout(() => el.classList.add("copied"), 0);
    clearTimeout(el.__copiedT2);
    el.__copiedT2 = setTimeout(() => {
      el.classList.remove("copied");
      try{
        const stillHover = el.matches && el.matches(":hover");
        const stillFocus = el.matches && el.matches(":focus-visible");
        if (stillHover || stillFocus){
          el.__noTipUntil = 0;
          clearBlock();
          showTip(el, stillFocus ? "focus" : "hover");
        }
      }catch{}
    }, 820);
  }

  function updateCustomScrollbar(){
    if (!eventsViewport || !customScrollbar || !customScrollbarThumb) return;
    const scrollHeight = eventsViewport.scrollHeight;
    const clientHeight = eventsViewport.clientHeight;
    const maxScroll = scrollHeight - clientHeight;

    if (maxScroll <= 1) {
      customScrollbar.classList.add("hidden");
      if (eventsShell) eventsShell.classList.add("no-scrollbar");
      customScrollbarThumb.style.top = "0px";
      customScrollbarThumb.style.height = "0px";
      return;
    }

    customScrollbar.classList.remove("hidden");
    if (eventsShell) eventsShell.classList.remove("no-scrollbar");

    const trackHeight = customScrollbar.clientHeight;
    const thumbHeight = Math.max(44, (clientHeight / scrollHeight) * trackHeight);
    const maxThumbTop = trackHeight - thumbHeight;
    const thumbTop = maxScroll > 0 ? (eventsViewport.scrollTop / maxScroll) * maxThumbTop : 0;

    customScrollbarThumb.style.height = `${thumbHeight}px`;
    customScrollbarThumb.style.top = `${thumbTop}px`;
  }

  if (eventsViewport) {
    eventsViewport.addEventListener("scroll", () => {
      updateCustomScrollbar();
      refreshHoverShadow();
      syncClippedCorners();
    }, { passive:true });
  }

  let scrollbarDrag = null;

  if (customScrollbarThumb && customScrollbar && eventsViewport) {
    customScrollbarThumb.addEventListener("pointerdown", (e) => {
      e.preventDefault();

      scrollbarDrag = {
        startY: e.clientY,
        startTop: customScrollbarThumb.offsetTop,
        scaleY: getElementScaleY(customScrollbar)
      };

      customScrollbarThumb.setPointerCapture(e.pointerId);
    });

    customScrollbarThumb.addEventListener("pointermove", (e) => {
      if (!scrollbarDrag) return;
      e.preventDefault();

      const trackHeight = customScrollbar.clientHeight;
      const thumbHeight = customScrollbarThumb.offsetHeight;
      const maxThumbTop = trackHeight - thumbHeight;

      const deltaY = (e.clientY - scrollbarDrag.startY) / scrollbarDrag.scaleY;
      const nextTop = Math.max(0, Math.min(maxThumbTop, scrollbarDrag.startTop + deltaY));

      const maxScroll = eventsViewport.scrollHeight - eventsViewport.clientHeight;
      const ratio = maxThumbTop > 0 ? nextTop / maxThumbTop : 0;

      eventsViewport.scrollTop = ratio * maxScroll;
      updateCustomScrollbar();
      syncClippedCorners();
    });

    const endScrollbarDrag = () => {
      scrollbarDrag = null;
    };

    customScrollbarThumb.addEventListener("pointerup", endScrollbarDrag);
    customScrollbarThumb.addEventListener("pointercancel", endScrollbarDrag);
    customScrollbarThumb.addEventListener("lostpointercapture", endScrollbarDrag);
  }

  const focusSel = "a[href],button,input,select,textarea,[tabindex],[role='button']";
  let lastFocus = null;
  let closeByPointer = false;
  let returnFocusOnClose = true;

  function disablePageTabbing(disable){
    if (!page) return;
    const nodes = [...page.querySelectorAll(focusSel)];
    nodes.forEach((el) => {
      if (disable){
        if (!el.hasAttribute("data-prev-tab")){
          el.setAttribute("data-prev-tab", el.hasAttribute("tabindex") ? el.getAttribute("tabindex") : "__none__");
        }
        el.setAttribute("tabindex", "-1");
      } else {
        if (el.hasAttribute("data-prev-tab")){
          const v = el.getAttribute("data-prev-tab");
          el.removeAttribute("data-prev-tab");
          if (v === "__none__") el.removeAttribute("tabindex");
          else el.setAttribute("tabindex", v);
        }
      }
    });
  }
  function disableModalTabbing(disable){
    if (!modal) return;
    const nodes = [...modal.querySelectorAll(focusSel)];
    nodes.forEach((el) => {
      if (disable){
        if (!el.hasAttribute("data-prev-tab")){
          el.setAttribute("data-prev-tab", el.hasAttribute("tabindex") ? el.getAttribute("tabindex") : "__none__");
        }
        el.setAttribute("tabindex", "-1");
      } else {
        if (el.hasAttribute("data-prev-tab")){
          const v = el.getAttribute("data-prev-tab");
          el.removeAttribute("data-prev-tab");
          if (v === "__none__") el.removeAttribute("tabindex");
          else el.setAttribute("tabindex", v);
        }
      }
    });
  }
  function getModalFocusables(){
    if (!modal) return [];
    const arr = [...modal.querySelectorAll(focusSel)];
    return arr.filter(el => !el.hasAttribute("disabled") && el.tabIndex !== -1 && el.offsetParent !== null);
  }
  function trapTab(e){
    if (!modal || !modal.classList.contains("open")) return;
    if (e.key !== "Tab") return;
    clearBlock();
    hideTip();
    const f = getModalFocusables();
    if (!f.length) return;
    e.preventDefault();
    e.stopPropagation();
    const ae = document.activeElement;
    if (!ae || !modal.contains(ae)) { f[0].focus({ preventScroll:true }); return; }
    const i = f.indexOf(ae);
    let next = 0;
    if (e.shiftKey) next = i <= 0 ? f.length - 1 : i - 1;
    else next = i >= f.length - 1 ? 0 : i + 1;
    f[next].focus({ preventScroll:true });
  }
  window.addEventListener("keydown", trapTab, true);

  function makeKeyboardClick(el){
    if (!el || el.__kbdBound) return;
    el.__kbdBound = true;
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        clearBlock();
        hideTip();
        e.preventDefault();
        e.stopPropagation();
        el.click();
      }
      if (e.key === "Escape") hideTip();
    });
  }

  document.querySelectorAll(".clickable,[role='button']").forEach((el) => {
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", el.tabIndex >= 0 ? el.tabIndex : 0);
    makeKeyboardClick(el);
    if (!el.classList.contains("tick")) bindPressingClickable(el);
  });

  disableModalTabbing(true);

  const openModal = () => {
    if (!modal) return;
    hideTip();
    lastFocus = document.activeElement;
    returnFocusOnClose = !!(lastFocus && lastFocus === openAuthor);
    closeByPointer = false;
    try { if (lastFocus && lastFocus.blur) lastFocus.blur(); } catch {}
    modal.classList.add("open");
    modal.setAttribute("aria-hidden","false");
    document.body.classList.add("modal-open");
    document.body.style.overflow = "hidden";
    disablePageTabbing(true);
    disableModalTabbing(false);
    requestAnimationFrame(() => {
      bindTips(modal);
      const f = getModalFocusables();
      armBlock(140);
      hideTip();
      (f[0] || closeModal)?.focus?.({ preventScroll:true });
      recalcBases();
      startAnim();
      setTimeout(() => { if (modal.classList.contains("open")) recalcBases(); }, 360);
    });
  };

  const closeModalFn = () => {
    if (!modal) return;
    armBlock(160);
    hideTip();
    const ae = document.activeElement;
    if (ae && modal.contains(ae)) { try { ae.blur(); } catch {} }
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden","true");
    document.body.classList.remove("modal-open");
    document.body.style.overflow = "";
    stopAnim();
    disableModalTabbing(true);
    disablePageTabbing(false);
    requestAnimationFrame(() => {
      armBlock(160);
      hideTip();
      if (closeByPointer) {
        closeByPointer = false;
        try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch {}
        lastFocus = null;
        returnFocusOnClose = true;
        return;
      }
      const target = returnFocusOnClose ? (lastFocus || openAuthor) : null;
      try { target?.focus?.({ preventScroll:true }); } catch {}
      lastFocus = null;
      returnFocusOnClose = true;
    });
  };

  const closeModalPressed = (e) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    closeByPointer = true;
    setTimeout(() => closeModalFn(), 120);
  };

  if (openAuthor && modal && closeModal) {
    openAuthor.addEventListener("click", (e) => { e.preventDefault(); openModal(); });

    closeModal.addEventListener("click", closeModalPressed);

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModalPressed(e);
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("open")) closeModalFn();
    });
  }

  if (discordBtn) {
    const go = () => {
      const iframe = document.createElement("iframe");
      iframe.style.display = "none";
      iframe.src = appUrl;
      document.body.appendChild(iframe);
      setTimeout(() => { try { iframe.remove(); } catch {} }, 1500);
    };
    discordBtn.addEventListener("click", (e) => { e.preventDefault(); go(); });
  }

  document.querySelectorAll(".badge").forEach((badge) => {
    const dot = badge.querySelector(".badge-dot");
    if (!dot) return;
    let active = false;
    let currentX = 0, currentY = 0;
    let targetX = 0, targetY = 0;
    const scale = 1.15;
    const radius = 20;
    const padding = 2;
    const smooth = 0.18;
    dot.addEventListener("mouseenter", () => { active = true; });
    badge.addEventListener("mouseleave", () => { active = false; targetX = 0; targetY = 0; });
    dot.addEventListener("mousemove", (e) => {
      if (!active) return;
      const rect = badge.getBoundingClientRect();
      const halfBadge = rect.width / 2;
      const halfDot = (dot.offsetWidth * scale) / 2;
      const max = halfBadge - halfDot - padding;
      const mx = e.clientX - (rect.left + halfBadge);
      const my = e.clientY - (rect.top + halfBadge);
      let vx = currentX - mx;
      let vy = currentY - my;
      const dist = Math.hypot(vx, vy) || 0.001;
      if (dist > radius) { targetX = 0; targetY = 0; return; }
      vx /= dist; vy /= dist;
      const force = (1 - dist / radius) * max;
      targetX = vx * force;
      targetY = vy * force;
    });
    const animate = () => {
      currentX += (targetX - currentX) * smooth;
      currentY += (targetY - currentY) * smooth;
      dot.style.transform = `translate(calc(-50% + ${currentX}px),calc(-50% + ${currentY}px)) scale(${active ? scale : 1})`;
      requestAnimationFrame(animate);
    };
    animate();
  });

  function setTick(tick, on){
    tick.classList.toggle("active", !!on);
    tick.setAttribute("aria-pressed", tick.classList.contains("active") ? "true" : "false");
  }

  function bindPressing(tick){
    if (!tick || tick.__pressBound) return;
    tick.__pressBound = true;

    const clear = () => {
      clearTimeout(tick.__pressT);
      tick.classList.remove("pressing");
    };

    tick.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      clearTimeout(tick.__pressT);
      tick.classList.add("pressing");
      try{ tick.setPointerCapture(e.pointerId); }catch{}
    });

    tick.addEventListener("pointerup", () => {
      clearTimeout(tick.__pressT);
      tick.__pressT = setTimeout(() => tick.classList.remove("pressing"), 90);
    });

    tick.addEventListener("pointercancel", clear);
    tick.addEventListener("lostpointercapture", clear);
    tick.addEventListener("pointerleave", clear, { passive:true });
  }

  function getCats(){
    if (!eventsList) return [];
    return [...eventsList.querySelectorAll("li.cat")];
  }
  function getCatName(cat){
    return (cat?.getAttribute?.("data-cat") || cat?.querySelector?.(".cat-title")?.textContent || "").trim();
  }
  function getCatItems(cat){
    const ul = cat?.querySelector?.(".cat-list");
    return ul ? [...ul.querySelectorAll("li.item")] : [];
  }
  function getItemTick(li){
    return li?.querySelector?.(".tick");
  }
  function getItemText(li){
    return (li?.querySelector?.(".txt")?.textContent || "").trim();
  }
  function getAllItems(){
    return getCats().flatMap(getCatItems);
  }
  function getAllTicks(){
    return getAllItems().map(getItemTick).filter(Boolean);
  }

  function applyAriaLabels(){
    getCats().forEach((cat) => {
      const name = getCatName(cat);
      const ct = cat.querySelector(".cat-tick");
      if (ct) ct.setAttribute("aria-label", `Zaznacz kategorię: ${name}`);
      getCatItems(cat).forEach((li) => {
        const t = getItemTick(li);
        if (!t) return;
        const txt = getItemText(li);
        if (txt) t.setAttribute("aria-label", `Zaznacz: ${txt}`);
      });
    });
  }
  applyAriaLabels();

  function buildCategoryCopyText(catName, arr){
    if (!arr || !arr.length) return "";
    return "Lista zakresu zdarzeń:\n" + `#. ${catName}\n` + arr.map((t,i)=>`${i+1}. ${t}`).join("\n");
  }
  function buildSelectedCopyText(grouped){
    const parts = [];
    const cats = Object.keys(grouped);
    if (!cats.length) return "";
    parts.push("Lista zakresu zdarzeń:");
    cats.forEach((cn) => {
      const arr = grouped[cn] || [];
      if (!arr.length) return;
      parts.push(`#. ${cn}`);
      arr.forEach((t,i) => parts.push(`${i+1}. ${t}`));
    });
    return parts.join("\n");
  }
  function getSelectedGrouped(){
    const grouped = {};
    getCats().forEach((cat) => {
      const cn = getCatName(cat);
      const arr = getCatItems(cat)
        .filter(li => getItemTick(li)?.classList?.contains("active"))
        .map(getItemText)
        .filter(Boolean);
      if (arr.length) grouped[cn] = arr;
    });
    return grouped;
  }

  async function copyText(btn, text){
    const ok = await writeClipboard(text);
    pulseCopy(btn, ok);
  }

  function ensureCopyButtons(){
    getAllItems().forEach((li) => {
      if (li.__hasCopy) return;
      li.__hasCopy = true;
      const btn = document.createElement("a");
      btn.href = "#";
      btn.className = "pill clickable copy-one";
      btn.textContent = "Kopiuj";
      btn.setAttribute("draggable","false");
      btn.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const txt = getItemText(li);
        if (!txt) return;
        await copyText(btn, txt);
      });
      li.appendChild(btn);
      makeKeyboardClick(btn);
      bindFlashCleanup(btn);
      bindPressingClickable(btn);
    });
  }
  ensureCopyButtons();

  function updateCategoryState(cat){
    const items = getCatItems(cat);
    const ticks = items.map(getItemTick).filter(Boolean);
    const total = ticks.length;
    const active = ticks.filter(t => t.classList.contains("active")).length;
    const ct = cat.querySelector(".cat-tick");
    if (ct) {
      setTick(ct, total > 0 && active === total);
      ct.classList.toggle("partial", active > 0 && active < total);
    }
  }

  function updateSelectAll(){
    const ticks = getAllTicks();
    const total = ticks.length;
    const active = ticks.filter(t => t.classList.contains("active")).length;
    if (selectAllCount) selectAllCount.textContent = `${active}/${total}`;
    if (selectAllCount) selectAllCount.classList.toggle("has-active", active > 0);
    if (copySelected) copySelected.classList.toggle("show", active > 0);
    const allOn = total > 0 && active === total;
    if (selectAllTick) setTick(selectAllTick, allOn);
    if (selectAllText) selectAllText.textContent = allOn ? "Odznacz wszystko" : "Zaznacz wszystko";
    getCats().forEach(updateCategoryState);
  }

  function bindItemTick(li){
    const tick = getItemTick(li);
    if (!tick || tick.__bound) return;
    tick.__bound = true;
    bindPressing(tick);
    tick.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      setTick(tick, !tick.classList.contains("active"));
      const cat = li.closest("li.cat");
      if (cat) updateCategoryState(cat);
      updateSelectAll();
    });
  }

  function bindCategory(cat){
    if (!cat || cat.__catBound) return;
    cat.__catBound = true;
    const ct = cat.querySelector(".cat-tick");
    const cc = cat.querySelector(".cat-copy");
    const cn = getCatName(cat);

    if (ct){
      bindPressing(ct);
      ct.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const items = getCatItems(cat);
        const ticks = items.map(getItemTick).filter(Boolean);
        const total = ticks.length;
        const active = ticks.filter(t => t.classList.contains("active")).length;
        const turnOn = active !== total;
        ticks.forEach(t => setTick(t, turnOn));
        updateCategoryState(cat);
        updateSelectAll();
      });
    }

    if (cc){
      makeKeyboardClick(cc);
      bindFlashCleanup(cc);
      bindPressingClickable(cc);
      cc.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        cc.__noTipUntil = performance.now() + 900;
        armBlock(900);
        hideTip();
        const arr = getCatItems(cat).map(getItemText).filter(Boolean);
        const text = buildCategoryCopyText(cn, arr);
        if (!text) return;
        await copyText(cc, text);
      });
    }

    getCatItems(cat).forEach(bindItemTick);
  }

  getCats().forEach(bindCategory);

  if (selectAllTick) {
    bindPressing(selectAllTick);
    selectAllTick.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const ticks = getAllTicks();
      const total = ticks.length;
      const active = ticks.filter(t => t.classList.contains("active")).length;
      const turnOn = active !== total;
      ticks.forEach(t => setTick(t, turnOn));
      updateSelectAll();
    });
  }

  if (copySelected) {
    makeKeyboardClick(copySelected);
    bindFlashCleanup(copySelected);
    bindPressingClickable(copySelected);
    copySelected.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      copySelected.__noTipUntil = performance.now() + 900;
      armBlock(900);
      hideTip();
      const grouped = getSelectedGrouped();
      const text = buildSelectedCopyText(grouped);
      if (!text) return;
      await copyText(copySelected, text);
    });
  }

  if (authorNick) {
    makeKeyboardClick(authorNick);
    bindFlashCleanup(authorNick);
    bindPressingClickable(authorNick);
    authorNick.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      authorNick.__noTipUntil = performance.now() + 900;
      armBlock(900);
      hideTip();
      const ok = await writeClipboard(AUTHOR_NAME);
      pulseNick(authorNick, ok);
    });
  }

  updateSelectAll();
  updateCustomScrollbar();
  refreshHoverShadow();
  syncClippedCorners();
  syncPageMetrics();

  window.addEventListener("load", () => {
    updateCustomScrollbar();
    refreshHoverShadow();
    syncClippedCorners();
    syncPageMetrics();
  });

  setTimeout(() => {
    updateCustomScrollbar();
    refreshHoverShadow();
    syncClippedCorners();
    syncPageMetrics();
  }, 0);

  setTimeout(() => {
    updateCustomScrollbar();
    refreshHoverShadow();
    syncClippedCorners();
    syncPageMetrics();
  }, 100);

  if (!modal || !modalBox || !checks.length) return;

  function localCenter(el, container) {
    let x = el.offsetLeft + el.offsetWidth / 2;
    let y = el.offsetTop + el.offsetHeight / 2;
    let p = el.offsetParent;
    while (p && p !== container) {
      x += p.offsetLeft;
      y += p.offsetTop;
      p = p.offsetParent;
    }
    return { x, y };
  }

  let rafId = 0;
  let lastT = 0;
  let rect = null;

  const states = checks.map((el) => {
    const row = el.closest(".profile-row") || el;
    el.style.willChange = "transform";
    return { el, row, baseX: 0, baseY: 0, mx: 0, my: 0, inside: false, x: 0, y: 0, vx: 0, vy: 0 };
  });

  function recalcBases() {
    if (!modal.classList.contains("open")) return;
    rect = modalBox.getBoundingClientRect();
    for (const s of states) {
      const c = localCenter(s.el, modalBox);
      s.baseX = c.x;
      s.baseY = c.y;
    }
  }

  const max = 7.0;
  const falloff = 170;
  const followK = 260;
  const followD = 42;
  const dtCap = 1 / 30;
  const eps = 0.02;
  const snapK = 0.75;
  const snapV = 0.18;

  function startAnim() {
    if (rafId) return;
    lastT = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function stopAnim() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    rect = null;
    for (const s of states) {
      s.inside = false;
      s.mx = s.my = 0;
      s.x = s.y = 0;
      s.vx = s.vy = 0;
      s.el.style.transform = "translate3d(0px,0px,0)";
    }
  }

  function loop(t) {
    rafId = 0;
    if (!modal.classList.contains("open")) return;
    let dt = (t - lastT) / 1000;
    lastT = t;
    if (!isFinite(dt) || dt <= 0) dt = 1 / 60;
    dt = Math.min(dt, dtCap);
    rect = modalBox.getBoundingClientRect();
    let moving = false;
    for (const s of states) {
      let tx = 0, ty = 0;
      if (s.inside) {
        const dx = s.mx - s.baseX;
        const dy = s.my - s.baseY;
        const d = Math.hypot(dx, dy) || 0.001;
        const k = Math.max(0, 1 - d / falloff);
        const w = smoothstep(k);
        tx = clamp(dx, max) * w;
        ty = clamp(dy, max) * w;
        const ax = followK * (tx - s.x) - followD * s.vx;
        const ay = followK * (ty - s.y) - followD * s.vy;
        s.vx += ax * dt;
        s.vy += ay * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        moving = true;
      } else {
        s.x += (0 - s.x) * snapK;
        s.y += (0 - s.y) * snapK;
        s.vx *= snapV;
        s.vy *= snapV;
      }
      if (Math.abs(s.x) > eps || Math.abs(s.y) > eps) moving = true;
      if (Math.abs(s.vx) > eps || Math.abs(s.vy) > eps) moving = true;
      s.el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`;
    }
    if (moving) rafId = requestAnimationFrame(loop);
  }

  for (const s of states) {
    s.row.addEventListener("pointerenter", () => {
      for (const o of states) {
        if (o !== s) {
          o.inside = false;
          o.mx = 0;
          o.my = 0;
          o.x = 0;
          o.y = 0;
          o.vx = 0;
          o.vy = 0;
          o.el.style.transform = "translate3d(0px,0px,0)";
        }
      }
      s.inside = true;
      startAnim();
    }, { passive: true });

    s.row.addEventListener("pointerleave", () => {
      s.inside = false;
      startAnim();
    }, { passive: true });

    s.row.addEventListener("pointermove", (e) => {
      if (!rect) rect = modalBox.getBoundingClientRect();
      s.mx = e.clientX - rect.left;
      s.my = e.clientY - rect.top;
      startAnim();
    }, { passive: true });
  }

  modalBox.addEventListener("pointerleave", () => {
    for (const s of states) s.inside = false;
    startAnim();
  }, { passive: true });

  window.addEventListener("resize", () => {
    if (modal.classList.contains("open")) recalcBases();
  }, { passive:true });
})();