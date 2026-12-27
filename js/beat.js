.pragma library
// Oreille du DJ : reçoit 12 bandes de spectre (cava) et en tire kicks, aigus et moment du morceau.
// mood : "groove", "break" (plus de basse), "montee" (ça grimpe sans basse), "noir" (silence juste avant), "drop" (la basse revient d'un coup).
var DROP = 16                                   // durée d'un drop, en temps
function make() {
    return { t: 0, refB: 4, refM: 4, refH: 4, bass: 0, mid: 0, high: 0, pb: [0, 0], ph: 0, hold: 0, total: 0, slow: 0, floor: 0, low: 0, warm: 0, silent: 0,
        kick: false, hat: false, kickAt: -9, hatAt: -9, gaps: [], beat: 0.5, mood: "groove", since: 0, rise: 0, due: -9 }
}
function turn(s, mood) { if (s.mood !== mood) { s.mood = mood; s.since = s.t } }
function feed(s, v, dt) {
    s.t += dt
    const B = Math.max(v[0], v[1], v[2], v[3]), M = (v[4] + v[5] + v[6] + v[7]) / 4, H = (v[8] + v[9] + v[10] + v[11]) / 4
    const fade = (ref, x, tau) => Math.max(ref * Math.exp(-dt / tau), x, 4), bassy = s.hold > 0.35
    s.refB = fade(s.refB, B, bassy ? 45 : 150); s.refM = fade(s.refM, M, 45); s.refH = fade(s.refH, H, 45)
    s.bass = B / s.refB; s.mid = M / s.refM; s.high = H / s.refH
    // attaques
    s.kick = s.bass > 0.4 && s.bass - Math.min(s.pb[0], s.pb[1]) > 0.18 && s.t - s.kickAt > 0.25
    s.hat = s.high > 0.25 && s.high - s.ph > 0.14 && s.t - s.hatAt > 0.09
    s.pb = [s.pb[1], s.bass]; s.ph = s.high; if (s.hat) s.hatAt = s.t
    if (s.kick) {
        const g = s.t - s.kickAt; s.kickAt = s.t
        if (g > 0.27 && g < 0.8) { s.gaps = s.gaps.concat(g).slice(-9); s.beat = s.gaps.slice().sort((a, b) => a - b)[s.gaps.length >> 1] }
    }
    // moment du morceau
    const all = B + M + H, ease = tau => 1 - Math.exp(-dt / tau)
    s.hold = Math.max(s.hold * Math.exp(-dt / 0.45), s.bass); s.total += (all - s.total) * ease(0.06); s.slow += (M + H - s.slow) * ease(0.8)
    s.silent = all < 2 ? s.silent + dt : 0
    const away = s.low, now = s.hold > 0.35
    if (now) { s.low = 0; s.warm = Math.min(60, s.warm + dt) } else s.low += dt
    if (s.silent > 4) { s.warm = 0; turn(s, "groove") }                         // morceau fini
    if (s.mood === "drop") { if (s.t - s.since > DROP * s.beat || s.low > 2.5) turn(s, "groove"); return s }
    if (now) {                                                                  // la basse revient : franche, c'est le drop ; molle, on reprend
        if (away > 3 && s.warm > 4) s.due = s.t
        if (s.t - s.due < 0.3) { if (s.bass > 0.6) { s.due = -9; turn(s, "drop") } return s }
        turn(s, "groove"); return s
    }
    if (s.low < 1.2 || s.warm < 4) return s
    if (s.mood === "groove") { turn(s, "break"); s.floor = 1e9 }
    if (s.low > 2) s.floor = Math.min(s.floor, Math.max(s.slow, 1))
    if (s.mood === "break" && s.low > 2.5 && s.slow > 1.45 * s.floor && s.slow > 0.12 * (s.refM + s.refH)) turn(s, "montee")
    if (s.mood === "montee") s.rise = Math.min(1, (s.t - s.since) / (14 * s.beat))
    if (s.low > 3 && s.silent === 0 ? s.total < 0.2 * s.slow : s.low > 3 && s.silent < 1.5) turn(s, "noir"); else if (s.mood === "noir") turn(s, "montee")
    return s
}
