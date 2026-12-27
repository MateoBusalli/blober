.pragma library
// Aspiration à la Kirby : la fenêtre est une toile de 8 x 6 points. Le souffle la fait trembler, décolle d'abord
// le côté proche, l'étire en entonnoir et l'engouffre dans la bouche. Unités : pixels d'écran, y vers le bas.
var NX = 8, NY = 6, BLOW = 0.35, LIMIT = 2.5, FULL = 0.85, REST = 0.55, SPEED = 1.9       // souffle, durée maximale, joues pleines, après la déglutition ; SPEED accélère le tout

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)) }
function ramp(u, a, b) { const t = clamp((u - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

function make(W, mouth) {                                                    // W : [x0, y0, x1, y1]
    const g = { u: 0, W: W, eaten: 0, done: -1, cloth: [], links: [] }, w = W[2] - W[0], h = W[3] - W[1], id = (i, j) => j * NX + i
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const x = W[0] + w * i / (NX - 1), y = W[1] + h * j / (NY - 1)
        g.cloth.push({ ox: x, oy: y, x: x, y: y, vx: 0, vy: 0, m: 0, in: false, d: Math.hypot(x - mouth[0], y - mouth[1]) })
    }
    const far = g.far = Math.max(...g.cloth.map(q => q.d)), near = Math.min(...g.cloth.map(q => q.d))
    for (const q of g.cloth) q.late = (q.d - near) / Math.max(1, far - near)  // le plus proche part en premier
    const dx = w / (NX - 1), dy = h / (NY - 1), dd = Math.hypot(dx, dy)
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        if (i + 1 < NX) g.links.push([id(i, j), id(i + 1, j), dx])
        if (j + 1 < NY) g.links.push([id(i, j), id(i, j + 1), dy])
        if (i + 1 < NX && j + 1 < NY) g.links.push([id(i, j), id(i + 1, j + 1), dd], [id(i + 1, j), id(i, j + 1), dd])
    }
    return g
}
function step(g, dt, mouth, size) {                                          // size : rayon de la bouche
    const n = Math.max(1, Math.ceil(dt * 240))
    for (let k = 0; k < n; k++) sub(g, dt / n, mouth, size)
    return g.done < 0 || g.u < g.done + FULL + REST
}
function sub(g, h, mouth, size) {
    g.u += h
    if (g.done >= 0) return
    const u = g.u, blow = ramp(u, BLOW, BLOW + 0.5), rush = ramp(u, 1.3, LIMIT), scale = q => 1 + (clamp(Math.pow(q.r / (g.far * 0.75), 0.8), 0.03, 1) - 1) * q.free
    for (const q of g.cloth) {
        const dx = mouth[0] - q.x, dy = mouth[1] - q.y, r = q.r = Math.hypot(dx, dy) || 1, nx = dx / r, ny = dy / r
        const free = q.free = ramp(u, BLOW + 0.1 + 0.6 * q.late, BLOW + 0.4 + 0.65 * q.late)
        const pull = blow * g.far * (3 + 9 * free + 30 * rush) * (0.5 + 0.9 * g.far * 0.3 / (r + g.far * 0.3)), swirl = 0.42 * free * (1 - rush) * Math.min(1, r / (g.far * 0.3))
        const pin = 420 * (1 - free), shake = blow * (1 - free) * 2600 * Math.sin(u * 75 + q.ox * 0.02 + q.oy * 0.03), damp = 3.2 + 5 * (1 - free) + 6 * rush + 9 * free * (1 - clamp(r / (g.far * 0.4), 0, 1))     // freiné devant la bouche, sans la dépasser
        q.fx = (nx - ny * swirl) * pull + (q.ox - q.x) * pin - q.vx * damp; q.fy = (ny + nx * swirl) * pull + (q.oy - q.y) * pin - q.vy * damp + shake
        q.m = Math.max(q.m, free)
    }
    for (const [a, b, L] of g.links) {                                       // plus c'est près de la bouche, plus la toile se resserre
        const A = g.cloth[a], B = g.cloth[b], ex = B.x - A.x, ey = B.y - A.y, d = Math.hypot(ex, ey) || 1
        const f = (d - L * Math.min(scale(A), scale(B))) / d * (d > L * 0.9 ? 420 : 240)
        A.fx += ex * f; A.fy += ey * f; B.fx -= ex * f; B.fy -= ey * f
    }
    let count = 0
    for (const q of g.cloth) {
        if (!q.in) {
            q.vx += q.fx * h; q.vy += q.fy * h; q.x += q.vx * h; q.y += q.vy * h
            // Gobé dès que son trajet touche la bouche.
            const s = clamp(((mouth[0] - q.x) * -q.vx + (mouth[1] - q.y) * -q.vy) / (q.vx * q.vx + q.vy * q.vy + 1), 0, h)
            if (q.free > 0.6 && Math.hypot(q.x - q.vx * s - mouth[0], q.y - q.vy * s - mouth[1]) < size * (1 + 3 * rush)) q.in = true
            if (u > LIMIT) q.in = true
        }
        if (q.in) { const k = 1 - Math.exp(-30 * h); q.x += (mouth[0] - q.x) * k; q.y += (mouth[1] - q.y) * k; q.vx = q.vy = 0; count++ }
    }
    g.eaten = count / g.cloth.length
    if (count === g.cloth.length) { g.end = g.end || u; if (u > g.end + 0.12) g.done = u }
}
