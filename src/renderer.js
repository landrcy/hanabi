// HANABI — Hiroshige 1858 Ukiyo-e Woodblock Renderer (Ryogoku Bridge & Sumida Reflections)

import { WORLD_W, WORLD_H, BRIDGE_Y, RIVER_Y, BARGES } from './sim.js';

export class HanabiRenderer {
  constructor() {
    this.time = 0;
    // Fixed crisp Edo night stars
    this.stars = [];
    for (let i = 0; i < 65; i++) {
      this.stars.push({
        x: ((i * 197 + 43) % (WORLD_W - 20)) + 10,
        y: ((i * 113 + 19) % 310) + 12,
        r: (i % 3 === 0) ? 1.4 : 0.9,
        phase: i * 0.7,
      });
    }
  }

  render(ctx, sim, width, height) {
    this.time += 0.016;
    const sx = width / WORLD_W;
    const sy = height / WORLD_H;
    const u = Math.min(sx, sy);
    this._invX = u / sx;
    this._invY = u / sy;

    ctx.save();
    ctx.scale(sx, sy);

    // 1. Hiroshige Prussian-Indigo Bokashi Woodblock Night Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, RIVER_Y);
    skyGrad.addColorStop(0, '#0a1423');
    skyGrad.addColorStop(0.45, '#13263f');
    skyGrad.addColorStop(0.82, '#223e5e');
    skyGrad.addColorStop(1, '#3d586e');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, WORLD_W, RIVER_Y);

    // Subtle warm sky glow wash when fireworks detonate
    if (sim.skyFlash > 0.01) {
      ctx.save();
      ctx.globalAlpha = sim.skyFlash * 0.28;
      ctx.fillStyle = sim.skyFlashColor;
      ctx.fillRect(0, 0, WORLD_W, RIVER_Y);
      ctx.restore();
    }

    // Subtle woodblock horizontal grain texture across the sky
    ctx.fillStyle = 'rgba(244, 236, 217, 0.022)';
    for (let y = 6; y < RIVER_Y; y += 9) {
      ctx.fillRect(0, y, WORLD_W, 1);
    }

    // Crescent Edo Moon & Faint Stars
    this._drawMoonAndStars(ctx);

    // Distant Edo Timber Roofline & Pagoda Silhouette on far shore
    this._drawFarBank(ctx);

    // 2. Drifting Paper Sky Lanterns (Toro)
    for (const ln of sim.lanterns) {
      this._drawLantern(ctx, ln);
    }

    // 3. Rare Golden Origami Spirit Cranes (Tsuru)
    for (const cr of sim.cranes) {
      this._drawCrane(ctx, cr);
    }

    // 4. Firework Bloom Glow Halos & Ember Trails
    for (const bl of sim.blooms) {
      ctx.save();
      ctx.translate(bl.x, bl.y);
      ctx.scale(this._invX, this._invY);
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, bl.r * 1.15);
      grad.addColorStop(0, `rgba(255, 245, 210, ${bl.life * 0.36})`);
      grad.addColorStop(0.5, `rgba(242, 184, 75, ${bl.life * 0.16})`);
      grad.addColorStop(1, 'rgba(242, 184, 75, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, bl.r * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Rising Mortar Shells + Golden Apogee Indicator Ring!
    for (const sh of sim.shells) {
      this._drawRisingShell(ctx, sh);
    }

    // Glowing Firework Sparks with lush 7-point silk tails + bright ember heads!
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const sp of sim.sparks) {
      const a = Math.max(0, Math.min(1, sp.life / sp.maxLife));
      if (sp.trail && sp.trail.length > 1) {
        ctx.strokeStyle = sp.color;
        ctx.globalAlpha = a * 0.85;
        ctx.lineWidth = sp.size * (0.45 + a * 0.65);
        ctx.beginPath();
        sp.trail.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, sp.size * 0.65 * this._invX, sp.size * 0.65 * this._invY, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 5. Sumida River + Live Shimmering Reflections of Blooms & Sparks!
    this._drawSumidaRiver(ctx, sim);

    // 6. Iconic Curved Wooden Ryogoku Bridge with Glowing Vermilion Lanterns
    this._drawRyogokuBridge(ctx);

    // 7. Three Bamboo Firework Mortar Barges & Drifting Yakatabune Pleasure Boats
    this._drawBargesAndBoats(ctx, sim);

    // 8. Floating Woodblock Callout Banners (TAMAYA! / GOLDEN APEX!)
    for (const c of sim.callouts) {
      const a = Math.min(1, (c.life / c.maxLife) * 1.4);
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(this._invX, this._invY);
      ctx.globalAlpha = a;
      ctx.font = `800 ${Math.round(16 * c.scale)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0c1624';
      ctx.fillText(c.text, 1.5, 1.5);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawMoonAndStars(ctx) {
    // Twinkling Edo stars
    for (const st of this.stars) {
      const tw = 0.35 + Math.sin(this.time * 2.1 + st.phase) * 0.3;
      ctx.fillStyle = `rgba(246, 238, 214, ${tw})`;
      ctx.beginPath();
      ctx.ellipse(st.x, st.y, st.r * this._invX, st.r * this._invY, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pale ivory waxing crescent moon (always perfectly circular!)
    ctx.save();
    ctx.translate(118, 86);
    ctx.scale(this._invX, this._invY);
    ctx.fillStyle = 'rgba(247, 238, 212, 0.92)';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f1e33';
    ctx.beginPath();
    ctx.arc(8, -6, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawFarBank(ctx) {
    ctx.fillStyle = '#132030';
    ctx.beginPath();
    ctx.moveTo(0, RIVER_Y);
    ctx.lineTo(0, 444);
    ctx.lineTo(80, 440);
    ctx.lineTo(135, 434);
    ctx.lineTo(220, 442);
    ctx.lineTo(350, 448);
    ctx.lineTo(640, 446);
    ctx.lineTo(780, 438);
    ctx.lineTo(870, 432);
    ctx.lineTo(940, 440);
    ctx.lineTo(WORLD_W, 444);
    ctx.lineTo(WORLD_W, RIVER_Y);
    ctx.closePath();
    ctx.fill();

    // Subtle Edo five-tier pagoda silhouette on far right bank
    ctx.fillStyle = '#0e1928';
    const px = 885;
    for (let tier = 0; tier < 4; tier++) {
      const w = 26 - tier * 4;
      const y = 430 - tier * 10;
      ctx.fillRect(px - w * 0.5, y, w, 6);
    }
    ctx.fillRect(px - 1.5, 386, 3, 14);
  }

  _drawLantern(ctx, ln) {
    const bob = Math.sin(this.time * 2.4 + ln.phase) * 3;
    const x = ln.x;
    const y = ln.y + bob;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(this._invX, this._invY);
    // Soft warm candlelight halo
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
    g.addColorStop(0, 'rgba(247, 198, 96, 0.55)');
    g.addColorStop(1, 'rgba(247, 198, 96, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Washi paper lantern body
    ctx.fillStyle = '#f3bc58';
    ctx.strokeStyle = '#c94130';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-8, -11, 16, 21, 5);
    ctx.fill();
    ctx.stroke();

    // Bright inner flame core
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(0, 1, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawCrane(ctx, cr) {
    const wing = Math.sin(this.time * 7.5 + cr.phase) * 9;
    ctx.save();
    ctx.translate(cr.x, cr.y);
    ctx.scale(cr.dir * this._invX, this._invY);

    // Golden aura
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
    g.addColorStop(0, 'rgba(255, 232, 152, 0.55)');
    g.addColorStop(1, 'rgba(255, 232, 152, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();

    // Origami crane silhouette
    ctx.fillStyle = '#f9e6b3';
    ctx.strokeStyle = '#d99b26';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(16, -2); // beak
    ctx.lineTo(4, -5);
    ctx.lineTo(-4, -14 + wing); // upper wing
    ctx.lineTo(-10, -2);
    ctx.lineTo(-18, -7); // tail
    ctx.lineTo(-10, 4);
    ctx.lineTo(4, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawRisingShell(ctx, sh) {
    // Silk ember ascent trail
    if (sh.trail.length > 1) {
      ctx.strokeStyle = 'rgba(247, 212, 130, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      sh.trail.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.lineTo(sh.x, sh.y);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.scale(this._invX, this._invY);
    // Contracting Golden Apogee Ring so player can time SPACE bursts!
    if (!sh.isPreview) {
      const apexDist = Math.abs(sh.vy);
      const inApex = apexDist < 76;
      const ringR = 11 + Math.min(34, apexDist * 0.14);
      ctx.strokeStyle = inApex ? '#f7cd63' : 'rgba(244, 236, 217, 0.38)';
      ctx.lineWidth = inApex ? 2.4 : 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Glowing star shell core
    ctx.fillStyle = '#fff5d1';
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawSumidaRiver(ctx, sim) {
    const riverGrad = ctx.createLinearGradient(0, RIVER_Y, 0, WORLD_H);
    riverGrad.addColorStop(0, '#13253a');
    riverGrad.addColorStop(0.5, '#0d1a2b');
    riverGrad.addColorStop(1, '#08111d');
    ctx.fillStyle = riverGrad;
    ctx.fillRect(0, RIVER_Y, WORLD_W, WORLD_H - RIVER_Y);

    // Subtle woodblock wave lines
    ctx.strokeStyle = 'rgba(130, 170, 200, 0.12)';
    ctx.lineWidth = 1;
    for (let y = RIVER_Y + 8; y < WORLD_H; y += 12) {
      const shift = Math.sin(this.time * 1.4 + y * 0.1) * 14;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_W, y + shift * 0.05);
      ctx.stroke();
    }

    // Live shimmering reflections of every active firework bloom on the Sumida River!
    for (const bl of sim.blooms) {
      const refY = RIVER_Y + Math.min(105, (RIVER_Y - bl.y) * 0.25);
      ctx.save();
      ctx.globalAlpha = bl.life * 0.32;
      ctx.fillStyle = bl.color;
      for (let row = 0; row < 5; row++) {
        const w = bl.r * (1.2 - row * 0.16) + Math.sin(this.time * 6 + row) * 8;
        ctx.fillRect(bl.x - w * 0.5, refY + row * 9, w, 3.5);
      }
      ctx.restore();
    }
  }

  _drawRyogokuBridge(ctx) {
    ctx.save();
    // Arched timber deck spanning the Sumida River
    ctx.strokeStyle = '#0c121b';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, BRIDGE_Y + 14);
    ctx.quadraticCurveTo(WORLD_W * 0.5, BRIDGE_Y - 16, WORLD_W, BRIDGE_Y + 14);
    ctx.stroke();

    // Wooden railing line
    ctx.strokeStyle = '#2b3848';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, BRIDGE_Y + 6);
    ctx.quadraticCurveTo(WORLD_W * 0.5, BRIDGE_Y - 24, WORLD_W, BRIDGE_Y + 6);
    ctx.stroke();

    // Vertical timber pilings into the water + warm red bridge crowd lanterns
    for (let x = 55; x < WORLD_W; x += 68) {
      const t = x / WORLD_W;
      const archY = BRIDGE_Y + 14 - 4 * 15 * t * (1 - t);
      ctx.fillStyle = '#0b111a';
      ctx.fillRect(x - 3.5, archY, 7, RIVER_Y - archY + 16);

      // Warm Edo bridge lantern dot
      if (x % 136 === 55) {
        ctx.fillStyle = '#f28c4b';
        ctx.beginPath();
        ctx.arc(x, archY - 9, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawBargesAndBoats(ctx, sim) {
    // 3 Firework Mortar Barges
    for (const bx of BARGES) {
      ctx.fillStyle = '#181310';
      ctx.strokeStyle = '#5c4b37';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx - 28, RIVER_Y + 10);
      ctx.lineTo(bx + 28, RIVER_Y + 10);
      ctx.lineTo(bx + 21, RIVER_Y + 19);
      ctx.lineTo(bx - 21, RIVER_Y + 19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bamboo mortar barrel + red torch dot
      ctx.fillStyle = '#8b7352';
      ctx.fillRect(bx - 3, RIVER_Y + 1, 6, 9);
      ctx.fillStyle = '#e2533f';
      ctx.beginPath();
      ctx.arc(bx - 16, RIVER_Y + 7, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drifting Yakatabune Pleasure Boats with hanging paper lanterns & water reflections
    for (const b of sim.boats) {
      ctx.save();
      ctx.fillStyle = '#141110';
      ctx.beginPath();
      ctx.moveTo(b.x - b.len * 0.5, b.y);
      ctx.lineTo(b.x + b.len * 0.5, b.y);
      ctx.lineTo(b.x + b.len * 0.36, b.y + 10);
      ctx.lineTo(b.x - b.len * 0.36, b.y + 10);
      ctx.closePath();
      ctx.fill();

      // Cabin roof
      ctx.fillRect(b.x - b.len * 0.25, b.y - 10, b.len * 0.5, 10);

      // Warm vermilion hanging lanterns + water ripple shimmer
      for (let lx = -b.len * 0.22; lx <= b.len * 0.22; lx += b.len * 0.22) {
        ctx.fillStyle = '#f28044';
        ctx.beginPath();
        ctx.arc(b.x + lx, b.y - 2, 2.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(242, 138, 75, 0.35)';
        ctx.fillRect(b.x + lx - 4, b.y + 13, 8, 2.5);
      }
      ctx.restore();
    }
  }
}
