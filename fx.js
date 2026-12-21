/* لوحة الرسم الحية: لكل مشهد نمط حركة خاص به (جسيمات، نبض، موجات وذرة، أرضية منظورية،
   مدارات، شبكة طلاب، إضاءات ناعمة، نجوم). تتوقف عند إخفاء التبويب، وترسم إطارًا ثابتًا عند تقليل الحركة. */
(function () {
  var cv = document.getElementById('fx');
  if (!cv || !cv.getContext) { window.FX = { set: function () {} }; return; }
  var ctx = cv.getContext('2d');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BLUE = '51,193,255', VIO = '143,116,255', WHITE = '230,240,255';
  var W = 0, H = 0, mode = 'intro', t0 = 0, raf = 0, P = [], S = [];
  var mx = 0, my = 0, tx = 0, ty = 0;
  var TAU = Math.PI * 2;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var rgba = function (c, a) { return 'rgba(' + c + ',' + Math.max(0, a).toFixed(3) + ')'; };

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    if (reduce) frame(performance.now());
  }

  function seed() {
    var n = Math.round(Math.min(90, W * H / 15000));
    P = [];
    for (var i = 0; i < n; i++) {
      P.push({ x: rnd(0, W), y: rnd(0, H), vx: rnd(-.18, .18), vy: rnd(-.18, .18), r: rnd(.8, 2.4), p: rnd(0, TAU), z: rnd(.3, 1) });
    }
    S = [];
    var m = Math.min(34, Math.round(W * H / 26000));
    for (var j = 0; j < m; j++) {
      var a = rnd(0, TAU), d = rnd(.28, .95);
      S.push({ a: a, d: d, p: rnd(0, TAU), s: rnd(.4, 1) });
    }
  }

  function step(p, dt) {
    p.x += p.vx * dt * 60; p.y += p.vy * dt * 60;
    if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
    if (p.y < -20) p.y = H + 20; else if (p.y > H + 20) p.y = -20;
  }

  function glowDot(x, y, r, c, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
    g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 5, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(WHITE, a); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }

  function net(t, a, dt, maxd, alpha) {
    var i, j, p, q, dx, dy, d;
    for (i = 0; i < P.length; i++) {
      p = P[i]; step(p, dt);
      glowDot(p.x + mx * p.z * 26, p.y + my * p.z * 26, p.r, i % 3 ? BLUE : VIO, a * alpha * (.5 + .5 * Math.sin(t * p.z + p.p)));
    }
    ctx.lineWidth = 1;
    for (i = 0; i < P.length; i++) {
      for (j = i + 1; j < P.length; j++) {
        p = P[i]; q = P[j]; dx = p.x - q.x; dy = p.y - q.y; d = dx * dx + dy * dy;
        if (d < maxd * maxd) {
          ctx.strokeStyle = rgba(BLUE, a * alpha * .5 * (1 - Math.sqrt(d) / maxd));
          ctx.beginPath(); ctx.moveTo(p.x + mx * p.z * 26, p.y + my * p.z * 26); ctx.lineTo(q.x + mx * q.z * 26, q.y + my * q.z * 26); ctx.stroke();
        }
      }
    }
  }

  function beat(v) {
    if (v < 0 || v > 1) return 0;
    if (v < .18) return Math.sin(v / .18 * Math.PI) * .16;
    if (v < .32) return 0;
    if (v < .38) return -.18 * Math.sin((v - .32) / .06 * Math.PI);
    if (v < .46) return Math.sin((v - .38) / .08 * Math.PI);
    if (v < .54) return -.34 * Math.sin((v - .46) / .08 * Math.PI);
    if (v < .7) return 0;
    return Math.sin((v - .7) / .3 * Math.PI) * .26;
  }

  var MODES = {
    intro: function (t, a, dt) { net(t, a, dt, Math.min(150, W / 6), 1); },

    dream: function (t, a, dt) {
      net(t, a, dt, 90, .45);
      var y0 = H * .76, amp = Math.min(H * .12, 90), x, u, y;
      var g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, rgba(BLUE, 0)); g.addColorStop(.5, rgba(BLUE, a * .9)); g.addColorStop(1, rgba(BLUE, 0));
      ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.shadowColor = rgba(BLUE, .9); ctx.shadowBlur = 14;
      ctx.beginPath();
      for (x = 0; x <= W; x += 3) {
        u = ((x / W) * 2.4 - t * .22) % 1; if (u < 0) u += 1;
        y = y0 - beat(u) * amp;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.shadowBlur = 0;
    },

    physics: function (t, a, dt) {
      var k, x, y, i;
      for (k = 0; k < 3; k++) {
        ctx.beginPath();
        for (x = 0; x <= W; x += 4) {
          y = H * (.62 + k * .06) + Math.sin(x * (.006 + k * .002) + t * (.9 + k * .35)) * (22 + k * 8) + Math.sin(x * .013 - t * .6) * 10;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rgba(k === 1 ? VIO : BLUE, a * (.42 - k * .1)); ctx.lineWidth = 1.6; ctx.stroke();
      }
      var cx = W < 760 ? W * .5 : W * .22, cy = W < 760 ? H * .15 : H * .46, R = Math.min(W, H) * (W < 760 ? .14 : .26);
      ctx.save(); ctx.translate(cx, cy);
      for (i = 0; i < 3; i++) {
        ctx.save(); ctx.rotate(i * Math.PI / 3 + t * .05);
        ctx.strokeStyle = rgba(BLUE, a * .35); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(0, 0, R, R * .36, 0, 0, TAU); ctx.stroke();
        var ang = t * (1.1 + i * .3) + i * 2;
        glowDot(Math.cos(ang) * R, Math.sin(ang) * R * .36, 3.2, i === 1 ? VIO : BLUE, a);
        ctx.restore();
      }
      glowDot(0, 0, 7, VIO, a); ctx.restore();
      for (i = 0; i < P.length; i += 3) { step(P[i], dt); glowDot(P[i].x, P[i].y, P[i].r * .7, BLUE, a * .35); }
    },

    journey: function (t, a, dt) {
      var hy = H * .5, i, f, y, vx = W / 2;
      ctx.lineWidth = 1;
      for (i = -14; i <= 14; i++) {
        ctx.strokeStyle = rgba(BLUE, a * .22);
        ctx.beginPath(); ctx.moveTo(vx + i * 14, hy); ctx.lineTo(vx + i * W * .14, H); ctx.stroke();
      }
      for (i = 0; i < 12; i++) {
        f = ((i + t * .35) % 12) / 12; y = hy + (H - hy) * f * f;
        ctx.strokeStyle = rgba(BLUE, a * .3 * f);
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      var g = ctx.createLinearGradient(0, hy - 60, 0, hy + 20);
      g.addColorStop(0, rgba(VIO, 0)); g.addColorStop(1, rgba(VIO, a * .35));
      ctx.fillStyle = g; ctx.fillRect(0, hy - 60, W, 80);
      for (i = 0; i < P.length; i += 2) { P[i].y -= dt * 14 * P[i].z; if (P[i].y < -10) P[i].y = H * .5; glowDot(P[i].x, P[i].y, P[i].r * .8, VIO, a * .45); }
    },

    passion: function (t, a) {
      var cx = W / 2, cy = H * .46, R = Math.min(W, H) * .5, i, s, ang, x, y, rot = -.35;
      for (i = 0; i < 3; i++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot + i * .9);
        ctx.strokeStyle = rgba(i === 1 ? VIO : BLUE, a * .18); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(0, 0, R * (.9 - i * .18), R * (.3 - i * .05), 0, 0, TAU); ctx.stroke(); ctx.restore();
      }
      for (i = 0; i < S.length; i++) {
        s = S[i]; ang = t * (.25 + s.s * .5) + s.a;
        var rr = R * (.25 + s.d * .65), ry = rr * .34, k = Math.floor(i % 3);
        x = Math.cos(ang) * rr; y = Math.sin(ang) * ry;
        var c = Math.cos(rot + k * .9), sn = Math.sin(rot + k * .9);
        glowDot(cx + x * c - y * sn, cy + x * sn + y * c, 2 + s.s * 1.6, k === 1 ? VIO : BLUE, a * .85);
      }
      var pulse = .7 + .3 * Math.sin(t * 1.6);
      glowDot(cx, cy, 9 * pulse, VIO, a * .7);
    },

    students: function (t, a, dt) {
      var cx = W / 2, cy = H * .5, i, s, x, y, ph;
      var R = Math.min(W * .48, H * .46);
      for (i = 0; i < S.length; i++) {
        s = S[i]; x = cx + Math.cos(s.a + t * .04) * R * (.55 + s.d * .5) * 1.25; y = cy + Math.sin(s.a + t * .04) * R * (.55 + s.d * .5) * .8;
        ctx.strokeStyle = rgba(BLUE, a * .13); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
        ph = (t * .35 + s.p) % 1;
        glowDot(cx + (x - cx) * ph, cy + (y - cy) * ph, 1.6, WHITE, a * .8 * (1 - ph));
        glowDot(x, y, 2.4 * s.s + 1, i % 4 ? BLUE : VIO, a * .7);
      }
      glowDot(cx, cy, 8 + Math.sin(t * 2) * 1.5, WHITE, a * .8);
    },

    moments: function (t, a, dt) {
      for (var i = 0; i < P.length; i++) {
        var p = P[i]; p.y -= dt * 10 * p.z; p.x += Math.sin(t * .3 + p.p) * .15;
        if (p.y < -60) { p.y = H + 60; p.x = rnd(0, W); }
        var r = 10 + p.r * 14, g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, rgba(i % 2 ? VIO : BLUE, a * .22)); g.addColorStop(1, rgba(BLUE, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
      }
    },

    final: function (t, a, dt) {
      for (var i = 0; i < P.length; i++) {
        var p = P[i], tw = .35 + .65 * Math.abs(Math.sin(t * (.4 + p.z) + p.p));
        ctx.fillStyle = rgba(i % 5 ? WHITE : BLUE, a * tw * .85);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * .7, 0, TAU); ctx.fill();
      }
      var m = (t % 7) / 7;
      if (m < .12) {
        var f = m / .12, sx = W * .85 - f * W * .5, sy = H * .1 + f * H * .3;
        var g = ctx.createLinearGradient(sx, sy, sx + 90, sy - 50);
        g.addColorStop(0, rgba(WHITE, a * (1 - f))); g.addColorStop(1, rgba(WHITE, 0));
        ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 90, sy - 50); ctx.stroke();
      }
    }
  };

  var last = 0;
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    ctx.clearRect(0, 0, W, H);
    var t = reduce ? 3 : (now - t0) / 1000;
    var a = reduce ? 1 : Math.min(1, t / .8);
    (MODES[mode] || MODES.intro)(t + (mode === 'intro' ? 0 : 0), a, dt);
    if (!reduce) raf = requestAnimationFrame(frame);
  }

  function start() { cancelAnimationFrame(raf); last = performance.now(); if (!reduce) raf = requestAnimationFrame(frame); }

  window.FX = {
    set: function (m) { if (MODES[m]) { mode = m; t0 = performance.now(); if (reduce) frame(t0 + 3000); } }
  };

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', function (e) { tx = (e.clientX / W - .5) * 2; ty = (e.clientY / H - .5) * 2; }, { passive: true });
  document.addEventListener('visibilitychange', function () { if (document.hidden) cancelAnimationFrame(raf); else start(); });

  t0 = performance.now();
  resize();
  start();
})();
