.pragma library
// Comprend « rappelle-moi dans 20 minutes de sortir le linge », « rappelle-moi à 18h30 », « pomodoro 25 », sans IA.
var WORDS = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, quinze: 15, vingt: 20, trente: 30, quarante: 40, cinquante: 50 }
var NUM = "(\\d+|" + Object.keys(WORDS).join("|") + ")"
function num(s) { return WORDS[s.toLowerCase()] || +s }
// Durée en secondes et morceau de texte reconnu, ou null.
function span(text) {
    let m = text.match(/\b(?:une |1 )?demi[- ]heure\b/i); if (m) return { s: 1800, bit: m[0] }
    m = text.match(new RegExp("(?:^|\\s)" + NUM + "\\s*quarts? d['’]heure", "i")); if (m) return { s: 900 * num(m[1]), bit: m[0] }
    m = text.match(new RegExp("(?:^|\\s)" + NUM + "\\s*h(?:eures?)?(?:\\s*et\\s*(demie|quart)|\\s*(\\d{1,2})(?:\\s*min(?:utes?)?)?)?(?![a-zà-ÿ0-9])", "i"))
    if (m) return { s: 3600 * num(m[1]) + (m[2] ? (m[2].toLowerCase() === "quart" ? 900 : 1800) : 60 * (+m[3] || 0)), bit: m[0] }
    m = text.match(new RegExp("(?:^|\\s)" + NUM + "\\s*(min(?:utes?)?|mn|sec(?:ondes?)?|s)(?![a-zà-ÿ0-9])", "i"))
    if (m) return { s: num(m[1]) * (/^s/i.test(m[2]) ? 1 : 60), bit: m[0] }
    return null
}
function tidy(text) {
    const t = text.replace(/\s+/g, " ").trim().replace(/^[,:;.\s-]+|[,;:\s]+$/g, "").replace(/^(?:de\s+|d['’]\s*|que\s+|qu['’]\s*|pour\s+)/i, "").trim()
    return t ? t[0].toUpperCase() + t.slice(1) : ""
}
function parse(text, now) {
    const t = text.trim()
    if (/^(stop|arr[êe]te|annule|fin)\b.*\b(pomodoro|concentration|focus)\b/i.test(t)) return { kind: "stop" }
    if (/^(?:lance |démarre |demarre )?(?:un |une |le |la )?(?:pomodoro|concentration|focus)\b/i.test(t)) { const d = span(t), n = t.match(/\d+/); return { kind: "focus", minutes: d ? Math.max(1, Math.round(d.s / 60)) : n ? +n[0] : 0 } }
    const call = t.match(/^(?:(?:tu )?peux[- ]tu |tu peux )?(?:me )?(rappell?e(?:r|s)?|rappel|pr[ée]vien[st]?|pr[ée]venir)(?:[- ]moi)?\b/i)
    if (!call) return null
    const rest = t.slice(call[0].length)
    const hour = rest.match(/(?:^|\s)(demain\s+)?(?:à|a|vers)\s+(\d{1,2})\s*(?:h(?:eures?)?|:)\s*(\d{2})?(?!\d)(\s+demain)?/i)
    if (hour && +hour[2] < 24 && +(hour[3] || 0) < 60) {
        const at = new Date(now); at.setHours(+hour[2], +(hour[3] || 0), 0, 0)
        if (hour[1] || hour[4] || at.getTime() <= now) at.setDate(at.getDate() + 1)
        return { kind: "reminder", at: at.getTime(), text: tidy(rest.replace(hour[0], " ")) }
    }
    const inside = rest.match(/(?:^|\s)dans(?=\s)/i), d = inside ? span(rest.slice(inside.index + inside[0].length)) : null
    if (d && d.s > 0) { const cut = inside.index + inside[0].length; return { kind: "reminder", at: now + d.s * 1000, text: tidy(rest.slice(0, inside.index) + " " + rest.slice(cut).replace(d.bit, " ")) } }
    return { kind: "unclear" }
}
function left(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 3600 ? Math.floor(s / 3600) + " h " + String(Math.floor(s % 3600 / 60)).padStart(2, "0") : s >= 60 ? Math.ceil(s / 60) + " min" : s + " s" }
function digits(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0") }
