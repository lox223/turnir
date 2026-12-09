/* Presentation-only summaries. Eligibility, balances and rewards come from signed APIs. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const tg = window.Telegram?.WebApp;
  const signed = () => Boolean(tg?.initData);
  const state = {progress: null, pass: null, case: null, error: "", spinning: false, credited: false};
  let loading = false, generation = 0;
  const labels = {available: "Доступно", join: "Нужно вступить", wait: "Нужно подождать", blocked: "Недоступно", checking: "Проверяем", confirming: "Подтверждаем", credited: "Начислено", error: "Нет подтверждения"};
  const count = value => Number.isSafeInteger(value) && value >= 0;
  const fmt = value => new Intl.NumberFormat("ru-RU").format(value);
  function theme() {
    document.documentElement.dataset.uiTheme = "dark";
    for (const method of ["setHeaderColor", "setBackgroundColor", "setBottomBarColor"]) {
      try { tg?.[method]?.("#111c26"); } catch (_) { /* Older Telegram clients may not expose every chrome color. */ }
    }
  }
  theme();
  tg?.onEvent?.("themeChanged", theme);
  function badge(id, status) {
    const node = $(id);
    if (!node) return;
    node.dataset.state = status;
    node.textContent = labels[status] || labels.checking;
  }
  function deadline(epoch) {
    if (typeof epoch !== "number" || !Number.isFinite(epoch) || epoch <= 0) return "";
    return new Intl.DateTimeFormat("ru-RU", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}).format(new Date(epoch * 1000));
  }
  function passGoal() {
    const pass = state.pass;
    if (!pass || pass.status !== "active" || !Array.isArray(pass.rewards)) return null;
    const ready = pass.rewards.find(r => r.ready === true && !r.claimed);
    if (ready) return {ready, title: ready.name, text: "Награда пропуска готова. Открой пропуск и подтверди получение."};
    const next = pass.rewards.find(r => r.xp > pass.xp);
    if (!next) return null;
    return {title: "Ближайшая награда пропуска", text: "До уровня " + next.level + " — " + fmt(next.xp - pass.xp) + " XP. Посмотри доступные задания."};
  }
  function render() {
    const current = state.case, goal = passGoal();
    const active = typeof current?.giveaway_active === "boolean" ? current.giveaway_active : state.progress?.giveaway?.active;
    $("home-event").textContent = active === true ? "Розыгрыш активен. Твои билеты и задания — ниже."
      : active === false ? "Сейчас нет активного розыгрыша. Кейсы и пропуск работают между событиями." : "Проверяем события и доступные действия.";
    const pass = state.pass;
    $("home-pass-summary").textContent = pass && count(pass.xp) && pass.status !== "none"
      ? "Пропуск: " + fmt(pass.xp) + " / 1 000 XP" + (pass.status === "expired" ? ". Сезон завершён." : "") : "";
    let next = {status: "checking", title: "Проверяем доступность", text: "Загружаем данные бота. Награды появятся после подтверждения.", label: "Проверяем…", target: "refresh", disabled: true};
    if (!signed()) next = {status: "blocked", title: "Открой приложение из бота", text: "Telegram подтвердит аккаунт. Тогда появятся твои награды и прогресс.", label: "Открыть в Telegram", target: "telegram"};
    else if (state.spinning) next = {status: "confirming", title: "Открываем кейс", text: "Дождись результата. Повторно нажимать не нужно.", label: "Открываем…", disabled: true};
    else if (goal?.ready) next = {status: "available", title: goal.title, text: goal.text, label: "Забрать награду", target: "battlepass"};
    else if (current?.status === "available") next = {status: "available", title: "Кейс на сегодня", text: current.reward_mode === "tickets" ? "Сейчас доступны только билеты. Условия — во вкладке кейса." : "Доступно бесплатное открытие. Условия — во вкладке кейса.", label: "К кейсу", target: "case"};
    else if (current?.status === "join") next = {status: "join", title: "Вступи в текущий розыгрыш", text: current.message, label: "Вступить через бота", target: "join"};
    else if (current?.status === "blocked") next = {status: "blocked", title: "Проверь доступ в боте", text: current.message, label: "Открыть бота", target: "telegram"};
    else if (goal) next = {status: "available", title: goal.title, text: goal.text, label: "Посмотреть задание", target: "battlepass"};
    else if (current?.status === "wait") next = {status: "wait", title: active ? "Твои билеты в розыгрыше" : "Новых действий пока нет", text: current.message + (deadline(current.next_at) ? " Следующее открытие: " + deadline(current.next_at) + "." : ""), label: "Обновить доступность", target: "refresh"};
    else if (state.error) next = {status: "error", title: "Не удалось проверить награды", text: state.error, label: "Попробовать снова", target: "refresh"};
    badge("next-action-state", next.status);
    $("next-action-title").textContent = next.title;
    $("next-action-copy").textContent = next.text;
    const button = $("next-action-button");
    button.textContent = next.label; button.disabled = Boolean(next.disabled); button.dataset.target = next.target || "refresh";
    const status = !signed() ? "blocked" : state.spinning ? "confirming" : state.credited && !state.error && (loading || current?.status === "wait") ? "credited" : loading && !current ? "checking" : current?.status || (state.error ? "error" : "checking");
    badge("case-availability-state", status);
    $("case-availability-copy").textContent = state.spinning ? "Ждём подтверждённый результат бота. Не запускай повторное открытие."
      : current ? current.message + (deadline(current.next_at) ? " Следующее открытие: " + deadline(current.next_at) + "." : "")
        : state.error || (signed() ? "Проверяем условия перед открытием. Выпадение скина не гарантировано." : "Личные условия доступны при открытии из бота. Скины: подписка, от 2 дней в боте и доступный фонд.");
    if (!state.spinning) $("spin").textContent = !signed() ? "Открыть кейс через бота"
      : loading && !current ? "Проверяем доступность…" : current?.status === "available" ? "Крутить бесплатно"
        : current?.status === "join" ? "Вступить через бота" : current?.status === "blocked" ? "Открыть бота" : "Обновить доступность";
    const game = $("game-link").querySelector("span");
    game.textContent = active === false ? "Сейчас без билетов: нет активного розыгрыша. Для XP запускай игру из пропуска."
      : current?.joined === false ? "5 билетов — после вступления и подтверждённого прохождения. Один раз за розыгрыш."
        : "5 билетов после подтверждённого прохождения. Нужны активный розыгрыш и участие; один раз за розыгрыш.";
  }
  function openBot(start) {
    const link = new URL($("home-prizes").href);
    link.searchParams.set("start", start);
    if (typeof tg?.openTelegramLink === "function") tg.openTelegramLink(link.href);
    else location.href = link.href;
  }
  async function refreshCase() {
    if (window.YooSponsor && !window.YooSponsor.allowed) return;
    if (loading || state.spinning || !signed()) { render(); return; }
    loading = true;
    const id = ++generation;
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 12000);
    render();
    try {
      const response = await fetch(API.replace(/\/$/, "") + "/api/case/state", {
        method: "POST", cache: "no-store", signal: controller.signal,
        headers: {"Content-Type": "application/json", "ngrok-skip-browser-warning": "1"}, body: JSON.stringify({initData: tg.initData}),
      });
      const data = await response.json(), value = data?.case;
      if (!response.ok || data?.error || !value || !["available", "join", "wait", "blocked"].includes(value.status)
        || typeof value.can_spin !== "boolean" || typeof value.message !== "string" || typeof value.giveaway_active !== "boolean"
        || typeof value.joined !== "boolean" || !["skins", "tickets", "none"].includes(value.reward_mode)
        || value.can_spin !== (value.status === "available")) throw new Error("Availability unavailable");
      if (id === generation) { state.case = value; state.error = ""; if (value.can_spin) state.credited = false; }
    } catch (_) {
      if (id === generation) { state.case = null; state.error = "Бот не подтвердил доступность. Проверь соединение и обнови данные."; }
    } finally {
      clearTimeout(timer); loading = false; render();
      if (id !== generation && !state.spinning) refreshCase();
    }
  }
  window.YooUI = {
    update(kind, value) { if (kind === "progress" || kind === "pass") state[kind] = value; render(); },
    refreshCase,
    caseBusy(value) { state.spinning = Boolean(value); if (value) { generation++; state.credited = false; } render(); },
    caseResult(confirmed) { if (confirmed) state.credited = true; render(); },
    dailyAction() {
      if (!signed()) { openBot("free"); return false; }
      if (state.case?.status === "join") { openBot("free"); return false; }
      if (state.case?.status === "blocked") { openBot("start"); return false; }
      if (!state.case?.can_spin) { refreshCase(); return false; }
      return true;
    },
  };
  $("next-action-button").addEventListener("click", event => {
    const target = event.currentTarget.dataset.target;
    if (["case", "battlepass"].includes(target)) showTab(target);
    else if (target === "telegram" || target === "join") openBot(target === "join" ? "free" : "start");
    else { refreshCase(); if (typeof PROGRESS !== "undefined") PROGRESS.refresh(); document.dispatchEvent(new Event("battlepass-refresh")); }
  });
  $("home-prizes").addEventListener("click", event => {
    if (typeof tg?.openTelegramLink !== "function" || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); tg.openTelegramLink(event.currentTarget.href);
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshCase(); });
  window.addEventListener("online", refreshCase);
  render();
})();
