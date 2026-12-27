.pragma library
// Visage paramétrique, dans une case de 38 x 26 pixels (y vers le bas). Chaque valeur glisse vers celle de l'expression voulue.
var KEYS = ["dist", "cy", "rx", "ry", "lean", "lidL", "lidR", "lidCurve", "lidSlope", "rim", "pupil", "diverge", "pupilY", "browLen", "browL", "browR",
    "slopeL", "archL", "slopeR", "archR", "mouthY", "mouthHalf", "mouthCurve", "corner", "open", "tongue", "mouthX", "shine"]
var BASE = { dist: 9.5, cy: 8.5, rx: 5.5, ry: 4.4, lean: 0, lidL: 8.5, lidR: 8.5, lidCurve: 0, lidSlope: 0, rim: 0, pupil: 2, diverge: 0, pupilY: 9.4,
    browLen: 4.6, browL: 5, browR: 1.8, slopeL: 0.6, archL: 0, slopeR: -0.3, archR: 1.5, mouthY: 19.5, mouthHalf: 5.5, mouthCurve: 0, corner: 1, open: 0, tongue: 0, mouthX: 18.5, shine: 0 }
var FACES = {
    neutral: {},
    bored: { lidL: 9.5, lidR: 9.5, pupilY: 10, browR: 3.5, archR: 1 },
    blink: { lidL: 11.5, lidR: 11.5, lidCurve: -1, ry: 2.9 },
    focused: { lidL: 9.5, lidR: 9.5, ry: 3.2, pupilY: 10, browL: 5, browR: 5, slopeL: 1.5, slopeR: 1.5, archR: 0, mouthHalf: 3, mouthCurve: 1, corner: 0, mouthX: 19 },
    peer: { lidL: 10.5, lidR: 7, cy: 9, ry: 4.6, pupilY: 10, browL: 6, slopeL: 1.2, browR: 1.5, mouthHalf: 4 },
    smirk: { mouthY: 20.5, corner: -2 },
    annoyed: { lidSlope: 0.9, browL: 5, browR: 5, slopeL: 1.5, slopeR: 1.5, archR: 0, mouthY: 18.5, mouthHalf: 5, mouthCurve: 2, corner: 0, mouthX: 19 },
    surprised: { cy: 9.5, rx: 5.5, ry: 5.5, lidL: -1, lidR: -1, rim: 1, pupil: 1.8, pupilY: 9.5, browL: 2, browR: 2, slopeL: 0, archL: 1, slopeR: 0, archR: 1, mouthY: 17, mouthHalf: 3, corner: 0, open: 5, tongue: 1, mouthX: 19 },
    talk: { browL: 3.5, archL: 1, slopeL: 0, mouthY: 17.5, open: 4, tongue: 1, corner: 0, mouthX: 19 },
    asleep: { lidL: 11.5, lidR: 11.5, lidCurve: -1, ry: 2.9, browL: 4, browR: 4, archL: 1, archR: 1, slopeL: 0, slopeR: 0, mouthHalf: 3, mouthCurve: 1, corner: 0, mouthX: 19 },
    happy: { lidL: 7.5, lidR: 7.5, lidCurve: 3.2, ry: 0.5, cy: 7, browL: 4, browR: 3, archL: 1, archR: 1, slopeL: 0, slopeR: 0, mouthY: 20.8, mouthCurve: -2, corner: 0, mouthHalf: 5, mouthX: 19 },
    laugh: { lidL: 7.5, lidR: 7.5, lidCurve: 3.2, ry: 0.5, cy: 7, browL: 3, browR: 3, archL: 1, archR: 1, slopeL: 0, slopeR: 0, mouthY: 16.5, open: 5, tongue: 1, mouthHalf: 5.5, corner: 0, mouthX: 19 },
    yawn: { lidL: 10.5, lidR: 10.5, lidCurve: -1, ry: 2, cy: 8.5, browL: 3, browR: 3, archL: 1.4, archR: 1.4, slopeL: 0, slopeR: 0, mouthY: 14.5, mouthHalf: 4.5, open: 8, tongue: 1, corner: 0, mouthX: 19 },
    sing: { lidL: 9.5, lidR: 9.5, browL: 3, browR: 3, slopeL: -0.8, slopeR: -0.8, archR: 0, mouthY: 16.5, mouthHalf: 3.5, open: 5, tongue: 1, corner: 0, mouthX: 19 },
    bite: { lidL: 10.5, lidR: 10.5, lidCurve: -1, ry: 2, browL: 5, browR: 5, slopeL: 1.4, slopeR: 1.4, archR: 0, mouthY: 14, mouthHalf: 6.5, open: 8, tongue: 1, corner: 0, mouthX: 19 },
    chewA: { lidL: 9.5, lidR: 9.5, pupilY: 10, mouthY: 19.5, mouthHalf: 4.5, mouthCurve: 1.4, corner: 0, mouthX: 18 },
    chewB: { lidL: 9.5, lidR: 9.5, pupilY: 10, mouthY: 18.5, mouthHalf: 3.5, open: 1.6, mouthCurve: -0.6, corner: 0, mouthX: 20 },
    puff: { lidL: 5, lidR: 5, rim: 0.6, ry: 3.4, cy: 9, pupil: 1.5, browL: 3, browR: 3, archL: 1.2, archR: 1.2, slopeL: 0, slopeR: 0, mouthY: 19.5, mouthHalf: 2.2, mouthCurve: 1, corner: 0, mouthX: 19 },
    devour: { dist: 11, cy: 4, rx: 4.5, ry: 4, lidL: -2, lidR: -2, rim: 1, pupil: 1.7, pupilY: 4.5, browLen: 0, browL: 0, browR: 0, mouthY: 9.5, mouthHalf: 13, open: 15, tongue: 1, corner: 0, mouthX: 19 },
    splat: { cy: 8.5, ry: 2.6, pupilY: 9.3, browLen: 0, mouthY: 14.5 },
    scared: { dist: 10, cy: 9, rx: 6, ry: 6.3, lidL: -1, lidR: -1, rim: 1, pupil: 1.7, pupilY: 9, browLen: 4.6, browL: 1.2, browR: 1.2, slopeL: -1.8, slopeR: -1.8, archR: 0, mouthY: 19, mouthHalf: 4.5, mouthCurve: 1.8, corner: 0, mouthX: 19 },
    terror: { dist: 10.5, cy: 9, rx: 6.6, ry: 7.2, lidL: -2, lidR: -2, rim: 1, pupil: 1.2, pupilY: 9, browLen: 4.6, browL: 0.6, browR: 0.6, slopeL: -2, slopeR: -2, archR: 0, mouthY: 18.5, mouthHalf: 5.5, mouthCurve: 1.6, open: 3.4, corner: 0, mouthX: 19 },
    distorted: { dist: 11.5, cy: 8, rx: 6.5, ry: 7.1, lean: 0.24, lidL: -1, lidR: -1, pupil: 2.6, diverge: 2, pupilY: 8.5, browLen: 0, browL: 1, browR: 1, mouthY: 20.5, mouthHalf: 5, corner: 0, open: 1, mouthX: 19, shine: 1 }
}
function make() { const v = {}, s = {}; for (const k of KEYS) { v[k] = BASE[k]; s[k] = 0 } return { v: v, s: s, gx: 0, gy: 0, moving: false } }
// Ressorts légèrement souples ; les paupières vont plus vite, comme un vrai clignement.
function ease(f, name, gx, gy, dt) {
    const to = FACES[name] || BASE, n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n
    let far = 0
    for (const k of KEYS) {
        const goal = to[k] ?? BASE[k], lid = k === "lidL" || k === "lidR" || k === "ry" || k === "lidCurve" || k === "open"
        const K = lid ? 1500 : 420, D = lid ? 68 : 33
        let v = f.v[k], s = f.s[k]
        for (let i = 0; i < n; i++) { s += ((goal - v) * K - s * D) * h; v += s * h }
        f.v[k] = v; f.s[k] = s
        far = Math.max(far, Math.abs(goal - v))
    }
    const e = 1 - Math.exp(-16 * dt)
    f.gx += (gx - f.gx) * e; f.gy += (gy - f.gy) * e
    f.moving = far > 0.06 || Math.abs(gx - f.gx) > 0.1
}
