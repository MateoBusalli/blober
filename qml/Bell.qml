import QtQuick
import Quickshell
import Quickshell.Io
import "../js/when.js" as When

// Le temps et le courrier : rappels, séances de concentration (pomodoro) et notifications qui arrivent.
Item {
    id: bell
    property var saved
    property var file
    property var brain
    property bool listening: true                // guette les notifications (bell.py) : leur nombre, jamais leur texte
    property int mails: 0
    property real now: Date.now()
    property var notices: []                     // ce qu'il a à te dire, sur sa pancarte : { text, again }
    readonly property var notice: notices[0] ?? null
    readonly property bool focusing: saved.focusUntil > 0
    property real restUntil: 0
    readonly property bool resting: restUntil > 0
    readonly property real remains: focusing ? saved.focusUntil - now : resting ? restUntil - now : 0
    readonly property var list: saved.reminders.map((r, i) => { const k = r.indexOf("|"); return { at: +r.slice(0, k), text: r.slice(k + 1), index: i } }).sort((a, b) => a.at - b.at)
    signal pause()                               // l'heure de la pause : il s'étale
    signal resume()                              // fin de la pause

    function say(text, again) { notices = [...notices, { text: text, again: !!again, at: Date.now() }] }
    function ack() { const n = notice; notices = notices.slice(1); if (n && n.again) begin(0) }
    function remind(at, text) { now = Date.now(); saved.reminders = [...saved.reminders, Math.round(at) + "|" + (text || "C'est l'heure !").replace(/\s+/g, " ").slice(0, 90)]; file.writeAdapter() }
    function forget(index) { saved.reminders = saved.reminders.filter((r, i) => i !== index); file.writeAdapter() }
    function begin(minutes) { now = Date.now(); restUntil = 0; notices = notices.filter(n => !n.again); if (minutes > 0) saved.focus = Math.min(180, minutes); saved.focusUntil = now + saved.focus * 60000; file.writeAdapter() }
    function stop() { saved.focusUntil = 0; restUntil = 0; file.writeAdapter(); resume() }
    function later(minutes) { now = Date.now(); restUntil = 0; saved.focusUntil = now + minutes * 60000; file.writeAdapter(); resume() }
    function endRest(ask) { restUntil = 0; resume(); if (ask) say("Pause finie. On s'y remet ?", true) }
    // Une phrase tapée dans sa bulle. Rend vrai si c'était pour lui, pas pour l'IA.
    function hear(text) {
        const w = When.parse(text, Date.now()); if (!w) return false
        brain.error = ""
        if (w.kind === "reminder") { remind(w.at, w.text); const d = new Date(w.at); brain.answer = "Noté. " + String(d.getHours()).padStart(2, "0") + "h" + String(d.getMinutes()).padStart(2, "0") + (d.toDateString() === new Date().toDateString() ? "" : " demain") + " : " + (w.text || "je te fais signe") + "." }
        else if (w.kind === "focus") { begin(w.minutes); brain.answer = "On s'y met : " + saved.focus + " minutes. Je bosse à côté." }
        else if (w.kind === "stop") { stop(); brain.answer = "Séance arrêtée." }
        else brain.answer = "Quand ça ? Par exemple : rappelle-moi dans 20 minutes de sortir le linge."
        return true
    }
    Timer {
        interval: 1000; repeat: true; triggeredOnStart: true; running: bell.focusing || bell.resting || bell.saved.reminders.length > 0 || bell.notices.some(n => n.again)
        onTriggered: {
            bell.now = Date.now()
            const due = bell.list.filter(r => r.at <= bell.now)
            if (due.length) { const gone = due.map(r => r.index); bell.saved.reminders = bell.saved.reminders.filter((r, i) => !gone.includes(i)); bell.file.writeAdapter(); for (const r of due) bell.say(r.text) }
            if (bell.focusing && bell.remains <= 0) { bell.saved.focusUntil = 0; bell.restUntil = bell.now + bell.saved.rest * 60000; bell.file.writeAdapter(); bell.pause() }
            else if (bell.resting && bell.remains <= 0) bell.endRest(true)
            if (bell.notice && bell.notice.again && bell.now - bell.notice.at > 300000) bell.notices = bell.notices.slice(1)
        }
    }
    Process {
        running: bell.listening
        command: ["python3", Quickshell.shellPath("scripts/bell.py")]
        stdout: SplitParser { onRead: line => { if (line === "mail") bell.mails++ } }
    }
}
