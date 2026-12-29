(() => {
  "use strict";

  const LEVELS = {
    level1: { label: "LEVEL 1", seconds: 75, detail: "Guided workshop · 75 sec", tutorial: true },
    level2: { label: "LEVEL 2", seconds: 45, detail: "Pressure finale · 45 sec", finale: true, initialPressure: 45 },
    standard: { label: "STANDARD", seconds: 35, detail: "Balanced · 35 sec" },
    endurance: { label: "ENDURANCE", seconds: 45, detail: "Relaxed · 45 sec" },
    sprint: { label: "TIME ATTACK", seconds: 25, detail: "Fierce · 25 sec" }
  };
  const TUTORIAL_STEPS = [
    {
      kicker: "LEVEL 1 / WORKSHOP INDUCTION",
      heading: "Meet the coupled wheels.",
      instruction: "Two wheels share a shaft. Gusts boost W; lulls bleed momentum. Read both RPM dials and hold W to accelerate."
    },
    {
      kicker: "LESSON 02 / SHAFT CONTROL",
      heading: "Raise, then brake.",
      instruction: "Release W. Hold S / BRAKE SHAFT and watch both RPM readings fall."
    },
    {
      kicker: "LESSON COMPLETE",
      heading: "Workshop open.",
      instruction: "Align both at 30–60 RPM and hold wind to charge. Pulse with pressure; above 70 RPM ends the run."
    }
  ];
  const TUTORIAL_GUST_SECONDS = 6;
  const TUTORIAL_LULL_SECONDS = 4;
  const TUTORIAL_GUST_BOOST = 1.25;
  const TUTORIAL_LULL_BOOST = .12;
  const TUTORIAL_LULL_DRAG = .28;
  const TUTORIAL_DRIVE_SCALE = .45;
  const FINALE_SURGE_SECONDS = 4;
  const FINALE_LULL_SECONDS = 4;
  const FINALE_SURGE_BOOST = 1.35;
  const FINALE_LULL_BOOST = .22;
  const FINALE_LULL_DRAG = .42;
  const FINALE_DRIVE_SCALE = .82;
  const FINALE_ZONE_BOOST = .12;
  const FINALE_ZONE_STALL = 9;
  const GRAVITY_TORQUE_ACCELERATION = .18;
  const GRAVITY_PARTICLE_ACCELERATION = .012;
  const ACTIONS_PER_GRAVITY_SHIFT = 5;
  const GRAVITY_DIRECTIONS = [
    { name: "DOWN", arrow: "↓", x: 0, y: 1 },
    { name: "LEFT", arrow: "←", x: -1, y: 0 },
    { name: "UP", arrow: "↑", x: 0, y: -1 },
    { name: "RIGHT", arrow: "→", x: 1, y: 0 }
  ];
  const FLYWHEEL_DRIVE_RATIOS = { brass: 2.1, patina: 2.1 };
  const FLYWHEEL_DRIVE_RESPONSE = 6;
  const SHAFT_COUPLING_RESPONSE = 3;
  const SHAFT_FLYWHEEL_LOAD = .003;
  const RPM_SAFE_MIN = 30;
  const RPM_SAFE_MAX = 60;
  const RPM_REDLINE = 70;
  const RPM_TRIM_STEP = 5;
  const RPM_TRIM_LIMIT = 50;
  const RPM_TRIM_REPEAT_DELAY = 300;
  const RPM_TRIM_REPEAT_INTERVAL = 140;
  const canvas = document.querySelector("#wind-canvas");
  const context = canvas.getContext("2d");
  const mainMenu = document.querySelector("#main-menu");
  const gameView = document.querySelector("#game-view");
  const menuInfo = document.querySelector("#menu-info");
  const menuButtons = [...document.querySelectorAll(".menu-button")];
  const backMenuButton = document.querySelector("#back-menu");
  const restartRunButton = document.querySelector("#restart-run");
  const windControl = document.querySelector("#wind-control");
  const brakeControl = document.querySelector("#brake-control");
  const pulseControl = document.querySelector("#pulse-control");
  const alignmentStatus = document.querySelector("#alignment-status");
  const alignmentReadout = document.querySelector(".alignment-readout");
  const alignmentPips = [...document.querySelectorAll(".alignment-pips i")];
  const gravityIndicator = document.querySelector("#gravity-indicator");
  const gravityDirection = document.querySelector("#gravity-direction");
  const gravityActionCount = document.querySelector("#gravity-action-count");
  const scoreValue = document.querySelector("#score-value");
  const gameplayStatusReadout = document.querySelector("#gameplay-status-readout");
  const gameplayStatus = document.querySelector("#gameplay-status");
  const gameplayStatusDetail = document.querySelector("#gameplay-status-detail");
  const windValue = document.querySelector("#wind-value");
  const windMeter = document.querySelector("#wind-meter");
  const windPhaseHint = document.querySelector("#wind-phase-hint");
  const chargeValue = document.querySelector("#charge-value");
  const chargeMeter = document.querySelector("#charge-meter");
  const chargeHint = document.querySelector("#charge-hint");
  const timerReadout = document.querySelector("#scene-timer");
  const timerLabel = document.querySelector("#scene-timer-label");
  const timerHint = document.querySelector("#scene-clock-hint");
  const objectiveCopy = document.querySelector("#objective-copy");
  const consoleKicker = document.querySelector("#console-kicker");
  const consoleHeading = document.querySelector("#console-heading");
  const consoleInstruction = document.querySelector("#console-instruction");
  const sceneToast = document.querySelector("#scene-toast");
  const redlineWarning = document.querySelector("#redline-warning");
  const sceneLevel = document.querySelector("#scene-level");
  const runResult = document.querySelector("#run-result");
  const runResultTitle = document.querySelector("#run-result-title");
  const runResultMessage = document.querySelector("#run-result-message");
  const resultScore = document.querySelector("#result-score");
  const nextLevelButton = document.querySelector("#next-level");
  const retryRunButton = document.querySelector("#retry-run");
  const resultGarageButton = document.querySelector("#result-garage");
  const rpmGauges = [
    {
      element: document.querySelector("#brass-rpm-gauge"),
      side: "brass",
      value: document.querySelector("#brass-rpm-value"),
      trimValue: document.querySelector("#brass-trim-value"),
      trimButtons: [...document.querySelectorAll("#brass-rpm-gauge .rpm-trim-controls button")],
      state: document.querySelector("#brass-rpm-state"),
      needle: document.querySelector("#brass-rpm-needle"),
      safeArc: document.querySelector("#brass-safe-arc"),
      redArc: document.querySelector("#brass-red-arc")
    },
    {
      element: document.querySelector("#patina-rpm-gauge"),
      side: "patina",
      value: document.querySelector("#patina-rpm-value"),
      trimValue: document.querySelector("#patina-trim-value"),
      trimButtons: [...document.querySelectorAll("#patina-rpm-gauge .rpm-trim-controls button")],
      state: document.querySelector("#patina-rpm-state"),
      needle: document.querySelector("#patina-rpm-needle"),
      safeArc: document.querySelector("#patina-safe-arc"),
      redArc: document.querySelector("#patina-red-arc")
    }
  ];

  let selectedLevel = localStorage.getItem("kineticLevel") || "standard";
  if (!LEVELS[selectedLevel]) selectedLevel = "standard";
  let currentRunLevel = selectedLevel;
  let musicMuted = localStorage.getItem("kineticMuteMusic") === "true";
  let effectsMuted = localStorage.getItem("kineticMuteEffects") === "true";
  let active = false;
  let windHeld = false;
  let brakeHeld = false;
  const heldTrimInputs = new Map();
  const heldTrimKeys = new Set();
  const heldTrimPointers = new Map();
  const heldTrimButtons = new Set();
  let pressure = 18;
  let charge = 0;
  let score = 0;
  let brassFlywheelSpeed = 0;
  let patinaFlywheelSpeed = 0;
  let brassFlywheelRpm = 0;
  let patinaFlywheelRpm = 0;
  let brassFlywheelAngle = 0;
  let patinaFlywheelAngle = 0;
  let brassFlywheelTrim = 0;
  let patinaFlywheelTrim = 0;
  let timeLeft = LEVELS[selectedLevel].seconds;
  let tutorialStep = 0;
  let tutorialPeakRotorSpeed = 0;
  let windCycleElapsed = 0;
  let windCyclePhase = "gust";
  let windPhaseRemaining = TUTORIAL_GUST_SECONDS;
  let gravityDirectionIndex = 0;
  let gravityVector = GRAVITY_DIRECTIONS[0];
  let actionsSinceGravityShift = 0;
  let rotorAngle = 0;
  let rotorSpeed = .12;
  let lastFrame = 0;
  let gameFrameId = null;
  let burst = 0;
  let toastTimeout;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let particles = [];
  let redlineSoundActive = false;

  function createAudioSystem() {
    let audioContext = null;
    let musicBus = null;
    let effectsBus = null;
    let musicFilter = null;
    let musicLead = null;
    let musicLeadGain = null;
    let musicBass = null;
    let musicStepTimer = null;
    let musicStep = 0;
    let unavailableReported = false;
    const wheelVoices = [];
    const effectVoices = new Map();
    const leadNotes = [220, 261.63, 329.63, 293.66, 196, 246.94, 293.66, 246.94];
    const bassNotes = [55, 65.41, 49, 58.27];
    const effects = {
      acceleration: { notes: [150], ends: [490], type: "sawtooth", duration: .3, volume: .1 },
      warning: { notes: [880, 660], ends: [660, 440], type: "square", duration: .34, volume: .08 },
      gravity: { notes: [392, 587], ends: [523, 784], type: "sine", duration: .42, volume: .11 },
      gust: { notes: [196, 294], ends: [392, 588], type: "triangle", duration: .38, volume: .075 },
      lull: { notes: [392, 262], ends: [174, 116], type: "sine", duration: .45, volume: .075 },
      win: { notes: [392, 494, 587], ends: [523, 659, 784], type: "triangle", duration: .85, volume: .12 },
      lose: { notes: [247, 185, 138], ends: [165, 124, 92], type: "sawtooth", duration: .78, volume: .1 }
    };

    function reportAudioError(message, error) {
      if (unavailableReported) return;
      unavailableReported = true;
      console.error(message, error || "");
    }

    function ensureAudioGraph() {
      if (audioContext) return true;
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        reportAudioError("Web Audio is unavailable; Kinetic Tachometer will run without audio.");
        return false;
      }

      try {
        audioContext = new AudioContextConstructor();
      } catch (error) {
        reportAudioError("Unable to initialize Kinetic Tachometer audio.", error);
        return false;
      }

      musicBus = audioContext.createGain();
      musicBus.gain.value = 0;
      musicBus.connect(audioContext.destination);
      effectsBus = audioContext.createGain();
      effectsBus.gain.value = 0;
      effectsBus.connect(audioContext.destination);

      musicFilter = audioContext.createBiquadFilter();
      musicFilter.type = "lowpass";
      musicFilter.frequency.value = 680;
      musicFilter.Q.value = .65;
      musicFilter.connect(musicBus);

      const drone = audioContext.createOscillator();
      const droneGain = audioContext.createGain();
      drone.type = "sawtooth";
      drone.frequency.value = 55;
      droneGain.gain.value = .1;
      drone.connect(droneGain);
      droneGain.connect(musicFilter);
      drone.start();

      musicBass = audioContext.createOscillator();
      const bassGain = audioContext.createGain();
      musicBass.type = "triangle";
      musicBass.frequency.value = bassNotes[0];
      bassGain.gain.value = .12;
      musicBass.connect(bassGain);
      bassGain.connect(musicFilter);
      musicBass.start();

      musicLead = audioContext.createOscillator();
      musicLeadGain = audioContext.createGain();
      musicLead.type = "triangle";
      musicLead.frequency.value = leadNotes[0];
      musicLeadGain.gain.value = .0001;
      musicLead.connect(musicLeadGain);
      musicLeadGain.connect(musicFilter);
      musicLead.start();

      [0, 1].forEach((wheelIndex) => {
        const oscillator = audioContext.createOscillator();
        const filter = audioContext.createBiquadFilter();
        const gain = audioContext.createGain();
        oscillator.type = "sawtooth";
        oscillator.frequency.value = 90 + wheelIndex * 12;
        filter.type = "bandpass";
        filter.frequency.value = 260;
        filter.Q.value = .8;
        gain.gain.value = 0;
        oscillator.connect(filter);
        filter.connect(gain);
        gain.connect(effectsBus);
        oscillator.start();
        wheelVoices.push({ oscillator, filter, gain, lastRpm: -1, wasActive: false });
      });

      effectsBus.gain.setTargetAtTime(effectsMuted ? 0 : .52, audioContext.currentTime, .08);
      return true;
    }

    function scheduleMusicStep() {
      if (!audioContext || musicMuted || audioContext.state === "closed") return;
      const now = audioContext.currentTime;
      musicLead.frequency.setTargetAtTime(leadNotes[musicStep % leadNotes.length], now, .045);
      musicBass.frequency.setTargetAtTime(bassNotes[Math.floor(musicStep / 4) % bassNotes.length], now, .12);
      musicFilter.frequency.setTargetAtTime(520 + (musicStep % 4) * 100, now, .18);
      musicLeadGain.gain.cancelScheduledValues(now);
      musicLeadGain.gain.setValueAtTime(.0001, now);
      musicLeadGain.gain.linearRampToValueAtTime(.06, now + .035);
      musicLeadGain.gain.exponentialRampToValueAtTime(.006, now + .43);
      musicStep += 1;
    }

    function startMusic() {
      if (musicMuted || musicStepTimer !== null) return;
      const now = audioContext.currentTime;
      musicBus.gain.setTargetAtTime(.2, now, .5);
      scheduleMusicStep();
      musicStepTimer = window.setInterval(scheduleMusicStep, 520);
    }

    function stopMusic() {
      if (musicStepTimer !== null) {
        window.clearInterval(musicStepTimer);
        musicStepTimer = null;
      }
      if (audioContext && musicBus) musicBus.gain.setTargetAtTime(0, audioContext.currentTime, .12);
    }

    function start() {
      if (musicMuted && effectsMuted) return;
      if (!ensureAudioGraph()) return;
      if (audioContext.state === "suspended") {
        const resumeRequest = audioContext.resume();
        if (resumeRequest && typeof resumeRequest.catch === "function") {
          resumeRequest.catch((error) => reportAudioError("Unable to resume Kinetic Tachometer audio.", error));
        }
      }
      if (!musicMuted) startMusic();
    }

    function fadeEffect(name) {
      const voice = effectVoices.get(name);
      if (!voice) return;
      effectVoices.delete(name);
      const now = audioContext.currentTime;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(.0001, now, .018);
    }

    function stopEffects() {
      [...effectVoices.keys()].forEach(fadeEffect);
    }

    function play(name) {
      if (effectsMuted || !effects[name] || !ensureAudioGraph()) return;
      const preset = effects[name];
      fadeEffect(name);
      if (effectVoices.size >= 4) fadeEffect(effectVoices.keys().next().value);

      const now = audioContext.currentTime;
      const gain = audioContext.createGain();
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.linearRampToValueAtTime(preset.volume, now + .025);
      gain.gain.exponentialRampToValueAtTime(.0001, now + preset.duration);
      gain.connect(effectsBus);
      const voice = { gain };
      effectVoices.set(name, voice);
      preset.notes.forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        oscillator.type = preset.type;
        oscillator.frequency.setValueAtTime(frequency, now);
        oscillator.frequency.linearRampToValueAtTime(preset.ends[index], now + preset.duration);
        oscillator.connect(gain);
        oscillator.onended = () => {
          if (effectVoices.get(name) === voice) effectVoices.delete(name);
        };
        oscillator.start(now);
        oscillator.stop(now + preset.duration + .02);
      });
    }

    function setMusicMuted(muted) {
      musicMuted = muted;
      localStorage.setItem("kineticMuteMusic", String(muted));
      if (muted) {
        stopMusic();
      } else {
        start();
      }
    }

    function setEffectsMuted(muted) {
      effectsMuted = muted;
      localStorage.setItem("kineticMuteEffects", String(muted));
      if (muted) {
        stopEffects();
        if (audioContext && effectsBus) effectsBus.gain.setTargetAtTime(0, audioContext.currentTime, .04);
      } else {
        start();
        if (audioContext && effectsBus) effectsBus.gain.setTargetAtTime(.52, audioContext.currentTime, .08);
      }
    }

    function updateFlywheels(brassRpm, patinaRpm, isActive) {
      if (!audioContext) return;
      const rpms = [brassRpm, patinaRpm];
      const now = audioContext.currentTime;
      wheelVoices.forEach((voice, index) => {
        const rpm = isActive ? rpms[index] : 0;
        if (voice.wasActive === isActive && Math.abs(voice.lastRpm - rpm) < .75) return;
        voice.oscillator.frequency.setTargetAtTime(85 + rpm * (index ? 3.8 : 3.2), now, .12);
        voice.filter.frequency.setTargetAtTime(190 + rpm * 7, now, .16);
        voice.gain.gain.setTargetAtTime(isActive && rpm > 1 ? .003 + Math.min(rpm, 70) * .00024 : 0, now, .18);
        voice.lastRpm = rpm;
        voice.wasActive = isActive;
      });
    }

    return { start, play, stopEffects, setMusicMuted, setEffectsMuted, updateFlywheels };
  }

  const audioSystem = createAudioSystem();

  function showMenuInfo(section) {
    if (section === "levels") {
      menuInfo.innerHTML = `
        <p class="info-kicker">SELECT YOUR TRIAL</p>
        <p class="info-title">Choose a race.</p>
        <div class="level-options">
          ${Object.entries(LEVELS).map(([id, level]) => `<button class="level-card${selectedLevel === id ? " selected" : ""}" type="button" data-level="${id}" aria-pressed="${selectedLevel === id}"><strong>${level.label}</strong><span>${level.detail}</span></button>`).join("")}
        </div>
        <button class="info-play" type="button" data-menu-play>ENTER THE ENGINE ↗</button>`;
      return;
    }
    if (section === "howto") {
      menuInfo.innerHTML = `
        <p class="info-kicker">FIELD MANUAL / QUICK START</p>
        <p class="info-title">Wake the sculpture.</p>
        <ol class="howto-list">
          <li><b>01</b><span>Choose <strong>Level 1</strong> for the guided workshop; complete it to open the <strong>Level 2 finale</strong>.</span></li>
          <li><b>02</b><span>Hold <strong>W</strong> / <strong>↑</strong> or <strong>Catch Wind</strong> to accelerate. Hold <strong>S</strong> / <strong>↓</strong> or <strong>Brake Shaft</strong> to reduce speed.</span></li>
          <li><b>03</b><span>Align both gauges: each must stay in the <strong>30–60 RPM</strong> safe band. Tap or hold <strong>− / +</strong> (A/D brass, J/L patina) to trim; holds repeat smoothly.</span></li>
          <li><b>04</b><span>Above <strong>70 RPM</strong> is redline and ends the run. Charge the core to 100 before time runs out; pulse with <strong>Space</strong>.</span></li>
          <li><b>05</b><span>In Levels 1 and 2, every fifth player action rotates gravity <strong>90° clockwise</strong>. The counterweights then load or assist the shaft as they turn, and the aether drift follows gravity. Holding a control counts once.</span></li>
          <li><b>06</b><span><strong>Level 2</strong> starts under pressure. A moving amber gust boosts the wheel it crosses; the orange stall front briefly drains momentum. Watch its path and the phase warning, then brake or trim as needed.</span></li>
        </ol>`;
      return;
    }
    if (section === "settings") {
      const accent = localStorage.getItem("kineticAccent") || "brass";
      const reduceMotion = localStorage.getItem("kineticReduceMotion") === "true";
      const muteMusic = localStorage.getItem("kineticMuteMusic") === "true";
      const muteEffects = localStorage.getItem("kineticMuteEffects") === "true";
      menuInfo.innerHTML = `
        <p class="info-kicker">PERSONALIZE THE WORKSHOP</p>
        <p class="info-title">Workshop settings.</p>
        <div class="setting-row"><span>Instrument accent</span><span class="setting-swatches" aria-label="Instrument accent">
          <button class="swatch${accent === "brass" ? " selected" : ""}" type="button" data-accent="brass" aria-label="Brass accent" aria-pressed="${accent === "brass"}"></button>
          <button class="swatch${accent === "teal" ? " selected" : ""}" type="button" data-accent="teal" aria-label="Aether teal accent" aria-pressed="${accent === "teal"}"></button>
          <button class="swatch${accent === "copper" ? " selected" : ""}" type="button" data-accent="copper" aria-label="Copper accent" aria-pressed="${accent === "copper"}"></button>
        </span></div>
        <div class="setting-row"><span>Background music</span><label class="setting-toggle"><input type="checkbox" data-mute-music aria-label="Mute background music"${muteMusic ? " checked" : ""}> Mute</label></div>
        <div class="setting-row"><span>Sound effects</span><label class="setting-toggle"><input type="checkbox" data-mute-effects aria-label="Mute sound effects"${muteEffects ? " checked" : ""}> Mute</label></div>
        <div class="setting-row"><span>Reduced motion</span><label class="setting-toggle"><input type="checkbox" data-reduce-motion${reduceMotion ? " checked" : ""}> Calm the moving gears</label></div>`;
      return;
    }
    menuInfo.innerHTML = `
      <p class="info-kicker">YOUR MACHINE AWAITS</p>
      <p class="info-title">A little wind.<br>A world of motion.</p>
      <p class="info-copy">Catch the wind. Feed the heart of the machine. Let the whole sculpture sing.</p>`;
  }

  function updateTutorialGuide() {
    if (LEVELS[selectedLevel].tutorial) {
      const step = TUTORIAL_STEPS[tutorialStep];
      consoleKicker.textContent = step.kicker;
      consoleHeading.textContent = step.heading;
      consoleInstruction.textContent = step.instruction;
      return;
    }
    if (LEVELS[selectedLevel].finale) {
      consoleKicker.textContent = "LEVEL 2 / HIGH-PRESSURE FINALE";
      consoleHeading.textContent = "Ride the pressure waves.";
      consoleInstruction.textContent = "Follow the moving gust and stall fronts; gravity shifts every fifth action and changes counterweight torque. Keep both coupled wheels in the 30–60 RPM band, pulse with pressure, and stay below 70 RPM.";
      return;
    }
    consoleKicker.textContent = "OPERATOR CONTROLS";
    consoleHeading.textContent = "Shape the momentum.";
    consoleInstruction.textContent = "W accelerates; S brakes. Keep both dials in the 30–60 RPM band; hold + / − or A/D/J/L to trim. Above 70 ends the run.";
  }

  function setTutorialStep(step) {
    tutorialStep = step;
    updateTutorialGuide();
    if (step === 2) pulseControl.disabled = false;
    updateReadouts();
    objectiveCopy.textContent = step === 1
      ? "Wind caught. Release it, then use the brake to slow both wheels."
      : step === 2
        ? "Basic controls learned. Align, charge, and pulse before the workshop clock runs out."
        : objectiveCopy.textContent;
  }

  function updateTutorialProgress() {
    if (!LEVELS[selectedLevel].tutorial) return;
    if (tutorialStep === 0 && windHeld && rotorSpeed >= .65) {
      tutorialPeakRotorSpeed = rotorSpeed;
      setTutorialStep(1);
      return;
    }
    if (tutorialStep === 1) {
      if (windHeld) tutorialPeakRotorSpeed = Math.max(tutorialPeakRotorSpeed, rotorSpeed);
      if (!windHeld && brakeHeld && rotorSpeed <= tutorialPeakRotorSpeed - .25) setTutorialStep(2);
    }
  }

  function updateWindCycle(delta) {
    const level = LEVELS[selectedLevel];
    if (!level.tutorial && !level.finale) return;
    windCycleElapsed += delta;
    const gustSeconds = level.finale ? FINALE_SURGE_SECONDS : TUTORIAL_GUST_SECONDS;
    const lullSeconds = level.finale ? FINALE_LULL_SECONDS : TUTORIAL_LULL_SECONDS;
    const cycleLength = gustSeconds + lullSeconds;
    const cyclePosition = windCycleElapsed % cycleLength;
    const nextPhase = cyclePosition < gustSeconds ? "gust" : "lull";
    windPhaseRemaining = nextPhase === "gust"
      ? gustSeconds - cyclePosition
      : cycleLength - cyclePosition;
    if (nextPhase === windCyclePhase) return;
    windCyclePhase = nextPhase;
    audioSystem.play(nextPhase === "gust" ? "gust" : "lull");
    showToast(level.finale
      ? nextPhase === "gust" ? "PRESSURE SURGE — RPM RISING" : "PRESSURE LULL — BRAKE OR TRIM"
      : nextPhase === "gust"
        ? "WIND GUST — SHAFT ACCELERATES"
        : "WIND LULL — FLYWHEEL MOMENTUM FADES");
  }

  function registerPlayerAction() {
    if (!LEVELS[selectedLevel].tutorial && !LEVELS[selectedLevel].finale) return false;
    actionsSinceGravityShift += 1;
    if (actionsSinceGravityShift < ACTIONS_PER_GRAVITY_SHIFT) return false;
    actionsSinceGravityShift = 0;
    gravityDirectionIndex = (gravityDirectionIndex + 1) % GRAVITY_DIRECTIONS.length;
    gravityVector = GRAVITY_DIRECTIONS[gravityDirectionIndex];
    audioSystem.play("gravity");
    return true;
  }

  function getGravityTorque(angle) {
    return gravityVector.y * Math.cos(angle) - gravityVector.x * Math.sin(angle);
  }

  function setAccent(accent) {
    document.body.classList.remove("accent-teal", "accent-copper");
    if (accent === "teal") document.body.classList.add("accent-teal");
    if (accent === "copper") document.body.classList.add("accent-copper");
    localStorage.setItem("kineticAccent", accent);
  }

  function updateReadouts() {
    const isTutorial = LEVELS[selectedLevel].tutorial;
    const isFinale = LEVELS[selectedLevel].finale;
    const hasWindCycle = isTutorial || isFinale;
    const tutorialLessonComplete = !isTutorial || tutorialStep >= 2;
    windValue.textContent = `${Math.round(pressure)}%`;
    windMeter.style.width = `${pressure}%`;
    const displayedScore = Math.floor(score).toLocaleString("en-US");
    if (scoreValue.textContent !== displayedScore) scoreValue.textContent = displayedScore;
    chargeValue.textContent = `${Math.round(charge)}%`;
    chargeMeter.style.width = `${charge}%`;
    timerLabel.textContent = isTutorial ? "WORKSHOP CLOCK" : isFinale ? "FINALE CLOCK" : "TIME TO DUSK";
    timerReadout.textContent = Math.max(0, timeLeft).toFixed(1);
    chargeHint.textContent = tutorialLessonComplete ? "AMBER LUMEN RESERVE" : "COMPLETE CONTROL LESSON FIRST";
    timerHint.textContent = isTutorial
      ? tutorialLessonComplete ? "CHARGE CORE BEFORE CLOCK RUNS OUT" : "LEARN WIND AND BRAKE CONTROLS"
      : isFinale ? "SURVIVE THE SURGES; CHARGE BEFORE DUSK" : "CHARGE THE HEART BEFORE NIGHTFALL";
    if (isTutorial || isFinale) {
      const countdown = Math.max(1, Math.ceil(windPhaseRemaining));
      if (isFinale) {
        const zoneTarget = getFinaleZoneTarget();
        const targetCue = zoneTarget
          ? `${zoneTarget.side} IN ${Math.max(1, Math.ceil(zoneTarget.seconds))}s`
          : "FRONT CLEAR";
        windPhaseHint.textContent = windCyclePhase === "gust"
          ? windPhaseRemaining <= 1.5
            ? `LULL IN ${countdown}s · BRAKE FOR ${targetCue}`
            : `GUST → ${targetCue} · RPM BOOST`
          : `STALL → ${targetCue} · MOMENTUM DRAIN`;
      } else {
        windPhaseHint.textContent = windCyclePhase === "gust"
          ? windPhaseRemaining <= 2
            ? `LULL IN ${countdown}s · MOMENTUM MAY FADE`
            : `GUST · ${countdown}s · WIND BOOST`
          : `LULL · ${countdown}s · RPM WILL FALL`;
      }
    } else {
      windPhaseHint.textContent = "ATMOSPHERIC FLOW";
    }
    windPhaseHint.classList.toggle("is-gust", hasWindCycle && windCyclePhase === "gust" && windPhaseRemaining > (isFinale ? 1.5 : 2));
    windPhaseHint.classList.toggle("is-warning", hasWindCycle && windCyclePhase === "gust" && windPhaseRemaining <= (isFinale ? 1.5 : 2));
    windPhaseHint.classList.toggle("is-lull", hasWindCycle && windCyclePhase === "lull");
    gravityDirection.textContent = `${gravityVector.name} ${gravityVector.arrow}`;
    gravityActionCount.textContent = isTutorial || isFinale
      ? `${actionsSinceGravityShift} / ${ACTIONS_PER_GRAVITY_SHIFT} · NEXT 90° CW`
      : "FIXED · SHIFTS OFF";
    windControl.classList.toggle("is-held", windHeld);
    windControl.classList.toggle("is-strong", pressure >= 75);
    brakeControl.classList.toggle("is-held", brakeHeld);
    pulseControl.classList.toggle("is-charged", pressure >= 30 && active && tutorialLessonComplete);
    let safeCount = 0;
    const redlineDetails = [];
    rpmGauges.forEach((gauge) => {
      const rpm = gauge.side === "brass" ? brassFlywheelRpm : patinaFlywheelRpm;
      const trim = gauge.side === "brass" ? brassFlywheelTrim : patinaFlywheelTrim;
      const progress = Math.max(0, Math.min(1, rpm / RPM_REDLINE));
      const needleRotation = `${-90 + progress * 180}deg`;
      const inSafeRange = rpm >= RPM_SAFE_MIN && rpm <= RPM_SAFE_MAX;
      const atRedline = rpm >= RPM_REDLINE;
      const state = atRedline ? "REDLINE" : inSafeRange ? "SAFE" : rpm > RPM_SAFE_MAX ? "HIGH" : "LOW";
      if (inSafeRange) safeCount += 1;
      if (atRedline) redlineDetails.push(`${gauge.side.toUpperCase()} ${Math.ceil(rpm)} RPM`);
      gauge.value.textContent = String(Math.round(rpm));
      gauge.state.textContent = state;
      gauge.trimValue.textContent = `${trim >= 0 ? "+" : ""}${trim}`;
      gauge.trimButtons.forEach((button) => { button.disabled = !active; });
      gauge.needle.style.transform = `rotate(${needleRotation})`;
      gauge.element.classList.toggle("is-safe", inSafeRange);
      gauge.element.classList.toggle("is-redline", atRedline);
    });
    audioSystem.updateFlywheels(brassFlywheelRpm, patinaFlywheelRpm, active);
    const nearRedline = brassFlywheelRpm >= 60 || patinaFlywheelRpm >= 60;
    if (nearRedline && !redlineSoundActive) audioSystem.play("warning");
    if (nearRedline) redlineSoundActive = true;
    else if (brassFlywheelRpm < 56 && patinaFlywheelRpm < 56) redlineSoundActive = false;
    redlineWarning.hidden = redlineDetails.length === 0;
    redlineWarning.textContent = redlineDetails.length
      ? `REDLINE LIMIT — ${redlineDetails.join(" / ")}`
      : "";
    alignmentStatus.textContent = safeCount === 2 ? "ALIGNMENT LOCKED" : `${safeCount} / 2 IN SAFE`;
    alignmentReadout.classList.toggle("is-aligned", safeCount === 2);
    alignmentPips.forEach((pip, index) => pip.classList.toggle("is-safe", index < safeCount));
    let statusText;
    let statusDetail;
    let statusState;
    if (!active) {
      statusText = runResult.hidden ? "STANDBY" : runResult.classList.contains("is-victory") ? "TRIAL COMPLETE" : "TRIAL FAILED";
      statusDetail = runResult.hidden ? "AWAITING OPERATOR INPUT" : runResult.classList.contains("is-victory") ? "CORE CHARGED SUCCESSFULLY" : "REDLINE OR TIME ENDED THE RUN";
      statusState = runResult.hidden ? "idle" : runResult.classList.contains("is-victory") ? "result" : "warning";
    } else if (brakeHeld) {
      statusText = "BRAKING";
      statusDetail = "SHAFT MOMENTUM REDUCING";
      statusState = "warning";
    } else if (windHeld && safeCount === 2) {
      statusText = "CHARGING";
      statusDetail = "BOTH WHEELS IN THE SAFE BAND";
      statusState = "ready";
    } else if (windHeld) {
      statusText = "CATCHING WIND";
      statusDetail = "ALIGN BOTH WHEELS TO CHARGE";
      statusState = "active";
    } else if (isTutorial && tutorialStep < 2) {
      statusText = `LESSON ${tutorialStep + 1} / 2`;
      statusDetail = tutorialStep === 0 ? "ACCELERATE, THEN RELEASE" : "BRAKE TO SLOW THE SHAFT";
      statusState = "active";
    } else if (safeCount === 2) {
      statusText = pressure >= 30 ? "PULSE READY" : "ALIGNED";
      statusDetail = pressure >= 30 ? "PRESS SPACE TO RELEASE ENERGY" : "BUILD WIND PRESSURE";
      statusState = "ready";
    } else if (safeCount === 1) {
      statusText = "1 / 2 WHEELS SAFE";
      statusDetail = "TRIM THE OTHER WHEEL";
      statusState = "warning";
    } else {
      statusText = "ALIGN BOTH WHEELS";
      statusDetail = "TARGET 30–60 RPM EACH";
      statusState = "warning";
    }
    if (gameplayStatus.textContent !== statusText) gameplayStatus.textContent = statusText;
    if (gameplayStatusDetail.textContent !== statusDetail) gameplayStatusDetail.textContent = statusDetail;
    gameplayStatusReadout.dataset.state = statusState;
  }

  function flywheelsAligned() {
    return [brassFlywheelRpm, patinaFlywheelRpm].every((rpm) => rpm >= RPM_SAFE_MIN && rpm <= RPM_SAFE_MAX);
  }

  function updateFlywheelSpeeds(delta) {
    const driveRpm = rotorSpeed * 60 / (Math.PI * 2);
    const brassZone = getFinaleZoneStrength("brass");
    const patinaZone = getFinaleZoneStrength("patina");
    const brassSurge = LEVELS[selectedLevel].finale && windCyclePhase === "gust" ? 1 + brassZone * FINALE_ZONE_BOOST : 1;
    const patinaSurge = LEVELS[selectedLevel].finale && windCyclePhase === "gust" ? 1 + patinaZone * FINALE_ZONE_BOOST : 1;
    const brassTarget = Math.max(0, driveRpm * FLYWHEEL_DRIVE_RATIOS.brass * brassSurge + brassFlywheelTrim);
    const patinaTarget = Math.max(0, driveRpm * FLYWHEEL_DRIVE_RATIOS.patina * patinaSurge + patinaFlywheelTrim);
    const driveTransfer = 1 - Math.exp(-FLYWHEEL_DRIVE_RESPONSE * delta);
    brassFlywheelRpm += (brassTarget - brassFlywheelRpm) * driveTransfer;
    patinaFlywheelRpm += (patinaTarget - patinaFlywheelRpm) * driveTransfer;
    if (LEVELS[selectedLevel].finale && windCyclePhase === "lull") {
      brassFlywheelRpm = Math.max(0, brassFlywheelRpm - brassZone * FINALE_ZONE_STALL * delta);
      patinaFlywheelRpm = Math.max(0, patinaFlywheelRpm - patinaZone * FINALE_ZONE_STALL * delta);
    }
    const couplingShare = (1 - Math.exp(-SHAFT_COUPLING_RESPONSE * delta)) * .5;
    const transferredRpm = (brassFlywheelRpm - patinaFlywheelRpm) * couplingShare;
    brassFlywheelRpm = Math.max(0, brassFlywheelRpm - transferredRpm);
    patinaFlywheelRpm = Math.max(0, patinaFlywheelRpm + transferredRpm);
    brassFlywheelSpeed = brassFlywheelRpm * (Math.PI * 2) / 60;
    patinaFlywheelSpeed = patinaFlywheelRpm * (Math.PI * 2) / 60;
  }

  function initializeFlywheelSpeeds() {
    const driveRpm = rotorSpeed * 60 / (Math.PI * 2);
    brassFlywheelRpm = Math.max(0, driveRpm * FLYWHEEL_DRIVE_RATIOS.brass + brassFlywheelTrim);
    patinaFlywheelRpm = Math.max(0, driveRpm * FLYWHEEL_DRIVE_RATIOS.patina + patinaFlywheelTrim);
    brassFlywheelSpeed = brassFlywheelRpm * (Math.PI * 2) / 60;
    patinaFlywheelSpeed = patinaFlywheelRpm * (Math.PI * 2) / 60;
  }

  function adjustFlywheel(side, delta, countsAsAction = true) {
    if (!active) return false;
    const currentTrim = side === "brass" ? brassFlywheelTrim : patinaFlywheelTrim;
    const nextTrim = Math.max(-RPM_TRIM_LIMIT, Math.min(RPM_TRIM_LIMIT, currentTrim + delta));
    if (nextTrim === currentTrim) return false;
    if (side === "brass") brassFlywheelTrim = nextTrim;
    else patinaFlywheelTrim = nextTrim;
    const gravityShifted = countsAsAction && registerPlayerAction();
    updateReadouts();
    const label = side === "brass" ? "BRASS" : "PATINA";
    if (countsAsAction) {
      showToast(gravityShifted
        ? `GRAVITY SHIFT — ${gravityVector.name} ${gravityVector.arrow}`
        : `${label} TRIM ${nextTrim >= 0 ? "+" : ""}${nextTrim} RPM`);
    }
    return true;
  }

  function startHeldTrimInput(inputId, side, delta) {
    if (!active || heldTrimInputs.has(inputId)) return;
    for (const [heldId, input] of heldTrimInputs) {
      if (heldId === inputId || input.side !== side) continue;
      if (input.delta === delta) return;
      stopHeldTrimInput(heldId);
    }
    if (!adjustFlywheel(side, delta)) return;
    heldTrimInputs.set(inputId, {
      side,
      delta,
      nextRepeatAt: performance.now() + RPM_TRIM_REPEAT_DELAY
    });
  }

  function stopHeldTrimInput(inputId) {
    heldTrimInputs.delete(inputId);
  }

  function clearHeldTrimInputs() {
    const pointers = [...heldTrimPointers.entries()];
    heldTrimInputs.clear();
    heldTrimKeys.clear();
    heldTrimPointers.clear();
    heldTrimButtons.clear();
    pointers.forEach(([pointerId, button]) => {
      if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
    });
  }

  function updateHeldTrimInputs(timestamp) {
    heldTrimInputs.forEach((input, inputId) => {
      if (timestamp < input.nextRepeatAt) return;
      if (!adjustFlywheel(input.side, input.delta, false)) {
        stopHeldTrimInput(inputId);
        return;
      }
      input.nextRepeatAt = timestamp + RPM_TRIM_REPEAT_INTERVAL;
    });
  }

  function gaugeArcPath(start, end) {
    const pointAt = (progress) => {
      const angle = (180 + progress * 180) * Math.PI / 180;
      return { x: 80 + Math.cos(angle) * 58, y: 80 + Math.sin(angle) * 58 };
    };
    const startPoint = pointAt(start);
    const endPoint = pointAt(end);
    return `M ${startPoint.x.toFixed(2)} ${startPoint.y.toFixed(2)} A 58 58 0 ${end - start > .5 ? 1 : 0} 1 ${endPoint.x.toFixed(2)} ${endPoint.y.toFixed(2)}`;
  }

  function initializeRpmGauges() {
    rpmGauges.forEach((gauge) => {
      gauge.safeArc.setAttribute("d", gaugeArcPath(RPM_SAFE_MIN / RPM_REDLINE, RPM_SAFE_MAX / RPM_REDLINE));
      gauge.redArc.setAttribute("d", gaugeArcPath(.93, 1));
    });
  }

  function getOverRedlineDetails() {
    return rpmGauges
      .filter((gauge) => {
        const rpm = gauge.side === "brass" ? brassFlywheelRpm : patinaFlywheelRpm;
        return rpm > RPM_REDLINE;
      })
      .map((gauge) => {
        const rpm = gauge.side === "brass" ? brassFlywheelRpm : patinaFlywheelRpm;
        return `${gauge.side.toUpperCase()} ${Math.ceil(rpm)} RPM`;
      });
  }

  function setWindHeld(held) {
    if (!active || windHeld === held) return;
    windHeld = held;
    if (held) audioSystem.play("acceleration");
    const gravityShifted = held && registerPlayerAction();
    updateReadouts();
    if (gravityShifted) showToast(`GRAVITY SHIFT — ${gravityVector.name} ${gravityVector.arrow}`);
  }

  function setBrakeHeld(held) {
    if (!active || brakeHeld === held) return;
    brakeHeld = held;
    const gravityShifted = held && registerPlayerAction();
    updateReadouts();
    if (gravityShifted) showToast(`GRAVITY SHIFT — ${gravityVector.name} ${gravityVector.arrow}`);
  }

  function showToast(message) {
    sceneToast.textContent = message;
    sceneToast.classList.add("show");
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => sceneToast.classList.remove("show"), 1400);
  }

  function pulseCore() {
    if (!active) return;
    if (LEVELS[selectedLevel].tutorial && tutorialStep < 2) return;
    if (!flywheelsAligned()) {
      objectiveCopy.textContent = "Align both tachometers in the green safe band first.";
      showToast("ALIGN BOTH TACHOMETERS");
      return;
    }
    if (pressure < 30) {
      objectiveCopy.textContent = "Build more wind pressure before pulsing.";
      showToast("MORE WIND REQUIRED");
      return;
    }
    registerPlayerAction();
    const boost = Math.min(12, 6 + pressure * 0.055);
    charge = Math.min(100, charge + boost);
    score += Math.round(boost * 20);
    pressure = Math.max(0, pressure - 27);
    burst = 1;
    objectiveCopy.textContent = "Aether pulse received. Keep the rotor turning.";
    showToast(`CORE PULSE +${Math.round(boost)}%`);
    updateReadouts();
    if (charge >= 100) finishRun(true);
  }

  function finishRun(won, failureReason = "nightfall") {
    setWindHeld(false);
    setBrakeHeld(false);
    clearHeldTrimInputs();
    active = false;
    audioSystem.stopEffects();
    audioSystem.updateFlywheels(0, 0, false);
    if (won) score += Math.round(Math.max(0, timeLeft) * 25);
    windControl.disabled = true;
    brakeControl.disabled = true;
    pulseControl.disabled = true;
    restartRunButton.disabled = true;
    updateReadouts();
    objectiveCopy.textContent = won
      ? LEVELS[selectedLevel].finale
        ? "The pressure finale is mastered. The aether heart is fully charged."
        : "The aether heart is awake. The sculpture sings."
      : failureReason === "redline"
        ? `${getOverRedlineDetails().join(" / ")} exceeded the 70 RPM redline. Run ended.`
        : LEVELS[selectedLevel].finale
          ? "The finale clock expired before the core was fully charged."
        : "Nightfall. Return to the garage and try again.";
    runResult.classList.toggle("is-victory", won);
    runResultTitle.textContent = won
      ? selectedLevel === "level1" ? "WORKSHOP COMPLETE" : LEVELS[selectedLevel].finale ? "FINALE COMPLETE" : "ENGINE AWAKENED"
      : failureReason === "redline" ? "REDLINE FAILURE" : "TIME EXPIRED";
    runResultMessage.textContent = objectiveCopy.textContent;
    resultScore.textContent = Math.floor(score).toLocaleString("en-US");
    nextLevelButton.hidden = !won || selectedLevel !== "level1";
    retryRunButton.textContent = `RETRY ${LEVELS[selectedLevel].label}`;
    runResult.hidden = false;
    updateReadouts();
    audioSystem.play(won ? "win" : "lose");
    if (failureReason === "redline") {
      window.clearTimeout(toastTimeout);
      sceneToast.classList.remove("show");
    } else {
      showToast(won ? "ENGINE AWAKENED" : "THE WIND HAS GONE");
    }
    (nextLevelButton.hidden ? retryRunButton : nextLevelButton).focus({ preventScroll: true });
  }

  function startRun(levelId = selectedLevel) {
    if (gameFrameId !== null) {
      cancelAnimationFrame(gameFrameId);
      gameFrameId = null;
    }
    audioSystem.start();
    audioSystem.stopEffects();
    audioSystem.updateFlywheels(0, 0, false);
    clearHeldTrimInputs();
    selectedLevel = LEVELS[levelId] ? levelId : "standard";
    currentRunLevel = selectedLevel;
    active = true;
    windHeld = false;
    brakeHeld = false;
    const level = LEVELS[selectedLevel];
    pressure = level.initialPressure === undefined ? 18 : level.initialPressure;
    charge = 0;
    score = 0;
    brassFlywheelSpeed = 0;
    patinaFlywheelSpeed = 0;
    brassFlywheelRpm = 0;
    patinaFlywheelRpm = 0;
    brassFlywheelAngle = 0;
    patinaFlywheelAngle = 0;
    brassFlywheelTrim = 0;
    patinaFlywheelTrim = 0;
    timeLeft = LEVELS[selectedLevel].seconds;
    tutorialStep = 0;
    tutorialPeakRotorSpeed = 0;
    windCycleElapsed = 0;
    windCyclePhase = level.tutorial || level.finale ? "gust" : "normal";
    windPhaseRemaining = level.tutorial
      ? TUTORIAL_GUST_SECONDS
      : level.finale ? FINALE_SURGE_SECONDS : 0;
    gravityDirectionIndex = 0;
    gravityVector = GRAVITY_DIRECTIONS[gravityDirectionIndex];
    actionsSinceGravityShift = 0;
    redlineSoundActive = false;
    runResult.hidden = true;
    rotorAngle = 0;
    rotorSpeed = .12;
    initializeFlywheelSpeeds();
    burst = 0;
    lastFrame = 0;
    mainMenu.hidden = true;
    gameView.hidden = false;
    sceneLevel.textContent = LEVELS[selectedLevel].label;
    objectiveCopy.textContent = level.tutorial
      ? "Follow the prompts, then charge the core before time runs out."
      : level.finale
        ? "Pressure is already climbing. Master the surges, align both wheels, and charge the core."
        : "Gather the wind. Awaken the engine.";
    windControl.disabled = false;
    brakeControl.disabled = false;
    pulseControl.disabled = Boolean(LEVELS[selectedLevel].tutorial);
    restartRunButton.disabled = false;
    updateTutorialGuide();
    resizeCanvas();
    updateReadouts();
    canvas.focus({ preventScroll: true });
    gameFrameId = requestAnimationFrame(gameLoop);
  }

  function restartCurrentLevel() {
    if (gameView.hidden || !LEVELS[currentRunLevel]) return;
    startRun(currentRunLevel);
  }

  function returnToMenu() {
    active = false;
    if (gameFrameId !== null) {
      cancelAnimationFrame(gameFrameId);
      gameFrameId = null;
    }
    windHeld = false;
    brakeHeld = false;
    audioSystem.stopEffects();
    audioSystem.updateFlywheels(0, 0, false);
    clearHeldTrimInputs();
    runResult.hidden = true;
    windControl.classList.remove("is-held");
    brakeControl.classList.remove("is-held");
    mainMenu.hidden = false;
    gameView.hidden = true;
    updateReadouts();
    windControl.disabled = false;
    brakeControl.disabled = false;
    pulseControl.disabled = false;
    restartRunButton.disabled = true;
    showMenuInfo("home");
    updateTutorialGuide();
    menuButtons.forEach((button) => button.classList.toggle("selected", button.dataset.menuAction === "play"));
  }

  function startNextLevel() {
    if (active || selectedLevel !== "level1" || charge < 100) return;
    selectedLevel = "level2";
    localStorage.setItem("kineticLevel", selectedLevel);
    startRun();
  }

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    particles = Array.from({ length: Math.max(46, Math.round(width * height / 16500)) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: .7 + Math.random() * 1.7,
      phase: Math.random() * Math.PI * 2,
      speed: .18 + Math.random() * .75,
      gravityX: 0,
      gravityY: 0
    }));
  }

  function getFinaleZoneState() {
    const cycleLength = FINALE_SURGE_SECONDS + FINALE_LULL_SECONDS;
    const cyclePosition = windCycleElapsed % cycleLength;
    const progress = cyclePosition / cycleLength;
    return {
      centerX: width * (-.15 + progress * 1.3),
      halfWidth: Math.max(38, width * .055),
      surge: cyclePosition < FINALE_SURGE_SECONDS
    };
  }

  function getFinaleZoneTarget() {
    const radius = Math.max(72, Math.min(width * .255, height * .255));
    const centerX = width * .51;
    const wheelRadius = radius * .29;
    const zone = getFinaleZoneState();
    const influence = zone.halfWidth + wheelRadius * .45;
    const wheels = [
      { side: "BRASS", x: centerX - radius * .31 },
      { side: "PATINA", x: centerX + radius * .31 }
    ];
    const target = wheels.find((wheel) => wheel.x + influence >= zone.centerX);
    if (!target) return null;
    const zoneSpeed = width * 1.3 / (FINALE_SURGE_SECONDS + FINALE_LULL_SECONDS);
    return {
      side: target.side,
      seconds: Math.max(0, (target.x - influence - zone.centerX) / zoneSpeed)
    };
  }

  function getFinaleZoneStrength(side) {
    if (!LEVELS[selectedLevel].finale) return 0;
    const radius = Math.max(72, Math.min(width * .255, height * .255));
    const centerX = width * .51;
    const wheelOffset = radius * .31;
    const wheelX = side === "brass" ? centerX - wheelOffset : centerX + wheelOffset;
    const wheelRadius = radius * .29;
    const zone = getFinaleZoneState();
    const influence = zone.halfWidth + wheelRadius * .45;
    return Math.max(0, 1 - Math.abs(wheelX - zone.centerX) / influence);
  }

  function drawFinaleWindZone() {
    if (!LEVELS[selectedLevel].finale) return;
    const zone = getFinaleZoneState();
    const top = height * .52;
    const zoneHeight = height * .28;
    const color = zone.surge ? "#f2bc69" : "#ff9277";
    const labelX = Math.max(44, Math.min(width - 44, zone.centerX));
    context.save();
    const gradient = context.createLinearGradient(zone.centerX - zone.halfWidth, 0, zone.centerX + zone.halfWidth, 0);
    gradient.addColorStop(0, `${color}00`);
    gradient.addColorStop(.5, `${color}40`);
    gradient.addColorStop(1, `${color}00`);
    context.fillStyle = gradient;
    context.fillRect(zone.centerX - zone.halfWidth, top, zone.halfWidth * 2, zoneHeight);
    context.strokeStyle = `${color}a8`;
    context.lineWidth = 2;
    context.setLineDash([5, 6]);
    context.beginPath();
    context.moveTo(zone.centerX - zone.halfWidth, top);
    context.lineTo(zone.centerX - zone.halfWidth, top + zoneHeight);
    context.moveTo(zone.centerX + zone.halfWidth, top);
    context.lineTo(zone.centerX + zone.halfWidth, top + zoneHeight);
    context.stroke();
    context.setLineDash([]);
    const label = zone.surge ? "GUST FRONT →" : "STALL FRONT →";
    context.font = '700 8px "DM Mono", Consolas, monospace';
    const labelWidth = context.measureText(label).width + 12;
    context.fillStyle = "#101513e8";
    context.fillRect(labelX - labelWidth / 2, top - 22, labelWidth, 15);
    context.strokeStyle = color;
    context.lineWidth = 1;
    context.strokeRect(labelX - labelWidth / 2, top - 22, labelWidth, 15);
    context.fillStyle = color;
    context.textAlign = "center";
    context.fillText(label, labelX, top - 11);
    context.beginPath();
    context.moveTo(labelX - 14, top + 12);
    context.lineTo(labelX + 14, top + 12);
    context.lineTo(labelX + 7, top + 6);
    context.moveTo(labelX + 14, top + 12);
    context.lineTo(labelX + 7, top + 18);
    context.strokeStyle = color;
    context.lineWidth = 1.5;
    context.stroke();
    context.restore();
  }

  function drawBackground(now, reducedMotion) {
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#111718");
    sky.addColorStop(.48, "#262523");
    sky.addColorStop(1, "#574633");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    const horizon = context.createRadialGradient(width * .51, height * .54, 4, width * .51, height * .54, height * .62);
    horizon.addColorStop(0, "#c08b492d");
    horizon.addColorStop(.32, "#5d75552b");
    horizon.addColorStop(1, "#10171800");
    context.fillStyle = horizon;
    context.fillRect(0, 0, width, height);

    const skyTime = reducedMotion ? 0 : now * .00015;
    for (let i = 0; i < 54; i += 1) {
      const x = ((i * 193.7) % width + Math.sin(skyTime + i) * 5 + width) % width;
      const y = (i * 83.3) % (height * .56);
      context.globalAlpha = .15 + (Math.sin(skyTime * 2 + i * 7) + 1) * .17;
      context.fillStyle = i % 4 === 0 ? "#e5c27b" : "#b8c5b4";
      context.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
    }
    context.globalAlpha = 1;

    context.fillStyle = "#141817";
    context.beginPath();
    context.moveTo(0, height * .67);
    for (let x = 0; x <= width + 60; x += 60) {
      const buildingHeight = height * (.08 + ((Math.sin(x * .031) + 1) * .025));
      context.lineTo(x, height * .67 - buildingHeight);
      context.lineTo(x + 24, height * .67 - buildingHeight);
      context.lineTo(x + 24, height * .67);
    }
    context.lineTo(width, height * .72);
    context.lineTo(0, height * .72);
    context.closePath();
    context.fill();

    const ground = context.createLinearGradient(0, height * .69, 0, height);
    ground.addColorStop(0, "#24231e");
    ground.addColorStop(1, "#121615");
    context.fillStyle = ground;
    context.fillRect(0, height * .69, width, height * .31);
    context.strokeStyle = "#d1a85b12";
    context.lineWidth = 1;
    for (let i = -7; i <= 7; i += 1) {
      context.beginPath();
      context.moveTo(width * .5 + i * 22, height);
      context.lineTo(width * .5 + i * 7, height * .68);
      context.stroke();
    }
    for (let i = 0; i < 5; i += 1) {
      const y = height * (.73 + i * i * .011);
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }
  }

  function drawWind(now, reducedMotion, accent) {
    const movement = reducedMotion ? 0 : now * .00028;
    const flow = pressure / 100;
    for (let lane = 0; lane < 11; lane += 1) {
      const y = height * (.25 + lane * .049);
      const drift = ((movement * (22 + lane * 3)) % (width + 120));
      context.beginPath();
      context.moveTo(-70 + drift, y);
      context.bezierCurveTo(width * .27, y - 36 - flow * 30, width * .5, y + 38 + flow * 25, width * .74, y - 8);
      context.bezierCurveTo(width * .87, y - 35, width + 80, y + 18, width + 80, y + 2);
      context.strokeStyle = lane % 3 === 0 ? `${accent}30` : "#8bc5b52a";
      context.lineWidth = lane % 3 === 0 ? 1.35 : .7;
      context.stroke();
    }

    particles.forEach((particle) => {
      if (!reducedMotion) {
        const gravityActive = LEVELS[selectedLevel].tutorial || LEVELS[selectedLevel].finale;
        if (gravityActive) {
          particle.gravityX = (particle.gravityX + gravityVector.x * GRAVITY_PARTICLE_ACCELERATION) * .985;
          particle.gravityY = (particle.gravityY + gravityVector.y * GRAVITY_PARTICLE_ACCELERATION) * .985;
        } else {
          particle.gravityX *= .94;
          particle.gravityY *= .94;
        }
        particle.x += particle.speed * (18 + pressure * .42);
        particle.x += particle.gravityX;
        particle.y += Math.sin(movement * 110 + particle.phase) * .19 + particle.gravityY;
        if (particle.x > width + 3) {
          particle.x = -3;
          particle.y = Math.random() * height * .76;
        } else if (particle.x < -3) {
          particle.x = width + 3;
          particle.y = Math.random() * height * .76;
        }
        if (particle.y > height + 3) particle.y = -3;
        else if (particle.y < -3) particle.y = height + 3;
      }
      const glow = .18 + (Math.sin(now * .001 + particle.phase) + 1) * .2;
      context.globalAlpha = reducedMotion ? .3 : glow;
      context.fillStyle = particle.phase % 2 > 1 ? accent : "#a8d7c6";
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
  }

  function drawGear(x, y, radius, teeth, rotation, accent) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.beginPath();
    for (let i = 0; i < teeth * 4; i += 1) {
      const angle = (i / (teeth * 4)) * Math.PI * 2;
      const step = i % 4;
      const toothRadius = step === 1 || step === 2 ? radius : radius * .9;
      const px = Math.cos(angle) * toothRadius;
      const py = Math.sin(angle) * toothRadius;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fillStyle = "#201b14";
    context.strokeStyle = accent;
    context.lineWidth = 2.2;
    context.fill();
    context.stroke();
    context.beginPath();
    context.arc(0, 0, radius * .79, 0, Math.PI * 2);
    context.strokeStyle = `${accent}88`;
    context.lineWidth = 1;
    context.stroke();
    for (let i = 0; i < teeth; i += 1) {
      const angle = (i / teeth) * Math.PI * 2;
      context.beginPath();
      context.arc(Math.cos(angle) * radius * .67, Math.sin(angle) * radius * .67, Math.max(1.3, radius * .018), 0, Math.PI * 2);
      context.fillStyle = i % 2 ? "#715735" : accent;
      context.fill();
    }
    context.restore();
  }

  function drawFlywheel(x, y, radius, rotation, accent, spokeCount, counterweight) {
    drawGear(x, y, radius, 24, rotation, accent);
    context.save();
    context.translate(x, y);
    context.rotate(rotation);

    context.lineCap = "round";
    for (let i = 0; i < spokeCount; i += 1) {
      const angle = (i / spokeCount) * Math.PI * 2;
      context.save();
      context.rotate(angle);
      context.strokeStyle = accent;
      context.lineWidth = Math.max(2, radius * .055);
      context.beginPath();
      context.moveTo(0, -radius * .15);
      context.lineTo(0, -radius * .77);
      context.stroke();
      context.strokeStyle = "#fff0ca73";
      context.lineWidth = Math.max(1, radius * .012);
      context.beginPath();
      context.moveTo(-radius * .018, -radius * .22);
      context.lineTo(-radius * .018, -radius * .69);
      context.stroke();
      context.restore();
    }

    context.beginPath();
    context.arc(0, 0, radius * .84, 0, Math.PI * 2);
    context.strokeStyle = `${accent}cc`;
    context.lineWidth = Math.max(1.5, radius * .035);
    context.stroke();

    context.beginPath();
    context.arc(radius * .69, 0, radius * .075, 0, Math.PI * 2);
    context.fillStyle = counterweight;
    context.strokeStyle = "#f4ddb0";
    context.lineWidth = 1.5;
    context.fill();
    context.stroke();

    const hub = context.createRadialGradient(-radius * .04, -radius * .06, 1, 0, 0, radius * .2);
    hub.addColorStop(0, "#e5d5ad");
    hub.addColorStop(.38, accent);
    hub.addColorStop(1, "#29251d");
    context.beginPath();
    context.arc(0, 0, radius * .2, 0, Math.PI * 2);
    context.fillStyle = hub;
    context.strokeStyle = "#e7c77f";
    context.lineWidth = 2;
    context.fill();
    context.stroke();
    context.beginPath();
    context.arc(0, 0, radius * .055, 0, Math.PI * 2);
    context.fillStyle = "#151817";
    context.fill();
    context.restore();
  }

  function drawFlywheelCoupling(cx, cy, radius, brassRotation, patinaRotation) {
    const wheelRadius = radius * .29;
    const offset = radius * .31;
    const wheelY = cy + radius * .47;
    const leftX = cx - offset;
    const rightX = cx + offset;
    const shaftStart = leftX - wheelRadius * 1.42;
    const shaftEnd = rightX + wheelRadius * 1.42;
    const brass = "#d6ac67";
    const patina = "#78b5a2";

    context.save();
    context.strokeStyle = "#15191a";
    context.lineWidth = Math.max(7, radius * .072);
    context.beginPath();
    context.moveTo(shaftStart, wheelY);
    context.lineTo(shaftEnd, wheelY);
    context.stroke();
    context.strokeStyle = "#dec17d";
    context.lineWidth = Math.max(1, radius * .012);
    context.beginPath();
    context.moveTo(shaftStart, wheelY - radius * .018);
    context.lineTo(shaftEnd, wheelY - radius * .018);
    context.stroke();

    const beltPath = () => {
      context.beginPath();
      context.moveTo(leftX, wheelY - wheelRadius);
      context.lineTo(rightX, wheelY - wheelRadius);
      context.arc(rightX, wheelY, wheelRadius, -Math.PI / 2, Math.PI / 2);
      context.lineTo(leftX, wheelY + wheelRadius);
      context.arc(leftX, wheelY, wheelRadius, Math.PI / 2, Math.PI * 1.5);
      context.closePath();
    };
    beltPath();
    context.strokeStyle = "#171b19";
    context.lineWidth = Math.max(5, radius * .045);
    context.stroke();
    beltPath();
    context.strokeStyle = "#bf965655";
    context.lineWidth = Math.max(1, radius * .009);
    context.setLineDash([radius * .035, radius * .025]);
    context.stroke();
    context.setLineDash([]);

    for (const x of [shaftStart + radius * .035, shaftEnd - radius * .035]) {
      context.fillStyle = "#25241e";
      context.strokeStyle = brass;
      context.lineWidth = 2;
      context.beginPath();
      context.roundRect(x - radius * .055, wheelY - radius * .105, radius * .11, radius * .21, radius * .025);
      context.fill();
      context.stroke();
      context.beginPath();
      context.arc(x, wheelY, radius * .025, 0, Math.PI * 2);
      context.fillStyle = "#e8d095";
      context.fill();
    }
    context.restore();

    drawFlywheel(leftX, wheelY, wheelRadius, brassRotation, brass, 7, "#f2dc9b");
    drawFlywheel(rightX, wheelY, wheelRadius, patinaRotation, patina, 9, "#a8e1c5");

    context.save();
    context.fillStyle = "#c5ad7c";
    context.font = `${Math.max(7, radius * .038)}px "DM Mono", Consolas, monospace`;
    context.textAlign = "center";
    context.fillText("TWIN FLYWHEEL  /  LINK SHAFT", cx, wheelY + wheelRadius * 1.43);
    context.restore();
  }

  function drawMachine(now, reducedMotion, accent) {
    const scale = Math.min(width * .255, height * .255);
    const radius = Math.max(72, scale);
    const cx = width * .51;
    const cy = height * .54;
    const rotorY = cy - radius * 1.38;
    const motion = reducedMotion ? 0 : rotorAngle;
    const glow = context.createRadialGradient(cx, cy, 2, cx, cy, radius * (1.7 + charge / 240));
    glow.addColorStop(0, `rgba(226, 176, 82, ${.12 + charge / 420})`);
    glow.addColorStop(.45, "#70c3ae16");
    glow.addColorStop(1, "#70c3ae00");
    context.fillStyle = glow;
    context.fillRect(cx - radius * 2, cy - radius * 2, radius * 4, radius * 4);

    context.strokeStyle = "#8b693c";
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(cx - radius * .72, cy + radius * .5);
    context.lineTo(cx - radius * 1.02, cy + radius * 1.25);
    context.lineTo(cx + radius * 1.02, cy + radius * 1.25);
    context.lineTo(cx + radius * .72, cy + radius * .5);
    context.stroke();
    context.strokeStyle = "#d0a65e";
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(cx - radius * .68, cy + radius * .55);
    context.lineTo(cx - radius * .95, cy + radius * 1.2);
    context.moveTo(cx + radius * .68, cy + radius * .55);
    context.lineTo(cx + radius * .95, cy + radius * 1.2);
    context.stroke();

    drawGear(cx, cy, radius, 28, -motion * .35, accent);
    drawGear(cx, cy, radius * .55, 20, motion * .64, "#81b9a2");
    context.save();
    context.translate(cx, cy);
    context.rotate(motion * .22);
    context.strokeStyle = "#d0a65e";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(0, 0, radius * .88, 0, Math.PI * 2);
    context.stroke();
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      context.beginPath();
      context.moveTo(Math.cos(angle) * radius * .55, Math.sin(angle) * radius * .55);
      context.lineTo(Math.cos(angle) * radius * .86, Math.sin(angle) * radius * .86);
      context.stroke();
    }
    context.restore();

    drawFlywheelCoupling(
      cx,
      cy,
      radius,
      brassFlywheelAngle,
      patinaFlywheelAngle
    );

    context.save();
    context.translate(cx, rotorY);
    context.rotate(reducedMotion ? .12 : rotorAngle * 1.25);
    for (let i = 0; i < 4; i += 1) {
      context.save();
      context.rotate((i * Math.PI) / 2);
      const blade = context.createLinearGradient(-radius * .2, 0, radius * .2, -radius * .95);
      blade.addColorStop(0, "#95653a");
      blade.addColorStop(.5, accent);
      blade.addColorStop(1, "#526b62");
      context.beginPath();
      context.moveTo(-radius * .09, -radius * .12);
      context.bezierCurveTo(-radius * .12, -radius * .4, -radius * .31, -radius * .74, -radius * .06, -radius * .99);
      context.bezierCurveTo(radius * .11, -radius * .74, radius * .18, -radius * .4, radius * .09, -radius * .12);
      context.closePath();
      context.fillStyle = blade;
      context.strokeStyle = "#e3c37e";
      context.lineWidth = 1.6;
      context.fill();
      context.stroke();
      context.beginPath();
      context.moveTo(0, -radius * .2);
      context.lineTo(0, -radius * .8);
      context.strokeStyle = "#ffe1a36b";
      context.lineWidth = 1;
      context.stroke();
      context.restore();
    }
    context.beginPath();
    context.arc(0, 0, radius * .17, 0, Math.PI * 2);
    context.fillStyle = "#282116";
    context.strokeStyle = accent;
    context.lineWidth = 3;
    context.fill();
    context.stroke();
    context.restore();

    const coreRadius = radius * (.26 + charge / 650);
    const coreGlow = context.createRadialGradient(cx, cy, 1, cx, cy, coreRadius * 2.7);
    coreGlow.addColorStop(0, `rgba(255, 232, 161, ${.48 + charge / 150})`);
    coreGlow.addColorStop(.22, `rgba(231, 160, 68, ${.28 + charge / 160})`);
    coreGlow.addColorStop(.62, "#72d3bc38");
    coreGlow.addColorStop(1, "#70c3ae00");
    context.fillStyle = coreGlow;
    context.beginPath();
    context.arc(cx, cy, coreRadius * 2.7, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(cx, cy, coreRadius, 0, Math.PI * 2);
    const core = context.createRadialGradient(cx - coreRadius * .25, cy - coreRadius * .3, 1, cx, cy, coreRadius);
    core.addColorStop(0, "#fff5c3");
    core.addColorStop(.25, charge > 45 ? "#ffdc80" : "#cda963");
    core.addColorStop(1, "#72502d");
    context.fillStyle = core;
    context.strokeStyle = "#f3ce83";
    context.lineWidth = 2;
    context.fill();
    context.stroke();

    if (burst > 0) {
      context.globalAlpha = burst;
      context.strokeStyle = accent;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(cx, cy, radius * (.55 + (1 - burst) * .9), 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }

    context.fillStyle = "#241d14";
    context.strokeStyle = accent;
    context.lineWidth = 2;
    context.beginPath();
    context.roundRect(cx - radius * 1.15, cy + radius * 1.22, radius * 2.3, radius * .18, radius * .035);
    context.fill();
    context.stroke();
    context.fillStyle = "#c69b57";
    for (let i = 0; i < 9; i += 1) {
      context.beginPath();
      context.arc(cx - radius * .98 + i * radius * .245, cy + radius * 1.31, radius * .025, 0, Math.PI * 2);
      context.fill();
    }

    const nameSize = Math.max(9, Math.min(12, radius * .075));
    context.font = `500 ${nameSize}px "DM Mono", Consolas, monospace`;
    context.textAlign = "center";
    context.fillStyle = "#c8ac76";
    context.fillText("A E T H E R   /   0 4", cx, cy + radius * 1.58);
  }

  function drawScene(now) {
    const reducedMotion = document.body.classList.contains("reduce-motion");
    const accent = getComputedStyle(document.body).getPropertyValue("--brass").trim() || "#d7ae69";
    drawBackground(now, reducedMotion);
    drawWind(now, reducedMotion, accent);
    drawMachine(now, reducedMotion, accent);
    drawFinaleWindZone();
  }

  function gameLoop(timestamp) {
    gameFrameId = null;
    if (!active) return;
    updateHeldTrimInputs(timestamp);
    const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .05) : 0;
    lastFrame = timestamp;
    if (timeLeft !== null) timeLeft -= delta;

    updateWindCycle(delta);
    const isTutorial = LEVELS[selectedLevel].tutorial;
    const isFinale = LEVELS[selectedLevel].finale;
    const windFactor = isTutorial
      ? windCyclePhase === "gust" ? TUTORIAL_GUST_BOOST : TUTORIAL_LULL_BOOST
      : isFinale
        ? windCyclePhase === "gust" ? FINALE_SURGE_BOOST : FINALE_LULL_BOOST
        : 1;
    const driveEngaged = windHeld && !brakeHeld;
    if (driveEngaged) {
      pressure = Math.min(100, pressure + delta * 39 * windFactor);
    } else {
      pressure = Math.max(0, pressure - delta * 8);
    }
    const windAcceleration = driveEngaged
      ? (2.3 + pressure * .024) * windFactor * (isTutorial ? TUTORIAL_DRIVE_SCALE : isFinale ? FINALE_DRIVE_SCALE : 1)
      : 0;
    const lullDrag = isTutorial && windCyclePhase === "lull"
      ? TUTORIAL_LULL_DRAG
      : isFinale && windCyclePhase === "lull" ? FINALE_LULL_DRAG : 0;
    const shaftDrag = .22 + rotorSpeed * .12 + lullDrag;
    const flywheelLoad = (brassFlywheelRpm + patinaFlywheelRpm) * SHAFT_FLYWHEEL_LOAD;
    const brakeDeceleration = brakeHeld ? 5.5 : 0;
    const gravityActive = isTutorial || isFinale;
    const gravityTorque = gravityActive
      ? GRAVITY_TORQUE_ACCELERATION * (getGravityTorque(brassFlywheelAngle) + getGravityTorque(patinaFlywheelAngle))
      : 0;
    rotorSpeed = Math.max(0, Math.min(4.3, rotorSpeed + (windAcceleration - shaftDrag - flywheelLoad - brakeDeceleration + gravityTorque) * delta));
    rotorAngle += delta * rotorSpeed;
    updateTutorialProgress();
    updateFlywheelSpeeds(delta);
    brassFlywheelAngle += delta * brassFlywheelSpeed;
    patinaFlywheelAngle += delta * patinaFlywheelSpeed;
    const safeWheelCount = [brassFlywheelRpm, patinaFlywheelRpm]
      .filter((rpm) => rpm >= RPM_SAFE_MIN && rpm <= RPM_SAFE_MAX).length;
    score += delta * (safeWheelCount === 2 ? 10 : safeWheelCount === 1 ? 2 : 0);
    if (driveEngaged && flywheelsAligned() && (!LEVELS[selectedLevel].tutorial || tutorialStep >= 2)) {
      charge = Math.min(100, charge + delta * (1.8 + pressure * .052));
    }
    burst = Math.max(0, burst - delta * 1.45);
    updateReadouts();
    drawScene(timestamp);

    if (brassFlywheelRpm > RPM_REDLINE || patinaFlywheelRpm > RPM_REDLINE) {
      finishRun(false, "redline");
      drawScene(timestamp);
      return;
    }
    if (charge >= 100) {
      charge = 100;
      updateReadouts();
      finishRun(true);
      drawScene(timestamp);
      return;
    }
    if (timeLeft !== null && timeLeft <= 0) {
      timeLeft = 0;
      updateReadouts();
      finishRun(false);
      drawScene(timestamp);
      return;
    }
    gameFrameId = requestAnimationFrame(gameLoop);
  }

  windControl.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    windControl.setPointerCapture(event.pointerId);
    setWindHeld(true);
  });
  windControl.addEventListener("pointerup", () => setWindHeld(false));
  windControl.addEventListener("pointercancel", () => setWindHeld(false));
  windControl.addEventListener("lostpointercapture", () => setWindHeld(false));
  brakeControl.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    brakeControl.setPointerCapture(event.pointerId);
    setBrakeHeld(true);
  });
  brakeControl.addEventListener("pointerup", () => setBrakeHeld(false));
  brakeControl.addEventListener("pointercancel", () => setBrakeHeld(false));
  brakeControl.addEventListener("lostpointercapture", () => setBrakeHeld(false));
  pulseControl.addEventListener("click", pulseCore);
  nextLevelButton.addEventListener("click", startNextLevel);
  retryRunButton.addEventListener("click", restartCurrentLevel);
  restartRunButton.addEventListener("click", restartCurrentLevel);
  resultGarageButton.addEventListener("click", returnToMenu);
  rpmGauges.forEach((gauge) => {
    gauge.trimButtons.forEach((button) => {
      const delta = Number(button.dataset.adjust) * RPM_TRIM_STEP;
      button.addEventListener("keydown", (event) => {
        const key = event.key.toLowerCase();
        if (!active || (key !== "enter" && key !== " ")) return;
        event.preventDefault();
        if (event.repeat || heldTrimKeys.has(key)) return;
        heldTrimKeys.add(key);
        startHeldTrimInput(`key:${key}`, gauge.side, delta);
      });
      button.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || !active || heldTrimButtons.has(button)) return;
        event.preventDefault();
        heldTrimButtons.add(button);
        heldTrimPointers.set(event.pointerId, button);
        button.setPointerCapture(event.pointerId);
        startHeldTrimInput(`pointer:${event.pointerId}`, gauge.side, delta);
      });
      const stopPointerTrim = (event) => {
        const heldButton = heldTrimPointers.get(event.pointerId);
        if (!heldButton) return;
        heldTrimPointers.delete(event.pointerId);
        heldTrimButtons.delete(heldButton);
        stopHeldTrimInput(`pointer:${event.pointerId}`);
      };
      button.addEventListener("pointerup", stopPointerTrim);
      button.addEventListener("pointercancel", stopPointerTrim);
      button.addEventListener("lostpointercapture", stopPointerTrim);
      button.addEventListener("click", (event) => {
        if (event.detail === 0) adjustFlywheel(gauge.side, delta);
      });
    });
  });
  backMenuButton.addEventListener("click", returnToMenu);

  menuButtons.forEach((button) => {
    button.addEventListener("click", () => {
      audioSystem.start();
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
      const selectedLevelButton = [...menuInfo.querySelectorAll("[data-level]")]
        .find((button) => button.dataset.level === selectedLevel);
      if (selectedLevelButton) selectedLevelButton.focus({ preventScroll: true });
      return;
    }
    const accentButton = event.target.closest("[data-accent]");
    if (accentButton) {
      const accent = accentButton.dataset.accent;
      setAccent(accent);
      showMenuInfo("settings");
      const selectedAccentButton = [...menuInfo.querySelectorAll("[data-accent]")]
        .find((button) => button.dataset.accent === accent);
      if (selectedAccentButton) selectedAccentButton.focus({ preventScroll: true });
      return;
    }
    if (event.target.closest("[data-menu-play]")) startRun();
  });

  menuInfo.addEventListener("change", (event) => {
    if (event.target.matches("[data-reduce-motion]")) {
      document.body.classList.toggle("reduce-motion", event.target.checked);
      localStorage.setItem("kineticReduceMotion", String(event.target.checked));
    }
    if (event.target.matches("[data-mute-music]")) audioSystem.setMusicMuted(event.target.checked);
    if (event.target.matches("[data-mute-effects]")) audioSystem.setEffectsMuted(event.target.checked);
  });

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === "r" && !event.repeat && !gameView.hidden) {
      event.preventDefault();
      restartCurrentLevel();
      return;
    }
    if (!active) return;
    const trimKey = {
      a: ["brass", -RPM_TRIM_STEP],
      d: ["brass", RPM_TRIM_STEP],
      j: ["patina", -RPM_TRIM_STEP],
      l: ["patina", RPM_TRIM_STEP]
    }[key];
    if (trimKey) {
      event.preventDefault();
      if (event.repeat || heldTrimKeys.has(key)) return;
      heldTrimKeys.add(key);
      startHeldTrimInput(`key:${key}`, trimKey[0], trimKey[1]);
    }
    if (key === "w" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!event.repeat) setWindHeld(true);
    }
    if (key === "s" || event.key === "ArrowDown") {
      event.preventDefault();
      if (!event.repeat) setBrakeHeld(true);
    }
    if (event.key === " " && !event.repeat && !(event.target instanceof Element && event.target.closest("button, a, input, select, textarea"))) {
      event.preventDefault();
      pulseCore();
    }
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    if (heldTrimKeys.delete(key)) stopHeldTrimInput(`key:${key}`);
    if (key === "w" || event.key === "ArrowUp") setWindHeld(false);
    if (key === "s" || event.key === "ArrowDown") setBrakeHeld(false);
  });
  window.addEventListener("blur", () => {
    setWindHeld(false);
    setBrakeHeld(false);
    clearHeldTrimInputs();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      setWindHeld(false);
      setBrakeHeld(false);
      clearHeldTrimInputs();
    }
  });
  window.addEventListener("resize", resizeCanvas);

  const savedAccent = localStorage.getItem("kineticAccent") || "brass";
  setAccent(savedAccent);
  if (localStorage.getItem("kineticReduceMotion") === "true") document.body.classList.add("reduce-motion");
  initializeRpmGauges();
  updateTutorialGuide();
  updateReadouts();
  showMenuInfo("home");
  resizeCanvas();
})();
