/* ==========================================================================
   AI Artist Craft — Happy New Year 2027 Celebration Engine (Blue Hero ONLY)
   - Leaves the hero's exact original blue gradient color untouched.
   - Leaves the top white header (.home-topbar) and all other pages untouched.
   - 100% original HTML5 Canvas math (0 external assets, 0 copyright risk):
       1. Rotating 3D Faceted Crystal Diamond Prism on a golden chain
       2. Draped festive fairy-light garland with chasing warm bokeh bulbs
       3. Additive-glow mini rocket fireworks & sparkling double-ring bursts
       4. 3D-tumbling metallic confetti ribbons & diamond twinkles
       5. Interactive cursor / tap sparkle bursts inside the blue hero
   Auto-pauses offscreen/hidden, DPR-capped, reduced-motion aware.
   ========================================================================== */
(() => {
  'use strict';

  const CONFIG = {
    enabled: true,
    // Auto-hides cleanly after 15 Jan 2027 (IST). Set null to keep always on.
    endDate: '2027-01-15T23:59:59+05:30',
    showBadge: true,
    badgeEn: 'Happy New Year 2027',
    badgeHi: 'नव वर्ष 2027 की शुभकामनाएँ'
  };

  if (!CONFIG.enabled) return;
  if (CONFIG.endDate && Date.now() > Date.parse(CONFIG.endDate)) return;

  const PALETTE = [
    [255, 226, 128], // champagne gold
    [255, 198, 72],  // warm gold
    [110, 234, 255], // electric cyan
    [255, 128, 212], // neon rose pink
    [255, 255, 255], // crystal pearl
    [194, 152, 255]  // royal lavender
  ];

  const BULB_COLORS = [
    [255, 226, 130],
    [118, 234, 255],
    [255, 138, 216],
    [255, 250, 230]
  ];

  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const rgba = (rgb, a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  const randColor = () => PALETTE[Math.floor(Math.random() * PALETTE.length)];

  // Original 3D faceted crystal diamond geometry (NOT a disco sphere)
  function createCrystalGeometry() {
    const verts = [];
    const faces = [];
    const ringCount = 8;
    verts.push([0, -1.18, 0]);
    verts.push([0, 1.18, 0]);
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2;
      verts.push([Math.cos(a) * 0.72, -0.44, Math.sin(a) * 0.72]);
    }
    for (let i = 0; i < ringCount; i++) {
      const a = ((i + 0.5) / ringCount) * Math.PI * 2;
      verts.push([Math.cos(a) * 0.96, 0.0, Math.sin(a) * 0.96]);
    }
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2;
      verts.push([Math.cos(a) * 0.68, 0.50, Math.sin(a) * 0.68]);
    }
    for (let i = 0; i < ringCount; i++) {
      const n = (i + 1) % ringCount;
      faces.push({ idx: [0, 2 + i, 2 + n], tint: i % PALETTE.length });
      faces.push({ idx: [2 + i, 10 + i, 2 + n], tint: (i + 2) % PALETTE.length });
      faces.push({ idx: [2 + n, 10 + i, 10 + n], tint: (i + 4) % PALETTE.length });
      faces.push({ idx: [10 + i, 18 + i, 10 + n], tint: (i + 1) % PALETTE.length });
      faces.push({ idx: [10 + n, 18 + i, 18 + n], tint: (i + 3) % PALETTE.length });
      faces.push({ idx: [1, 18 + n, 18 + i], tint: (i + 5) % PALETTE.length });
    }
    return { verts, faces };
  }

  const CRYSTAL = createCrystalGeometry();

  function initHero(host) {
    if (!host || host.dataset.nyInit === '1') return;
    host.dataset.nyInit = '1';
    host.classList.add('ny-active');

    const beams = document.createElement('div');
    beams.className = 'ny-spotlight-beams';
    beams.setAttribute('aria-hidden', 'true');
    host.prepend(beams);

    const gL = document.createElement('span');
    gL.className = 'ny-year-ghost';
    gL.setAttribute('aria-hidden', 'true');
    gL.textContent = '20';
    const gR = document.createElement('span');
    gR.className = 'ny-year-ghost ny-ghost-right';
    gR.setAttribute('aria-hidden', 'true');
    gR.textContent = '27';
    host.prepend(gL, gR);

    const canvas = document.createElement('canvas');
    canvas.className = 'ny-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.prepend(canvas);

    if (CONFIG.showBadge) {
      const inner = host.querySelector('.hero-inner') || host;
      if (!inner.querySelector('.ny-badge')) {
        const isHi = localStorage.getItem('fpl-language') === 'hi';
        const badge = document.createElement('div');
        badge.className = 'ny-badge bilingual-always';
        const spL = document.createElement('span');
        spL.className = 'ny-badge-spark';
        spL.setAttribute('aria-hidden', 'true');
        spL.textContent = '✦';
        const label = document.createElement('span');
        label.textContent = isHi ? CONFIG.badgeHi : CONFIG.badgeEn;
        const spR = document.createElement('span');
        spR.className = 'ny-badge-spark';
        spR.setAttribute('aria-hidden', 'true');
        spR.textContent = '✦';
        badge.append(spL, label, spR);
        inner.prepend(badge);
        document.querySelectorAll('[data-language]').forEach(btn => {
          btn.addEventListener('click', () => {
            label.textContent = btn.dataset.language === 'hi' ? CONFIG.badgeHi : CONFIG.badgeEn;
          });
        });
      }
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let visible = true;
    let rafId = 0;
    let lastTime = 0;
    let elapsed = 0;
    let nextRocketIn = 0.7;
    let lastPointerBurst = 0;

    const sparkles = [];
    const orbs = [];
    const ribbons = [];
    const rockets = [];
    const sparks = [];
    const touchSparks = [];

    function pickEdgeBiasedX() {
      if (Math.random() < 0.76) {
        return Math.random() < 0.5
          ? Math.random() * width * 0.34
          : width * (0.66 + Math.random() * 0.34);
      }
      return width * (0.28 + Math.random() * 0.44);
    }

    function makeSparkle(init) {
      return {
        x: pickEdgeBiasedX(),
        y: Math.random() * height,
        r: 2.6 + Math.random() * 5.2,
        phase: init ? Math.random() * Math.PI * 2 : 0,
        speed: 1.4 + Math.random() * 2.2,
        color: randColor(),
        eight: Math.random() < 0.4
      };
    }

    function makeOrb(init) {
      return {
        x: Math.random() * width,
        y: init ? Math.random() * height : height + 18,
        r: 6 + Math.random() * 14,
        vy: -(10 + Math.random() * 18),
        vx: (Math.random() - 0.5) * 10,
        alpha: 0.14 + Math.random() * 0.24,
        color: randColor()
      };
    }

    function makeRibbon(init) {
      return {
        x: pickEdgeBiasedX(),
        y: init ? Math.random() * height : -18,
        w: 4 + Math.random() * 4,
        h: 8 + Math.random() * 8,
        vy: 18 + Math.random() * 24,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 1.5 + Math.random() * 1.6,
        swayAmp: 12 + Math.random() * 18,
        spin: Math.random() * Math.PI * 2,
        spinSpeed: (Math.random() - 0.5) * 4.4,
        color: randColor(),
        alpha: 0.65 + Math.random() * 0.30
      };
    }

    function seedParticles() {
      sparkles.length = 0;
      orbs.length = 0;
      ribbons.length = 0;
      const mobile = width < 700;
      const spN = mobile ? 22 : 36;
      const obN = mobile ? 10 : 16;
      const rbN = mobile ? 14 : 22;
      for (let i = 0; i < spN; i++) sparkles.push(makeSparkle(true));
      for (let i = 0; i < obN; i++) orbs.push(makeOrb(true));
      for (let i = 0; i < rbN; i++) ribbons.push(makeRibbon(true));
    }

    function burstFirework(cx, cy, colorA, count) {
      const colorB = [255, 255, 255];
      const baseSpeed = width < 700 ? 52 : 68;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const v = baseSpeed * (0.65 + Math.random() * 0.55);
        sparks.push({
          x: cx,
          y: cy,
          px: cx,
          py: cy,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 0,
          maxLife: 0.78 + Math.random() * 0.48,
          color: i % 3 === 0 ? colorB : colorA,
          size: 1.8 + Math.random() * 1.4
        });
      }
      const innerCount = Math.floor(count * 0.55);
      for (let i = 0; i < innerCount; i++) {
        const a = (Math.PI * 2 * i) / innerCount;
        const v = baseSpeed * 0.38;
        sparks.push({
          x: cx,
          y: cy,
          px: cx,
          py: cy,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 0,
          maxLife: 0.58 + Math.random() * 0.25,
          color: [255, 232, 150],
          size: 1.4
        });
      }
      if (sparks.length > 220) sparks.splice(0, sparks.length - 220);
    }

    function launchRocket(forceSide) {
      if (width < 120 || height < 80) return;
      const sideLeft = typeof forceSide === 'boolean' ? forceSide : Math.random() < 0.5;
      const x = sideLeft
        ? width * (0.07 + Math.random() * 0.22)
        : width * (0.71 + Math.random() * 0.22);
      const targetY = height * (0.20 + Math.random() * 0.32);
      rockets.push({
        x,
        y: height + 8,
        vx: (Math.random() - 0.5) * 18,
        vy: -(height * 1.28 + Math.random() * 55),
        targetY,
        color: PALETTE[Math.floor(Math.random() * 4)]
      });
    }

    function spawnTouchBurst(x, y, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 24 + Math.random() * 64;
        touchSparks.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 14,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.36,
          r: 2.2 + Math.random() * 3.4,
          color: randColor()
        });
      }
      if (touchSparks.length > 90) touchSparks.splice(0, touchSparks.length - 90);
    }

    function drawDiamond(x, y, r, alpha, color, eight) {
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = alpha;
      const inner = r * 0.22;
      ctx.fillStyle = rgba(color, 1);
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(inner, -inner);
      ctx.lineTo(r, 0);
      ctx.lineTo(inner, inner);
      ctx.lineTo(0, r);
      ctx.lineTo(-inner, inner);
      ctx.lineTo(-r, 0);
      ctx.lineTo(-inner, -inner);
      ctx.closePath();
      ctx.fill();
      if (eight) {
        const d = r * 0.65;
        ctx.rotate(Math.PI / 4);
        ctx.globalAlpha = alpha * 0.72;
        ctx.beginPath();
        ctx.moveTo(0, -d);
        ctx.lineTo(inner * 0.65, -inner * 0.65);
        ctx.lineTo(d, 0);
        ctx.lineTo(inner * 0.65, inner * 0.65);
        ctx.lineTo(0, d);
        ctx.lineTo(-inner * 0.65, inner * 0.65);
        ctx.lineTo(-d, 0);
        ctx.lineTo(-inner * 0.65, -inner * 0.65);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function drawFairyLights(t) {
      const mobile = width < 700;
      const bulbs = mobile ? 13 : 23;
      const sag = mobile ? 18 : 26;
      const yBase = 4;

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 232, 168, 0.36)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const u = i / 48;
        const x = u * width;
        const y = yBase + Math.abs(Math.sin(u * Math.PI * 2)) * sag;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < bulbs; i++) {
        const u = (i + 0.5) / bulbs;
        const x = u * width;
        const y = yBase + Math.abs(Math.sin(u * Math.PI * 2)) * sag;
        const wave = 0.55 + 0.45 * Math.sin(t * 3.4 - i * 0.7);
        const col = BULB_COLORS[i % BULB_COLORS.length];
        const glowR = (mobile ? 8 : 11) * (0.82 + wave * 0.45);
        const g = ctx.createRadialGradient(x, y, 0, x, y, glowR);
        g.addColorStop(0, rgba([255, 255, 255], 0.88 * wave));
        g.addColorStop(0.32, rgba(col, 0.62 * wave));
        g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = rgba([255, 255, 255], 0.92);
        ctx.beginPath();
        ctx.arc(x, y, mobile ? 1.8 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawCrystalPrism(t) {
      const mobile = width < 700;
      const scale = mobile ? 16 : 21;
      const cx = width * 0.5;
      const chainLen = mobile ? 10 : 14;
      const cy = chainLen + scale * 0.95;
      const sway = Math.sin(t * 1.15) * 0.08;
      const rotY = t * 0.72;
      const rotX = 0.24 + Math.sin(t * 0.8) * 0.08;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 234, 172, 0.88)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, cy - scale * 1.15);
      ctx.stroke();

      ctx.globalCompositeOperation = 'lighter';
      const auraR = scale * 2.9;
      const aura = ctx.createRadialGradient(cx, cy, 0, cx, cy, auraR);
      aura.addColorStop(0, 'rgba(255, 246, 206, 0.52)');
      aura.addColorStop(0.32, 'rgba(255, 168, 224, 0.26)');
      aura.addColorStop(0.62, 'rgba(116, 224, 255, 0.16)');
      aura.addColorStop(1, 'rgba(116, 224, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const projected = CRYSTAL.verts.map(v => {
        const x1 = v[0] * cosY - v[2] * sinY;
        const z1 = v[0] * sinY + v[2] * cosY;
        const y2 = v[1] * cosX - z1 * sinX;
        const z2 = v[1] * sinX + z1 * cosX;
        const xt = x1 * Math.cos(sway) - y2 * Math.sin(sway);
        const yt = x1 * Math.sin(sway) + y2 * Math.cos(sway);
        return [cx + xt * scale, cy + yt * scale, z2, xt, yt];
      });

      const drawList = CRYSTAL.faces.map(f => {
        const a = projected[f.idx[0]];
        const b = projected[f.idx[1]];
        const c = projected[f.idx[2]];
        const avgZ = (a[2] + b[2] + c[2]) / 3;
        const ux = b[3] - a[3], uy = b[4] - a[4], uz = b[2] - a[2];
        const vx = c[3] - a[3], vy = c[4] - a[4], vz = c[2] - a[2];
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        const light = Math.max(0, (-0.36 * nx - 0.56 * ny + 0.74 * nz) / nLen);
        return { a, b, c, avgZ, light, tint: f.tint };
      }).sort((p, q) => p.avgZ - q.avgZ);

      ctx.save();
      for (let i = 0; i < drawList.length; i++) {
        const f = drawList[i];
        const base = PALETTE[f.tint];
        const mixWhite = Math.pow(f.light, 2.2) * 0.78;
        const r = Math.min(255, Math.round(base[0] * (0.48 + f.light * 0.58) + 255 * mixWhite));
        const g = Math.min(255, Math.round(base[1] * (0.48 + f.light * 0.58) + 255 * mixWhite));
        const b = Math.min(255, Math.round(base[2] * (0.48 + f.light * 0.58) + 255 * mixWhite));
        const alpha = f.avgZ > -0.1 ? 0.90 : 0.42;

        ctx.beginPath();
        ctx.moveTo(f.a[0], f.a[1]);
        ctx.lineTo(f.b[0], f.b[1]);
        ctx.lineTo(f.c[0], f.c[1]);
        ctx.closePath();
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${f.light > 0.6 ? 0.72 : 0.24})`;
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }
      ctx.restore();

      const glint = 0.5 + 0.5 * Math.sin(t * 5.2);
      if (glint > 0.35) {
        drawDiamond(
          cx + Math.sin(t * 2.1) * scale * 0.38,
          cy - scale * 0.25 + Math.cos(t * 1.7) * scale * 0.22,
          scale * (0.32 + glint * 0.36),
          glint * 0.92,
          [255, 255, 255],
          true
        );
      }
    }

    function drawFrame(dt) {
      elapsed += dt;
      ctx.clearRect(0, 0, width, height);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i];
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        if (o.y < -o.r * 2) Object.assign(o, makeOrb(false));
        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        g.addColorStop(0, rgba(o.color, o.alpha));
        g.addColorStop(0.55, rgba(o.color, o.alpha * 0.35));
        g.addColorStop(1, rgba(o.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      drawFairyLights(elapsed);
      drawCrystalPrism(elapsed);

      for (let i = 0; i < ribbons.length; i++) {
        const r = ribbons[i];
        r.y += r.vy * dt;
        r.swayPhase += r.swaySpeed * dt;
        r.spin += r.spinSpeed * dt;
        const dx = r.x + Math.sin(r.swayPhase) * r.swayAmp;
        if (r.y > height + 18) Object.assign(r, makeRibbon(false));
        ctx.save();
        ctx.translate(dx, r.y);
        ctx.rotate(r.spin * 0.5);
        const sx = Math.max(0.18, Math.abs(Math.cos(r.spin)));
        ctx.scale(sx, 1);
        ctx.fillStyle = rgba(sx > 0.88 ? [255, 255, 255] : r.color, r.alpha);
        ctx.fillRect(-r.w / 2, -r.h / 2, r.w, r.h);
        ctx.restore();
      }

      for (let i = 0; i < sparkles.length; i++) {
        const s = sparkles[i];
        s.phase += s.speed * dt;
        const w = 0.5 + 0.5 * Math.sin(s.phase);
        const center = s.x > width * 0.30 && s.x < width * 0.70;
        drawDiamond(s.x, s.y, s.r * (0.68 + w * 0.58), w * (center ? 0.45 : 0.94), s.color, s.eight);
      }

      if (!reducedMotion && dt > 0) {
        nextRocketIn -= dt;
        if (nextRocketIn <= 0) {
          launchRocket();
          nextRocketIn = 1.55 + Math.random() * 1.15;
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const rk = rockets[i];
        const prevY = rk.y;
        rk.x += rk.vx * dt;
        rk.y += rk.vy * dt;
        ctx.strokeStyle = rgba(rk.color, 0.90);
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rk.x, prevY + 14);
        ctx.lineTo(rk.x, rk.y);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(rk.x, rk.y, 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (rk.y <= rk.targetY) {
          burstFirework(rk.x, rk.y, rk.color, width < 700 ? 16 : 22);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        sp.px = sp.x;
        sp.py = sp.y;
        sp.vx *= 0.955;
        sp.vy = sp.vy * 0.955 + 52 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        const p = sp.life / sp.maxLife;
        const a = (1 - p) * 0.95;
        ctx.strokeStyle = rgba(sp.color, a);
        ctx.lineWidth = Math.max(0.8, sp.size * (1 - p));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp.px, sp.py);
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();

        if (p < 0.72) {
          ctx.fillStyle = rgba([255, 255, 255], a * 0.85);
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, Math.max(0.6, sp.size * 0.55 * (1 - p)), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (let i = touchSparks.length - 1; i >= 0; i--) {
        const ts = touchSparks[i];
        ts.life += dt;
        if (ts.life >= ts.maxLife) {
          touchSparks.splice(i, 1);
          continue;
        }
        ts.vx *= 0.94;
        ts.vy += 40 * dt;
        ts.x += ts.vx * dt;
        ts.y += ts.vy * dt;
        const a = 1 - ts.life / ts.maxLife;
        drawDiamond(ts.x, ts.y, ts.r * (0.6 + a * 0.6), a, ts.color, false);
      }
      ctx.restore();
    }

    function resize() {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParticles();
      if (reducedMotion) drawFrame(0);
    }

    function loop(ts) {
      if (!visible || document.hidden || reducedMotion) {
        rafId = 0;
        return;
      }
      if (!lastTime) lastTime = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTime) / 1000));
      lastTime = ts;
      drawFrame(dt);
      rafId = window.requestAnimationFrame(loop);
    }

    function start() {
      if (reducedMotion || rafId || !visible || document.hidden) return;
      lastTime = 0;
      rafId = window.requestAnimationFrame(loop);
    }

    function stop() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    if (!reducedMotion) {
      host.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const now = performance.now();
        if (now - lastPointerBurst < 65) return;
        lastPointerBurst = now;
        const rect = host.getBoundingClientRect();
        spawnTouchBurst(e.clientX - rect.left, e.clientY - rect.top, 3);
      }, { passive: true });

      host.addEventListener('pointerdown', e => {
        if (e.target && e.target.closest('input,button,a,form')) return;
        const rect = host.getBoundingClientRect();
        spawnTouchBurst(e.clientX - rect.left, e.clientY - rect.top, 12);
      }, { passive: true });
    }

    resize();
    if (!reducedMotion) {
      window.setTimeout(() => {
        if (visible && !document.hidden) launchRocket(true);
      }, 280);
      window.setTimeout(() => {
        if (visible && !document.hidden) launchRocket(false);
      }, 720);
      start();
    }

    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(() => resize()).observe(host);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    if (typeof IntersectionObserver === 'function') {
      new IntersectionObserver(entries => {
        visible = Boolean(entries[0] && entries[0].isIntersecting);
        if (visible) start();
        else stop();
      }, { threshold: 0.01 }).observe(host);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });
  }

  function boot() {
    const hero = document.querySelector('body.home-page .hero');
    if (hero) initHero(hero);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
