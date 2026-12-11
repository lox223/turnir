(() => {
  "use strict";

  window.createSkinUpgrade = function ({api, telegram, inTelegram, sounds, catalog, prizesUrl, showTab}) {
    const get = (id) => document.getElementById("upgrade-" + id);
    const controls = get("controls"), select = get("stake"), play = get("play");
    const status = get("status"), last = get("last"), refreshButton = get("refresh"), caseButton = get("to-case");
    const resultText = get("result-text"), prizeImage = get("prize-image"), prizesLink = get("prizes");
    prizesLink.href = prizesUrl;
    const dial = get("dial"), needle = get("needle"), percent = get("percent");
    const confirmDialog = get("confirm"), summary = get("summary");
    const buttons = [...controls.querySelectorAll("[data-multiplier]")];
    const stakeCard = controls.querySelector('[data-upgrade-card="stake"]');
    const targetCard = controls.querySelector('[data-upgrade-card="target"]');
    const itemsByCode = new Map(catalog.map((item) => [item.code, item]));
    const money = new Intl.NumberFormat("ru-RU", {minimumFractionDigits: 2, maximumFractionDigits: 2});
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const chances = {3: "≈33,33%", 5: "20%"};
    const priceText = (price) => money.format(price / 100) + " ₽";
    const nameFor = (code) => itemsByCode.get(code)?.name || "Скин";
    let items = [], multiplier = 3, visible = false, loading = false, busy = false;
    let inventoryCurrent = false;
    let pending = null, outcome = null, stopSpin = null;

    function paintCard(card, item, placeholder) {
      const entry = itemsByCode.get(item?.code);
      const img = card.querySelector("img");
      img.hidden = !entry?.img;
      if (entry?.img) img.src = entry.img + "?v=3";
      card.style.setProperty("--upgrade-rarity", entry?.rarity || "var(--ui-line)");
      card.querySelector("strong").textContent = item ? nameFor(item.code) : placeholder;
      card.querySelector("small").textContent = entry?.wear || "";
      card.querySelector("b").textContent = item ? priceText(item.price) : "";
    }

    function render() {
      const stake = items.find((item) => item.id === Number(select.value));
      if (!stake?.targets[multiplier]) {
        multiplier = [3, 5].find((mode) => stake?.targets[mode]) || multiplier;
      }
      const target = stake?.targets[multiplier];
      controls.hidden = !items.length;
      const locked = loading || busy || Boolean(pending);
      select.disabled = locked || !inventoryCurrent;
      buttons.forEach((button) => {
        const mode = Number(button.dataset.multiplier);
        button.disabled = locked || !inventoryCurrent || !stake?.targets[mode];
        button.setAttribute("aria-pressed", String(Boolean(target) && mode === multiplier));
      });
      paintCard(stakeCard, stake, "Твой скин");
      paintCard(targetCard, target, "Нет более дорогой цели");
      dial.style.setProperty("--upgrade-arc", (target ? 360 / multiplier : 0) + "deg");
      percent.textContent = target ? chances[multiplier] : "—";
      play.textContent = busy ? "Проверяем результат…" : pending ? "Проверить результат" : "Улучшить ×" + multiplier;
      play.disabled = loading || busy || (!pending && (!inventoryCurrent || !target));
      refreshButton.disabled = locked;
      refreshButton.hidden = !inTelegram || !telegram?.initData;
      caseButton.hidden = !inTelegram || !telegram?.initData || items.length > 0 || loading || !inventoryCurrent;
      last.hidden = !outcome;
      if (outcome) {
        last.dataset.won = String(outcome.won);
        const image = outcome.won && itemsByCode.get(outcome.target.code)?.img;
        prizeImage.hidden = !image;
        if (image) prizeImage.src = image + "?v=3";
        prizesLink.hidden = !outcome.won;
        resultText.textContent = outcome.won
          ? "×" + outcome.multiplier + " удался. «" + nameFor(outcome.target.code) + "» за " +
            priceText(outcome.target.price) + " добавлен в «Мои призы»."
          : "×" + outcome.multiplier + " не удался. Скин ставки израсходован.";
      }
    }

    function updateInventory(data) {
      if (!Array.isArray(data.items)) throw new Error("Invalid inventory");
      const previous = select.value;
      items = data.items;
      inventoryCurrent = true;
      select.replaceChildren(...items.map((item) => {
        const entry = itemsByCode.get(item.code);
        return new Option(nameFor(item.code) + (entry?.wear ? " · " + entry.wear : "") + " · " + priceText(item.price), item.id);
      }));
      if (items.some((item) => String(item.id) === previous)) select.value = previous;
      else {
        const first = items.find((item) => item.targets[3] || item.targets[5]);
        if (first) select.value = String(first.id);
      }
    }

    function inventoryMessage() {
      status.textContent = items.length
        ? "Цель подбирается по текущим ценам в пределах выбранного множителя."
        : "В «Моих призах» пока нет скинов для ставки.";
      status.hidden = false;
    }

    async function request(action, data = {}) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(api + "/api/upgrade", {
          method: "POST",
          headers: {"Content-Type": "application/json", "ngrok-skip-browser-warning": "1"},
          body: JSON.stringify({initData: telegram.initData, action, ...data}),
          signal: controller.signal,
        });
        if (response.status === 404) return {error: "Сервер апгрейдера пока недоступен. Попробуй позже."};
        const result = await response.json();
        if (response.status === 401 || response.status === 403) result.code = "access_denied";
        return result;
      } finally {
        clearTimeout(timer);
      }
    }

    async function refresh() {
      if (!inTelegram || !telegram?.initData) {
        status.textContent = "Открой мини-приложение из бота в Telegram, чтобы увидеть свои скины.";
        render();
        return;
      }
      if (loading || busy || pending || window.YooSponsor?.allowed === false) return;
      loading = true;
      status.hidden = false;
      status.textContent = "Загружаем инвентарь…";
      render();
      try {
        const data = await request("state");
        if (data.error) {
          if (data.code === "access_denied") { items = []; outcome = null; }
          throw new Error(data.error);
        }
        updateInventory(data);
        outcome = data.last;
        inventoryMessage();
      } catch (error) {
        inventoryCurrent = false;
        status.textContent = error.message && !["AbortError", "TypeError", "SyntaxError"].includes(error.name)
          ? error.message : "Связь с ботом прервалась. Обнови инвентарь.";
      } finally {
        loading = false;
        render();
      }
    }

    function playResult(won) {
      sounds.upgradeResult(won);
      try { telegram?.HapticFeedback?.notificationOccurred?.(won ? "success" : "warning"); }
      catch (_) { /* Haptics can be unavailable in the Telegram client. */ }
    }

    function reveal(result) {
      sounds.clearCase();
      delete targetCard.dataset.reveal;
      if (!visible || document.hidden) return;
      if (reducedMotion.matches) {
        playResult(result.won);
        return;
      }
      const arc = 360 / result.multiplier;
      // Use the server's outcome to choose a sector. Animate to a point inside it.
      const sectorStart = result.won ? 0 : arc;
      const sectorSize = result.won ? arc : 360 - arc;
      const angle = sectorStart + sectorSize * (.12 + Math.random() * .76);
      const duration = 4000 + Math.random() * 2000;
      const travelTime = duration - 680;
      const totalAngle = (4 + Math.floor(Math.random() * 2)) * 360 + angle;
      const started = performance.now();
      let frame, lastNotch = 0, lastTick = started, landed = false;

      play.textContent = "Апгрейд…";
      dial.dataset.motion = "spinning";
      targetCard.dataset.motion = "spinning";
      sounds.upgradeStart();
      return new Promise((resolve) => {
        stopSpin = (cancelled = true) => {
          cancelAnimationFrame(frame);
          delete dial.dataset.motion;
          delete targetCard.dataset.motion;
          needle.style.removeProperty?.("--trail");
          targetCard.style.removeProperty("--charge");
          delete targetCard.dataset.reveal;
          if (cancelled) sounds.clearCase();
          needle.style.transform = "";
          stopSpin = null;
          resolve();
        };

        function draw(now) {
          const elapsed = Math.max(0, now - started);
          const progress = Math.min(1, elapsed / travelTime);
          if (progress < 1) {
            // Integrate a continuous velocity curve from rest to rest.
            const acceleration = .12;
            const distance = acceleration / 2 + (1 - acceleration) / 3.6;
            const position = progress < acceleration
              ? progress * progress / (2 * acceleration * distance)
              : (acceleration / 2 + (1 - acceleration) / 3.6 *
                 (1 - ((1 - progress) / (1 - acceleration)) ** 3.6)) / distance;
            targetCard.style.setProperty("--charge", Math.sin(Math.PI * progress).toFixed(3));
            const degrees = totalAngle * position;
            needle.style.transform = "rotate(" + degrees + "deg)";
            // The trail contracts as the needle brakes, leaving the final sector unobscured.
            needle.style.setProperty?.("--trail", (Math.min(1, progress / .12) * (1 - progress) ** 1.6).toFixed(3));
            const notch = Math.floor(degrees / 36);
            if (notch > lastNotch && now - lastTick >= 55) {
              sounds.upgradeTick(progress);
              lastNotch = notch;
              lastTick = now;
            }
          } else if (!landed) {
            landed = true;
            delete targetCard.dataset.motion;
            needle.style.transform = "rotate(" + angle + "deg)";
            dial.dataset.motion = result.won ? "won" : "lost";
            targetCard.dataset.reveal = result.won ? "won" : "lost";
            playResult(result.won);
          }
          if (elapsed < duration) frame = requestAnimationFrame(draw);
          else stopSpin(false);
        }

        frame = requestAnimationFrame(draw);
      });
    }

    async function runAttempt() {
      if (play.disabled || window.YooSponsor?.allowed === false) return;
      if (!pending) {
        const stake = items.find((item) => item.id === Number(select.value));
        const target = stake?.targets[multiplier];
        if (!target) return;
        const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");
        pending = {request_id: id, stake_id: stake.id, multiplier, target_code: target.code, target_price: target.price};
      }
      busy = true;
      status.hidden = true;
      outcome = null;
      needle.style.transform = "";
      render();
      sounds.unlock();
      let reload = false;
      let errorMessage = "";
      try {
        const data = await request("attempt", pending);
        if (data.error) {
          errorMessage = data.error;
          if (data.code === "invalid_upgrade") {
            pending = null;
            reload = true;
          }
        } else {
          if (data.result?.request_id !== pending.request_id || !Array.isArray(data.items)) throw new Error("Invalid result");
          try { await reveal(data.result); }
          finally {
            pending = null;
            updateInventory(data);
            outcome = data.result;
          }
        }
      } catch (_) {
        errorMessage = "Связь прервалась. Нажми «Проверить результат», чтобы узнать исход этой попытки.";
      } finally {
        busy = false;
        if (reload) await refresh();
        else inventoryMessage();
        if (errorMessage) status.textContent = errorMessage;
        render();
      }
    }

    play.addEventListener("click", () => {
      if (play.disabled || window.YooSponsor?.allowed === false) return;
      if (pending) {
        runAttempt();
        return;
      }
      const stake = items.find((item) => item.id === Number(select.value));
      const target = stake?.targets[multiplier];
      if (!target) return;
      summary.textContent = nameFor(stake.code) + " за " + priceText(stake.price) + " → " +
        nameFor(target.code) + " за " + priceText(target.price) + ". Шанс " + chances[multiplier] + ".";
      confirmDialog.returnValue = "";
      confirmDialog.showModal();
    });
    confirmDialog.addEventListener("close", () => {
      if (confirmDialog.returnValue === "confirm") runAttempt();
    });

    select.addEventListener("change", () => { needle.style.transform = ""; render(); });
    buttons.forEach((button) => button.addEventListener("click", () => {
      const mode = Number(button.dataset.multiplier);
      if (mode === multiplier) return;
      multiplier = mode;
      sounds.selectMode(mode === 5);
      needle.style.transform = "";
      render();
      if (!reducedMotion.matches) targetCard.querySelector("img").animate?.(
        [{opacity: .45, transform: "translateY(5px) scale(.93)"}, {opacity: 1, transform: "none"}],
        {duration: 230, easing: "cubic-bezier(.2,.8,.25,1)"});
    }));
    refreshButton.addEventListener("click", refresh);
    caseButton.addEventListener("click", () => showTab("case"));
    reducedMotion.addEventListener?.("change", (event) => {
      if (event.matches) stopSpin?.();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { stopSpin?.(); sounds.clearCase(); }
    });
    window.addEventListener("pagehide", () => { stopSpin?.(); sounds.clearCase(); });
    return {
      setVisible(value) {
        const wasVisible = visible;
        visible = value;
        if (visible) refresh();
        else {
          stopSpin?.();
          if (wasVisible) sounds.clearCase();
          if (confirmDialog.open) confirmDialog.close("cancel");
        }
      },
    };
  };
})();
