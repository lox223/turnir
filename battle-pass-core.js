/* Local-only battle pass model. No Telegram, network, balances or real awards. */
(function (root, factory) {
  "use strict";
  const model = factory();
  if (typeof module === "object" && module.exports) module.exports = model;
  else root.BattlePassDemo = model;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const SEASON = "assembly-demo-01", DAYS = 28, STORAGE_KEY = "yooskins:battlepass:demo:v1";
  const TASKS = Object.freeze([
    { id: "first_case", title: "Первый дроп", detail: "Открой ежедневный кейс один раз", metric: "caseDays", goal: 1, icon: "◈", xp: 100 },
    { id: "case_three", title: "Есть привычка", detail: "Открой ежедневный кейс в 3 разных дня", metric: "caseDays", goal: 3, icon: "◈", xp: 100 },
    { id: "case_five", title: "Пять дней дропов", detail: "Открой ежедневный кейс в 5 разных дней", metric: "caseDays", goal: 5, icon: "◈", xp: 100 },
    { id: "streak_three", title: "Не сбавляй темп", detail: "Открой ежедневный кейс 3 дня подряд", metric: "streak", goal: 3, icon: "ϟ", xp: 100 },
    { id: "quiz_first", title: "Точный ответ", detail: "Правильно ответь на вопрос викторины", metric: "quizDays", goal: 1, icon: "?", xp: 100 },
    { id: "quiz_five", title: "Игровая эрудиция", detail: "Дай верные ответы в 5 разных дней", metric: "quizDays", goal: 5, icon: "?", xp: 100 },
    { id: "level_first", title: "Проверка прицела", detail: "Пройди 1 уровень «Цыпа-бум»", metric: "levels", goal: 1, icon: "↗", xp: 100 },
    { id: "level_three", title: "Разминка окончена", detail: "Пройди 3 разных уровня «Цыпа-бум»", metric: "levels", goal: 3, icon: "↗", xp: 100 },
    { id: "level_nine", title: "Чистое прохождение", detail: "Пройди все 9 уровней «Цыпа-бум»", metric: "levels", goal: 9, icon: "↗", xp: 100 },
    { id: "chest_three", title: "Полный комплект", detail: "Забери ежедневный сундук в 3 разных дня", metric: "chestDays", goal: 3, icon: "▣", xp: 100 },
  ].map(Object.freeze));
  const REWARDS = Object.freeze([
    { level: 1, kind: "tickets", count: 1, name: "1 билет", symbol: "🎟" },
    { level: 2, kind: "tickets", count: 2, name: "2 билета", symbol: "🎟" },
    { level: 3, kind: "tickets", count: 3, name: "3 билета", symbol: "🎟" },
    { level: 4, kind: "badge", count: 1, name: "Значок «Разогрев»", symbol: "✦" },
    { level: 5, kind: "case", count: 1, name: "Скин-кейс пропуска", symbol: "◈" },
    { level: 6, kind: "tickets", count: 3, name: "3 билета", symbol: "🎟" },
    { level: 7, kind: "tickets", count: 4, name: "4 билета", symbol: "🎟" },
    { level: 8, kind: "badge", count: 1, name: "Значок «В деле»", symbol: "✺" },
    { level: 9, kind: "tickets", count: 5, name: "5 билетов", symbol: "🎟" },
    { level: 10, kind: "case", count: 2, name: "2 финальных скин-кейса пропуска", symbol: "◈" },
  ].map(Object.freeze));
  const integer = (value, min, max, fallback = min) => Number.isInteger(value) && value >= min && value <= max ? value : fallback;
  function empty() {
    return { version: 1, season: SEASON, day: 0, caseDays: [], quizDays: [], chestDays: [], levels: 0, claimed: [], expired: false };
  }
  function uniqueDays(value, day) {
    return Array.isArray(value) ? [...new Set(value.slice(0, DAYS).filter(n => Number.isInteger(n) && n >= 0 && n <= day))].sort((a, b) => a - b) : [];
  }
  function metrics(state) {
    let run = 0, streak = 0, previous = -2;
    for (const day of state.caseDays) {
      run = day === previous + 1 ? run + 1 : 1; previous = day; streak = Math.max(streak, run);
    }
    return { caseDays: state.caseDays.length, quizDays: state.quizDays.length, chestDays: state.chestDays.length, levels: state.levels, streak };
  }
  function earned(state) {
    const values = metrics(state);
    return TASKS.reduce((xp, task) => xp + (values[task.metric] >= task.goal ? task.xp : 0), 0);
  }
  function sanitize(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw) || raw.version !== 1 || raw.season !== SEASON) return empty();
    const state = empty();
    state.day = integer(raw.day, 0, DAYS - 1);
    for (const key of ["caseDays", "quizDays", "chestDays"]) state[key] = uniqueDays(raw[key], state.day);
    state.levels = integer(raw.levels, 0, 9);
    state.expired = raw.expired === true;
    const level = Math.floor(earned(state) / 100);
    state.claimed = Array.isArray(raw.claimed) ? [...new Set(raw.claimed.slice(0, 10).filter(n => Number.isInteger(n) && n >= 1 && n <= level))].sort((a, b) => a - b) : [];
    return state;
  }
  function progress(raw) {
    const state = sanitize(raw), values = metrics(state), xp = earned(state), level = Math.floor(xp / 100);
    const tasks = TASKS.map(task => ({ ...task, value: Math.min(values[task.metric], task.goal), done: values[task.metric] >= task.goal }));
    const rewards = REWARDS.map(reward => ({ ...reward, xp: reward.level * 100, claimed: state.claimed.includes(reward.level),
      ready: !state.expired && reward.level <= level && !state.claimed.includes(reward.level) }));
    const ready = rewards.filter(reward => reward.ready);
    return { state, xp, level, tasks, rewards, ready: ready.length, completed: tasks.filter(task => task.done).length,
      next: rewards.find(reward => reward.level > level) || null, daysLeft: state.expired ? 0 : DAYS - state.day };
  }
  function preset(name) {
    if (name === "new") return empty();
    if (name === "active") return sanitize({ ...empty(), day: 3, caseDays: [0, 1, 2], quizDays: [0, 1, 2], chestDays: [0, 1], levels: 3, claimed: [1, 2, 3] });
    if (name === "complete" || name === "expired") return sanitize({ ...empty(), day: 4, caseDays: [0, 1, 2, 3, 4],
      quizDays: [0, 1, 2, 3, 4], chestDays: [0, 1, 2], levels: 9, expired: name === "expired" });
    return null;
  }
  function transition(raw, action) {
    const state = sanitize(raw);
    if (!action || typeof action !== "object") return state;
    if (action.type === "preset") return preset(action.name) || state;
    if (state.expired) return state;
    if (action.type === "claim") {
      const level = action.level;
      if (Number.isInteger(level) && level >= 1 && level <= 10 && level <= Math.floor(earned(state) / 100) && !state.claimed.includes(level)) state.claimed.push(level);
    } else if (action.type === "case" || action.type === "quiz" || action.type === "chest") {
      const key = { case: "caseDays", quiz: "quizDays", chest: "chestDays" }[action.type];
      if (!state[key].includes(state.day)) state[key].push(state.day);
    } else if (action.type === "level") state.levels = Math.min(9, state.levels + 1);
    else if (action.type === "nextDay") {
      if (state.day < DAYS - 1) state.day++;
      else state.expired = true;
    }
    return sanitize(state);
  }
  function load(serialized) {
    if (typeof serialized !== "string" || serialized.length > 4096) return preset("active");
    try { return sanitize(JSON.parse(serialized)); } catch (_) { return preset("active"); }
  }
  return Object.freeze({ SEASON, DAYS, STORAGE_KEY, TASKS, REWARDS, empty, sanitize, progress, preset, transition, load });
});
