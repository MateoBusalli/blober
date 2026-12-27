import QtQuick
import "../js/jelly.js" as Jelly
import "../js/scenes.js" as Scenes

// Plus personne devant le PC : il gonfle jusqu'à couvrir l'écran et cherche aux jumelles. Au premier signe de vie, il sursaute et redevient petit.
// La souris et le clavier passent au travers : rien n'est bloqué.
Item {
    id: seek
    property var host
    property bool manual: false                  // avancé à la main (vignettes)
    property string phase: ""                    // "", swell, grow, seek, doze, found, shrink
    property real t: 0
    property real clock: 0
    property real cell: 2 * host.cell
    property rect from
    property rect body
    property real unit: 0.5                      // taille du visage, en cases
    property point eye: Qt.point(0, 0)
    property point goal: Qt.point(0, 0)
    property real nextGoal: 0
    property real nextBlink: 2
    property real lid: 0
    property var pull: ({ x: 0, y: 0, lens: 0 })          // vitesses du regard et des jumelles
    readonly property bool gliding: Math.abs(pull.x) + Math.abs(pull.y) + Math.abs(pull.lens) > 0.012
    property real lens: 0                        // jumelles devant les yeux
    property real shock: 0
    property real bang: 0
    property real wobble: 0
    readonly property bool hides: phase !== "" && phase !== "swell"
    readonly property real big: Math.min(height / cell * 0.0185, width / cell * 0.0118)
    signal did(string name)
    // Pause forcée : le même étalement, mais il reste là, les yeux mi-clos, avec un compte à rebours. Clavier et souris s'arrêtent sur lui.
    property bool rest: false
    property string countdown: ""
    signal skip()
    signal later()
    readonly property bool shows: rest && phase === "seek"
    property bool demo: false                    // aperçu : ne prend ni souris ni clavier
    readonly property bool blocks: !demo && rest && phase === "seek"
    function lie() { if (phase || !host.pet.body) return false; start(); rest = phase !== ""; return rest }
    function rise() { if (!rest) return; rest = false; if (phase === "swell") { host.pet.gesture = ""; phase = "" } else if (phase) { phase = "shrink"; t = 0; lid = 0; lens = 0 } }

    function start() {
        const p = host.pet; if (phase || !p.body || p.body.grab) return
        p.gesture = ""; p.nextScene = ""; p.form = ""; p.formUntil = 0; p.chosen = false; p.goalX = -1; p.hop = ""; p.slide = -1; p.loose = null; p.meltUntil = 0
        phase = "swell"; t = 0; lens = 0; shock = 0; bang = 0; eye = Qt.point(0, 0); lid = 0; pull = { x: 0, y: 0, lens: 0 }; goal = Qt.point(0, 0)
        if (!p.asleep) p.startScene("gonfle")
    }
    function found() { if (rest) return; if (phase === "swell") { host.pet.gesture = ""; phase = "" } else if (phase === "grow" || phase === "seek" || phase === "doze") { phase = "found"; t = 0; lid = 0; did("trouve") } }
    function stop() { phase = ""; t = 0; rest = false }
    function spring(t, f, d) { return t <= 0 ? 0 : 1 - Math.exp(-d * t) * (Math.cos(f * t) + d / f * Math.sin(f * t)) }
    function lay(k, wide, high) {                // k : 0 cube, 1 tout l'écran (avec de la marge : aucun bord visible)
        const a = from, W = width * 1.14, H = height * 1.2, w = a.width + (W - a.width) * wide, h = a.height + (H - a.height) * high
        const cx = a.x + a.width / 2 + (width / 2 - a.x - a.width / 2) * k, cy = a.y + a.height / 2 + (height / 2 - a.y - a.height / 2) * k
        body = Qt.rect(cx - w / 2, cy - h / 2, w, h); unit = 0.5 + (big - 0.5) * Math.max(0, Math.min(1.1, (wide + high) / 2))
    }
    // Ressort sans rebond : il part et s'arrête en douceur, même si la cible change en route.
    function ease(name, v, goal, w, dt) { const s = pull[name], a = v - goal, k = Math.exp(-w * dt), j = (s + w * a) * dt; const n = Object.assign({}, pull); n[name] = (s - w * j) * k; pull = n; return goal + (a + j) * k }
    function advance(dt) {
        if (!phase) return
        t += dt; clock += dt
        const p = host.pet, soft = (v, g, s) => v + (g - v) * (1 - Math.exp(-s * dt))
        if (phase === "swell") {
            if (t < (p.asleep ? 0.05 : 0.7) || !p.body) return
            const X = p.body.p.map(q => q.x), Y = p.body.p.map(q => q.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y)
            from = Qt.rect(x0 * p.px, height - (p.lift + y1) * p.px, (x1 - x0) * p.px, Math.max(10, y1 - y0) * p.px); phase = "grow"; t = 0
        }
        if (phase === "grow") {
            lay(spring(t, 4, 8), spring(t, 6.5, 6), spring(t - 0.06, 6.5, 6)); wobble = 3.5 * Math.max(0, 1 - t / 1.3)
            if (t > 1.2) { phase = "seek"; t = 0; nextGoal = 0.9; did(rest ? "repos" : "cherche") }
        } else if (phase === "seek") {
            lay(1, 1, 1); wobble *= Math.exp(-6 * dt); lens = ease("lens", lens, !rest && t > 0.25 ? 1 : 0, 6, dt)
            if (t > nextGoal) { const last = goal.x; goal = Qt.point(last > 0 ? -0.35 - 0.65 * Math.random() : 0.35 + 0.65 * Math.random(), Math.random() * 1.6 - 0.8); nextGoal = t + 1.9 + 1.7 * Math.random() }
            eye = Qt.point(ease("x", eye.x, goal.x, 4.2, dt), ease("y", eye.y, goal.y, 4.2, dt))
            if (clock > nextBlink + 0.13) nextBlink = clock + 2 + 4 * Math.random()
            lid = soft(lid, clock > nextBlink ? 1 : rest ? 0.5 : 0, rest ? 12 : 40); if (rest) wobble = soft(wobble, 0.8, 4)
            if (t > 90 && !rest) { phase = "doze"; t = 0 }                        // personne : il pique du nez, et l'image se repose aussi
        } else if (phase === "doze") {
            lid = soft(lid, 1, 2); lens = ease("lens", lens, 0, 2, dt); eye = Qt.point(ease("x", eye.x, 0, 1.6, dt), ease("y", eye.y, 0.9, 1.6, dt))
        } else if (phase === "found") {
            lay(1, 1, 1); lens = Math.max(0, lens - dt * (1 + 9 * t)); eye = Qt.point(soft(eye.x, 0, 14), soft(eye.y, 0, 14)); lid = 0
            shock = Math.min(1.12, spring(t, 16, 11)); bang = Math.max(0, spring(t - 0.08, 15, 10)); wobble = 2.5 * Math.exp(-5 * t)
            if (t > 1.15) { phase = "shrink"; t = 0 }
        } else if (phase === "shrink") {
            const back = Math.max(0, 1 - spring(t, 4, 11)); lay(back, back, back); wobble = 2.5; bang = Math.max(0, bang - 6 * dt)
            if (t > 0.6) {
                phase = ""; if (!p.body) return
                p.gesture = ""; p.shown = ""; p.airTime = 0; p.body = Jelly.make((from.x + from.width / 2) / p.px, Math.max(0, (height - from.y - from.height / 2) / p.px - p.lift - 23)); p.startled = p.clock + 0.9; p.nextIdea = p.clock + 6; p.tick(0.001)
            }
        }
    }
    FrameAnimation { running: !!seek.phase && !seek.manual && seek.phase !== "doze" && (seek.phase !== "seek" || seek.gliding || seek.t < 1.5); onTriggered: seek.advance(Math.min(0.04, frameTime)) }
    Timer { interval: seek.rest ? 66 : 33; repeat: true; running: !seek.manual && ((seek.phase === "seek" && !seek.gliding && seek.t >= 1.5) || (seek.phase === "doze" && seek.t < 8));      // endormi : image figée, plus rien à calculer
        onTriggered: seek.advance(interval / 1000) }

    ShaderEffect {
        anchors.fill: parent
        visible: seek.hides
        fragmentShader: "../shaders/seek.frag.qsb"
        readonly property real c: seek.cell
        readonly property size dims: Qt.size(width / c, height / c)
        readonly property vector4d box: Qt.vector4d((seek.body.x + seek.body.width / 2) / c, (seek.body.y + seek.body.height / 2) / c, seek.body.width / 2 / c, seek.body.height / 2 / c)
        readonly property vector4d face: Qt.vector4d(box.x + seek.eye.x * 5 * seek.unit, box.y + (seek.eye.y * 3 + 2) * seek.unit, seek.unit, 0.07 * seek.eye.x)
        readonly property vector4d look: Qt.vector4d(seek.eye.x, seek.eye.y, seek.lid, seek.lens)
        readonly property real time: seek.clock % 1000
        readonly property real wobble: seek.wobble
        readonly property real shock: seek.shock
        readonly property real bang: seek.bang
    }
    MouseArea { anchors.fill: parent; visible: seek.blocks; hoverEnabled: true; acceptedButtons: Qt.AllButtons; onWheel: e => { e.accepted = true } }
    Column {
        visible: seek.shows; anchors.horizontalCenter: parent.horizontalCenter; y: parent.height * 0.125; spacing: 2
        Text { anchors.horizontalCenter: parent.horizontalCenter; text: seek.countdown; color: "#f6fafa"; font { family: "DepartureMono Nerd Font"; pixelSize: Math.max(8, Math.round(seek.height * 0.077)) } }
    }
    Text { visible: seek.shows && !seek.demo; anchors.horizontalCenter: parent.horizontalCenter; y: parent.height * 0.67; text: "Pause. Lève-toi, bois un coup."; color: "#d4e8ea"; font { family: "DepartureMono Nerd Font"; pixelSize: Math.max(8, Math.round(seek.height * 0.022)) } }
    component Way: Rectangle {
        property alias label: name.text
        signal hit()
        width: name.width + 36; height: 42; color: over.hovered ? "#527f95" : "#2f4a60"; border { color: "#24364e"; width: 2 }
        Text { id: name; anchors.centerIn: parent; color: "#eef6f6"; font { family: "DepartureMono Nerd Font"; pixelSize: 16 } }
        HoverHandler { id: over; cursorShape: Qt.PointingHandCursor }
        TapHandler { onTapped: parent.hit() }
    }
    Row {
        visible: seek.blocks; anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.bottom; bottomMargin: 34 } spacing: 14
        Way { label: "Encore 5 minutes"; onHit: seek.later() }
        Way { label: "Passer la pause (Échap)"; onHit: seek.skip() }
    }
}
