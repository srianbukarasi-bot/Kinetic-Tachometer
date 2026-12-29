(() => {
  "use strict";

  const MAX_RPM = 8000;
  const GREEN_START = 0.68;
  const GREEN_END = 0.88;
  const LEVELS = {
    standard: { label: "STANDARD", seconds: 35, detail: "Balanced · 35 sec" },
    endurance: { label: "ENDURANCE", seconds: 45, detail: "Relaxed · 45 sec" },
    sprint: { label: "TIME ATTACK", seconds: 25, detail: "Fierce · 25 sec" }
  };
  let runSeconds = LEVELS.standard.seconds;
  const needle = document.querySelector("#needle");
  const rpmReadout = document.querySelector("#rpm-readout");
  const speedReadout = document.querySelector("#speed-readout");
  const gearReadout = document.querySelector("#gear-readout");
  const timerReadout = document.querySelector("#timer-readout");
  const gearSteps = [...document.querySelectorAll(".gear-step")];
  const gaugeArcs = document.querySelector("#gauge-arcs");
  const gaugeTicks = document.querySelector("#gauge-ticks");
  const throttleButton = document.querySelector("#throttle-button");
  const shiftButton = document.querySelector("#shift-button");
  const startButton = document.querySelector("#start-button");
  const runState = document.querySelector("#run-state");
  const messageLine = document.querySelector("#message-line");
  const shiftWindow = document.querySelector(".shift-window");
  const bestReadout = document.querySelector("#best-readout");
  const toast = document.querySelector("#toast");
  const mainMenu = document.querySelector("#main-menu");
  const gameView = document.querySelector("#game-view");
  const menuInfo = document.querySelector("#menu-info");
  const menuButtons = [...document.querySelectorAll(".menu-button")];
  const backMenuButton = document.querySelector("#back-menu");

  let running = false;
  let throttleHeld = false;
  let rpm = 0;
  let gear = 0;
  let timeLeft = runSeconds;
  let score = 0;
  let lastFrame = 0;
  let toastTimeout;
  let selectedLevel = localStorage.getItem("kineticLevel") || "standard";

  if (!LEVELS[selectedLevel]) selectedLevel = "standard";

  function showMenuInfo(section) {
    if (section === "levels") {
      menuInfo.innerHTML = `
        <p class="info-kicker">SELECT YOUR TRIAL</p>
        <p class="info-title">Choose a race.</p>
        <div class="level-options">
          ${Object.entries(LEVELS).map(([id, level]) => `<button class="level-card${selectedLevel === id ? " selected" : ""}" type="button" data-level="${id}" aria-pressed="${selectedLevel === id}"><strong>${level.label}</strong><span>${level.detail}</span></button>`).join("")}
        </div>
        <button class="info-play" type="button" data-menu-play>ENTER THE RACE ↗</button>`;
      return;
    }
    if (section === "howto") {
      menuInfo.innerHTML = `
        <p class="info-kicker">FLIGHT MANUAL / QUICK START</p>
        <p class="info-title">Three steps to speed.</p>
        <ol class="howto-list">
          <li><b>01</b><span>Hold <strong>W</strong> or <strong>↑</strong> to build engine revs.</span></li>
          <li><b>02</b><span>Press <strong>Space</strong> in the glowing green shift band.</span></li>
          <li><b>03</b><span>Shift through all five gears before the clock runs dry.</span></li>
        </ol>`;
      return;
    }
    if (section === "settings") {
      const accent = localStorage.getItem("kineticAccent") || "brass";
      const reduceMotion = localStorage.getItem("kineticReduceMotion") === "true";
      menuInfo.innerHTML = `
        <p class="info-kicker">PERSONALIZE THE COCKPIT</p>
        <p class="info-title">Workshop settings.</p>
        <div class="setting-row"><span>Instrument accent</span><span class="setting-swatches" aria-label="Instrument accent">
          <button class="swatch${accent === "brass" ? " selected" : ""}" type="button" data-accent="brass" aria-label="Brass accent" aria-pressed="${accent === "brass"}"></button>
          <button class="swatch${accent === "teal" ? " selected" : ""}" type="button" data-accent="teal" aria-label="Aether teal accent" aria-pressed="${accent === "teal"}"></button>
          <button class="swatch${accent === "copper" ? " selected" : ""}" type="button" data-accent="copper" aria-label="Copper accent" aria-pressed="${accent === "copper"}"></button>
        </span></div>
        <div class="setting-row"><span>Reduced motion</span><label class="setting-toggle"><input type="checkbox" data-reduce-motion${reduceMotion ? " checked" : ""}> Calm the moving gears</label></div>`;
      return;
    }
    menuInfo.innerHTML = `
      <p class="info-kicker">YOUR MACHINE AWAITS</p>
      <p class="info-title">Five gears.<br>One perfect run.</p>
      <p class="info-copy">Catch the green band. Shift clean. Leave the redline behind.</p>`;
  }

  function setAccent(accent) {
    document.body.classList.remove("accent-teal", "accent-copper");
    if (accent === "teal") document.body.classList.add("accent-teal");
    if (accent === "copper") document.body.classList.add("accent-copper");
    localStorage.setItem("kineticAccent", accent);
  }

  function returnToMenu() {
    running = false;
    throttleHeld = false;
    throttleButton.classList.remove("is-held");
    throttleButton.disabled = true;
    shiftButton.disabled = true;
    startButton.disabled = false;
    startButton.querySelector("span:first-child").textContent = "START ENGINE";
    mainMenu.hidden = false;
    gameView.hidden = true;
    showMenuInfo("home");
    menuButtons.forEach((button) => button.classList.toggle("selected", button.dataset.menuAction === "play"));
  }

  function pointAt(progress, radius) {
    const angle = (135 + progress * 270) * Math.PI / 180;
    return { x: 160 + Math.cos(angle) * radius, y: 169 + Math.sin(angle) * radius };
  }

  function arcPath(start, end, radius) {
    const a = pointAt(start, radius);
    const b = pointAt(end, radius);
    const largeArc = end - start > 0.5 ? 1 : 0;
    return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
  }

  function drawGauge() {
    gaugeArcs.innerHTML = [
      [0, GREEN_START, "#465052"],
      [GREEN_START, GREEN_END, "#cbf76a"],
      [GREEN_END, 0.94, "#f0b955"],
      [0.94, 1, "#ff6f5e"]
    ].map(([start, end, color]) => `<path class="gauge-segment" d="${arcPath(start, end, 130)}" stroke="${color}"></path>`).join("");

    gaugeTicks.innerHTML = Array.from({ length: 17 }, (_, index) => {
      const progress = index / 16;
      const outer = pointAt(progress, 116);
      const inner = pointAt(progress, index % 4 === 0 ? 105 : 109);
      return `<line x1="${outer.x.toFixed(2)}" y1="${outer.y.toFixed(2)}" x2="${inner.x.toFixed(2)}" y2="${inner.y.toFixed(2)}" stroke="${index >= 15 ? "#ff6f5e" : "#7c8989"}" stroke-width="${index % 4 === 0 ? 1.5 : 1}" opacity="${index % 4 === 0 ? .8 : .45}"></line>`;
    }).join("");
  }

  function setThrottle(active) {
    if (!running || throttleHeld === active) return;
    throttleHeld = active;
    throttleButton.classList.toggle("is-held", active);
  }

  function render() {
    const progress = Math.max(0, Math.min(1, rpm / MAX_RPM));
    needle.style.transform = `rotate(${-135 + progress * 270}deg)`;
    rpmReadout.textContent = (rpm / 1000).toFixed(1);
    speedReadout.textContent = String(Math.round(gear * 35 + progress * 35)).padStart(2, "0");
    gearReadout.textContent = gear ? String(gear) : "N";
    timerReadout.innerHTML = `${Math.max(0, timeLeft).toFixed(1).split(".")[0]}<span>.${Math.max(0, timeLeft).toFixed(1).split(".")[1]}</span>`;
    timerReadout.classList.toggle("urgent", timeLeft <= 8 && running);
    gearSteps.forEach((step, index) => {
      step.classList.toggle("complete", index < gear);
      step.classList.toggle("active", index === gear && running);
    });

    const inWindow = progress >= GREEN_START && progress <= GREEN_END;
    shiftButton.classList.toggle("is-ready", inWindow && running);
    shiftWindow.classList.toggle("ready", inWindow && running);
  }

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add("show");
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => toast.classList.remove("show"), 1300);
  }

  function endRun(won, message) {
    setThrottle(false);
    running = false;
    throttleButton.disabled = true;
    shiftButton.disabled = true;
    startButton.disabled = false;
    startButton.querySelector("span:first-child").textContent = won ? "RUN AGAIN" : "TRY AGAIN";
    runState.classList.remove("live");
    runState.innerHTML = `<span></span> ${won ? "FINISHED" : "TIME UP"}`;
    messageLine.textContent = message;
    if (won) {
      const best = Number(localStorage.getItem("kineticBest") || 0);
      if (score > best) {
        localStorage.setItem("kineticBest", String(score));
        bestReadout.textContent = `${score} PTS`;
        showToast("NEW PERSONAL BEST");
      }
    }
    render();
  }

  function startRun() {
    running = true;
    throttleHeld = false;
    rpm = 800;
    gear = 0;
    runSeconds = LEVELS[selectedLevel].seconds;
    timeLeft = runSeconds;
    score = 0;
    lastFrame = 0;
    mainMenu.hidden = true;
    gameView.hidden = false;
    throttleButton.disabled = false;
    shiftButton.disabled = false;
    startButton.disabled = true;
    startButton.querySelector("span:first-child").textContent = "ENGINE RUNNING";
    runState.classList.add("live");
    runState.innerHTML = "<span></span> LIVE";
    messageLine.textContent = "Build revs, then shift in the green.";
    requestAnimationFrame(gameLoop);
    render();
  }

  function shiftUp() {
    if (!running) return;
    const progress = rpm / MAX_RPM;
    if (progress < GREEN_START) {
      messageLine.textContent = "Too early — build more revs.";
      showToast("TOO EARLY");
      return;
    }
    if (progress > GREEN_END) {
      rpm = Math.max(1200, rpm - 1900);
      timeLeft = Math.max(0, timeLeft - 1.5);
      messageLine.textContent = "Late shift — momentum lost.";
      showToast("LATE SHIFT · -1.5 SEC");
      render();
      return;
    }

    const timing = 1 - Math.abs(progress - 0.78) / 0.10;
    score += Math.round(500 + timing * 500);
    gear += 1;
    rpm = Math.max(2600, rpm * 0.57);
    messageLine.textContent = timing > 0.78 ? "Perfect shift — keep it rolling!" : "Clean shift — next gear.";
    showToast(timing > 0.78 ? "PERFECT SHIFT" : "CLEAN SHIFT");

    if (gear >= 5) {
      endRun(true, `Fifth gear reached · ${score} points.`);
      return;
    }
    render();
  }

  function gameLoop(timestamp) {
    if (!running) return;
    const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, 0.05) : 0;
    lastFrame = timestamp;
    timeLeft -= delta;

    if (throttleHeld) {
      rpm += 3900 * delta;
    } else {
      rpm -= (rpm > 0 ? 1750 : 0) * delta;
    }

    if (rpm >= MAX_RPM) {
      rpm = 4200;
      timeLeft -= 1.2;
      messageLine.textContent = "Redline! You lost momentum.";
      showToast("REDLINE · -1.2 SEC");
    }
    rpm = Math.max(0, rpm);
    render();

    if (timeLeft <= 0) {
      endRun(false, `You reached gear ${gear || "N"} · ${score} points. Give it another run.`);
      return;
    }
    requestAnimationFrame(gameLoop);
  }

  throttleButton.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    throttleButton.setPointerCapture(event.pointerId);
    setThrottle(true);
  });
  throttleButton.addEventListener("pointerup", () => setThrottle(false));
  throttleButton.addEventListener("pointercancel", () => setThrottle(false));
  throttleButton.addEventListener("lostpointercapture", () => setThrottle(false));
  shiftButton.addEventListener("click", shiftUp);
  startButton.addEventListener("click", startRun);
  backMenuButton.addEventListener("click", returnToMenu);

  menuButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.menuAction;
      menuButtons.forEach((item) => item.classList.toggle("selected", item === button));
      if (action === "play") {
        startRun();
        return;
      }
      showMenuInfo(action);
    });
  });

  menuInfo.addEventListener("click", (event) => {
    const levelButton = event.target.closest("[data-level]");
    if (levelButton) {
      selectedLevel = levelButton.dataset.level;
      localStorage.setItem("kineticLevel", selectedLevel);
      showMenuInfo("levels");
      return;
    }
    const accentButton = event.target.closest("[data-accent]");
    if (accentButton) {
      setAccent(accentButton.dataset.accent);
      showMenuInfo("settings");
      return;
    }
    if (event.target.closest("[data-menu-play]")) startRun();
  });

  menuInfo.addEventListener("change", (event) => {
    if (event.target.matches("[data-reduce-motion]")) {
      document.body.classList.toggle("reduce-motion", event.target.checked);
      localStorage.setItem("kineticReduceMotion", String(event.target.checked));
    }
  });

  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", " "].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    if (event.key.toLowerCase() === "w" || event.key === "ArrowUp") setThrottle(true);
    if (event.key === " " || event.key === "Enter") {
      if (!running && document.activeElement === startButton) return;
      shiftUp();
    }
  });
  window.addEventListener("keyup", (event) => {
    if (event.key.toLowerCase() === "w" || event.key === "ArrowUp") setThrottle(false);
  });
  window.addEventListener("blur", () => setThrottle(false));

  const savedAccent = localStorage.getItem("kineticAccent") || "brass";
  setAccent(savedAccent);
  if (localStorage.getItem("kineticReduceMotion") === "true") document.body.classList.add("reduce-motion");
  const savedBest = Number(localStorage.getItem("kineticBest") || 0);
  if (savedBest) bestReadout.textContent = `${savedBest} PTS`;
  throttleButton.disabled = true;
  shiftButton.disabled = true;
  showMenuInfo("home");
  drawGauge();
  render();
})();
