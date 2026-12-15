(() => {
  "use strict";

  window.createSkinUpgrade = function ({api, telegram, inTelegram, sounds, catalog, prizesUrl, showTab, ticketMode = false, onLock = () => {}}) {
    const get = (id) => document.getElementById((ticketMode ? "ticket-" : "upgrade-") + id);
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
    const chances = {2: "50%", 3: "≈33,33%", 5: "20%"};
    const priceText = (price) => ticketMode ? String(price) + " билетов" : money.format(price / 100) + " ₽";
    const nameFor = (code) => ticketMode ? "Билеты" : itemsByCode.get(code)?.name || "Скин";
    let ticketState = null;
    let items = [], multiplier = ticketMode ? 2 : 3, visible = false, loading = false, busy = false;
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

    function selection() {
      if (!ticketMode) return items.find(item => item.id === Number(select.value));
      const amount = Number(select.value);
      return {id: ticketState?.giveaway_id, code: "tickets", price: amount,
        targets: {2: {code: "tickets", price: amount * 2}, 3: {code: "tickets", price: amount * 3}}};
    }
    function validStake() {
      if (!ticketMode) return true;
      const amount = Number(select.value);
      return ticketState?.status === "available" && Number.isSafeInteger(amount) && amount >= 20
        && amount <= ticketState.available && amount * 3 <= Number.MAX_SAFE_INTEGER;
    }
    function render() {
      const stake = selection();
      if (!ticketMode && !stake?.targets[multiplier]) multiplier = [3, 5].find(mode => stake?.targets[mode]) || multiplier;
      const target = stake?.targets[multiplier];
      controls.hidden = ticketMode ? false : !items.length;
      const locked = loading || busy || Boolean(pending);
      onLock();
      select.disabled = locked || !inventoryCurrent;
      buttons.forEach(button => {
        const mode = Number(button.dataset.multiplier);
        button.disabled = locked || !inventoryCurrent || !stake?.targets[mode];
        button.setAttribute("aria-pressed", String(Boolean(target) && mode === multiplier));
      });
      if (ticketMode) {
        get("balance").textContent = String(ticketState?.balance ?? "—");
        get("available").textContent = String(ticketState?.available ?? "—");
        if (ticketState) select.max = String(ticketState.available);
        for (const [card, value] of [[stakeCard, stake?.price], [targetCard, target?.price]]) {
          card.querySelector("strong").textContent = Number.isSafeInteger(value) && value >= 0 ? String(value) : "—";
        }
        get("amount-error").textContent = !loading && inventoryCurrent && ticketState?.status === "available" && !validStake()
          ? "Введи целую ставку от 20 до доступного количества билетов." : "";
        select.setAttribute("aria-invalid", String(Boolean(get("amount-error").textContent)));
      } else {
        paintCard(stakeCard, stake, "Твой скин");
        paintCard(targetCard, target, "Нет более дорогой цели");
      }
      dial.style.setProperty("--upgrade-arc", (target ? 360 / multiplier : 0) + "deg");
      percent.textContent = target ? chances[multiplier] : "—";
      play.textContent = busy ? "Проверяем результат…" : pending ? "Проверить результат" : ticketMode ? "Улучшить билеты ×" + multiplier : "Улучшить ×" + multiplier;
      play.disabled = loading || busy || (!pending && (!inventoryCurrent || !target || !validStake()));
      refreshButton.disabled = locked;
      refreshButton.hidden = !inTelegram || !telegram?.initData;
      caseButton.hidden = !inTelegram || !telegram?.initData || (!ticketMode && (items.length > 0 || loading || !inventoryCurrent));
      last.hidden = !outcome;
      if (outcome) {
        last.dataset.won = String(outcome.won);
        if (ticketMode) {
          resultText.textContent = (outcome.won ? "Билеты улучшены. Выплата: " + outcome.payout + "." : "Апгрейд не удался. Ставка " + outcome.stake + " израсходована.")
            + " Изменение: " + (outcome.net > 0 ? "+" : "") + outcome.net + ". Баланс после попытки: " + outcome.balance_after + ".";
          prizesLink.hidden = false;
        } else {
          const image = outcome.won && itemsByCode.get(outcome.target.code)?.img;
          prizeImage.hidden = !image;
          if (image) {
            prizeImage.src = image + "?v=3";
            last.style.setProperty("--upgrade-rarity", itemsByCode.get(outcome.target.code).rarity);
          }
          prizesLink.hidden = !outcome.won;
          resultText.textContent = outcome.won
            ? "×" + outcome.multiplier + " удался. «" + nameFor(outcome.target.code) + "» за " + priceText(outcome.target.price) + " добавлен в «Мои призы»."
            : "×" + outcome.multiplier + " не удался. Скин ставки израсходован.";
        }
      }
    }

    function updateInventory(data) {
      if (ticketMode) {
        const value = data.tickets;
        if (!value || !["available", "insufficient", "no_giveaway", "join", "unavailable"].includes(value.status)
            || !Number.isSafeInteger(value.balance) || value.balance < 0
            || !Number.isSafeInteger(value.available) || value.available < 0
            || (value.giveaway_id !== null && (!Number.isSafeInteger(value.giveaway_id) || value.giveaway_id <= 0))) throw new Error("Invalid ticket state");
        ticketState = value;
        inventoryCurrent = true;
        return;
      }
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
      if (ticketMode) {
        const messages = {
          available: "Билеты на билеты: ставка от 20. При неудаче ставка сгорает; 1 билет участия защищён.",
          insufficient: "Для ставки 20 нужно минимум 21: 1 билет участия остаётся защищённым.",
          no_giveaway: "Билеты на билеты доступны во время открытого розыгрыша.",
          join: "Сначала вступи в текущий розыгрыш через бота.",
          unavailable: "Не удалось подтвердить баланс билетов. Обнови данные.",
        };
        status.textContent = messages[ticketState?.status] || "Обнови баланс билетов.";
        status.hidden = false;
        return;
      }
      status.textContent = items.length
        ? "Цель подбирается по текущим ценам в пределах выбранного множителя."
        : "В «Моих призах» пока нет скинов для ставки.";
      status.hidden = false;
    }

    async function request(action, data = {}) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(api + (ticketMode ? "/api/ticket-upgrade" : "/api/upgrade"), {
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
        status.textContent = ticketMode ? "Открой приложение из бота в Telegram, чтобы улучшать билеты." : "Открой мини-приложение из бота в Telegram, чтобы увидеть свои скины.";
        render();
        return;
      }
      if (loading || busy || pending || window.YooSponsor?.allowed === false) return;
      loading = true;
      status.hidden = false;
      status.textContent = ticketMode ? "Проверяем баланс билетов…" : "Загружаем инвентарь…";
      render();
      try {
        const data = await request("state");
        if (data.error) {
          if (data.code === "access_denied") { items = []; outcome = null; }
          throw new Error(data.error);
        }
        updateInventory(data);
        outcome = ticketMode ? data.tickets.last : data.last;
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
      if (ticketMode && won) sounds.caseWin("ticket_upgrade", false); else sounds.upgradeResult(won);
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
      const skip = play.parentElement?.querySelector(".reveal-skip");
      let frame, lastNotch = 0, lastTick = started, landed = false, braking = false, jump = 0;
      function showSkip(show) {
        if (!skip) return;
        skip.hidden = !show;
        play.hidden = show;
        skip.onclick = show ? () => { jump = Math.max(0, travelTime - (performance.now() - started)); } : null;
      }

      play.textContent = "Апгрейд…";
      dial.dataset.motion = "spinning";
      targetCard.dataset.motion = "spinning";
      showSkip(true);
      // Keep the spinning dial and the target visible together on short WebViews.
      const region = targetCard.parentElement;
      const top = targetCard.getBoundingClientRect?.().top;
      if (region && top < 0 && skip && skip.getBoundingClientRect().bottom - top < window.innerHeight) {
        region.scrollIntoView({block: "start", behavior: "auto"});
      }
      sounds.upgradeStart();
      return new Promise((resolve) => {
        stopSpin = (cancelled = true) => {
          cancelAnimationFrame(frame);
          showSkip(false);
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
          const elapsed = Math.max(0, now - started) + jump;
          const progress = Math.min(1, elapsed / travelTime);
          if (progress < 1) {
            // Match the dial to the strip's soft acceleration, cruise and final coast.
            const ramp = .12, cruise = .23, power = 2.18;
            const tail = (1 - cruise) / power;
            const distance = cruise - ramp / 2 + tail;
            const remaining = Math.min(1, (1 - progress) / (1 - cruise));
            const position = progress < ramp
              ? (progress - ramp * Math.sin(Math.PI * progress / ramp) / Math.PI) / (2 * distance)
              : progress < cruise ? (progress - ramp / 2) / distance
              : 1 - tail * remaining ** power / distance;
            const speed = progress < ramp ? .5 - .5 * Math.cos(Math.PI * progress / ramp) : remaining ** (power - 1);
            targetCard.style.setProperty("--charge", Math.sin(Math.PI * progress).toFixed(3));
            const degrees = totalAngle * position;
            needle.style.transform = "rotate(" + degrees + "deg)";
            // The trail contracts as the needle brakes, leaving the final sector unobscured.
            needle.style.setProperty?.("--trail", speed.toFixed(3));
            if (progress >= .86 && !braking) {
              braking = true;
              sounds.brake?.();
            }
            const notch = Math.floor(degrees / 36);
            if (notch > lastNotch && now - lastTick >= 55) {
              sounds.upgradeTick(progress);
              if (progress > .62) dial.querySelector?.(".dial-rim")?.animate?.(
                [{opacity:1},{opacity:.58}], {duration:125, easing:"ease-out"});
              if (progress > .64 && now - lastTick >= 120) {
                try { telegram?.HapticFeedback?.selectionChanged?.(); } catch (_) { /* optional */ }
              }
              lastNotch = notch;
              lastTick = now;
            }
          } else if (!landed) {
            landed = true;
            showSkip(false);
            if (jump) sounds.clearCase();
            play.textContent = result.won ? "Успешный апгрейд" : "Апгрейд не удался";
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
        const stake = selection();
        const target = stake?.targets[multiplier];
        if (!target || !validStake()) return;
        const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");
        pending = ticketMode ? {request_id: id, giveaway_id: ticketState.giveaway_id, stake: stake.price, multiplier}
          : {request_id: id, stake_id: stake.id, multiplier, target_code: target.code, target_price: target.price};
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
          if (data.code === "invalid_upgrade" || data.code === "invalid_ticket_upgrade") {
            pending = null;
            reload = true;
          }
        } else {
          if (data.result?.request_id !== pending.request_id) throw new Error("Invalid result");
          if (ticketMode) {
            const r = data.result;
            if (r.kind !== "tickets" || r.giveaway_id !== pending.giveaway_id || r.stake !== pending.stake
                || r.multiplier !== pending.multiplier || typeof r.won !== "boolean"
                || r.payout !== (r.won ? r.stake * r.multiplier : 0) || r.net !== r.payout - r.stake
                || !Number.isSafeInteger(r.balance_after) || r.balance_after < 1) throw new Error("Invalid ticket result");
          } else if (!Array.isArray(data.items)) throw new Error("Invalid result");
          try { await reveal(data.result); }
          finally {
            updateInventory(data);
            pending = null;
            outcome = data.result;
            if (ticketMode) document.dispatchEvent(new Event("ticket-upgrade-complete"));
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
        if (outcome && visible && !document.hidden) {
          last.scrollIntoView?.({block: "nearest", behavior: reducedMotion.matches ? "auto" : "smooth"});
        }
      }
    }

    play.addEventListener("click", () => {
      if (play.disabled || window.YooSponsor?.allowed === false) return;
      if (pending) {
        runAttempt();
        return;
      }
      const stake = selection();
      const target = stake?.targets[multiplier];
      if (!target || !validStake()) return;
      summary.textContent = nameFor(stake.code) + " за " + priceText(stake.price) + " → " +
        nameFor(target.code) + " за " + priceText(target.price) + ". Шанс " + chances[multiplier] + ".";
      if (ticketMode) summary.textContent = "Ставка: " + stake.price + ". Выплата при успехе: " + target.price + ". Шанс: " + chances[multiplier] + "."
        + " Баланс при успехе: " + (ticketState.balance - stake.price + target.price) + "; при неудаче: " + (ticketState.balance - stake.price) + ".";
      confirmDialog.returnValue = "";
      confirmDialog.showModal();
    });
    confirmDialog.addEventListener("close", () => {
      if (confirmDialog.returnValue === "confirm") runAttempt();
    });

    select.addEventListener(ticketMode ? "input" : "change", () => { needle.style.transform = ""; render(); });
    buttons.forEach((button) => button.addEventListener("click", () => {
      const mode = Number(button.dataset.multiplier);
      if (mode === multiplier) return;
      multiplier = mode;
      sounds.selectMode(mode === (ticketMode ? 3 : 5));
      needle.style.transform = "";
      render();
      if (!reducedMotion.matches) targetCard.querySelector("img")?.animate?.(
        [{opacity: .45, transform: "translateY(5px) scale(.93)"}, {opacity: 1, transform: "none"}],
        {duration: 230, easing: "cubic-bezier(.2,.8,.25,1)"});
    }));
    refreshButton.addEventListener("click", refresh);
    caseButton.addEventListener("click", () => showTab(ticketMode ? "progress" : "case"));
    if (ticketMode) prizesLink.addEventListener("click", event => { event.preventDefault(); showTab("progress"); });
    reducedMotion.addEventListener?.("change", (event) => {
      if (event.matches) stopSpin?.();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { stopSpin?.(); sounds.clearCase(); }
    });
    window.addEventListener("pagehide", () => { stopSpin?.(); sounds.clearCase(); });
    return {
      isLocked: () => busy || Boolean(pending),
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
