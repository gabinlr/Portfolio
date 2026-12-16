/* ===================================================
   BONUS ORCA : piloter la main robotique avec sa caméra
   - Suivi de la main : MediaPipe HandLandmarker (dans le navigateur)
   - Rendu : main ORCA simulée en SVG
   - Rien n'est envoyé ni enregistré
   =================================================== */
(function () {
    'use strict';

    var VIDEO_SECTION_ID = 'orca-video-section';
    var ICON_URL = 'data:image/png;base64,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';  // rendu de la main ORCA 3D, utilisé comme icône des boutons
    var MP_VERSION = '0.10.21';
    var MP_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + MP_VERSION;
    var MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
    var DEADZONE = 3; // degrés, comme sur le robot
    var NS = 'http://www.w3.org/2000/svg';
    var DEG = Math.PI / 180;

    /* ---------- Outils ---------- */
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function svgEl(tag, attrs, parent) {
        var e = document.createElementNS(NS, tag);
        for (var k in attrs) { e.setAttribute(k, attrs[k]); }
        if (parent) { parent.appendChild(e); }
        return e;
    }
    function html(tag, cls, text, parent) {
        var e = document.createElement(tag);
        if (cls) { e.className = cls; }
        if (text) { e.textContent = text; }
        if (parent) { parent.appendChild(e); }
        return e;
    }
    function mix(c1, c2, t) {
        var r = [], i;
        for (i = 0; i < 3; i++) { r.push(Math.round(lerp(c1[i], c2[i], t))); }
        return 'rgb(' + r.join(',') + ')';
    }

    /* ---------- Vecteurs 3D ---------- */
    function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
    function dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
    function cross(a, b) {
        return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
    }
    function norm(a) { return Math.sqrt(dot(a, a)); }
    function scale(a, k) { return { x: a.x * k, y: a.y * k, z: a.z * k }; }
    function unit(a) { var n = norm(a) || 1; return scale(a, 1 / n); }
    // Angle de flexion : 0° = os alignés, grandit quand l'articulation se plie
    function flexion(a, b) {
        var d = dot(a, b) / ((norm(a) * norm(b)) || 1);
        return Math.acos(clamp(d, -1, 1)) / DEG;
    }

    /* ---------- État de la main ---------- */
    var FINGER_KEYS = ['index', 'middle', 'ring', 'pinky'];
    var FINGER_IDS = {
        index: [5, 6, 7, 8], middle: [9, 10, 11, 12], ring: [13, 14, 15, 16], pinky: [17, 18, 19, 20]
    };

    function makeState(p) {
        var s = { fingers: {}, thumb: { base: p.thumb[0], mcp: p.thumb[1], ip: p.thumb[2], opp: p.thumb[3] || 0 } };
        FINGER_KEYS.forEach(function (k) {
            var f = p[k];
            s.fingers[k] = { mcp: f[0], pip: f[1], dip: f[2], abd: f[3] };
        });
        return s;
    }
    function cloneState(s) { return JSON.parse(JSON.stringify(s)); }

    // doigts : [mcp, pip, dip, abduction] (abduction positive = vers l'auriculaire)
    // pouce  : [écartement, mcp, ip, rabattement vers la paume]
    var CLOSED = [90, 100, 68, 0];
    var POSES = {
        open:         { index: [0, 0, 0, -5], middle: [0, 0, 0, 0], ring: [0, 0, 0, 5], pinky: [0, 0, 0, 10], thumb: [138, 0, 0, 0] },
        pivotUp:      { index: [0, 0, 0, -5], middle: [0, 0, 0, 0], ring: [0, 0, 0, 5], pinky: [0, 0, 0, 10], thumb: [122, 0, 0, 0] },
        thumbMid:     { index: [0, 0, 0, -5], middle: [0, 0, 0, 0], ring: [0, 0, 0, 5], pinky: [0, 0, 0, 10], thumb: [138, 0, 0, 45] },
        opposition:   { index: [0, 0, 0, -3], middle: [0, 0, 0, 0], ring: [0, 0, 0, 4], pinky: [0, 0, 0, 8], thumb: [138, 0, 0, 100] },
        oppositionUp: { index: [0, 0, 0, -3], middle: [0, 0, 0, 0], ring: [0, 0, 0, 4], pinky: [0, 0, 0, 8], thumb: [122, 0, 0, 100] },
        fist:         { index: CLOSED, middle: CLOSED, ring: CLOSED, pinky: CLOSED, thumb: [138, 0, 0, 0] },
        fistIn:       { index: CLOSED, middle: CLOSED, ring: CLOSED, pinky: CLOSED, thumb: [138, 0, 0, 60] },
        fistThumb:    { index: CLOSED, middle: CLOSED, ring: CLOSED, pinky: CLOSED, thumb: [138, 0, 0, 100] },
        victory:      { index: [0, 0, 0, -9], middle: [0, 0, 0, 9], ring: CLOSED, pinky: CLOSED, thumb: [138, 0, 0, 60] },
        pinch:        { index: [40, 55, 28, -2], middle: [8, 10, 6, 0], ring: [10, 12, 6, 5], pinky: [10, 12, 6, 10], thumb: [138, 0, 0, 35] }
    };
    var DEMO_SEQUENCE = [
        ['open', 'Main ouverte, pouce déplié'],
        ['pivotUp', 'Pivot du pouce vers le haut'],
        ['thumbMid', 'Opposition à mi-course'],
        ['opposition', 'Opposition : bout du pouce au majeur'],
        ['oppositionUp', 'Même arrivée depuis le pivot haut'],
        ['open', 'Main ouverte, pouce déplié'],
        ['opposition', 'Pouce en premier...'],
        ['fistThumb', '...les doigts se posent sur le pouce'],
        ['fist', 'Poing fermé, pouce déplié'],
        ['fistThumb', 'Doigts en premier, le pouce se pose dessus'],
        ['victory', 'Signe de victoire'],
        ['pinch', 'Pince pouce-index']
    ];

    /* ---------- La main ORCA en SVG ---------- */
    var FINGER_GEOM = {
        pinky:  { x: 54,  y: 246, w: 26, L: [56, 38, 34] },
        ring:   { x: 104, y: 236, w: 29, L: [72, 48, 42] },
        middle: { x: 152, y: 232, w: 30, L: [80, 52, 44] },
        index:  { x: 200, y: 236, w: 30, L: [72, 46, 40] }
    };
    var THUMB_GEOM = { x: 214, y: 312, w: 32, L: [54, 46, 40] };
    var C_LIGHT = [240, 244, 248];
    var C_DARK = [150, 162, 176];
    var JOINT = '#14171c';

    function buildHand(svg) {
        svg.setAttribute('viewBox', '-8 10 330 450');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Main robotique ORCA simulée');

        // Base noire et poignet
        svgEl('rect', { x: 62, y: 340, width: 130, height: 112, rx: 12, fill: '#181b21', stroke: 'rgba(255,255,255,0.08)' }, svg);
        svgEl('rect', { x: 76, y: 326, width: 102, height: 24, rx: 5, fill: JOINT }, svg);
        var t1 = svgEl('text', { x: 127, y: 395, 'text-anchor': 'middle', fill: '#f4f6f8', 'font-size': 30, 'font-weight': 700, 'font-family': 'Inter, -apple-system, sans-serif' }, svg);
        t1.textContent = 'orca';
        var t2 = svgEl('text', { x: 127, y: 428, 'text-anchor': 'middle', fill: '#f4f6f8', 'font-size': 30, 'font-weight': 700, 'font-family': 'Inter, -apple-system, sans-serif' }, svg);
        t2.textContent = 'hand';

        // Paume
        svgEl('path', {
            d: 'M30 250 Q30 228 54 228 L206 228 Q232 228 232 256 L222 322 Q208 346 166 346 L92 346 Q52 346 40 322 Z',
            fill: '#dfe5ec', stroke: 'rgba(0,0,0,0.25)', 'stroke-width': 1.5
        }, svg);

        // Pouce
        var th = {};
        th.g0 = svgEl('g', {}, svg);
        th.s0 = svgEl('rect', { rx: 13, ry: 13, stroke: 'rgba(0,0,0,0.25)', 'stroke-width': 1.5 }, th.g0);
        th.j0 = svgEl('rect', { rx: 4, fill: JOINT }, th.g0);
        th.g1 = svgEl('g', {}, th.g0);
        th.s1 = svgEl('rect', { rx: 13, ry: 13, stroke: 'rgba(0,0,0,0.25)', 'stroke-width': 1.5 }, th.g1);
        th.j1 = svgEl('rect', { rx: 4, fill: JOINT }, th.g1);
        th.g2 = svgEl('g', {}, th.g1);
        th.s2 = svgEl('rect', { rx: 13, ry: 13, stroke: 'rgba(0,0,0,0.25)', 'stroke-width': 1.5 }, th.g2);

        // Doigts (du petit au majeur, puis l'index par-dessus)
        var fingers = {};
        ['pinky', 'ring', 'middle', 'index'].forEach(function (k) {
            var o = { g: svgEl('g', {}, svg) };
            o.segs = [0, 1, 2].map(function () {
                return svgEl('rect', { stroke: 'rgba(0,0,0,0.25)', 'stroke-width': 1.5 }, o.g);
            });
            o.joints = [0, 1, 2].map(function () {
                return svgEl('rect', { rx: 4, fill: JOINT }, o.g);
            });
            o.screws = [0, 1, 2].map(function () {
                return svgEl('circle', { r: 2.4, fill: '#8e98a4' }, o.g);
            });
            fingers[k] = o;
        });

        function update(s) {
            // Doigts : chaque segment est projeté (longueur x cos de l'angle cumulé)
            FINGER_KEYS.forEach(function (k) {
                var gm = FINGER_GEOM[k], st = s.fingers[k], o = fingers[k];
                o.g.setAttribute('transform', 'rotate(' + (-st.abd).toFixed(1) + ' ' + gm.x + ' ' + gm.y + ')');
                var angles = [st.mcp, st.pip, st.dip];
                var y = gm.y, cum = 0, i, jy = [gm.y];
                for (i = 0; i < 3; i++) {
                    cum += angles[i];
                    var h = gm.L[i] * Math.cos(cum * DEG);
                    var w = gm.w * (1 - 0.07 * i);
                    var ht = Math.max(Math.abs(h), 6);
                    var top = h >= 0 ? y - ht : y;
                    var seg = o.segs[i];
                    seg.setAttribute('x', gm.x - w / 2);
                    seg.setAttribute('y', top.toFixed(1));
                    seg.setAttribute('width', w);
                    seg.setAttribute('height', ht.toFixed(1));
                    seg.setAttribute('rx', Math.min(13, ht / 2));
                    seg.setAttribute('fill', mix(C_LIGHT, C_DARK, clamp(cum / 150, 0, 1)));
                    y -= h;
                    jy.push(y);
                }
                for (i = 0; i < 3; i++) {
                    var jw = gm.w + 4;
                    o.joints[i].setAttribute('x', gm.x - jw / 2);
                    o.joints[i].setAttribute('y', (jy[i] - 7).toFixed(1));
                    o.joints[i].setAttribute('width', jw);
                    o.joints[i].setAttribute('height', 14);
                    o.screws[i].setAttribute('cx', gm.x);
                    o.screws[i].setAttribute('cy', jy[i].toFixed(1));
                }
            });

            // Pouce : rotations dans le plan
            var tg = THUMB_GEOM, t0 = s.thumb, o2 = clamp(t0.opp / 100, 0, 1), b2 = o2 * o2 * (3 - 2 * o2);
            var ts = { base: t0.base + (THUMB_END_YAW - t0.base) * b2, mcp: 16 * b2 + t0.mcp, ip: 40 * b2 + t0.ip };
            th.g0.setAttribute('transform', 'translate(' + tg.x + ' ' + tg.y + ') rotate(' + ts.base.toFixed(1) + ')');
            var lens = tg.L, shade = clamp((ts.mcp + ts.ip) / 120, 0, 1);
            var fill = mix(C_LIGHT, C_DARK, shade * 0.7);
            th.s0.setAttribute('x', -tg.w / 2); th.s0.setAttribute('y', -lens[0]);
            th.s0.setAttribute('width', tg.w); th.s0.setAttribute('height', lens[0]); th.s0.setAttribute('fill', fill);
            th.j0.setAttribute('x', -tg.w / 2 - 3); th.j0.setAttribute('y', -8);
            th.j0.setAttribute('width', tg.w + 6); th.j0.setAttribute('height', 16);
            th.g1.setAttribute('transform', 'translate(0 ' + (-lens[0]) + ') rotate(' + (-ts.mcp).toFixed(1) + ')');
            th.s1.setAttribute('x', -tg.w / 2 + 1); th.s1.setAttribute('y', -lens[1]);
            th.s1.setAttribute('width', tg.w - 2); th.s1.setAttribute('height', lens[1]); th.s1.setAttribute('fill', fill);
            th.j1.setAttribute('x', -tg.w / 2 - 2); th.j1.setAttribute('y', -7);
            th.j1.setAttribute('width', tg.w + 4); th.j1.setAttribute('height', 14);
            th.g2.setAttribute('transform', 'translate(0 ' + (-lens[1]) + ') rotate(' + (-ts.ip).toFixed(1) + ')');
            th.s2.setAttribute('x', -tg.w / 2 + 2); th.s2.setAttribute('y', -lens[2]);
            th.s2.setAttribute('width', tg.w - 4); th.s2.setAttribute('height', lens[2]); th.s2.setAttribute('fill', fill);
        }
        return { update: update };
    }

    /* ---------- Angles à partir des repères 3D ---------- */
    // Lecture caméra -> angle robot. Un doigt tendu est lu entre 5° et 15° à cause du bruit :
    // on soustrait ce « repos » pour que la main puisse s'ouvrir complètement.
    var REST_DEFAULT = { mcp: 8, pip: 10, dip: 14 };
    var REST = { mcp: 8, pip: 10, dip: 14 };    // lecture d'un doigt tendu
    var FULL = { mcp: 85, pip: 100, dip: 66 };   // lecture d'un doigt fermé
    var OUT = { mcp: 92, pip: 105, dip: 78 };    // débattement maximal du robot
    var THUMB_END_YAW = 324;   // arrivée de l'opposition : vers le haut et la gauche (-36°), bout du pouce à la base du majeur
    var THUMB_FOLD_D = 0.38, THUMB_OPEN_D_DEFAULT = 0.8; // distance bout du pouce - base de l'index, en longueurs de paume
    var thumbOpenD = THUMB_OPEN_D_DEFAULT;
    var autoCal = { done: false, n: 0, mcp: 0, pip: 0, dip: 0, d: 0, dn: 0 };
    var lastRaw = null, calibAcc = null;
    var DEBUG = /orcadebug/.test(location.search + location.hash);

    function remap(v, lo, hi, out) { return out * clamp((v - lo) / (hi - lo), 0, 1); }
    function mean(a) { var s = 0; a.forEach(function (v) { s += v; }); return s / a.length; }

    function anglesFromWorld(p, prev) {
        var out = cloneState(prev), wrist = p[0];
        // Plan de la paume : normale = (index - poignet) x (auriculaire - poignet)
        var n = unit(cross(sub(p[5], wrist), sub(p[17], wrist)));
        function proj(v) { return sub(v, scale(n, dot(v, n))); }
        var knuckles = unit(sub(p[17], p[5]));
        function rem(v) { return sub(v, scale(knuckles, dot(v, knuckles))); }
        var raw = { mcp: [], pip: [], dip: [] };

        FINGER_KEYS.forEach(function (k) {
            var id = FINGER_IDS[k], f = out.fingers[k];
            // flexion mesurée perpendiculairement à la ligne des articulations : l'éventail des doigts n'est pas compté
            var m = flexion(rem(sub(p[id[0]], wrist)), rem(sub(p[id[1]], p[id[0]])));
            var pi = flexion(rem(sub(p[id[1]], p[id[0]])), rem(sub(p[id[2]], p[id[1]])));
            var d = flexion(rem(sub(p[id[2]], p[id[1]])), rem(sub(p[id[3]], p[id[2]])));
            raw.mcp.push(m); raw.pip.push(pi); raw.dip.push(d);
            f.mcp = remap(m, REST.mcp, FULL.mcp, OUT.mcp);
            f.pip = remap(pi, REST.pip, FULL.pip, OUT.pip);
            f.dip = remap(d, REST.dip, FULL.dip, OUT.dip);
            // le bout du doigt suit la phalange du milieu (pas de dernière phalange pliée seule)
            f.dip = Math.min(f.dip, f.pip * 0.9 + 14);

            // Écartement latéral dans le plan de la paume
            var a = proj(sub(p[id[0]], wrist)), b = proj(sub(p[id[1]], p[id[0]]));
            if (norm(b) > 0.45 * (norm(sub(p[id[1]], p[id[0]])) || 1)) {
                var ang = Math.atan2(dot(n, cross(a, b)), dot(a, b)) / DEG;
                f.abd = Math.abs(ang) < 2 ? 0 : clamp(ang, -20, 20);
            }
        });

        // Pouce : écartement dans le plan de la paume, rabattement hors du plan, deux flexions
        var thumbBone = sub(p[2], p[1]);
        var ref = proj(sub(p[5], wrist)), tIn = proj(thumbBone);
        var spread = -Math.atan2(dot(n, cross(ref, tIn)), dot(ref, tIn)) / DEG; // positif = loin de l'index
        var lift = Math.asin(clamp(Math.abs(dot(unit(thumbBone), n)), 0, 1)) / DEG;
        var tm = flexion(sub(p[2], p[1]), sub(p[3], p[2]));
        var ti = flexion(sub(p[3], p[2]), sub(p[4], p[3]));
        // Le pouce se lit avec la distance entre son bout et la base de l'index (en longueurs de paume) :
        // loin = déplié, près de la paume = plié. Pas de signe d'angle à deviner.
        var D = norm(sub(p[4], p[5])) / (norm(sub(p[9], wrist)) || 1);
        var kn = sub(p[17], p[5]);
        var across = dot(proj(sub(p[4], p[5])), unit(kn)) / (norm(kn) || 1);   // 0 = au niveau de l'index, 1 = vers l'auriculaire
        var tOpen = clamp((D - THUMB_FOLD_D) / (thumbOpenD - THUMB_FOLD_D), 0, 1);
        tOpen = Math.min(tOpen, 1 - clamp((across - 0.15) / 0.5, 0, 1));          // pouce qui traverse la paume = plié
        var f = 1 - tOpen;                       // 0 = déplié, 1 = plié
        // Deux mouvements indépendants : le pivot (un peu haut / un peu bas) et l'opposition (jusqu'au majeur)
        out.thumb.base = lerp(120, 140, clamp(Math.abs(spread) / 45, 0, 1));   // plus près de l'index = pivot un peu plus haut
        out.thumb.opp = 100 * f;
        out.thumb.mcp = 0;
        out.thumb.ip = 0;
        raw.thumb = { spread: spread, lift: lift, mcp: tm, ip: ti, D: D, across: across };
        lastRaw = raw;
        return out;
    }

    // Zone morte de 3° puis lissage : les micro-tremblements ne bougent pas la main
    function filterState(target, prev) {
        function f(t, p) {
            if (t === 0 && p < DEADZONE) { return 0; }
            if (Math.abs(t - p) < DEADZONE) { return p; }
            return p + (t - p) * 0.55;
        }
        var out = cloneState(prev);
        FINGER_KEYS.forEach(function (k) {
            ['mcp', 'pip', 'dip', 'abd'].forEach(function (a) {
                out.fingers[k][a] = f(target.fingers[k][a], prev.fingers[k][a]);
            });
        });
        ['base', 'mcp', 'ip', 'opp'].forEach(function (a) { out.thumb[a] = f(target.thumb[a], prev.thumb[a]); });
        return out;
    }

    function stepToward(display, target, rate) {
        FINGER_KEYS.forEach(function (k) {
            ['mcp', 'pip', 'dip', 'abd'].forEach(function (a) {
                display.fingers[k][a] = lerp(display.fingers[k][a], target.fingers[k][a], rate);
            });
        });
        ['base', 'mcp', 'ip', 'opp'].forEach(function (a) { display.thumb[a] = lerp(display.thumb[a], target.thumb[a], rate); });
    }

    /* ---------- Limites mécaniques : les pièces ne peuvent pas se traverser ---------- */
    var PALM_Z = 1.85; // hauteur minimale du centre d'un doigt au-dessus de la paume
    var PALM_BOTTOM = -0.8;
    var thumbMode = 'free';   // 'free' | 'inside' (pouce arrivé avant les doigts) | 'top' (doigts arrivés avant le pouce)

    // Le doigt, vu de profil, touche-t-il la paume (ou le pouce replié dessus) ?
    function fingerHits(f, d, zMin) {
        var y = d.y, z = 0, cum = 0, angs = [f.mcp, f.pip, f.dip], i, s;
        for (i = 0; i < 3; i++) {
            cum += angs[i] * DEG;
            var dy = Math.cos(cum) * d.L[i], dz = Math.sin(cum) * d.L[i];
            for (s = 1; s <= 4; s++) {
                var py = y + dy * s / 4, pz = z + dz * s / 4;
                if (py < d.y - 0.5 && py > PALM_BOTTOM && pz < zMin) { return true; }
            }
            y += dy; z += dz;
        }
        return false;
    }

    function limitFinger(f, d, zMin) {
        for (var guard = 0; guard < 80 && fingerHits(f, d, zMin); guard++) {
            if (f.dip > 0) { f.dip = Math.max(0, f.dip - 1.5); }
            else if (f.pip > 0) { f.pip = Math.max(0, f.pip - 1.5); }
            else if (f.mcp > 0) { f.mcp = Math.max(0, f.mcp - 1.5); }
            else { break; }
        }
    }

    /* ---------- Collision exacte pouce / doigts (segments épais) ---------- */
    function a3sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function a3dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function a3add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
    function mRx(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }
    function mRz(a) { var c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }
    function mMul(A, B) {
        var R = [], i, j;
        for (i = 0; i < 3; i++) { for (j = 0; j < 3; j++) { R.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); } }
        return R;
    }
    function mVec(A, v) { return [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]]; }

    // Angles du pouce pour un état donné (tp = 0 : arche libre ; 1 : arche haute posée sur le dos des doigts)
    function thumbAngles(t, tp) {
        var op = clamp(t.opp / 100, 0, 1), e = op * op * (3 - 2 * op), arc = Math.sin(Math.PI * op);
        return {
            yaw: t.base + (144 - t.base) * e,                               // même arrivée quel que soit le pivot
            flip: lerp(150, 109, tp) * e,
            mcp: lerp(16, 11, tp) * e + lerp(30, 3, tp) * arc + t.mcp,
            ip: lerp(40, 57, tp) * e + lerp(45, 12, tp) * arc + t.ip
        };
    }
    function thumbPoly(t, tp) {
        var a = thumbAngles(t, tp);
        var R = mMul(mRz(-a.yaw * DEG), mRx(a.flip * DEG));
        var p0 = [4.9, -0.8, 1.9], p1 = a3add(p0, mVec(R, [0, 1.0, 0]));
        var R1 = mMul(R, mRx(a.mcp * DEG)), p2 = a3add(p1, mVec(R1, [0, 3.0, 0]));
        var R2 = mMul(R1, mRx(a.ip * DEG)), p3 = a3add(p2, mVec(R2, [0, 2.8, 0]));
        return [p0, p1, p2, p3];
    }
    function fingerPoly(f, d) {
        var pts = [[d.x, d.y, 0]], y = 0, z = 0, cum = 0, angs = [f.mcp, f.pip, f.dip], i, ab = f.abd * DEG;
        for (i = 0; i < 3; i++) {
            cum += angs[i] * DEG; y += Math.cos(cum) * d.L[i]; z += Math.sin(cum) * d.L[i];
            pts.push([d.x - y * Math.sin(ab), d.y + y * Math.cos(ab), z]);
        }
        return pts;
    }
    function segSegDist(p1, q1, p2, q2) {
        var d1 = a3sub(q1, p1), d2 = a3sub(q2, p2), r = a3sub(p1, p2);
        var a = a3dot(d1, d1), e = a3dot(d2, d2), f = a3dot(d2, r), s, t, EPS = 1e-9;
        if (a <= EPS && e <= EPS) { s = 0; t = 0; }
        else if (a <= EPS) { s = 0; t = clamp(f / e, 0, 1); }
        else {
            var c = a3dot(d1, r);
            if (e <= EPS) { t = 0; s = clamp(-c / a, 0, 1); }
            else {
                var b = a3dot(d1, d2), den = a * e - b * b;
                s = den > EPS ? clamp((b * f - c * e) / den, 0, 1) : 0;
                t = (b * s + f) / e;
                if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); }
                else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
            }
        }
        var c1 = [p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s];
        var c2 = [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t];
        var dd = a3sub(c1, c2);
        return Math.sqrt(a3dot(dd, dd));
    }
    var THUMB_R = 1.0;
    // distance libre entre le pouce et un doigt (négative = ils se traversent)
    function clearance(tpts, fpts, rF) {
        var m = 1e9, i, j;
        for (i = 0; i < 3; i++) { for (j = 0; j < 3; j++) { m = Math.min(m, segSegDist(tpts[i], tpts[i + 1], fpts[j], fpts[j + 1])); } }
        return m - (THUMB_R + rF);
    }
    // pouce posé sur les doigts : l'arche monte juste assez pour passer au-dessus, sinon le pouce s'arrête
    function solveThumbAbove(o) {
        var t = o.thumb, polys = FINGER_KEYS.map(function (k) { return { p: fingerPoly(o.fingers[k], FINGER_3D[k]), r: FINGER_3D[k].w / 2 }; });
        function clr(op, tp) {
            var tt = { base: t.base, opp: op, mcp: t.mcp, ip: t.ip }, tp3 = thumbPoly(tt, tp), m = 1e9;
            polys.forEach(function (q) { m = Math.min(m, clearance(tp3, q.p, q.r)); });
            return m;
        }
        var op0 = t.opp, i, lo, hi, mid;
        t.top = 0;
        if (clr(op0, 0) >= 0) { return; }
        if (clr(op0, 1) >= 0) {
            lo = 0; hi = 1;
            for (i = 0; i < 9; i++) { mid = (lo + hi) / 2; if (clr(op0, mid) >= 0) { hi = mid; } else { lo = mid; } }
            t.top = hi; return;
        }
        t.top = 1; lo = 0; hi = op0;                              // même arche haute : le pouce s'arrête avant de traverser
        for (i = 0; i < 9; i++) { mid = (lo + hi) / 2; if (clr(mid, 1) >= 0) { lo = mid; } else { hi = mid; } }
        t.opp = lo;
    }

    function constrain(s) {
        var o = cloneState(s), order = ['pinky', 'ring', 'middle', 'index'], i, it;

        // 1. Doigts voisins : ils peuvent s'écarter mais pas se croiser
        order.forEach(function (k) { o.fingers[k].abd = clamp(o.fingers[k].abd, -20, 20); });
        for (it = 0; it < 3; it++) {
            for (i = 0; i < 3; i++) {
                var A = o.fingers[order[i]], B = o.fingers[order[i + 1]];
                var over = B.abd - A.abd - 1; // A est à gauche de B : ils se rapprochent si B - A > 0
                if (over > 0) { A.abd += over / 2; B.abd -= over / 2; }
            }
        }

        // 2. Pouce : pivot limité (un peu haut, un peu bas) ; opposition de 0 à 100
        var t = o.thumb;
        t.base = clamp(t.base, 118, 148);
        t.opp = clamp(t.opp, 0, 100);

        // 3. Pouce et doigts ne se traversent pas : le premier arrivé garde sa place
        var fc = (o.fingers.index.pip + o.fingers.middle.pip + o.fingers.ring.pip + o.fingers.pinky.pip) / 4 / OUT.pip;
        var op = t.opp / 100;
        if (thumbMode === 'free') {
            if (fc > 0.5 && op < 0.4) { thumbMode = 'top'; }          // doigts fermés d'abord, le pouce se posera dessus
            else if (op > 0.5 && fc < 0.4) { thumbMode = 'inside'; }  // pouce replié d'abord, les doigts se poseront dessus
            else if (fc > 0.5 && op > 0.5) { thumbMode = 'top'; }     // en même temps : le pouce passe au-dessus
        } else if (thumbMode === 'inside' && op < 0.2) { thumbMode = 'free'; }
        else if (thumbMode === 'top' && fc < 0.2) { thumbMode = 'free'; }

        t.top = 0;
        if (thumbMode === 'inside') {
            // pouce arrivé le premier : les doigts se posent dessus et s'arrêtent sur lui (hauteur du pouce sous chaque doigt)
            var sIn = clamp((op - 0.4) / 0.5, 0, 1);
            sIn = sIn * sIn * (3 - 2 * sIn);
            var zThumb = { index: 3.9, middle: 3.4, ring: 2.6, pinky: PALM_Z };
            FINGER_KEYS.forEach(function (k) {
                limitFinger(o.fingers[k], FINGER_3D[k], PALM_Z + (zThumb[k] - PALM_Z) * sIn);
            });
        } else {
            // doigts arrivés les premiers (ou rien ne bloque) : les doigts s'arrêtent sur la paume, le pouce passe au-dessus
            FINGER_KEYS.forEach(function (k) { limitFinger(o.fingers[k], FINGER_3D[k], PALM_Z); });
            solveThumbAbove(o);
        }
        return o;
    }

    /* ---------- Repères tracés sur la caméra ---------- */
    var CONNECTIONS = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
        [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];

    function drawLandmarks(ctx, lm, w, h) {
        ctx.clearRect(0, 0, w, h);
        if (!lm) { return; }
        var r = Math.max(3, w / 160);
        ctx.lineWidth = Math.max(2, w / 300);
        ctx.strokeStyle = '#a5d8ff';
        ctx.beginPath();
        CONNECTIONS.forEach(function (c) {
            ctx.moveTo(lm[c[0]].x * w, lm[c[0]].y * h);
            ctx.lineTo(lm[c[1]].x * w, lm[c[1]].y * h);
        });
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        lm.forEach(function (pt) {
            ctx.beginPath();
            ctx.arc(pt.x * w, pt.y * h, r, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    /* ---------- Main ORCA en 3D (Three.js, chargé à l'ouverture) ---------- */
    var THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

    var FINGER_3D = {
        pinky:  { x: -3.0, y: 3.7, w: 1.5,  L: [3.1, 2.0, 1.9] },
        ring:   { x: -1.0, y: 4.2, w: 1.65, L: [3.9, 2.6, 2.3] },
        middle: { x: 1.0,  y: 4.3, w: 1.75, L: [4.3, 2.8, 2.4] },
        index:  { x: 3.0,  y: 4.1, w: 1.7,  L: [3.9, 2.5, 2.2] }
    };
    var VIEWS = {
        face:   { yaw: -0.35, pitch: 0.12 },
        cote:   { yaw: 1.35,  pitch: 0.08 },
        dos:    { yaw: Math.PI - 0.35, pitch: 0.12 },
        dessus: { yaw: -0.2,  pitch: 1.1 }
    };

    function createHand3D(THREE, container) {
        var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        var canvas = renderer.domElement;
        canvas.className = 'orca-hand3d';
        container.appendChild(canvas);

        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 300);
        scene.add(new THREE.HemisphereLight(0xdfeaff, 0x1b2535, 0.7));
        var key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(14, 22, 30); scene.add(key);
        var rim = new THREE.DirectionalLight(0x8fc7ff, 1.0); rim.position.set(-22, 6, -24); scene.add(rim);

        // Petit « studio » pour les reflets sur le plastique
        try {
            var envScene = new THREE.Scene();
            var sky = new THREE.SphereGeometry(60, 32, 16), cols = [], pos = sky.attributes.position, c = new THREE.Color();
            for (var vi = 0; vi < pos.count; vi++) {
                var yy = pos.getY(vi) / 60;
                c.setRGB(0.16 + 0.42 * (yy + 1) / 2, 0.17 + 0.45 * (yy + 1) / 2, 0.2 + 0.5 * (yy + 1) / 2);
                cols.push(c.r, c.g, c.b);
            }
            sky.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
            envScene.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
            [[25, 30, 35, 18, 10], [-35, 12, 25, 8, 16], [0, 45, -10, 24, 8]].forEach(function (b) {
                var m = new THREE.Mesh(new THREE.PlaneGeometry(b[3], b[4]), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5), side: THREE.DoubleSide }));
                m.position.set(b[0], b[1], b[2]); m.lookAt(0, 0, 0); envScene.add(m);
            });
            var pmrem = new THREE.PMREMGenerator(renderer);
            scene.environment = pmrem.fromScene(envScene, 0.03).texture;
            pmrem.dispose();
        } catch (e) { /* sans reflets, le rendu reste correct */ }

        var plastic = new THREE.MeshPhysicalMaterial({ color: 0xf0f3f7, roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.9 });
        var palmMat = new THREE.MeshPhysicalMaterial({ color: 0xe3e8ee, roughness: 0.48, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.35, envMapIntensity: 0.8 });
        var dark = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.5, metalness: 0.25, envMapIntensity: 0.7 });
        var metal = new THREE.MeshStandardMaterial({ color: 0x9aa4b0, roughness: 0.3, metalness: 0.85 });

        var rig = new THREE.Group();          // pivot de rotation de la vue
        scene.add(rig);

        // Paume courte, comme sur la vraie main : large aux articulations, coupée sous le pouce
        var sh = new THREE.Shape();
        sh.moveTo(-2.8, -0.8);
        sh.lineTo(2.4, -0.8);
        sh.lineTo(4.1, 1.9);
        sh.lineTo(4.1, 3.3);
        sh.quadraticCurveTo(4.1, 4.3, 3.1, 4.3);
        sh.lineTo(-3.1, 4.3);
        sh.quadraticCurveTo(-4.1, 4.3, -4.1, 3.3);
        sh.lineTo(-4.1, 2.2);
        sh.lineTo(-3.4, -0.3);
        sh.quadraticCurveTo(-3.2, -0.8, -2.8, -0.8);
        var palmGeo = new THREE.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 4, curveSegments: 14 });
        palmGeo.translate(0, 0, -0.7);
        rig.add(new THREE.Mesh(palmGeo, palmMat));

        // Connecteur à broches colorées, puis boîtier des servomoteurs
        var header = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.0, 1.6), dark);
        header.position.set(0, -1.35, 0.3);
        rig.add(header);
        var pinCols = [0xe74c3c, 0xf1c40f, 0x2ecc71, 0x3498db, 0xffffff, 0xe67e22, 0x9b59b6];
        for (var pi = 0; pi < 15; pi++) {
            var pin = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.5, 0.2),
                new THREE.MeshStandardMaterial({ color: pinCols[pi % pinCols.length], roughness: 0.5 }));
            pin.position.set(-2.8 + pi * 0.4, -1.35, 1.15);
            rig.add(pin);
        }
        var cv = document.createElement('canvas'); cv.width = 256; cv.height = 300;
        var cx = cv.getContext('2d');
        cx.fillStyle = '#181b21'; cx.fillRect(0, 0, 256, 300);
        cx.fillStyle = '#f4f6f8'; cx.textAlign = 'center';
        cx.font = '700 86px Inter, Arial, sans-serif';
        cx.fillText('orca', 128, 130); cx.fillText('hand', 128, 232);
        var tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
        var faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
        var box = new THREE.Mesh(new THREE.BoxGeometry(7.4, 8, 4.6), [dark, dark, dark, dark, faceMat, dark]);
        box.position.set(0, -5.9, -0.6);
        rig.add(box);
        var lid = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.35, 4.7), new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: 0.5, metalness: 0.2 }));
        lid.position.set(0, -2.7, -0.6);
        rig.add(lid);

        function addJoint(g, width) {
            // anneau noir de la largeur du doigt : le doigt alterne blanc, noir, blanc, noir, blanc
            var r = width / 2 * 1.05, hh = 0.5, rd = 0.18, pts = [];
            pts.push(new THREE.Vector2(0, -hh));
            pts.push(new THREE.Vector2(r - rd, -hh));
            for (var k = 1; k <= 4; k++) {
                var ang = -Math.PI / 2 + (k / 4) * Math.PI / 2;
                pts.push(new THREE.Vector2(r - rd + rd * Math.cos(ang) , -hh + rd + rd * Math.sin(ang)));
            }
            pts.push(new THREE.Vector2(r, hh - rd));
            for (var k2 = 1; k2 <= 4; k2++) {
                var ang2 = (k2 / 4) * Math.PI / 2;
                pts.push(new THREE.Vector2(r - rd + rd * Math.cos(ang2), hh - rd + rd * Math.sin(ang2)));
            }
            pts.push(new THREE.Vector2(0, hh));
            var ring = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), dark);
            ring.scale.z = 0.8;                                  // même épaisseur que les phalanges
            g.add(ring);
            [-1, 1].forEach(function (s) {                       // petites vis sur l'axe de l'articulation
                var sc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14), metal);
                sc.rotation.z = Math.PI / 2;
                sc.position.x = s * (r - 0.02);
                g.add(sc);
            });
        }
        function addSegment(g, width, len) {
            var rad = width / 2;
            var cap = new THREE.Mesh(new THREE.CapsuleGeometry(rad, Math.max(len - width, 0.2), 6, 14), plastic);
            cap.scale.z = 0.8;
            cap.position.y = len / 2;
            g.add(cap);
        }
        function makeChain(base, width, L) {
            var groups = [];
            var parent = new THREE.Group(); base.add(parent); groups.push(parent);
            addJoint(parent, width);
            for (var i = 0; i < 3; i++) {
                var wi = width * (1 - 0.07 * i);
                addSegment(parent, wi, L[i]);
                if (i < 2) {
                    var g = new THREE.Group(); g.position.y = L[i];
                    parent.add(g); addJoint(g, wi);
                    groups.push(g); parent = g;
                }
            }
            return groups;
        }

        // Doigts
        var fingers = {};
        FINGER_KEYS.forEach(function (k) {
            var d = FINGER_3D[k];
            var base = new THREE.Group(); base.position.set(d.x, d.y, 0);
            rig.add(base);
            fingers[k] = { base: base, j: makeChain(base, d.w, d.L) };
        });

        // Pouce : gros socle noir incliné en bas à droite, petit bras noir, puis 2 phalanges blanches
        var mount = new THREE.Group();
        mount.position.set(3.3, -0.3, 1.1); mount.rotation.z = -0.5;
        rig.add(mount);
        mount.add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.1, 2.6), dark));
        [[-0.9, 0.9], [0.9, 0.9], [0.9, -0.9]].forEach(function (q) {
            var sc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 14), metal);
            sc.rotation.x = Math.PI / 2; sc.position.set(q[0], q[1], 1.34);
            mount.add(sc);
        });
        // Le pouce est fixé sur la face extérieure (à droite) du socle noir, un peu plus bas
        var thumbRoot = new THREE.Group(); thumbRoot.position.set(4.9, -0.8, 1.9);
        thumbRoot.rotation.order = 'ZXY';
        rig.add(thumbRoot);
        var pivotCap = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.3, 24), dark);
        pivotCap.rotation.z = Math.PI / 2; pivotCap.position.set(4.55, -0.8, 1.9); rig.add(pivotCap);   // axe horizontal, fixe contre la face du socle
        var pivotScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 14), metal);
        pivotScrew.rotation.z = Math.PI / 2; pivotScrew.position.set(5.05, -0.8, 1.9); rig.add(pivotScrew);
        var arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 1.5), dark);
        arm.position.y = 0.6; thumbRoot.add(arm);
        var gM = new THREE.Group(); gM.position.y = 1.0; thumbRoot.add(gM);
        addJoint(gM, 2.2); addSegment(gM, 2.2, 3.0);                       // phalange proximale
        var gI = new THREE.Group(); gI.position.y = 3.0; gM.add(gI);
        addJoint(gI, 2.1); addSegment(gI, 2.1, 2.8);                       // phalange distale
        var thumbJ = [null, gM, gI];

        // Cadrage
        var pivot = new THREE.Vector3(1.4, 1.2, 0);
        rig.position.set(-pivot.x, -pivot.y, -pivot.z);
        var holder = new THREE.Group(); scene.add(holder); holder.add(rig);

        var yaw = VIEWS.face.yaw, pitch = VIEWS.face.pitch;
        var tYaw = yaw, tPitch = pitch;
        var width = 1, height = 1;

        function resize() {
            width = Math.max(container.clientWidth, 1);
            height = Math.max(container.clientHeight, 1);
            renderer.setSize(width, height, false);
            camera.aspect = width / height;
            var tan = Math.tan(camera.fov * Math.PI / 360);
            var dV = (camera.aspect < 1.3 ? 17 : 14.5) / tan;
            var dH = 12.5 / (tan * camera.aspect);
            camera.position.set(0, 0, Math.max(dV, dH));
            camera.lookAt(0, 0, 0);
            camera.updateProjectionMatrix();
        }
        if ('ResizeObserver' in window) { new ResizeObserver(resize).observe(container); }
        window.addEventListener('resize', resize);
        resize();

        // Rotation à la souris ou au doigt
        var drag = null;
        canvas.addEventListener('pointerdown', function (e) {
            drag = { x: e.clientX, y: e.clientY };
            canvas.setPointerCapture(e.pointerId);
            canvas.classList.add('is-grab');
        });
        canvas.addEventListener('pointermove', function (e) {
            if (!drag) { return; }
            tYaw += (e.clientX - drag.x) * 0.012;
            if (e.pointerType !== 'touch') { tPitch = clamp(tPitch + (e.clientY - drag.y) * 0.012, -1.4, 1.4); }
            drag.x = e.clientX; drag.y = e.clientY;
        });
        function endDrag() { drag = null; canvas.classList.remove('is-grab'); }
        canvas.addEventListener('pointerup', endDrag);
        canvas.addEventListener('pointercancel', endDrag);
        canvas.addEventListener('dblclick', function () { setView('face'); });

        function setView(name) {
            var v = VIEWS[name]; if (!v) { return; }
            var turn = Math.round((tYaw - v.yaw) / (2 * Math.PI));
            tYaw = v.yaw + turn * 2 * Math.PI;
            tPitch = v.pitch;
        }

        function update(s) {
            FINGER_KEYS.forEach(function (k) {
                var st = s.fingers[k], f = fingers[k];
                f.base.rotation.z = st.abd * DEG;
                f.j[0].rotation.x = st.mcp * DEG;
                f.j[1].rotation.x = st.pip * DEG;
                f.j[2].rotation.x = st.dip * DEG;
            });
            // Le pivot (base) règle le départ. L'opposition (opp) courbe le pouce : droit au départ, il s'enroule
            // dans un plan perpendiculaire à la paume, passe au-dessus du cube noir et finit en arc vers le majeur.
            var t = s.thumb, ang = thumbAngles(t, clamp(t.top || 0, 0, 1));          // mêmes angles que le calcul de collision
            thumbRoot.rotation.set(ang.flip * DEG, 0, -ang.yaw * DEG);
            thumbJ[1].rotation.set(ang.mcp * DEG, 0, 0);
            thumbJ[2].rotation.set(ang.ip * DEG, 0, 0);
        }

        function render() {
            yaw += (tYaw - yaw) * 0.2;
            pitch += (tPitch - pitch) * 0.2;
            holder.rotation.set(pitch, yaw, 0, 'XYZ');
            renderer.render(scene, camera);
        }

        return { update: update, render: render, setView: setView, resize: resize };
    }

    /* ---------- Interface ---------- */
    var ui = {};
    var hand, display, target, filtered, hand3d = null, hand3dState = 'idle';
    var mode = 'idle'; // idle | loading | camera | demo
    var stream = null, landmarker = null, landmarkerPromise = null;
    var rafId = null, lastVideoTime = -1, demoTimer = null, handSeen = false;
    var lastFocus = null;

    function setStatus(text, kind) {
        ui.status.textContent = text;
        ui.status.setAttribute('data-kind', kind || '');
    }

    function buildUI() {
        // Petite main flottante, visible seulement près de la vidéo
        ui.fab = html('button', 'orca-fab', '', document.body);
        ui.fab.type = 'button';
        ui.fab.setAttribute('aria-label', 'Essayer la main ORCA avec votre caméra');
        html('span', 'orca-fab-img', '', ui.fab).style.backgroundImage = 'url(' + ICON_URL + ')';
        ui.fabBubble = html('span', 'orca-fab-bubble', 'Testez avec votre caméra !', ui.fab);

        // Fenêtre du bonus
        ui.overlay = html('div', 'orca-overlay', '', document.body);
        ui.overlay.setAttribute('aria-hidden', 'true');
        ui.panel = html('div', 'orca-panel', '', ui.overlay);
        ui.panel.setAttribute('role', 'dialog');
        ui.panel.setAttribute('aria-modal', 'true');
        ui.panel.setAttribute('aria-labelledby', 'orca-title');

        ui.close = html('button', 'orca-close', '×', ui.panel);
        ui.close.type = 'button';
        ui.close.setAttribute('aria-label', 'Fermer');

        var title = html('h2', 'orca-title', 'À vous de piloter la main ORCA', ui.panel);
        title.id = 'orca-title';
        html('p', 'orca-lead', 'Votre main contrôle une simulation de la main robotique du projet. Vous pouvez la faire tourner pour la voir sous tous les angles.', ui.panel);

        var stage = html('div', 'orca-stage', '', ui.panel);

        // Colonne gauche : introduction puis caméra
        ui.left = html('div', 'orca-pane orca-cam', '', stage);
        ui.intro = html('div', 'orca-intro', '', ui.left);
        var steps = html('ol', 'orca-steps', '', ui.intro);
        html('li', '', 'Autorisez la caméra quand le navigateur vous le demande.', steps);
        html('li', '', 'Montrez votre main ouverte, pouce écarté, paume vers la caméra : le robot se cale tout seul.', steps);
        html('li', '', 'Ouvrez, fermez, écartez les doigts et regardez la main robotique suivre.', steps);
        html('p', 'orca-privacy', 'L\'image est traitée dans votre navigateur. Elle n\'est ni envoyée ni enregistrée.', ui.intro);
        var actions = html('div', 'orca-actions', '', ui.intro);
        ui.startBtn = html('button', 'orca-btn orca-btn-primary', 'Activer la caméra', actions);
        ui.startBtn.type = 'button';
        ui.demoBtn = html('button', 'orca-btn', 'Voir la démo sans caméra', actions);
        ui.demoBtn.type = 'button';

        ui.video = html('video', 'orca-video', '', ui.left);
        ui.video.setAttribute('playsinline', '');
        ui.video.muted = true;
        ui.canvas = html('canvas', 'orca-canvas', '', ui.left);
        ui.ctx = ui.canvas.getContext('2d');
        ui.debug = html('pre', 'orca-debug', '', ui.left);
        ui.debug.hidden = true;
        ui.demoNote = html('div', 'orca-demo-note', '', ui.left);
        ui.demoPose = html('p', 'orca-demo-pose', '', ui.demoNote);
        ui.demoText = html('p', 'orca-demo-text', '', ui.demoNote);

        // Colonne droite : la main
        ui.right = html('div', 'orca-pane orca-hand-box', '', stage);
        var bigSvg = svgEl('svg', { 'class': 'orca-hand-svg' }, ui.right);
        hand = buildHand(bigSvg);
        ui.views = html('div', 'orca-views', '', ui.right);
        [['face', 'Face'], ['cote', 'Côté'], ['dos', 'Dos'], ['dessus', 'Dessus']].forEach(function (v) {
            var b = html('button', 'orca-view-btn', v[1], ui.views);
            b.type = 'button';
            b.addEventListener('click', function () { if (hand3d) { hand3d.setView(v[0]); } });
        });
        ui.hint = html('p', 'orca-hint', 'Glissez sur la main pour la faire tourner', ui.right);

        // Pied : état et arrêt
        var foot = html('div', 'orca-foot', '', ui.panel);
        ui.status = html('p', 'orca-status', '', foot);
        ui.status.setAttribute('aria-live', 'polite');
        ui.calibBtn = html('button', 'orca-btn', 'Calibrer main ouverte', foot);
        ui.calibBtn.type = 'button';
        ui.calibBtn.hidden = true;
        ui.calibBtn.title = 'Ouvrez votre main à plat, pouce écarté, face à la caméra, puis cliquez : doigts tendus et pouce écarté = main robotique ouverte.';
        ui.stopBtn = html('button', 'orca-btn orca-stop', 'Arrêter', foot);
        ui.stopBtn.type = 'button';
        html('p', 'orca-note', 'Comme sur le robot : 21 repères par main, angles calculés avec le produit scalaire, zone morte de 3° contre les tremblements. Ici, la main est une simulation 3D simplifiée avec des limites mécaniques.', ui.panel);

        display = makeState(POSES.open);
        target = makeState(POSES.open);
        filtered = makeState(POSES.open);
        hand.update(display);
    }

    /* ---------- Ouverture / fermeture ---------- */
    function openPanel() {
        lastFocus = document.activeElement;
        ui.overlay.classList.add('is-open');
        ui.overlay.setAttribute('aria-hidden', 'false');
        document.body.classList.add('orca-lock');
        ui.fab.classList.remove('is-visible');
        resetPanel();
        ui.close.focus();
        startRender();
        load3D();
    }

    function load3D() {
        if (hand3dState !== 'idle') { return; }
        hand3dState = 'loading';
        import(THREE_URL).then(function (THREE) {
            hand3d = createHand3D(THREE, ui.right);
            ui.right.classList.add('is-3d');
            hand3d.resize();
            hand3dState = 'ready';
        }).catch(function () {
            hand3d = null;
            hand3dState = 'failed'; // on garde la main 2D
        });
    }

    function closePanel() {
        stopAll();
        ui.overlay.classList.remove('is-open');
        ui.overlay.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('orca-lock');
        if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
        updateFabVisibility();
    }

    function resetPanel() {
        mode = 'idle';
        ui.left.classList.remove('is-live');
        ui.intro.hidden = false;
        ui.demoPose.textContent = '';
        ui.demoText.textContent = '';
        ui.stopBtn.hidden = true;
        ui.calibBtn.hidden = true;
        ui.debug.hidden = true;
        thumbMode = 'free';
        calibAcc = null;
        autoCal = { done: false, n: 0, mcp: 0, pip: 0, dip: 0, d: 0, dn: 0 };
        thumbOpenD = THUMB_OPEN_D_DEFAULT;
        REST.mcp = REST_DEFAULT.mcp; REST.pip = REST_DEFAULT.pip; REST.dip = REST_DEFAULT.dip;
        target = makeState(POSES.open);
        filtered = makeState(POSES.open);
        setStatus('Prêt. Choisissez la caméra ou la démo.', '');
    }

    function stopAll() {
        if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        if (stream) {
            stream.getTracks().forEach(function (t) { t.stop(); });
            stream = null;
        }
        ui.video.srcObject = null;
        if (ui.ctx) { ui.ctx.clearRect(0, 0, ui.canvas.width, ui.canvas.height); }
        mode = 'idle';
    }

    /* ---------- Boucle principale ---------- */
    function startRender() {
        if (rafId) { return; }
        function tick() {
            rafId = requestAnimationFrame(tick);
            if (mode === 'camera') { detect(); }
            stepToward(display, target, mode === 'demo' ? 0.1 : 0.35);
            var shown = constrain(display);
            hand.update(shown);
            if (hand3d) { hand3d.update(shown); hand3d.render(); }
        }
        rafId = requestAnimationFrame(tick);
    }

    function detect() {
        var v = ui.video;
        if (!landmarker || v.readyState < 2 || v.currentTime === lastVideoTime) { return; }
        lastVideoTime = v.currentTime;
        var res;
        try { res = landmarker.detectForVideo(v, performance.now()); } catch (e) { return; }
        if (ui.canvas.width !== v.videoWidth) {
            ui.canvas.width = v.videoWidth;
            ui.canvas.height = v.videoHeight;
        }
        if (res.landmarks && res.landmarks.length && res.worldLandmarks && res.worldLandmarks.length) {
            drawLandmarks(ui.ctx, res.landmarks[0], ui.canvas.width, ui.canvas.height);
            var raw = anglesFromWorld(res.worldLandmarks[0], filtered);
            if (calibAcc) { accumulateCalibration(); } else { maybeAutoCalibrate(); }
            if (DEBUG) { showDebug(); }
            filtered = filterState(raw, filtered);
            target = cloneState(filtered);
            if (!handSeen) { handSeen = true; setStatus('Main détectée. Bougez les doigts.', 'ok'); }
        } else {
            drawLandmarks(ui.ctx, null, ui.canvas.width, ui.canvas.height);
            if (handSeen) { handSeen = false; setStatus('Main perdue. Remettez-la face à la caméra.', 'wait'); }
        }
    }

    /* ---------- Calibrage et mesures ---------- */
    function startCalibration() {
        if (mode !== 'camera') { return; }
        if (!handSeen) { setStatus('Montrez d\'abord votre main ouverte à la caméra.', 'wait'); return; }
        calibAcc = { n: 0, mcp: 0, pip: 0, dip: 0, d: 0 };
        setStatus('Gardez la main ouverte à plat…', 'wait');
    }
    function accumulateCalibration() {
        calibAcc.n++;
        calibAcc.mcp += mean(lastRaw.mcp); calibAcc.pip += mean(lastRaw.pip); calibAcc.dip += mean(lastRaw.dip);
        calibAcc.d += lastRaw.thumb.D;
        if (calibAcc.n >= 15) {
            applyOpenCalibration(calibAcc.mcp / calibAcc.n, calibAcc.pip / calibAcc.n, calibAcc.dip / calibAcc.n, calibAcc.d / calibAcc.n);
            calibAcc = null;
            setStatus(thumbOpenD > THUMB_OPEN_D_DEFAULT - 0.001 || lastRaw.thumb.D > 0.6 ?
                'Calibré : doigts tendus et pouce écarté = main robotique ouverte, pouce déplié.' :
                'Doigts calibrés. Écartez votre pouce puis recalibrez pour caler le pouce déplié.', 'ok');
        }
    }
    function applyOpenCalibration(mcp, pip, dip, d) {
        REST.mcp = clamp(mcp + 3, 4, 30);
        REST.pip = clamp(pip + 3, 4, 30);
        REST.dip = clamp(dip + 3, 4, 35);
        if (d > 0.6) { thumbOpenD = clamp(d * 0.97, 0.6, 1.1); }  // pouce écarté = déplié
    }
    // Calibrage automatique : la première fois que la main est vue ouverte
    function maybeAutoCalibrate() {
        if (autoCal.done || calibAcc) { return; }
        var r = lastRaw;
        if (!(mean(r.pip) < 22 && mean(r.mcp) < 25)) { autoCal.n = 0; autoCal.mcp = autoCal.pip = autoCal.dip = autoCal.d = 0; return; }
        autoCal.n++;
        autoCal.mcp += mean(r.mcp); autoCal.pip += mean(r.pip); autoCal.dip += mean(r.dip); autoCal.d += r.thumb.D;
        if (autoCal.n >= 20) {
            applyOpenCalibration(autoCal.mcp / autoCal.n, autoCal.pip / autoCal.n, autoCal.dip / autoCal.n, autoCal.d / autoCal.n);
            autoCal.done = true;
            setStatus('Main ouverte détectée : calibrage automatique fait.', 'ok');
        }
    }
    function showDebug() {
        function r(a) { return a.map(function (v) { return Math.round(v); }).join(' '); }
        var t = lastRaw.thumb;
        ui.debug.textContent = 'MCP ' + r(lastRaw.mcp) + '\nPIP ' + r(lastRaw.pip) + '\nDIP ' + r(lastRaw.dip) +
            '\npouce : mode ' + thumbMode + '\nrepos ' + Math.round(REST.mcp) + ' ' + Math.round(REST.pip) + ' ' + Math.round(REST.dip) +
            '\npouce écart ' + Math.round(t.spread) + ' rabat ' + Math.round(t.lift) + ' mcp ' + Math.round(t.mcp) + ' ip ' + Math.round(t.ip) + ' D ' + t.D.toFixed(2) + ' trav ' + t.across.toFixed(2) + ' (ouvert ' + thumbOpenD.toFixed(2) + ')';
    }

    /* ---------- Caméra ---------- */
    function loadLandmarker() {
        if (landmarkerPromise) { return landmarkerPromise; }
        landmarkerPromise = import(MP_BASE + '/vision_bundle.mjs').then(function (mp) {
            return mp.FilesetResolver.forVisionTasks(MP_BASE + '/wasm').then(function (fileset) {
                function create(delegate) {
                    return mp.HandLandmarker.createFromOptions(fileset, {
                        baseOptions: { modelAssetPath: MODEL_URL, delegate: delegate },
                        runningMode: 'VIDEO',
                        numHands: 1,
                        minHandDetectionConfidence: 0.5,
                        minHandPresenceConfidence: 0.5,
                        minTrackingConfidence: 0.5
                    });
                }
                return create('GPU').catch(function () { return create('CPU'); });
            });
        });
        landmarkerPromise.catch(function () { landmarkerPromise = null; });
        return landmarkerPromise;
    }

    function startCamera() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.isSecureContext) {
            setStatus('La caméra n\'est pas disponible ici (il faut une page en https). Essayez la démo.', 'error');
            return;
        }
        mode = 'loading';
        ui.startBtn.disabled = true;
        setStatus('Chargement du suivi de main…', 'wait');

        loadLandmarker().then(function (lm) {
            landmarker = lm;
            setStatus('Autorisez la caméra dans la fenêtre du navigateur.', 'wait');
            return navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
                audio: false
            });
        }).then(function (s) {
            if (!ui.overlay.classList.contains('is-open')) {
                s.getTracks().forEach(function (t) { t.stop(); });
                return;
            }
            stream = s;
            ui.video.srcObject = s;
            return ui.video.play().then(function () {
                ui.intro.hidden = true;
                ui.left.classList.add('is-live');
                ui.stopBtn.hidden = false;
                ui.calibBtn.hidden = false;
                ui.debug.hidden = !DEBUG;
                lastVideoTime = -1;
                handSeen = false;
                mode = 'camera';
                setStatus('Montrez votre main face à la caméra.', 'wait');
            });
        }).catch(function (err) {
            mode = 'idle';
            var name = err && err.name;
            if (name === 'NotAllowedError' || name === 'SecurityError') {
                setStatus('Accès à la caméra refusé. Vous pouvez voir la démo sans caméra.', 'error');
            } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
                setStatus('Aucune caméra trouvée. Vous pouvez voir la démo sans caméra.', 'error');
            } else {
                setStatus('Le suivi n\'a pas pu démarrer. Vous pouvez voir la démo sans caméra.', 'error');
            }
        }).then(function () { ui.startBtn.disabled = false; });
    }

    /* ---------- Démo sans caméra ---------- */
    function startDemo() {
        stopAll();
        mode = 'demo';
        ui.intro.hidden = true;
        ui.left.classList.add('is-live');
        ui.stopBtn.hidden = false;
        ui.demoText.textContent = 'Mode démo : aucune caméra utilisée. Ce sont les postures testées sur le robot.';
        var i = 0;
        function next() {
            var step = DEMO_SEQUENCE[i % DEMO_SEQUENCE.length];
            target = makeState(POSES[step[0]]);
            ui.demoPose.textContent = step[1];
            setStatus('Démo : ' + step[1].toLowerCase(), 'ok');
            i++;
        }
        next();
        demoTimer = setInterval(next, 2200);
        startRender();
    }

    function stopSession() {
        stopAll();
        resetPanel();
        startRender();
    }

    /* ---------- Main flottante : visible près de la vidéo ---------- */
    var videoInView = false, bubbleDone = false;
    function updateFabVisibility() {
        var open = ui.overlay.classList.contains('is-open');
        ui.fab.classList.toggle('is-visible', videoInView && !open);
        if (videoInView && !open && !bubbleDone) {
            bubbleDone = true;
            ui.fab.classList.add('show-bubble', 'wave');
            setTimeout(function () { ui.fab.classList.remove('show-bubble'); }, 6000);
        }
    }

    function watchVideoSection() {
        var section = document.getElementById(VIDEO_SECTION_ID);
        if (!section || !('IntersectionObserver' in window)) { return; }
        new IntersectionObserver(function (entries) {
            videoInView = entries[0].isIntersecting;
            updateFabVisibility();
        }, { threshold: 0.2 }).observe(section);
    }

    /* ---------- Démarrage ---------- */
    function trapFocus(e) {
        if (e.key === 'Escape') { closePanel(); return; }
        if (e.key !== 'Tab') { return; }
        var list = ui.panel.querySelectorAll('button:not([disabled]):not([hidden])');
        var vis = Array.prototype.filter.call(list, function (b) { return b.offsetParent !== null; });
        if (!vis.length) { return; }
        var first = vis[0], last = vis[vis.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    function init() {
        buildUI();
        watchVideoSection();

        ui.fab.addEventListener('click', openPanel);
        ui.fab.addEventListener('animationend', function () { ui.fab.classList.remove('wave'); });
        Array.prototype.forEach.call(document.querySelectorAll('[data-orca-open]'), function (b) {
            b.addEventListener('click', openPanel);
        });
        ui.close.addEventListener('click', closePanel);
        ui.overlay.addEventListener('mousedown', function (e) { if (e.target === ui.overlay) { closePanel(); } });
        ui.overlay.addEventListener('keydown', trapFocus);
        ui.startBtn.addEventListener('click', startCamera);
        ui.demoBtn.addEventListener('click', startDemo);
        ui.stopBtn.addEventListener('click', stopSession);
        ui.calibBtn.addEventListener('click', startCalibration);
        document.addEventListener('visibilitychange', function () {
            if (document.hidden && mode === 'camera') { stopSession(); }
        });
    }

    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); }
    else { init(); }
})();
