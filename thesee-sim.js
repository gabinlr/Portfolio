/* ==========================================================================
   thesee-sim.js : bac à sable interactif du robot holonome « Thésée »
   --------------------------------------------------------------------------
   Chargé uniquement au clic sur le bouton de robotholonome.html.
   Expose window.TheseeSim.open() / .close(). Aucune dépendance.

   Repère : unités en cm, s et rad. x vers la droite, y vers le bas (écran),
   angles positifs dans le sens horaire. Dans le repère du robot, x = avant,
   y = droite.
   ========================================================================== */
(function () {
  'use strict';
  if (window.TheseeSim) return;

  /* ======================================================================
     1. PARAMÈTRES
     ====================================================================== */
  const TILE = 40, COLS = 15, ROWS = 11, PAD = 60;      // grille : 1 case = 40 cm, marge extérieure de 60 cm
  const WW = COLS * TILE + 2 * PAD, WH = ROWS * TILE + 2 * PAD;
  const BODY_L = 22, BODY_W = 16, R_BODY = 14;          // châssis 22 × 16 cm (d'après les photos), rayon de collision 14 cm
  const WALL_H = 24, WR = 3.65;                         // hauteur des murs (vue 3D), rayon des roues Mecanum
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
  const V_FWD = 30, V_STRAFE = 16, W_TURN = 2.1;        // avance 30 cm/s, translation max 16 cm/s, pivot ~120°/s
  const RANGE = 400;                                    // portée du lidar (assez grande pour toujours voir un mur à l'intérieur du labyrinthe)
  const FRONT_STOP = 22, WALL_T = 35, TARGET = 20;      // seuils : mur devant, mur latéral, distance cible au mur
  const TOL_ON = 3, TOL_OFF = 1;                        // recentrage : déclenché à 3 cm d'écart, relâché sous 1 cm
  const DT = 1 / 60, SCAN_DT = 0.1;                     // pas physique 60 Hz, lidar 10 Hz
  const PTS = 10, MIN_PTS = 5, COH = 2.5;               // 10 points par secteur, 5 cohérents (±2,5 cm) pour valider
  const LW = 14, WREF = 60;                             // bras de levier des roues, vitesse de roue = 100 % PWM
  const DIR_LABEL = ['N · devant', 'NE', 'E · droite', 'SE', 'S · arrière', 'SO', 'O · gauche', 'NO'];
  const RULES = [
    'Sortie : plus aucun mur devant, à gauche ni à droite. Danse de la victoire.',
    'Cul-de-sac : murs devant, à gauche et à droite. Demi-tour de 180°.',
    'Angle fermé à droite : mur devant et à droite. Pivot de 90° vers la gauche.',
    'Ouverture à droite : le robot tourne à droite pour longer la paroi droite.',
    'Couloir : le robot avance et se recentre par translations latérales.'
  ];
  const DANCE = [[25, 0, 0.5], [-25, -25, 0.5], [25, 0, 0.5], [-25, 25, 0.5]]; // vx, vy (droite +), durée

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  /* ======================================================================
     2. LABYRINTHE (grille de cases : 1 = mur, 0 = libre)
     ====================================================================== */
  const grid = new Uint8Array(COLS * ROWS);
  const wallAt = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS && grid[r * COLS + c] === 1; // hors grille = vide

  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* Labyrinthe « parfait » (sans boucle) par parcours en profondeur ; la sortie est ouverte dans le mur extérieur */
  function setMaze(kind) {
    grid.fill(1);
    if (kind === 'clear') {
      for (let r = 1; r < ROWS - 1; r++) for (let c = 1; c < COLS - 1; c++) grid[r * COLS + c] = 0;
    } else {
      const rnd = mulberry(kind === 'demo' ? 5 : (Math.random() * 1e9) | 0);
      const stack = [[1, 1]]; grid[COLS + 1] = 0;
      while (stack.length) {
        const [c, r] = stack[stack.length - 1];
        const nb = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([dc, dr]) => {
          const nc = c + dc, nr = r + dr;
          return nc > 0 && nc < COLS - 1 && nr > 0 && nr < ROWS - 1 && grid[nr * COLS + nc] === 1;
        });
        if (!nb.length) { stack.pop(); continue; }
        const [dc, dr] = nb[Math.floor(rnd() * nb.length)];
        grid[(r + dr / 2) * COLS + c + dc / 2] = 0; grid[(r + dr) * COLS + c + dc] = 0;
        stack.push([c + dc, r + dr]);
      }
    }
    grid[(ROWS - 2) * COLS + COLS - 1] = 0;             // sortie dans le mur de droite
    grid[COLS + 1] = 0;                                 // case de départ toujours libre
    gridVer++;
  }

  /* ======================================================================
     3. ROBOT, LIDAR
     ====================================================================== */
  const bot = {};
  let running = false, speed = 2, acc = 0;

  function resetBot() {
    Object.assign(bot, {
      x: 1.5 * TILE, y: 1.5 * TILE, th: 0, t: 0, odo: 0,
      mode: 'drive',                                    // drive | advance | turn | align | dance | done
      cmd: { vx: 0, vy: 0, w: 0 }, wa: [0, 0, 0, 0], trail: [], rule: 0, stateText: 'En attente. Appuyez sur « Lancer ».',
      scan: null, scanT: -1, flags: { F: false, L: false, R: false, open: false },
      corr: false, sawRight: false, adv: 0, rem: 0, gain: 1, di: 0, dtm: 0, alignT0: 0, tExit: 0,
      wander: 0, bias: (Math.random() < 0.5 ? -1 : 1) * (0.05 + Math.random() * 0.02)   // dérive latérale : 5 à 7 % de la vitesse d'avance
    });
    grid[COLS + 1] = 0; gridVer++;
    doScan();
  }

  /* Lancer de rayon : on avance par pas de 0,5 cm jusqu'à rencontrer une case mur */
  function cast(x, y, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    for (let d = 0; d < RANGE; d += 0.5) if (wallAt(Math.floor((x + dx * d) / TILE), Math.floor((y + dy * d) / TILE))) return d;
    return Infinity;
  }

  /* Un scan = 8 secteurs (N, NE, E, SE, S, SO, O, NO) de 10 points espacés de 1°.
     Mesures bruitées (σ = 0,6 cm), 8 % de pertes, 2 % de valeurs aberrantes.
     Un secteur n'est validé que si au moins 5 points sont cohérents avec la médiane. */
  function doScan() {
    const sec = [];
    for (let k = 0; k < 8; k++) {
      const pts = [], ds = [];
      for (let i = 0; i < PTS; i++) {
        const a = k * Math.PI / 4 + (i - 4.5) * Math.PI / 180;
        let d = cast(bot.x, bot.y, bot.th + a), drop = false;
        if (d !== Infinity) {
          const r = Math.random();
          if (r < 0.08) { d = Infinity; drop = true; }
          else if (r < 0.10) d = 8 + Math.random() * (RANGE - 8);
          else d += gauss() * 0.6;
        }
        pts.push({ a, d, drop }); if (d !== Infinity) ds.push(d);
      }
      ds.sort((p, q) => p - q);
      const med = ds.length ? ds[ds.length >> 1] : Infinity;
      let n = 0;
      for (const p of pts) { p.coh = p.d !== Infinity && Math.abs(p.d - med) <= COH; if (p.coh) n++; }
      const ok = n >= MIN_PTS;
      sec.push({ pts, n, ok, dist: ok ? med : Infinity });
    }
    bot.scan = sec; bot.scanT = bot.t;
    const d = k => sec[k].dist;
    bot.flags = { F: d(0) <= FRONT_STOP, L: d(6) < WALL_T, R: d(2) < WALL_T, open: !sec[0].ok && !sec[2].ok && !sec[6].ok };
  }

  /* ======================================================================
     4. CONTRÔLEUR : arbre de priorité du suivi du mur droit
     ====================================================================== */
  const ZERO = () => ({ vx: 0, vy: 0, w: 0 });
  function setRule(n, txt) { bot.rule = n; bot.stateText = txt; }

  function think() {                                    // appelé à chaque nouveau scan (10 Hz)
    if (bot.mode === 'drive') decide();
    else if (bot.mode === 'advance') bot.cmd = driveCmd(0.8);
    else if (bot.mode === 'align') align();
  }

  function decide() {
    const f = bot.flags;
    if (f.R) bot.sawRight = true;
    if (f.open) return startDance();                                                            // 1. sortie
    if (f.F && f.L && f.R) return startTurn(Math.PI, 2, 'Cul-de-sac : demi-tour de 180°');       // 2. cul-de-sac
    if (f.F && f.R && !f.L) return startTurn(-Math.PI / 2, 3, 'Angle fermé à droite : pivot de 90° vers la gauche'); // 3.
    if (f.F && !f.R) return startTurn(Math.PI / 2, 4, f.L ? 'Coin : pivot de 90° vers la droite' : 'Carrefour en T : pivot de 90° vers la droite'); // 4. cas 1
    if (!f.F && !f.R && bot.sawRight) {                                                          // 4. cas 2 : ouverture à droite
      bot.mode = 'advance'; bot.adv = TILE / 2 - 1; bot.cmd = driveCmd(0.8);
      return setRule(4, 'Ouverture à droite : avance jusqu’au centre du carrefour');
    }
    bot.cmd = driveCmd(1);                                                                       // 5. couloir
    setRule(5, bot.corr ? 'Couloir : translation latérale de recentrage' : 'Couloir : avance en ligne droite');
  }

  /* Avance + recentrage holonome : translation latérale (sans pivoter) dès que l'écart dépasse le seuil */
  function driveCmd(k) {
    const s = bot.scan, dR = s[2].dist, dL = s[6].dist, R = dR < WALL_T, L = dL < WALL_T;
    let e = null;                                       // e > 0 : le robot doit se décaler vers la droite
    if (L && R) e = (dR - dL) / 2; else if (R) e = dR - TARGET; else if (L) e = TARGET - dL;
    let vy = 0;
    if (e !== null && Math.abs(e) > (bot.corr ? TOL_OFF : TOL_ON)) { bot.corr = true; vy = clamp(e * 3, -V_STRAFE, V_STRAFE); }
    else bot.corr = false;
    const a = wallAngle();                              // maintien du cap : on se réaligne sur les murs si l'écart dépasse 2°
    const w = (a !== null && Math.abs(a) > 0.035) ? clamp(a * 3, -0.6, 0.6) : 0;
    return { vx: V_FWD * k, vy, w };
  }

  function startTurn(ang, rule, txt) {
    bot.mode = 'turn'; bot.rem = ang; bot.gain = 1 + (Math.random() - 0.5) * 0.06;   // le pivot réel est imprécis (±3 %)
    bot.cmd = ZERO(); bot.sawRight = false; setRule(rule, txt);
  }

  function startDance() {
    bot.mode = 'dance'; bot.di = 0; bot.dtm = 0; bot.tExit = bot.t; bot.cmd = ZERO();
    setRule(1, 'Sortie détectée : danse de la victoire !');
  }

  /* Position d'un point du lidar dans le repère du robot */
  const pol = (k, d) => ({ x: d * Math.cos(k * Math.PI / 4), y: d * Math.sin(k * Math.PI / 4) });

  /* Erreur de cap estimée à partir d'un mur : droite, gauche, arrière ou avant (deux secteurs diagonaux) */
  function wallAngle() {
    const s = bot.scan;
    for (const [m, a, b, base] of [[2, 1, 3, 0], [6, 7, 5, 0], [4, 3, 5, Math.PI / 2], [0, 7, 1, Math.PI / 2]]) {
      if (s[m].dist < WALL_T && s[a].ok && s[b].ok) {
        const pa = pol(a, s[a].dist), pb = pol(b, s[b].dist);
        let ps = Math.atan2(pb.y - pa.y, pb.x - pa.x) - base;
        ps = ((ps + Math.PI / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2;   // ramené dans [-90°, 90°[
        if (Math.abs(ps) < 0.3) return ps;
      }
    }
    return null;
  }

  /* Réalignement après un pivot : cap via le mur le plus proche, position via distances droite et arrière */
  function align() {
    if (bot.scanT <= bot.alignT0) { bot.cmd = ZERO(); return; }       // on attend un scan postérieur au pivot
    const s = bot.scan, dR = s[2].dist, dL = s[6].dist, dB = s[4].dist, dF = s[0].dist;
    const ang = wallAngle();
    let w = 0, vy = 0, vx = 0, e1 = 0, e2 = 0, e3 = 0;
    if (ang !== null) { e1 = ang; w = clamp(ang * 4, -1.2, 1.2); }
    if (dR < WALL_T) { e2 = dR - TARGET; vy = clamp(e2 * 3, -12, 12); }
    else if (dL < WALL_T) { e2 = TARGET - dL; vy = clamp(e2 * 3, -12, 12); }
    if (dB < WALL_T) { e3 = dB - TARGET; vx = clamp(-e3 * 3, -12, 12); }
    else if (dF < WALL_T) { e3 = dF - TARGET; vx = clamp(e3 * 3, -12, 12); }
    if ((Math.abs(e1) < 0.02 && Math.abs(e2) < 1.2 && Math.abs(e3) < 1.2) || bot.t - bot.alignT0 > 1.6) {
      bot.mode = 'drive'; bot.cmd = ZERO(); return;
    }
    bot.cmd = { vx, vy, w };
    bot.stateText = 'Réalignement : distances Lidar arrière et droite';
  }

  /* Étapes temporelles des modes (appelées à chaque pas physique) */
  function stepModes() {
    if (bot.mode === 'turn') {
      const sg = Math.sign(bot.rem), w = sg * Math.min(W_TURN, Math.max(0.6, Math.abs(bot.rem) * 5));
      bot.cmd = { vx: 0, vy: 0, w }; bot.rem -= w * DT;
      if (bot.rem * sg <= 0.01) { bot.mode = 'align'; bot.alignT0 = bot.t; bot.cmd = ZERO(); }
    } else if (bot.mode === 'advance') {
      bot.adv -= bot.cmd.vx * DT;
      if (bot.adv <= 0) startTurn(Math.PI / 2, 4, 'Ouverture à droite : pivot de 90° vers la droite');
    } else if (bot.mode === 'dance') {
      const seg = DANCE[bot.di % 4];
      bot.cmd = { vx: seg[0], vy: seg[1], w: 0 }; bot.dtm += DT;
      if (bot.dtm >= seg[2]) { bot.dtm = 0; bot.di++; }
      if (bot.di >= 8) {
        bot.mode = 'done'; bot.cmd = ZERO(); running = false;
        bot.stateText = 'Sortie atteinte en ' + bot.tExit.toFixed(1) + ' s. Appuyez sur « Réinitialiser » pour rejouer.';
        syncButtons();
      }
    }
  }

  /* ======================================================================
     5. PHYSIQUE : cinématique Mecanum, dérive, collisions
     ====================================================================== */
  /* Vitesses de roues normalisées (AVG, AVD, ARG, ARD), -1 à +1 = PWM de -100 % à +100 % */
  function wheelsOf(c) {
    const rw = c.w * LW;
    return [c.vx + c.vy + rw, c.vx - c.vy - rw, c.vx - c.vy + rw, c.vx + c.vy - rw].map(v => clamp(v / WREF, -1, 1));
  }

  function collide(b) {
    const c0 = Math.floor((b.x - R_BODY) / TILE), c1 = Math.floor((b.x + R_BODY) / TILE);
    const r0 = Math.floor((b.y - R_BODY) / TILE), r1 = Math.floor((b.y + R_BODY) / TILE);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      if (!wallAt(c, r)) continue;
      const nx = clamp(b.x, c * TILE, (c + 1) * TILE), ny = clamp(b.y, r * TILE, (r + 1) * TILE);
      const dx = b.x - nx, dy = b.y - ny, d = Math.hypot(dx, dy);
      if (d < R_BODY) {
        if (d > 1e-6) { b.x = nx + dx / d * R_BODY; b.y = ny + dy / d * R_BODY; }
        else b.x += R_BODY;
      }
    }
    b.x = clamp(b.x, -PAD + R_BODY, COLS * TILE + PAD - R_BODY);
    b.y = clamp(b.y, -PAD + R_BODY, ROWS * TILE + PAD - R_BODY);
  }

  function physics() {
    const c = bot.cmd;
    bot.wander += -bot.wander * 0.6 * DT + 0.025 * gauss() * Math.sqrt(DT);                 // dérive lentement variable
    const slip = (bot.bias + bot.wander) * Math.max(0, c.vx);                              // glissement latéral proportionnel à l'avance
    const vy = c.vy + slip, w = c.w * (bot.mode === 'turn' ? bot.gain : 1);
    bot.th += w * DT;
    const cs = Math.cos(bot.th), sn = Math.sin(bot.th);
    bot.x += (c.vx * cs - vy * sn) * DT; bot.y += (c.vx * sn + vy * cs) * DT;
    collide(bot);
    bot.odo += Math.abs(c.vx) * DT;
    const wv = wheelsOf(c); for (let i = 0; i < 4; i++) bot.wa[i] += wv[i] * WREF / WR * DT;   // angle de chaque roue (rendu 3D)
    const l = bot.trail[bot.trail.length - 1];
    if (!l || Math.hypot(bot.x - l[0], bot.y - l[1]) > 2) { bot.trail.push([bot.x, bot.y]); if (bot.trail.length > 6000) bot.trail.shift(); }
  }

  function step() {
    bot.t += DT;
    if (bot.t - bot.scanT >= SCAN_DT) { doScan(); think(); }
    stepModes();
    physics();
  }

  /* ======================================================================
     6. RENDU
     ====================================================================== */
  let ov = null, ui = null, wrap, cv, ctx, wc, wctx, cw = 1, ch = 1, dpr = 1, raf = 0, last = 0, lastUI = 0, drag = null, paint = 1;
  let showLidar = true, showTrail = true;

  function draw() {
    const k = cw / WW, px = dpr / k;                                   // px = 1 pixel CSS exprimé en cm
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#050d17'; ctx.fillRect(0, 0, cw, ch);
    ctx.setTransform(k, 0, 0, k, PAD * k, PAD * k);
    ctx.fillStyle = '#0d1a2b'; ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);

    ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = px * 0.8; ctx.beginPath();
    for (let c = 0; c <= COLS; c++) { ctx.moveTo(c * TILE, 0); ctx.lineTo(c * TILE, ROWS * TILE); }
    for (let r = 0; r <= ROWS; r++) { ctx.moveTo(0, r * TILE); ctx.lineTo(COLS * TILE, r * TILE); }
    ctx.stroke();

    ctx.fillStyle = '#26394f';                                         // murs : remplissage, puis liseré sur les faces libres
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (grid[r * COLS + c]) ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
    ctx.strokeStyle = 'rgba(165,216,255,0.7)'; ctx.lineWidth = px * 1.4; ctx.beginPath();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (!grid[r * COLS + c]) continue;
      const x = c * TILE, y = r * TILE;
      if (!wallAt(c, r - 1)) { ctx.moveTo(x, y); ctx.lineTo(x + TILE, y); }
      if (!wallAt(c, r + 1)) { ctx.moveTo(x, y + TILE); ctx.lineTo(x + TILE, y + TILE); }
      if (!wallAt(c - 1, r)) { ctx.moveTo(x, y); ctx.lineTo(x, y + TILE); }
      if (!wallAt(c + 1, r)) { ctx.moveTo(x + TILE, y); ctx.lineTo(x + TILE, y + TILE); }
    }
    ctx.stroke();

    if (showTrail && bot.trail.length > 1) {                           // trace au sol
      ctx.strokeStyle = 'rgba(165,216,255,0.6)'; ctx.lineWidth = px * 1.8; ctx.lineJoin = 'round'; ctx.beginPath();
      bot.trail.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    }

    if (showLidar && bot.scan) {                                       // rayons : vert = secteur validé (≥ 5/10), orange = point isolé
      ctx.lineWidth = px;
      for (const s of bot.scan) for (const p of s.pts) {
        if (p.drop) continue;
        const hit = p.d !== Infinity, L = !hit ? 100 : (s.ok && !p.coh) ? Math.min(p.d, 25) : p.d;
        if (!hit && s.ok) continue;
        ctx.strokeStyle = !hit ? 'rgba(165,216,255,0.07)' : (s.ok && p.coh) ? 'rgba(46,204,113,0.6)' : 'rgba(230,126,34,0.75)';
        ctx.beginPath(); ctx.moveTo(bot.x, bot.y);
        ctx.lineTo(bot.x + Math.cos(bot.th + p.a) * L, bot.y + Math.sin(bot.th + p.a) * L); ctx.stroke();
      }
    }

    const wv = wheelsOf(bot.cmd);                                      // robot
    ctx.save(); ctx.translate(bot.x, bot.y); ctx.rotate(bot.th);
    if (drag === 'robot') { ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = px * 1.5; ctx.beginPath(); ctx.arc(0, 0, R_BODY + 5, 0, 7); ctx.stroke(); }
    [[8.5, -10.1], [8.5, 10.1], [-8.5, -10.1], [-8.5, 10.1]].forEach(([wx, wy], i) => {   // AVG, AVD, ARG, ARD
      const v = wv[i];
      ctx.fillStyle = v >= 0 ? `rgba(165,216,255,${0.25 + 0.75 * v})` : `rgba(230,126,34,${0.25 - 0.75 * v})`;
      ctx.fillRect(wx - 3.6, wy - 1.6, 7.2, 3.2);
    });
    ctx.fillStyle = '#162231'; ctx.strokeStyle = '#a5d8ff'; ctx.lineWidth = px * 1.6;
    ctx.fillRect(-BODY_L / 2, -BODY_W / 2, BODY_L, BODY_W); ctx.strokeRect(-BODY_L / 2, -BODY_W / 2, BODY_L, BODY_W);
    ctx.fillStyle = '#a5d8ff'; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(4, -5); ctx.lineTo(4, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-3, 0, 3, 0, 7); ctx.fill();
    ctx.restore();
  }

  function arrow(c, x0, y0, x1, y1, col, lw) {
    const len = Math.hypot(x1 - x0, y1 - y0); if (len < 2) return;
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    const a = Math.atan2(y1 - y0, x1 - x0), h = Math.min(9, len * 0.6);
    c.beginPath(); c.moveTo(x1, y1);
    c.lineTo(x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45));
    c.lineTo(x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)); c.closePath(); c.fill();
  }

  /* Vue de dessus du robot : flèche par roue (sens et intensité PWM) + mouvement résultant */
  function drawWheels() {
    const s = wc.width / 240, c = wctx, cmd = bot.cmd, wv = wheelsOf(cmd);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, wc.width, wc.height);
    c.setTransform(s, 0, 0, s, wc.width / 2, wc.height / 2);
    c.fillStyle = '#0d1a2b'; c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1.2;
    c.fillRect(-42, -62, 84, 124); c.strokeRect(-42, -62, 84, 124);
    c.fillStyle = 'rgba(255,255,255,0.08)'; c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill();
    const names = ['AVG', 'AVD', 'ARG', 'ARD'], pos = [[-58, -42], [58, -42], [-58, 42], [58, 42]], slope = [1, -1, -1, 1]; // rouleaux : AVG « \ », AVD « / »
    wv.forEach((v, i) => {
      const [x, y] = pos[i], col = v >= 0 ? '#a5d8ff' : '#e67e22';
      c.save(); c.beginPath(); c.rect(x - 11, y - 24, 22, 48); c.clip();
      c.fillStyle = '#162231'; c.fillRect(x - 11, y - 24, 22, 48);
      c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 1.5; c.beginPath();
      for (let o = -40; o <= 40; o += 12) { c.moveTo(x - 11, y + o - 11 * slope[i]); c.lineTo(x + 11, y + o + 11 * slope[i]); }
      c.stroke(); c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 1; c.strokeRect(x - 11, y - 24, 22, 48);
      arrow(c, x, y, x, y - v * 50, col, 3.5);
      const tx = x < 0 ? -118 : 118; c.textAlign = x < 0 ? 'left' : 'right';
      c.fillStyle = '#b0b8c3'; c.font = '600 11px Inter, sans-serif'; c.fillText(names[i], x < 0 ? -118 : 118, y - 4);
      c.fillStyle = '#fff'; c.font = '700 13px Inter, sans-serif'; c.fillText((v >= 0 ? '+' : '') + Math.round(v * 100) + ' %', tx, y + 12);
    });
    arrow(c, 0, 0, cmd.vy * 1.4, -cmd.vx * 1.4, '#ffffff', 3);          // mouvement résultant du châssis
    if (Math.abs(cmd.w) > 0.05) {
      const a1 = -1.2, a0 = a1 - Math.sign(cmd.w) * 1.5;
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 24, a0, a1, cmd.w < 0); c.stroke();
      const bx = Math.cos(a1) * 24, by = Math.sin(a1) * 24, tg = Math.sign(cmd.w);
      arrow(c, bx + Math.sin(a1) * 4 * tg, by - Math.cos(a1) * 4 * tg, bx - Math.sin(a1) * tg * -2, by + Math.cos(a1) * tg * -2, '#fff', 3);
    }
  }

  function motionLabel(c) {
    const f = Math.abs(c.vx) > 1, l = Math.abs(c.vy) > 1;
    if (Math.abs(c.w) > 0.05) return c.w > 0 ? 'Pivot sur place vers la droite' : 'Pivot sur place vers la gauche';
    if (f && l) return (c.vx > 0 ? 'Avance' : 'Recule') + ' avec translation ' + (c.vy > 0 ? 'à droite' : 'à gauche');
    if (l) return 'Translation ' + (c.vy > 0 ? 'à droite' : 'à gauche') + ' (sans pivoter)';
    if (f) return c.vx > 0 ? 'Avance en ligne droite' : 'Recule';
    return 'À l’arrêt';
  }

  function updateUI() {
    ui.rules.forEach((li, i) => li.classList.toggle('ts-on', bot.rule === i + 1));
    ui.status.textContent = bot.stateText;
    ui.stats.textContent = 't = ' + bot.t.toFixed(1) + ' s · distance parcourue : ' + Math.round(bot.odo) + ' cm';
    ui.motion.textContent = motionLabel(bot.cmd);
    ui.chips.F.className = 'ts-chip ' + (bot.flags.F ? 'ts-wall' : 'ts-free'); ui.chips.F.textContent = 'Devant : ' + (bot.flags.F ? 'mur' : 'libre');
    ui.chips.L.className = 'ts-chip ' + (bot.flags.L ? 'ts-wall' : 'ts-free'); ui.chips.L.textContent = 'Gauche : ' + (bot.flags.L ? 'mur' : 'libre');
    ui.chips.R.className = 'ts-chip ' + (bot.flags.R ? 'ts-wall' : 'ts-free'); ui.chips.R.textContent = 'Droite : ' + (bot.flags.R ? 'mur' : 'libre');
    ui.rows.forEach((tr, k) => {
      const s = bot.scan[k]; tr.classList.toggle('ts-ok', s.ok);
      tr.children[1].textContent = s.n + '/10'; tr.children[2].textContent = s.ok ? s.dist.toFixed(1) + ' cm' : '—';
    });
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dtr = Math.min(0.05, (now - last) / 1000); last = now;
    if (running) { acc += dtr * speed; let n = 0; while (acc >= DT && n++ < 400) { step(); acc -= DT; } }
    if (v3) { v3.sync(dtr); v3.renderer.render(v3.scene, v3.camera); } else draw();
    drawWheels();
    if (now - lastUI > 100) { lastUI = now; updateUI(); }
  }

  /* ======================================================================
     7. INTERFACE : montage du DOM, interactions, fermeture
     ====================================================================== */
  function syncButtons() {
    if (!ui) return;
    ui.run.textContent = running ? 'Pause' : 'Lancer';
    ui.run.setAttribute('aria-pressed', running ? 'true' : 'false');
  }

  function resize() {
    dpr = window.devicePixelRatio || 1;
    const r = wrap.getBoundingClientRect(); cv.width = cw = Math.max(1, Math.round(r.width * dpr)); cv.height = ch = Math.max(1, Math.round(r.height * dpr));
    const q = wc.getBoundingClientRect(); wc.width = Math.max(1, Math.round(q.width * dpr)); wc.height = Math.max(1, Math.round(q.height * dpr));
    if (v3) v3.resize(r.width, r.height);
  }

  function toWorld(e) {
    const r = wrap.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * WW - PAD, y: (e.clientY - r.top) / r.height * WH - PAD };
  }

  function paintTile(c, r) {                                           // pose ou retire un mur, sauf sous le robot
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS || (c === 1 && r === 1 && paint)) return;
    const nx = clamp(bot.x, c * TILE, (c + 1) * TILE), ny = clamp(bot.y, r * TILE, (r + 1) * TILE);
    if (paint && Math.hypot(bot.x - nx, bot.y - ny) < R_BODY + 2) return;
    if (grid[r * COLS + c] !== paint) { grid[r * COLS + c] = paint; gridVer++; doScan(); }
  }

  /* Sélection : robot ? case de la grille ? point du sol ? (2D : calcul direct ; 3D : lancer de rayon) */
  function pick2D(e) {
    const p = toWorld(e), c = Math.floor(p.x / TILE), r = Math.floor(p.y / TILE);
    return { x: p.x, y: p.y, ground: true, robot: Math.hypot(p.x - bot.x, p.y - bot.y) < R_BODY + 8, tile: (c >= 0 && c < COLS && r >= 0 && r < ROWS) ? [c, r] : null };
  }
  const pickAt = e => v3 ? v3.pick(e, v3.renderer.domElement) : pick2D(e);

  function bindPointer(el) {
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId);
      const p = pickAt(e);
      if (p.robot) { drag = 'robot'; el.classList.add('ts-grab'); bot.cmd = ZERO(); bot.mode = 'drive'; bot.trail = []; }
      else if (p.tile) { drag = 'paint'; paint = grid[p.tile[1] * COLS + p.tile[0]] ? 0 : 1; paintTile(p.tile[0], p.tile[1]); }
      else return;
      e.preventDefault();
    });
    el.addEventListener('pointermove', e => {
      if (!drag) return;
      const p = pickAt(e);
      if (drag === 'robot') { if (p.ground) { bot.x = p.x; bot.y = p.y; collide(bot); bot.trail = []; doScan(); } }
      else if (p.tile) paintTile(p.tile[0], p.tile[1]);
    });
    const end = () => { drag = null; el.classList.remove('ts-grab'); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  function build() {
    ov = document.createElement('div');
    ov.className = 'ts-overlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'ts-title');
    ov.style.setProperty('--ar', (WW / WH).toFixed(4));
    ov.innerHTML =
      '<div class="ts-shell">' +
        '<header class="ts-head"><div><h2 id="ts-title">Thésée dans le labyrinthe</h2>' +
        '<p>Simulation simplifiée : elle reprend l’arbre de décision et le filtrage Lidar du robot réel, sans en reproduire toute la physique.</p></div>' +
        '<button type="button" class="ts-btn ts-close" data-act="close">Fermer</button></header>' +
        '<div class="ts-body">' +
          '<section class="ts-stage">' +
            '<div class="ts-canvas-wrap"><canvas id="ts-main" aria-label="Labyrinthe et robot Thésée"></canvas>' +
              '<div class="ts-views" hidden><button type="button" class="ts-view-btn" data-act="view" data-view="top">Dessus</button><button type="button" class="ts-view-btn" data-act="view" data-view="iso">3D</button><button type="button" class="ts-view-btn" data-act="view" data-view="follow">Suivi</button></div>' +
              '<p class="ts-badge" hidden></p></div>' +
            '<div class="ts-toolbar">' +
              '<button type="button" class="ts-btn ts-primary" data-act="run" aria-pressed="false">Lancer</button>' +
              '<button type="button" class="ts-btn" data-act="reset">Réinitialiser</button>' +
              '<label class="ts-check">Vitesse <select class="ts-select" data-act="speed"><option value="0.5">× 0,5</option><option value="1">× 1</option><option value="2" selected>× 2</option><option value="4">× 4</option></select></label>' +
              '<span class="ts-sep"></span>' +
              '<button type="button" class="ts-btn" data-act="demo">Démo</button>' +
              '<button type="button" class="ts-btn" data-act="rand">Aléatoire</button>' +
              '<button type="button" class="ts-btn" data-act="clear">Vider</button>' +
              '<button type="button" class="ts-btn" data-act="rot">Tourner le robot</button>' +
              '<span class="ts-sep"></span>' +
              '<label class="ts-check"><input type="checkbox" data-act="lidar" checked> Lidar</label>' +
              '<label class="ts-check"><input type="checkbox" data-act="trail" checked> Trace</label>' +
            '</div>' +
            '<p class="ts-hint">Cliquez ou glissez sur la grille pour poser ou retirer des murs, et glissez le robot pour le déplacer. Les boutons Dessus, 3D et Suivi changent de point de vue. Le robot dérive légèrement sur le côté : ce sont les translations latérales de ses roues Mecanum qui le maintiennent au milieu du couloir. Un labyrinthe avec une boucle fermée peut piéger le suivi du mur droit.</p>' +
            '<div class="ts-legend"><span><i style="background:#2ecc71"></i>Secteur validé (au moins 5 points sur 10)</span><span><i style="background:#e67e22"></i>Mesures isolées, secteur non validé</span><span><i style="background:rgba(165,216,255,.4)"></i>Aucun retour</span></div>' +
          '</section>' +
          '<aside class="ts-panel">' +
            '<div class="ts-card"><h3>Arbre de décision</h3><ol class="ts-rules">' +
              RULES.map((t, i) => '<li><b>' + (i + 1) + '</b><span>' + t + '</span></li>').join('') +
            '</ol><p class="ts-status"></p><p class="ts-stats"></p></div>' +
            '<div class="ts-card"><h3>Roues Mecanum</h3><div class="ts-wheels-wrap"><canvas id="ts-wheels" aria-label="Vecteurs des quatre roues"></canvas></div><p class="ts-motion"></p></div>' +
            '<div class="ts-card"><h3>Lidar : secteurs de 10°</h3><div class="ts-chips"><span class="ts-chip" data-chip="F"></span><span class="ts-chip" data-chip="L"></span><span class="ts-chip" data-chip="R"></span></div>' +
            '<table class="ts-table"><tbody>' + DIR_LABEL.map(l => '<tr><th scope="row">' + l + '</th><td class="ts-n"></td><td></td></tr>').join('') + '</tbody></table>' +
            '<p class="ts-note">Directions relatives au robot. « N » est l’avant du robot.</p></div>' +
          '</aside>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);
    cv = ov.querySelector('#ts-main'); ctx = cv.getContext('2d'); wrap = ov.querySelector('.ts-canvas-wrap');
    wc = ov.querySelector('#ts-wheels'); wctx = wc.getContext('2d');
    ui = {
      run: ov.querySelector('[data-act="run"]'), rules: [...ov.querySelectorAll('.ts-rules li')],
      status: ov.querySelector('.ts-status'), stats: ov.querySelector('.ts-stats'), motion: ov.querySelector('.ts-motion'),
      chips: { F: ov.querySelector('[data-chip="F"]'), L: ov.querySelector('[data-chip="L"]'), R: ov.querySelector('[data-chip="R"]') },
      rows: [...ov.querySelectorAll('.ts-table tr')], views: ov.querySelector('.ts-views'), badge: ov.querySelector('.ts-badge')
    };
    ov.addEventListener('click', onClick);
    ov.addEventListener('change', onChange);
    ov.addEventListener('keydown', onKey);
    bindPointer(cv);
  }

  function onClick(e) {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'close') return close();
    if (act === 'run') { if (bot.mode === 'done') resetBot(); running = !running; syncButtons(); }
    else if (act === 'reset') { running = false; resetBot(); syncButtons(); }
    else if (act === 'view') setView(b.dataset.view);
    else if (act === 'rot') { bot.th += Math.PI / 2; bot.cmd = ZERO(); bot.mode = 'drive'; doScan(); }
    else if (act === 'demo' || act === 'rand' || act === 'clear') { running = false; setMaze(act === 'rand' ? 'rand' : act); resetBot(); syncButtons(); }
  }

  function onChange(e) {
    const act = e.target.dataset.act;
    if (act === 'speed') speed = parseFloat(e.target.value);
    else if (act === 'lidar') showLidar = e.target.checked;
    else if (act === 'trail') showTrail = e.target.checked;
  }

  function onKey(e) {
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return;                                        // piège le focus dans la fenêtre
    const f = [...ov.querySelectorAll('button, select, input')].filter(n => !n.disabled);
    const first = f[0], lastEl = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { lastEl.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { first.focus(); e.preventDefault(); }
  }

  let opener = null, ro = null, prevOverflow = '';

  function open() {
    if (ov) return;
    opener = document.activeElement;
    build();
    prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    resize();
    if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(wrap); ro.observe(wc); } else window.addEventListener('resize', resize);
    syncButtons(); updateUI();
    ov.querySelector('.ts-close').focus();
    last = performance.now(); raf = requestAnimationFrame(frame);
    load3D();
  }

  function close() {
    if (!ov) return;
    cancelAnimationFrame(raf); running = false; drag = null;
    if (ro) { ro.disconnect(); ro = null; } else window.removeEventListener('resize', resize);
    if (v3) { v3.renderer.dispose(); v3.renderer.forceContextLoss(); v3 = null; }
    ov.remove(); ov = ui = null;                                       // le simulateur disparaît du DOM
    document.body.style.overflow = prevOverflow;
    if (opener && opener.focus) opener.focus();
  }

  /* ======================================================================
     8. VUE 3D (Three.js, chargé à l'ouverture comme pour le module ORCA)
     Le repère 3D reprend celui de la simulation : X = x, Z = y, Y = hauteur.
     Le robot est modélisé d'après les photos de Thésée : plaque de bois,
     plaque d'acrylique transparent, blocs noirs, servomoteurs, Lidar bleu,
     quatre roues Mecanum (9 rouleaux à 45°).
     ====================================================================== */
  const RAY_Y = 14.4, TRAIL_MAX = 6000;
  let THREE = null, v3 = null, gridVer = 0;

  function create3D(T) {
    const V = { T, ver: -1, view: 'iso', snap: true };
    const scene = V.scene = new T.Scene();
    const camera = V.camera = new T.PerspectiveCamera(36, 1, 5, 3000);
    const cx = COLS * TILE / 2, cz = ROWS * TILE / 2;

    /* ---- Lumières ---- */
    scene.add(new T.HemisphereLight(0xdfeaff, 0x1b2535, 0.9));
    const sun = new T.DirectionalLight(0xffffff, 2.0);
    sun.position.set(cx - 120, 520, cz + 200); sun.target.position.set(cx, 0, cz);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -430, right: 430, top: 340, bottom: -340, near: 50, far: 1100 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.4;
    scene.add(sun, sun.target);
    const rim = new T.DirectionalLight(0x8fc7ff, 0.8); rim.position.set(cx + 300, 220, cz - 320); scene.add(rim);

    /* ---- Sol : texture dessinée (grille de 40 cm, repère de sortie) ---- */
    const k = 2, fc = document.createElement('canvas'); fc.width = WW * k; fc.height = WH * k;
    const g = fc.getContext('2d');
    g.fillStyle = '#07101b'; g.fillRect(0, 0, fc.width, fc.height);
    g.translate(PAD * k, PAD * k);
    g.fillStyle = '#10213a'; g.fillRect(0, 0, COLS * TILE * k, ROWS * TILE * k);
    g.strokeStyle = 'rgba(165,216,255,0.10)'; g.lineWidth = 1.5; g.beginPath();
    for (let c = 0; c <= COLS; c++) { g.moveTo(c * TILE * k, 0); g.lineTo(c * TILE * k, ROWS * TILE * k); }
    for (let r = 0; r <= ROWS; r++) { g.moveTo(0, r * TILE * k); g.lineTo(COLS * TILE * k, r * TILE * k); }
    g.stroke();
    g.fillStyle = 'rgba(46,204,113,0.18)'; g.fillRect((COLS - 1) * TILE * k, (ROWS - 2) * TILE * k, TILE * k, TILE * k);
    g.fillStyle = '#2ecc71'; g.font = '700 ' + 11 * k + 'px Inter, sans-serif'; g.textAlign = 'center';
    g.fillText('SORTIE', (COLS * TILE + 30) * k, ((ROWS - 1.5) * TILE + 4) * k);
    const ftex = new T.CanvasTexture(fc); ftex.colorSpace = T.SRGBColorSpace; ftex.anisotropy = 8;
    const floor = new T.Mesh(new T.PlaneGeometry(WW, WH), new T.MeshStandardMaterial({ map: ftex, roughness: 0.92 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(cx, 0, cz); floor.receiveShadow = true; scene.add(floor);

    /* ---- Murs : une instance par case de mur, plus un liseré clair sur le dessus ---- */
    const walls = new T.InstancedMesh(new T.BoxGeometry(TILE, WALL_H, TILE), new T.MeshStandardMaterial({ color: 0x2c4568, roughness: 0.65, metalness: 0.05 }), COLS * ROWS);
    const caps = new T.InstancedMesh(new T.BoxGeometry(TILE - 1, 1, TILE - 1), new T.MeshStandardMaterial({ color: 0x4d7aae, roughness: 0.55 }), COLS * ROWS);
    walls.castShadow = walls.receiveShadow = caps.receiveShadow = true; walls.frustumCulled = caps.frustumCulled = false;
    scene.add(walls, caps);
    const mtx = new T.Matrix4();
    function syncWalls() {
      let n = 0;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (!grid[r * COLS + c]) continue;
        mtx.makeTranslation(c * TILE + TILE / 2, WALL_H / 2, r * TILE + TILE / 2); walls.setMatrixAt(n, mtx);
        mtx.makeTranslation(c * TILE + TILE / 2, WALL_H + 0.5, r * TILE + TILE / 2); caps.setMatrixAt(n, mtx);
        n++;
      }
      walls.count = caps.count = n;
      walls.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true;
      walls.boundingSphere = null; caps.boundingSphere = null;
    }

    /* ---- Robot ---- */
    const robot = V.robot = new T.Group(); scene.add(robot);
    const std = o => new T.MeshStandardMaterial(o);
    const wood = std({ color: 0xc9a878, roughness: 0.85 }), black = std({ color: 0x16181c, roughness: 0.45, metalness: 0.25 });
    const grey = std({ color: 0x9aa3ae, roughness: 0.35, metalness: 0.8 }), pcbM = std({ color: 0x1f8a4c, roughness: 0.6 });
    const whiteM = std({ color: 0xf2f4f7, roughness: 0.5 });
    const blue = new T.MeshPhysicalMaterial({ color: 0x1b4fd8, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 });
    const acrylic = new T.MeshPhysicalMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.22, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05, side: T.DoubleSide, depthWrite: false });
    const edgeMat = new T.LineBasicMaterial({ color: 0xcfe9ff, transparent: true, opacity: 0.85 });
    const part = (geo, mat, x, y, z, parent, shadow) => {
      const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow !== false; m.receiveShadow = true; (parent || robot).add(m); return m;
    };

    function plateGeo(L, W, t, rad, holes) {                          // plaque rectangulaire à coins arrondis, percée
      const s = new T.Shape(), x = -L / 2, y = -W / 2;
      s.moveTo(x + rad, y); s.lineTo(x + L - rad, y); s.quadraticCurveTo(x + L, y, x + L, y + rad);
      s.lineTo(x + L, y + W - rad); s.quadraticCurveTo(x + L, y + W, x + L - rad, y + W);
      s.lineTo(x + rad, y + W); s.quadraticCurveTo(x, y + W, x, y + W - rad);
      s.lineTo(x, y + rad); s.quadraticCurveTo(x, y, x + rad, y);
      holes.forEach(h => { const p = new T.Path(); p.absarc(h[0], h[1], 0.28, 0, Math.PI * 2, true); s.holes.push(p); });
      const geo = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 6 });
      geo.rotateX(-Math.PI / 2); return geo;
    }
    const holes = [];
    for (let hx = -9; hx <= 9; hx += 3) { holes.push([hx, -6.4], [hx, 6.4]); }
    holes.push([-9, -3], [-9, 3], [9, -3], [9, 3]);

    part(new T.BoxGeometry(22, 0.6, 15), wood, 0, 5.7, 0);                                   // plaque basse en bois
    const upGeo = plateGeo(22.6, 16.6, 0.5, 1.6, holes);                                      // plaque haute en acrylique
    const up = part(upGeo, acrylic, 0, 11, 0, null, false); up.receiveShadow = false;
    up.add(new T.LineSegments(new T.EdgesGeometry(upGeo, 30), edgeMat));
    part(new T.BoxGeometry(7, 5.2, 3.8), black, -3.2, 8.6, -4.6);                            // blocs noirs entre les plaques
    part(new T.BoxGeometry(7, 5.2, 3.8), black, -3.2, 8.6, 4.6);
    part(new T.BoxGeometry(4.2, 5.2, 5), black, 6.2, 8.6, 0);
    [[-10, -6.8], [-10, 6.8], [10, -6.8], [10, 6.8]].forEach(p => part(new T.CylinderGeometry(0.25, 0.25, 5.2, 10), grey, p[0], 8.6, p[1]));

    /* Lidar : socle noir fixe, tête bleue tournante */
    part(new T.CylinderGeometry(3.9, 3.9, 1.4, 32), black, 1.2, 12.2, 0);
    part(new T.CylinderGeometry(2.4, 2.4, 0.7, 24), grey, 1.2, 13.15, 0);
    const lidarCap = V.lidarCap = new T.Group(); lidarCap.position.set(1.2, 14.5, 0); robot.add(lidarCap);
    part(new T.CylinderGeometry(4.3, 4.3, 2.9, 40), blue, 0, 0, 0, lidarCap);
    part(new T.CylinderGeometry(0.3, 0.3, 0.1, 12), black, -2.0, 1.46, 1.8, lidarCap, false);
    part(new T.CylinderGeometry(0.3, 0.3, 0.1, 12), black, -2.0, 1.46, -1.8, lidarCap, false);
    part(new T.BoxGeometry(1.4, 0.15, 0.7), whiteM, 3.0, 1.48, 0, lidarCap, false);

    /* Petite carte verte et câble blanc, comme sur les photos */
    part(new T.BoxGeometry(3.4, 0.25, 2.2), pcbM, -7.5, 11.87, -4.6);
    part(new T.BoxGeometry(0.4, 0.2, 0.4), new T.MeshBasicMaterial({ color: 0x7dffa8 }), -6.8, 12.1, -4.2, null, false);
    part(new T.BoxGeometry(0.4, 0.2, 0.4), new T.MeshBasicMaterial({ color: 0x7dffa8 }), -6.2, 12.1, -4.2, null, false);
    part(new T.BoxGeometry(1.0, 0.6, 0.8), whiteM, -9.2, 12.1, -4.6);
    const cable = new T.CatmullRomCurve3([[-9.2, 12.1, -4.6], [-10.2, 12.8, -2.2], [-6, 15.2, -1.6], [-2, 14.6, -1.2], [-3, 13.6, 0]].map(p => new T.Vector3(p[0], p[1], p[2])));
    part(new T.TubeGeometry(cable, 28, 0.18, 6), whiteM, 0, 0, 0, null, false);

    /* Servomoteurs noirs et roues Mecanum */
    const wheels = V.wheels = [];
    const rollerGeo = new T.CapsuleGeometry(0.95, 1.6, 4, 10), hubGeo = new T.CylinderGeometry(2.1, 2.1, 2.8, 20), discGeo = new T.CylinderGeometry(2.6, 2.6, 0.2, 20);
    function makeWheel(chir) {
      const w = new T.Group();
      const hub = part(hubGeo, grey, 0, 0, 0, w); hub.rotation.x = Math.PI / 2;
      [-1.5, 1.5].forEach(z => { const d = part(discGeo, grey, 0, 0, z, w); d.rotation.x = Math.PI / 2; });
      const up0 = new T.Vector3(0, 1, 0);
      for (let i = 0; i < 9; i++) {                                                           // 9 rouleaux inclinés à 45°
        const a = i * 2 * Math.PI / 9, m = part(rollerGeo, black, Math.cos(a) * 2.7, Math.sin(a) * 2.7, 0, w);
        m.quaternion.setFromUnitVectors(up0, new T.Vector3(-Math.sin(a), Math.cos(a), chir).normalize());
      }
      return w;
    }
    [[8.5, -1, 1], [8.5, 1, -1], [-8.5, -1, -1], [-8.5, 1, 1]].forEach(([x, side, chir]) => {   // AVG, AVD, ARG, ARD
      part(new T.BoxGeometry(5, 3.2, 3.6), black, x, 3.65, side * 6.7);
      const horn = part(new T.CylinderGeometry(1.0, 1.0, 0.5, 16), grey, x, 3.65, side * 8.7); horn.rotation.x = Math.PI / 2;
      const w = makeWheel(chir); w.position.set(x, WR, side * 10.1); robot.add(w); wheels.push(w);
    });
    const proxy = V.proxy = new T.Mesh(new T.CylinderGeometry(R_BODY + 5, R_BODY + 5, 20, 12), new T.MeshBasicMaterial());
    proxy.position.y = 10; proxy.visible = false; robot.add(proxy);                           // zone de saisie pour le doigt ou la souris

    /* ---- Rayons Lidar (80 segments à hauteur du Lidar) ---- */
    const rayGeo = new T.BufferGeometry();
    rayGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(80 * 6), 3));
    rayGeo.setAttribute('color', new T.BufferAttribute(new Float32Array(80 * 6), 3));
    const rays = new T.LineSegments(rayGeo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 }));
    rays.frustumCulled = false; scene.add(rays);
    function updateRays() {
      const pos = rayGeo.attributes.position.array, col = rayGeo.attributes.color.array; let o = 0;
      for (const s of bot.scan) for (const p of s.pts) {
        const hit = p.d !== Infinity;
        const L = (p.drop || (!hit && s.ok)) ? 0 : !hit ? 100 : (s.ok && !p.coh) ? Math.min(p.d, 25) : p.d;   // mesure aberrante d'un secteur validé : simple repère de 25 cm
        const rgb = !hit ? [0.12, 0.2, 0.3] : (s.ok && p.coh) ? [0.18, 0.8, 0.44] : [0.9, 0.5, 0.15];
        const a = bot.th + p.a;
        pos[o] = bot.x; pos[o + 1] = RAY_Y; pos[o + 2] = bot.y;
        pos[o + 3] = bot.x + Math.cos(a) * L; pos[o + 4] = RAY_Y; pos[o + 5] = bot.y + Math.sin(a) * L;
        col.set(rgb, o); col.set(rgb, o + 3); o += 6;
      }
      rayGeo.attributes.position.needsUpdate = true; rayGeo.attributes.color.needsUpdate = true;
    }

    /* ---- Trace au sol : ruban plat de 1,6 cm ---- */
    const trailGeo = new T.BufferGeometry();
    trailGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(TRAIL_MAX * 6), 3));
    const idx = new Uint16Array((TRAIL_MAX - 1) * 6);
    for (let i = 0; i < TRAIL_MAX - 1; i++) idx.set([2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2], i * 6);
    trailGeo.setIndex(new T.BufferAttribute(idx, 1)); trailGeo.setDrawRange(0, 0);
    const trail = new T.Mesh(trailGeo, new T.MeshBasicMaterial({ color: 0xa5d8ff, transparent: true, opacity: 0.75, side: T.DoubleSide }));
    trail.frustumCulled = false; scene.add(trail);
    function updateTrail() {
      const t = bot.trail, n = Math.min(t.length, TRAIL_MAX), pos = trailGeo.attributes.position.array;
      for (let i = 0; i < n; i++) {
        const p = t[i], a = t[Math.max(0, i - 1)], b = t[Math.min(n - 1, i + 1)];
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.8, nz = dx / l * 0.8, o = i * 6;
        pos[o] = p[0] + nx; pos[o + 1] = 0.5; pos[o + 2] = p[1] + nz; pos[o + 3] = p[0] - nx; pos[o + 4] = 0.5; pos[o + 5] = p[1] - nz;
      }
      trailGeo.setDrawRange(0, n > 1 ? (n - 1) * 6 : 0); trailGeo.attributes.position.needsUpdate = true;
    }

    /* ---- Caméra : trois vues (dessus, 3D inclinée, suivi du robot) ---- */
    const camPos = new T.Vector3(cx, 900, cz + 1), camTgt = new T.Vector3(cx, 0, cz), tp = new T.Vector3(), tt = new T.Vector3();
    function updateCamera(dtr) {
      const tf = Math.tan(camera.fov * Math.PI / 360);
      const fit = Math.max((WH / 2) / tf, (WW / 2) / (tf * camera.aspect)) * 1.03;
      if (V.view === 'top') { tp.set(cx, fit, cz + 1); tt.set(cx, 0, cz); }
      else if (V.view === 'iso') { const d = fit * 1.12, el = 0.9; tp.set(cx, d * Math.sin(el), cz + d * Math.cos(el)); tt.set(cx, 0, cz + 14); }
      else { const c = Math.cos(bot.th), s = Math.sin(bot.th); tp.set(bot.x - c * 52, 42, bot.y - s * 52); tt.set(bot.x + c * 30, 5, bot.y + s * 30); }
      const kk = V.snap ? 1 : 1 - Math.exp(-dtr * 5); V.snap = false;
      camPos.lerp(tp, kk); camTgt.lerp(tt, kk); camera.position.copy(camPos); camera.lookAt(camTgt);
    }

    /* ---- API interne ---- */
    V.sync = function (dtr) {
      if (V.ver !== gridVer) { syncWalls(); V.ver = gridVer; }
      robot.position.set(bot.x, 0, bot.y); robot.rotation.y = -bot.th;                        // θ horaire en 2D = rotation négative autour de Y
      for (let i = 0; i < 4; i++) wheels[i].rotation.z = -bot.wa[i];
      lidarCap.rotation.y += dtr * 9;
      rays.visible = showLidar; trail.visible = showTrail;
      if (showLidar && bot.scan) updateRays();
      if (showTrail) updateTrail();
      updateCamera(dtr);
    };
    V.resize = function (w, h) {
      V.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); V.renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix(); V.snap = true;
    };

    /* Sélection à la souris ou au doigt : robot (zone de saisie), case de mur touchée, point du sol */
    const rc = new T.Raycaster(), ndc = new T.Vector2(), gp = new T.Plane(new T.Vector3(0, 1, 0), 0), gpt = new T.Vector3();
    V.pick = function (e, dom) {
      const r = dom.getBoundingClientRect();
      ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      camera.updateMatrixWorld(); robot.updateMatrixWorld(true); rc.setFromCamera(ndc, camera);
      const out = { x: bot.x, y: bot.y, robot: false, tile: null, ground: false };
      if (rc.ray.intersectPlane(gp, gpt)) { out.x = gpt.x; out.y = gpt.z; out.ground = true; }
      const rh = rc.intersectObject(proxy, false)[0], wh = walls.count ? rc.intersectObject(walls, false)[0] : null;
      out.robot = !!rh && (!wh || rh.distance < wh.distance);
      let tx = null, tz = null;
      if (wh && !out.robot) { const n = wh.face.normal; tx = wh.point.x - n.x * 0.5; tz = wh.point.z - n.z * 0.5; }
      else if (out.ground) { tx = gpt.x; tz = gpt.z; }
      if (tx !== null) { const c = Math.floor(tx / TILE), rr = Math.floor(tz / TILE); if (c >= 0 && c < COLS && rr >= 0 && rr < ROWS) out.tile = [c, rr]; }
      return out;
    };
    syncWalls(); V.ver = gridVer;
    return V;
  }

  function start3D() {
    const r = new THREE.WebGLRenderer({ antialias: true });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace; r.setClearColor(0x050d17, 1);
    r.domElement.className = 'ts-gl'; r.domElement.setAttribute('aria-label', 'Labyrinthe et robot Thésée en 3D');
    const v = create3D(THREE); v.renderer = r;
    wrap.insertBefore(r.domElement, ui.views);
    cv.style.display = 'none';
    v3 = v; bindPointer(r.domElement);
    ui.views.hidden = false; setView('iso'); resize();
  }

  function load3D() {
    const mine = ov;
    (THREE ? Promise.resolve(THREE) : import(THREE_URL)).then(mod => {
      THREE = mod; if (ov !== mine) return; start3D();
    }).catch(() => {
      if (ov === mine && ui) { ui.badge.hidden = false; ui.badge.textContent = 'Vue 2D : la 3D n’a pas pu se charger (connexion ou WebGL).'; }
    });
  }

  function setView(name) {
    if (!v3) return;
    v3.view = name;
    ui.views.querySelectorAll('button').forEach(b => b.classList.toggle('ts-active', b.dataset.view === name));
  }

  /* ======================================================================
     9. INITIALISATION
     ====================================================================== */
  setMaze('demo'); resetBot();
  window.TheseeSim = { open, close, _sim: { bot, step, resetBot, setMaze, grid, COLS, ROWS, TILE, create3D } };   // _sim : accès pour tests
})();
