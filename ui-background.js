/* Decorative motion only. Sensor readings never leave this page or affect rewards. */
(function () {
  "use strict";
  const layer = document.getElementById("ambient-bg");
  const field = layer?.querySelector(".ambient-field");
  if (!field || window.YooBackdrop) return;
  const tg = window.Telegram?.WebApp;
  const accelerometer = tg?.Accelerometer;
  const nativeMotion = Boolean(["android", "android_x", "ios"].includes(tg?.platform)
    && typeof accelerometer?.start === "function" && typeof tg?.onEvent === "function"
    && typeof tg?.offEvent === "function");
  const browserMotion = window.DeviceMotionEvent;
  const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const holds = new Set(document.documentElement.classList.contains("sponsor-locked") ? ["sponsor"] : []);
  let active = false, interacted = false, away = false, nativeFailed = false;
  let permission = typeof browserMotion?.requestPermission === "function" ? "prompt" : "granted";
  let requesting = false, releaseSensor = null, generation = 0;
  let frame = 0, lastFrame = 0, neutral = null;
  let targetX = 0, targetY = 0, currentX = 0, currentY = 0, velocityX = 0, velocityY = 0;
  const clamp = value => Math.max(-1, Math.min(1, value));

  function paint() {
    // Change one composited layer, not inherited custom properties across the SVG subtree.
    field.style.transform = "translate3d(" + (currentX * 10).toFixed(3) + "px, "
      + (currentY * 8).toFixed(3) + "px, 0) rotate("
      + (currentX * 1.6 + currentY * .35).toFixed(3) + "deg)";
  }
  function resetPosition() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; lastFrame = 0; neutral = null;
    targetX = targetY = currentX = currentY = velocityX = velocityY = 0;
    paint();
  }
  function draw(now) {
    frame = 0;
    if (!active) return;
    const delta = Math.max(0, Math.min(50, now - lastFrame)) / 1000;
    lastFrame = now;
    // Exact critically damped spring: continuous velocity, independent of display/sensor rate.
    const speed = 16, decay = Math.exp(-speed * delta);
    const dx = currentX - targetX, dy = currentY - targetY;
    const stepX = (velocityX + speed * dx) * delta;
    const stepY = (velocityY + speed * dy) * delta;
    currentX = clamp(targetX + (dx + stepX) * decay);
    currentY = clamp(targetY + (dy + stepY) * decay);
    velocityX = (velocityX - speed * stepX) * decay;
    velocityY = (velocityY - speed * stepY) * decay;
    const moving = Math.abs(targetX - currentX) + Math.abs(targetY - currentY)
      + (Math.abs(velocityX) + Math.abs(velocityY)) / speed > .0005;
    if (!moving) { currentX = targetX; currentY = targetY; velocityX = velocityY = 0; }
    paint();
    if (moving) frame = requestAnimationFrame(draw);
  }
  function sample(x, y, z) {
    if (!active || ![x, y, z].every(value => typeof value === "number" && Number.isFinite(value))) return;
    const magnitude = Math.hypot(x, y, z);
    if (magnitude < 1 || magnitude > 30) return;
    const rawAngle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
    const angle = (Number.isFinite(rawAngle) ? rawAngle : 0) * Math.PI / 180;
    const sx = x * Math.cos(angle) + y * Math.sin(angle);
    const sy = y * Math.cos(angle) - x * Math.sin(angle);
    if (!neutral) { neutral = {x: sx, y: sy}; return; }
    const nextX = clamp((sx - neutral.x) / 4), nextY = clamp((sy - neutral.y) / 4);
    // Ignore sub-pixel sensor noise; motion between readings is interpolated on every display frame.
    if (Math.hypot(nextX - targetX, nextY - targetY) < .006) return;
    targetX = nextX; targetY = nextY;
    if (!frame) { lastFrame = performance.now(); frame = requestAnimationFrame(draw); }
  }
  function stopSensor() {
    generation++;
    const release = releaseSensor;
    releaseSensor = null;
    if (release) release();
    layer.dataset.sensor = "idle";
  }
  function startBrowser() {
    if (!browserMotion || permission !== "granted" || releaseSensor || !active || !interacted) return;
    const id = ++generation;
    const changed = event => {
      if (id !== generation || !active) return;
      const value = event.accelerationIncludingGravity;
      if (value) sample(value.x, value.y, value.z);
    };
    window.addEventListener("devicemotion", changed, {passive: true});
    releaseSensor = () => window.removeEventListener("devicemotion", changed);
    layer.dataset.sensor = "browser";
  }
  function startNative() {
    const id = ++generation;
    let live = true, owned = false;
    const changed = () => {
      if (live && id === generation) sample(accelerometer.x, accelerometer.y, accelerometer.z);
    };
    const failed = () => {
      if (!live || id !== generation) return;
      nativeFailed = true;
      stopSensor();
      startBrowser();
    };
    const release = () => {
      live = false;
      for (const [name, fn] of [["accelerometerChanged", changed], ["accelerometerFailed", failed], ["accelerometerStopped", failed]]) {
        try { tg.offEvent(name, fn); } catch (_) { /* Older Telegram clients may reject unsupported events. */ }
      }
      if (owned) { try { accelerometer.stop(); } catch (_) { /* Decoration must not affect the app. */ } }
    };
    releaseSensor = release;
    try {
      tg.onEvent("accelerometerChanged", changed);
      tg.onEvent("accelerometerFailed", failed);
      tg.onEvent("accelerometerStopped", failed);
      // Observe an existing owner without changing its rate or stopping its sensor later.
      if (!accelerometer.isStarted) {
        owned = true;
        accelerometer.start({refresh_rate: 40}, ok => { if (ok === false) failed(); });
      }
      if (releaseSensor === release) layer.dataset.sensor = "telegram";
    } catch (_) { failed(); }
  }
  function startSensor() {
    if (releaseSensor || !active || !interacted) return;
    if (nativeMotion && !nativeFailed) startNative();
    else startBrowser();
  }
  function sync() {
    const blocked = away || document.hidden || preference?.matches || holds.size > 0
      || document.documentElement.classList.contains("splash-open") || document.body.classList.contains("sk-lock");
    const next = !blocked;
    if (active !== next) {
      active = next;
      layer.dataset.motion = active ? "running" : "paused";
      if (!active) { stopSensor(); resetPosition(); }
    }
    if (active) startSensor();
  }
  function gesture() {
    interacted = true;
    sync();
    if (!active || (nativeMotion && !nativeFailed) || permission !== "prompt" || requesting) return;
    requesting = true;
    try {
      // iOS permits this request only directly inside a user gesture. Never prompt on page load or resume.
      Promise.resolve(browserMotion.requestPermission()).then(value => {
        permission = value === "granted" ? "granted" : "denied";
        requesting = false;
        sync();
      }, () => { permission = "denied"; requesting = false; });
    } catch (_) { permission = "denied"; requesting = false; }
  }
  window.YooBackdrop = Object.freeze({
    pause(reason) { holds.add(reason); sync(); },
    resume(reason) {
      holds.delete(reason);
      // SHAKE may be finishing a synchronous failure callback. Let its cleanup return before restarting.
      Promise.resolve().then(sync);
    }
  });
  document.addEventListener("pointerdown", gesture, {passive: true});
  document.addEventListener("keydown", gesture, {passive: true});
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", () => { away = true; sync(); });
  window.addEventListener("pageshow", () => { away = false; sync(); });
  window.addEventListener("orientationchange", resetPosition);
  window.screen?.orientation?.addEventListener?.("change", resetPosition);
  if (preference?.addEventListener) preference.addEventListener("change", sync);
  else preference?.addListener?.(sync);
  const observer = new MutationObserver(sync);
  observer.observe(document.documentElement, {attributes: true, attributeFilter: ["class"]});
  observer.observe(document.body, {attributes: true, attributeFilter: ["class"]});
  resetPosition();
  sync();
})();
