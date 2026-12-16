/* A server-confirmed sponsor gate. No local flag proves Telegram membership. */
(function () {
  "use strict";
  let options, panel, statusNode, subscribe, check, meter, progress, title;
  let allowed = false, confirmed = false, splashDone = false, busy = false, generation = 0, mounted = false;
  let previousFocus = null, lastStatus = null, pending = null, lastChecked = 0;
  const held = new Map(), listeners = new Set();
  const nativeFetch = window.fetch.bind(window);
  const fallbackInvite = "https://t.me/+Z61-g2exLek5OWFi";
  const validInvite = value => {
    try { const u = new URL(value); return u.origin === "https://t.me" && !u.username && !u.password ? u.href : fallbackInvite; }
    catch (_) { return fallbackInvite; }
  };
  function notify() {
    document.dispatchEvent(new CustomEvent("sponsor-access", {detail: {allowed}}));
    if (allowed) for (const fn of [...listeners]) { listeners.delete(fn); fn(); }
  }
  function hold(value) {
    if (value) {
      for (const node of document.body.children) {
        if (node === panel || node.id === "splash" || ["SCRIPT", "LINK", "STYLE"].includes(node.tagName)) continue;
        if (!held.has(node)) held.set(node, {inert: node.inert, aria: node.getAttribute("aria-hidden")});
        node.inert = true; node.setAttribute("aria-hidden", "true");
      }
      window.YooBackdrop?.pause("sponsor");
      options.telegram?.MainButton?.hide?.();
    } else {
      for (const [node, saved] of held) {
        node.inert = saved.inert;
        if (saved.aria === null) node.removeAttribute("aria-hidden"); else node.setAttribute("aria-hidden", saved.aria);
      }
      held.clear(); window.YooBackdrop?.resume("sponsor");
    }
    document.documentElement.classList.toggle("sponsor-locked", value);
  }
  function show() {
    const visible = !allowed && splashDone;
    panel.hidden = !visible;
    if (visible && !panel.contains(document.activeElement)) (check.disabled ? subscribe : check).focus({preventScroll: true});
  }
  function setAllowed(value) {
    const changed = allowed !== value;
    if (!value && allowed) previousFocus = document.activeElement;
    allowed = value; hold(!value); show();
    if (value && changed && previousFocus?.isConnected && !previousFocus.inert) previousFocus.focus?.({preventScroll: true});
    if (changed) notify();
  }
  function render(data, error = "") {
    lastStatus = data;
    title.textContent = data?.title || "Канал спонсора";
    subscribe.href = validInvite(data?.invite_url || fallbackInvite);
    const unlimited = data?.goal === null;
    const goal = Number.isSafeInteger(data?.goal) && data.goal > 0 ? data.goal : null;
    const count = Number.isSafeInteger(data?.progress) && data.progress >= 0 ? data.progress : null;
    const hasGrowth = goal !== null && count !== null;
    meter.max = goal || 1; meter.value = hasGrowth ? Math.min(goal, count) : 0;
    document.getElementById("sponsor-growth").hidden = !hasGrowth;
    progress.textContent = hasGrowth ? Math.min(goal, count) + " из +" + goal + " подписчиков" : "";
    document.getElementById("sponsor-terms").textContent = unlimited
      ? "Подписка обязательна до итогов розыгрыша. Лимита привлечённых нет; плашка не снимается по числу подписчиков. Отписка исключает из участия."
      : "Для участия в розыгрыше оставайся в канале до итогов. Отписка исключает из участия.";
    statusNode.textContent = error || (data?.status === "required" ? "Подпишись на канал и нажми «Проверить подписку»."
      : data?.status === "unavailable" ? "Telegram не подтвердил подписку. Подожди немного и проверь снова."
        : "Проверяем доступ через Telegram…");
    const pass = Boolean(data && ["inactive", "subscribed", "retired"].includes(data.status) && data.gate_required === false);
    confirmed = pass;
    setAllowed(pass && splashDone);
  }
  async function refresh(force = false) {
    if (!mounted) return false;
    if (busy) {
      if (!force) return pending;
      generation++; // A fresh membership check must not accept an older response.
    }
    const token = ++generation;
    busy = true; check.disabled = true; check.textContent = "Проверяем…";
    if (!options.telegram?.initData) {
      render(null, "Открой приложение кнопкой в боте — Telegram должен подтвердить твой аккаунт.");
      busy = false; check.disabled = false; check.textContent = "Проверить подписку";
      return false;
    }
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 12000);
    pending = (async () => {
      try {
        const response = await nativeFetch(options.api + "/api/sponsor", {
          method: "POST", cache: "no-store", signal: controller.signal,
          headers: {"Content-Type": "application/json", "ngrok-skip-browser-warning": "1"},
          body: JSON.stringify({initData: options.telegram.initData, force: Boolean(force)}),
        });
        const data = await response.json();
        if (token !== generation) return allowed;
        const valid = data?.sponsor && typeof data.sponsor.gate_required === "boolean"
          && ["inactive", "subscribed", "required", "unavailable", "retired"].includes(data.sponsor.status);
        if (!valid || (!response.ok && !["required", "unavailable"].includes(data.sponsor.status))) {
          if (!response.ok && typeof data?.error === "string") {
            render(null, data.error); return false;
          }
          throw new Error("Sponsor response unavailable");
        }
        lastChecked = Date.now(); render(data.sponsor); return allowed;
      } catch (_) {
        if (token === generation) render(lastStatus && {...lastStatus, status: "unavailable", gate_required: true},
          "Не удалось проверить подписку. Проверь интернет и попробуй снова.");
        return false;
      } finally {
        clearTimeout(timer);
        if (token === generation) { busy = false; check.disabled = false; check.textContent = "Проверить подписку"; }
      }
    })();
    return pending;
  }
  function mount() {
    panel = document.createElement("section"); panel.id = "sponsor-gate"; panel.hidden = true;
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "sponsor-heading"); panel.setAttribute("aria-describedby", "sponsor-copy");
    panel.innerHTML = '<div class="sponsor-sheet"><div class="sponsor-emblem" aria-hidden="true">'
      + '<svg viewBox="0 0 48 48" fill="none"><path d="M9 23 38 12l-6 27-10-8-6 5 1-10 16-10-20 8-4-1Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></div>'
      + '<button id="sponsor-language" data-locale-switch type="button" aria-label="Switch to English" disabled><span aria-hidden="true">🌐</span><span>ENG</span></button>'
      + '<h1 id="sponsor-heading">Канал спонсора</h1><p class="sponsor-lead">Подписка открывает приложение</p>'
      + '<p id="sponsor-copy">Спонсор помогает провести розыгрыш. Подпишись на канал, чтобы продолжить и участвовать.</p>'
      + '<div id="sponsor-growth" class="sponsor-growth" hidden><div><span>До снятия плашки</span><strong id="sponsor-progress"></strong></div>'
      + '<progress id="sponsor-meter" max="1" value="0" aria-label="Прирост канала спонсора"></progress></div>'
      + '<a id="sponsor-subscribe" class="sponsor-primary" target="_blank" rel="noopener noreferrer">Подписаться</a>'
      + '<button id="sponsor-check" type="button">Проверить подписку</button>'
      + '<p id="sponsor-status" role="status" aria-live="polite" aria-atomic="true"></p>'
      + '<p id="sponsor-terms" class="sponsor-terms">Для участия в розыгрыше оставайся в канале до итогов. Отписка исключает из участия.</p>'
      + '<p class="sponsor-help"><a id="sponsor-rules" data-locale-page="rules" href="rules.html#ru" target="_blank" rel="noopener noreferrer">Правила и получение призов</a></p>'
      + '<p id="sponsor-locale-feedback" data-locale-feedback role="status" hidden></p></div>';
    document.body.append(panel);
    statusNode = document.getElementById("sponsor-status"); subscribe = document.getElementById("sponsor-subscribe");
    check = document.getElementById("sponsor-check"); meter = document.getElementById("sponsor-meter");
    progress = document.getElementById("sponsor-progress"); title = document.getElementById("sponsor-heading");
    subscribe.addEventListener("click", event => {
      if (typeof options.telegram?.openTelegramLink === "function") {
        event.preventDefault(); options.telegram.openTelegramLink(subscribe.href);
      }
    });
    check.addEventListener("click", () => refresh(true));
    document.addEventListener("keydown", event => {
      if (allowed || !splashDone) return;
      if (event.key === "Escape") { event.preventDefault(); return; }
      if (event.key !== "Tab") return;
      const nodes = [document.getElementById("sponsor-language"), subscribe, check,
        document.getElementById("sponsor-rules")]
        .filter(node => node && !node.disabled);
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
    });
    document.addEventListener("splash-complete", () => { splashDone = true; setAllowed(confirmed); }, {once: true});
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) { setAllowed(false); refresh(true); }
    });
    window.addEventListener("online", () => refresh(true));
    options.telegram?.onEvent?.("activated", () => { setAllowed(false); refresh(true); });
    // While visible, pick up campaign activation, retirement and missed leave events.
    setInterval(() => { if (!document.hidden && Date.now() - lastChecked >= 30000) refresh(); }, 30000);
    mounted = true; previousFocus = document.activeElement; hold(true); render(null); refresh();
  }
  window.YooSponsor = Object.freeze({
    init(value) {
      if (mounted) return;
      options = {...value, api: value.api.replace(/\/$/, "")};
      splashDone = !value.splash || window.YooSplashDone === true;
      mount();
      // Observe denials from every Mini App API; the server remains authoritative.
      window.fetch = async function (input, config) {
        const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url, location.href);
        const endpoint = new URL(options.api, location.href);
        const method = String(config?.method || input?.method || "GET").toUpperCase();
        const protectedRequest = url.origin === endpoint.origin && url.pathname.startsWith("/api/")
          && !["/api/sponsor", "/api/locale"].includes(url.pathname) && method === "POST";
        if (protectedRequest && !allowed) throw new Error("Sponsor access not confirmed");
        const response = await nativeFetch(input, config);
        if (protectedRequest && [403, 503].includes(response.status)) {
          try {
            const data = await response.clone().json();
            if (["sponsor_required", "sponsor_unavailable"].includes(data.code) && data.sponsor?.gate_required !== false) {
              generation++; busy = false; check.disabled = false; check.textContent = "Проверить подписку";
              render(data.sponsor || null, data.error || "Проверь подписку на спонсора.");
            }
          } catch (_) { /* Original response still belongs to its caller. */ }
        }
        return response;
      };
    },
    get allowed() { return allowed; },
    whenAllowed(fn) { if (allowed) fn(); else listeners.add(fn); },
    refresh,
  });
})();
