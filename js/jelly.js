.pragma library
// Gelée : 20 points (4 colonnes x 5 rangées) en dynamique par positions (XPBD), petits pas.
// Unités : pixels du sprite et secondes ; y vers le haut, sol à 0.
var COLS = 4, ROWS = 5, HW = 21, H = 45, G = 900, STEP = 1 / 480

function make(x, y) {
    const s = { rest: [], p: [], edges: [], cells: [], x: x, y: y, vx: 0, vy: 0, angle: 0, spin: 0,
        sx: 1, sy: 1, ex: 1, ey: 1, flat: 0, fv: 0, pullv: 0, pullw: 0, drag: 0, dragv: 0, splat: 0, press: "sol", burst: false, mass: 1, soft: 1, lean: 0, w: 800, h: 500,
        grab: null, drops: [], impact: 0, side: "", grounded: false, stuck: 0, tack: 0, flop: 0, lift: 0, drift: 0, big: 1, still: 0, acc: 0,
        hat: { pop: 0, v: 0, angle: 0, spin: 0, dx: 0, vx: 0, tx: 0, ty: 0, tvx: 0, tvy: 0 } }
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
        const rx = -HW + 2 * HW * i / (COLS - 1), ry = H * j / (ROWS - 1) - H / 2
        s.p.push({ rx: rx, ry: ry, x: x + rx, y: y + ry + H / 2, px: 0, py: 0, vx: 0, vy: 0, glue: 0, gx: 0, gy: 0, on: 0 })
    }
    const id = (i, j) => j * COLS + i, link = (a, b, c) => s.edges.push([a, b, c])
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
        if (i + 1 < COLS) link(id(i, j), id(i + 1, j), 1)
        if (j + 1 < ROWS) link(id(i, j), id(i, j + 1), 1)
        if (i + 1 < COLS && j + 1 < ROWS) {
            link(id(i, j), id(i + 1, j + 1), 2.5); link(id(i + 1, j), id(i, j + 1), 2.5)
            s.cells.push([id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)])
        }
    }
    shape(s); measure(s)
    return s
}

function measure(s) {
    const p = s.p, n = p.length
    let x = 0, y = 0, vx = 0, vy = 0
    for (let i = 0; i < n; i++) { const q = p[i]; x += q.x; y += q.y; vx += q.vx; vy += q.vy }
    x /= n; y /= n; vx /= n; vy /= n
    s.x = x; s.y = y; s.vx = vx; s.vy = vy
    let c = 0, d = 0, L = 0, I = 0
    for (let i = 0; i < n; i++) {
        const q = p[i], ax = q.x - x, ay = q.y - y, bx = q.bx, by = q.by
        d += ax * bx + ay * by; c += ay * bx - ax * by
        L += ax * (q.vy - vy) - ay * (q.vx - vx); I += ax * ax + ay * ay
    }
    const a = Math.atan2(c, d)
    s.angle += Math.atan2(Math.sin(a - s.angle), Math.cos(a - s.angle))      // continu, sans saut à 180°
    s.spin = L / Math.max(I, 1)
}

function impulse(s, vx, vy, spin) {
    for (const q of s.p) { q.vx += vx - (spin || 0) * (q.y - s.y); q.vy += vy + (spin || 0) * (q.x - s.x); q.glue = 0 }
}
// Tombé de haut : il s'écrase pour de bon, quelle que soit sa vitesse.
function smash(s) { s.press = s.side = "sol"; s.splat = 2.2; split(s, 5, 420) }
// Retombée à l'envers : angle et vitesse d'ensemble imposés, le corps reste mou. À rappeler à chaque image.
function plunge(s, angle, vx, vy) {
    s.tumble = true
    const t = Math.atan2(Math.sin(angle - s.angle), Math.cos(angle - s.angle)), c = Math.cos(t), k = Math.sin(t), ax = vx - s.vx, ay = vy - s.vy
    for (const q of s.p) { const x = q.x - s.x, y = q.y - s.y; q.x = s.x + c * x - k * y; q.y = s.y + k * x + c * y; q.vx += ax; q.vy += ay }
    measure(s)
}
// Le sol monte ou descend sous lui : rien ne bouge à l'écran, seules les hauteurs sont recomptées.
function raise(s, d) {
    for (const q of s.p) { q.y -= d; q.glue = 0; q.on = 0; q.was = 0 }
    for (const e of s.drops) e.y -= d
    if (s.grab) { s.grab.y -= d; s.grab.ty -= d }
    s.hat.ty -= d; s.y -= d; s.h -= d; s.grounded = false; s.quiet = 0
}
function shift(s, dx, dy) { for (const q of s.p) { q.x += dx; q.y += dy; q.glue = 0 } measure(s) }
function grab(s, x, y) {
    let sum = 0; const near = s.p.map((q, i) => [i, Math.hypot(q.x - x, q.y - y)]).sort((a, b) => a[1] - b[1]).slice(0, 4)
    const w = near.map(n => { const v = 1 / (4 + n[1]); sum += v; return v })
    s.grab = { x: x, y: y, tx: x, ty: y, a: s.angle, cx: x - s.x, cy: y - s.y, on: near.map((n, k) => ({ i: n[0], w: w[k] / sum, ox: s.p[n[0]].x - x, oy: s.p[n[0]].y - y })) }
    for (const q of s.p) q.glue = 0
}
function release(s) {
    s.grab = null
    const v = Math.hypot(s.vx, s.vy), cap = 1500
    if (v > cap) for (const q of s.p) { q.vx *= cap / v; q.vy *= cap / v }
}

// Posé, calme, sans personne pour le tenir : il prend directement sa forme, sans simuler. Vrai si c'est fait.
function doze(s, dt) {
    if (s.grab || !s.grounded || s.drops.length || s.lift > 0 || s.tumble || s.stuck || s.splat > 0 || s.impact > 0 || Math.abs(s.flat) > 0.004 || Math.abs(s.fv) > 0.02 || s.mass < 1) { s.quiet = 0; return false }
    let v = Math.abs(s.hat.v) * (s.hat.pop > 0.05 ? 1 : 0) + s.hat.pop * 9
    for (const q of s.p) v = Math.max(v, Math.abs(q.vx), Math.abs(q.vy))
    if (v > (s.quiet > 0.35 ? 22 : 7) || Math.abs(Math.sin(s.angle)) > 0.03) { s.quiet = 0; return false }
    s.quiet = (s.quiet || 0) + dt
    if (s.quiet < 0.35) return false
    shape(s)
    let low = 1e9; for (const q of s.p) low = Math.min(low, q.by)
    const k = 1 - Math.exp(-24 * dt), X = s.x, size = s.big, hat = s.hat
    for (const q of s.p) { const x = q.x + (X + q.bx * size - q.x) * k, y = q.y + ((q.by - low) * size - q.y) * k; q.vx = (x - q.x) / dt; q.vy = (y - q.y) / dt; q.x = x; q.y = y; q.on = y < 0.01 ? 1 : 0; q.was = q.on }
    measure(s); s.touch = true; s.away = 0
    const a = s.p[(ROWS - 1) * COLS + 1], b = s.p[(ROWS - 1) * COLS + 2]
    hat.tx = (a.x + b.x) / 2; hat.ty = (a.y + b.y) / 2; hat.tvx = (a.vx + b.vx) / 2; hat.tvy = (a.vy + b.vy) / 2; hat.pop = 0; hat.v = 0; hat.spin = 0; hat.vx = 0; hat.dx *= 1 - k
    hat.angle += Math.atan2(Math.sin(Math.atan2(b.y - a.y, b.x - a.x) - hat.angle), Math.cos(Math.atan2(b.y - a.y, b.x - a.x) - hat.angle)) * k
    s.acc = 0
    return true
}
function step(s, dt) {
    if (dt <= 0) return
    settle(s, dt); squash(s, dt)
    if (doze(s, dt)) return
    shape(s)
    s.acc = Math.min(s.acc + dt, 0.05)
    while (s.acc >= STEP) { s.acc -= STEP; sub(s, STEP) }
    if (s.impact > 560) { s.press = s.side; s.splat = Math.max(s.splat, Math.min(1, (s.impact - 420) / 600)) }     // lu ici : l'appelant remet le choc à zéro
    droplets(s, dt)
    // Resté sur le côté ou la tête en bas : il se retourne d'un coup de reins.
    const a = Math.atan2(Math.sin(s.angle), Math.cos(s.angle))
    s.flop = s.grounded && !s.grab && Math.abs(a) > 0.5 ? s.flop + dt : 0
    if (s.flop > 0.7) { s.flop = 0; impulse(s, 0, 270, -a / 0.5) }
}

function sub(s, h) {
    const p = s.p, size = Math.cbrt(s.mass) * s.big, sx = s.ex * size, sy = s.ey * size, soft = s.soft * (s.grab ? 1.4 : 1) / (h * h)
    // Ballon : porté jusqu'à une hauteur, il s'y balance.
    const up = s.lift > 0 && !s.grab ? Math.max(0, Math.min(1700, G + (s.lift - s.y) * 14 - s.vy * 7)) : 0, side = up ? (s.drift - s.vx) * 2 : 0
    const n = p.length, dv = (G - up) * h, du = side * h
    for (let i = 0; i < n; i++) {
        const q = p[i], vx = q.vx + du, vy = q.vy - dv, x = q.x, y = q.y
        q.px = x; q.py = y; q.x = x + vx * h; q.y = y + vy * h
    }
    // La main tire quelques points, avec un léger retard élastique.
    if (s.grab) {
        const g = s.grab, k = 1 - Math.exp(-30 * h)
        const ga = Math.cos(s.angle - g.a), gb = Math.sin(s.angle - g.a)     // la prise laisse pivoter
        // Le corps reste dans l'écran même si la souris en sort : il s'écrase un peu, sans se faire broyer.
        const ux = g.cx * s.ex, uy = g.cy * s.ey, ox = ga * ux - gb * uy, oy = gb * ux + ga * uy, mxw = HW * 0.99 * sx, myh = H / 2 * 0.99 * sy
        const tx = Math.max(mxw + ox, Math.min(s.w - mxw + ox, g.tx)), ty = Math.max(myh + oy, Math.min(s.h - myh + oy, g.ty))
        const mvx = (tx - g.x) * k, mvy = (ty - g.y) * k, cap = Math.min(1, 2600 * h / (Math.hypot(mvx, mvy) || 1))
        g.x += mvx * cap; g.y += mvy * cap
        let mx = 0, my = 0
        const pull_ = g.on.map(o => { const q = p[o.i], lx = o.ox * s.ex, ly = o.oy * s.ey, ex = g.x + ga * lx - gb * ly - q.x, ey = g.y + gb * lx + ga * ly - q.y; mx += ex * o.w; my += ey * o.w; return [q, ex, ey, o.w] })
        for (const q of p) { q.x += mx * 0.35; q.y += my * 0.35 }            // le corps entier suit la main : aucun effet de levier
        for (const [q, ex, ey, w] of pull_) { q.x += (ex - mx * 0.35) * w * 0.12; q.y += (ey - my * 0.35) * w * 0.12 }
    }
    // Élasticité des liens.
    if (s.restSize !== size || s.restMark !== s.mark) {                      // longueurs au repos : ne changent qu'avec la forme
        s.restSize = size; s.restMark = s.mark
        for (let i = 0; i < s.edges.length; i++) { const e = s.edges[i], A = p[e[0]], B = p[e[1]], lx = (B.bx - A.bx) * size, ly = (B.by - A.by) * size; s.rest[i] = Math.sqrt(lx * lx + ly * ly) }
    }
    const edges = s.edges, rests = s.rest, near_ = 0.00012 * soft
    for (let i = 0; i < edges.length; i++) {
        const e = edges[i], A = p[e[0]], B = p[e[1]], ax = A.x, ay = A.y, bx = B.x, by = B.y, dx = bx - ax, dy = by - ay, d = Math.sqrt(dx * dx + dy * dy) || 0.01, rest = rests[i]
        const f = (d - rest) / d / (2 + near_ * e[2] * (d > rest * 2.6 ? 0.02 : 1)), fx = dx * f, fy = dy * f      // se raidit avant de casser
        A.x = ax + fx; A.y = ay + fy; B.x = bx - fx; B.y = by - fy
    }
    // Volume conservé, cellule par cellule : ce qui s'écrase déborde sur les côtés.
    const area = 2 * HW * H / ((COLS - 1) * (ROWS - 1)) * sx * sy
    let least = area
    const cells = s.cells, give = 0.02 * soft * 0.001
    for (let i = 0; i < cells.length; i++) {
        const e = cells[i], A = p[e[0]], B = p[e[1]], C = p[e[2]], D = p[e[3]]
        const Ax = A.x, Ay = A.y, Bx = B.x, By = B.y, Cx = C.x, Cy = C.y, Dx = D.x, Dy = D.y, S = 0.5 * ((Cx - Ax) * (Dy - By) - (Dx - Bx) * (Cy - Ay))
        if (S < least) least = S
        const ax = 0.5 * (By - Dy), ay = 0.5 * (Dx - Bx), bx = 0.5 * (Cy - Ay), by = 0.5 * (Ax - Cx), w = 2 * (ax * ax + ay * ay + bx * bx + by * by) || 1
        let f = -(S - area) / (w + give); f = (f < -0.35 ? -0.35 : f > 0.35 ? 0.35 : f) * 0.8
        const px = ax * f, py = ay * f, qx = bx * f, qy = by * f
        A.x = Ax + px; A.y = Ay + py; C.x = Cx - px; C.y = Cy - py; B.x = Bx + qx; B.y = By + qy; D.x = Dx - qx; D.y = Dy - qy
    }
    // Mémoire de forme : elle redevient un cube, et se remet d'aplomb quand elle est posée.
    let cx = 0, cy = 0, dd = 0, cc = 0
    for (let i = 0; i < n; i++) { const q = p[i]; cx += q.x; cy += q.y }
    cx /= n; cy /= n
    for (let i = 0; i < n; i++) { const q = p[i], ax = q.x - cx, ay = q.y - cy, bx = q.bx * size, by = q.by * size; dd += ax * bx + ay * by; cc += ay * bx - ax * by }
    let an = Math.atan2(cc, dd)
    if (s.grab && least < area * 0.35) an = 0                                // sécurité : une cellule écrasée reprend sa forme, droite
    if (!s.grab && !s.tumble) an -= Math.sign(an) * Math.min(s.grounded ? 0.42 : 0.12, Math.abs(an) * 0.6)
    const pull = least < area * 0.35 ? 0.12 : 1 / (1 + 0.0020 * soft), ca = Math.cos(an) * size, sa = Math.sin(an) * size
    for (let i = 0; i < n; i++) { const q = p[i], bx = q.bx, by = q.by, x = q.x, y = q.y; q.x = x + (cx + ca * bx - sa * by - x) * pull; q.y = y + (cy + sa * bx + ca * by - y) * pull }
    contacts(s, h)
    // Vitesses, viscosité interne (vers un mouvement rigide), air.
    for (let i = 0; i < n; i++) { const q = p[i]; q.vx = (q.x - q.px) / h; q.vy = (q.y - q.py) / h }
    bounce(s, h)
    measure(s)
    const visc = 1 - Math.exp(-(s.grab ? 13 : 9) * h), air = Math.exp(-0.25 * h)
    let lost = s.spin * (1 - Math.exp(-(s.grounded ? 3 : 0.8) * h))
    if (s.grab) {                                                            // tenu : rotation pilotée, jamais de toupie
        const swing = Math.max(-0.28, Math.min(0.28, -s.vx * 0.0005)), off = Math.atan2(Math.sin(s.angle - swing), Math.cos(s.angle - swing))
        lost = s.spin - Math.max(-7, Math.min(7, -off * 11))
    }
    const mx_ = s.x, my_ = s.y, mvx_ = s.vx, mvy_ = s.vy, w = s.spin - lost
    for (let i = 0; i < n; i++) {
        const q = p[i], ex = q.x - mx_, ey = q.y - my_, vx = q.vx + lost * ey, vy = q.vy - lost * ex
        q.vx = (vx + (mvx_ - w * ey - vx) * visc) * air; q.vy = (vy + (mvy_ + w * ex - vy) * visc) * air
    }
    hatStep(s, h)
}

function contacts(s, h) {
    s.grounded = false; s.stuck = 0; s.tack = Math.max(0, s.tack - h)
    const W = s.w, T = s.h, all = s.p
    for (let i = 0; i < all.length; i++) {
        const q = all[i]
        q.on = 0
        if (q.y >= 0 && q.x >= 0 && q.x <= W && q.y <= T && q.glue <= 0) continue      // ne touche à rien
        if (q.y < 0) {
            const depth = -q.y; q.y = 0; q.on = 1; s.grounded = true
            const slip = q.x - q.px, hold = 0.9 * depth + 0.02
            q.x -= s.grab ? slip * 0.012 : Math.abs(slip) < hold ? slip : Math.sign(slip) * hold      // tenu : glisse gras, sans accroc
        }
        const wall = q.x < 0 ? 0 : q.x > s.w ? s.w : -1, roof = q.y > s.h && !s.tumble
        if (wall >= 0 && !s.grab) {
            q.on = 2; if (q.glue <= 0 && !s.grounded && s.tack <= 0) q.glue = 1.5 + 0.5 * (q.ry / H)
            q.x = wall; q.gx = wall; if (!roof) q.gy = -1                      // il ne tient plus au plafond
        } else if (wall >= 0) { q.x = wall; q.y -= (q.y - q.py) * 0.012 }
        if (roof) { q.on = 3; if (q.glue <= 0 && !s.grab && s.tack <= 0) q.glue = 1.0; q.gy = s.h; q.y = s.h; if (s.grab) q.x -= (q.x - q.px) * 0.012 }
        // Adhésif : reste collé, glisse lentement, puis se décolle point par point.
        if (q.glue > 0 && !s.grab) {
            q.glue -= h
            const roofed = q.gy === s.h && q.y > s.h - 6, walled = Math.abs(q.x - q.gx) < 6 && (q.gx === 0 || q.gx === s.w)
            if (roofed) { q.y = s.h; q.x -= (q.x - q.px) * (s.flat < 0.9 ? 0.1 : 0.9); s.stuck++ }
            else if (walled) { q.x = q.gx; const slide = (s.flat < 0.9 ? 300 : 55) * h; q.y = Math.max(q.py - slide, Math.min(q.py + slide * (s.flat < 0.9 ? 1 : 0.3), q.y)); s.stuck++ }
            else q.glue = 0
            if (q.glue <= 0) { s.tack = 0.7; q.glue = 0; q.gx = -1; q.gy = -1 }
        }
    }
    if (s.grounded) for (const q of s.p) q.glue = Math.min(q.glue, 0.15)
}
function bounce(s, h) {
    let hit = 0
    for (const q of s.p) {
        if (!q.on) { q.was = 0; continue }
        if (!q.was) {
            const n = q.on === 1 ? Math.max(0, -(s.vy)) : q.on === 2 ? Math.abs(s.vx) : Math.max(0, s.vy)
            if (n > hit) { hit = n; s.side = q.on === 1 ? "sol" : q.on === 2 ? "mur" : "plafond" }
        }
        q.was = 1
    }
    s.impact = Math.max(s.impact, hit)
}

// Chapeau : posé sur la gelée, il décolle quand elle se dérobe et retombe dessus.
function hatStep(s, h) {
    const a = s.p[(ROWS - 1) * COLS + 1], b = s.p[(ROWS - 1) * COLS + 2], k = s.hat
    const tx = (a.x + b.x) / 2, ty = (a.y + b.y) / 2, ux = -(b.y - a.y), uy = b.x - a.x, n = Math.hypot(ux, uy) || 1
    const vx = (a.vx + b.vx) / 2, vy = (a.vy + b.vy) / 2
    const ax = (vx - k.tvx) / h, ay = (vy - k.tvy) / h
    k.tvx = vx; k.tvy = vy; k.tx = tx; k.ty = ty
    const nx = ux / n, ny = uy / n
    const rel = Math.max(-9000, Math.min(9000, -G * Math.max(0.35, ny) - (ax * nx + ay * ny) * 0.55))
    k.v += rel * h; k.v *= 1 - 1.5 * h
    k.pop += k.v * h
    if (k.pop < 0) { k.pop = 0; k.v = k.v < -90 ? -k.v * 0.22 : 0 }
    if (k.pop > 34) { k.pop = 34; k.v = Math.min(0, k.v) }
    const goal = Math.atan2(b.y - a.y, b.x - a.x), diff = Math.atan2(Math.sin(goal - k.angle), Math.cos(goal - k.angle))
    k.spin += (diff * (k.pop > 1 ? 60 : 420) - k.spin * (k.pop > 1 ? 5 : 26) - ax * 0.0012) * h
    k.angle += k.spin * h
    k.vx += (-k.dx * 260 - k.vx * 16 - Math.max(-4000, Math.min(4000, ax)) * 0.10) * h
    k.dx = Math.max(-9, Math.min(9, k.dx + k.vx * h))
}

// Gouttes : arrachées par les chocs, en gerbe depuis la surface touchée ; elles rampent ensuite vers le corps et refusionnent.
function split(s, n, speed) {
    for (let i = 0; i < n && s.drops.length < 8; i++) {
        const r = 2.6 + Math.random() * 3, m = Math.pow(r / 24, 3) * 3.2, a = 0.25 + Math.random() * 0.45, b = 0.3 + Math.random() * 0.45
        if (s.mass - m < 0.6) break
        const k = (i % 2 ? 1 : -1), wall = s.side === "mur", roof = s.side === "plafond", inward = s.x < s.w / 2 ? 1 : -1
        s.mass -= m
        s.drops.push({ x: Math.max(r, Math.min(s.w - r, s.x + (wall ? 0 : k * HW * s.ex))), y: Math.max(r, Math.min(s.h - r, wall ? s.y + k * H / 2 * s.ey : roof ? s.h - r : r + 3)), z: 8 - Math.random() * 16,
            vx: speed * (wall ? inward * a : k * a), vy: speed * (wall ? k * b : roof ? -b * 0.4 : b), r: r, m: m, age: 0, hop: 0.4 + Math.random() })
    }
}
// Forme de repos : la base reste droite, la colonne se courbe à partir du col.
function shape(s) {
    const n = 16, step = H * s.ey / n, cx = [0], cy = [0], th = [0]
    for (let i = 1; i <= n; i++) {
        const a = s.lean / 25 * Math.pow(Math.max(0, (i / n - 0.25) / 0.75), 1.2)
        th.push(a); cx.push(cx[i - 1] + Math.sin(a) * step); cy.push(cy[i - 1] + Math.cos(a) * step)
    }
    let mx = 0, my = 0
    for (const q of s.p) {
        const i = Math.round((q.ry + H / 2) / H * n)
        q.bx = cx[i] + Math.cos(th[i]) * q.rx * s.ex; q.by = cy[i] - Math.sin(th[i]) * q.rx * s.ex
        // Tiré vite : ce qui est loin de la main traîne derrière, en courbe.
        const v = (q.ry + H / 2) / H, away = s.grab && s.grab.cy < 0 ? v : 1 - v
        q.bx -= s.drag * 24 * Math.pow(away, 1.5) * (1 - Math.min(1, Math.max(0, s.flat)))
        mx += q.bx; my += q.by
    }
    for (const q of s.p) { q.bx -= mx / s.p.length; q.by -= my / s.p.length }
    s.mark = (s.mark || 0) + 1                                               // la forme de repos vient de changer
}
// Contre une paroi, il se met d'aplomb avant de s'étaler ; un gros choc au sol l'y colle au lieu de le faire rebondir.
function settle(s, dt) {
    s.touch = s.grounded || s.stuck > 0
    s.away = s.touch ? 0 : (s.away || 0) + dt
    if (s.grab) return
    if ((s.stuck > 0 && !s.grounded) || s.flat > 0.12 || s.splat > 0.2) {
        const a = Math.atan2(Math.sin(s.angle), Math.cos(s.angle)), t = -a * (1 - Math.exp(-22 * dt)), c = Math.cos(t), k = Math.sin(t)
        for (const q of s.p) {
            const x = q.x - s.x, y = q.y - s.y, vx = q.vx - s.vx, vy = q.vy - s.vy
            q.x = s.x + c * x - k * y; q.y = s.y + k * x + c * y; q.vx = s.vx + (c * vx - k * vy) * 0.8; q.vy = s.vy + (k * vx + c * vy) * 0.8
        }
        measure(s)
    }
    if (s.splat > 0.2 && s.press === "sol" && s.away < 0.1) for (const q of s.p) if (q.vy > 0) q.vy *= Math.exp(-30 * dt)
}
// Écrasement : la main qui l'enfonce dans une paroi, ou un gros choc, l'étale en flaque ; il se reforme ensuite.
function squash(s, dt) {
    let goal = 0
    if (s.grab) {
        const g = s.grab, size = Math.cbrt(s.mass) * s.big, cx = g.tx - g.cx, cy = g.ty - g.cy
        const floor = (H / 2 * size - cy) / 24, roof = (cy + H / 2 * size - s.h) / 24, wall = Math.max(HW * size - cx, cx + HW * size - s.w) / 20
        goal = Math.max(0, Math.min(1, Math.max(floor, roof, wall)))
        if (goal > 0.05) s.press = wall >= floor && wall >= roof ? "mur" : floor >= roof ? "sol" : "plafond"
    }
    s.splat = Math.max(0, s.splat - dt * 1.6)
    if (!s.grab) goal = Math.max(goal, Math.min(1, s.splat * 1.6))
    // Lancé contre un mur ou le plafond : il y reste étalé, comme écrasé à la main, jusqu'à ce qu'il se décolle.
    if (!s.grab && s.stuck > 0 && !s.grounded) { let up = 0, by = 0                                                    // là où il est vraiment collé, pas là où il l'a été
        for (const q of s.p) if (q.glue > 0) { if (q.gy === s.h && q.y > s.h - 6) up++; else by++ }
        s.press = up > by ? "plafond" : "mur"; goal = 1 }
    const tilt = Math.abs(Math.atan2(Math.sin(s.angle), Math.cos(s.angle))), free = !s.grab && s.away > 0.05
    if (!s.grab) goal *= Math.max(0, Math.min(1, 1 - (tilt - 0.15) / 0.3))
    if (free) { goal = 0; s.splat = 0 }                                      // plus rien ne l'écrase : il reprend vite sa forme
    if (s.cling) { s.press = "plafond"; goal = 1; for (const q of s.p) q.vy += 2 * G * dt }        // collé au plafond : pour lui, le bas est en haut
    const up = goal > s.flat, K = up ? 420 : free ? 380 : 55, D = up ? 34 : free ? 32 : 11                 // s'étale d'un coup, se reforme mollement
    for (let i = 0; i < 6; i++) { s.fv += ((goal - s.flat) * K - s.fv * D) * dt / 6; s.flat += s.fv * dt / 6 }
    s.flat = Math.max(-0.12, Math.min(1.05, s.flat))
    if (s.grab && s.flat > 0.6 && !s.burst) { s.burst = true; s.side = s.press; split(s, 6, 520) }
    if (s.flat < 0.25) s.burst = false
    // Étirement dans le sens du mouvement, sauf posé.
    const held = !!s.grab, calm = 1 - Math.min(1, Math.max(0, s.flat))
    const run = s.grounded && !held ? 0 : Math.max(-1, Math.min(1, (Math.abs(s.vy) - Math.abs(s.vx)) / (held ? 800 : 1100)))
    const trail = held ? Math.max(-1, Math.min(1, s.vx / 900)) : 0
    for (let i = 0; i < 6; i++) {                                            // ressorts : la forme dépasse un peu, puis revient
        const h = dt / 6
        s.pullw += ((run - s.pullv) * 260 - s.pullw * 17) * h; s.pullv += s.pullw * h
        s.dragv += ((trail - s.drag) * 220 - s.dragv * 13) * h; s.drag += s.dragv * h
    }
    const long = Math.max(0.68, 1 + (held ? 0.42 : 0.26) * s.pullv * calm)
    const thin = 1 - 0.56 * s.flat, wide = 1 + 0.72 * s.flat, side = s.press === "mur"
    s.ex = s.sx * (side ? thin : wide) / long; s.ey = s.sy * (side ? wide : thin) * long
}
function droplets(s, dt) {
    for (const d of s.drops) {
        d.age += dt; d.vy -= G * dt; d.x += d.vx * dt; d.y += d.vy * dt
        if (d.x < d.r) { d.x = d.r; d.vx = Math.abs(d.vx) * 0.4 }
        if (d.x > s.w - d.r) { d.x = s.w - d.r; d.vx = -Math.abs(d.vx) * 0.4 }
        if (d.y > s.h - d.r) { d.y = s.h - d.r; d.vy = 0 }
        if (d.y < d.r * 0.7) {
            d.y = d.r * 0.7; d.vy = d.vy < -120 ? -d.vy * 0.35 : 0; d.vx *= Math.exp(-5 * dt)
            if (d.age > 0.9) {
                d.hop -= dt
                const dir = Math.sign(s.x - d.x)
                if (d.hop <= 0 && !s.grab) { d.hop = 0.28 + Math.random() * 0.25; d.vx = dir * (60 + Math.min(160, Math.abs(s.x - d.x))); d.vy = 110 + Math.random() * 60 }
            }
        }
        d.z *= Math.exp(-dt)
    }
    s.drops = s.drops.filter(d => {
        if (d.age < 0.7 || Math.abs(d.x - s.x) > HW + 3 || Math.abs(d.y - s.y) > H * 0.75) return true
        s.mass = Math.min(1, s.mass + d.m)
        const dir = Math.sign(s.x - d.x) || 1
        for (const q of s.p) q.vx += dir * 14 * (1 - (q.ry + H / 2) / H)      // la matière avalée fait onduler le corps
        return false
    })
    if (!s.drops.length && s.mass > 0.999) s.mass = 1
}
// Bord gauche et droit de chaque rangée : c'est ce que reçoit le shader.
function rows(s) {
    const out = []
    for (let j = 0; j < ROWS; j++) { const a = s.p[j * COLS], b = s.p[j * COLS + COLS - 1], m = s.p[j * COLS + 1], n = s.p[j * COLS + 2]; out.push([a.x, a.y, b.x, b.y, m.x, n.x]) }
    return out
}
// Point du corps (u, v au repos) -> monde.
function at(s, u, v) {
    const j = Math.max(0, Math.min(ROWS - 2, Math.floor(v / H * (ROWS - 1)))), t = v / H * (ROWS - 1) - j, k = (u / HW + 1) / 2
    const L = s.p[j * COLS], R = s.p[j * COLS + COLS - 1], L2 = s.p[(j + 1) * COLS], R2 = s.p[(j + 1) * COLS + COLS - 1]
    const x0 = L.x + (R.x - L.x) * k, y0 = L.y + (R.y - L.y) * k, x1 = L2.x + (R2.x - L2.x) * k, y1 = L2.y + (R2.y - L2.y) * k
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]
}
