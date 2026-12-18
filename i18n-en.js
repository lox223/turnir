(() => {
  "use strict";

  const search = new URLSearchParams(location.search);
  const telegram = window.Telegram?.WebApp;
  const initData = telegram?.initData;
  const button = document.getElementById("locale-switch");
  const detect = (code) => (typeof code === "string" && code.trim())
    ? (code.trim().split(/[-_]/, 1)[0].toLowerCase() === "en" ? "en" : "ru") : null;
  const device = detect(navigator.language || navigator.languages?.[0]);
  const telegramLanguage = detect(telegram?.initDataUnsafe?.user?.language_code);
  const initial = search.get("lang");
  const fallback = ["en", "ru"].includes(initial) ? initial : device === "en" || telegramLanguage === "en" ? "en" : "ru";

  async function syncLanguage(language) {
    if (!initData || !window.YooLocaleApi) return language || fallback;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), language ? 8000 : 2400);
    try {
      const response = await fetch(window.YooLocaleApi + "/api/locale", {
        method: "POST",
        headers: {"Content-Type": "application/json", "ngrok-skip-browser-warning": "1"},
        body: JSON.stringify({initData, device_language: device, ...(language && {language})}),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Locale service unavailable");
      const data = await response.json();
      if (!["en", "ru"].includes(data.language)) throw new Error("Invalid locale");
      return data.language;
    } catch (error) {
      if (language) throw error;
      return fallback;
    } finally {
      clearTimeout(timeout);
    }
  }

  function showSwitch(language) {
    const english = language === "en";
    for (const link of document.querySelectorAll("[data-locale-page]")) {
      link.href = "rules.html#" + (english ? "en" : "ru");
    }
    for (const control of document.querySelectorAll("#locale-switch, [data-locale-switch]")) {
      control.querySelector("span:last-child").textContent = english ? "RU" : "ENG";
      control.setAttribute("aria-label", english ? "Switch to Russian" : "Switch to English");
      control.disabled = false;
      control.addEventListener("click", async () => {
        const controls = [...document.querySelectorAll("#locale-switch, [data-locale-switch]")];
        const messages = [...document.querySelectorAll("#locale-feedback, [data-locale-feedback]")];
        controls.forEach(node => { node.disabled = true; });
        messages.forEach(node => { node.hidden = true; });
        try {
          const selected = await syncLanguage(english ? "ru" : "en");
          const next = new URL(location.href);
          next.searchParams.set("lang", selected);
          const tab = document.querySelector(".tabs [aria-current='page']")?.dataset.tab;
          if (tab) next.hash = tab;
          if (next.search === location.search) {
            history.replaceState(history.state, "", next.href);
            location.reload();
          } else {
            location.replace(next.href);
          }
        } catch (_) {
          for (const message of messages) {
            message.dataset.originalLanguage = "";
            message.textContent = english ? "Couldn't switch languages. Try again." : "Не удалось переключить язык. Попробуй ещё раз.";
            message.hidden = false;
          }
          controls.forEach(node => { node.disabled = false; });
        }
      });
    }
  }

  function highlightSwitch() {
    button.classList.add("locale-highlight");
    setTimeout(() => button.classList.remove("locale-highlight"), 5000);
  }

  const cyrillic = /[А-Яа-яЁё]/;
  const marker = /⟦(\d+)⟧/g;
  const uiAttributes = ["alt", "placeholder", "title", "aria-label", "aria-description"];
  const selector = uiAttributes.map((attr) => "[" + attr + "]").join(",");
  const escapeRegex = (text) => text.replace(/[.*+?^\$\{\}()|[\]\\]/g, "\\$&");
  const cache = new Map();
  let texts = {}, templates = [];

  function lineTranslation(line, depth = 0) {
    if (depth > 4) return line;
    const source = line.trim();
    if (!cyrillic.test(source)) return line;
    let english = Object.hasOwn(texts, source) ? texts[source] : null;
    if (english === null) {
      for (const [pattern, target] of templates) {
        const match = pattern.exec(source);
        if (!match) continue;
        english = target.replace(marker, (_, number) => {
          const value = match.groups["p" + number];
          return lineTranslation(value, depth + 1);
        });
        break;
      }
    }
    if (english === null && line.includes(" · ")) {
      return line.split(" · ").map(part => lineTranslation(part, depth + 1)).join(" · ");
    }
    if (english === null) {
      const prefix = source.match(/^(?:[^\p{L}\p{N}\s<>]+\s+)+/u);
      if (prefix) english = prefix[0] + lineTranslation(source.slice(prefix[0].length), depth + 1);
    }
    return english === null ? line : line.replace(source, () => english);
  }

  function translate(text) {
    if (typeof text !== "string" || !cyrillic.test(text)) return text;
    if (cache.has(text)) return cache.get(text);
    const english = text.split("\n").map(line => lineTranslation(line)).join("\n");
    if (cache.size >= 500) cache.clear();
    cache.set(text, english);
    return english;
  }

  function updateText(node) {
    const parent = node.parentElement;
    if (!parent || parent.closest("script, style, textarea, [data-original-language]")) return;
    const value = translate(node.nodeValue);
    if (value === node.nodeValue) return;
    if (parent.matches("option:not([value])")) parent.value = parent.value;
    node.nodeValue = value;
  }

  function updateAttributes(element) {
    if (element.closest("[data-original-language]")) return;
    for (const name of uiAttributes) {
      const current = element.getAttribute(name);
      const english = translate(current);
      if (english !== current) element.setAttribute(name, english);
    }
  }

  function update(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      updateText(node);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      updateAttributes(node);
      for (const element of node.querySelectorAll(selector)) updateAttributes(element);
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) updateText(walker.currentNode);
    }
  }

  function loadEnglish() {
    window.YooLocaleEnglish = {translate};
    return fetch(new URL("i18n-en.json?v=5.8", document.baseURI)).then((response) => {
      if (!response.ok) throw new Error("English catalog unavailable");
      return response.json();
    }).then((catalog) => {
      texts = catalog.text;
      templates = Object.entries(catalog.templates).map(([source, target]) => {
        const parts = source.split(marker);
        let pattern = escapeRegex(parts[0]);
        for (let i = 1; i < parts.length; i += 2) {
          pattern += "(?<p" + parts[i] + ">.*?)" + escapeRegex(parts[i + 1]);
        }
        return [new RegExp("^" + pattern + "$"), target];
      });
      cache.clear();
      document.documentElement.lang = "en";
      update(document.documentElement);
      // Progress can load before the English catalog on a slow connection.
      const unit = document.getElementById("p-ticket-unit");
      if (unit) unit.textContent = document.getElementById("p-tickets").textContent === "1" ? "ticket" : "tickets";
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === "attributes") updateAttributes(mutation.target);
          else if (mutation.type === "characterData") updateText(mutation.target);
          else mutation.addedNodes.forEach(update);
        }
      });
      observer.observe(document.documentElement, {
        attributes: true, attributeFilter: uiAttributes, childList: true, characterData: true, subtree: true,
      });
    }).catch((error) => console.warn("English catalog could not be loaded", error));
  }

  syncLanguage().then((language) => {
    showSwitch(language);
    if (button) {
      if (window.YooSponsor) window.YooSponsor.whenAllowed(highlightSwitch);
      else highlightSwitch();
    }
    if (language === "en") loadEnglish();
  });
})();
