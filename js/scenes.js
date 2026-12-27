.pragma library
// Petites scènes : chaque fonction reçoit u (secondes écoulées), T (durée), c (outils) et rend la pose voulue à cet instant.
// R / L : main [x, y, z] depuis le centre du corps ; prop / propL : [numéro d'objet, avancement] ; turn : [lacet, tangage, roulis].
// face, gaze [x, y], sx, sy, lean, yaw (angle direct), tall, lift (hauteur de vol), hop, beam, juggle.
var LOUPE = 1, CARNET = 2, TASSE = 3, TORCHE = 4, PLOT = 5, SACHET = 6, DONUT = 7, JOURNAL = 8, COMBINE = 9, PARAPLUIE = 10, PLAQUE = 11,
    MENOTTES = 12, FLEUR = 13, CRAYON = 14, JUMELLES = 15, BALLON = 16, MICRO = 17, POPCORN = 20, CADENAS = 21, CLE = 22, COLIS = 23, MANETTE = 24, VENTILO = 25, PILE = 26, PRISE = 27, LETTRE = 28, PANCARTE = 29, SACOCHE = 30
var FORMS = { boule: 1, cylindre: 2, pyramide: 3, coeur: 4, etoile: 5, donut: 6, chat: 7, fantome: 8, canard: 9, cactus: 10, champignon: 11, fusee: 12 }
// Rétrécissement du chapeau et largeur du visage, selon la forme
var HATS = { chat: 0.3, pyramide: 0.24, etoile: 0.18, fusee: 0.3, canard: 0.16, cactus: 0.14, fantome: 0.1 }
var SLIM = { cactus: 0.8, fusee: 0.78, pyramide: 0.8, canard: 0.84, fantome: 0.92 }
// Teinte de chaque forme : rouge, vert, bleu, force (absente = sa couleur normale)
var TINTS = { coeur: [1.05, 0.42, 0.5, 0.75], etoile: [1.15, 0.92, 0.4, 0.8], donut: [1.05, 0.6, 0.68, 0.7], fantome: [1.0, 1.08, 1.12, 0.75], canard: [1.2, 0.95, 0.3, 0.85],
    cactus: [0.5, 1.0, 0.55, 0.8], champignon: [1.05, 0.45, 0.4, 0.75], fusee: [0.95, 0.98, 1.1, 0.7], pyramide: [1.1, 0.92, 0.6, 0.75] }

function clamp(v, a, b) { return Math.max(a, Math.min(v, b)) }
function ramp(u, a, b) { const t = clamp((u - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
function pulse(u, a, b, r) { return ramp(u, a, a + (r || 0.25)) * (1 - ramp(u, b - (r || 0.25), b)) }
function mix(a, b, t) { return a.map((v, i) => v + (b[i] - v) * t) }
var sin = Math.sin, abs = Math.abs

var djMove = { at: 1e9, n: 0, bar: 0 }          // geste en cours du DJ
var SCENES = {
    // --- enquête
    loupe: { T: 8, f: (u, T, c) => {
        const peer = u > 1.5 && u < T - 1
        return { R: peer ? c.eye(9, -18, 27) : [32, -5, 17], prop: [LOUPE, 0], tall: 1, lean: 11, gaze: peer ? [0.15, 0] : [1, 0.6], face: peer ? "peer" : "",
            turn: peer ? [0.12 * sin(u * 1.1), -0.08, 0.45] : [0.55 + 0.5 * sin(u * 1.4), -0.22, -0.34 + 0.1 * sin(u)] } } },
    carnet: { T: 6, f: (u, T, c) => {
        const w = ramp(u, 0.6, T - 1.4), done = u > T - 1.2, line = (w * 5) % 1
        return { L: [-11, -21, 31], propL: [CARNET, w], turnL: [Math.PI + 0.2, 0.35, 0.06], R: done ? [30, 8, 16] : [-7 + 9 * line, 1 - 2 * w + 1.2 * sin(u * 26), 26],     // pages tournées vers lui
            prop: [CRAYON, 0], turn: [0, -0.3, done ? -0.5 : -0.75], gaze: done ? [0, 0] : [-0.5, 1.6], face: done ? "smirk" : "focused", lean: done ? 0 : -3 } } },
    torche: { T: 6.5, f: (u, T, c) => { const a = 0.55 * sin(u * 1.5)
        return { R: [31, 2, 18], prop: [TORCHE, 0], turn: [0.12, 0, a], beam: ramp(u, 0.5, 0.6) * (1 - ramp(u, T - 0.6, T - 0.5)) * (u > 0.8 && u < 0.88 ? 0 : 1), gaze: [1, -a * 2], face: "focused", lean: 4 } } },
    indice: { T: 5, f: (u, T, c) => { const down = pulse(u, 1, 2.6, 0.5)
        return { R: mix([30, 6, 18], [32, -20, 22], down), prop: [PLOT, 0], turn: [0.35 + 0.3 * sin(u), 0, 0], sy: 1 - 0.14 * down, sx: 1 + 0.08 * down, gaze: [1, 1 + down], face: u > 3 ? "smirk" : "focused", lean: 5 * down, fx: u > 2.9 && u < 3.1 ? ["!", 34, 22, 0.3] : null } } },
    preuve: { T: 5, f: (u, T, c) => ({ R: [35, 13, 20], prop: [SACHET, 0], turn: [0.7 * sin(u * 1.7), 0, 0.12 * sin(u * 3.1)], gaze: [1, -0.4], face: u > 2.6 ? "smirk" : "peer", lean: 4 }) },
    plaque: { T: 3.6, f: (u, T, c) => { const k = ramp(u, 0.1, 0.35)
        return { R: mix([20, -12, 20], [28, 2, 27], k), prop: [PLAQUE, 0], turn: [1.4 * (1 - ramp(u, 0.2, 0.5)), -0.05, 0], face: "annoyed", gaze: [0, 0], fx: u > 0.55 && u < 0.6 ? ["eclat", 33, 18, 0.5] : null } } },
    menottes: { T: 4.5, f: (u, T, c) => ({ R: [32, 14, 16], prop: [MENOTTES, 0], turn: [0.4, 0, u < T - 1 ? u * 9 : 0], face: "smirk", gaze: [0.6, -0.5] }) },
    jumelles: { T: 6, f: (u, T, c) => { const s = sin(u * 1.1), up = ramp(u, 0.2, 0.6) * (1 - ramp(u, T - 0.6, T - 0.2)), e = c.eye(3, 0.5, 30)
        return { R: mix([30, -8, 16], e, up), L: mix([-30, -8, 16], [e[0] - 25, e[1], e[2]], up), prop: [JUMELLES, 0], turn: [0.12 * s, 0, 0], tall: 0.6, gaze: [s, 0], face: "surprised", hush: true } } },
    telephone: { T: 7, f: (u, T, c) => { const talk = sin(u * 13) + sin(u * 8.3) > 0.2 && (u % 3) > 1.1
        return { R: [25, 2, 20], prop: [COMBINE, 0], turn: [0.3, 0, 0.12 + 0.05 * sin(u * 2)], face: talk ? "talk" : (u % 3) < 1 ? "bored" : "", gaze: [-0.6, (u % 3) < 1 ? -0.8 : 0.3], lean: 3, sy: 1 + (talk ? 0.02 : 0) } } },
    journal: { T: 9, f: (u, T, c) => { const peek = pulse(u, 5, 6.5, 0.25), v = (u % 1.5) / 1.5, x = v < 0.82 ? v / 0.82 : 1 - (v - 0.82) / 0.18, row = Math.floor(u / 1.5) % 3      // ligne après ligne, sans sortir de la page
        return { R: [23, -18 - 2 * peek, 29], L: [-14, -18 - 2 * peek, 29], prop: [JOURNAL, 0], turn: [0, 0.16, 0.02 * sin(u * 1.7)], yaw: 0, gaze: peek > 0.5 ? [0, -0.6] : [0.9 * x - 0.45, 1 + 0.3 * row], face: peek > 0.5 ? "peer" : "bored" } } },

    // --- pause
    tasse: { T: 6.5, f: (u, T, c) => { const s = Math.max(pulse(u, 1, 2.3, 0.35), pulse(u, 3.6, 5, 0.35))
        return { R: mix([31, 0, 17], [15, -1, 30], s), prop: [TASSE, 0.55 * ramp(u, 1.4, 5)], turn: [0.2, -0.8 * s, 0.1 * s], face: s > 0.6 ? "blink" : u > 5 ? "smirk" : "", gaze: [0.7, 0.4], sy: 1 + 0.03 * s,
            fx: s < 0.2 && c.every(0.45) ? ["vapeur", 24, 12, 0.9, 0, 12] : null } } },
    donut: { T: 6.5, f: (u, T, c) => { const s = Math.max(pulse(u, 0.8, 1.5, 0.2), pulse(u, 2.3, 3, 0.2), pulse(u, 3.8, 4.5, 0.2)), k = u < 1.15 ? 0 : u < 2.65 ? 0.42 : u < 4.15 ? 0.75 : 1.3, chew = u > 1.4 && s < 0.4 && u < 5.8
        return { R: mix([30, -4, 18], [10, -8, 28], s), prop: u < 4.4 ? [DONUT, k] : null, turn: [0.25, 0, 0], face: s > 0.6 ? "bite" : chew ? (sin(u * 15) > 0 ? "chewA" : "chewB") : "happy", gaze: [0.6, 0.8],
            sy: chew ? 1 + 0.025 * sin(u * 15) : 1, fx: s > 0.8 && c.every(0.09) ? ["miette", 6 + c.rand(-5, 5), -4, 0.6, c.rand(-40, 40), 30, -260] : null } } },
    fleur: { T: 5, f: (u, T, c) => { const s = pulse(u, 1, 2.6, 0.4)
        return { R: mix([31, -2, 18], [17, -16, 28], s), prop: [FLEUR, 0], turn: [0.3, 0, 0.25 * s + 0.08 * sin(u * 2)], face: s > 0.5 ? "blink" : u > 2.6 ? "happy" : "", gaze: [0.8, 0], sy: 1 + 0.05 * s, fx: u > 2.6 && c.every(0.6) ? ["coeur", c.rand(-16, 16), 26, 1.3, 0, 22] : null } } },
    parapluie: { T: 8, f: (u, T, c) => ({ R: [21, 15, 5], prop: [PARAPLUIE, 0], turn: [u * 0.35, 0, 0.12 + 0.05 * sin(u * 2)], face: "bored", gaze: [0.4, -1], rain: true }) },
    micro: { T: 7, f: (u, T, c) => { const b = sin(u * 5)
        return { R: [15, -13, 29], prop: [MICRO, 0], turn: [0, -0.35, 0.35], L: [-32, 6 + 9 * b, 14], face: sin(u * 9) > -0.2 ? "sing" : "happy", gaze: [0, -0.4], lean: 4 * sin(u * 2.5), sy: 1 + 0.04 * abs(b), fx: c.every(0.5) ? ["note", c.rand(-30, 30), 24, 1.4, c.rand(-10, 10), 24] : null } } },
    ballon: { T: 9, f: (u, T, c) => { const k = ramp(u, 0.2, 1.4), fly = u > 1.5 && u < T - 0.5
        return { R: [25, 12, 8], prop: u < T - 0.5 ? [BALLON, Math.max(0.12, k)] : null, turn: [0.3 * sin(u), 0, 0.08 * sin(u * 1.4)], lift: fly ? 115 + 14 * sin(u * 1.5) : 0, drift: 16 * sin(u * 0.8), face: u < 1.4 ? "chewA" : fly ? (u < 2.6 ? "surprised" : "happy") : "surprised", gaze: [0.5, fly ? 1 : -1],
            fx: u > T - 0.5 && u < T - 0.42 ? ["eclat", 25, 46, 0.3] : null } } },

    // --- gestes
    hat: { T: 1.8, f: (u, T) => ({ tip: 11 * pulse(u, 0.45, 1.35, 0.2), R: [25, 24 + 11 * pulse(u, 0.45, 1.35, 0.2), 8], face: "smirk", lean: 2 * pulse(u, 0.3, 1.2) }) },
    wave: { T: 2.4, f: (u, T) => ({ R: [35 + 5 * sin(u * 9), 20, 10], face: "happy", gaze: [0, 0], lean: 2 * sin(u * 4) }) },
    chin: { T: 4, f: (u, T, c) => ({ R: [16, -9 + sin(u * 4), 27], face: "focused", gaze: [-0.8, -1], fx: c.every(1.1) ? ["?", c.rand(-14, 14), 36, 1.1, 0, 14] : null }) },
    shrug: { T: 1.8, f: (u, T) => { const k = pulse(u, 0.1, 1.6, 0.2); return { L: [-33, -4 + 8 * k, 12], R: [33, -4 + 8 * k, 12], sy: 1 + 0.06 * k, face: "bored" } } },
    hips: { T: 3.5, f: (u, T) => ({ L: [-27, -12, 14], R: [27, -12, 14], face: "annoyed", sy: 1.03 }) },
    salut: { T: 1.8, f: (u, T) => ({ R: mix([30, 0, 16], [22, 16, 22], pulse(u, 0.1, 1.5, 0.15)), sy: 1.05, face: "neutral", gaze: [0, 0] }) },
    facepalm: { T: 3, f: (u, T) => ({ R: mix([28, -6, 16], [9, 5, 28], pulse(u, 0.2, 2.6, 0.2)), sy: 1 - 0.05 * pulse(u, 0.3, 2.6), face: "asleep", lean: -3 }) },
    applaudit: { T: 2.6, f: (u, T, c) => { const k = 7 * abs(sin(u * 9)); return { L: [-5 - k, -8, 29], R: [7 + k, -8, 29], face: "happy", fx: c.every(0.35) ? ["eclat", c.rand(-10, 12), 2, 0.25] : null } } },
    muscles: { T: 2.8, f: (u, T, c) => { const k = 0.5 + 0.5 * sin(u * 6); return { L: [-32, 8 + 5 * k, 10], R: [32, 8 + 5 * k, 10], sx: 1.06 + 0.04 * k, face: "smirk", gaze: [1, 0] } } },
    oui: { T: 1.4, f: (u, T) => ({ sy: 1 - 0.09 * Math.max(0, sin(u * 11)), sx: 1 + 0.05 * Math.max(0, sin(u * 11)), gaze: [0, 1.4 * sin(u * 11)] }) },
    non: { T: 1.4, f: (u, T) => ({ gaze: [1.1 * sin(u * 12), 0], yaw: 0.45 * sin(u * 12), face: "annoyed" }) },

    // --- corps
    baille: { T: 3.2, f: (u, T) => { const k = pulse(u, 0.2, 2.6, 0.7); return { sy: 1 + 0.24 * k, sx: 1 - 0.09 * k, L: k > 0.35 ? [-32, 16 * k, 8] : null, R: k > 0.35 ? [32, 16 * k, 8] : null, face: k > 0.3 ? "yawn" : "bored" } } },
    etire: { T: 3, f: (u, T) => { const k = pulse(u, 0.2, 2.6, 0.5); return { tall: 1.1 * k, L: [-24, 24 * k, 6], R: [24, 24 * k, 6], lean: 9 * k * sin(u * 2.4), face: "blink" } } },
    eternue: { T: 3, f: (u, T, c) => { const a = ramp(u, 0.2, 1.5), hit = u > 1.55
        return { sy: hit ? 0.76 + 0.24 * ramp(u, 1.7, 2.2) : 1 + 0.2 * a, sx: hit ? 1.2 - 0.2 * ramp(u, 1.7, 2.2) : 1 - 0.07 * a, lean: hit ? 4 : -7 * a, face: hit ? (u < 2.1 ? "bite" : "bored") : a > 0.5 ? "yawn" : "blink", gaze: [0, 0], burst: u > 1.55 && u < 1.62,
            fx: hit && u < 1.8 ? ["goutte", 8, -2, 0.7, c.rand(20, 130), c.rand(-20, 70), -300] : null } } },
    rit: { T: 2.8, f: (u, T) => ({ sy: 1 + 0.06 * sin(u * 19), sx: 1 - 0.04 * sin(u * 19), face: "laugh", lean: 3 * sin(u * 3), L: [-22, -13, 20], R: [22, -13, 20] }) },
    danse: { T: 7, f: (u, T, c) => { const b = u * 5.2, s = sin(b)
        return { lean: 9 * s, sy: 1 + 0.09 * sin(b * 2), sx: 1 - 0.05 * sin(b * 2), L: [-32, 4 - 14 * s, 12], R: [32, 4 + 14 * s, 12], gaze: [s, 0], face: u < T - 0.8 ? "bored" : "smirk", fx: c.every(0.55) ? ["note", c.rand(-34, 34), 28, 1.4, c.rand(-8, 8), 22] : null } } },
    toupie: { T: 1.9, f: (u, T) => ({ yaw: 0.24 + ramp(u, 0.25, 1.6) * Math.PI * 4, sy: 1 + 0.08 * pulse(u, 0.2, 1.6), sx: 1 - 0.05 * pulse(u, 0.2, 1.6), face: u > 1.5 ? "distorted" : "surprised" }) },
    frisson: { T: 2, f: (u, T, c) => ({ shake: 1.4, sy: 0.96, L: [-14, -12, 24], R: [15, -12, 24], face: "chewB", gaze: [0, 0], fx: c.every(0.5) ? ["vapeur", 8, -2, 0.7, 14, 8] : null }) },
    hoquet: { T: 3.4, f: (u, T) => { const k = (u % 1.1) / 1.1, j = k < 0.12; return { sy: j ? 1.16 : 1, sx: j ? 0.94 : 1, hop: j && u % 1.1 < 0.03 ? 120 : 0, face: j ? "surprised" : "annoyed" } } },
    saute: { T: 1.6, f: (u, T) => ({ sy: u < 0.3 ? 0.74 : 1, sx: u < 0.3 ? 1.16 : 1, hop: u > 0.3 && u < 0.34 ? 430 : 0, face: u > 0.3 ? "happy" : "focused" }) },
    epie: { T: 4.5, f: (u, T) => ({ gaze: [u % 1.5 < 0.75 ? -1 : 1, 0], sy: 0.86, sx: 1.07, face: "peer", lean: u % 1.5 < 0.75 ? -5 : 5 }) },
    jongle: { T: 7, f: (u, T, c) => { const a = i => (u * 1.05 + i / 3) % 1, h = i => { const p = a(i), side = Math.floor(u * 1.05 + i / 3) % 2 ? 1 : -1; return [side * (24 - 48 * p), 2 + 150 * p * (1 - p), 22] }
        return { L: [-27, -3 + 3 * sin(u * 6.6), 20], R: [27, -3 - 3 * sin(u * 6.6), 20], juggle: u > 0.4 && u < T - 0.3 ? [h(0), h(1), h(2)] : null, gaze: [sin(u * 6.6), -1.2], face: "focused" } } },
    amoureux: { T: 3.4, f: (u, T, c) => ({ face: "happy", gaze: [0, 0], sy: 1 + 0.05 * abs(sin(u * 5)), fx: c.every(0.4) ? ["coeur", c.rand(-26, 26), 24, 1.3, 0, 26] : null }) },
    idee: { T: 2.6, f: (u, T, c) => ({ R: u > 0.5 ? [30, 22, 14] : [16, -9, 27], sy: u > 0.5 && u < 0.8 ? 1.14 : 1, face: u > 0.5 ? "surprised" : "focused", fx: u > 0.55 && u < 0.6 ? ["!", 0, 44, 1.6] : null }) },

    // --- ce qui se passe à l'écran (Media.qml). c.show : beat (temps fort 0-1), loud (volume 0-1), beats (compteur), paused, bang, side (où est l'image)
    dj: { T: 1e9, f: (u, T, c) => { const m = c.show, b = m.beat, s = m.beats % 2 ? 1 : -1, bar = Math.floor(m.beats / 8), g = djMove
        // Un geste choisi est tenu jusqu'à la phrase suivante (8 temps, 3 s au moins) : il n'hésite pas.
        if (u < g.at) { g.at = 0; g.n = 0; g.bar = bar } else if (bar !== g.bar && u - g.at > 3) { g.at = u; g.n++; g.bar = bar }
        const v = u - g.at, k = [0, 1, 2, 0, 3, 1, 4][g.n % 7]
        const L = [-25, 0, 33], R = [25, 0, 33], o = { L: L, R: R, tall: 0.5, sy: 1 - 0.075 * b, sx: 1 + 0.05 * b, lean: 4 * s, gaze: [0.5 * s, 1.1], face: "bored", yaw: -0.2 }
        if (k === 0) { o.R = [25 + 5 * sin(v * 19) * ramp(v, 0.4, 0.7), 0, 33]; o.gaze = [0.9, 1.4]; o.face = "focused" }                              // il scratche
        if (k === 1) { o.R = [32, 22 + 9 * b, 12]; o.face = "smirk"; o.gaze = [0, 0] }                                                         // une main en l'air
        if (k === 2) { o.L = [-27, 5, 12]; o.lean = -8 - 2 * b; o.face = "blink" }                                                              // il écoute au casque
        if (k === 3) { o.L = [-6, 0, 33 + 2 * sin(v * 6)]; o.R = [6, 0, 33 - 2 * sin(v * 5)]; o.gaze = [0, 1.6]; o.face = "focused" }                        // il triture la table
        if (k === 4) { o.L = [-31, 20 + 10 * b, 12]; o.R = [31, 20 + 10 * b, 12]; o.face = "happy"; o.gaze = [0, 0]; o.lean = 7 * s }
        if (m.paused) { o.face = u % 3 < 1.5 ? "bored" : "annoyed"; o.gaze = [0, 0]; o.L = [-26, 0, 33]; o.R = [26, 0, 33]; o.lean = 0 }
        else if (c.every(0.85)) c.emit("note", c.rand(-40, 40), c.rand(26, 40), 1.4, c.rand(-10, 10), 24)
        return o } },
    disco: { T: 1e9, f: (u, T, c) => { const m = c.show, b = m.beat, n = m.beats, s = n % 2 ? 1 : -1, k = Math.floor(n / 8) % 4, col = [[1.35, 0.6, 1.1], [0.6, 1.2, 1.4], [1.35, 1.15, 0.5], [1, 0.7, 1.45], [0.65, 1.35, 0.8]][n % 5]     // plein disco (Pet.rave)
        const o = { tall: 0.5, yaw: -0.2, sy: 1 - 0.11 * b, sx: 1 + 0.08 * b, lean: 9 * s, face: "happy", gaze: [0, 0], tint: [col[0], col[1], col[2], 0.22 + 0.2 * b], tip: 2 * b, free: true }
        if (k === 0) { if (s > 0) { o.R = [33, 32 + 3 * b, 12]; o.L = [-25, 0, 30] } else { o.L = [-33, 32 + 3 * b, 12]; o.R = [25, 0, 30] } o.gaze = [0.8 * s, -1]; o.face = "smirk" }      // le doigt vers la boule, d'un côté puis de l'autre
        if (k === 1) { o.L = [-31, 18 + 14 * b, 12]; o.R = [31, 18 + 14 * b, 12]; o.face = "laugh" }                                     // les deux poings en l'air
        if (k === 2) { o.R = [25 + 5 * sin(u * 21), 0, 33]; o.L = [-31, 22 + 9 * b, 12]; o.gaze = [0.8, 1.3]; o.face = "focused" }        // il scratche
        if (k === 3) { o.L = [-32, 20 + 13 * s, 12]; o.R = [32, 20 - 13 * s, 12]; o.lean = 12 * s; o.face = "devour" }                    // la vague
        if (c.every(0.45)) c.emit(["note", "etoile"][n % 2], c.rand(-44, 44), c.rand(26, 44), 1.2, c.rand(-20, 20), 34)
        return o } },
    lacher: { T: 3.4, f: (u, T, c) => { const go = u > 1                                                                       // clic : il fait monter, puis lâche tout
        if (c.at(1)) { c.push(0, 170); for (let i = 0; i < 9; i++) c.emit(["etoile", "eclat", "note"][i % 3], c.rand(-46, 46), c.rand(10, 40), 1.2, c.rand(-90, 90), c.rand(60, 150), -160) }
        return { L: go ? [-31, 26 + 5 * sin(u * 20), 12] : [-25, 0, 33], R: go ? [31, 26 + 5 * sin(u * 20 + 1), 12] : [22 + 6 * sin(u * 34), 0, 33], tall: 0.5, sy: go ? 1.05 : 1 - 0.16 * u, face: go ? "laugh" : "focused", gaze: [0, go ? 0 : 1.4], shake: go ? 0 : u, yaw: -0.2, free: true, party: go ? 1 : 0 } } },
    drop: { T: 7, f: (u, T, c) => { const b = c.show.beat, s = c.show.beats % 2 ? 1 : -1                                            // le drop : il explose de joie, à sa façon
        if (c.at(0.02)) { c.push(0, 230); for (let i = 0; i < 8; i++) c.emit(i % 2 ? "etoile" : "eclat", c.rand(-46, 46), c.rand(10, 40), 1.1, c.rand(-90, 90), c.rand(70, 160), -170) }
        else if (b > 0.93 && u > 0.6 && c.landed(0.3)) c.push(0, 120)
        if (c.every(0.5)) c.emit("note", c.rand(-44, 44), c.rand(26, 40), 1.1, c.rand(-20, 20), 30)
        return { L: [-31, 20 + 11 * b, 12], R: [31, 20 + 11 * b, 12], tall: 0.5, sy: 1 - 0.1 * b, sx: 1 + 0.06 * b, lean: 8 * s, face: u < 4.5 ? "laugh" : "smirk", gaze: [0, 0], yaw: -0.2, free: true } } },
    canape: { T: 1e9, f: (u, T, c) => { const m = c.show, v = u % 4.2, n = Math.floor(u / 4.2)
        if (m.paused && m.since > 1.2) c.seen("pause")
        const o = { R: [38, 16, 9], prop: [POPCORN, 0], turn: [0.3, 0, 0.05 * sin(u)], back: m.paused ? 0 : 1, gaze: [0, 0], face: "bored", sy: 1 + 0.012 * sin(u * 1.7) }
        if (m.paused) { o.face = m.since % 7 < 4.5 ? "annoyed" : "bored"; if (m.since > 1.5 && c.every(3)) c.emit("points", 0, 44, 1.4, 0, 8); return o }
        if (u < 1.6) return o
        if (n % 6 === 5) { o.sy = 1 + 0.06 * sin(u * 19); o.sx = 1 - 0.04 * sin(u * 19); o.lean = 3 * sin(u * 3); return o }                      // il se marre
        if (v > 0.6 && v < 0.8) o.R = [37, 21, 9]                                                                         // hop, un popcorn en l'air, gobé au vol
        if (c.at(n * 4.2 + 0.75)) for (let i = 0; i < 2; i++) c.emit("popcorn", 33 + 3 * i, 26, 0.72, -46 - 6 * i, 118 + 12 * i, -270)
        if (v > 1.42 && v < 1.6) { o.sy = 1.09; o.sx = 0.96 } else if (v > 1.6 && v < 2.8) o.sy = 1 + 0.022 * sin(u * 15)
        return o } },
    chut: { T: 2.6, f: (u, T, c) => { const k = ramp(u, 0.3, 0.8) * (1 - ramp(u, 1.8, 2.2))                                   // dérangé en plein film
        if (c.at(0.4)) c.emit("!", 0, 46, 0.9, 0, 10)
        return { R: [38, 16, 9], prop: [POPCORN, 0], turn: [0.3, 0, 0], back: u < 1.8 || c.show.paused ? 0 : 1, face: "annoyed", gaze: [0, 0], lean: 2 * k * sin(u * 14) } } },
    frayeur: { T: 2, f: (u, T, c) => {                                               // gros bruit soudain : le popcorn vole
        if (c.at(0.02)) { c.push(0, 260); c.emit("!", 0, 48, 0.9, 0, 12) }
        if (c.at(0.05)) for (let i = 0; i < 9; i++) c.emit("popcorn", 34 + c.rand(-4, 4), 26, 1, c.rand(-80, 50), c.rand(90, 190), -330)
        return { R: [39, 21, 9], prop: [POPCORN, 0], turn: [0.3, 0, 0.3 * sin(u * 26) * (1 - u / T)], back: c.show.paused ? 0 : 1, face: "surprised", shake: u < 1.2 ? 1.6 : 0, free: true } } },

    // --- bords des fenêtres (Perch.qml)
    rebord: { T: 8, f: (u, T, c) => { const k = ramp(u, 0, 0.5) * (1 - ramp(u, T - 0.5, T)), s = -c.side, w = sin(u * 2.4), spit = u > 4.2 && u < 4.9      // assis au bord, il regarde en bas
        if (c.at(4.6)) c.emit("goutte", 12 * s, 6, 1.6, 34 * s, 40, -260)
        return { sy: 1 - 0.17 * k, sx: 1 + 0.08 * k, lean: k * (5 * s + 1.6 * w), yaw: 0.35 * s * k, L: [-27, -13, 14], R: [27, -13, 14], gaze: [0.8 * s, u > 2 ? 1.6 : 0.6], face: spit ? "talk" : u > 4.9 && u < 6.6 ? "focused" : "bored", tall: 0 } } },
    suspendu: { T: 9.5, f: (u, T, c) => { const w = u * 2.6, late = u > 6.4, slip = u > 7.6, end = u > T - 0.3, a = 0.9 + 0.5 * ramp(u, 0.3, 2)      // pendu par les bras au bord du haut
        if (late && c.every(0.45)) c.emit("goutte", c.rand(-20, 20), 20, 0.7, c.rand(-40, 40), 30, -240)
        return { free: true, lift: end ? 0 : c.hang, drift: 24 * a * Math.cos(w), lean: -5 * a * sin(w - 0.5), sy: 1.12 + 0.03 * sin(w * 2), sx: 0.94, tall: 0, shake: slip ? 1 : 0,
            L: slip ? [-30, 4 + 10 * sin(u * 16), 12] : [-28 - 3 * a * sin(w), 32, 6], R: end ? [28, 20, 10] : [28 - 3 * a * sin(w), 32, 6], face: slip ? "terror" : late ? "scared" : u < 1.2 ? "focused" : "bored", gaze: [0, late ? 1.4 : -0.6] } } },
    vide: { T: 0.9, f: (u, T, c) => { if (c.at(0.2)) c.emit("!", 24, 34, 0.7, 6, 10)                                     // plus rien sous lui : il regarde en bas, puis il tombe
        return { gaze: [0, u < 0.2 ? 0 : 2], face: u < 0.2 ? "surprised" : "terror", sy: 1.08, sx: 0.96, tall: 0, shake: u > 0.25 ? 1.4 : 0, L: [-32, 6 + 14 * sin(u * 40), 8], R: [32, 6 - 14 * sin(u * 40), 8] } } },
    // --- son arrivée, au démarrage du PC : il suinte du plafond (Pet.arrive), tombe, s'étale, se reforme, et son chapeau le rejoint
    entree: { T: 9, f: (u, T, c) => { if (c.at(2.3)) c.letgo()
        const k = ramp(u, 0.15, 1.3), late = u > 2.3
        return { free: true, fade: ramp(u, 0.1, 0.2), big: 0.3 + 0.7 * k, shake: u > 1.8 && !late ? 1.2 : 0, lid: -1, face: late ? "scared" : "bored", gaze: late ? [0, -1] : [sin(u * 4), -0.6],
            fx: u < 2.2 && c.every(0.3) ? ["goutte", c.rand(-26, 26) * k, -8, 0.9, 0, -10, -420] : null } } },
    arrivee: { T: 4.3, f: (u, T, c) => { if (u < 1) c.puddle(); if (c.at(2.6)) c.push(0, 190)
        const k = (u - 0.7) / 1.7, on = u - 2.4, up = u > 2.65 && u < 3.7                                                     // le chapeau descend, il le suit des yeux, et le reçoit
        return { free: true, lid: k < 0 ? -1 : Math.min(1, k), L: up ? [-32, 22, 10] : null, R: up ? [32, 22, 10] : null, face: u < 1.1 ? "blink" : on < 0 ? "surprised" : on < 0.2 ? "blink" : up ? "happy" : "bored",
            gaze: u > 1.1 && on < 0 ? [0.9 * sin(k * 11) * (1 - k), -1.4] : [0, 0], sy: on > 0 && on < 0.14 ? 0.84 : 1, sx: on > 0 && on < 0.14 ? 1.1 : 1 } } },
    // --- l'état du PC (Pulse.qml). c.pc : { charge, heat }
    batterie: { T: 6, f: (u, T, c) => { const look = pulse(u, 0.4, 5.4, 0.4), jolt = pulse(u, 2.1, 3.1, 0.1), low = c.pc.charge < 0.12     // il montre sa pile presque vide, et la secoue
        return { R: [30 + 2.5 * jolt * sin(u * 38), -2 + 9 * look + 3 * jolt * sin(u * 38), 22], prop: [PILE, c.pc.charge], turn: [0.3 * sin(u * 1.3), 0, 0.08 + 0.3 * jolt * sin(u * 38)], face: u > 3.2 ? (low ? "scared" : "annoyed") : "bored", gaze: u > 3.4 ? [0, 0] : [0.9, -0.3], lean: 3 * look,
            fx: u > 3.2 && u < 3.3 ? ["?", 26, 40, 1.1, 4, 10] : null } } },
    recharge: { T: 3.8, f: (u, T, c) => { const go = ramp(u, 0.35, 0.75), on = u > 0.75 && u < 2.6, k = on ? ramp(u, 0.75, 2.2) : 0                 // il se branche tout seul, et gonfle
        return { R: mix([42, 2, 18], [35, -6, 18], go), prop: u < 2.9 ? [PRISE, 0] : null, turn: [0, 0, 0.12 * (1 - go)], L: on ? [-32, 8 + 5 * sin(u * 45), 12] : null, face: u < 0.75 ? "focused" : u < 1.1 ? "surprised" : on ? "puff" : "happy", gaze: u < 0.75 ? [1, 0.6] : [0, 0],
            shake: on ? 1.2 : 0, big: 1 + 0.24 * k * (1 - ramp(u, 2.5, 2.9)), tint: on && u % 0.4 < 0.1 ? [1.25, 1.2, 0.7, 0.8] : null, tip: on ? 2 + 2 * abs(sin(u * 20)) : 0,
            fx: on && c.every(0.1) ? ["eclat", c.rand(8, 30), c.rand(-16, 20), 0.4, c.rand(-60, 60), c.rand(10, 70)] : null } } },
    ventilo: { T: 9, f: (u, T, c) => { const k = pulse(u, 0.3, T - 0.4, 0.4), w = sin(u * 1.4)                                                    // l'air dans la figure
        return { R: [33, -7 + 3 * w, 27], prop: [VENTILO, u * 17], turn: [-0.75 + 0.12 * w, 0, 0.12], L: u > 4 && u < 6.5 ? [-16, 15, 28] : null, face: u % 4.5 > 3.6 ? "bored" : "blink", gaze: [0.8, 0], lean: -4 * k, tip: k * (1.5 + 1.5 * abs(sin(u * 23))),
            fx: c.every(0.28) ? ["vapeur", c.rand(-20, 4), c.rand(4, 26), 0.6, -95, 14] : null } } },
    bouillir: { T: 5.2, f: (u, T, c) => { const k = pulse(u, 0, T, 0.9), b = abs(sin(u * 11))                                                     // une bouilloire : le chapeau sert de couvercle
        return { shake: 1 + 1.6 * k, sy: 1 + 0.07 * k * sin(u * 27), sx: 1 - 0.06 * k * sin(u * 27), tip: 9 * k * b, face: u < 0.6 ? "distorted" : "devour", gaze: [0, -0.8], tint: [1.4, 0.5, 0.35, 0.85 * k], L: [-31, 8 + 6 * sin(u * 31), 10], R: [31, 8 - 6 * sin(u * 31), 10],
            fx: c.every(0.08) ? [c.rand(0, 1) < 0.72 ? "vapeur" : "goutte", c.rand(-18, 18), 26, 0.8, c.rand(-50, 50), c.rand(40, 90), c.rand(0, 1) < 0.7 ? 0 : -120] : null } } },
    manette: { T: 1e9, f: (u, T, c) => { const v = u % 24, rage = v > 15 && v < 17, win = v > 21.5, s = sin(u * 2.3) + 0.6 * sin(u * 3.7), q = rage ? sin(u * 40) : 0                   // il joue avec toi, dans son coin
        if (c.at(0.05)) c.seen("manette")
        return { R: [13 + 1.5 * s, -13 + 1.5 * q + (win ? 9 : 0), 30], L: [-13 + 1.5 * s, -13 - 1.5 * q + (win ? 9 : 0), 30], propL: [MANETTE, 0.8 * sin(u * 9)], turnL: [Math.PI + 0.06 * s, win ? 0.1 : 0.5, 0.13 * s + 0.1 * q], lean: 5 * s, face: rage ? "annoyed" : win ? "happy" : v > 9 && v < 10 ? "bored" : "focused", gaze: win || rage ? [0, -0.2] : [0.25 * s, v > 9 && v < 10 ? 0 : 1.3],
            shake: rage ? 1 : 0, sy: win ? 1 + 0.08 * abs(sin(u * 9)) : 1, fx: win && c.every(0.4) ? ["etoile", c.rand(-26, 26), 28, 0.9, c.rand(-20, 20), 24] : rage && c.every(0.5) ? ["vapeur", c.rand(-14, 14), 30, 0.7, 0, 22] : null } } },
    discret: { T: 2.6, f: (u, T, c) => { if (c.at(0.05)) c.emit("!", 24, 34, 0.7, 6, 10)                                                       // micro ou caméra : il se ratatine
        return { face: u < 0.5 ? "surprised" : "scared", gaze: u < 0.5 ? [0, 0] : [sin(u * 6), 0], R: u > 0.9 ? [5, -7, 30] : null, sy: u < 0.5 ? 1.1 : 0.94 } } },
    chuchote: { T: 3.6, f: (u, T, c) => ({ R: [5, -7, 30], face: u > 0.7 && u < 2.8 && sin(u * 17) > 0 ? "talk" : "peer", gaze: [0.9 * sin(u * 1.9), 0], lean: 3 * sin(u * 1.9), fx: u > 0.8 && c.every(0.9) ? ["points", 18, 24, 0.8, 6, 10] : null }) },
    libre: { T: 1.9, f: (u, T, c) => { if (c.at(0.5)) { c.push(0, 170); c.emit("vapeur", 0, 8, 0.9, 0, 18) }                                      // la voie est libre : il se redéploie
        return { face: u < 0.5 ? "peer" : "happy", gaze: [0, 0], free: true, L: u > 0.5 ? [-32, 20, 10] : null, R: u > 0.5 ? [32, 20, 10] : null } } },
    // --- le courrier et les rappels (Bell.qml)
    courrier: { T: 5, f: (u, T, c) => { const k = Math.min(1, u / 1.4), far = 1 - k, got = u >= 1.4, read = ramp(u, 1.8, 2.3)                        // une lettre tombe du haut de l'écran, il l'attrape au vol
        if (c.at(1.4)) { c.take(LETTRE); c.emit("eclat", 27, 40, 0.4, 0, 20) }
        return { air: got ? null : { id: LETTRE, x: 27 + 46 * far * sin(k * 10), y: 33 + (c.top + 10) * far, rot: 0.7 * far * Math.cos(k * 10) }, R: u < 0.7 ? null : mix([27, 28, 16], [25, -17, 31], read), prop: got ? [LETTRE, 0] : null, turn: [0.15 * sin(u * 2), 0, got ? 0.3 * (1 - read) + 0.08 * sin(u * 3) : 0],
            gaze: got ? [0.7 * read, read > 0.5 ? (u > 3.8 ? 0 : 1.3) : -1] : [0.5 + 0.8 * far * sin(k * 10), -1.5], face: u < 1.4 ? "surprised" : u < 1.8 ? "happy" : u < 3.8 ? "peer" : "smirk", sy: u > 1.1 && u < 1.6 ? 1.1 : 1, tall: got ? 0 : 0.7 } } },
    facteur: { T: 6, f: (u, T, c) => { const dig = pulse(u, 0.5, 1.4, 0.25), give = ramp(u, 1.4, 1.9), hat = pulse(u, 2.2, 3.1, 0.25)                    // il fouille sa sacoche et te tend ta lettre
        return { L: [-30, -4, 19], propL: [SACOCHE, 0], turnL: [0.2, 0, 0.06 * sin(u * 2) + 0.12 * dig * sin(u * 24)], R: u < 0.5 ? null : mix([-18, -8, 30], [24, -16 + 1.5 * sin(u * 4), 32], give), prop: u > 1.3 ? [LETTRE, 0] : null, turn: [0.12 * sin(u * 1.6), 0, 0.12], tip: 5 * hat,
            face: u < 1.4 ? "focused" : u > 2.2 && u < 3.4 && sin(u * 16) > 0 ? "talk" : u > 4.6 ? "smirk" : "bored", gaze: u < 1.4 ? [-1, 1.3] : [0, 0], lean: -4 * dig } } },
    ouvre: { T: 3.4, f: (u, T, c) => { const k = ramp(u, 0.2, 0.55)                                                                                // clic sur la lettre : elle s'ouvre
        if (c.at(0.55)) for (let i = 0; i < 6; i++) c.emit(i % 2 ? "coeur" : "etoile", 24 + c.rand(-6, 6), -2, 1.5, c.rand(-34, 34), c.rand(40, 80), -40)
        return { R: [24, -17, 32], prop: [LETTRE, k], turn: [0, 0, 0.06 * sin(u * 5)], face: u < 0.55 ? "focused" : u < 1.1 ? "surprised" : "happy", gaze: u < 1.1 ? [0.7, 1.2] : [0, 0], sy: 1 + (u > 0.55 ? 0.03 * sin(u * 9) : 0) } } },
    rappel: { T: 1e9, f: (u, T, c) => { const v = u % 7, wave = v > 5.4 ? sin((v - 5.4) * 12) : 0, k = ramp(u, 0, 0.4)                               // sa pancarte, jusqu'à ce qu'on clique
        if (c.at(0.1)) c.push(0, 150)
        return { free: true, R: [30, -8 + 12 * k + 2 * wave, 18], L: [-30, -8 + 12 * k - 2 * wave, 18], prop: [PANCARTE, 0], turn: [0, 0, 0.012 * sin(u * 1.7) + 0.045 * wave], yaw: -0.2, lean: 2.5 * wave, face: v < 1.4 && sin(u * 16) > 0 ? "talk" : wave ? "annoyed" : "bored", gaze: v > 3 && v < 4.4 ? [0, -1.4] : [0, 0] } } },
    compris: { T: 2.2, f: (u, T, c) => { if (c.at(0.1)) c.push(0, 180)
        return { free: true, R: u < 1.7 ? [27, 21, 15] : null, face: "happy", gaze: [0, 0], tip: 3 * pulse(u, 0.4, 1.4, 0.3) } } },
    // --- le boulot (Work.qml). c.desk(x, y, z) : un point du bureau, tourné comme lui ; o.screen : 0 il code, 1 plantage, 2 ça compile
    bureau: { T: 1e9, f: (u, T, c) => { const s = c.side, build = c.show.build, D = c.desk, v = u % 31, beat = Math.floor(u * 9)
        const o = { tall: 0.85, yaw: 0.5 * s - 0.2, L: D(-11, 21, 31), R: D(7, 21, 31), face: "focused", gaze: [0.3 * s, 1.2], sy: 1 + 0.01 * sin(u * 1.8), screen: build ? 2 : 0 }
        if (build) {                                                                                                       // ça compile : rien d'autre à faire qu'attendre
            c.seen("compile"); const w = c.show.since % 16
            o.L = [-9, -1, 31]; o.R = D(12, 21 + 2.2 * Math.max(0, sin(u * 11)) * (u % 2.4 < 1.2 ? 1 : 0), 31); o.lean = -5; o.face = w > 12 && w < 14.5 ? "yawn" : "bored"; o.gaze = [0.6 * sin(u * 0.7), w < 6 ? 1.1 : -0.6]
            if (c.every(2.6)) c.emit("points", 0, 40, 1.6, 0, 8)
            return o
        }
        const key = (i, k) => 21 + k * Math.max(0, sin(u * 21 + i * 2.6)), hop_ = i => 3.5 * sin(beat * 2.4 + i * 1.9)
        const type = k => { o.L = D(-10 + hop_(0), key(0, k), 31); o.R = D(6 + hop_(1), key(1, k), 31); if (c.every(0.42)) c.emit(["accolade", "fin", "chevron", "virgule"][Math.floor(c.rand(0, 4))], 14 * s + c.rand(-12, 12), 4, 1.5, c.rand(-9, 9), 26) }
        if (v < 7) type(4)
        else if (v < 10.5) { o.R = [10, -1, 31]; o.lean = 5; o.face = ""; o.gaze = [-0.5 * s, -1]; if (c.every(1.7)) c.emit("?", 4, 46, 1.2, 0, 9) }            // il réfléchit
        else if (v < 17) { type(4); o.gaze = [0.3 * s + 0.4 * sin(u * 2), 1.2] }
        else if (v < 20.5) { const sip = pulse(v, 18, 19.8, 0.4); o.R = mix([26, -2, 24], [15, 6, 31], sip); o.prop = [TASSE, 0.3]; o.turn = [0, 0.3 * sip, 0.5 * sip]; o.face = sip > 0.5 ? "blink" : "bored"; o.gaze = [0, 0.4] }
        else if (v < 27) { type(7); o.face = "annoyed"; o.shake = v > 24 ? 0.7 : 0; o.lean = 4 * s }                                                             // il s'énerve sur le clavier
        else if (v < 28.6) { if (v - 27 < 0.05) c.emit("!", 0, 46, 0.9, 0, 10); o.face = "happy"; o.gaze = [0, 0]; o.R = [29, 22 + 3 * sin(u * 16), 12] }                 // ça marche !
        else { o.L = [-29, 18, 10]; o.R = [29, 18, 10]; o.sy = 1.08; o.face = "yawn"; o.gaze = [0, 0] }
        return o } },
    plantage: { T: 5.6, f: (u, T, c) => { const s = c.side, D = c.desk, hit = u > 1.3 && u < 3.5, k = Math.max(0, sin((u - 1.3) * 11))        // on l'a dérangé : tout plante
        if (c.at(0.02)) { c.push(0, 200); c.emit("!", 0, 48, 0.9, 0, 12) }
        if (hit && c.every(0.285)) for (let i = 0; i < 2; i++) c.emit("eclat", 14 * s + c.rand(-10, 10), -2, 0.5, c.rand(-70, 70), c.rand(40, 120), -200)
        if (u > 0.6 && u < 4.4 && c.every(0.16)) c.emit("vapeur", 14 * s + c.rand(-7, 7), 0, 1.1, c.rand(-8, 8), 30)
        const o = { tall: 0.85, yaw: 0.5 * s - 0.2, screen: u < 4.3 ? 1 : 0, free: true, gaze: [0.3 * s, 1.1] }
        if (u < 1.3) { o.L = [-26, 12, 14]; o.R = [26, 12, 14]; o.face = "terror"; o.stare = 1.2 }
        else if (hit) { o.L = D(-10, 23 + 13 * k, 31); o.R = D(6, 23 + 13 * k, 31); o.face = "annoyed"; o.shake = 1.6; o.sy = 1 - 0.07 * (1 - k) }
        else if (u < 4.3) { o.L = D(-10, 21, 31); o.R = D(6, 21, 31); o.face = "bored"; o.gaze = [0, 0] }
        else { o.L = D(-10, 21, 31); o.R = D(6, 21, 31); o.face = "smirk"; o.gaze = [0, 0]; if (c.at(4.32)) c.emit("etoile", 14 * s, 6, 0.8, 0, 30) }
        return o } },
    // Un mot de passe est attendu : il se retourne, le cadenas dans le dos, et ne regarde pas. Enfin, presque.
    mdp: { T: 1e9, f: (u, T, c) => { const v = (u - 1.6) % 8, late = u > 1.6, peek = late ? ramp(v, 4.2, 4.7) * (1 - ramp(v, 6, 6.5)) : 0, back = ramp(u, 0.75, 1.5), bored = u > 40, s = c.side
        if (c.at(0.05)) c.emit("!", 0, 46, 0.9, 0, 10)
        if (peek > 0.9 && c.every(0.45)) c.emit("goutte", -14 * s, 22, 0.7, -35 * s, 40, -220)
        if (bored && peek === 0 && c.every(3)) c.emit("points", 0, 46, 1.4, 0, 8)
        const tap = peek ? 0 : Math.max(0, sin(u * 7)) * (v > 1 && v < 3 ? 1 : 0), y = -9 + 0.8 * sin(u * 1.7)
        return { R: [2 * s, y, 33], prop: [CADENAS, 0], turn: [0.18 * sin(u * 1.2), 0, 0.05 * sin(u * 1.9)], L: [-15, y + 3 + 3 * tap, 30], yaw: s * (2.8 * back - 1.95 * peek) - 0.2 * back,
            lean: s * 4 * peek, sy: 1 + 0.012 * sin(u * 1.9) + 0.05 * peek, tall: 0, face: u < 0.75 ? "surprised" : peek > 0.2 ? "peer" : "bored", gaze: peek > 0.2 ? [-0.9 * s, 0.2] : [0, 0] } } },
    // Il ne dira rien : cadenas sur la bouche, et non de la tête.
    motus: { T: 3, f: (u, T, c) => { const on = ramp(u, 0.5, 0.85) * (1 - ramp(u, 2.5, 2.8)), no = on > 0.9 ? sin((u - 0.85) * 8.5) : 0
        if (c.at(0.85)) { c.push(0, 60); c.emit("eclat", 11, 2, 0.5, 30, 30); c.emit("eclat", -11, 2, 0.5, -30, 30) }
        return { L: mix([-20, -10, 30], [0, -15, 33], on), propL: [CADENAS, 0], turnL: [0, 0, 0.05 * no], R: mix([22, -8, 24], [12, -12, 31], on), lean: 6 * no, face: "annoyed", gaze: [0.8 * no, 0], tall: 0 } } },
    // La clé entre dans la serrure, tourne, et ça s'ouvre. Le cadenas est de trois quarts, la clé dans l'axe du trou.
    deverrouille: { T: 3.6, f: (u, T, c) => { const inn = ramp(u, 0.75, 1.15), twist = ramp(u, 1.3, 1.6), open = ramp(u, 1.68, 1.8), joy = ramp(u, 2.05, 2.4), A = 0.8, n = [sin(A), 0, Math.cos(A)]
        if (c.at(1.68)) { c.push(0, 110); for (let i = 0; i < 5; i++) c.emit(i % 2 ? "etoile" : "eclat", c.rand(-14, 14), 12, 0.9, c.rand(-70, 70), c.rand(50, 120), -160) }
        const lock = [-9, -15 + 1.5 * twist * (1 - open), 28], far = 21 - 13 * inn, key = [lock[0] + n[0] * far, lock[1] + 4.6, lock[2] + n[2] * far]
        return { L: mix(lock, [-31, 15 + 3 * sin(u * 13), 15], joy), propL: [CADENAS, open], turnL: [A * (1 - joy), 0, 0.12 * sin(u * 13) * joy], R: mix(key, [31, 15 + 3 * sin(u * 13 + 1), 15], joy), prop: [CLE, 0.25 * twist * (1 - joy)], turn: [-(Math.PI / 2 - A) * (1 - joy), 0, 0.7 * joy],
            face: open < 0.5 ? "focused" : "happy", gaze: open < 0.5 ? [0, 1.3] : [0, 0], lean: 2 * twist * (1 - open), tall: 0, free: true } } },
    // git push : il prend son commit à bout de bras, force, se tasse, et le propulse vers le cloud.
    push: { T: 4.8, f: (u, T, c) => { const go = u > 2.75, n = clamp(Math.floor((u - 0.6) / 0.6), 0, 2), pump = u > 0.6 && u < 2.4 ? Math.pow(Math.max(0, sin((u - 0.6) / 0.6 * Math.PI)), 0.7) : 0, crouch = ramp(u, 2.35, 2.6) * (1 - ramp(u, 2.68, 2.78)), shot = ramp(u, 2.66, 2.8), out = ramp(u, 0, 0.45)
        if (!go && u > 0.7 && c.every(0.4)) c.emit("goutte", u % 0.8 < 0.4 ? -24 : 24, 24, 0.7, u % 0.8 < 0.4 ? -45 : 45, 55, -240)
        if (c.at(2.75)) { c.ship(1); c.push(0, 210); for (let i = 0; i < 5; i++) c.emit("vapeur", c.rand(-18, 18), -18, 0.7, c.rand(-70, 70), c.rand(0, 20)) }
        if (c.at(3.7)) c.emit("etoile", 20, 30, 0.9, 10, 30)
        if (go) { const k = ramp(u, 3.35, 3.6), w = 3 * sin(u * 13) * k; return { R: mix([8, 27, 24], [30, 17 + w, 14], k), L: mix([-8, 27, 24], [-30, 17 + w, 14], k), sy: 1 + 0.16 * (1 - ramp(u, 2.8, 3.2)), face: k > 0.5 ? "happy" : "surprised", gaze: [0, k > 0.5 ? 0 : -1.8], free: true, tall: 0 } }
        const y = -17 + 6 * out + (5 + 2.5 * n) * pump + 3 * crouch + 23 * shot
        return { R: [0, y, 35], prop: [COLIS, 0], turn: [0.35 * (1 - shot), 0, 0.05 * sin(u * 31) * pump], L: [-14, y + 1, 31], sy: 1 + 0.07 * pump - 0.24 * crouch + 0.2 * shot, sx: 1 - 0.03 * pump + 0.13 * crouch, shake: 0.8 * pump + 0.7 * crouch,
            face: u < 0.5 ? "bored" : pump > 0.4 || crouch > 0.3 ? "puff" : "focused", gaze: [0, 0.9 - 1.6 * shot], tall: 0 } } },
    // Plus personne : il prend une grande inspiration, puis gonfle (la suite est dans Seek.qml).
    gonfle: { T: 1.2, f: (u, T, c) => { const k = ramp(u, 0.1, 0.65); return { big: 1 + 0.45 * k, sx: 1 + 0.12 * k, sy: 1 + 0.08 * k, face: "puff", gaze: [0, 0], shake: 1.2 * k, free: true } } },

    // Aperçu du repas dans la bibliothèque (le vrai est dans Pet.qml : feast).
    repas: { T: 3.2, f: (u, T, c) => { const k = ramp(u, 0.1, 0.4) * (1 - ramp(u, 1.6, 1.7)), full = u > 1.7 && u < 2.3, e = ramp(u, 2.3, 2.6)
        if (c.at(2.3)) for (const s of [-1, 1]) c.emit("etoile", 14 * s, 6, 1, 45 * s, 70, -120)
        if (u < 1.6 && c.every(0.06)) c.emit(c.rand(0, 1) < 0.5 ? "eclat" : "vapeur", 70, c.rand(-14, 40), 0.35, -170, c.rand(-30, 30))
        return { big: 1 + 0.4 * k + (full ? 0.45 : 0), sx: full ? 1.3 + 0.05 * sin(u * 17) : u > 2.3 ? 1.22 - 0.22 * e : 1 + 0.1 * k, sy: full ? 1.15 : u > 2.3 ? 0.76 + 0.24 * e : 1 + 0.12 * k,
            face: u < 0.15 ? "surprised" : u < 1.7 ? "devour" : full ? "puff" : e < 0.6 ? "blink" : "happy", gaze: [u < 1.7 ? 1 : 0, 0], lean: 6 * k, shake: u > 0.5 && u < 1.6 ? 0.8 : 0 } } },

    // --- réactions : on lui prend, on lui casse, on l'embête (c.at(t) : vrai une seule fois, à l'instant t)
    rends: { T: 60, f: (u, T, c) => { const l = c.loose; if (!l) return { face: "annoyed" }          // il réclame son bien
        const d = Math.hypot(l[0], l[1]) || 1, s = Math.sign(l[0]) || 1, h = [l[0] / d * 38 + s * 4, clamp(l[1] / d * 38, -8, 34), 20]
        if (u > 1 && c.every(1.5)) c.push(s * 40, 230)
        return { R: s > 0 ? h : null, L: s < 0 ? h : null, tall: l[1] > 40 ? 0.7 : 0, lean: 7 * s, gaze: [clamp(l[0] / 60, -1, 1), clamp(-l[1] / 50, -1.4, 1.4)], face: u < 0.6 ? "surprised" : "annoyed" } } },
    merci: { T: 1.4, f: (u, T, c) => { if (c.at(0.1)) c.emit("coeur", 14, 26, 1.1, 0, 24); return { face: "happy", sy: 1 + 0.08 * abs(sin(u * 9)) } } },
    // Reposé après avoir été secoué : il titube, des étoiles autour de la tête.
    etourdi: { T: 4.2, f: (u, T, c) => { const k = 1 - ramp(u, 2.6, 3.8), a = u * 6.5
        if (k > 0.3 && c.every(0.85)) c.push(c.rand(0, 1) < 0.5 ? -75 : 75, 90)
        return { mode: u < 3.3 ? 6 : 1, open: u * 1.1, lean: 15 * k * sin(u * 3.4), sy: 1 - 0.07 * k * abs(sin(u * 3.4)), face: u < 3.8 ? "distorted" : "annoyed", gaze: [0, 0], free: true,
            fx: k > 0 && c.every(0.09) ? ["etoile", 27 * Math.cos(a), 44 + 7 * sin(a), 0.32, 0, 0] : null } } },
    // Secoué trop fort : il se retient, se retient... et non.
    malade: { T: 6, f: (u, T, c) => { const out = u > 2.2 && u < 3.5, green = ramp(u, 0, 0.4) * (1 - ramp(u, 3.6, 5)), gulp = u < 2.2 ? Math.pow(abs(sin(u * 4.2)), 4) : 0
        return { mode: u < 1.1 ? 6 : 1, open: u, face: u < 2.2 ? "puff" : out ? "devour" : u < 4.6 ? "bored" : "smirk", gaze: out ? [0.6, 1.2] : [0, 0.5], lean: out ? 13 : 5 * sin(u * 3) * (1 - ramp(u, 1.2, 2)), shake: u < 2.2 ? 0.8 : out ? 1.5 : 0,
            sy: 1 + 0.09 * gulp - (out ? 0.1 : 0), sx: 1 + 0.08 * gulp, tint: [0.62 + 0.38 * (1 - green), 1.05, 0.42 + 0.58 * (1 - green), 0.85 * green], L: u < 2.2 ? [-10, -8, 26] : null, R: u < 2.2 ? [12, -8, 26] : null,
            fx: out && c.every(0.05) ? ["vomi", 16 + c.rand(-3, 3), -2, 0.75, c.rand(50, 120), c.rand(10, 70), -420] : u > 3.7 && u < 4.4 && c.every(0.35) ? ["vapeur", 8, 30, 0.8, 0, 18] : null } } },
    chute: { T: 2.6, f: (u, T, c) => ({ face: "distorted", gaze: [0, 1], free: true }) },
    brule: { T: 2.4, f: (u, T, c) => { if (c.at(0)) { c.push(0, 300); for (let i = 0; i < 6; i++) c.emit("goutte", 22 + c.rand(-6, 8), 4, 0.8, c.rand(-50, 70), c.rand(20, 90), -300) }
        return { prop: [TASSE, 1], R: [33, 2, 18], turn: [0.2, 0, -0.9], face: u < 1 ? "bite" : "annoyed", shake: u < 1 ? 1.2 : 0, gaze: [1, 0.6], fx: u < 1.2 && c.every(0.3) ? ["vapeur", 10, 2, 0.8, 8, 20] : null } } },
    vole_bouchee: { T: 2.6, f: (u, T, c) => { if (c.at(0)) for (let i = 0; i < 5; i++) c.emit("miette", 30 + c.rand(-5, 5), 4, 0.7, c.rand(-50, 50), 40, -280)
        return { R: [30, -4, 18], prop: [DONUT, 0.75], turn: [0.25, 0, 0], gaze: [u < 1.2 ? 0.8 : 0, u < 1.2 ? 0.8 : 0], face: u < 1.2 ? "surprised" : "annoyed" } } },
    panne: { T: 3.4, f: (u, T, c) => { const hit = u > 1.2 && u < 1.5 || u > 1.7 && u < 2; return { R: [31, 2 + (hit ? 3 : 0), 18], prop: [TORCHE, 0], turn: [0.12, 0, hit ? 0.4 : 0.1], beam: u > 2.2 ? 1 : 0, face: u < 0.7 ? "surprised" : u > 2.2 ? "smirk" : "annoyed", gaze: [1, 0.3] } } },
    larsen: { T: 1.8, f: (u, T, c) => ({ R: [22, -16, 27], prop: [MICRO, 0], turn: [0, -0.35, 0.35], shake: 2, face: "distorted", gaze: [0, 0], fx: c.every(0.13) ? ["eclat", c.rand(-34, 34), c.rand(-10, 36), 0.3] : null }) },
    raccroche: { T: 2.4, f: (u, T, c) => { if (c.at(0.3)) c.emit("?", 0, 40, 1.2, 0, 10); return { R: [32, 0, 24], prop: [COMBINE, 0], turn: [0.6, 0, -0.3], face: u < 1.2 ? "surprised" : "annoyed", gaze: [1, 0.4] } } },
    sursaut: { T: 2, f: (u, T, c) => { if (c.at(0)) { c.push(0, 330); c.emit("!", 0, 46, 0.9, 0, 12) } return { face: u < 1.1 ? "surprised" : "annoyed", gaze: [0, 0], free: true } } },
    eblouit: { T: 2, f: (u, T, c) => ({ R: [28, 2, 27], prop: [PLAQUE, 0], turn: [0.5 * sin(u * 9), -0.05, 0], face: "smirk", gaze: [0, 0], fx: c.every(0.22) ? ["eclat", 28 + c.rand(-7, 7), 9 + c.rand(-8, 8), 0.3] : null }) },
    pollen: { T: 3, f: (u, T, c) => ({ R: [26, -6, 27], prop: [FLEUR, 0], turn: [0.3, 0, 0.2 * sin(u * 12)], face: u < 1.6 ? "yawn" : u < 2.1 ? "bite" : "bored", sy: u < 1.6 ? 1 + 0.12 * u / 1.6 : u < 2.1 ? 0.78 : 1, burst: u > 1.6 && u < 1.65, fx: u < 1.5 && c.every(0.2) ? ["miette", 24 + c.rand(-8, 8), 10, 0.8, c.rand(-20, 20), 20] : null }) },
    rafale: { T: 6, f: (u, T, c) => ({ R: [15, 20, 5], prop: [PARAPLUIE, 0], turn: [u * 2, 0, 0.15 * sin(u * 3)], lift: u < 4.6 ? 40 + 190 * ramp(u, 0, 2) * (1 - ramp(u, 2.6, 4.6)) : 0, drift: 90 * sin(u * 1.3), face: u < 2 ? "surprised" : "happy", gaze: [0, u < 2 ? 1.2 : 0], fx: u < 2 && c.every(0.18) ? ["vapeur", c.rand(-20, 20), -28, 0.6, 0, -30] : null }) },
    dessin: { T: 3.2, f: (u, T, c) => ({ L: [-6, -14, 31], propL: [CARNET, 1], turnL: [0.1, 0.1, 0.05 * sin(u * 5)], R: [30, 8, 16], prop: [CRAYON, 0], turn: [0, 0, -0.5], face: "smirk", gaze: [0, 0] }) },     // il te montre ses notes
    cling: { T: 1.8, f: (u, T, c) => ({ R: [35, 13, 20], prop: [SACHET, 0], turn: [1.2 * sin(u * 16) * (1 - u / T), 0, 0.5 * sin(u * 14) * (1 - u / T)], face: "annoyed", gaze: [1, -0.2], fx: u < 1 && c.every(0.2) ? ["note", 34 + c.rand(-8, 8), 12, 0.7, 0, 20] : null }) },
    rate: { T: 2.4, f: (u, T, c) => { if (c.at(0)) c.split(5, 380); return { L: [-33, 3, 14], R: [33, 3, 14], face: u < 0.7 ? "surprised" : "bored", gaze: [0, 1.3] } } },
    gobe: { T: 2.2, f: (u, T, c) => { if (c.at(0.7)) c.emit("?", 0, 40, 1.1, 0, 12); return { face: u < 0.35 ? "bite" : u < 1.1 ? (sin(u * 18) > 0 ? "chewA" : "chewB") : "surprised", gaze: [0, 0], sy: u < 0.35 ? 0.88 : 1 } } },
    degonfle: { T: 2.2, f: (u, T, c) => ({ sx: 1.15 - 0.35 * ramp(u, 0.1, 0.8) + 0.2 * ramp(u, 1.5, 2.1), sy: 1 - 0.3 * ramp(u, 0.1, 0.8) + 0.3 * ramp(u, 1.5, 2.1), shake: u < 0.8 ? 1.5 : 0, face: u < 0.8 ? "surprised" : "bored", gaze: [0, 0], fx: u < 0.8 && c.every(0.1) ? ["vapeur", 24, 6, 0.6, c.rand(30, 60), c.rand(-8, 20)] : null }) },
    chatouille: { T: 3.2, f: (u, T, c) => ({ sy: 1 + 0.09 * sin(u * 24), sx: 1 - 0.06 * sin(u * 24), lean: 8 * sin(u * 9), face: "laugh", L: [-22, -13, 20], R: [22, -13, 20], fx: c.every(0.4) ? ["goutte", c.rand(-14, 20), 12, 0.6, c.rand(-40, 40), 30, -240] : null }) },
    grille: { T: 2.8, f: (u, T, c) => ({ face: u < 0.7 ? "surprised" : "sing", gaze: [u < 0.7 ? 0 : -1, u < 0.7 ? 0 : -1], fx: u > 0.7 && c.every(0.45) ? ["note", c.rand(-6, 24), 26, 1, 8, 20] : null }) },          // pris sur le fait, il sifflote

    // --- easter eggs des formes (c.pokes : nombre de clics depuis la métamorphose)
    f_boule: { T: 4, f: (u, T, c) => { if (c.at(0)) c.push(c.side * 420, 470, -c.side * 7); else if (u > 0.3 && u < 3 && c.landed(0.2)) c.push(c.side * 60, 420 - 110 * u, -c.side * 5); return { face: u < 3 ? "distorted" : "annoyed", free: true } } },
    f_cylindre: { T: 2.8, f: (u, T, c) => { if (c.at(0.55)) c.push(0, 620); return { sy: u < 0.55 ? 1 - 0.55 * ramp(u, 0, 0.3) : u < 1 ? 1.45 : 1 + 0.18 * sin(u * 22) * (1 - ramp(u, 1.6, 2.6)), sx: u < 0.55 ? 1 + 0.3 * ramp(u, 0, 0.3) : u < 1 ? 0.82 : 1, face: u < 0.55 ? "focused" : "surprised", free: true } } },
    f_pyramide: { T: 7.5, f: (u, T, c) => { const open = ramp(u, 1, 1.5) * (1 - ramp(u, 6.6, 7)), wink = u > 4 && u < 4.18 ? 0.1 : 1        // l'oeil qui voit tout
        return { lift: u < 6.9 ? 95 + 6 * sin(u * 2) : 0, drift: 0, yaw: -0.2 + (1 - ramp(u, 0, 1)) * Math.PI * 4, mode: u > 0.95 && u < 7 ? 2 : 1, open: Math.max(0.05, open * wink), rays: ramp(u, 0.9, 2) * (1 - ramp(u, 6.3, 7)),
            tint: [1.15, 1.05, 0.42, 0.9], gaze: [c.cursor[0], c.cursor[1]], face: "asleep", fx: u > 1 && c.every(0.3) ? ["etoile", c.rand(-60, 60), c.rand(-30, 50), 0.8, 0, 12] : null } } },
    f_coeur: { T: 3.4, f: (u, T, c) => { const b = Math.pow(abs(sin(u * 5.2)), 6); return { big: 1 + 0.22 * b, face: "happy", gaze: [0, 0], fx: c.every(0.13) ? ["coeur", c.rand(-12, 12), 6, 1.4, c.rand(-70, 70), c.rand(20, 80), -20] : null } } },
    f_etoile: { T: 8, f: (u, T, c) => { if (u < 7.4 && c.landed(0.05)) { const w = c.heading(); c.push((Math.random() < 0.22 ? -w : w) * c.rand(380, 620), c.rand(240, 560)) }     // superstar
        return { rainbow: u < 7.2 || sin(u * 40) > 0 ? 0.01 + u * 1.6 : 0, face: "happy", free: true, fx: c.every(0.06) ? ["etoile", c.rand(-18, 18), c.rand(-18, 14), 0.6, 0, -10] : null } } },
    f_donut: { T: 1.8, f: (u, T, c) => { if (c.at(0)) for (let i = 0; i < 6; i++) c.emit("miette", 16 + c.rand(-6, 6), 12, 0.7, c.rand(-60, 60), 50, -300); if (c.at(1.2) && c.pokes >= 3) c.unshape(); return { face: c.pokes >= 3 ? "distorted" : "surprised", gaze: [1, -0.6], shake: u < 0.3 ? 1.5 : 0 } } },
    f_chat: { T: 2.8, f: (u, T, c) => { if (c.pokes % 5) return { face: "happy", shake: 0.6, sy: 1 + 0.03 * sin(u * 30), lean: 5 * sin(u * 2.5), fx: c.every(0.6) ? ["coeur", c.rand(-14, 14), 24, 1.2, 0, 22] : null }
        if (c.at(0)) { c.push(-c.side * -150, 320); c.emit("!", 0, 44, 0.8, 0, 12) } return { face: u < 1 ? "bite" : "annoyed", sy: 1.15, sx: 1.1, free: true } } },                       // trop de caresses : il crache
    // Pac-Man : clic -> il bleuit et te fuit ; re-clic -> mangé, plus que les yeux, qui rentrent se refaire un corps.
    f_fantome: { T: 8, f: (u, T, c) => { const white = u > 5.6 && u % 0.5 < 0.25
        return { mode: 3, open: white ? 1 : 0, tint: white ? [1.1, 1.1, 1.1, 1] : [0.12, 0.2, 1.05, 1], lift: 42 + 5 * sin(u * 9), drift: c.flee() * 120, shake: 0.7, gaze: [0, 0], face: "surprised" } } },
    f_mange: { T: 4.6, f: (u, T, c) => { if (c.at(0.01)) { c.emit("deux", -14, 40, 1.4, 0, 16); c.emit("zero", 0, 40, 1.4, 0, 16); c.emit("zero", 14, 40, 1.4, 0, 16) }
        const w = c.heading(); return { mode: u < 3.9 ? 4 : 1, lift: u < 3.7 ? 120 + 10 * sin(u * 5) : 42, drift: u < 3.7 ? w * 260 : 0, gaze: [w * 0.9, 0], face: u < 3.9 ? "surprised" : "annoyed", big: u > 3.8 && u < 4 ? 0.7 : 1 } } },
    f_canard: { T: 1.6, f: (u, T, c) => { if (c.at(0)) { c.emit("note", 14, 24, 1, 14, 22); c.emit("note", 24, 14, 1, 26, 14) } if (c.at(0.5) && c.pokes % 3 === 0) c.lay()
        return { sy: u < 0.18 ? 0.6 : 1, sx: u < 0.18 ? 1.25 : 1, face: u < 0.18 ? "blink" : u < 0.7 ? "bite" : c.pokes % 3 === 0 ? "surprised" : "bored", gaze: [0, 0] } } },
    f_cactus: { T: 6.5, f: (u, T, c) => { if (c.at(0.5)) c.tumble(); const l = c.loose                       // un virevoltant passe, silence gênant
        return { face: u > 5.4 ? "blink" : "bored", gaze: l ? [clamp(l[0] / 90, -1, 1), clamp(-l[1] / 90, -1, 1)] : [0, 0], lean: 4 * sin(u * 1.4), fx: c.every(0.5) ? ["vapeur", c.rand(-90, 90), c.rand(-16, 30), 0.9, c.wind * 90, 4] : null } } },
    // Bombe atomique : 5 clics. Chaque clic le fissure et le fait paniquer davantage ; laissé tranquille, il se calme.
    f_champignon: { T: 7, f: (u, T, c) => { const n = Math.min(4, c.pokes), calm = ramp(u, 4.6, 5.6), hot = n / 5 * (1 - calm), beat = Math.pow(abs(sin(u * (2 + n * 0.9))), 3)
        if (c.at(0.01)) { c.emit(["quatre", "trois", "DEUX", "un"][n - 1], 0, 60, 1.3, 0, 8); if (n > 1) c.push(0, 90 + 50 * n) }
        if (n > 2 && u > 0.4 && calm === 0 && c.landed(0.1)) c.push(c.heading() * (60 + 60 * (n - 2)) * (Math.random() < 0.3 ? -1 : 1), 170 + 45 * n)      // il court partout
        if (c.at(5.7)) c.calm()
        return { mode: 5, open: hot * (0.9 + 0.35 * beat), big: 1 + 0.11 * n * (1 - calm) + 0.05 * hot * beat, shake: calm ? 0 : 0.5 * n, tint: [1.05 + 0.35 * hot, 0.45 + 0.25 * hot * beat, 0.4 - 0.2 * hot, 0.75 + 0.2 * hot], free: true,
            face: calm ? (u > 5.8 ? "yawn" : "bored") : ["surprised", "surprised", "distorted", "devour"][n - 1], gaze: calm ? [0, 0] : [sin(u * (5 + 3 * n)), n > 2 ? 0.4 * sin(u * 13) : 0],
            fx: calm ? null : c.every(0.75 / n) ? [n > 2 && c.rand(0, 1) < 0.45 ? "vapeur" : "goutte", c.rand(-22, 22), 26, 0.7, c.rand(-60, 60), 60, -220] : null } } },
    f_boum: { T: 26, f: (u, T, c) => { const k = ramp(u, 0, 2.4)
        if (c.at(0.05)) c.emit("ZERO", 0, 72, 1.6, 0, 6)
        if (u < 2.55) return { mode: 5, open: 1.1 + 2.6 * k * k, big: 1.45 + 0.5 * k, shake: 2 + 3 * k, tint: [1.4, 0.7 + 0.6 * k, 0.3 + 0.8 * k * k, 0.95], face: "devour", gaze: [0, -0.6], free: true,
            fx: c.every(0.07) ? [c.rand(0, 1) < 0.5 ? "eclat" : "vapeur", c.rand(-24, 24), c.rand(0, 30), 0.5, c.rand(-90, 90), c.rand(30, 120)] : null }
        if (c.at(2.55)) c.boom()                                   // au plus gros, sans se contracter
        if (u < 18.4) return { fade: 0, tint: [0.27, 0.26, 0.29, 1], face: "terror", free: true }
        if (c.at(18.42)) c.crash()                               // le nuage se dissipe : il retombe du ciel, carbonisé, à moitié la tête en bas
        return { free: true, face: "terror", stare: 1.5, gaze: [0.6 * sin(u * 7), -1.8], shake: 0.8,
            fx: c.every(0.07) ? [c.rand(0, 1) < 0.25 ? "eclat" : "vapeur", c.rand(-16, 16), 20, 0.8, c.rand(-12, 12), 30] : null } } },
    f_fusee: { T: 6, f: (u, T, c) => { const go = u > 1.1 && u < 2.9; if (c.at(1.1)) c.push(0, 260)
        return { shake: u < 1.1 ? 0.5 + 1.5 * u : go ? 1 : 0, sy: u < 1.1 ? 0.88 : 1, lift: go ? 900 : 0, free: true, face: u < 1.1 ? "focused" : "devour", gaze: [0, -1], fx: u < 2.6 && c.every(0.07) ? [sin(u * 50) > 0 ? "eclat" : "vapeur", c.rand(-9, 9), -28, 0.6, c.rand(-40, 40), -70] : null } } }
}
// Ce qu'il fait de lui-même quand il s'ennuie (les doublons reviennent plus souvent).
var IDEAS = ["loupe", "loupe", "carnet", "carnet", "torche", "indice", "preuve", "plaque", "menottes", "jumelles", "telephone", "journal", "journal", "tasse", "tasse", "tasse", "donut", "donut", "fleur", "parapluie",
    "micro", "ballon", "hat", "hips", "salut", "muscles", "baille", "baille", "etire", "eternue", "rit", "danse", "toupie", "frisson", "hoquet", "saute", "epie", "epie", "jongle", "idee", "applaudit"]

// Clic sur un objet tenu -> réaction ; tous peuvent aussi être volés en les tirant.
// Scènes qui sortent un décor : 1 set de DJ, 2 canapé
var SETS = { dj: 1, disco: 1, lacher: 1, drop: 1, canape: 2, chut: 2, frayeur: 2, bureau: 3, plantage: 3 }
var PROP_POKES = { 20: "frayeur", 1: "sursaut", 2: "dessin", 3: "brule", 4: "panne", 6: "cling", 7: "vole_bouchee", 9: "raccroche", 10: "rafale", 11: "eblouit", 13: "pollen", 15: "sursaut", 17: "larsen", 21: "motus", 28: "ouvre" }
// Clic sur lui pendant une scène.
var POKES = { bureau: "plantage", mdp: "motus", dj: "lacher", canape: "chut", danse: "toupie", jongle: "rate", baille: "gobe", hoquet: "sursaut", muscles: "degonfle", rit: "chatouille", etire: "chatouille", epie: "grille", amoureux: "merci", applaudit: "salut" }
// Prise de chaque objet : milieu (repère de l'objet) et rayon, pour la souris et la chute.
var GRIPS = { 1: [0, 13, 13], 2: [0, 8, 11], 3: [-7, 1, 9], 4: [3, 0, 9], 5: [0, 6, 8], 6: [0, -9, 10], 7: [-1, 7, 9], 8: [-17, 7, 16], 9: [0, 0, 10], 10: [0, 16, 22], 11: [0, 7, 9], 12: [0, -11, 10], 13: [0, 7, 11], 15: [-12, 1, 16], 16: [0, 34, 14], 17: [0, 2, 8], 18: [0, 0, 7], 19: [0, 0, 17], 20: [0, 0, 10], 21: [0, 5, 10], 22: [-4, 0, 8], 23: [0, 4, 12], 24: [-12, 0, 13], 25: [0, 12, 12], 26: [0, 4, 9], 27: [0, 0, 8], 28: [0, 5, 10], 29: [-30, 60, 30], 30: [0, -9, 10] }
// Ce qui peut tomber de son trench quand on le secoue
var POCKET = [LOUPE, CARNET, TORCHE, SACHET, DONUT, COMBINE, PLAQUE, MENOTTES, JUMELLES]
var BALLON_ID = BALLON, OEUF = 18, PELOTE = 19, CAISSE = COLIS
