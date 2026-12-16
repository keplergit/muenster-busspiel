import { BUS_TYPES, ROUTES } from './routes.js';
import {
  STOP_DISTANCE_M,
  getActiveStopKey,
  getCurrentRoute,
  getNextStopName,
  getWaitingCountForKey,
  isNearStop,
  resetStopWaiting,
  spawnDoorActor,
  state,
  takeWaitingPassengerForKey
} from './state.js';
import { audio } from './audio.js';
import { DepotRenderer } from './depotView.js';
import { Renderer2D } from './renderer2d.js';
import { Renderer3D } from './renderer3d.js';
import { getRealTrack, getRealTrackStopStatus } from './realTrack.js';
import { renderMinimap } from './minimap.js';
import { updateTraffic } from './traffic.js';

// DOM refs
const modeBtns = document.querySelectorAll('.mode-btn');
const trackChips = document.querySelectorAll('.cam-chip[data-track]');
const minimapCanvas = document.getElementById('minimapCanvas');
const camSwitchBar = document.getElementById('camSwitchBar');
const camChips = document.querySelectorAll('.cam-chip[data-cam]');
const btnLookRight = document.getElementById('btnLookRight');
const viewDepot = document.getElementById('viewDepot');
const viewDrive = document.getElementById('viewDrive');
const canvas2d = document.getElementById('canvas2d');
const container3d = document.getElementById('container3d');
const depotCanvas = document.getElementById('depotCanvas');
const depotStatusPill = document.getElementById('depotStatusPill');
const routeGrid = document.getElementById('routeGrid');
const busCards = document.querySelectorAll('.bus-card');

const hudLineNum = document.getElementById('hudLineNum');
const hudDest = document.getElementById('hudDest');
const hudNextStop = document.getElementById('hudNextStop');
const hudPassengers = document.getElementById('hudPassengers');
const hudBattery = document.getElementById('hudBattery');
const hudStopLamp = document.getElementById('hudStopLamp');
const announceToast = document.getElementById('announceToast');
const speedNum = document.getElementById('speedNum');

const btnDepotWash = document.getElementById('btnDepotWash');
const btnDepotCharge = document.getElementById('btnDepotCharge');
const btnDepotHonk = document.getElementById('btnDepotHonk');
const btnGo2D = document.getElementById('btnGo2D');
const btnGo3D = document.getElementById('btnGo3D');

const btnBrake = document.getElementById('btnBrake');
const btnGas = document.getElementById('btnGas');
const btnDoors = document.getElementById('btnDoors');
const btnHonk = document.getElementById('btnHonk');
const btnBlinker = document.getElementById('btnBlinker');
const btnLight = document.getElementById('btnLight');
const btnNight = document.getElementById('btnNight');
const btnRain = document.getElementById('btnRain');
const btnAnnounce = document.getElementById('btnAnnounce');
const btnTurnaround = document.getElementById('btnTurnaround');
const breakBanner = document.getElementById('breakBanner');
const steerCluster = document.getElementById('steerCluster');
const btnSteerLeft = document.getElementById('btnSteerLeft');
const btnSteerRight = document.getElementById('btnSteerRight');
const wheelVisual = document.getElementById('wheelVisual');
const wheelSvg = wheelVisual.querySelector('.wheel-svg');

// Renderers
const depotRenderer = new DepotRenderer(depotCanvas);
const renderer2d = new Renderer2D(canvas2d);
let renderer3d = null;

function ensure3D() {
  if (!renderer3d) {
    renderer3d = new Renderer3D(container3d);
  }
  return renderer3d;
}

// Toast + optional German voice helper (so 4-year-old hears every notice!)
let toastTimer = null;
function showToast(msg, speakIt = true, withChime = false) {
  announceToast.textContent = msg;
  announceToast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => announceToast.classList.remove('show'), 2900);
  if (speakIt) {
    audio.speak(msg, withChime);
  }
}

// Build route buttons in depot
ROUTES.forEach((route, idx) => {
  const btn = document.createElement('button');
  btn.className = 'route-pill' + (idx === state.routeIdx ? ' selected' : '');
  btn.style.background = route.color;
  btn.innerHTML = `<span>${route.num}</span><small>${route.shortDest}</small>`;
  btn.addEventListener('click', () => {
    state.routeIdx = idx;
    state.distanceM = 0;
    state.lastStopSegment = -1;
    state.lastAutoAnnouncedKey = '';
    resetStopWaiting();
    if (route.isNightRoute) {
      state.night = true;
      state.light = true;
      syncCockpitButtons();
    }
    document.querySelectorAll('.route-pill').forEach((p) => p.classList.remove('selected'));
    btn.classList.add('selected');
    audio.switchClick();
    updateUI();
  });
  routeGrid.appendChild(btn);
});

// Bus type cards
busCards.forEach((card) => {
  card.addEventListener('click', () => {
    state.busType = card.dataset.bus;
    busCards.forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
    audio.switchClick();
    updateUI();
  });
});

// Mode switching (Depot <-> 2D <-> 3D seamlessly!)
function setMode(mode) {
  state.mode = mode;
  modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  camSwitchBar.classList.toggle('hidden', mode !== '3d');
  steerCluster.classList.toggle('hidden', mode !== '3d');
  minimapCanvas.classList.toggle('hidden', mode === 'depot' || state.trackMode !== 'real');

  if (mode === 'depot') {
    viewDepot.classList.add('active');
    viewDrive.classList.remove('active');
    state.gas = false;
    state.brake = false;
    requestAnimationFrame(() => depotRenderer.resize());
  } else {
    viewDepot.classList.remove('active');
    viewDrive.classList.add('active');
    if (mode === '2d') {
      canvas2d.classList.remove('hidden');
      container3d.classList.add('hidden');
      requestAnimationFrame(() => renderer2d.resize());
    } else {
      canvas2d.classList.add('hidden');
      container3d.classList.remove('hidden');
      const r3 = ensure3D();
      requestAnimationFrame(() => r3.resize());
    }
    const route = getCurrentRoute();
    showToast(`🚌 Linie ${route.num} (${mode.toUpperCase()}) – ${getNextStopName()}`);
  }
  audio.switchClick();
  updateUI();
}

modeBtns.forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode));
});

trackChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    state.trackMode = chip.dataset.track;
    trackChips.forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
    state.distanceM = 0;
    state.busLaneX = 2.3;
    state.busYaw = 0;
    state.lastAutoAnnouncedKey = '';
    state.turnaround.lastCompletedLap = 0;
    resetStopWaiting();
    minimapCanvas.classList.toggle('hidden', state.mode === 'depot' || state.trackMode !== 'real');
    audio.switchClick();
    updateUI();
    if (state.mode !== 'depot') {
      showToast(
        state.trackMode === 'real'
          ? `🗺️ Echte Münster-Strecke mit Kurven für Linie ${getCurrentRoute().num}!`
          : `🛣️ Gerade Strecke für Linie ${getCurrentRoute().num}`
      );
    }
  });
});

btnGo2D.addEventListener('click', () => setMode('2d'));
btnGo3D.addEventListener('click', () => setMode('3d'));

// 3D camera switch
camChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    state.cam3d = chip.dataset.cam;
    if (state.cam3d !== 'cockpit') {
      state.lookRight = false;
      btnLookRight.classList.remove('active');
    }
    btnLookRight.classList.toggle('hidden', state.cam3d !== 'cockpit');
    camChips.forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
    audio.switchClick();
  });
});

btnLookRight.addEventListener('click', () => {
  state.lookRight = !state.lookRight;
  btnLookRight.classList.toggle('active', state.lookRight);
  audio.switchClick();
  showToast(state.lookRight ? '👉 Blick nach rechts zur Haltestelle & Tür' : '👀 Blick wieder nach vorn');
});

// Depot fun buttons
btnDepotWash.addEventListener('click', () => {
  state.washing = !state.washing;
  if (state.washing) state.charging = false;
  btnDepotWash.classList.toggle('active', state.washing);
  btnDepotCharge.classList.remove('active');
  if (state.washing) audio.doorHiss();
});

btnDepotCharge.addEventListener('click', () => {
  state.charging = !state.charging;
  if (state.charging) {
    state.washing = false;
    if (state.batteryPct > 95) state.batteryPct = 45;
  }
  btnDepotCharge.classList.toggle('active', state.charging);
  btnDepotWash.classList.remove('active');
  if (state.charging) audio.switchClick();
});

btnDepotHonk.addEventListener('click', () => {
  state.honkFlash = 20;
  audio.honk();
});

// Cockpit controls (shared across 2D & 3D!)
function bindHold(el, key) {
  const down = (e) => {
    e.preventDefault();
    state[key] = true;
    el.classList.add('pressed');
  };
  const up = (e) => {
    e.preventDefault();
    state[key] = false;
    el.classList.remove('pressed');
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointerleave', up);
  el.addEventListener('pointercancel', up);
}
bindHold(btnGas, 'gas');
bindHold(btnBrake, 'brake');

// Interactive 3D Steering Wheel (both Left/Right pads AND drag-to-steer on the wheel!)
let steerLeftHeld = false;
let steerRightHeld = false;
let dragSteer = null;

function bindSteerPad(el, isLeft) {
  const down = (e) => {
    e.preventDefault();
    if (isLeft) steerLeftHeld = true;
    else steerRightHeld = true;
    el.classList.add('pressed');
  };
  const up = (e) => {
    e.preventDefault();
    if (isLeft) steerLeftHeld = false;
    else steerRightHeld = false;
    el.classList.remove('pressed');
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointerleave', up);
  el.addEventListener('pointercancel', up);
}
bindSteerPad(btnSteerLeft, true);
bindSteerPad(btnSteerRight, false);

wheelVisual.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  wheelVisual.setPointerCapture(e.pointerId);
  dragSteer = { startX: e.clientX };
});
wheelVisual.addEventListener('pointermove', (e) => {
  if (!dragSteer) return;
  const dx = e.clientX - dragSteer.startX;
  state.steerInput = Math.max(-1, Math.min(1, dx / 45));
});
const endDrag = () => {
  dragSteer = null;
  state.steerInput = 0;
};
wheelVisual.addEventListener('pointerup', endDrag);
wheelVisual.addEventListener('pointercancel', endDrag);

// Keyboard support for PC testing
window.addEventListener('keydown', (e) => {
  if (state.mode === 'depot') return;
  if (e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW') state.gas = true;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') state.brake = true;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') steerLeftHeld = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') steerRightHeld = true;
  if (e.code === 'KeyH') triggerHonk();
  if (e.code === 'KeyT') toggleDoors();
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW') state.gas = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') state.brake = false;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') steerLeftHeld = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') steerRightHeld = false;
});

function toggleDoors() {
  if (state.speedMs > 1.2) {
    showToast('🛑 Erst anhalten, dann Türen öffnen!');
    audio.errorBeep();
    return;
  }
  state.doorsOpen = !state.doorsOpen;
  audio.doorHiss();
  if (state.doorsOpen) {
    const willAlight = state.stopRequested || state.passengers > 1;
    if (willAlight) {
      state.stopRequested = false;
      spawnDoorActor('alight');
    }

    if (isNearStop()) {
      const stopName = getNextStopName();
      const stopKey = getActiveStopKey();
      const waitingNow = getWaitingCountForKey(stopKey);

      if (waitingNow > 0) {
        showToast(
          willAlight
            ? `👋 Halt ${stopName}. Erst aussteigen, dann einsteigen!`
            : `👋 Halt ${stopName}. Alle bitte einsteigen!`
        );
        // Board ALL waiting passengers at this stop one by one – each vanishes from the stop as they walk in!
        const startDelay = willAlight ? 850 : 180;
        for (let bi = 0; bi < waitingNow; bi++) {
          setTimeout(() => {
            if (!state.doorsOpen) return;
            const spec = takeWaitingPassengerForKey(stopKey);
            if (spec) spawnDoorActor('board', spec);
          }, startDelay + bi * 650);
        }
      } else {
        showToast(`👋 Halt ${stopName}. Alle sind schon eingestiegen!`);
      }
    } else {
      showToast('🚪 Türen offen.');
    }
  } else {
    showToast('🚪 Türen schließen. Gute Fahrt!');
  }
  syncCockpitButtons();
  updateUI();
}

function triggerHonk() {
  state.honkFlash = 20;
  audio.honk();
  showToast('📯 TUUUT!', false);
}

btnDoors.addEventListener('click', toggleDoors);
btnHonk.addEventListener('click', triggerHonk);

btnBlinker.addEventListener('click', () => {
  state.blinker = !state.blinker;
  audio.blinkerClick();
  syncCockpitButtons();
});

btnLight.addEventListener('click', () => {
  state.light = !state.light;
  audio.switchClick();
  syncCockpitButtons();
});

btnNight.addEventListener('click', () => {
  state.night = !state.night;
  if (state.night) state.light = true;
  audio.switchClick();
  showToast(state.night ? '🌙 Abendfahrt durch Münster' : '☀️ Sonniger Tag in Kinderhaus');
  syncCockpitButtons();
});

btnRain.addEventListener('click', () => {
  state.rain = !state.rain;
  audio.switchClick();
  showToast(state.rain ? '🌧️ Typisch Münster – Scheibenwischer an!' : '🌤️ Regen vorbei!');
  syncCockpitButtons();
});

btnAnnounce.addEventListener('click', () => {
  const route = getCurrentRoute();
  const stopName = getNextStopName();
  showToast(`🔊 Linie ${route.num}. Nächster Halt: ${stopName}.`, true, true);
});

function startTurnaround() {
  const ta = state.turnaround;
  if (ta.active) return;
  ta.active = true;
  ta.phase = 'out';
  ta.timer = 0;
  ta.breakKind = ta.breakKind === 'pee' ? 'drink' : 'pee';
  state.gas = false;
  state.brake = false;
  state.speedMs = 0;
  state.doorsOpen = true;
  state.stopRequested = false;
  syncCockpitButtons();
  audio.doorHiss();

  const stopName = getNextStopName();
  breakBanner.classList.remove('hidden');
  breakBanner.textContent =
    ta.breakKind === 'pee'
      ? `🚽 Endhaltestelle ${stopName}: Busfahrer-Pipi-Pause!`
      : `☕ Endhaltestelle ${stopName}: Kurze Kakao-Pause!`;
  showToast(`🏁 Endhaltestelle ${stopName}! Alle bitte aussteigen. Der Busfahrer macht eine kurze Pause!`, true, true);
  spawnDoorActor('alight');
}

btnTurnaround.addEventListener('click', startTurnaround);

function syncCockpitButtons() {
  btnDoors.classList.toggle('open', state.doorsOpen);
  btnBlinker.classList.toggle('on', state.blinker);
  btnLight.classList.toggle('on', state.light);
  btnNight.classList.toggle('on', state.night);
  btnRain.classList.toggle('on', state.rain);
}

function updateUI() {
  const route = getCurrentRoute();
  const busInfo = BUS_TYPES[state.busType];
  const nextStop = getNextStopName();

  depotStatusPill.textContent = `${busInfo.isElectric ? '⚡' : '🚌'} ${busInfo.label} • Linie ${route.num} (${route.stops[0]})`;
  hudLineNum.textContent = route.num;
  hudDest.textContent = `${route.name}`;
  hudNextStop.textContent = `Nächster Halt: ${nextStop}`;
  hudPassengers.textContent = `👥 ${state.passengers}`;
  hudBattery.textContent = busInfo.isElectric ? `🔋 ${Math.round(state.batteryPct)}%` : '⛽ Voll';
  hudStopLamp.classList.toggle('lit', state.stopRequested);
}

// Resize listener
window.addEventListener('resize', () => {
  depotRenderer.resize();
  renderer2d.resize();
  if (renderer3d) renderer3d.resize();
});

// Main 60fps simulation + render loop
let lastTime = performance.now();

function tickLoop(now) {
  requestAnimationFrame(tickLoop);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  state.tick++;
  if (state.honkFlash > 0) state.honkFlash--;
  if (state.rain) state.wiperAngle += dt * 7.5;

  // Smooth door animation
  const targetDoor = state.doorsOpen ? 1 : 0;
  state.doorAnim += (targetDoor - state.doorAnim) * Math.min(1, dt * 10);

  if (state.mode === 'depot') {
    audio.updateEngine(0, true, false);
    depotRenderer.render();
    return;
  }

  // End-of-line Turnaround & Driver Break state machine
  const ta = state.turnaround;
  if (ta.active) {
    ta.timer += dt;
    state.speedMs = 0;
    audio.updateEngine(0, true, false);

    if (ta.phase === 'out' && ta.timer >= 2.2) {
      ta.phase = 'break';
      ta.timer = 0;
      if (ta.breakKind === 'pee') {
        audio.toiletFlush();
        showToast('🚽 Der Busfahrer muss mal kurz Pipi!');
      } else {
        audio.drinkSip();
        showToast('☕ Mmmh, erstmal einen warmen Kakao trinken!');
      }
    } else if (ta.phase === 'break' && ta.timer >= 2.8) {
      ta.phase = 'return';
      ta.timer = 0;
      breakBanner.textContent = '🚌 Pause vorbei – der Busfahrer kommt zurück!';
      showToast('👋 Pause vorbei! Der Busfahrer steigt wieder ein.');
    } else if (ta.phase === 'return' && ta.timer >= 2.2) {
      ta.phase = 'turn';
      ta.timer = 0;
      state.doorsOpen = false;
      syncCockpitButtons();
      audio.doorHiss();
      breakBanner.textContent = '🔄 Bus wendet in der Wendeschleife…';
      showToast('🔄 Türen zu! Jetzt wenden wir und fahren wieder zurück!');
    } else if (ta.phase === 'turn' && ta.timer >= 3.4) {
      ta.active = false;
      ta.phase = 'none';
      ta.timer = 0;
      ta.reversed = !ta.reversed;
      state.busLaneX = 2.3;
      state.busYaw = 0;
      breakBanner.classList.add('hidden');
      showToast(`🚌 Rückfahrt gestartet! Nächster Halt: ${getNextStopName()}.`);
      updateUI();
    }
  } else {
    // Shared driving physics
    const prevSpeed = state.speedMs;
    if (state.doorsOpen) {
      state.speedMs *= Math.max(0, 1 - dt * 8);
    } else if (state.gas) {
      state.speedMs = Math.min(state.maxSpeedMs, state.speedMs + dt * 7.5);
    } else if (state.brake) {
      state.speedMs = Math.max(0, state.speedMs - dt * 15);
    } else {
      state.speedMs = Math.max(0, state.speedMs - dt * 2.4);
    }

    if (state.speedMs < 0.05) state.speedMs = 0;
    if (prevSpeed > 1.2 && state.speedMs === 0) {
      audio.brakeAirRelease();
    }
    state.distanceM += state.speedMs * dt;

    // 3D Steering wheel physics (left / right lane steering within safe road bounds!)
    if (!dragSteer) {
      const targetSteer = (steerRightHeld ? 1 : 0) - (steerLeftHeld ? 1 : 0);
      state.steerInput += (targetSteer - state.steerInput) * Math.min(1, dt * 10);
    }
    wheelSvg.style.transform = `rotate(${Math.round(state.steerInput * 68)}deg)`;

    const steerFactor = Math.min(1, state.speedMs / 4.5);
    state.busLaneX += state.steerInput * steerFactor * dt * 4.2;
    state.busLaneX = Math.max(-3.1, Math.min(3.65, state.busLaneX));
    const targetYaw = -state.steerInput * steerFactor * 0.16;
    state.busYaw += (targetYaw - state.busYaw) * Math.min(1, dt * 9);

    // Continuous realistic driving audio
    const busInfoNow = BUS_TYPES[state.busType] || BUS_TYPES.ebus;
    audio.updateEngine(state.speedMs, busInfoNow.isElectric, true);

    // Automatically trigger End-of-line Break + Turnaround when completing a full route lap!
    const route = getCurrentRoute();
    const lapLength = state.trackMode === 'real'
      ? getRealTrack(route.id).totalLength
      : route.stops.length * STOP_DISTANCE_M;
    const lap = Math.floor(state.distanceM / lapLength);
    if (lap > ta.lastCompletedLap) {
      ta.lastCompletedLap = lap;
      startTurnaround();
    }
  }

  // Gentle battery drain for E-bus (never stops the kid from playing!)
  if (state.busType === 'ebus' && state.speedMs > 0.5) {
    state.batteryPct = Math.max(15, state.batteryPct - dt * 0.15);
  }

  // Speedometer
  speedNum.textContent = Math.round(state.speedMs * 3.6);

  // Automatic stop announcement roughly halfway between two stops!
  if (!ta.active && state.speedMs > 1.2) {
    const route = getCurrentRoute();
    if (state.trackMode === 'real') {
      const track = getRealTrack(route.id);
      const st = getRealTrackStopStatus(track, state.distanceM, ta.reversed);
      if (!st.nearStop && st.progressToNext >= 0.48 && st.progressToNext <= 0.72) {
        const key = `real_${route.id}_${st.upcomingStopKey}_${ta.reversed}_${ta.lastCompletedLap}`;
        if (state.lastAutoAnnouncedKey !== key) {
          state.lastAutoAnnouncedKey = key;
          showToast(`🔊 Nächster Halt: ${st.upcomingStopName}`, true, true);
          updateUI();
        }
      }
    } else {
      const modNow = ((state.distanceM % STOP_DISTANCE_M) + STOP_DISTANCE_M) % STOP_DISTANCE_M;
      const segNow = Math.floor(state.distanceM / STOP_DISTANCE_M);
      if (modNow >= STOP_DISTANCE_M * 0.48 && modNow <= STOP_DISTANCE_M * 0.65) {
        const upcomingIdx = ((segNow + 1) % route.stops.length + route.stops.length) % route.stops.length;
        const stopIdx = ta.reversed ? route.stops.length - 1 - upcomingIdx : upcomingIdx;
        const upcomingName = route.stops[stopIdx];
        const key = `straight_${route.id}_${segNow + 1}_${ta.reversed}`;
        if (state.lastAutoAnnouncedKey !== key) {
          state.lastAutoAnnouncedKey = key;
          showToast(`🔊 Nächster Halt: ${upcomingName}`, true, true);
          updateUI();
        }
      }
    }
  }

  // Trigger STOP lamp before arriving at a stop
  const mod = ((state.distanceM % STOP_DISTANCE_M) + STOP_DISTANCE_M) % STOP_DISTANCE_M;
  const seg = Math.floor(state.distanceM / STOP_DISTANCE_M);
  if (mod > STOP_DISTANCE_M * 0.62 && mod < STOP_DISTANCE_M * 0.68 && !state.stopRequested && state.passengers > 1 && state.speedMs > 2) {
    state.stopRequested = true;
    audio.stopDing();
    updateUI();
  }

  if (seg !== state.lastStopSegment) {
    state.lastStopSegment = seg;
    updateUI();
  }

  // Update oncoming traffic & emergency vehicles (Fire / Ambulance / Police with siren!)
  updateTraffic(dt, state.speedMs, state.mode !== 'depot', (emerg) => {
    audio.playSiren(emerg.type);
    const notices = {
      fire: '🚒 Tatütata! Die Feuerwehr Münster kommt vorbei!',
      ambulance: '🚑 Tatütata! Ein Rettungswagen mit Blaulicht!',
      police: '🚓 Tatütata! Die Polizei fährt mit Blaulicht vorbei!'
    };
    showToast(notices[emerg.type] || '🚨 Einsatzfahrzeug mit Blaulicht!', false);
  });

  // Update boarding / alighting animated passengers
  for (let i = state.doorActors.length - 1; i >= 0; i--) {
    const actor = state.doorActors[i];
    actor.progress += dt * 0.62;
    if (actor.progress >= 1) {
      if (actor.kind === 'board') {
        state.passengers = Math.min(14, state.passengers + 1);
      } else {
        state.passengers = Math.max(1, state.passengers - 1);
      }
      state.doorActors.splice(i, 1);
      updateUI();
    }
  }

  // Render active view + live minimap when on real curved route
  if (state.mode === '2d') {
    renderer2d.render();
  } else if (state.mode === '3d') {
    ensure3D().render();
  }
  if (state.trackMode === 'real') {
    renderMinimap(minimapCanvas);
  }
}

// Init
depotRenderer.resize();
renderer2d.resize();
syncCockpitButtons();
updateUI();
requestAnimationFrame(tickLoop);
