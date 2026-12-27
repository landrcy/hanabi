// HANABI — 1733 Sumida River Ballistic Shell Physics, Apogee Detonation & Sympathy Chains

export const WORLD_W = 1000;
export const WORLD_H = 620;
export const BRIDGE_Y = 468;
export const RIVER_Y = 492;
export const BARGES = [245, 500, 755];

const GRAVITY = 330;
const STORAGE_KEY = 'hanabi_sumida_records_v1';

export const SHELL_SPECS = {
  kiku: {
    id: 'kiku',
    name: 'KIKU',
    label: 'Chrysanthemum',
    radius: 118,
    sparks: 54,
    drag: 0.965,
    gravityMul: 0.36,
    palette: ['#f7cd63', '#f2a13b', '#e2533f', '#fff3cf'],
  },
  yanagi: {
    id: 'yanagi',
    name: 'YANAGI',
    label: 'Weeping Willow',
    radius: 108,
    sparks: 48,
    drag: 0.948,
    gravityMul: 0.72,
    palette: ['#f7eed6', '#f2cb72', '#d7b978', '#fffaf0'],
  },
  botan: {
    id: 'botan',
    name: 'BOTAN',
    label: 'Peony',
    radius: 112,
    sparks: 56,
    drag: 0.96,
    gravityMul: 0.25,
    palette: ['#e55342', '#5cc2ae', '#f8d274', '#ffe5d9'],
  },
  senrin: {
    id: 'senrin',
    name: 'SENRIN',
    label: 'Thousand Flowers',
    radius: 138,
    sparks: 28,
    drag: 0.962,
    gravityMul: 0.32,
    palette: ['#5cc2ae', '#f7cd63', '#e55342', '#e8d8f2'],
  },
};

export class HanabiSim {
  constructor(audio, callbacks = {}) {
    this.audio = audio;
    this.cb = callbacks;
    this.mode = 'festival'; // 'festival' | 'zen'
    this.state = 'title'; // 'title' | 'playing' | 'finale'
    this.selectedShell = 'kiku';
    this.records = this._loadRecords();

    this.shells = []; // rising mortar shells
    this.sparks = []; // firework ember particles with trail history
    this.blooms = []; // lingering radial flash halos for river reflection
    this.lanterns = []; // drifting paper sky lanterns
    this.cranes = []; // rare golden origami spirit cranes
    this.callouts = []; // floating woodblock score / TAMAYA! text
    this.boats = [
      { x: 130, y: 538, vx: 11, len: 62 },
      { x: 420, y: 568, vx: -8, len: 74 },
      { x: 820, y: 546, vx: -10, len: 64 },
    ];

    this.score = 0;
    this.chain = 0;
    this.bestChain = 0;
    this.chainTimer = 0;
    this.apexHits = 0;
    this.lanternsLit = 0;
    this.timeLeft = 90;
    this.time = 0;
    this.skyFlash = 0;
    this.skyFlashColor = '#f7cd63';
    this.lanternSpawnTimer = 0.6;
    this.craneSpawnTimer = 9.5;
    this.previewLaunchTimer = 0.9;
    this.launchCooldown = 0;

    this._seedInitialLanterns();
  }

  _loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { highScore: 0, bestChain: 0, totalApex: 0 };
  }

  _saveRecords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records));
    } catch (_) {}
  }

  _seedInitialLanterns() {
    this.lanterns = [];
    for (let i = 0; i < 6; i++) {
      this._spawnLantern(120 + i * 150 + (Math.random() - 0.5) * 60, 120 + Math.random() * 210);
    }
  }

  _spawnLantern(x = null, y = null) {
    const fromLeft = Math.random() < 0.5;
    this.lanterns.push({
      x: x !== null ? x : (fromLeft ? -24 : WORLD_W + 24),
      y: y !== null ? y : 95 + Math.random() * 250,
      vx: (fromLeft ? 1 : -1) * (16 + Math.random() * 18),
      vy: -3 - Math.random() * 6,
      phase: Math.random() * Math.PI * 2,
      r: 14,
      lit: false,
    });
  }

  _spawnCrane() {
    const fromLeft = Math.random() < 0.5;
    this.cranes.push({
      x: fromLeft ? -30 : WORLD_W + 30,
      y: 78 + Math.random() * 145,
      vx: (fromLeft ? 1 : -1) * (62 + Math.random() * 24),
      phase: Math.random() * Math.PI * 2,
      dir: fromLeft ? 1 : -1,
    });
  }

  startMode(mode = this.mode) {
    this.mode = mode;
    this.state = 'playing';
    this.shells = [];
    this.sparks = [];
    this.blooms = [];
    this.cranes = [];
    this.callouts = [];
    this.score = 0;
    this.chain = 0;
    this.bestChain = 0;
    this.chainTimer = 0;
    this.apexHits = 0;
    this.lanternsLit = 0;
    this.timeLeft = 90;
    this.lanternSpawnTimer = 0.8;
    this.craneSpawnTimer = 8.0;
    this._seedInitialLanterns();
    this.cb.onHUD && this.cb.onHUD();
  }

  setShellType(type) {
    if (SHELL_SPECS[type]) {
      this.selectedShell = type;
    }
  }

  hasApexShellReady() {
    return this.shells.some((sh) => Math.abs(sh.vy) < 72 && sh.age > 0.25);
  }

  // Launch a mortar shell from the closest Sumida River barge so its exact apogee reaches (tx, ty)
  launchToward(tx, ty, shellType = this.selectedShell, isPreview = false) {
    if (!isPreview && this.state !== 'playing') return false;
    if (!isPreview && this.launchCooldown > 0) return false;

    const clampedX = Math.max(70, Math.min(WORLD_W - 70, tx));
    const clampedY = Math.max(62, Math.min(375, ty));

    // Pick closest barge
    let bx = BARGES[1];
    let bestDx = Infinity;
    for (const b of BARGES) {
      const d = Math.abs(b - clampedX);
      if (d < bestDx) {
        bestDx = d;
        bx = b;
      }
    }
    const by = RIVER_Y + 6;

    // Solve exact parabolic flight time & velocity to reach apogee at (clampedX, clampedY)
    const riseH = Math.max(60, by - clampedY);
    const vy0 = -Math.sqrt(2 * GRAVITY * riseH);
    const tApex = Math.abs(vy0) / GRAVITY;
    const vx0 = (clampedX - bx) / tApex;

    this.shells.push({
      x: bx,
      y: by,
      vx: vx0,
      vy: vy0,
      targetX: clampedX,
      targetY: clampedY,
      tApex,
      age: 0,
      type: SHELL_SPECS[shellType] ? shellType : 'kiku',
      trail: [],
      isPreview,
    });

    if (!isPreview) {
      this.launchCooldown = 0.14;
      this.audio.playLaunch();
    }
    return true;
  }

  // Manual detonation (Space / button / clicking near rising shell)
  detonateBestShell(clickX = null, clickY = null) {
    if (this.state !== 'playing' || this.shells.length === 0) return false;

    let bestIdx = -1;
    let bestScore = Infinity;

    this.shells.forEach((sh, i) => {
      if (clickX !== null && clickY !== null) {
        const d = Math.hypot(sh.x - clickX, sh.y - clickY);
        if (d < 56 && d < bestScore) {
          bestScore = d;
          bestIdx = i;
        }
      } else {
        // Choose shell closest to golden apogee!
        const apexErr = Math.abs(sh.vy);
        if (apexErr < bestScore) {
          bestScore = apexErr;
          bestIdx = i;
        }
      }
    });

    if (bestIdx === -1) return false;
    const sh = this.shells.splice(bestIdx, 1)[0];
    const isPerfectApex = Math.abs(sh.vy) < 76;
    this._burstShell(sh.x, sh.y, sh.type, isPerfectApex, sh.isPreview, 0);
    return true;
  }

  _burstShell(x, y, type, isPerfectApex, isPreview, sympathyDepth) {
    const spec = SHELL_SPECS[type] || SHELL_SPECS.kiku;
    const radiusMul = isPerfectApex ? 1.36 : 1.0;
    const burstR = spec.radius * radiusMul;

    if (!isPreview) {
      this.chain = this.chainTimer > 0 ? this.chain + 1 : 1;
      this.chainTimer = 2.6;
      if (this.chain > this.bestChain) this.bestChain = this.chain;

      const basePts = isPerfectApex ? 150 : 60;
      const gained = basePts * Math.min(8, this.chain);
      this.score += gained;

      if (isPerfectApex && sympathyDepth === 0) {
        this.apexHits += 1;
        this._addCallout(x, y - 22, `GOLDEN APEX! +${gained}`, '#f7cd63', 1.15);
      }

      if (this.chain === 3) {
        this._addCallout(x, y - 44, 'TAMAYA! 3×', '#ff8b6a', 1.35);
      } else if (this.chain === 5) {
        this._addCallout(x, y - 44, 'KAGIYA! 5×', '#f7cd63', 1.45);
      } else if (this.chain >= 7 && this.chain % 2 === 1) {
        this._addCallout(x, y - 44, `EDO GRAND BLOOM! ${this.chain}×`, '#fff0b3', 1.55);
      }

      this.audio.playBurst(this.chain - 1, isPerfectApex, type);
    }

    // Subtle sky illumination flash
    this.skyFlash = Math.min(0.45, this.skyFlash + (isPerfectApex ? 0.24 : 0.14));
    this.skyFlashColor = spec.palette[0];

    this.blooms.push({
      x,
      y,
      r: burstR,
      color: spec.palette[0],
      life: 1.0,
    });

    // Emit authentic Edo firework spark geometry
    if (type === 'senrin' && sympathyDepth === 0) {
      // Splits into 5 crackling mini-flowers!
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + Math.random() * 0.4;
        const dist = 36 + Math.random() * 34;
        this._emitRing(x + Math.cos(a) * dist, y + Math.sin(a) * dist, 18, spec, 105, isPerfectApex);
      }
    } else if (type === 'botan') {
      // Crisp twin concentric Peony rings (vermilion outer + verdigris inner!)
      this._emitRing(x, y, 36, spec, 165 * radiusMul, isPerfectApex, spec.palette[0]);
      this._emitRing(x, y, 22, spec, 95 * radiusMul, isPerfectApex, spec.palette[1]);
    } else {
      // Kiku (symmetrical radial Chrysanthemum) or Yanagi (heavy drooping Willow)
      const speed = (type === 'yanagi' ? 128 : 162) * radiusMul;
      this._emitRing(x, y, spec.sparks, spec, speed, isPerfectApex);
      if (isPerfectApex) {
        this._emitRing(x, y, 20, spec, speed * 0.55, true, '#fff8dc');
      }
    }

    if (isPreview) return;

    // --- Sympathy Chain Ignitions! ---
    // 1. Ignite nearby floating Sky Lanterns
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const ln = this.lanterns[i];
      if (Math.hypot(ln.x - x, ln.y - y) <= burstR + ln.r) {
        this.lanterns.splice(i, 1);
        this.lanternsLit += 1;
        this.chain += 1;
        this.chainTimer = 2.8;
        if (this.chain > this.bestChain) this.bestChain = this.chain;
        const pts = 180 * Math.min(8, this.chain);
        this.score += pts;
        this._addCallout(ln.x, ln.y - 12, `+${pts}`, '#f7cd63', 0.92);
        this._emitRing(ln.x, ln.y, 24, SHELL_SPECS.kiku, 110, false, '#f7cd63');
        this.audio.playBurst(this.chain - 1, false, 'kiku');
        // Cascade check: sympathy lantern burst can ignite adjacent lanterns!
        if (sympathyDepth < 3) {
          this._cascadeLanterns(ln.x, ln.y, 92, sympathyDepth + 1);
        }
      }
    }

    // 2. Ignite rare Golden Origami Spirit Cranes (+500 & +4s Festival time!)
    for (let i = this.cranes.length - 1; i >= 0; i--) {
      const cr = this.cranes[i];
      if (Math.hypot(cr.x - x, cr.y - y) <= burstR + 24) {
        this.cranes.splice(i, 1);
        this.chain += 2;
        this.chainTimer = 3.0;
        if (this.chain > this.bestChain) this.bestChain = this.chain;
        const pts = 500;
        this.score += pts;
        if (this.mode === 'festival') {
          this.timeLeft = Math.min(99, this.timeLeft + 4);
        }
        this._addCallout(cr.x, cr.y - 16, 'SPIRIT CRANE! +500 · +4s', '#fff0b3', 1.3);
        this._emitRing(cr.x, cr.y, 44, SHELL_SPECS.yanagi, 175, true, '#f7cd63');
        this.audio.playCraneChime();
      }
    }

    // 3. Sympathy-detonate any other rising shells caught inside the bloom!
    if (sympathyDepth < 2) {
      for (let i = this.shells.length - 1; i >= 0; i--) {
        const other = this.shells[i];
        if (Math.hypot(other.x - x, other.y - y) <= burstR) {
          this.shells.splice(i, 1);
          this._burstShell(other.x, other.y, other.type, true, false, sympathyDepth + 1);
        }
      }
    }

    this.cb.onHUD && this.cb.onHUD();
  }

  _cascadeLanterns(cx, cy, rad, depth) {
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const ln = this.lanterns[i];
      if (Math.hypot(ln.x - cx, ln.y - cy) <= rad) {
        this.lanterns.splice(i, 1);
        this.lanternsLit += 1;
        this.chain += 1;
        if (this.chain > this.bestChain) this.bestChain = this.chain;
        const pts = 200 * Math.min(8, this.chain);
        this.score += pts;
        this._addCallout(ln.x, ln.y - 10, `${this.chain}× +${pts}`, '#ff9c6e', 1.0);
        this._emitRing(ln.x, ln.y, 20, SHELL_SPECS.botan, 96, false, '#f7cd63');
        this.audio.playBurst(this.chain - 1, false, 'botan');
        if (depth < 4) this._cascadeLanterns(ln.x, ln.y, rad * 0.9, depth + 1);
      }
    }
  }

  _emitRing(x, y, count, spec, speed, isApex, forcedColor = null) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const spd = speed * (0.82 + Math.random() * 0.3);
      const col = forcedColor || spec.palette[i % spec.palette.length];
      this.sparks.push({
        x,
        y,
        trail: [{ x, y }],
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        drag: spec.drag,
        gMul: spec.gravityMul,
        color: col,
        life: (spec.id === 'yanagi' ? 1.95 : 1.35) + Math.random() * 0.45,
        maxLife: spec.id === 'yanagi' ? 2.35 : 1.75,
        size: isApex ? 2.9 : 2.3,
      });
    }
  }

  _addCallout(x, y, text, color, scale = 1) {
    let cx = Math.max(95, Math.min(WORLD_W - 95, x));
    let cy = Math.max(48, y);
    for (let tries = 0; tries < 5; tries++) {
      const hit = this.callouts.some((c) => Math.abs(c.x - cx) < 130 && Math.abs(c.y - cy) < 26);
      if (!hit) break;
      cy = Math.max(38, cy - 26);
    }
    this.callouts.push({
      x: cx,
      y: cy,
      text,
      color,
      scale,
      life: 1.45,
      maxLife: 1.45,
    });
  }

  step(dt) {
    const cdt = Math.min(0.05, dt);
    this.time += cdt;
    this.launchCooldown = Math.max(0, this.launchCooldown - cdt);
    this.skyFlash = Math.max(0, this.skyFlash - cdt * 0.9);

    // Drift wooden Edo pleasure boats gently on the Sumida River
    for (const b of this.boats) {
      b.x += b.vx * cdt;
      if (b.x > WORLD_W + 90) b.x = -90;
      if (b.x < -90) b.x = WORLD_W + 90;
    }

    // Living ambient fireworks during Title screen
    if (this.state === 'title') {
      this.previewLaunchTimer -= cdt;
      if (this.previewLaunchTimer <= 0) {
        this.previewLaunchTimer = 1.6 + Math.random() * 1.4;
        const types = ['kiku', 'yanagi', 'botan', 'senrin'];
        const pick = types[Math.floor(Math.random() * types.length)];
        this.launchToward(170 + Math.random() * 660, 95 + Math.random() * 190, pick, true);
      }
    }

    // Active Festival countdown & chain decay
    if (this.state === 'playing') {
      if (this.chainTimer > 0) {
        this.chainTimer -= cdt;
        if (this.chainTimer <= 0) {
          this.chain = 0;
          this.cb.onHUD && this.cb.onHUD();
        }
      }

      if (this.mode === 'festival') {
        this.timeLeft = Math.max(0, this.timeLeft - cdt);
        if (this.timeLeft <= 0) {
          this._finishFestival();
        }
      }

      // Maintain drifting Sky Lanterns (6-9 across the night sky)
      this.lanternSpawnTimer -= cdt;
      if (this.lanternSpawnTimer <= 0 && this.lanterns.length < 9) {
        this.lanternSpawnTimer = 1.35 + Math.random() * 1.1;
        this._spawnLantern();
      }

      // Periodic Golden Spirit Crane across upper sky
      this.craneSpawnTimer -= cdt;
      if (this.craneSpawnTimer <= 0 && this.cranes.length < 1) {
        this.craneSpawnTimer = 13 + Math.random() * 6;
        this._spawnCrane();
      }
    }

    // Update rising shells (ballistic trajectory under gravity)
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const sh = this.shells[i];
      sh.age += cdt;
      sh.trail.push({ x: sh.x, y: sh.y });
      if (sh.trail.length > 14) sh.trail.shift();

      sh.vy += GRAVITY * cdt;
      sh.x += sh.vx * cdt;
      sh.y += sh.vy * cdt;

      // Auto-burst cleanly just past apogee (vy > 52) so shells never fall dead!
      if (sh.vy > 52 || (sh.isPreview && sh.vy >= -8)) {
        this.shells.splice(i, 1);
        this._burstShell(sh.x, sh.y, sh.type, sh.isPreview, sh.isPreview, 0);
      }
    }

    // Update glowing sparks with quadratic/exponential air drag, gravity & silk trail
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.trail.push({ x: sp.x, y: sp.y });
      if (sp.trail.length > 7) sp.trail.shift();
      const dPow = Math.pow(sp.drag, cdt * 60);
      sp.vx *= dPow;
      sp.vy = sp.vy * dPow + GRAVITY * sp.gMul * cdt;
      sp.x += sp.vx * cdt;
      sp.y += sp.vy * cdt;
      sp.life -= cdt;
      if (sp.life <= 0 || sp.y > RIVER_Y + 4) {
        this.sparks.splice(i, 1);
      }
    }

    // Update blooms
    for (let i = this.blooms.length - 1; i >= 0; i--) {
      this.blooms[i].life -= cdt * 1.15;
      if (this.blooms[i].life <= 0) this.blooms.splice(i, 1);
    }

    // Update Sky Lanterns
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const ln = this.lanterns[i];
      ln.x += (ln.vx + Math.sin(this.time * 1.4 + ln.phase) * 8) * cdt;
      ln.y += ln.vy * cdt;
      if (ln.y < 52) ln.vy = Math.abs(ln.vy) * 0.5;
      if (ln.y > 350) ln.vy = -Math.abs(ln.vy);
      if (ln.x < -55 || ln.x > WORLD_W + 55) this.lanterns.splice(i, 1);
    }

    // Update Spirit Cranes
    for (let i = this.cranes.length - 1; i >= 0; i--) {
      const cr = this.cranes[i];
      cr.x += cr.vx * cdt;
      cr.y += Math.sin(this.time * 3.5 + cr.phase) * 14 * cdt;
      if (cr.x < -60 || cr.x > WORLD_W + 60) this.cranes.splice(i, 1);
    }

    // Update floating woodblock callouts
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.y -= 24 * cdt;
      c.life -= cdt;
      if (c.life <= 0) this.callouts.splice(i, 1);
    }
  }

  _finishFestival() {
    this.state = 'finale';
    if (this.score > this.records.highScore) this.records.highScore = this.score;
    if (this.bestChain > this.records.bestChain) this.records.bestChain = this.bestChain;
    this.records.totalApex += this.apexHits;
    this._saveRecords();
    this.audio.playFinaleGong();
    this.cb.onFinale && this.cb.onFinale();
  }
}
