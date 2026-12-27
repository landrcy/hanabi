// HANABI — Main Controller, Canvas Aiming, Apogee Timing & Festival Finale Flow

import { HanabiAudio } from './audio.js';
import { HanabiSim, WORLD_W, WORLD_H } from './sim.js';
import { HanabiRenderer } from './renderer.js';

const canvas = document.getElementById('hanabi-canvas');
const ctx = canvas.getContext('2d');

const hudScore = document.getElementById('hud-score');
const hudChain = document.getElementById('hud-chain');
const hudApex = document.getElementById('hud-apex');
const hudTimerLbl = document.getElementById('hud-timer-lbl');
const hudTimer = document.getElementById('hud-timer');

const btnSound = document.getElementById('btn-sound');
const btnMode = document.getElementById('btn-mode');
const btnReset = document.getElementById('btn-reset');
const btnStart = document.getElementById('btn-start');
const btnDetonate = document.getElementById('btn-detonate');

const pickFestival = document.getElementById('pick-festival');
const pickZen = document.getElementById('pick-zen');
const titleOverlay = document.getElementById('title-overlay');
const titleBest = document.getElementById('title-best');

const finaleOverlay = document.getElementById('finale-overlay');
const finaleRank = document.getElementById('finale-rank');
const finaleCopy = document.getElementById('finale-copy');
const finaleGrid = document.getElementById('finale-grid');
const btnPlayAgain = document.getElementById('btn-play-again');
const btnGoZen = document.getElementById('btn-go-zen');

const audio = new HanabiAudio();
const renderer = new HanabiRenderer();
let sim = null;
let selectedMode = 'festival';

function updateHUD() {
  if (!sim) return;
  hudScore.textContent = sim.score.toLocaleString();
  hudChain.textContent = `${Math.max(1, sim.chain)}×`;
  hudApex.textContent = String(sim.apexHits);

  if (sim.mode === 'zen') {
    hudTimerLbl.textContent = 'WATCH';
    hudTimer.textContent = 'ZEN ∞';
    btnMode.textContent = 'ZEN';
  } else {
    hudTimerLbl.textContent = 'TIME';
    hudTimer.textContent = `${Math.ceil(sim.timeLeft)}s`;
    btnMode.textContent = 'FESTIVAL';
  }

  titleBest.innerHTML =
    `Festival High Score: <strong>${sim.records.highScore.toLocaleString()}</strong> · ` +
    `Best Chain: <strong>${sim.records.bestChain}×</strong>`;
}

function showFinale() {
  updateHUD();
  finaleOverlay.classList.remove('hidden');

  let rank = 'APPRENTICE PYROTECHNICIAN';
  if (sim.score >= 12000) rank = 'GRAND MASTER OF TAMAYA';
  else if (sim.score >= 7000) rank = 'ROYAL HANABI-SHI';
  else if (sim.score >= 3500) rank = 'SUMIDA RIVER ARTISAN';

  finaleRank.textContent = rank;
  finaleCopy.textContent = `The crowds along Ryōgoku Bridge cheered as ${sim.lanternsLit} sky lanterns ignited across the Edo night with a peak ${sim.bestChain}× sympathy chain.`;
  finaleGrid.innerHTML = `
    <div class="finale-stat"><span>FESTIVAL SCORE</span><strong>${sim.score.toLocaleString()}</strong></div>
    <div class="finale-stat"><span>BEST CHAIN</span><strong>${sim.bestChain}×</strong></div>
    <div class="finale-stat"><span>GOLDEN APEX BURSTS</span><strong>${sim.apexHits}</strong></div>
    <div class="finale-stat"><span>LANTERNS IGNITED</span><strong>${sim.lanternsLit}</strong></div>
  `;
}

sim = new HanabiSim(audio, {
  onHUD: updateHUD,
  onFinale: showFinale,
});
updateHUD();
window.__HANABI__ = { sim, audio };

// Responsive HiDPI Canvas
let viewW = 900, viewH = 550;
function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = Math.max(300, Math.floor(rect.width));
  viewH = Math.max(240, Math.floor(rect.height));
  canvas.width = Math.floor(viewW * dpr);
  canvas.height = Math.floor(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Click / Tap Sky to Launch Shell (or Tap Rising Shell to Detonate at Apex!)
canvas.addEventListener('pointerdown', (e) => {
  if (sim.state !== 'playing') return;
  audio.ensure();
  const rect = canvas.getBoundingClientRect();
  const wx = ((e.clientX - rect.left) / rect.width) * WORLD_W;
  const wy = ((e.clientY - rect.top) / rect.height) * WORLD_H;

  // If player taps right on a rising shell, detonate it immediately!
  if (sim.detonateBestShell(wx, wy)) return;

  // Otherwise launch a new bamboo mortar shell aimed at (wx, wy)
  sim.launchToward(wx, wy);
});

// Shell Selector Buttons
function selectShell(type) {
  sim.setShellType(type);
  document.querySelectorAll('.shell-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.shell === type);
  });
}
document.querySelectorAll('.shell-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.ensure();
    selectShell(btn.dataset.shell);
  });
});

btnDetonate.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.ensure();
  sim.detonateBestShell();
});

// Mode Chips & Header Actions
function setSelectedMode(mode) {
  selectedMode = mode;
  pickFestival.classList.toggle('active', mode === 'festival');
  pickZen.classList.toggle('active', mode === 'zen');
}
pickFestival.addEventListener('click', () => setSelectedMode('festival'));
pickZen.addEventListener('click', () => setSelectedMode('zen'));

btnStart.addEventListener('click', () => {
  audio.ensure();
  titleOverlay.classList.add('hidden');
  finaleOverlay.classList.add('hidden');
  sim.startMode(selectedMode);
});

btnPlayAgain.addEventListener('click', () => {
  audio.ensure();
  finaleOverlay.classList.add('hidden');
  sim.startMode('festival');
});

btnGoZen.addEventListener('click', () => {
  audio.ensure();
  finaleOverlay.classList.add('hidden');
  setSelectedMode('zen');
  sim.startMode('zen');
});

btnMode.addEventListener('click', () => {
  const next = sim.mode === 'festival' ? 'zen' : 'festival';
  setSelectedMode(next);
  titleOverlay.classList.add('hidden');
  finaleOverlay.classList.add('hidden');
  sim.startMode(next);
});

btnReset.addEventListener('click', () => {
  finaleOverlay.classList.add('hidden');
  if (sim.state === 'title') return;
  sim.startMode(sim.mode);
});

btnSound.addEventListener('click', () => {
  const next = !audio.enabled;
  audio.setEnabled(next);
  btnSound.textContent = next ? 'SOUND ON' : 'SOUND OFF';
});

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    audio.ensure();
    if (sim.state === 'title') {
      titleOverlay.classList.add('hidden');
      sim.startMode(selectedMode);
    } else if (sim.state === 'playing') {
      sim.detonateBestShell();
    }
    return;
  }
  if (e.code === 'Digit1') selectShell('kiku');
  else if (e.code === 'Digit2') selectShell('yanagi');
  else if (e.code === 'Digit3') selectShell('botan');
  else if (e.code === 'Digit4') selectShell('senrin');
  else if (e.code === 'KeyM') btnSound.click();
  else if (e.code === 'KeyR' && sim.state !== 'title') btnReset.click();
});

// Main 60 FPS Loop
let lastTime = performance.now();
let hudTick = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  sim.step(dt);

  // Light up Burst button when a rising shell is inside Golden Apogee!
  btnDetonate.classList.toggle('apex-ready', sim.state === 'playing' && sim.hasApexShellReady());

  hudTick += dt;
  if (hudTick > 0.15) {
    hudTick = 0;
    updateHUD();
  }

  renderer.render(ctx, sim, viewW, viewH);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
